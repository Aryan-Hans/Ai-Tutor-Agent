// // Neurons firing while the model is thinking.
// // Watches the "is-thinking" class on <body>, so app.js needs no changes.
// (() => {
//   const style = document.createElement("style");
//   style.textContent = `
//     #neural-bg { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1;
//       pointer-events: none; opacity: 0; transition: opacity .7s ease; }
//     body.is-thinking #neural-bg { opacity: 1; }
//     .sea, #chat-view { transition: opacity .7s ease, background-color .7s ease; }
//     body.is-thinking .sea { opacity: 0; }
//     body.is-thinking #chat-view { background-color: #07111f40; }

//     .msg { animation: msg-in .35s cubic-bezier(.2,.8,.2,1) both; box-shadow: 0 8px 24px #0004; }
//     .msg.bot.thinking { animation: msg-in .35s cubic-bezier(.2,.8,.2,1) both; }
//     .msg.bot.thinking .msg-text { font-weight: 700; color: transparent;
//       background: linear-gradient(90deg,#5eead4,#93c5fd,#c4b5fd,#f9a8d4,#5eead4) 0 0 / 200% 100%;
//       -webkit-background-clip: text; background-clip: text; animation: shimmer 1.8s linear infinite; }
//     .neural-mini { display: block; width: 220px; max-width: 100%; height: 72px; margin-top: 6px; }
//     .primary-btn, .secondary-btn, .prompts button, .tool-toggle { transition: transform .12s ease, border-color .2s, filter .2s; }
//     .primary-btn:active, .secondary-btn:active, .prompts button:active, .tool-toggle:active { transform: scale(.96); }
//     @keyframes msg-in { from { opacity: 0; transform: translateY(8px); } }
//     @keyframes shimmer { to { background-position: -200% 0; } }
//     @media (prefers-reduced-motion: reduce) { .msg, .msg .msg-text { animation: none !important; } }
//   `;
//   document.head.appendChild(style);

//   const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
//   const rand = (a, b) => a + Math.random() * (b - a);

//   // Pre-rendered glow sprites: much cheaper than shadowBlur
//   const sprites = new Map();
//   function glow(hue) {
//     const key = Math.round(hue / 10) * 10;
//     if (!sprites.has(key)) {
//       const c = document.createElement("canvas");
//       c.width = c.height = 128;
//       const g = c.getContext("2d");
//       const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
//       grad.addColorStop(0, `hsla(${key},100%,85%,1)`);
//       grad.addColorStop(0.25, `hsla(${key},95%,65%,.55)`);
//       grad.addColorStop(1, `hsla(${key},90%,50%,0)`);
//       g.fillStyle = grad;
//       g.fillRect(0, 0, 128, 128);
//       sprites.set(key, c);
//     }
//     return sprites.get(key);
//   }

//   function createNet(canvas, { spacing, size, wash }) {
//     const ctx = canvas.getContext("2d");
//     let w = 0, h = 0, nodes = [], links = [], signals = [];
//     let frame = null, last = 0, clock = 0, mood = 200, sparks = [], far = null;

//     function dot(x, y, r, hue, alpha) {
//       ctx.globalAlpha = Math.min(1, alpha);
//       ctx.drawImage(glow(hue), x - r, y - r, r * 2, r * 2);
//       ctx.globalAlpha = 1;
//     }

//     // Point on a curved axon (quadratic bezier)
//     function at(l, t) {
//       const u = 1 - t;
//       return [u * u * l.a.x + 2 * u * t * l.cx + t * t * l.b.x,
//               u * u * l.a.y + 2 * u * t * l.cy + t * t * l.b.y];
//     }

//     // Recursive dendrite: each branch wobbles, splits in two and gets thinner
//     function grow(paths, spines, x, y, angle, len, level) {
//       const ex = x + Math.cos(angle) * len, ey = y + Math.sin(angle) * len;
//       const kink = angle + rand(-0.7, 0.7);
//       paths[level].moveTo(x, y);
//       paths[level].quadraticCurveTo(x + Math.cos(kink) * len * 0.55, y + Math.sin(kink) * len * 0.55, ex, ey);
//       if (level > 0) {
//         const sx = (x + ex) / 2 + rand(-4, 4) * size, sy = (y + ey) / 2 + rand(-4, 4) * size;
//         spines.moveTo(sx + 1.3 * size, sy);
//         spines.arc(sx, sy, 1.3 * size, 0, Math.PI * 2);
//       }
//       if (level === 3) return;
//       grow(paths, spines, ex, ey, angle - rand(0.2, 0.8), len * rand(0.62, 0.82), level + 1);
//       grow(paths, spines, ex, ey, angle + rand(0.2, 0.8), len * rand(0.62, 0.82), level + 1);
//     }

//     function makeNeuron(x, y, z) {
//       const r = 11 * size * z;
//       const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
//       const arms = 5 + Math.floor(rand(0, 3)), step = (Math.PI * 2) / arms;
//       const angles = Array.from({ length: arms }, (_, i) => i * step + rand(-0.25, 0.25));
//       const spines = new Path2D();
//       angles.forEach((angle) => grow(paths, spines, x, y, angle, rand(24, 40) * size * z, 0));

//       // Star-shaped cell body that flows into the dendrites
//       const soma = new Path2D();
//       const valley = (i) => {
//         const angle = angles[i % arms] + step / 2;
//         return [x + Math.cos(angle) * r * 0.75, y + Math.sin(angle) * r * 0.75];
//       };
//       soma.moveTo(...valley(arms - 1));
//       angles.forEach((angle, i) => {
//         soma.quadraticCurveTo(x + Math.cos(angle) * r * 2.1, y + Math.sin(angle) * r * 2.1, ...valley(i));
//       });
//       return { x, y, z, r, paths, spines, soma, charge: 0, rest: 0, hue: mood, out: [] };
//     }

//     function build() {
//       const dpr = Math.min(devicePixelRatio || 1, 1.5);
//       w = canvas.clientWidth; h = canvas.clientHeight;
//       canvas.width = w * dpr; canvas.height = h * dpr;
//       ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

//       const cols = Math.max(3, Math.round(w / spacing));
//       const rows = Math.max(2, Math.round(h / spacing));
//       nodes = []; links = []; signals = [];
//       for (let r = 0; r < rows; r++) {
//         for (let c = 0; c < cols; c++) {
//           nodes.push(makeNeuron((c + rand(0.2, 0.8)) * (w / cols), (r + rand(0.2, 0.8)) * (h / rows), rand(0.55, 1.15)));
//         }
//       }
//       nodes.sort((p, q) => p.z - q.z); // far cells are drawn first

