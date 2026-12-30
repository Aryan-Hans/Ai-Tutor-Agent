uvicorn backend.main:app --reload --port 8000 (to start the servver /app)
>nvidia-smi --query-gpu=pstate,power.draw,enforced.power.limit,clocks.sm --format=csv -l 2
pstate, power.draw [W], enforced.power.limit [W], clocks.current.sm [MHz]
(to chekc how the gpu is working on what it is capped)