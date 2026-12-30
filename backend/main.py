import asyncio
import json
from datetime import datetime
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from ddgs import DDGS

from langchain_ollama import ChatOllama
from langchain_core.tools import tool
from langchain_core.messages import (
    SystemMessage,
    HumanMessage,
    AIMessage,
    ToolMessage,
)

app = FastAPI(title="CBSE AI Tutor")

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")

MODEL_NAME = "qwen3.5:4b"


class ChatRequest(BaseModel):
    class_level: str
    subject: str
    book: str
    message: str
    history: list[dict] = []
    force_web_search: bool = False


def _search_images_sync(query: str, max_results: int = 3) -> list[dict]:
    try:
        with DDGS() as ddgs:
            raw = ddgs.images(query, max_results=max_results, safesearch="on")
            results = []
            for item in raw:
                thumb = item.get("thumbnail") or item.get("image")
                source_url = item.get("url")
                if thumb and source_url:
                    results.append({
                        "title": item.get("title", "Diagram")[:70],
                        "thumbnail": thumb,
                        "url": source_url,
                        "source": item.get("source", "Web"),
                    })
            return results
    except Exception:
        return []


def _search_web_sync(query: str, max_results: int = 4) -> list[dict]:
    try:
        with DDGS() as ddgs:
            raw = ddgs.text(query, max_results=max_results, safesearch="moderate")
            results = []
            for item in raw:
                if item.get("href") and item.get("body"):
                    results.append({
                        "title": item.get("title", "Source")[:70],
                        "url": item["href"],
                        "snippet": item["body"][:350],
                    })
            return results
    except Exception:
        return []


@tool
def search_images(query: str) -> str:
    """Search the web for diagrams, charts, maps, or photos when the user asks for an image
    or when a visual diagram significantly helps explain a concept."""
    return query


@tool
def web_search(query: str) -> str:
    """Search the live web for up-to-date facts, news, prices, recent events, or anything
    you are unsure about or do not know."""
    return query

CONTEXT_LENGTH = 8192
base_llm = ChatOllama(model=MODEL_NAME, temperature=0.4, num_ctx=CONTEXT_LENGTH,)
llm_with_tools = ChatOllama(model=MODEL_NAME, temperature=0.2, num_ctx=CONTEXT_LENGTH).bind_tools(
    [search_images, web_search]
)


@app.get("/")
async def serve_ui():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.post("/api/chat")
async def chat_stream(req: ChatRequest):
    today = datetime.now().strftime("%B %d, %Y")

    # Open/unrestricted prompt for testing web search on any topic
    system_prompt = (
        f"You are a helpful AI assistant and study tutor (currently in Class {req.class_level} "
        f"{req.subject} - {req.book} workspace). Today's date is {today}. "
        f"Answer any question the user asks clearly and accurately. Use LaTeX ($...$ / $$...$$) for math. "
        f"You have two tools: `web_search` (for live/current info or anything you are unsure about) "
        f"and `search_images` (for diagrams/photos). Never guess recent facts—use `web_search`."
    )

    messages = [SystemMessage(content=system_prompt)]
    for turn in req.history[-6:]:
        if turn.get("role") == "user":
            messages.append(HumanMessage(content=turn["content"]))
        elif turn.get("role") == "assistant":
            messages.append(AIMessage(content=turn["content"]))
    messages.append(HumanMessage(content=req.message))

    async def event_generator():
        try:
            # Path A: User manually toggled the Web Search button ON
            if req.force_web_search:
                sources = await asyncio.to_thread(_search_web_sync, req.message, 4)
                if sources:
                    yield f"data: {json.dumps({'sources': sources})}\n\n"
                    context = "\n\n".join(
                        f"- {s['title']} ({s['url']}): {s['snippet']}" for s in sources
                    )
                    messages.append(
                        SystemMessage(
                            content=f"Live web search results for the user's query:\n{context}\n\n"
                            f"Use these results to answer accurately and concisely."
                        )
                    )
                usage=None
                async for chunk in base_llm.astream(messages):
                    if chunk.content:
                        yield f"data: {json.dumps({'token': chunk.content})}\n\n"
                    if getattr(chunk, "usage_metadata", None):
                        usage = chunk.usage_metadata
                if usage:
                    yield f"data: {json.dumps({'usage': {**usage, 'max_ctx': CONTEXT_LENGTH}})}\n\n"
                yield "data: [DONE]\n\n"
                return

            # Path B: Auto mode — let Qwen decide whether to call web_search / search_images
                        # Path B: Auto mode — let Qwen decide whether to call web_search / search_images
            tool_calls = []
            usage = None
            async for chunk in llm_with_tools.astream(messages):
                if chunk.tool_calls:
                    tool_calls.extend(chunk.tool_calls)
                elif chunk.content:
                    yield f"data: {json.dumps({'token': chunk.content})}\n\n"
                if getattr(chunk, "usage_metadata", None):
                    usage = chunk.usage_metadata

            if tool_calls:
                messages.append(AIMessage(content="", tool_calls=tool_calls))

                for tc in tool_calls:
                    name = tc["name"]
                    query = tc["args"].get("query", req.message)

                    if name == "search_images":
                        images = await asyncio.to_thread(_search_images_sync, query, 3)
                        if images:
                            yield f"data: {json.dumps({'images': images})}\n\n"
                            titles = "; ".join(img["title"] for img in images)
                            result_text = f"Displayed {len(images)} image cards for '{query}': {titles}."
                        else:
                            result_text = f"No images found for '{query}'."

                    elif name == "web_search":
                        sources = await asyncio.to_thread(_search_web_sync, query, 4)
                        if sources:
                            yield f"data: {json.dumps({'sources': sources})}\n\n"
                            result_text = "\n\n".join(
                                f"- {s['title']} ({s['url']}): {s['snippet']}" for s in sources
                            )
                        else:
                            result_text = f"No web results found for '{query}'."
                    else:
                        result_text = "Unknown tool."

                    messages.append(ToolMessage(content=result_text, tool_call_id=tc["id"]))

                usage = None
                async for chunk in base_llm.astream(messages):
                    if chunk.content:
                        yield f"data: {json.dumps({'token': chunk.content})}\n\n"
                    if getattr(chunk, "usage_metadata", None):
                        usage = chunk.usage_metadata

            if usage:
                yield f"data: {json.dumps({'usage': {**usage, 'max_ctx': CONTEXT_LENGTH}})}\n\n"

            yield "data: [DONE]\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