//       sparks = [];
//       if (wash) { // distant, out-of-focus neurons, rendered once
//         far = document.createElement("canvas");
//         far.width = w; far.height = h;
//         const g = far.getContext("2d");
//         g.filter = "blur(3px)";
//         g.strokeStyle = "rgba(130,150,255,.16)";
//         g.lineWidth = 1.2;
//         for (let i = 0; i < nodes.length * 2; i++) {
//           const n = makeNeuron(rand(0, w), rand(0, h), rand(0.3, 0.55));
//           n.paths.forEach((p) => g.stroke(p));
//         }
//       }
//       const seen = new Set();
//       nodes.forEach((a, i) => {
//         nodes.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)])
//           .filter(([j]) => j !== i)
//           .sort((p, q) => p[1] - q[1])
//           .slice(0, 2)
//           .forEach(([j, d]) => {
//             const key = i < j ? `${i}-${j}` : `${j}-${i}`;
//             if (seen.has(key)) return;
//             seen.add(key);
//             const b = nodes[j], bend = rand(-0.4, 0.4);
//             const l = { a, b, d, cx: (a.x + b.x) / 2 - (b.y - a.y) * bend, cy: (a.y + b.y) / 2 + (b.x - a.x) * bend };
//             links.push(l);
//             a.out.push({ l, to: b, reverse: false });
//             b.out.push({ l, to: a, reverse: true });
//           });
//       });
//     }

//     function fire(n, hue) {
//       if (clock < n.rest) return; // refractory period, like a real neuron
//       n.rest = clock + 0.9;
//       n.charge = 1;
//       n.hue = hue;
//       n.out.forEach((o) => {
//         if (signals.length < 60 && Math.random() < 0.8) signals.push({ ...o, t: 0, hue });
//       });
//     }

//     function paint(dt) {
//       clock += dt;
//       mood = 250 + 80 * Math.sin(clock * 0.55); // teal, violet, pink

//       if (nodes.length && (signals.length < 3 || Math.random() < dt)) {
//         fire(nodes[Math.floor(Math.random() * nodes.length)], mood);
//       }
//       signals = signals.filter((s) => {
//         s.t += (dt * 240 * size) / s.l.d;
//         if (s.t < 1) return true;
//         for (let i = 0; i < (wash ? 14 : 3); i++) {
//           const angle = rand(0, 6.28), speed = rand(30, 110) * size;
//           sparks.push({ x: s.to.x, y: s.to.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, hue: s.hue + rand(-20, 40) });
//         }
//         fire(s.to, s.hue + 8);
//         return false;
//       });

//       ctx.globalCompositeOperation = "source-over";
//       ctx.clearRect(0, 0, w, h);
//       if (wash) {
//         const energy = nodes.reduce((sum, n) => sum + n.charge, 0) / (nodes.length || 1);
//         ctx.fillStyle = `hsla(${mood},75%,${7 + energy * 22}%,.9)`;
//         ctx.fillRect(0, 0, w, h);
//       }
//       ctx.globalCompositeOperation = "lighter";
//       ctx.lineCap = "round";
//       if (wash && far) ctx.drawImage(far, Math.sin(clock * 0.2) * 14 - 14, Math.cos(clock * 0.17) * 10 - 10, w + 28, h + 20);

//       // Axons
//       links.forEach((l) => {
//         const charge = Math.max(l.a.charge, l.b.charge);
//         ctx.strokeStyle = `hsla(${mood},70%,68%,${0.18 + charge * 0.3})`;
//         ctx.lineWidth = (1.2 + charge) * size;
//         ctx.beginPath();
//         ctx.moveTo(l.a.x, l.a.y);
//         ctx.quadraticCurveTo(l.cx, l.cy, l.b.x, l.b.y);
//         ctx.stroke();
//         ctx.setLineDash([16 * size, 6 * size]); // myelin sheath segments
//         ctx.lineWidth = 5 * size;
//         ctx.strokeStyle = `hsla(${mood},70%,65%,${0.07 + charge * 0.14})`;
//         ctx.stroke();
//         ctx.setLineDash([]);
//       });

//       // Neurons: dendrites, cell body, nucleus
//       nodes.forEach((n) => {
//         const c = n.charge;
//         if (wash && c > 0.03) dot(n.x, n.y, 190 * n.z, n.hue, c * 0.3);
//         ctx.strokeStyle = `hsla(${n.hue},80%,${60 + c * 20}%,${Math.min(1, 0.22 * n.z + c * 0.7)})`;
//         n.paths.forEach((path, level) => {
//           ctx.lineWidth = [3.2, 2, 1.2, 0.7][level] * n.z * size;
//           ctx.stroke(path);
//         });
//         ctx.fillStyle = ctx.strokeStyle;
//         ctx.fill(n.spines);
//         if (c > 0.05) { // halo along the main branches and an expanding membrane ring
//           ctx.strokeStyle = `hsla(${n.hue},95%,65%,${c * 0.14})`;
//           ctx.lineWidth = 10 * n.z * size;
//           ctx.stroke(n.paths[0]);
//           ctx.stroke(n.paths[1]);
//           ctx.strokeStyle = `hsla(${n.hue},95%,80%,${c * 0.5})`;
//           ctx.lineWidth = 1.5 * size;
//           ctx.beginPath();
//           ctx.arc(n.x, n.y, n.r * (1.5 + (1 - c) * 5), 0, Math.PI * 2);
//           ctx.stroke();
//         }
//         ctx.fillStyle = `hsla(${n.hue},85%,${42 + c * 35}%,${0.55 + c * 0.45})`;
//         ctx.fill(n.soma);
//         dot(n.x, n.y, n.r * (1.6 + c * 2.4), n.hue, 0.45 + c);
//         n.charge *= Math.exp(-dt * 2.8);
//       });

//       // Neurotransmitter sparks
//       sparks = sparks.filter((p) => {
//         p.life -= dt * 1.6;
//         p.x += p.vx * dt; p.y += p.vy * dt;
//         p.vx *= 0.95; p.vy *= 0.95;
//         if (p.life > 0) dot(p.x, p.y, 5 * size * p.life + 1, p.hue, p.life);
//         return p.life > 0;
//       });

//       // Electrical impulses with tails, and a spark at the synapse
//       signals.forEach((s) => {
//         for (let i = 9; i >= 0; i--) {
//           const t = s.t - i * 0.022;
//           if (t < 0) continue;
//           const [x, y] = at(s.l, s.reverse ? 1 - t : t);
//           dot(x, y, (11 - i) * size, s.hue, 1 - i / 10);
//         }
//         if (s.t > 0.85) dot(s.to.x, s.to.y, 26 * size, s.hue, (s.t - 0.85) * 5);
//       });
//       ctx.globalCompositeOperation = "source-over";
//     }

//     function loop(now) {
//       frame = requestAnimationFrame(loop);
//       if (now - last < 32) return; // about 30 fps, to leave the GPU for the model
//       const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.033;
//       last = now;
//       paint(dt);
//     }

//     return {
//       build,
//       start() {
//         if (still) { nodes.slice(0, 4).forEach((n) => fire(n, mood)); paint(0); }
//         else if (!frame) { last = 0; frame = requestAnimationFrame(loop); }
//       },
//       stop() { cancelAnimationFrame(frame); frame = null; },
//     };
//   }

//   const canvas = document.createElement("canvas");
//   canvas.id = "neural-bg";
//   canvas.setAttribute("aria-hidden", "true");
//   document.body.appendChild(canvas);
//   const background = createNet(canvas, { spacing: 260, size: 1, wash: true });
//   background.build();

