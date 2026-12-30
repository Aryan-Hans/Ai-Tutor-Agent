
//  theme 4
// Enhanced 3D Bioluminescent Particle Ocean — drop-in module
// Watches the "is-thinking" class on <body>, so app.js needs no changes.
// Optional API: window.OceanThinking.setStage("reasoning")
(() => {
  "use strict";

  if (window.__dotWavesEnhanced) return;
  window.__dotWavesEnhanced = true;

  const STAGES = [
    { key: "reading",   label: "Reading your prompt",   detail: "Gathering context and key constraints",         ms: 1600 },
    { key: "exploring", label: "Exploring possibilities", detail: "Mapping patterns and connecting ideas",       ms: 2400 },
    { key: "reasoning", label: "Deep thinking",          detail: "Weighing options and verifying logic",          ms: 3400 },
    { key: "composing", label: "Shaping the answer",     detail: "Organizing everything into a clear response",   ms: 2600 },
    { key: "polishing", label: "Final check",            detail: "Refining clarity and accuracy",                 ms: 2000 }
  ];

  const style = document.createElement("style");
  style.id = "dot-waves-enhanced-style";
  style.textContent = `
    #dot-waves {
      position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1;
      pointer-events: none; opacity: 0; transition: opacity .95s ease;
    }
    body.is-thinking #dot-waves { opacity: 1; }
    .sea, #chat-view { transition: opacity .9s ease, background-color .9s ease; }
    body.is-thinking .sea { opacity: 0; }
    body.is-thinking #chat-view { background-color: rgba(5, 12, 26, 0.28); }

    .msg {
      animation: dw-msg-in .36s cubic-bezier(.2,.85,.25,1) both;
      box-shadow: 0 10px 28px rgba(0, 0, 0, .28);
    }

    /* Abyssal Glass Thinking Bubble */
    .msg.bot.thinking {
      position: relative;
      overflow: hidden;
      border: 1px solid rgba(94, 234, 212, .22);
      background:
        radial-gradient(120% 90% at 10% 0%, rgba(45, 212, 191, .12), transparent 55%),
        radial-gradient(100% 100% at 100% 100%, rgba(129, 140, 248, .14), transparent 55%),
        linear-gradient(150deg, rgba(6, 16, 34, .90), rgba(11, 18, 42, .88));
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      box-shadow:
        0 14px 36px rgba(0, 0, 0, .36),
        0 0 34px rgba(56, 189, 248, .10),
        inset 0 1px 0 rgba(255, 255, 255, .09);
    }
    .msg.bot.thinking::before {
      content: "";
      position: absolute;
      inset: 0 0 auto 0;
      height: 2px;
      background: linear-gradient(90deg, transparent, #5eead4, #60a5fa, #c084fc, #f472b6, transparent);
      background-size: 200% 100%;
      animation: dw-shimmer 2.8s linear infinite;
    }
    .msg.bot.thinking .msg-text {
      font-weight: 700;
      color: transparent;
      background: linear-gradient(90deg, #5eead4, #93c5fd, #c4b5fd, #f9a8d4, #5eead4) 0 0 / 220% 100%;
      -webkit-background-clip: text;
      background-clip: text;
      animation: dw-shimmer 2s linear infinite;
    }

    /* Inline Ocean Status Panel */
    .dw-panel {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 10px;
      width: min(100%, 330px);
      font: 500 12px/1.45 Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
      color: rgba(224, 242, 254, .9);
    }
    .dw-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .dw-status {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .dw-beacon {
      position: relative;
      flex: 0 0 8px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #5eead4;
      box-shadow: 0 0 10px #5eead4, 0 0 20px rgba(94, 234, 212, .65);
      animation: dw-pulse 1.7s ease-in-out infinite;
    }
    .dw-beacon::after {
      content: "";
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 1px solid rgba(94, 234, 212, .55);
      animation: dw-ripple 1.7s ease-out infinite;
    }
    .dw-label {
      font-weight: 600;
      color: #f0fdfa;
      letter-spacing: .01em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .dw-timer {
      flex: 0 0 auto;
      font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      color: rgba(153, 246, 228, .88);
      background: rgba(15, 23, 42, .6);
      border: 1px solid rgba(94, 234, 212, .22);
      padding: 3px 7px;
      border-radius: 999px;
    }
    .dw-detail {
      font-size: 11.5px;
      color: rgba(186, 230, 253, .68);
      padding-left: 16px;
      margin-top: -3px;
    }
    .dw-bars {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 4px;
    }
    .dw-bar {
      position: relative;
      height: 3px;
      border-radius: 999px;
      background: rgba(148, 163, 184, .18);
      overflow: hidden;
      transition: background .35s ease;
    }
    .dw-bar.done {
      background: linear-gradient(90deg, #2dd4bf, #60a5fa);
    }
    .dw-bar.active {
      background: rgba(96, 165, 250, .25);
    }
    .dw-bar.active::after {
      content: "";
      position: absolute;
      inset: 0;
      width: 55%;
      border-radius: 999px;
      background: linear-gradient(90deg, transparent, #5eead4, #a78bfa, transparent);
      animation: dw-scan 1.45s ease-in-out infinite;
    }
    .dw-wave-box {
      position: relative;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid rgba(148, 163, 184, .16);
      background: radial-gradient(circle at 50% 100%, rgba(14, 42, 71, .7), rgba(4, 10, 24, .92));
      box-shadow: inset 0 0 20px rgba(0, 0, 0, .55);
    }
    .dw-mini {
      display: block;
      width: 100%;
      height: 62px;
    }

    @keyframes dw-msg-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes dw-shimmer { to { background-position: -220% 0; } }
    @keyframes dw-pulse { 0%,100% { transform: scale(.85); opacity: .75; } 50% { transform: scale(1.18); opacity: 1; } }
    @keyframes dw-ripple { 0% { transform: scale(.7); opacity: .85; } 100% { transform: scale(2.0); opacity: 0; } }
    @keyframes dw-scan { 0% { transform: translateX(-110%); } 100% { transform: translateX(220%); } }

    @media (prefers-reduced-motion: reduce) {
      #dot-waves, .msg, .msg .msg-text, .msg.bot.thinking::before, .dw-beacon, .dw-beacon::after, .dw-bar.active::after {
        animation: none !important;
        transition: none !important;
      }
    }
  `;
  document.head.appendChild(style);

  const canvas = document.createElement("canvas");
  canvas.id = "dot-waves";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const NEAR = 1.35, FAR = 7.6;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rand = (a, b) => a + Math.random() * (b - a);

  // Pre-rendered glowing dot sprites (36 hue steps)
  const sprites = Array.from({ length: 36 }, (_, i) => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `hsla(${i * 10},100%,94%,1)`);
    grad.addColorStop(0.18, `hsla(${i * 10},96%,70%,.95)`);
    grad.addColorStop(0.46, `hsla(${i * 10},92%,56%,.24)`);
    grad.addColorStop(1, `hsla(${i * 10},90%,50%,0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    return c;
  });
  const sprite = (hue) => sprites[((Math.round(hue / 10) % 36) + 36) % 36];

  // Background stars (upper sky)
  const stars = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.42,
    r: rand(0.6, 1.8),
    phase: rand(0, Math.PI * 2),
    speed: rand(1.1, 2.8)
  }));

  // Loose bioluminescent motes rising above the water
  const motes = Array.from({ length: 95 }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: Math.random(),
    phase: rand(0, Math.PI * 2),
    drift: rand(18, 42)
  }));

  // Expanding energy pulses across the ocean surface
  let pulses = [];
  let nextPulseAt = 0.8;

  function spawnPulse(xNorm = rand(-0.45, 0.45), zPos = rand(2.2, 5.2)) {
    pulses.push({
      x: xNorm * 3.2,
      z: zPos,
      r: 0.05,
      maxR: rand(3.6, 5.4),
      speed: rand(1.35, 1.85),
      hueOffset: rand(25, 85)
    });
    if (pulses.length > 5) pulses.shift();
  }

  let w = 0, h = 0, rows = 46, cols = 144;
  let frame = null, stopTimer = null, last = 0, time = 2.4;
  let thinking = false, visible = true;
  let aimX = 0, lookX = 0, aimY = 0, lookY = 0;

  function dot(x, y, r, hue, alpha) {
    if (alpha <= 0.01 || r <= 0.1) return;
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    ctx.drawImage(sprite(hue), x - r, y - r, r * 2, r * 2);
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Responsive grid density so mobile & ultrawide both stay smooth
    rows = w < 700 ? 34 : 46;
    cols = w < 700 ? 86 : Math.min(156, Math.round(w / 10));

    if (thinking) paint(0);
  }

  function drawAurora(t, horizon, mood) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let band = 0; band < 3; band++) {
      const baseY = horizon * (0.28 + band * 0.22);
      const bandHue = mood + 15 + band * 42;
      const grad = ctx.createLinearGradient(0, baseY - 90, 0, baseY + 70);
      grad.addColorStop(0, "transparent");
      grad.addColorStop(0.5, `hsla(${bandHue}, 90%, 62%, ${0.065 - band * 0.012})`);
      grad.addColorStop(1, "transparent");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 80);
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = u * w;
        const wave =
          Math.sin(u * 5.2 + t * (0.35 + band * 0.12) + band * 2.1 - lookX * 1.4) * (22 + band * 8) +
          Math.cos(u * 9.5 - t * 0.28 + band) * 10;
        ctx.lineTo(px, baseY + wave);
      }
      ctx.lineTo(w, baseY + 80);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function paint(dt) {
    time += dt;
    const smooth = dt ? Math.min(1, dt * 3.2) : 1;
    lookX += (aimX - lookX) * smooth;
    lookY += (aimY - lookY) * smooth;

    const t = time;
    const focal = h * 0.92;
    const horizon = h * (0.31 + lookY * 0.045);
    const half = ((w / 2) * FAR) / focal;
    const mood = 212 + 68 * Math.sin(t * 0.34) + 14 * Math.cos(t * 0.17);

    // Spawn & advance ocean energy pulses
    if (dt > 0) {
      if (t >= nextPulseAt) {
        spawnPulse();
        nextPulseAt = t + rand(2.2, 3.8);
      }
      pulses = pulses.filter((p) => {
        p.r += dt * p.speed;
        return p.r < p.maxR;
      });
    }

    // 1. Deep twilight sky + horizon core glow
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);

    const skyCenterX = w * 0.5 - lookX * 90;
    const sky = ctx.createRadialGradient(
      skyCenterX, horizon, 0,
      skyCenterX, horizon, Math.max(w, h) * 0.82
    );
    sky.addColorStop(0, `hsla(${mood + 38}, 88%, 36%, .78)`);
    sky.addColorStop(0.28, `hsla(${mood + 12}, 82%, 18%, .84)`);
    sky.addColorStop(0.62, `hsla(${mood - 12}, 75%, 9%, .92)`);
    sky.addColorStop(1, "rgba(3, 8, 18, .96)");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Subtle high-altitude stars
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const sx = ((s.x * w - lookX * 26) % w + w) % w;
      const sy = s.y * h;
      if (sy > horizon + 12) continue;
      const fade = 1 - sy / (horizon + 12);
      const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      dot(sx, sy, s.r * 2.1, mood + 35, fade * twinkle * 0.48);
    }

    // 3. Aurora ribbons & horizon bloom haze
    drawAurora(t, horizon, mood);

    const mist = ctx.createLinearGradient(0, horizon - 38, 0, horizon + 48);
    mist.addColorStop(0, "transparent");
    mist.addColorStop(0.48, `hsla(${mood + 26}, 95%, 68%, .18)`);
    mist.addColorStop(1, "transparent");
    ctx.fillStyle = mist;
    ctx.fillRect(0, horizon - 38, w, 86);

    // 4. 3D Particle Ocean (far -> near)
    const invRows = 1 / (rows - 1);
    const invCols = 1 / cols;

    for (let row = rows - 1; row >= 0; row--) {
      const rowNorm = row * invRows;
      const z = NEAR + (FAR - NEAR) * rowNorm;
      const scale = focal / z;
      const fog = 1 - rowNorm; // 1 = near, 0 = far
      const drawFilament = row % 3 === 0 && fog > 0.22;

      let prevX = 0, prevY = 0, hasPrev = false;

      if (drawFilament) {
        ctx.beginPath();
        ctx.strokeStyle = `hsla(${mood + 18}, 88%, 68%, ${0.045 + fog * 0.09})`;
        ctx.lineWidth = 0.7 + fog * 0.7;
      }

      for (let col = 0; col <= cols; col++) {
        const X = -half + 2 * half * col * invCols;
        const x = w * 0.5 + (X - lookX) * scale;
        if (x < -24 || x > w + 24) {
          hasPrev = false;
          continue;
        }

        // Base multi-octave ocean swell + radial center ripple
        const distCenter = Math.hypot(X, z - 3.1);
        const ripple = Math.sin(distCenter * 4.8 - t * 2.9) / (1 + distCenter * 0.85);
        let height =
          0.095 * Math.sin(X * 2.0 + t * 1.35 + z * 0.72) +
          0.072 * Math.sin(z * 2.55 - t * 1.85 + X * 0.58) +
          0.042 * Math.sin((X + z) * 4.1 + t * 2.5) +
          0.025 * Math.cos((X - z * 1.3) * 5.8 - t * 2.1) +
          0.075 * ripple;

        // Expanding bioluminescent shockwave pulses
        let pulseBoost = 0;
        let pulseHue = 0;
        for (let pIdx = 0; pIdx < pulses.length; pIdx++) {
          const p = pulses[pIdx];
          const d = Math.hypot(X - p.x, z - p.z);
          const band = Math.abs(d - p.r);
          if (band < 0.42) {
            const fade = (1 - p.r / p.maxR) * (1 - band / 0.42);
            height += fade * 0.14;
            pulseBoost += fade;
            pulseHue = p.hueOffset;
          }
        }

        const crest = Math.max(0, height / 0.21);
        const y = horizon + (0.94 - height) * scale;

        // Horizon light reflection corridor along center of ocean
        const reflDist = Math.abs(x - skyCenterX) / (w * 0.22);
        const reflection = reflDist < 1 ? (1 - reflDist) * (1 - reflDist) * (0.28 + crest * 0.45) : 0;

        if (drawFilament) {
          if (hasPrev && Math.abs(x - prevX) < 60) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          prevX = x; prevY = y; hasPrev = true;
        }

        const hue = mood + X * 13 + crest * 78 + pulseBoost * pulseHue;
        const radius = (0.0105 + crest * 0.0125 + pulseBoost * 0.008) * scale;
        const alpha = 0.1 + fog * 0.58 + crest * 0.32 + pulseBoost * 0.45 + reflection * 0.28;

        dot(x, y, radius, hue, alpha);

        // Bioluminescent bloom halo on high crests & active pulse rings
        const glowStrength = Math.max(crest - 0.62, pulseBoost * 0.85);
        if (glowStrength > 0) {
          dot(x, y, radius * (3.1 + pulseBoost * 1.4), hue + 12, glowStrength * 0.48 * (0.35 + fog * 0.65));
        }
      }

      if (drawFilament) {
        ctx.globalAlpha = 1;
        ctx.stroke();
      }
    }

    // 5. Rising bioluminescent motes & foreground bokeh
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (dt > 0) m.y = (m.y - dt * (0.014 + m.z * 0.042) + 1) % 1;
      const x = m.x * w + Math.sin(t * 0.55 + m.phase) * m.drift - lookX * m.z * 140;
      const y = m.y * h - lookY * m.z * 40;
      const twinkle = 0.45 + 0.55 * Math.sin(t * 2.1 + m.phase);
      const r = 1.8 + m.z * m.z * 15;
      dot(x, y, r, mood + m.z * 95, (0.14 + twinkle * 0.46) * (1.08 - m.z * 0.58));
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function loop(now) {
    if (!visible) { frame = null; return; }
    frame = requestAnimationFrame(loop);
    if (now - last < 32) return; // ~30 fps cap to leave GPU headroom for the model
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.033;
    last = now;
    paint(dt);
  }

  // Mini inline wave visualizer inside the thinking bubble
  function createMiniWaves(miniCanvas) {
    const mCtx = miniCanvas.getContext("2d");
    let mw = 0, mh = 0, mFrame = null, mLast = 0, mt = 0;

    function mResize() {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      mw = Math.max(1, miniCanvas.clientWidth);
      mh = Math.max(1, miniCanvas.clientHeight);
      miniCanvas.width = Math.round(mw * dpr);
      miniCanvas.height = Math.round(mh * dpr);
      mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function mPaint(dt) {
      mt += dt;
      mCtx.clearRect(0, 0, mw, mh);
      mCtx.globalCompositeOperation = "lighter";

      const baseHue = 185 + 65 * Math.sin(mt * 0.45);
      const layers = [
        { amp: 9,  freq: 0.024, speed: 1.9, yOff: 0.58, hue: baseHue,      alpha: 0.55, width: 1.4 },
        { amp: 12, freq: 0.018, speed: 1.4, yOff: 0.52, hue: baseHue + 35, alpha: 0.72, width: 1.8 },
        { amp: 7,  freq: 0.032, speed: 2.5, yOff: 0.62, hue: baseHue + 75, alpha: 0.45, width: 1.1 }
      ];

      layers.forEach((L, idx) => {
        mCtx.beginPath();
        const step = 6;
        for (let x = 0; x <= mw + step; x += step) {
          const env = Math.sin((x / mw) * Math.PI); // taper edges cleanly
          const y = mh * L.yOff +
            Math.sin(x * L.freq + mt * L.speed + idx * 1.4) * L.amp * env +
            Math.cos(x * L.freq * 1.7 - mt * (L.speed * 0.8)) * (L.amp * 0.4) * env;
          if (x === 0) mCtx.moveTo(x, y);
          else mCtx.lineTo(x, y);

          // Glowing crest particles on main layer
          if (idx === 1 && x % 18 === 0 && env > 0.2) {
            const pAlpha = 0.25 + 0.55 * env;
            mCtx.globalAlpha = pAlpha;
            mCtx.drawImage(sprite(L.hue + (x / mw) * 50), x - 5, y - 5, 10, 10);
            mCtx.globalAlpha = 1;
          }
        }
        mCtx.strokeStyle = `hsla(${L.hue}, 92%, 70%, ${L.alpha})`;
        mCtx.lineWidth = L.width;
        mCtx.stroke();
      });

      mCtx.globalCompositeOperation = "source-over";
    }

    function mLoop(now) {
      if (!visible) { mFrame = null; return; }
      mFrame = requestAnimationFrame(mLoop);
      if (now - mLast < 32) return;
      const dt = mLast ? Math.min((now - mLast) / 1000, 0.05) : 0.033;
      mLast = now;
      mPaint(dt);
    }

    return {
      resize: mResize,
      start() {
        mResize();
        if (still) mPaint(0.5);
        else if (!mFrame) { mLast = 0; mFrame = requestAnimationFrame(mLoop); }
      },
      stop() {
        if (mFrame) cancelAnimationFrame(mFrame);
        mFrame = null;
      }
    };
  }

  // Auto-scroll pauses while the user is reading further up
  const box = document.getElementById("chat-messages");
  const form = document.getElementById("chat-form");
  let pinned = true;
  if (box) {
    const scroll = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
    if (scroll?.get && scroll?.set) {
      Object.defineProperty(box, "scrollTop", {
        get() { return scroll.get.call(this); },
        set(value) { if (pinned) scroll.set.call(this, value); }
      });
    }
    box.addEventListener("scroll", () => {
      pinned = box.scrollHeight - box.scrollTop - box.clientHeight < 64;
    }, { passive: true });
  }
  form?.addEventListener("submit", () => { pinned = true; });

  // Inline thinking card lifecycle
  let panel = null, mini = null, stageTimer = null, clockTimer = null;
  let stageIdx = 0, startTime = 0;
  let elLabel = null, elDetail = null, elTimer = null, elBars = [];

  function applyStage(idx) {
    stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
    const s = STAGES[stageIdx];
    if (elLabel) elLabel.textContent = s.label;
    if (elDetail) elDetail.textContent = s.detail;
    elBars.forEach((bar, i) => {
      bar.classList.toggle("done", i < stageIdx);
      bar.classList.toggle("active", i === stageIdx);
    });
  }

  function startStages() {
    clearTimeout(stageTimer);
    applyStage(0);
    const step = () => {
      if (!thinking) return;
      stageIdx = (stageIdx + 1) % STAGES.length;
      applyStage(stageIdx);
      spawnPulse(rand(-0.35, 0.35), rand(2.4, 4.8));
      stageTimer = setTimeout(step, STAGES[stageIdx].ms);
    };
    stageTimer = setTimeout(step, STAGES[0].ms);
  }

  function mountPanel() {
    if (!box || panel) return;
    const bubble = box.querySelector(".msg.bot.thinking");
    if (!bubble || bubble.querySelector(".dw-panel")) return;

    panel = document.createElement("div");
    panel.className = "dw-panel";
    panel.setAttribute("role", "status");
    panel.setAttribute("aria-live", "polite");
    panel.innerHTML = `
      <div class="dw-top">
        <div class="dw-status">
          <span class="dw-beacon" aria-hidden="true"></span>
          <span class="dw-label"></span>
        </div>
        <span class="dw-timer">0.0s</span>
      </div>
      <div class="dw-detail"></div>
      <div class="dw-bars" aria-hidden="true">
        ${STAGES.map(() => `<span class="dw-bar"></span>`).join("")}
      </div>
      <div class="dw-wave-box" aria-hidden="true">
        <canvas class="dw-mini"></canvas>
      </div>
    `;
    bubble.appendChild(panel);

    elLabel = panel.querySelector(".dw-label");
    elDetail = panel.querySelector(".dw-detail");
    elTimer = panel.querySelector(".dw-timer");
    elBars = Array.from(panel.querySelectorAll(".dw-bar"));

    mini = createMiniWaves(panel.querySelector(".dw-mini"));
    mini.start();

    startTime = performance.now();
    clearInterval(clockTimer);
    clockTimer = setInterval(() => {
      if (elTimer) elTimer.textContent = `${((performance.now() - startTime) / 1000).toFixed(1)}s`;
    }, 100);

    startStages();
    box.scrollTop = box.scrollHeight;
  }

  function unmountPanel() {
    clearTimeout(stageTimer);
    clearInterval(clockTimer);
    mini?.stop();
    panel?.remove();
    panel = mini = elLabel = elDetail = elTimer = null;
    elBars = [];
  }

  function update() {
    const now = document.body.classList.contains("is-thinking");
    if (now === thinking) {
      if (thinking && !panel) mountPanel();
      return;
    }
    thinking = now;

    if (thinking) {
      clearTimeout(stopTimer);
      spawnPulse(0, 3.2);
      if (still) paint(0);
      else if (!frame && visible) { last = 0; frame = requestAnimationFrame(loop); }
      mountPanel();
    } else {
      unmountPanel();
      // Keep moving while fading out, then stop
      stopTimer = setTimeout(() => {
        if (!thinking) {
          cancelAnimationFrame(frame);
          frame = null;
        }
      }, 950);
    }
  }

  // Optional hook if you later drive stages from real backend streaming events
  window.OceanThinking = {
    setStage(keyOrIndex) {
      clearTimeout(stageTimer);
      if (typeof keyOrIndex === "number") { applyStage(keyOrIndex); return; }
      const idx = STAGES.findIndex((s) => s.key === keyOrIndex);
      if (idx >= 0) applyStage(idx);
    },
    pulse() { spawnPulse(); },
    stages: STAGES.map(({ key, label }) => ({ key, label }))
  };

  addEventListener("resize", () => {
    resize();
    mini?.resize();
  }, { passive: true });

  addEventListener("pointermove", (e) => {
    aimX = (e.clientX / (innerWidth || 1) - 0.5) * 0.72;
    aimY = (e.clientY / (innerHeight || 1) - 0.5) * 0.65;
  }, { passive: true });

  // Clicking while thinking drops an interactive ripple into the ocean
  addEventListener("pointerdown", (e) => {
    if (!thinking || still) return;
    const xNorm = (e.clientX / (innerWidth || 1) - 0.5) * 1.4;
    spawnPulse(xNorm, rand(2.2, 4.5));
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    visible = document.visibilityState === "visible";
    if (!visible) {
      cancelAnimationFrame(frame); frame = null;
      mini?.stop();
    } else if (thinking && !still) {
      last = 0; frame = requestAnimationFrame(loop);
      mini?.start();
    }
  });

  new MutationObserver(update).observe(document.body, {
    attributes: true,
    attributeFilter: ["class"]
  });

  // Also watch #chat-messages in case .msg.bot.thinking is added right after body.is-thinking
  if (box) {
    new MutationObserver(() => {
      if (thinking && !panel) mountPanel();
    }).observe(box, { childList: true, subtree: true });
  }

  resize();
  update();
})();
