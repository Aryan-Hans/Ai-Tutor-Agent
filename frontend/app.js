
// NCERT Catalog Mapping
const CATALOG = {
  "9": {
    Science: ["NCERT Science Class 9"],
    Mathematics: ["NCERT Mathematics Class 9"],
    "Social Science": ["India and the Contemporary World - I", "Contemporary India - I"],
  },
  "10": {
    Science: ["NCERT Science Class 10"],
    Mathematics: ["NCERT Mathematics Class 10"],
    "Social Science": ["India and the Contemporary World - II", "Democratic Politics - II"],
  },
  "11": {
    Physics: ["Physics Part I", "Physics Part II"],
    Chemistry: ["Chemistry Part I", "Chemistry Part II"],
    Mathematics: ["NCERT Mathematics Class 11"],
  },
  "12": {
    Physics: ["Physics Part I", "Physics Part II"],
    Chemistry: ["Chemistry Part I", "Chemistry Part II"],
    Mathematics: ["Mathematics Part I", "Mathematics Part II"],
  },
};

const state = { class_level: "10", subject: "", book: "", history: [] };

const classSelect = document.getElementById("class-select");
const subjectSelect = document.getElementById("subject-select");
const bookSelect = document.getElementById("book-select");
const selectorView = document.getElementById("selector-view");
const chatView = document.getElementById("chat-view");
const portal = document.getElementById("realm-portal");
const chatMessages = document.getElementById("chat-messages");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");

const tokenCounter = document.getElementById("token-counter");

function updateTokenCounter(usage) {
  if (!usage || !tokenCounter) return;
  const used = usage.total_tokens ?? ((usage.input_tokens || 0) + (usage.output_tokens || 0));
  const max = usage.max_ctx || 8192;
  const ratio = used / max;

  tokenCounter.textContent = `${used.toLocaleString()} / ${max.toLocaleString()} tok`;
  tokenCounter.classList.remove("warn", "danger");
  if (ratio >= 0.85) tokenCounter.classList.add("danger");
  else if (ratio >= 0.60) tokenCounter.classList.add("warn");
}


function populateSubjects() {
  const subjects = Object.keys(CATALOG[classSelect.value]);
  subjectSelect.innerHTML = subjects.map(s => `<option value="${s}">${s}</option>`).join("");
  populateBooks();
}

function populateBooks() {
  const books = CATALOG[classSelect.value][subjectSelect.value] || [];
  bookSelect.innerHTML = books.map(b => `<option value="${b}">${b}</option>`).join("");
}

classSelect.addEventListener("change", populateSubjects);
subjectSelect.addEventListener("change", populateBooks);
populateSubjects();

// Enter Tutor Realm with Portal Transition
document.getElementById("enter-btn").addEventListener("click", () => {
  state.class_level = classSelect.value;
  state.subject = subjectSelect.value;
  state.book = bookSelect.value;
  state.history = [];

  document.getElementById("portal-title").textContent = `Entering Class ${state.class_level} ${state.subject}`;
  document.getElementById("portal-sub").textContent = `Loading ${state.book} vector space...`;

  portal.classList.remove("hidden");

  setTimeout(() => {
    selectorView.classList.add("hidden");
    chatView.classList.remove("hidden");
    document.getElementById("active-realm-title").textContent = `Class ${state.class_level} • ${state.subject}`;
    document.getElementById("active-book-name").textContent = state.book;

    chatMessages.innerHTML = "";
    const welcomeEl = appendMessage("bot", "");
    renderFormatted(welcomeEl, `Welcome to the **Class ${state.class_level} ${state.subject}** realm. Ask me anything from *${state.book}*—concepts, derivations, or NCERT exercises.`);

  }, 950);

  setTimeout(() => portal.classList.add("hidden"), 1500);
});

// Switch Book
document.getElementById("switch-realm-btn").addEventListener("click", () => {
  if (currentController) currentController.abort();
  chatView.classList.add("hidden");
  selectorView.classList.remove("hidden");
});
let currentController = null;
const sendBtn = document.getElementById("send-btn");
let forceWebSearch = false;
const webToggleBtn = document.getElementById("web-toggle-btn");

webToggleBtn.addEventListener("click", () => {
  forceWebSearch = !forceWebSearch;
  webToggleBtn.classList.toggle("active", forceWebSearch);
});


function setGenerating(isGenerating) {
  if (isGenerating) {
    sendBtn.textContent = "Stop";
    sendBtn.type = "button";
    sendBtn.classList.add("stop-btn");
  } else {
    sendBtn.textContent = "Send";
    sendBtn.type = "submit";
    sendBtn.classList.remove("stop-btn");
    currentController = null;
  }
}

sendBtn.addEventListener("click", () => {
  if (currentController) currentController.abort();
});