//   // Auto-scroll pauses while the student is reading further up
//   const box = document.getElementById("chat-messages");
//   const scroll = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
//   let pinned = true;
//   Object.defineProperty(box, "scrollTop", {
//     get() { return scroll.get.call(this); },
//     set(value) { if (pinned) scroll.set.call(this, value); },
//   });
//   box.addEventListener("scroll", () => { pinned = box.scrollHeight - box.scrollTop - box.clientHeight < 60; });
//   document.getElementById("chat-form").addEventListener("submit", () => { pinned = true; });

//   let thinking = false, mini = null, miniCanvas = null, stopTimer = null;

//   function update() {
//     const now = document.body.classList.contains("is-thinking");
//     if (now === thinking) return;
//     thinking = now;

//     if (thinking) {
//       clearTimeout(stopTimer);
//       background.start();
//       const bubble = box.querySelector(".msg.bot.thinking");
//       if (bubble) {
//         miniCanvas = document.createElement("canvas");
//         miniCanvas.className = "neural-mini";
//         miniCanvas.setAttribute("aria-hidden", "true");
//         bubble.appendChild(miniCanvas);
//         mini = createNet(miniCanvas, { spacing: 48, size: 0.45, wash: false });
//         mini.build();
//         mini.start();
//         box.scrollTop = box.scrollHeight;
//       }
//     } else {
//       mini?.stop();
//       miniCanvas?.remove();
//       mini = miniCanvas = null;
//       stopTimer = setTimeout(background.stop, 700); // keep moving while fading out
//     }
//   }

//   addEventListener("resize", () => { background.build(); if (thinking) background.start(); });
//   new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ["class"] });
//   update();
// })();


// theme 2 - floating design
// 3D particle ocean shown while the model is thinking.
// Watches the "is-thinking" class on <body>, so app.js needs no changes.
// (() => {
//   const style = document.createElement("style");
//   style.textContent = `
//     #dot-waves { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1;
//       pointer-events: none; opacity: 0; transition: opacity .9s ease; }
//     body.is-thinking #dot-waves { opacity: 1; }
//     .sea, #chat-view { transition: opacity .9s ease, background-color .9s ease; }
//     body.is-thinking .sea { opacity: 0; }
//     body.is-thinking #chat-view { background-color: #07111f33; }
//     .msg { animation: msg-in .35s cubic-bezier(.2,.8,.2,1) both; box-shadow: 0 8px 24px #0004; }
//     .msg.bot.thinking { animation: msg-in .35s cubic-bezier(.2,.8,.2,1) both; }
//     .msg.bot.thinking .msg-text { font-weight: 700; color: transparent;
//       background: linear-gradient(90deg,#5eead4,#93c5fd,#c4b5fd,#f9a8d4,#5eead4) 0 0 / 200% 100%;
//       -webkit-background-clip: text; background-clip: text; animation: shimmer 1.8s linear infinite; }
//     @keyframes msg-in { from { opacity: 0; transform: translateY(8px); } }
//     @keyframes shimmer { to { background-position: -200% 0; } }
//     @media (prefers-reduced-motion: reduce) { .msg, .msg .msg-text { animation: none !important; } }
//   `;
//   document.head.appendChild(style);

//   const canvas = document.createElement("canvas");
//   canvas.id = "dot-waves";
//   canvas.setAttribute("aria-hidden", "true");
//   document.body.appendChild(canvas);
//   const ctx = canvas.getContext("2d");

//   const ROWS = 44, COLS = 150;
//   const NEAR = 1.4, FAR = 7;
//   const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

//   // Glowing dot sprites, one per colour step
//   const sprites = Array.from({ length: 36 }, (_, i) => {
//     const c = document.createElement("canvas");
//     c.width = c.height = 64;
//     const g = c.getContext("2d");
//     const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
//     grad.addColorStop(0, `hsla(${i * 10},100%,92%,1)`);
//     grad.addColorStop(0.18, `hsla(${i * 10},95%,68%,.95)`);
//     grad.addColorStop(0.45, `hsla(${i * 10},90%,55%,.22)`);
//     grad.addColorStop(1, `hsla(${i * 10},90%,50%,0)`);
//     g.fillStyle = grad;
//     g.fillRect(0, 0, 64, 64);
//     return c;
//   });
//   const sprite = (hue) => sprites[((Math.round(hue / 10) % 36) + 36) % 36];

//   // Loose particles rising above the water
//   const motes = Array.from({ length: 80 }, () => ({
//     x: Math.random(), y: Math.random(), z: Math.random(), phase: Math.random() * 6.28,
//   }));

//   let w = 0, h = 0, frame = null, stopTimer = null, last = 0, time = 0;
//   let thinking = false, aimX = 0, lookX = 0;

//   function dot(x, y, r, hue, alpha) {
//     ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
//     ctx.drawImage(sprite(hue), x - r, y - r, r * 2, r * 2);
//   }

//   function resize() {
//     const dpr = Math.min(devicePixelRatio || 1, 1.5);
//     w = innerWidth; h = innerHeight;
//     canvas.width = w * dpr; canvas.height = h * dpr;
//     ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
//     if (thinking) paint(0);
//   }

//   function paint(dt) {
//     time += dt;
//     lookX += (aimX - lookX) * 0.04; // smooth parallax
//     const t = time;
//     const focal = h * 0.9, horizon = h * 0.32;
//     const half = ((w / 2) * FAR) / focal;
//     const mood = 215 + 70 * Math.sin(t * 0.4);

//     ctx.globalCompositeOperation = "source-over";
//     ctx.globalAlpha = 1;
//     ctx.clearRect(0, 0, w, h);
//     const sky = ctx.createRadialGradient(w / 2, horizon, 0, w / 2, horizon, Math.max(w, h) * 0.75);
//     sky.addColorStop(0, `hsla(${mood + 40},85%,32%,.75)`);
//     sky.addColorStop(0.45, `hsla(${mood},80%,14%,.8)`);
//     sky.addColorStop(1, "rgba(4,10,22,.9)");
//     ctx.fillStyle = sky;
//     ctx.fillRect(0, 0, w, h);
//     ctx.globalCompositeOperation = "lighter";

//     // Ocean surface, drawn from far to near
//     for (let row = ROWS - 1; row >= 0; row--) {
//       const z = NEAR + (FAR - NEAR) * (row / (ROWS - 1));
//       const scale = focal / z;
//       const fog = 1 - (z - NEAR) / (FAR - NEAR); // 1 = near, 0 = far
//       for (let col = 0; col <= COLS; col++) {
//         const X = -half + (2 * half * col) / COLS;
//         const x = w / 2 + (X - lookX) * scale;
//         if (x < -20 || x > w + 20) continue;

//         const ripple = Math.sin(Math.hypot(X, z - 3) * 5 - t * 3) / (1 + Math.hypot(X, z - 3));
//         const height = 0.09 * Math.sin(X * 2.1 + t * 1.4 + z * 0.7)
//                      + 0.07 * Math.sin(z * 2.6 - t * 1.9 + X * 0.6)
//                      + 0.04 * Math.sin((X + z) * 4.3 + t * 2.6)
//                      + 0.08 * ripple;
//         const crest = Math.max(0, height / 0.2);
//         const y = horizon + (0.9 - height) * scale;
//         const hue = mood + X * 14 + crest * 80;
//         const radius = (0.011 + crest * 0.012) * scale;

