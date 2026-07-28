/* Lumina Orbit — opening mission
   A glowing ship drifts through a field of rings for exactly six seconds.
   Blue spheres add light, red drift asteroids cost a little of it back.
   No visible countdown — only the score climbing. */
(function () {
  const RUN_MS = 6000;
  const READY_MS = 550;

  const canvas = document.getElementById("game-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const panel = canvas.closest(".mission-inner");
  const scoreEl = document.querySelector("[data-hud-score]");
  const veil = document.querySelector(".countdown-veil");
  const modal = document.querySelector(".mission-modal");
  const modalScore = document.querySelector("[data-modal-score]");
  const modalCta = document.querySelector("[data-modal-cta]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0, H = 0, DPR = 1;
  let ship = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  let keys = {};
  let pointerActive = false;
  let rings = [], spheres = [], asteroids = [], particles = [];
  let score = 0;
  let running = false;
  let startTime = 0;
  let rafId = null;
  let ended = false;

  function resize() {
    const rect = panel.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function initField() {
    rings = Array.from({ length: 4 }, (_, i) => ({
      x: rand(0.15, 0.85) * W,
      y: rand(0.15, 0.85) * H,
      r: rand(40, 90),
      speed: rand(0.06, 0.14) * (Math.random() > 0.5 ? 1 : -1),
      angle: rand(0, Math.PI * 2),
      hue: i % 2 === 0 ? "ice" : "violet",
    }));
    spheres = [];
    asteroids = [];
    particles = [];
    ship.x = W / 2; ship.y = H / 2; ship.tx = W / 2; ship.ty = H / 2;
  }

  function spawnSphere() {
    spheres.push({ x: rand(30, W - 30), y: rand(30, H - 30), r: 8, phase: Math.random() * 10 });
  }
  function spawnAsteroid() {
    asteroids.push({ x: rand(30, W - 30), y: -20, vy: rand(0.6, 1.1), vx: rand(-0.2, 0.2), r: rand(9, 14), rot: rand(0, 7) });
  }
  function burst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      particles.push({
        x, y,
        vx: rand(-2.2, 2.2), vy: rand(-2.2, 2.2),
        life: 1, color,
      });
    }
  }

  function updateShipTarget(x, y) {
    ship.tx = Math.max(14, Math.min(W - 14, x));
    ship.ty = Math.max(14, Math.min(H - 14, y));
  }

  canvas.addEventListener("pointerdown", (e) => { pointerActive = true; setFromEvent(e); });
  canvas.addEventListener("pointermove", (e) => { if (pointerActive || e.pointerType === "mouse") setFromEvent(e); });
  window.addEventListener("pointerup", () => { pointerActive = false; });
  function setFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    updateShipTarget(e.clientX - rect.left, e.clientY - rect.top);
  }

  canvas.setAttribute("tabindex", "0");
  window.addEventListener("keydown", (e) => {
    if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","a","s","d","W","A","S","D"].includes(e.key)) {
      keys[e.key.toLowerCase()] = true;
      if (e.key.startsWith("Arrow")) e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

  function applyKeys(dt) {
    const speed = 260 * dt;
    if (keys["arrowup"] || keys["w"]) ship.ty -= speed;
    if (keys["arrowdown"] || keys["s"]) ship.ty += speed;
    if (keys["arrowleft"] || keys["a"]) ship.tx -= speed;
    if (keys["arrowright"] || keys["d"]) ship.tx += speed;
    ship.tx = Math.max(14, Math.min(W - 14, ship.tx));
    ship.ty = Math.max(14, Math.min(H - 14, ship.ty));
  }

  function drawRing(r) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, r.r, r.r * 0.42, 0, 0, Math.PI * 2);
    ctx.strokeStyle = r.hue === "ice" ? "rgba(142,201,255,0.35)" : "rgba(167,139,250,0.32)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  function drawShip() {
    const angle = Math.atan2(ship.vy, ship.vx) || -Math.PI / 2;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(angle + Math.PI / 2);
    const grad = ctx.createRadialGradient(0, 4, 1, 0, 4, 22);
    grad.addColorStop(0, "rgba(142,201,255,0.9)");
    grad.addColorStop(1, "rgba(142,201,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 6, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(8, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-8, 10);
    ctx.closePath();
    ctx.fillStyle = "#f3f6fd";
    ctx.fill();
    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  function drawSphere(s) {
    const pulse = 1 + Math.sin((performance.now() / 260) + s.phase) * 0.12;
    ctx.save();
    ctx.translate(s.x, s.y);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r * 2.4 * pulse);
    grad.addColorStop(0, "rgba(142,201,255,0.95)");
    grad.addColorStop(1, "rgba(142,201,255,0)");
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, s.r * 2.4 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#eaf5ff";
    ctx.beginPath(); ctx.arc(0, 0, s.r * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawAsteroid(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.rot);
    ctx.fillStyle = "rgba(255,107,122,0.85)";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rr = a.r * (0.8 + (i % 2) * 0.3);
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawParticles(dt) {
    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.life -= dt * 1.6;
      ctx.globalAlpha = Math.max(p.life, 0);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  let lastSpawnSphere = 0, lastSpawnAsteroid = 0, lastT = 0;

  function loop(t) {
    if (!lastT) lastT = t;
    const dt = Math.min((t - lastT) / 1000, 0.05);
    lastT = t;
    const elapsed = t - startTime;

    ctx.clearRect(0, 0, W, H);

    rings.forEach((r) => { r.angle += r.speed * dt; drawRing(r); });

    if (running) {
      applyKeys(dt);
      ship.vx = (ship.tx - ship.x);
      ship.vy = (ship.ty - ship.y);
      ship.x += ship.vx * Math.min(dt * 9, 1);
      ship.y += ship.vy * Math.min(dt * 9, 1);

      if (t - lastSpawnSphere > 480) { spawnSphere(); lastSpawnSphere = t; }
      if (t - lastSpawnAsteroid > 900) { spawnAsteroid(); lastSpawnAsteroid = t; }

      asteroids.forEach((a) => { a.x += a.vx; a.y += a.vy; });
      asteroids = asteroids.filter((a) => a.y < H + 30);

      spheres = spheres.filter((s) => {
        const d = Math.hypot(s.x - ship.x, s.y - ship.y);
        if (d < s.r + 14) {
          score += 10;
          burst(s.x, s.y, "#8ec9ff");
          return false;
        }
        return true;
      });
      asteroids = asteroids.filter((a) => {
        const d = Math.hypot(a.x - ship.x, a.y - ship.y);
        if (d < a.r + 12) {
          score = Math.max(0, score - 5);
          burst(a.x, a.y, "#ff6b7a");
          panel.classList.add("hit-flash");
          setTimeout(() => panel.classList.remove("hit-flash"), 160);
          return false;
        }
        return true;
      });

      if (scoreEl) scoreEl.textContent = score;

      if (elapsed >= RUN_MS) {
        endRun();
      }
    }

    spheres.forEach(drawSphere);
    asteroids.forEach(drawAsteroid);
    drawShip();
    drawParticles(dt);

    if (!ended) rafId = requestAnimationFrame(loop);
  }

  function endRun() {
    running = false;
    ended = true;
    if (scoreEl) scoreEl.textContent = score;
    setTimeout(showModal, 420);
  }

  function showModal() {
    if (modalScore) modalScore.textContent = score;
    if (modal) {
      modal.classList.add("visible");
      modal.setAttribute("aria-hidden", "false");
      if (modalCta) modalCta.focus({ preventScroll: true });
    }
    document.dispatchEvent(new CustomEvent("lumina:mission-complete", { detail: { score } }));
  }

  function startRun() {
    resize();
    initField();
    score = 0;
    if (scoreEl) scoreEl.textContent = "0";
    if (veil) veil.classList.remove("hidden");
    setTimeout(() => {
      if (veil) veil.classList.add("hidden");
      running = true;
      ended = false;
      startTime = performance.now();
      lastSpawnSphere = startTime; lastSpawnAsteroid = startTime; lastT = 0;
      rafId = requestAnimationFrame(loop);
    }, READY_MS);
  }

  window.addEventListener("resize", () => { if (!running) resize(); });

  function boot() {
    resize();
    initField();
    // idle ambient frame before the run begins (rings only)
    let idleRaf;
    function idleLoop(t) {
      ctx.clearRect(0, 0, W, H);
      rings.forEach((r) => { r.angle += 0.008; drawRing(r); });
      idleRaf = requestAnimationFrame(idleLoop);
    }
    idleRaf = requestAnimationFrame(idleLoop);

    // Launch automatically shortly after paint so the mission is the first thing seen.
    setTimeout(() => {
      cancelAnimationFrame(idleRaf);
      startRun();
    }, reduceMotion ? 200 : 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
