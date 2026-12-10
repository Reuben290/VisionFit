/* VisionFit — motion layer: smooth scroll, cursor, spotlight, magnetic, tilt, reveal, nav, parallax. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---- smooth scrolling ---- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4) });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  } else {
    document.documentElement.style.scrollBehavior = "smooth";
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -20 });
    else (target === 0 ? window : document.querySelector(target))?.scrollIntoView?.({ behavior: "smooth" }) ?? window.scrollTo({ top: 0, behavior: "smooth" });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id.length < 2 || !document.querySelector(id)) return;
    e.preventDefault();
    scrollTo(id === "#top" ? 0 : id);
    document.querySelectorAll(".dropdown.is-open").forEach(closeDrop);
  });

  /* ---- custom cursor ---- */
  const cursor = document.querySelector(".cursor");
  const mouse = { x: innerWidth / 2, y: innerHeight / 2 };
  if (fine && !reduce) {
    document.documentElement.classList.add("has-cursor");
    const dot = cursor.querySelector(".cursor__dot");
    const ring = cursor.querySelector(".cursor__ring");
    const label = cursor.querySelector(".cursor__label");
    const r = { x: mouse.x, y: mouse.y };
    addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; dot.style.transform = `translate(${mouse.x}px,${mouse.y}px)`; }, { passive: true });
    (function loop() {
      r.x = lerp(r.x, mouse.x, 0.18); r.y = lerp(r.y, mouse.y, 0.18);
      ring.style.transform = `translate(${r.x}px,${r.y}px)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", (e) => {
      const t = e.target.closest("a, button, .card, input[type=range], .swatch, [data-cursor]");
      cursor.classList.toggle("is-hover", !!t && !!t.dataset.cursor);
      label.textContent = t?.dataset.cursor || "";
      ring.style.borderColor = t && !t.dataset.cursor ? "var(--accent)" : "";
    });
    addEventListener("mousedown", () => cursor.classList.add("is-down"));
    addEventListener("mouseup", () => cursor.classList.remove("is-down"));
    document.addEventListener("mouseleave", () => (cursor.style.opacity = 0));
    document.addEventListener("mouseenter", () => (cursor.style.opacity = 1));
  }

  /* ---- cursor spotlight on dark sections ---- */
  document.querySelectorAll(".spotlight").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - b.left}px`);
      el.style.setProperty("--my", `${e.clientY - b.top}px`);
    });
  });

  /* ---- magnetic buttons ---- */
  function magnet(el) {
    if (!fine || reduce || el._mag) return;
    el._mag = true;
    const strength = el.classList.contains("totop") ? 0.5 : 0.35;
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect();
      const x = e.clientX - (b.left + b.width / 2), y = e.clientY - (b.top + b.height / 2);
      el.style.transform = `translate(${x * strength}px, ${y * strength}px)`;
      el.style.transition = "transform .15s linear";
    });
    el.addEventListener("pointerleave", () => {
      el.style.transition = "transform .6s cubic-bezier(.34,1.56,.64,1)";
      el.style.transform = "";
    });
  }

  /* ---- tilt cards ---- */
  function tilt(el) {
    if (!fine || reduce || el._tilt) return;
    el._tilt = true;
    const max = el.classList.contains("tile") ? 6 : 8;
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      el.classList.add("is-tilting");
      el.style.setProperty("--ry", `${(px - 0.5) * max * 2}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * max * 2}deg`);
      el.style.setProperty("--gx", `${px * 100}%`);
      el.style.setProperty("--gy", `${py * 100}%`);
    });
    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-tilting");
      el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
    });
  }

  /* ---- scroll reveal + counters ---- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const el = en.target;
      el.classList.add("is-in");
      io.unobserve(el);
      el.querySelectorAll?.(".count").forEach(countUp);
      el.dispatchEvent(new CustomEvent("reveal"));
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

  function countUp(el) {
    const to = +el.dataset.to, t0 = performance.now(), dur = 1600;
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  function refresh(root = document) {
    // stagger siblings
    root.querySelectorAll(".reveal:not(.is-in)").forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
      el.style.setProperty("--rd", `${Math.min(sibs.indexOf(el), 6) * 0.07}s`);
      io.observe(el);
    });
    root.querySelectorAll(".magnetic").forEach(magnet);
    root.querySelectorAll(".tilt").forEach(tilt);
  }

  /* ---- sticky nav (hide on scroll down) + progress ---- */
  const nav = document.getElementById("nav");
  const toTop = document.getElementById("toTop");
  const prog = document.getElementById("toTopProg");
  let lastY = 0;
  function onScroll() {
    const y = scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    nav.classList.toggle("is-hidden", y > 400 && y > lastY && !nav.matches(":hover, :focus-within"));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    toTop.classList.toggle("is-show", y > innerHeight * 0.8);
    prog.style.strokeDashoffset = 132 - 132 * (y / max || 0);
  }
  addEventListener("scroll", onScroll, { passive: true });
  toTop.addEventListener("click", () => scrollTo(0));

  /* ---- dropdowns ---- */
  function closeDrop(d) { d.classList.remove("is-open"); d.querySelector(".dropdown__toggle").setAttribute("aria-expanded", "false"); }
  function openDrop(d) {
    document.querySelectorAll(".dropdown.is-open").forEach((o) => o !== d && closeDrop(o));
    d.classList.add("is-open"); d.querySelector(".dropdown__toggle").setAttribute("aria-expanded", "true");
  }
  document.querySelectorAll(".dropdown").forEach((d) => {
    let timer;
    const btn = d.querySelector(".dropdown__toggle");
    btn.addEventListener("click", () => (d.classList.contains("is-open") ? closeDrop(d) : openDrop(d)));
    if (fine) {
      d.addEventListener("mouseenter", () => { clearTimeout(timer); openDrop(d); });
      d.addEventListener("mouseleave", () => { timer = setTimeout(() => closeDrop(d), 180); });
    }
    d.addEventListener("keydown", (e) => {
      const items = [...d.querySelectorAll("[role=menuitem]")];
      const i = items.indexOf(document.activeElement);
      if (e.key === "Escape") { closeDrop(d); btn.focus(); }
      if (e.key === "ArrowDown") { e.preventDefault(); openDrop(d); items[(i + 1) % items.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
    });
  });
  document.addEventListener("click", (e) => { if (!e.target.closest(".dropdown")) document.querySelectorAll(".dropdown.is-open").forEach(closeDrop); });

  /* ---- 3D parallax (mouse + scroll) ---- */
  const layers = [...document.querySelectorAll(".parallax")];
  const hero = document.getElementById("hero");
  const p = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!reduce) {
    hero.addEventListener("pointermove", (e) => { p.tx = e.clientX / innerWidth - 0.5; p.ty = e.clientY / innerHeight - 0.5; });
    (function loop() {
      p.x = lerp(p.x, p.tx, 0.06); p.y = lerp(p.y, p.ty, 0.06);
      const sy = Math.min(scrollY, innerHeight);
      layers.forEach((l) => {
        const d = +l.dataset.depth;
        l.style.transform = `translate3d(${-p.x * 60 * d}px, ${-p.y * 40 * d + sy * d * 0.5}px, 0) rotateY(${p.x * 6 * d}deg) rotateX(${-p.y * 6 * d}deg)`;
      });
      requestAnimationFrame(loop);
    })();
  }

  window.FX = { refresh, scrollTo, toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg; t.classList.add("is-show");
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("is-show"), 2600);
  } };

  addEventListener("load", () => document.body.classList.add("is-loaded"));
  setTimeout(() => document.body.classList.add("is-loaded"), 600);
  onScroll();
})();