//         dot(x, y, radius, hue, 0.12 + fog * 0.6 + crest * 0.3);
//         if (crest > 0.7) dot(x, y, radius * 3.5, hue, (crest - 0.7) * 0.5 * fog);
//       }
//     }

//     // Floating motes, soft and large when close
//     motes.forEach((m) => {
//       m.y = (m.y - dt * (0.015 + m.z * 0.04) + 1) % 1;
//       const x = m.x * w + Math.sin(t * 0.6 + m.phase) * 30 - lookX * m.z * 120;
//       const twinkle = 0.5 + 0.5 * Math.sin(t * 2 + m.phase);
//       dot(x, m.y * h, 2 + m.z * m.z * 16, mood + m.z * 90, (0.15 + twinkle * 0.45) * (1.1 - m.z * 0.6));
//     });
//     ctx.globalAlpha = 1;
//     ctx.globalCompositeOperation = "source-over";
//   }

//   function loop(now) {
//     frame = requestAnimationFrame(loop);
//     if (now - last < 32) return; // about 30 fps, to leave the GPU for the model
//     const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.033;
//     last = now;
//     paint(dt);
//   }

//   // Auto-scroll pauses while the student is reading further up
//   const box = document.getElementById("chat-messages");
//   const scroll = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
//   let pinned = true;
//   Object.defineProperty(box, "scrollTop", {
//     get() { return scroll.get.call(this); },
//     set(value) { if (pinned) scroll.set.call(this, value); },
//   });
//   box.addEventListener("scroll", () => { pinned = box.scrollHeight - box.scrollTop - box.clientHeight < 60; });
//   document.getElementById("chat-form").addEventListener("submit", () => { pinned = true; });

//   function update() {
//     const now = document.body.classList.contains("is-thinking");
//     if (now === thinking) return;
//     thinking = now;
//     if (thinking) {
//       clearTimeout(stopTimer);
//       if (still) paint(0);
//       else if (!frame) { last = 0; frame = requestAnimationFrame(loop); }
//     } else {
//       // keep moving while it fades out, then stop
//       stopTimer = setTimeout(() => { cancelAnimationFrame(frame); frame = null; }, 900);
//     }
//   }

//   addEventListener("resize", resize);
//   addEventListener("pointermove", (e) => { aimX = (e.clientX / innerWidth - 0.5) * 0.6; });
//   new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ["class"] });
//   resize();
//   update();
// })();




// theme 3-gemini
// Enhanced Neural Thinking UI — drop-in module
// Watches the "is-thinking" class on <body>, so app.js needs no changes.
// Optional API: window.NeuralThinking.setStage("reasoning")
// (() => {
//   "use strict";

//   if (window.__neuralThinkingEnhanced) return;
//   window.__neuralThinkingEnhanced = true;

//   const STAGES = [
//     { key: "reading",     label: "Parsing context",       detail: "Breaking down your prompt and key constraints",     ms: 1600 },
//     { key: "mapping",     label: "Connecting concepts",   detail: "Linking related patterns across memory",            ms: 2400 },
//     { key: "reasoning",   label: "Deep reasoning",        detail: "Evaluating paths and checking internal consistency", ms: 3400 },
//     { key: "composing",   label: "Synthesizing response", detail: "Structuring a clear, direct explanation",           ms: 2600 },
//     { key: "polishing",   label: "Refining clarity",      detail: "Verifying details and tightening phrasing",         ms: 2000 }
//   ];

//   const style = document.createElement("style");
//   style.id = "neural-thinking-enhanced-style";
//   style.textContent = `
//     #neural-bg {
//       position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1;
//       pointer-events: none; opacity: 0; transition: opacity .8s ease;
//     }
//     body.is-thinking #neural-bg { opacity: 1; }
//     .sea, #chat-view { transition: opacity .75s ease, background-color .75s ease; }
//     body.is-thinking .sea { opacity: 0.04; }
//     body.is-thinking #chat-view { background-color: rgba(6, 13, 28, 0.34); }

//     .msg {
//       animation: nt-msg-in .36s cubic-bezier(.2,.85,.25,1) both;
//       box-shadow: 0 10px 28px rgba(0, 0, 0, .28);
//     }

//     /* Enhanced Thinking Card */
//     .msg.bot.thinking {
//       position: relative;
//       overflow: hidden;
//       border: 1px solid rgba(125, 211, 252, .22);
//       background:
//         radial-gradient(120% 100% at 0% 0%, rgba(56, 189, 248, .12), transparent 55%),
//         radial-gradient(100% 100% at 100% 100%, rgba(168, 85, 247, .12), transparent 55%),
//         linear-gradient(145deg, rgba(10, 20, 38, .92), rgba(16, 20, 44, .90));
//       backdrop-filter: blur(12px);
//       -webkit-backdrop-filter: blur(12px);
//       box-shadow:
//         0 14px 38px rgba(0, 0, 0, .35),
//         0 0 32px rgba(56, 189, 248, .09),
//         inset 0 1px 0 rgba(255, 255, 255, .08);
//     }
//     .msg.bot.thinking::before {
//       content: "";
//       position: absolute;
//       inset: 0 auto 0 0;
//       width: 2.5px;
//       background: linear-gradient(180deg, #5eead4, #60a5fa, #c084fc, #f472b6);
//       background-size: 100% 200%;
//       animation: nt-edge-flow 3s ease-in-out infinite alternate;
//     }
//     .msg.bot.thinking .msg-text {
//       font-weight: 700;
//       color: transparent;
//       background: linear-gradient(95deg, #5eead4 0%, #93c5fd 30%, #c4b5fd 60%, #f9a8d4 85%, #5eead4 100%) 0 0 / 220% 100%;
//       -webkit-background-clip: text;
//       background-clip: text;
//       animation: nt-shimmer 2.2s linear infinite;
//     }

//     /* Telemetry Panel */
//     .nt-panel {
//       display: flex;
//       flex-direction: column;
//       gap: 9px;
//       margin-top: 10px;
//       width: min(100%, 340px);
//       font: 500 12px/1.45 Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
//       color: rgba(224, 242, 254, .9);
//     }
//     .nt-header {
//       display: flex;
//       align-items: center;
//       justify-content: space-between;
//       gap: 10px;
//     }
//     .nt-status {
//       display: flex;
//       align-items: center;
//       gap: 8px;
//       min-width: 0;
//     }
//     .nt-orb {
//       position: relative;
//       flex: 0 0 8px;
//       width: 8px;
//       height: 8px;
//       border-radius: 50%;
//       background: #67e8f9;
//       box-shadow: 0 0 10px #67e8f9, 0 0 20px rgba(103, 232, 249, .6);
//       animation: nt-orb-pulse 1.6s ease-in-out infinite;
//     }
//     .nt-orb::after {
//       content: "";
//       position: absolute;
//       inset: -4px;
//       border-radius: 50%;
//       border: 1px solid rgba(103, 232, 249, .5);
//       animation: nt-orb-ring 1.6s ease-out infinite;
//     }
//     .nt-label {
//       font-weight: 600;
//       letter-spacing: .01em;
//       color: #f0f9ff;
//       white-space: nowrap;
//       overflow: hidden;
//       text-overflow: ellipsis;
//     }
//     .nt-timer {
//       flex: 0 0 auto;
//       font: 600 11px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
//       color: rgba(165, 243, 252, .85);
//       background: rgba(15, 23, 42, .6);
//       border: 1px solid rgba(125, 211, 252, .2);
//       padding: 3px 7px;
//       border-radius: 999px;
//     }
//     .nt-detail {
//       font-size: 11.5px;
//       color: rgba(191, 219, 254, .68);
//       padding-left: 16px;
//       margin-top: -4px;
//     }