function appendMessage(role, text = "") {
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  if (role === "bot") {
    const textWrap = document.createElement("div");
    textWrap.className = "msg-text";
    textWrap.textContent = text;
    div.appendChild(textWrap);
  } else {
    div.textContent = text;
  }
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

function appendDiagrams(botEl, images) {
  if (!images || !images.length || botEl.querySelector(".diagram-strip")) return;
  const strip = document.createElement("div");
  strip.className = "diagram-strip";

  images.forEach((img) => {
    const card = document.createElement("a");
    card.className = "diagram-card";
    card.href = img.url;
    card.target = "_blank";
    card.rel = "noopener noreferrer";

    const imageEl = document.createElement("img");
    imageEl.src = img.thumbnail;
    imageEl.alt = img.title;
    imageEl.loading = "lazy";
    imageEl.onerror = () => card.remove(); // hide broken thumbnails automatically

    const caption = document.createElement("span");
    caption.textContent = `${img.title} ↗`;

    card.append(imageEl, caption);
    strip.appendChild(card);
  });

  botEl.appendChild(strip);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}


// for web search 
function appendSources(botEl, sources) {
  if (!sources || !sources.length || botEl.querySelector(".source-strip")) return;
  const strip = document.createElement("div");
  strip.className = "source-strip";

  sources.forEach((s) => {
    const link = document.createElement("a");
    link.className = "source-pill";
    link.href = s.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `${s.title} ↗`;
    strip.appendChild(link);
  });

  botEl.appendChild(strip);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}


function renderFormatted(el, rawText, withMath = true) {
  const target = el.querySelector(".msg-text") || el;
  const mathBlocks = [];
  const protectedText = rawText.replace(
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$[^\$\n]+?\$|\\\([\s\S]+?\\\))/g,
    (match) => {
      mathBlocks.push(match);
      return `@@MATH_${mathBlocks.length - 1}@@`;
    }
  );

  let html = window.marked ? marked.parse(protectedText) : protectedText;
  html = html.replace(/@@MATH_(\d+)@@/g, (_, idx) => mathBlocks[Number(idx)]);
  target.innerHTML = html;

  if (withMath && window.renderMathInElement) {
    renderMathInElement(target, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
      ],
      throwOnError: false,
    });
  }
}

// Stream Chat via SSE
chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (currentController) return; //block double submit via enter key
  const message = userInput.value.trim();
  if (!message) return;

  userInput.value = "";
  appendMessage("user", message);

  const botEl = appendMessage("bot", "Thinking...");
  botEl.classList.add("thinking");
  document.body.classList.add("is-thinking");

  currentController = new AbortController();
  setGenerating(true);

  let fullReply = "";
  let firstTokenReceived = false;
  let lastRender = 0;

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: currentController.signal,
      body: JSON.stringify({
        class_level: state.class_level,
        subject: state.subject,
        book: state.book,
        message,
        history: state.history,
        force_web_search: forceWebSearch,
      }),
    });

    if(!res.ok) throw new Error(`Server error (${res.status})`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer+= decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer=lines.pop()
      
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6).trim();
        if (payload === "[DONE]") break;

        const parsed = JSON.parse(payload);
        if (parsed.error) {
          botEl.querySelector(".msg-text").textContent = `Error: ${parsed.error}`;
          return;
        }
        if (parsed.images) {
          appendDiagrams(botEl, parsed.images);
        }

        if (parsed.sources) {
          appendSources(botEl, parsed.sources);
        }

        if (parsed.usage) {
          updateTokenCounter(parsed.usage);
        }


        if (parsed.token) {
          // below code is commented so to give the floating dots animal through streaming as well
          // if (!firstTokenReceived) {
          //   firstTokenReceived = true;
          //   botEl.classList.remove("thinking");
          //   document.body.classList.remove("is-thinking");
          // }
          fullReply += parsed.token;
          const now = performance.now();
          if (now - lastRender > 80) {
            renderFormatted(botEl, fullReply, false);
            chatMessages.scrollTop = chatMessages.scrollHeight;
            lastRender = now;
          }
        }
      }
    }

    renderFormatted(botEl, fullReply, true);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    state.history.push({ role: "user", content: message }, { role: "assistant", content: fullReply });
  } catch (err) {
    if (err.name === "AbortError") {
      if (!fullReply) {
        botEl.querySelector(".msg-text").textContent = "Generation cancelled.";
      } else {
        fullReply += "\n\n*(Stopped)*";
        renderFormatted(botEl, fullReply, true);
        state.history.push({ role: "user", content: message }, { role: "assistant", content: fullReply });
      }
    } else {
      botEl.querySelector(".msg-text").textContent = `Connection failed: ${err.message}`;
    }
  } finally {
    botEl.classList.remove("thinking");
    document.body.classList.remove("is-thinking");
    setGenerating(false);
  }
});
