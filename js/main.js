(function () {
  "use strict";

  /* ---- Header scroll state ---- */
  const header = document.querySelector(".site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---- Mobile drawer ---- */
  const navToggle = document.querySelector(".nav-toggle");
  const drawer = document.querySelector(".mobile-drawer");
  const drawerClose = document.querySelector(".mobile-drawer-close");
  function closeDrawer() { if (drawer) drawer.classList.remove("open"); }
  if (navToggle && drawer) {
    navToggle.addEventListener("click", () => drawer.classList.add("open"));
    if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
    drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeDrawer));
  }

  /* ---- Scroll hint fade-in on hero ---- */
  const scrollHint = document.querySelector(".scroll-hint");
  if (scrollHint) {
    setTimeout(() => scrollHint.classList.add("visible"), 1200);
  }

  /* ---- Reveal on scroll ---- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && revealEls.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach((el, i) => { el.style.setProperty("--i", i % 6); io.observe(el); });
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---- Ambient particle field (behind everything) ---- */
  const particleCanvas = document.getElementById("particle-canvas");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (particleCanvas && !reduceMotion) {
    const pctx = particleCanvas.getContext("2d");
    let pw, ph, dpr, dots;
    function sizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      pw = window.innerWidth; ph = window.innerHeight;
      particleCanvas.width = pw * dpr; particleCanvas.height = ph * dpr;
      particleCanvas.style.width = pw + "px"; particleCanvas.style.height = ph + "px";
      pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function seedDots() {
      const count = Math.min(70, Math.floor((pw * ph) / 22000));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * pw,
        y: Math.random() * ph,
        r: Math.random() * 1.4 + 0.3,
        speed: Math.random() * 0.15 + 0.03,
        drift: Math.random() * Math.PI * 2,
        driftSpeed: (Math.random() - 0.5) * 0.0006,
        alpha: Math.random() * 0.5 + 0.15,
      }));
    }
    sizeCanvas(); seedDots();
    window.addEventListener("resize", () => { sizeCanvas(); seedDots(); });
    function loop() {
      pctx.clearRect(0, 0, pw, ph);
      dots.forEach((d) => {
        d.y -= d.speed;
        d.drift += d.driftSpeed;
        d.x += Math.sin(d.drift) * 0.15;
        if (d.y < -5) { d.y = ph + 5; d.x = Math.random() * pw; }
        pctx.beginPath();
        pctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        pctx.fillStyle = `rgba(180,205,255,${d.alpha})`;
        pctx.fill();
      });
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---- Orbit diagram: draggable nodes drift around the core ---- */
  const orbitDiagram = document.querySelector(".orbit-diagram");
  if (orbitDiagram) {
    const nodes = Array.from(orbitDiagram.querySelectorAll(".orbit-node"));
    const radius = orbitDiagram.clientWidth * 0.42;
    const state = nodes.map((n, i) => ({
      el: n,
      angle: (i / nodes.length) * Math.PI * 2,
      speed: reduceMotion ? 0 : 0.0026,
      dragging: false,
    }));

    function place(s, t) {
      const r = orbitDiagram.clientWidth * 0.42;
      const cx = orbitDiagram.clientWidth / 2, cy = orbitDiagram.clientHeight / 2;
      if (!s.dragging) s.angle += s.speed;
      const x = cx + Math.cos(s.angle) * r - s.el.offsetWidth / 2;
      const y = cy + Math.sin(s.angle) * r * 0.9 - s.el.offsetHeight / 2;
      s.el.style.transform = `translate(${x}px, ${y}px)`;
    }
    function animate(t) {
      state.forEach((s) => place(s, t));
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    state.forEach((s) => {
      let start = null;
      s.el.style.position = "absolute";
      s.el.style.top = "0"; s.el.style.left = "0";
      s.el.addEventListener("pointerdown", (e) => {
        s.dragging = true;
        s.el.setPointerCapture(e.pointerId);
      });
      s.el.addEventListener("pointermove", (e) => {
        if (!s.dragging) return;
        const rect = orbitDiagram.getBoundingClientRect();
        const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
        s.angle = Math.atan2(e.clientY - cy, (e.clientX - cx) / 1);
      });
      s.el.addEventListener("pointerup", () => { s.dragging = false; });
    });
  }

  /* ---- FAQ accordion ---- */
  document.querySelectorAll(".faq-item").forEach((item) => {
    const q = item.querySelector(".faq-q");
    const a = item.querySelector(".faq-a");
    if (!q || !a) return;
    q.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      item.closest(".faq-list").querySelectorAll(".faq-item.open").forEach((other) => {
        if (other !== item) {
          other.classList.remove("open");
          other.querySelector(".faq-a").style.maxHeight = null;
          other.querySelector(".faq-q").setAttribute("aria-expanded", "false");
        }
      });
      item.classList.toggle("open", !isOpen);
      q.setAttribute("aria-expanded", String(!isOpen));
      a.style.maxHeight = !isOpen ? a.scrollHeight + "px" : null;
    });
  });

  /* ---- Contact form (static — no backend) ---- */
  const form = document.querySelector(".contact-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const msgEl = form.querySelector(".form-msg");
      const name = form.querySelector("#name").value.trim();
      const email = form.querySelector("#email").value.trim();
      const message = form.querySelector("#message").value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      if (!name || !message || !emailOk) {
        msgEl.classList.remove("success");
        msgEl.classList.add("error");
        const dict = window.LuminaI18n && window.LuminaI18n.getDict(localStorage.getItem("lumina-lang") || "en");
        msgEl.textContent = (dict && dict.contact && dict.contact.error) || "Please fill in every field with a valid email.";
        return;
      }
      msgEl.classList.remove("error");
      msgEl.classList.add("success");
      const dict = window.LuminaI18n && window.LuminaI18n.getDict(localStorage.getItem("lumina-lang") || "en");
      msgEl.textContent = (dict && dict.contact && dict.contact.success) || "Message received. We'll be in touch soon.";
      form.reset();
    });
  }

  /* ---- Mission modal: single CTA always moves forward into the site ---- */
  const modal = document.querySelector(".mission-modal");
  const modalCta = document.querySelector("[data-modal-cta]");
  if (modal && modalCta) {
    modalCta.addEventListener("click", () => {
      modal.classList.remove("visible");
      modal.setAttribute("aria-hidden", "true");
      const target = document.querySelector("#technology") || document.querySelector("section:not(.hero)");
      if (target) target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    });
    // Accessibility: Escape also dismisses and moves forward, never traps focus.
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("visible")) modalCta.click();
    });
  }

  /* ---- Footer year ---- */
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