//     /* Segmented Step Pips */
//     .nt-steps {
//       display: grid;
//       grid-template-columns: repeat(5, 1fr);
//       gap: 4px;
//     }
//     .nt-step {
//       position: relative;
//       height: 3px;
//       border-radius: 999px;
//       background: rgba(148, 163, 184, .18);
//       overflow: hidden;
//       transition: background .35s ease;
//     }
//     .nt-step.done {
//       background: linear-gradient(90deg, #5eead4, #60a5fa);
//     }
//     .nt-step.active {
//       background: rgba(96, 165, 250, .28);
//     }
//     .nt-step.active::after {
//       content: "";
//       position: absolute;
//       inset: 0;
//       width: 55%;
//       border-radius: 999px;
//       background: linear-gradient(90deg, transparent, #67e8f9, #c084fc, transparent);
//       animation: nt-scan 1.4s ease-in-out infinite;
//     }

//     /* Mini Neural Viewport */
//     .nt-viewport {
//       position: relative;
//       border-radius: 10px;
//       overflow: hidden;
//       border: 1px solid rgba(148, 163, 184, .18);
//       background:
//         linear-gradient(rgba(148, 163, 184, .05) 1px, transparent 1px) 0 0 / 18px 18px,
//         linear-gradient(90deg, rgba(148, 163, 184, .05) 1px, transparent 1px) 0 0 / 18px 18px,
//         radial-gradient(circle at 50% 50%, rgba(15, 31, 61, .85), rgba(6, 12, 26, .95));
//       box-shadow: inset 0 0 24px rgba(0, 0, 0, .55);
//     }
//     .neural-mini {
//       display: block;
//       width: 100%;
//       height: 88px;
//     }
//     .nt-hud {
//       position: absolute;
//       inset: 6px 8px auto 8px;
//       display: flex;
//       justify-content: space-between;
//       align-items: center;
//       pointer-events: none;
//       font: 600 9.5px/1 ui-monospace, SFMono-Regular, Menlo, monospace;
//       letter-spacing: .06em;
//       text-transform: uppercase;
//       color: rgba(186, 230, 253, .62);
//       text-shadow: 0 1px 4px rgba(0, 0, 0, .8);
//     }
//     .nt-hud-dot {
//       display: inline-block;
//       width: 5px;
//       height: 5px;
//       border-radius: 50%;
//       background: #34d399;
//       margin-right: 5px;
//       box-shadow: 0 0 6px #34d399;
//       vertical-align: middle;
//     }

//     .primary-btn, .secondary-btn, .prompts button, .tool-toggle {
//       transition: transform .12s ease, border-color .2s, filter .2s, box-shadow .2s;
//     }
//     .primary-btn:active, .secondary-btn:active, .prompts button:active, .tool-toggle:active {
//       transform: scale(.96);
//     }

//     @keyframes nt-msg-in { from { opacity: 0; transform: translateY(9px); } to { opacity: 1; transform: translateY(0); } }
//     @keyframes nt-shimmer { to { background-position: -220% 0; } }
//     @keyframes nt-edge-flow { from { background-position: 0% 0%; } to { background-position: 0% 100%; } }
//     @keyframes nt-orb-pulse { 0%,100% { transform: scale(.85); opacity: .75; } 50% { transform: scale(1.18); opacity: 1; } }
//     @keyframes nt-orb-ring { 0% { transform: scale(.7); opacity: .8; } 100% { transform: scale(1.9); opacity: 0; } }
//     @keyframes nt-scan { 0% { transform: translateX(-110%); } 100% { transform: translateX(220%); } }

//     @media (prefers-reduced-motion: reduce) {
//       #neural-bg, .msg, .msg .msg-text, .nt-orb, .nt-orb::after, .nt-step.active::after, .msg.bot.thinking::before {
//         animation: none !important;
//         transition: none !important;
//       }
//     }
//   `;
//   document.head.appendChild(style);

//   const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
//   const rand = (a, b) => a + Math.random() * (b - a);

//   // Subtle pointer parallax target (-1 to 1)
//   const pointer = { tx: 0, ty: 0, x: 0, y: 0 };
//   addEventListener("pointermove", (e) => {
//     pointer.tx = (e.clientX / (innerWidth || 1) - 0.5) * 2;
//     pointer.ty = (e.clientY / (innerHeight || 1) - 0.5) * 2;
//   }, { passive: true });

//   // Pre-rendered radial glow sprites (faster than shadowBlur)
//   const sprites = new Map();
//   function glow(hue) {
//     const key = ((Math.round(hue / 10) * 10) % 360 + 360) % 360;
//     if (!sprites.has(key)) {
//       const c = document.createElement("canvas");
//       c.width = c.height = 128;
//       const g = c.getContext("2d");
//       const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
//       grad.addColorStop(0, `hsla(${key},100%,90%,1)`);
//       grad.addColorStop(0.22, `hsla(${key},95%,66%,.58)`);
//       grad.addColorStop(0.55, `hsla(${key},90%,52%,.14)`);
//       grad.addColorStop(1, `hsla(${key},90%,45%,0)`);
//       g.fillStyle = grad;
//       g.fillRect(0, 0, 128, 128);
//       sprites.set(key, c);
//     }
//     return sprites.get(key);
//   }

//   function createNet(canvas, { spacing, size, wash, onTelemetry }) {
//     const ctx = canvas.getContext("2d");
//     let w = 0, h = 0, nodes = [], links = [], signals = [], sparks = [], motes = [];
//     let frame = null, last = 0, clock = 0, mood = 205, far = null, visible = true;
//     let lastTelemetry = 0;

//     function dot(x, y, r, hue, alpha) {
//       if (alpha <= 0.01 || r <= 0) return;
//       ctx.globalAlpha = Math.min(1, alpha);
//       ctx.drawImage(glow(hue), x - r, y - r, r * 2, r * 2);
//       ctx.globalAlpha = 1;
//     }

//     // Point on a curved axon (quadratic bezier)
//     function at(l, t) {
//       const u = 1 - t;
//       return [
//         u * u * l.a.x + 2 * u * t * l.cx + t * t * l.b.x,
//         u * u * l.a.y + 2 * u * t * l.cy + t * t * l.b.y
//       ];
//     }

