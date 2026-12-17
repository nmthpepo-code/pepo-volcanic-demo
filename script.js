(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const prefersLite =
    reduceMotion ||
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
  const heatCursor = document.getElementById("heatCursor");
  const eruptFlash = document.getElementById("eruptFlash");
  const projectsDrop = document.getElementById("projectsDrop");
  const projectsBtn = document.getElementById("projectsBtn");
  const projectsMenu = document.getElementById("projectsMenu");

  let ticking = false;
  let pointerX = 0.58;
  let pointerY = 0.72;
  let mqMobile = window.matchMedia("(max-width: 720px)");

  /* —— Dropdown —— */
  function setDropOpen(open) {
    if (!projectsDrop || !projectsBtn || !projectsMenu) return;
    projectsDrop.classList.toggle("is-open", open);
    projectsBtn.setAttribute("aria-expanded", String(open));
    if (open) projectsMenu.removeAttribute("hidden");
    else if (mqMobile.matches) projectsMenu.setAttribute("hidden", "");
    else projectsMenu.removeAttribute("hidden");
  }

  function isDropOpen() {
    return projectsDrop?.classList.contains("is-open");
  }

  projectsBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setDropOpen(!isDropOpen());
  });

  projectsDrop?.addEventListener("mouseenter", () => {
    if (!mqMobile.matches) setDropOpen(true);
  });
  projectsDrop?.addEventListener("mouseleave", () => {
    if (!mqMobile.matches) setDropOpen(false);
  });

  projectsMenu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      setDropOpen(false);
      setMenuOpen(false);
    });
  });

  /* —— Mobile menu —— */
  function setMenuOpen(open) {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Menü bezárása" : "Menü megnyitása");
    document.body.style.overflow = open ? "hidden" : "";
    if (!open) setDropOpen(false);
  }

  navToggle?.addEventListener("click", () => {
    setMenuOpen(!nav.classList.contains("is-open"));
  });

  menuLinks.forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("click", (e) => {
    if (projectsDrop && !projectsDrop.contains(e.target)) setDropOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      setDropOpen(false);
      setMenuOpen(false);
    }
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
    projectsBtn?.classList.toggle("is-active", current === "projektek");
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
    setDropOpen(false);
    onScroll();
    resizeCanvas();
    if (reduceMotion) drawStaticBackdrop();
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
      if (heatCursor && !reduceMotion) {
        heatCursor.style.left = `${e.clientX}px`;
        heatCursor.style.top = `${e.clientY}px`;
      }
    },
    { passive: true }
  );

  /* —— Volcanic canvas —— */
  let w = 0;
  let h = 0;
  let dpr = 1;
  let ctx = null;
  let raf = 0;
  const embers = [];
  const smoke = [];
  const sparks = [];
  let lastErupt = 0;
  let erupting = 0;

  function resizeCanvas() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function crater() {
    const baseX = w >= 900 ? 0.40 : 0.50;
    return {
      x: w * baseX + (pointerX - 0.5) * 18,
      y: h * 0.28 + (pointerY - 0.5) * 8,
    };
  }

  function spawnEmber(fromCrater = false) {
    const c = crater();
    const fromPool = !fromCrater && Math.random() > 0.35;
    return {
      x: fromCrater ? c.x + (Math.random() - 0.5) * w * 0.08 : Math.random() * w,
      y: fromCrater ? c.y : fromPool ? h * (0.78 + Math.random() * 0.2) : h + Math.random() * 30,
      vx: (Math.random() - 0.5) * (fromCrater ? 1.4 : 0.45),
      vy: fromCrater ? -(1.6 + Math.random() * 2.8) : -(0.35 + Math.random() * 1.5),
      r: fromCrater ? 1.6 + Math.random() * 2.8 : 0.8 + Math.random() * 2.2,
      life: 0.55 + Math.random() * 0.45,
      decay: 0.003 + Math.random() * 0.006,
      hue: 14 + Math.random() * 32,
    };
  }

  function spawnSmoke() {
    const c = crater();
    return {
      x: c.x + (Math.random() - 0.5) * 36,
      y: c.y - 8,
      vx: (Math.random() - 0.35) * 0.45,
      vy: -(0.25 + Math.random() * 0.55),
      r: 18 + Math.random() * 34,
      life: 0.7 + Math.random() * 0.3,
      decay: 0.0012 + Math.random() * 0.002,
    };
  }

  function spawnSpark() {
    const c = crater();
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
    const spd = 2.4 + Math.random() * 4.2;
    return {
      x: c.x,
      y: c.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      r: 1.2 + Math.random() * 2,
      life: 1,
      decay: 0.012 + Math.random() * 0.02,
      hue: 20 + Math.random() * 25,
    };
  }

  function drawSky(t) {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#050201");
    sky.addColorStop(0.38, "#120605");
    sky.addColorStop(0.7, "#1c0804");
    sky.addColorStop(1, "#2c0c04");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const pulse = 0.18 + Math.sin(t * 0.0011) * 0.06 + erupting * 0.12;
    const glow = ctx.createRadialGradient(w * 0.58, h * 0.32, 10, w * 0.55, h * 0.55, h * 0.7);
    glow.addColorStop(0, `rgba(255, 90, 10, ${0.16 + pulse})`);
    glow.addColorStop(0.45, `rgba(180, 20, 0, ${0.1 + pulse * 0.4})`);
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }

  function mountainPath(shift, peakY, left, right) {
    const c = crater();
    ctx.beginPath();
    ctx.moveTo(left, h);
    ctx.lineTo(left + w * 0.04, h * 0.86);
    ctx.lineTo(c.x - w * 0.18 + shift, peakY + h * 0.16);
    ctx.lineTo(c.x - w * 0.055 + shift, peakY + h * 0.025);
    ctx.lineTo(c.x - w * 0.02 + shift, peakY);
    ctx.lineTo(c.x + w * 0.02 + shift, peakY);
    ctx.lineTo(c.x + w * 0.07 + shift, peakY + h * 0.04);
    ctx.lineTo(c.x + w * 0.22 + shift, peakY + h * 0.2);
    ctx.lineTo(right - w * 0.02, h * 0.84);
    ctx.lineTo(right, h);
    ctx.closePath();
  }

  function drawRidges() {
    ctx.fillStyle = "#0a0403";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.18, h * 0.58);
    ctx.lineTo(w * 0.32, h * 0.66);
    ctx.lineTo(w * 0.48, h * 0.54);
    ctx.lineTo(w * 0.7, h * 0.64);
    ctx.lineTo(w * 0.88, h * 0.52);
    ctx.lineTo(w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();

    ctx.fillStyle = "#070302";
    ctx.beginPath();
    ctx.moveTo(0, h * 0.8);
    ctx.lineTo(w * 0.22, h * 0.68);
    ctx.lineTo(w * 0.4, h * 0.76);
    ctx.lineTo(w * 0.62, h * 0.66);
    ctx.lineTo(w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
  }

  function drawVolcano() {
    const c = crater();
    mountainPath((pointerX - 0.5) * 10, c.y, -20, w + 20);
    const rock = ctx.createLinearGradient(c.x, c.y, c.x, h);
    rock.addColorStop(0, "#1a0c08");
    rock.addColorStop(0.45, "#120704");
    rock.addColorStop(1, "#070301");
    ctx.fillStyle = rock;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = "#2a1208";
    ctx.beginPath();
    ctx.moveTo(c.x - w * 0.12, c.y + h * 0.08);
    ctx.lineTo(c.x + w * 0.02, c.y);
    ctx.lineTo(c.x + w * 0.18, h * 0.7);
    ctx.lineTo(c.x - w * 0.2, h);
    ctx.fill();
    ctx.restore();
  }

  function drawCraterGlow(t) {
    const c = crater();
    const beat = 0.55 + Math.sin(t * 0.004) * 0.2 + erupting * 0.45;
    const g = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y + 8, 90 + beat * 40);
    g.addColorStop(0, `rgba(255, 230, 160, ${0.85 * beat})`);
    g.addColorStop(0.25, `rgba(255, 120, 20, ${0.7 * beat})`);
    g.addColorStop(0.6, `rgba(180, 20, 0, ${0.28 * beat})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(c.x - 160, c.y - 120, 320, 280);

    ctx.fillStyle = `rgba(20, 6, 2, ${0.85})`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 6, w * 0.034, h * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255, 90, 10, ${0.55 + beat * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y + 6, w * 0.022, h * 0.007, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function lavaFlow(t, ox, width, amp) {
    const c = crater();
    const base = h * 0.82;
    ctx.beginPath();
    ctx.moveTo(c.x + ox - width, c.y + 10);
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const p = i / steps;
      const x =
        c.x + ox +
        Math.sin(t * 0.0014 + p * 5 + ox) * amp * (0.3 + p) +
        p * ox * 2.4;
      const y = c.y + 10 + (base - c.y) * Math.pow(p, 0.92);
      ctx.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const p = i / steps;
      const x =
        c.x + ox + width * (1 - p * 0.35) +
        Math.sin(t * 0.0014 + p * 5 + ox) * amp * (0.3 + p) +
        p * ox * 2.4;
      const y = c.y + 10 + (base - c.y) * Math.pow(p, 0.92);
      ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawLavaRivers(t) {
    const flows = [
      { ox: -28, width: 14, amp: 12 },
      { ox: 6, width: 20, amp: 16 },
      { ox: 36, width: 12, amp: 11 },
    ];
    for (const f of flows) {
      ctx.save();
      ctx.shadowColor = "rgba(255, 80, 0, 0.85)";
      ctx.shadowBlur = prefersLite ? 8 : 18;
      lavaFlow(t, f.ox, f.width, f.amp);
      const lg = ctx.createLinearGradient(0, crater().y, 0, h * 0.85);
      lg.addColorStop(0, "rgba(255, 210, 90, 0.95)");
      lg.addColorStop(0.25, "rgba(255, 90, 10, 0.95)");
      lg.addColorStop(0.7, "rgba(180, 20, 0, 0.8)");
      lg.addColorStop(1, "rgba(80, 8, 0, 0.5)");
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      lavaFlow(t * 1.1, f.ox, f.width * 0.35, f.amp * 0.6);
      ctx.fillStyle = "rgba(255, 200, 80, 0.35)";
      ctx.fill();
      ctx.restore();
    }
  }

  function magmaY(x, t, layer) {
    return (
      h * 0.78 +
      Math.sin(x * 0.006 + t * 0.0011 + layer) * 18 +
      Math.sin(x * 0.016 + t * 0.002 + layer * 1.7) * 9 +
      Math.sin(x * 0.04 + t * 0.0035) * 4 +
      (pointerX - 0.5) * 16 * (x / w)
    );
  }

  function drawMagma(t) {
    const layers = [
      { a: 0.55, color0: "rgba(90, 12, 0, 0.0)", color1: "rgba(80, 10, 0, 0.85)" },
      { a: 0.22, color0: "rgba(255, 70, 0, 0.0)", color1: "rgba(200, 30, 0, 0.7)" },
      { a: 0, color0: "rgba(255, 160, 40, 0.0)", color1: "rgba(255, 80, 10, 0.55)" },
    ];
    layers.forEach((layer, li) => {
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, magmaY(0, t, li) + layer.a * 20);
      const steps = prefersLite ? 10 : 18;
      for (let i = 1; i <= steps; i++) {
        const x = (w / steps) * i;
        ctx.lineTo(x, magmaY(x, t, li) + layer.a * 20);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      const g = ctx.createLinearGradient(0, h * 0.7, 0, h);
      g.addColorStop(0, layer.color0);
      g.addColorStop(0.4, layer.color1);
      g.addColorStop(1, "rgba(20, 4, 0, 0.95)");
      ctx.fillStyle = g;
      ctx.fill();
    });

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < (prefersLite ? 3 : 6); i++) {
      const x = ((t * 0.02 + i * 137) % (w + 80)) - 40;
      const y = magmaY(x, t, 1) + 10;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, 40 + (i % 3) * 12);
      rg.addColorStop(0, "rgba(255, 200, 80, 0.22)");
      rg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rg;
      ctx.fillRect(x - 50, y - 40, 100, 80);
    }
    ctx.restore();
  }

  function drawCracks(t) {
    const c = crater();
    ctx.save();
    ctx.globalAlpha = 0.22 + Math.sin(t * 0.001) * 0.06;
    ctx.strokeStyle = "rgba(255, 90, 20, 0.75)";
    ctx.lineWidth = 1.4;
    const origins = [
      [c.x - w * 0.12, h * 0.62],
      [c.x + w * 0.08, h * 0.7],
      [c.x + w * 0.18, h * 0.58],
    ];
    for (const [ox, oy] of origins) {
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      let x = ox;
      let y = oy;
      for (let i = 0; i < 5; i++) {
        x += Math.sin(t * 0.0004 + i + ox) * 22 + (i % 2 ? 14 : -10);
        y += 16 + i * 8;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawParticles(list, kind, t) {
    for (const p of list) {
      p.x += p.vx + (pointerX - 0.5) * (kind === "smoke" ? 0.35 : 0.12);
      p.y += p.vy;
      p.life -= p.decay;
      if (kind === "spark") p.vy += 0.04;

      if (p.life <= 0 || p.y < -40) {
        if (kind === "ember") Object.assign(p, spawnEmber(Math.random() > 0.7));
        else if (kind === "smoke") Object.assign(p, spawnSmoke());
        else p.life = 0;
        continue;
      }

      if (kind === "smoke") {
        ctx.beginPath();
        ctx.fillStyle = `rgba(40, 22, 16, ${p.life * 0.18})`;
        ctx.arc(p.x, p.y, p.r * (1.15 - p.life * 0.3), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.fillStyle = `hsla(${p.hue}, 100%, ${55 + p.life * 22}%, ${p.life * 0.9})`;
        ctx.arc(p.x, p.y, p.r * Math.max(0.2, p.life), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (kind === "spark") {
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].life <= 0) list.splice(i, 1);
      }
    }
  }

  function maybeErupt(t) {
    if (prefersLite) return;
    if (t - lastErupt > 7200 + Math.random() * 4000) {
      lastErupt = t;
      erupting = 1;
      for (let i = 0; i < 28; i++) sparks.push(spawnSpark());
      for (let i = 0; i < 12; i++) embers.push(spawnEmber(true));
      eruptFlash?.classList.add("is-on");
      setTimeout(() => eruptFlash?.classList.remove("is-on"), 180);
    }
    erupting *= 0.94;
  }

  function drawScene(t) {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    drawSky(t);
    drawRidges();
    drawVolcano();
    drawCracks(t);
    drawCraterGlow(t);
    drawLavaRivers(t);
    drawMagma(t);
    if (!prefersLite) drawParticles(smoke, "smoke", t);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawParticles(embers, "ember", t);
    drawParticles(sparks, "spark", t);
    ctx.restore();
  }

  function drawStaticBackdrop() {
    if (!ctx) return;
    drawScene(0);
  }

  function tick(t) {
    maybeErupt(t);
    drawScene(t);
    raf = requestAnimationFrame(tick);
  }

  if (canvas) {
    ctx = canvas.getContext("2d", { alpha: false });
    resizeCanvas();
    const emberCount = prefersLite ? 22 : 70;
    const smokeCount = prefersLite ? 0 : 18;
    for (let i = 0; i < emberCount; i++) embers.push(spawnEmber(false));
    for (let i = 0; i < smokeCount; i++) smoke.push(spawnSmoke());
    if (reduceMotion) {
      drawStaticBackdrop();
    } else {
      raf = requestAnimationFrame(tick);
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) cancelAnimationFrame(raf);
        else raf = requestAnimationFrame(tick);
      });
    }
  }
})();
