(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prefersLite =
    reduceMotion ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);

  if (prefersLite) document.body.classList.add("is-lite");

  const layers = [...document.querySelectorAll("[data-speed]")];
  const nav = document.getElementById("nav");
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const toTop = document.getElementById("toTop");
  const sections = [...document.querySelectorAll("main section[id]")];
  const menuLinks = [...document.querySelectorAll(".nav__menu a[data-section]")];
  const canvas = document.getElementById("volcano");

  let ticking = false;
  let pointerX = 0.5;
  let pointerY = 0.75;

  /* —— Mobile menu —— */
  function setMenuOpen(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Menü bezárása" : "Menü megnyitása");
    document.body.style.overflow = open ? "hidden" : "";
  }

  navToggle?.addEventListener("click", () => {
    setMenuOpen(!nav.classList.contains("is-open"));
  });

  menuLinks.forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenuOpen(false);
  });

  /* —— Scroll UI —— */
  function setActiveSection() {
    const y = window.scrollY + window.innerHeight * 0.35;
    let current = "";
    for (const section of sections) {
      if (section.offsetTop <= y) current = section.id;
    }
    for (const link of menuLinks) {
      link.classList.toggle("is-active", link.dataset.section === current);
    }
  }

  function update() {
    const y = window.scrollY || window.pageYOffset;

    if (nav) {
      nav.classList.toggle("is-solid", y > window.innerHeight * 0.55);
    }

    if (toTop) {
      toTop.hidden = y < window.innerHeight * 0.85;
    }

    if (!reduceMotion) {
      for (const el of layers) {
        const speed = Number(el.dataset.speed) || 0;
        const rect = el.parentElement?.getBoundingClientRect();
        if (!rect) continue;
        const local = -rect.top;
        el.style.transform = `translate3d(0, ${local * speed}px, 0)`;
      }
    }

    setActiveSection();
    ticking = false;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    setMenuOpen(false);
    onScroll();
    resizeCanvas();
  }, { passive: true });

  update();

  toTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* —— Pointer heat —— */
  window.addEventListener(
    "pointermove",
    (e) => {
      pointerX = e.clientX / window.innerWidth;
      pointerY = e.clientY / window.innerHeight;
    },
    { passive: true }
  );

  /* —— Volcanic canvas —— */
  if (!canvas || reduceMotion) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  let w = 0;
  let h = 0;
  let dpr = 1;
  let raf = 0;
  const particles = [];
  const particleCount = prefersLite ? 28 : 55;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnParticle(fromBottom = true) {
    const x = Math.random() * w;
    return {
      x,
      y: fromBottom ? h + Math.random() * 40 : Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.4 + Math.random() * 1.4),
      r: 1 + Math.random() * 2.4,
      life: 0.5 + Math.random() * 0.5,
      decay: 0.002 + Math.random() * 0.004,
      hue: 18 + Math.random() * 28,
    };
  }

  for (let i = 0; i < particleCount; i++) {
    particles.push(spawnParticle(false));
  }

  function drawLavaRiver(t) {
    const baseY = h * 0.78;
    const sway = Math.sin(t * 0.0006) * 18;
    const mousePull = (pointerX - 0.5) * 40;

    const grad = ctx.createLinearGradient(0, baseY - 80, 0, h);
    grad.addColorStop(0, "rgba(255, 120, 20, 0)");
    grad.addColorStop(0.35, "rgba(255, 70, 0, 0.22)");
    grad.addColorStop(0.7, "rgba(180, 20, 0, 0.45)");
    grad.addColorStop(1, "rgba(40, 8, 0, 0.7)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, baseY + sway);

    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const px = (w / steps) * i;
      const wave =
        Math.sin(t * 0.0012 + i * 0.9) * 22 +
        Math.sin(t * 0.0007 + i * 1.7) * 12 +
        mousePull * (i / steps);
      ctx.lineTo(px, baseY + wave + sway * 0.3);
    }

    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // molten crest glow
    const glow = ctx.createRadialGradient(
      w * pointerX,
      h * Math.max(0.55, pointerY),
      20,
      w * pointerX,
      h * Math.max(0.55, pointerY),
      w * 0.45
    );
    glow.addColorStop(0, "rgba(255, 140, 40, 0.16)");
    glow.addColorStop(0.5, "rgba(255, 50, 0, 0.06)");
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  function drawCracks(t) {
    ctx.save();
    ctx.globalAlpha = 0.18 + Math.sin(t * 0.001) * 0.05;
    ctx.strokeStyle = "rgba(255, 90, 20, 0.7)";
    ctx.lineWidth = 1.2;
    const origins = [
      [w * 0.2, h * 0.92],
      [w * 0.55, h * 0.95],
      [w * 0.8, h * 0.9],
    ];
    for (const [ox, oy] of origins) {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      let x = ox;
      let y = oy;
      for (let i = 0; i < 5; i++) {
        x += (Math.sin(t * 0.0004 + i + ox) * 30) + (i % 2 ? 18 : -12);
        y -= 28 + i * 10;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function tick(t) {
    ctx.clearRect(0, 0, w, h);

    // deep atmosphere
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#070302");
    sky.addColorStop(0.55, "#140805");
    sky.addColorStop(1, "#2a0c04");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawLavaRiver(t);
    drawCracks(t);

    for (const p of particles) {
      p.x += p.vx + (pointerX - 0.5) * 0.15;
      p.y += p.vy;
      p.life -= p.decay;

      if (p.life <= 0 || p.y < -20) {
        Object.assign(p, spawnParticle(true));
        continue;
      }

      ctx.beginPath();
      ctx.fillStyle = `hsla(${p.hue}, 100%, ${55 + p.life * 20}%, ${p.life * 0.85})`;
      ctx.shadowColor = `hsla(${p.hue}, 100%, 50%, 0.8)`;
      ctx.shadowBlur = 8;
      ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    raf = requestAnimationFrame(tick);
  }

  resizeCanvas();
  raf = requestAnimationFrame(tick);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(tick);
    }
  });
})();