//     // Recursive organic dendrite with dendritic spines
//     function grow(paths, spines, x, y, angle, len, level) {
//       const ex = x + Math.cos(angle) * len;
//       const ey = y + Math.sin(angle) * len;
//       const kink = angle + rand(-0.68, 0.68);
//       paths[level].moveTo(x, y);
//       paths[level].quadraticCurveTo(
//         x + Math.cos(kink) * len * 0.54,
//         y + Math.sin(kink) * len * 0.54,
//         ex, ey
//       );
//       if (level > 0) {
//         const sx = (x + ex) / 2 + rand(-3.8, 3.8) * size;
//         const sy = (y + ey) / 2 + rand(-3.8, 3.8) * size;
//         const sr = (level === 3 ? 0.95 : 1.3) * size;
//         spines.moveTo(sx + sr, sy);
//         spines.arc(sx, sy, sr, 0, Math.PI * 2);
//       }
//       if (level === 3) return;
//       grow(paths, spines, ex, ey, angle - rand(0.22, 0.78), len * rand(0.62, 0.8), level + 1);
//       grow(paths, spines, ex, ey, angle + rand(0.22, 0.78), len * rand(0.62, 0.8), level + 1);
//     }

//     function makeNeuron(x, y, z) {
//       const r = 10.5 * size * z;
//       const paths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
//       const arms = 5 + Math.floor(rand(0, 3));
//       const step = (Math.PI * 2) / arms;
//       const angles = Array.from({ length: arms }, (_, i) => i * step + rand(-0.24, 0.24));
//       const spines = new Path2D();
//       angles.forEach((angle) => grow(paths, spines, x, y, angle, rand(22, 38) * size * z, 0));

//       // Star-shaped soma seamlessly tapering into primary dendrites
//       const soma = new Path2D();
//       const valley = (i) => {
//         const angle = angles[i % arms] + step / 2;
//         return [x + Math.cos(angle) * r * 0.72, y + Math.sin(angle) * r * 0.72];
//       };
//       soma.moveTo(...valley(arms - 1));
//       angles.forEach((angle, i) => {
//         soma.quadraticCurveTo(
//           x + Math.cos(angle) * r * 2.05,
//           y + Math.sin(angle) * r * 2.05,
//           ...valley(i)
//         );
//       });

//       return {
//         x, y, z, r, paths, spines, soma,
//         charge: 0, rest: 0, hue: mood, phase: rand(0, Math.PI * 2), out: []
//       };
//     }

//     function build() {
//       const dpr = Math.min(devicePixelRatio || 1, 1.5);
//       w = Math.max(1, canvas.clientWidth);
//       h = Math.max(1, canvas.clientHeight);
//       canvas.width = Math.round(w * dpr);
//       canvas.height = Math.round(h * dpr);
//       ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

//       const cols = Math.max(3, Math.round(w / spacing));
//       const rows = Math.max(2, Math.round(h / spacing));
//       nodes = []; links = []; signals = []; sparks = [];

//       for (let r = 0; r < rows; r++) {
//         for (let c = 0; c < cols; c++) {
//           nodes.push(makeNeuron(
//             (c + rand(0.18, 0.82)) * (w / cols),
//             (r + rand(0.18, 0.82)) * (h / rows),
//             rand(0.55, 1.15)
//           ));
//         }
//       }
//       nodes.sort((p, q) => p.z - q.z);

//       // Ambient drifting glial / bioluminescent dust motes
//       const moteCount = wash ? Math.min(48, Math.round((w * h) / 28000)) : 12;
//       motes = Array.from({ length: moteCount }, () => ({
//         x: rand(0, w), y: rand(0, h),
//         vx: rand(-6, 6), vy: rand(-5, 5),
//         r: rand(1.1, 2.6) * size,
//         phase: rand(0, Math.PI * 2),
//         hue: rand(180, 290)
//       }));

//       // Distant out-of-focus depth layer (rendered once)
//       if (wash) {
//         far = document.createElement("canvas");
//         far.width = w; far.height = h;
//         const g = far.getContext("2d");
//         g.filter = "blur(3px)";
//         g.strokeStyle = "rgba(130, 165, 255, .15)";
//         g.lineWidth = 1.1;
//         for (let i = 0; i < Math.min(nodes.length * 2, 70); i++) {
//           const n = makeNeuron(rand(0, w), rand(0, h), rand(0.28, 0.52));
//           n.paths.forEach((p) => g.stroke(p));
//         }
//       }

//       // Connect each neuron to 2-3 nearest neighbors with curved axons
//       const seen = new Set();
//       nodes.forEach((a, i) => {
//         const neighborCount = i % 3 === 0 ? 3 : 2;
//         nodes
//           .map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)])
//           .filter(([j]) => j !== i)
//           .sort((p, q) => p[1] - q[1])
//           .slice(0, neighborCount)
//           .forEach(([j, d]) => {
//             const key = i < j ? `${i}-${j}` : `${j}-${i}`;
//             if (seen.has(key)) return;
//             seen.add(key);
//             const b = nodes[j];
//             const bend = rand(-0.36, 0.36);
//             const l = {
//               a, b, d,
//               cx: (a.x + b.x) / 2 - (b.y - a.y) * bend,
//               cy: (a.y + b.y) / 2 + (b.x - a.x) * bend
//             };
//             links.push(l);
//             a.out.push({ l, to: b, reverse: false });
//             b.out.push({ l, to: a, reverse: true });
//           });
//       });
//     }

//     function fire(n, hue) {
//       if (!n || clock < n.rest) return;
//       n.rest = clock + rand(0.7, 1.05);
//       n.charge = 1;
//       n.hue = hue;
//       n.out.forEach((o) => {
//         if (signals.length < (wash ? 75 : 32) && Math.random() < 0.82) {
//           signals.push({ ...o, t: 0, speed: rand(0.88, 1.18), hue });
//         }
//       });
//     }

//     function paint(dt) {
//       clock += dt;
//       mood = 235 + 65 * Math.sin(clock * 0.45) + 15 * Math.sin(clock * 0.19); // cyan, indigo, violet, rose

//       pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3);
//       pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3);

//       if (nodes.length && (signals.length < 3 || Math.random() < dt * 1.15)) {
//         fire(nodes[Math.floor(Math.random() * nodes.length)], mood + rand(-18, 22));
//       }

//       signals = signals.filter((s) => {
//         s.t += (dt * 235 * size * s.speed) / Math.max(24, s.l.d);
//         if (s.t < 1) return true;
//         const burst = wash ? 12 : 4;
//         for (let i = 0; i < burst; i++) {
//           const angle = rand(0, Math.PI * 2);
//           const speed = rand(26, 105) * size;
//           sparks.push({
//             x: s.to.x, y: s.to.y,
//             vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
//             life: 1, hue: s.hue + rand(-22, 32)
//           });
//         }
//         if (sparks.length > 180) sparks.splice(0, sparks.length - 180);
//         fire(s.to, s.hue + rand(4, 12));
//         return false;
//       });

//       ctx.globalCompositeOperation = "source-over";
//       ctx.clearRect(0, 0, w, h);

//       if (wash) {
//         const energy = nodes.reduce((sum, n) => sum + n.charge, 0) / (nodes.length || 1);
//         const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
//         bgGrad.addColorStop(0, `hsla(${mood}, 72%, ${8 + energy * 16}%, .92)`);
//         bgGrad.addColorStop(1, `hsla(${mood + 24}, 68%, ${4 + energy * 8}%, .96)`);
//         ctx.fillStyle = bgGrad;
//         ctx.fillRect(0, 0, w, h);
//       }

//       ctx.globalCompositeOperation = "lighter";
//       ctx.lineCap = "round";

//       // Far depth layer with subtle drift + pointer parallax
//       if (wash && far) {
//         const px = Math.sin(clock * 0.18) * 14 - pointer.x * 16;
//         const py = Math.cos(clock * 0.15) * 10 - pointer.y * 12;
//         ctx.drawImage(far, px - 18, py - 14, w + 36, h + 28);
//       }

//       // Ambient drifting motes
//       motes.forEach((m) => {
//         m.x = (m.x + m.vx * dt + w) % w;
//         m.y = (m.y + m.vy * dt + h) % h;
//         const twinkle = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(clock * 1.6 + m.phase));
//         dot(m.x, m.y, m.r * 2.2, m.hue, twinkle);
//       });

//       // Axons, myelin sheaths & synaptic terminal bulbs
//       links.forEach((l) => {
//         const charge = Math.max(l.a.charge, l.b.charge);
//         ctx.beginPath();
//         ctx.moveTo(l.a.x, l.a.y);
//         ctx.quadraticCurveTo(l.cx, l.cy, l.b.x, l.b.y);
//         ctx.strokeStyle = `hsla(${mood}, 72%, 68%, ${0.15 + charge * 0.34})`;
//         ctx.lineWidth = (1.05 + charge * 1.15) * size;
//         ctx.stroke();

//         // Myelin sheath segments (Nodes of Ranvier gaps)
//         ctx.setLineDash([14 * size, 6 * size]);
//         ctx.lineWidth = 4.2 * size;
//         ctx.strokeStyle = `hsla(${mood + 12}, 75%, 66%, ${0.06 + charge * 0.15})`;
//         ctx.stroke();
//         ctx.setLineDash([]);

//         // Synaptic terminal boutons near endpoints
//         const [bx1, by1] = at(l, 0.14);
//         const [bx2, by2] = at(l, 0.86);
//         const boutonAlpha = 0.16 + charge * 0.45;
//         ctx.fillStyle = `hsla(${mood + 18}, 90%, 76%, ${boutonAlpha})`;
//         ctx.beginPath();
//         ctx.arc(bx1, by1, (1.6 + charge) * size, 0, Math.PI * 2);
//         ctx.arc(bx2, by2, (1.6 + charge) * size, 0, Math.PI * 2);
//         ctx.fill();
//       });

//       // Neurons: dendrites, spines, soma, nucleus, shockwaves
//       nodes.forEach((n) => {
//         const c = n.charge;
//         const breathe = 1 + Math.sin(clock * 1.1 + n.phase) * 0.04;

//         if (wash && c > 0.03) dot(n.x, n.y, 175 * n.z, n.hue, c * 0.28);

//         ctx.strokeStyle = `hsla(${n.hue}, 82%, ${58 + c * 24}%, ${Math.min(1, 0.22 * n.z + c * 0.72)})`;
//         n.paths.forEach((path, level) => {
//           ctx.lineWidth = [3.0, 1.9, 1.15, 0.65][level] * n.z * size * breathe;
//           ctx.stroke(path);
//         });
//         ctx.fillStyle = ctx.strokeStyle;
//         ctx.fill(n.spines);

//         if (c > 0.05) {
//           // Illuminated dendrite halo
//           ctx.strokeStyle = `hsla(${n.hue}, 96%, 68%, ${c * 0.15})`;
//           ctx.lineWidth = 9.5 * n.z * size;
//           ctx.stroke(n.paths[0]);
//           ctx.stroke(n.paths[1]);

//           // Dual expanding depolarization rings
//           const r1 = n.r * (1.4 + (1 - c) * 4.8);
//           ctx.strokeStyle = `hsla(${n.hue}, 98%, 82%, ${c * 0.48})`;
//           ctx.lineWidth = 1.4 * size;
//           ctx.beginPath();
//           ctx.arc(n.x, n.y, r1, 0, Math.PI * 2);
//           ctx.stroke();

//           if (c > 0.25) {
//             const r2 = n.r * (1.1 + (1 - c) * 2.8);
//             ctx.strokeStyle = `hsla(${n.hue + 28}, 98%, 88%, ${(c - 0.25) * 0.45})`;
//             ctx.lineWidth = 0.9 * size;
//             ctx.beginPath();
//             ctx.arc(n.x, n.y, r2, 0, Math.PI * 2);
//             ctx.stroke();
//           }
//         }

//         // Cell body (soma)
//         ctx.fillStyle = `hsla(${n.hue}, 86%, ${40 + c * 36}%, ${0.56 + c * 0.44})`;
//         ctx.fill(n.soma);

//         // Inner nucleus core
//         ctx.fillStyle = `hsla(${n.hue - 14}, 100%, ${78 + c * 18}%, ${0.55 + c * 0.45})`;
//         ctx.beginPath();
//         ctx.arc(n.x, n.y, n.r * 0.38 * breathe, 0, Math.PI * 2);
//         ctx.fill();

//         dot(n.x, n.y, n.r * (1.65 + c * 2.5), n.hue, 0.42 + c * 0.75);
//         n.charge *= Math.exp(-dt * 2.65);
//       });

//       // Neurotransmitter sparks
//       sparks = sparks.filter((p) => {
//         p.life -= dt * 1.55;
//         p.x += p.vx * dt;
//         p.y += p.vy * dt;
//         p.vx *= Math.pow(0.94, dt * 60);
//         p.vy *= Math.pow(0.94, dt * 60);
//         if (p.life > 0) dot(p.x, p.y, 4.8 * size * p.life + 1, p.hue, p.life * 0.9);
//         return p.life > 0;
//       });

//       // Action potential impulses with tapered glowing tails
//       signals.forEach((s) => {
//         for (let i = 10; i >= 0; i--) {
//           const t = s.t - i * 0.02;
//           if (t < 0 || t > 1) continue;
//           const [x, y] = at(s.l, s.reverse ? 1 - t : t);
//           dot(x, y, (11.5 - i * 0.95) * size, s.hue, (1 - i / 11) * 0.95);
//         }
//         if (s.t > 0.84) {
//           dot(s.to.x, s.to.y, 26 * size, s.hue, (s.t - 0.84) * 5.2);
//         }
//       });

//       ctx.globalCompositeOperation = "source-over";

//       if (onTelemetry && clock - lastTelemetry > 0.25) {
//         lastTelemetry = clock;
//         onTelemetry(signals.length, nodes.filter((n) => n.charge > 0.25).length);
//       }
//     }

//     function loop(now) {
//       if (!visible) { frame = null; return; }
//       frame = requestAnimationFrame(loop);
//       if (now - last < 32) return; // ~30 fps cap to leave GPU headroom
//       const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.033;
//       last = now;
//       paint(dt);
//     }

//     return {
//       build,
//       start() {
//         if (still) { nodes.slice(0, 5).forEach((n) => fire(n, mood)); paint(0); }
//         else if (!frame && visible) { last = 0; frame = requestAnimationFrame(loop); }
//       },
//       stop() {
//         if (frame) cancelAnimationFrame(frame);
//         frame = null;
//       },
//       setVisible(v) {
//         visible = v;
//         if (!v && frame) { cancelAnimationFrame(frame); frame = null; }
//         else if (v && !still && !frame) { last = 0; frame = requestAnimationFrame(loop); }
//       }
//     };
//   }

//   // Background canvas
//   const bgCanvas = document.createElement("canvas");
//   bgCanvas.id = "neural-bg";
//   bgCanvas.setAttribute("aria-hidden", "true");
//   document.body.appendChild(bgCanvas);
//   const background = createNet(bgCanvas, { spacing: 250, size: 1, wash: true });
//   background.build();

//   // Auto-scroll pinning (safe if elements aren't present)
//   const box = document.getElementById("chat-messages");
//   const form = document.getElementById("chat-form");
//   let pinned = true;
//   if (box) {
//     const scrollDesc = Object.getOwnPropertyDescriptor(Element.prototype, "scrollTop");
//     if (scrollDesc?.get && scrollDesc?.set) {
//       Object.defineProperty(box, "scrollTop", {
//         get() { return scrollDesc.get.call(this); },
//         set(value) { if (pinned) scrollDesc.set.call(this, value); }
//       });
//     }
//     box.addEventListener("scroll", () => {
//       pinned = box.scrollHeight - box.scrollTop - box.clientHeight < 64;
//     }, { passive: true });
//   }
//   form?.addEventListener("submit", () => { pinned = true; });

//   // Thinking state & inline telemetry UI
//   let thinking = false;
//   let mini = null, panel = null, stopTimer = null, stageTimer = null, clockTimer = null;
//   let stageIdx = 0, startTime = 0;
//   let elLabel = null, elDetail = null, elTimer = null, elHudRight = null, elSteps = [];

//   function applyStage(idx) {
//     stageIdx = Math.max(0, Math.min(STAGES.length - 1, idx));
//     const s = STAGES[stageIdx];
//     if (elLabel) elLabel.textContent = s.label;
//     if (elDetail) elDetail.textContent = s.detail;
//     elSteps.forEach((step, i) => {
//       step.classList.toggle("done", i < stageIdx);
//       step.classList.toggle("active", i === stageIdx);
//     });
//   }

//   function scheduleStages() {
//     clearTimeout(stageTimer);
//     applyStage(0);
//     const next = () => {
//       if (!thinking) return;
//       stageIdx = (stageIdx + 1) % STAGES.length;
//       applyStage(stageIdx);
//       stageTimer = setTimeout(next, STAGES[stageIdx].ms);
//     };
//     stageTimer = setTimeout(next, STAGES[0].ms);
//   }

//   function mountInlineUI(bubble) {
//     if (!bubble || bubble.querySelector(".nt-panel")) return;

//     panel = document.createElement("div");
//     panel.className = "nt-panel";
//     panel.setAttribute("role", "status");
//     panel.setAttribute("aria-live", "polite");

//     panel.innerHTML = `
//       <div class="nt-header">
//         <div class="nt-status">
//           <span class="nt-orb" aria-hidden="true"></span>
//           <span class="nt-label"></span>
//         </div>
//         <span class="nt-timer">0.0s</span>
//       </div>
//       <div class="nt-detail"></div>
//       <div class="nt-steps" aria-hidden="true">
//         ${STAGES.map(() => `<span class="nt-step"></span>`).join("")}
//       </div>
//       <div class="nt-viewport" aria-hidden="true">
//         <canvas class="neural-mini"></canvas>
//         <div class="nt-hud">
//           <span><i class="nt-hud-dot"></i>Neural Activity</span>
//           <span class="nt-hud-rate">0 pulses</span>
//         </div>
//       </div>
//     `;

//     bubble.appendChild(panel);
//     elLabel = panel.querySelector(".nt-label");
//     elDetail = panel.querySelector(".nt-detail");
//     elTimer = panel.querySelector(".nt-timer");
//     elHudRight = panel.querySelector(".nt-hud-rate");
//     elSteps = Array.from(panel.querySelectorAll(".nt-step"));

//     const miniCanvas = panel.querySelector(".neural-mini");
//     mini = createNet(miniCanvas, {
//       spacing: 46,
//       size: 0.44,
//       wash: false,
//       onTelemetry(pulseCount, activeNodes) {
//         if (elHudRight) elHudRight.textContent = `${pulseCount} pulses · ${activeNodes} active`;
//       }
//     });
//     mini.build();
//     mini.start();

//     startTime = performance.now();
//     clearInterval(clockTimer);
//     clockTimer = setInterval(() => {
//       if (elTimer) elTimer.textContent = `${((performance.now() - startTime) / 1000).toFixed(1)}s`;
//     }, 100);

//     scheduleStages();
//     if (box) box.scrollTop = box.scrollHeight;
//   }

//   function unmountInlineUI() {
//     clearTimeout(stageTimer);
//     clearInterval(clockTimer);
//     mini?.stop();
//     panel?.remove();
//     mini = panel = elLabel = elDetail = elTimer = elHudRight = null;
//     elSteps = [];
//   }

//   function update() {
//     const now = document.body.classList.contains("is-thinking");
//     if (now === thinking) return;
//     thinking = now;

//     if (thinking) {
//       clearTimeout(stopTimer);
//       background.start();
//       const bubble = box?.querySelector(".msg.bot.thinking");
//       mountInlineUI(bubble);
//     } else {
//       unmountInlineUI();
//       stopTimer = setTimeout(() => { if (!thinking) background.stop(); }, 800);
//     }
//   }

//   // Optional hook if you later wire real streaming events from your backend
//   window.NeuralThinking = {
//     setStage(keyOrIndex) {
//       clearTimeout(stageTimer);
//       if (typeof keyOrIndex === "number") { applyStage(keyOrIndex); return; }
//       const idx = STAGES.findIndex((s) => s.key === keyOrIndex);
//       if (idx >= 0) applyStage(idx);
//     },
//     stages: STAGES.map(({ key, label }) => ({ key, label }))
//   };

//   addEventListener("resize", () => {
//     background.build();
//     if (thinking) {
//       background.start();
//       mini?.build();
//       mini?.start();
//     }
//   }, { passive: true });

//   document.addEventListener("visibilitychange", () => {
//     const vis = document.visibilityState === "visible";
//     background.setVisible(vis && thinking);
//     mini?.setVisible(vis && thinking);
//   });

//   new MutationObserver(update).observe(document.body, {
//     attributes: true,
//     attributeFilter: ["class"]
//   });

//   update();
// })();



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
