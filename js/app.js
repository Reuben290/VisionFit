/* VisionFit — product demo logic. Everything runs locally in the browser. */
(() => {
  const { garmentSVG, WARDROBE, SLOT, pairScore, hexToHsl } = window.VF;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const byId = (id) => WARDROBE.find((w) => w.id === id);
  const slotOf = (it) => SLOT[it.type];

  /** Wire a chip group; returns a getter for the current value. */
  function chips(el, onChange) {
    el.addEventListener("click", (e) => {
      const c = e.target.closest(".chip");
      if (!c) return;
      $$(".chip", el).forEach((x) => x.classList.toggle("is-on", x === c));
      onChange?.(c.dataset.v ?? c.dataset.f);
    });
    return () => $(".chip.is-on", el)?.dataset.v ?? $(".chip.is-on", el)?.dataset.f;
  }
  const setChip = (el, v) => $$(".chip", el).forEach((x) => x.classList.toggle("is-on", (x.dataset.v ?? x.dataset.f) === v));

  /* ================= HERO RAIL ================= */
  const hook = `<svg class="hanger__hook" viewBox="0 0 40 34"><path d="M20 30 L20 20 Q20 14 25 12 Q30 9 28 4 Q25 0 20 2" fill="none" stroke="#c9c0b2" stroke-width="2.2" stroke-linecap="round"/><path d="M2 32 L20 22 L38 32" fill="none" stroke="#c9c0b2" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const railItems = [
    { g: { type: "tee", color: "#1d1c1b", fabric: "cotton", length: 30 }, n: "Boxy tee", c: "Black / 01" },
    { g: { type: "hoodie", color: "#e2541b", fabric: "knit" }, n: "Street hoodie", c: "Blood orange / 02" },
    { g: { type: "shirt", color: "#2a2622", pattern: "kente", fabric: "cotton" }, n: "Kente shirt", c: "Heritage / 03" },
    { g: { type: "jacket", color: "#d9d3c7", fabric: "cotton" }, n: "Field jacket", c: "Concept / 04" },
  ];
  $("#heroRail").innerHTML = railItems
    .map((r, i) => `<div class="hanger" style="--d:${-i * 1.3}s">${hook}<div class="hanger__g">${garmentSVG(r.g)}</div><p class="hanger__tag mono"><b>${r.n}</b>${r.c}</p></div>`)
    .join("");

  /* ================= CLOSET ================= */
  const grid = $("#closetGrid");
  const matcher = $("#matcher");
  let filter = "all", query = "", selected = null;

  const tagLine = (it) => [it.colorName, it.pattern !== "solid" ? it.pattern : null, it.fabric].filter(Boolean).join(" · ");
  const haystack = (it) => `${it.name} ${it.type} ${slotOf(it)} ${it.colorName} ${it.pattern} ${it.fabric} ${it.concept ? "concept" : ""}`.toLowerCase();
  const SYN = { pants: "trousers", jeans: "denim", shoes: "sneaker boot", sneakers: "sneaker", tshirt: "tee", "t-shirt": "tee", top: "top", blue: "blue indigo navy sky", red: "red rust burgundy orange", brown: "brown cognac khaki sand", green: "olive green" };

  function matches(it) {
    if (filter === "concept" ? !it.concept : filter !== "all" && slotOf(it) !== filter) return false;
    if (!query) return true;
    const h = haystack(it);
    return query.split(/\s+/).filter(Boolean).every((w) => {
      const stem = w.replace(/s$/, "");
      const alts = (SYN[w] || SYN[stem] || stem).split(" ");
      return alts.some((a) => h.includes(a));
    });
  }

  function renderCloset() {
    const items = WARDROBE.filter(matches);
    const scores = selected ? Object.fromEntries(WARDROBE.map((w) => [w.id, w.id === selected.id ? null : pairScore(selected, w).score])) : {};
    grid.innerHTML = items.length
      ? items
          .map((it, i) => {
            const s = scores[it.id];
            const compatibleSlot = selected && slotOf(it) !== slotOf(selected) && !(slotOf(it) === "dress" && ["top", "bottom"].includes(slotOf(selected))) && !(slotOf(selected) === "dress" && ["top", "bottom"].includes(slotOf(it)));
            const cls = selected ? (it.id === selected.id ? "is-sel" : compatibleSlot && s >= 0.7 ? "is-match" : "is-dim") : "";
            return `<button class="card ${cls}" data-id="${it.id}" style="--i:${i * 0.03}s" data-cursor="Match">
              ${it.concept ? '<span class="card__badge">Concept</span>' : ""}
              ${selected && it.id !== selected.id && compatibleSlot ? `<span class="card__score">${Math.round(s * 100)}</span>` : ""}
              <div class="card__img">${garmentSVG(it)}</div>
              <p class="card__name">${it.name}</p>
              <p class="card__tags mono">${tagLine(it)}</p>
            </button>`;
          })
          .join("")
      : `<p class="closet__empty">Nothing tagged "${query}". Try a colour, a fabric or a garment.</p>`;
  }

  function renderMatcher() {
    if (!selected) return;
    const slot = slotOf(selected);
    const others = WARDROBE.filter((w) => {
      const s = slotOf(w);
      if (w.id === selected.id || s === slot) return false;
      if (slot === "dress" && ["top", "bottom"].includes(s)) return false;
      if (s === "dress" && ["top", "bottom"].includes(slot)) return false;
      return true;
    })
      .map((w) => ({ w, ...pairScore(selected, w) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);
    matcher.innerHTML = `<p class="mono matcher__label">What goes with this?</p>
      <div class="matcher__hero">${garmentSVG(selected)}<div><b>${selected.name}</b><small class="mono dim">${tagLine(selected)}</small></div></div>
      <ul class="matcher__list">${others
        .map((o, i) => `<li style="--i:${i * 0.06}s">${garmentSVG(o.w)}<div>${o.w.name}<small>${o.why[0].toUpperCase() + o.why.slice(1)}</small></div><span class="mono">${Math.round(o.score * 100)}</span></li>`)
        .join("")}</ul>`;
  }

  grid.addEventListener("click", (e) => {
    const c = e.target.closest(".card");
    if (!c) return;
    const it = byId(+c.dataset.id);
    selected = selected?.id === it.id ? null : it;
    if (!selected) matcher.innerHTML = `<p class="mono matcher__label">What goes with this?</p><div class="matcher__empty"><p>Pick any item.</p><small>Matches are scored on colour harmony, pattern rules and formality.</small></div>`;
    renderMatcher();
    renderCloset();
  });
  chips($("#closetFilters"), (v) => { filter = v; renderCloset(); });
  $("#closetSearch").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderCloset(); });
  renderCloset();

  /* ================= DRESS ME ================= */
  const OCC = {
    campus: { f: 1.5, label: "Campus", note: "Relaxed enough for a lecture hall, sharp enough for the group project." },
    interview: { f: 4.5, label: "Interview", note: "Interview code: structured pieces, one pattern at most." },
    date: { f: 3, label: "Date", note: "Date night: one piece with personality, the rest quiet." },
    wedding: { f: 4.5, label: "Wedding", note: "Wedding guest: dressed up, nothing that competes with the couple." },
    church: { f: 4, label: "Church", note: "Sunday best: covered, polished, comfortable for a long service." },
    beach: { f: 1, label: "Beach", note: "Beach: light, breathable, nothing you mind getting sandy." },
    gym: { f: 1, label: "Gym", note: "Gym: only pieces you can move and sweat in." },
  };
  const ratings = {}; // item id -> affinity from thumbs up/down
  let ranked = [], rankIdx = 0, current = null;

  const tempEl = $("#temp");
  const getSky = chips($("#sky"), () => run());
  const getOcc = chips($("#occasion"), () => run());
  const getMood = chips($("#mood"), () => run());
  tempEl.addEventListener("input", () => { $("#tempOut").textContent = `${tempEl.value}°C`; });
  tempEl.addEventListener("change", () => run());

  function combos() {
    const real = WARDROBE;
    const by = (s) => real.filter((w) => slotOf(w) === s);
    const out = [];
    const outers = [null, ...by("outer")];
    for (const sh of by("shoes"))
      for (const o of outers) {
        for (const t of by("top")) for (const b of by("bottom")) out.push({ top: t, bottom: b, shoes: sh, outer: o });
        for (const d of by("dress")) out.push({ dress: d, shoes: sh, outer: o });
      }
    return out;
  }
  const pieces = (c) => [c.dress, c.top, c.outer, c.bottom, c.shoes].filter(Boolean);

  function scoreOutfit(c, ctx) {
    const ps = pieces(c);
    const occ = OCC[ctx.occ];
    const reasons = [];
    let s = 0;

    // formality
    const fAvg = ps.reduce((a, p) => a + p.formality, 0) / ps.length;
    s += 1 - Math.abs(fAvg - occ.f) / 4;
    ps.forEach((p) => (s -= Math.max(0, Math.abs(p.formality - occ.f) - 2) * 0.15));

    // weather
    const need = ctx.temp < 5 ? 12 : ctx.temp < 12 ? 10 : ctx.temp < 18 ? 8 : ctx.temp < 25 ? 6 : 4;
    const warm = ps.reduce((a, p) => a + p.warmth, 0);
    s -= Math.abs(warm - need) * 0.06;
    if (ctx.temp < 16 && !c.outer) s -= 0.4;
    if (ctx.temp > 27 && c.outer) s -= 0.5;
    if (ctx.temp < 18 && (c.bottom?.type === "shorts" || c.dress?.warmth === 1)) s -= 0.4;
    if (ctx.sky === "rain") ps.forEach((p) => { if (p.fabric === "suede" || p.fabric === "silk") s -= 0.5; });

    // occasion hard-ish rules
    if (ctx.occ === "gym") ps.forEach((p) => { if (!["tee", "shorts", "sneaker"].includes(p.type) || p.fabric === "leather") s -= 0.8; });
    if (ctx.occ === "beach" && (c.bottom?.type === "shorts" || c.dress)) s += 0.25;
    if (["interview", "wedding", "church"].includes(ctx.occ) && ps.some((p) => ["hoodie", "shorts"].includes(p.type))) s -= 0.6;

    // colour harmony
    let pairSum = 0, n = 0, best = null, worst = null;
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        if (ps[j].type === "sneaker" || ps[j].type === "boot") continue;
        const r = pairScore(ps[i], ps[j]);
        pairSum += r.score; n++;
        if (!best || r.score > best.score) best = r;
        if (!worst || r.score < worst.score) worst = r;
      }
    s += (pairSum / Math.max(n, 1)) * 1.2;

    // mood
    const sat = ps.filter((p) => { const h = hexToHsl(p.color); return h.s > 0.35 && h.l > 0.2 && h.l < 0.8; }).length + ps.filter((p) => p.pattern !== "solid").length;
    if (ctx.mood === "bold") s += Math.min(sat, 2) * 0.18;
    if (ctx.mood === "quiet") s -= sat * 0.15;
    if (ctx.mood === "cosy") s += ps.filter((p) => p.fabric === "knit" || p.warmth >= 4).length * 0.15;

    // wear history + learned taste
    const recent = ps.filter((p) => p.last <= 2);
    s -= recent.length * 0.12;
    ps.forEach((p) => (s += ratings[p.id] || 0));
    const gem = ps.find((p) => p.last >= 45 && !p.concept);
    const concept = ps.find((p) => p.concept);
    if (gem) s += 0.08;

    // explanations
    reasons.push(occ.note);
    const wx = ctx.temp < 12 ? `${ctx.temp}°C: layered up with the ${c.outer?.name.toLowerCase() || "warmest pieces"}.` : ctx.temp < 18 ? `${ctx.temp}°C mornings call for a layer you can take off by noon.` : ctx.temp > 27 ? `${ctx.temp}°C: kept it to breathable single layers.` : `${ctx.temp}°C is easy weather; no extra layer needed.`;
    reasons.push(ctx.sky === "rain" ? `Rain forecast, so no suede or silk. ${wx}` : wx);
    if (best) reasons.push(best.why[0].toUpperCase() + best.why.slice(1) + ".");
    if (concept) reasons.push(`Includes your concept ${concept.type}, so you can see it with what you own before making it.`);
    else if (gem) reasons.push(`Brings back your ${gem.name.toLowerCase()}, unworn for ${gem.last} days.`);
    else if (recent.length) reasons.push(`Heads up: you wore the ${recent[0].name.toLowerCase()} ${recent[0].last === 1 ? "yesterday" : "recently"}.`);

    return { s, reasons };
  }

  const ctx = () => ({ temp: +tempEl.value, sky: getSky(), occ: getOcc(), mood: getMood() });

  function run(roulette = false) {
    const c = ctx();
    const scored = combos().map((o) => ({ o, ...scoreOutfit(o, c) }));
    scored.sort((a, b) => b.s - a.s);
    ranked = scored;
    const max = scored[0].s, min = scored[Math.min(scored.length - 1, 400)].s;
    scored.forEach((r) => (r.pct = Math.max(42, Math.min(98, Math.round(60 + ((r.s - min) / (max - min || 1)) * 38)))));
    rankIdx = roulette ? Math.floor(Math.random() * Math.min(40, scored.length)) : 0;
    show(true);
  }

  function show(animate) {
    const r = ranked[rankIdx];
    current = r.o;
    const c = ctx();
    $("#dressContext").textContent = `${OCC[c.occ].label} · ${c.temp}°C · ${c.sky}${rankIdx ? ` · option ${rankIdx + 1}` : ""}`;
    $("#dressScore").textContent = `${r.pct}% match`;
    const order = [["outer", r.o.outer], ["dress", r.o.dress], ["top", r.o.top], ["bottom", r.o.bottom], ["shoes", r.o.shoes]];
    const fl = $("#flatlay");
    const paint = () => {
      fl.classList.remove("is-spinning");
      fl.innerHTML = order.filter(([, it]) => it).map(([k, it], i) => `<div class="piece piece--${k}" style="--i:${i * 0.08}s">${garmentSVG(it)}<span>${it.name}</span></div>`).join("");
      $("#why").innerHTML = r.reasons.map((t, i) => `<li style="--i:${0.2 + i * 0.07}s">${t}</li>`).join("");
    };
    if (animate && fl.children.length) { fl.classList.add("is-spinning"); setTimeout(paint, 300); } else paint();
    $$(".rate__btn").forEach((b) => b.classList.remove("is-on"));
    $("#rateMsg").textContent = "";
    renderAvatar();
    renderPersona();
  }

  $("#dressBtn").addEventListener("click", () => {
    if (!ranked.length) return run();
    rankIdx = (rankIdx + 1) % Math.min(ranked.length, 12);
    show(true);
  });
  $("#rouletteBtn").addEventListener("click", () => run(true));
  $$(".rate__btn").forEach((b) =>
    b.addEventListener("click", () => {
      const v = +b.dataset.r;
      $$(".rate__btn").forEach((x) => x.classList.toggle("is-on", x === b));
      pieces(current).forEach((p) => (ratings[p.id] = (ratings[p.id] || 0) + v * 0.06));
      $("#rateMsg").textContent = v > 0 ? "Noted. More like this." : "Got it. Showing you something else.";
      if (v < 0) setTimeout(() => { rankIdx = (rankIdx + 1) % ranked.length; show(true); }, 700);
    })
  );
  $("#wearBtn").addEventListener("click", () => {
    pieces(current).forEach((p) => { p.wears++; p.last = 0; });
    if (pieces(current).some((p) => ["kente", "ankara"].includes(p.pattern))) unlock("kente");
    renderTracker();
    window.FX.toast("Logged to today. Cost per wear updated.");
  });

  /* ================= AVATAR ================= */
  const SKINS = ["#f3d7c1", "#e0b48f", "#c68b5e", "#a0663f", "#7a4a2c", "#4f2f1d", "#3a2216"];
  const av = { skin: SKINS[4], hair: "fade", build: 1 };
  $("#skin").innerHTML = SKINS.map((c) => `<button class="swatch ${c === av.skin ? "is-on" : ""}" style="--c:${c}" data-c="${c}" aria-label="Skin tone ${c}"></button>`).join("");
  $("#skin").addEventListener("click", (e) => {
    const s = e.target.closest(".swatch"); if (!s) return;
    av.skin = s.dataset.c;
    $$("#skin .swatch").forEach((x) => x.classList.toggle("is-on", x === s));
    renderAvatar();
  });
  chips($("#hair"), (v) => { av.hair = v; renderAvatar(); });
  $("#build").addEventListener("input", (e) => {
    av.build = +e.target.value;
    $("#buildOut").textContent = av.build < 0.92 ? "Slim" : av.build < 1.06 ? "Regular" : av.build < 1.16 ? "Broad" : "Plus";
    renderAvatar();
  });

  function hairSVG(kind, skin) {
    const hc = "#1b1411";
    switch (kind) {
      case "afro": return { back: "", front: `<circle cx="100" cy="28" r="40" fill="${hc}"/><circle cx="72" cy="40" r="18" fill="${hc}"/><circle cx="128" cy="40" r="18" fill="${hc}"/>`, under: true };
      case "locs": return { back: [70, 80, 90, 110, 120, 130].map((x, i) => `<rect x="${x - 4}" y="30" width="8" height="${70 + (i % 3) * 14}" rx="4" fill="${hc}"/>`).join(""), front: `<path d="M74 34 Q76 6 100 6 Q124 6 126 34 Q114 22 100 22 Q86 22 74 34Z" fill="${hc}"/>` };
      case "long": return { back: `<path d="M72 30 Q70 4 100 4 Q130 4 128 30 L134 118 Q100 128 66 118 Z" fill="#2b1c14"/>`, front: `<path d="M74 36 Q76 6 100 6 Q124 6 126 36 Q118 18 96 20 Q82 22 74 36Z" fill="#2b1c14"/>` };
      case "wrap": return { back: "", front: `<path d="M72 34 Q66 -4 100 -6 Q140 -4 128 34 Q100 24 72 34Z" fill="#e2541b"/><path d="M76 20 Q100 4 126 22 M74 28 Q100 12 128 30" stroke="#f2b705" stroke-width="3" fill="none"/><circle cx="120" cy="2" r="9" fill="#e2541b"/>` };
      case "hijab": return { back: `<path d="M66 40 Q62 0 100 -2 Q138 0 134 40 L140 92 Q100 104 60 92 Z" fill="#3e4a5c"/>`, front: `<path d="M70 44 Q66 2 100 0 Q134 2 130 44 Q128 20 100 18 Q72 20 70 44Z" fill="#3e4a5c"/><path d="M76 60 Q100 80 124 60 L130 90 Q100 100 70 90Z" fill="#3e4a5c"/>`, hideNeck: true };
      default: return { back: "", front: `<path d="M75 34 Q74 8 100 8 Q126 8 125 34 Q122 22 100 20 Q78 22 75 34Z" fill="${hc}"/>` };
    }
  }

  function figureSVG(o, a) {
    const b = a.build;
    const nest = (g, x, y, w, h, extra = "") => garmentSVG(g, `x="${x}" y="${y}" width="${w}" height="${h}" ${extra}`);
    const hair = hairSVG(a.hair, a.skin);
    const showLegs = !o.bottom || o.bottom.type !== "trousers";
    const bottom = o.bottom ? { ...o.bottom, length: o.bottom.type === "trousers" ? 70 : o.bottom.length } : null;
    return `<svg viewBox="0 -10 200 490" xmlns="http://www.w3.org/2000/svg">
      ${hair.back}
      <g transform="translate(100 0) scale(${b} 1) translate(-100 0)">
        ${showLegs ? `<rect x="${78 - (b - 1) * 10}" y="250" width="20" height="170" rx="9" fill="${a.skin}"/><rect x="${102 + (b - 1) * 10}" y="250" width="20" height="170" rx="9" fill="${a.skin}"/>` : ""}
        ${(o.top?.type === "tee" || o.dress) && !o.outer ? `<path d="M34 146 L38 258 M166 146 L162 258" stroke="${a.skin}" stroke-width="15" stroke-linecap="round"/>` : ""}
        <circle cx="38" cy="262" r="9" fill="${a.skin}"/><circle cx="162" cy="262" r="9" fill="${a.skin}"/>
        ${bottom ? nest(bottom, 0, 236, 200, 220) : ""}
        ${o.dress ? nest(o.dress, 0, 64, 200, 340, 'preserveAspectRatio="none"') : ""}
        ${o.top ? nest(o.top, 0, 70, 200, 220) : ""}
        ${o.outer ? nest({ ...o.outer, length: 50 }, -4, 66, 208, 226) : ""}
      </g>
      ${o.shoes ? nest(o.shoes, 50, 398 - (o.shoes.type === "boot" ? 8 : 0), 56, 62) + nest(o.shoes, 96, 398 - (o.shoes.type === "boot" ? 8 : 0), 56, 62) : ""}
      ${hair.hideNeck ? "" : `<rect x="91" y="56" width="18" height="26" rx="6" fill="${a.skin}"/>`}
      <ellipse cx="100" cy="38" rx="24" ry="28" fill="${a.skin}"/>
      <ellipse cx="91" cy="38" rx="2.2" ry="3" fill="#1b1411"/><ellipse cx="109" cy="38" rx="2.2" ry="3" fill="#1b1411"/>
      <path d="M93 52 Q100 56 107 52" stroke="#1b1411" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/>
      ${hair.front}
    </svg>`;
  }

  function renderAvatar() {
    if (!current) return;
    $("#fig").innerHTML = figureSVG(current, av);
  }
  const stage = $("#stage");
  let night = false;
  chips($("#scene"), (v) => {
    stage.className = `stage scene-${v}` + (night ? " is-night" : "");
    $("#stageTag").textContent = `${$("#scene .is-on").textContent} · ${night ? "night" : "day"}`;
  });
  const replay = (cls) => { const f = $("#fig"); f.classList.remove("is-spin", "is-walk"); void f.offsetWidth; f.classList.add(cls); };
  $("#spinBtn").addEventListener("click", () => replay("is-spin"));
  $("#walkBtn").addEventListener("click", () => replay("is-walk"));
  $("#nightBtn").addEventListener("click", (e) => {
    night = !night;
    stage.classList.toggle("is-night", night);
    e.currentTarget.textContent = night ? "Day light" : "Night light";
    $("#stageTag").textContent = `${$("#scene .is-on").textContent} · ${night ? "night" : "day"}`;
  });

  /* ================= STUDIO ================= */
  const COLORS = { black: "#1d1c1b", white: "#f4f1ea", ecru: "#efe7d6", cream: "#efe2c6", grey: "#9b968d", gray: "#9b968d", navy: "#1f2a44", blue: "#2f5fa7", sky: "#9cc3e6", olive: "#5b6142", green: "#2f6b45", sage: "#9aae8f", red: "#b3261e", burgundy: "#6b1f2a", rust: "#b4471a", orange: "#e2541b", yellow: "#f2b705", gold: "#c99a2e", pink: "#e9a3b4", lavender: "#b7a6d6", purple: "#5b3f8c", brown: "#5a3a26", camel: "#b8875a", khaki: "#b5a283", sand: "#e6dcc6", lime: "#d8f24a" };
  const studio = { type: "hoodie", color: "#e2541b", colorName: "orange", pattern: "solid", fabric: "knit", length: 40 };
  const SWATCH_KEYS = ["orange", "black", "ecru", "olive", "navy", "lavender", "burgundy", "camel", "sage"];
  $("#sColor").innerHTML =
    SWATCH_KEYS.map((k) => `<button class="swatch ${k === "orange" ? "is-on" : ""}" style="--c:${COLORS[k]}" data-k="${k}" aria-label="${k}"></button>`).join("") +
    `<label class="swatch swatch--custom" aria-label="Custom colour"><input type="color" id="sCustom" value="#e2541b"/></label>`;
  $("#sColor").addEventListener("click", (e) => {
    const s = e.target.closest(".swatch[data-k]"); if (!s) return;
    studio.color = COLORS[s.dataset.k]; studio.colorName = s.dataset.k;
    drawStudio();
  });
  $("#sCustom").addEventListener("input", (e) => { studio.color = e.target.value; studio.colorName = "custom"; drawStudio(false); });
  chips($("#sType"), (v) => { studio.type = v; drawStudio(); });
  chips($("#sPattern"), (v) => { studio.pattern = v; drawStudio(); });
  chips($("#sFabric"), (v) => { studio.fabric = v; drawStudio(); });
  $("#sLen").addEventListener("input", (e) => { studio.length = +e.target.value; drawStudio(false); });

  const lenName = (l) => (l < 18 ? "Cropped" : l < 34 ? "Short" : l < 50 ? "Regular" : "Long");
  function drawStudio(anim = true) {
    const g = $("#studioGarment");
    g.innerHTML = garmentSVG(studio);
    g.className = `studio__garment fab-${studio.fabric}`;
    if (anim) { void g.offsetWidth; g.classList.add("is-swap"); }
    $("#lenOut").textContent = lenName(studio.length);
    $("#sLen").value = studio.length;
    $("#studioSpec").innerHTML = `<span>${studio.colorName} ${studio.pattern !== "solid" ? studio.pattern + " " : ""}${studio.fabric} ${studio.type}</span><span>${lenName(studio.length)} hem</span>`;
    setChip($("#sType"), studio.type); setChip($("#sPattern"), studio.pattern); setChip($("#sFabric"), studio.fabric);
    $$("#sColor .swatch[data-k]").forEach((s) => s.classList.toggle("is-on", COLORS[s.dataset.k] === studio.color));
  }

  const TYPES = { hoodie: "hoodie", sweatshirt: "hoodie", tee: "tee", "t-shirt": "tee", tshirt: "tee", shirt: "shirt", blouse: "shirt", jacket: "jacket", blazer: "jacket", bomber: "jacket", coat: "jacket", dress: "dress", gown: "dress", skirt: "skirt", trousers: "trousers", pants: "trousers", jeans: "trousers", chinos: "trousers" };
  const PATTERNS = { stripes: "stripes", striped: "stripes", stripe: "stripes", checks: "checks", check: "checks", checked: "checks", plaid: "checks", gingham: "checks", dots: "dots", dotted: "dots", polka: "dots", floral: "floral", flowers: "floral", kente: "kente", ankara: "ankara", wax: "ankara", "tie-dye": "tiedye", tiedye: "tiedye", camo: "camo", camouflage: "camo" };
  const FABRICS = ["cotton", "denim", "silk", "leather", "linen", "knit", "velvet", "satin"];
  const LENGTHS = { cropped: 8, crop: 8, mini: 10, short: 24, midi: 50, long: 66, maxi: 70, oversized: 56 };

  $("#promptForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const words = $("#promptIn").value.toLowerCase().match(/[a-z-]+/g) || [];
    const got = [];
    words.forEach((w) => {
      if (TYPES[w]) { studio.type = TYPES[w]; got.push(studio.type); if (w === "jeans") { studio.fabric = "denim"; studio.color = COLORS.navy; } }
      else if (PATTERNS[w]) { studio.pattern = PATTERNS[w]; got.push(studio.pattern); }
      else if (COLORS[w]) { studio.color = COLORS[w]; studio.colorName = w; got.push(w); }
      else if (FABRICS.includes(w)) { studio.fabric = w === "satin" ? "silk" : w; got.push(studio.fabric); }
      else if (LENGTHS[w] !== undefined) { studio.length = LENGTHS[w]; got.push(w); }
    });
    if (!got.length) return window.FX.toast("Didn't catch a garment, colour or pattern. Try \"long navy silk dress\".");
    if (!words.some((w) => PATTERNS[w])) studio.pattern = "solid";
    drawStudio();
    window.FX.toast(`Built from: ${got.join(", ")}`);
  });

  $("#randomDesign").addEventListener("click", () => {
    Object.assign(studio, {
      type: pick(["hoodie", "tee", "shirt", "jacket", "dress", "skirt", "trousers"]),
      pattern: pick(["solid", "solid", "stripes", "checks", "kente", "ankara", "tiedye", "floral", "camo", "dots"]),
      fabric: pick(["cotton", "silk", "linen", "knit", "velvet", "leather", "denim"]),
      length: 10 + Math.floor(Math.random() * 60),
    });
    const k = pick(Object.keys(COLORS)); studio.color = COLORS[k]; studio.colorName = k;
    drawStudio();
  });

  let conceptCount = 0;
  $("#saveConcept").addEventListener("click", () => {
    const formal = { dress: 4, jacket: 3, shirt: 3, trousers: 3, skirt: 3, tee: 1, hoodie: 1 }[studio.type];
    const warmth = { hoodie: 4, jacket: 3, trousers: 3, shirt: 2, tee: 1, dress: 1, skirt: 2 }[studio.type] + (["knit", "velvet", "leather"].includes(studio.fabric) ? 1 : 0);
    WARDROBE.push({
      ...studio, id: Date.now(), concept: true, name: `${studio.colorName[0].toUpperCase() + studio.colorName.slice(1)} ${studio.type} (concept)`,
      formality: studio.fabric === "silk" || studio.fabric === "velvet" ? formal + 1 : formal, warmth, cost: 0, wears: 0, last: 999,
    });
    conceptCount++;
    filter = "concept"; setChip($("#closetFilters"), "concept");
    selected = null; renderCloset();
    if (conceptCount === 1) unlock("concept");
    window.FX.toast("Saved to your closet as a concept piece. The stylist can use it now.");
  });
  drawStudio(false);

  /* ================= TRACKER ================= */
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  $("#heat").innerHTML = Array.from({ length: 105 }, (_, i) => {
    const v = rnd();
    const l = v < 0.12 ? 0 : v < 0.35 ? 1 : v < 0.6 ? 2 : v < 0.85 ? 3 : 4;
    return `<i data-l="${i > 100 ? 0 : l}" title="${l ? `${l + 1} items reworn` : "Not logged"}"></i>`;
  }).join("");
  $("#streakTxt").textContent = "Streak · 18 days";

  const ringCard = $("#ring").closest(".tile");
  ringCard.addEventListener("reveal", () => {
    $("#ringFg").style.strokeDashoffset = 327 - 327 * 0.64;
    const el = $("#ringVal"), t0 = performance.now();
    (function step(t) { const p = Math.min(1, (t - t0) / 1600); el.textContent = Math.round(64 * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
  });

  const GAP_CANDIDATES = [
    { name: "Black tailored trousers", type: "trousers", color: "#151515", colorName: "black", fabric: "cotton", formality: 4, warmth: 3, pattern: "solid", length: 40 },
    { name: "White linen shirt", type: "shirt", color: "#f5f2ea", colorName: "white", fabric: "linen", formality: 3, warmth: 1, pattern: "solid", length: 40 },
    { name: "Tan loafers", type: "boot", color: "#8a5a35", colorName: "tan", fabric: "leather", formality: 4, warmth: 2, pattern: "solid", length: 40 },
    { name: "Camel overcoat", type: "jacket", color: "#b8875a", colorName: "camel", fabric: "cotton", formality: 4, warmth: 5, pattern: "solid", length: 40 },
  ];
  function goodOutfits(items) {
    const by = (s) => items.filter((w) => !w.concept && slotOf(w) === s);
    const ok = (arr) => { for (let i = 0; i < arr.length; i++) for (let j = i + 1; j < arr.length; j++) if (pairScore(arr[i], arr[j]).score < 0.62) return false; return true; };
    let n = 0;
    const outers = [null, ...by("outer")];
    for (const t of by("top")) for (const b of by("bottom")) for (const s of by("shoes")) for (const o of outers) if (ok([t, b, s, o].filter(Boolean))) n++;
    return n;
  }

  function renderTracker() {
    const real = WARDROBE.filter((w) => !w.concept);
    $("#gems").innerHTML = [...real].sort((a, b) => b.last - a.last).slice(0, 3)
      .map((w) => `<li>${garmentSVG(w)}<div>You haven't worn your ${w.name.toLowerCase()} in ${w.last} days.<small>Tap Dress me with Mood: Bold</small></div></li>`).join("");
    const cpw = [...real].map((w) => ({ w, v: w.cost / Math.max(1, w.wears) })).sort((a, b) => b.v - a.v);
    const sel = [...cpw.slice(0, 3), ...cpw.slice(-2)];
    const maxV = sel[0].v;
    $("#cpw").innerHTML = sel.map(({ w, v }) => `<li><div class="row"><span>${w.name}</span><span>$${v.toFixed(2)}</span></div><div class="bar"><i style="--w:${Math.max(4, (v / maxV) * 100)}%"></i></div></li>`).join("");
    const base = goodOutfits(real);
    $("#gap").innerHTML = GAP_CANDIDATES.map((c) => ({ c, d: goodOutfits([...real, c]) - base })).sort((a, b) => b.d - a.d).slice(0, 3)
      .map(({ c, d }) => `<li>${garmentSVG(c)}<div>${c.name}<small><b>+${d}</b> new outfits</small></div></li>`).join("");
    renderPack();
  }

  function versatility(it) {
    const others = WARDROBE.filter((w) => !w.concept && slotOf(w) !== slotOf(it));
    return others.reduce((a, w) => a + pairScore(it, w).score, 0) / others.length;
  }
  function renderPack() {
    const days = +$("#trip").value;
    $("#tripOut").textContent = `${days} days`;
    let t = 1, b = 1;
    while (t * b < days) (t <= b ? t++ : b++);
    const real = WARDROBE.filter((w) => !w.concept);
    const best = (s, n) => real.filter((w) => slotOf(w) === s).sort((x, y) => versatility(y) - versatility(x)).slice(0, n);
    const tops = best("top", t), bottoms = best("bottom", b), shoes = best("shoes", days > 7 ? 2 : 1), outer = best("outer", 1);
    const all = [...tops, ...bottoms, ...outer, ...shoes];
    $("#pack").innerHTML = all.map((w, i) => `<div class="p" style="--i:${i * 0.04}s" title="${w.name}">${garmentSVG(w)}</div>`).join("");
    $("#packTxt").textContent = `${all.length} pieces, ${tops.length * bottoms.length} outfits. Everything fits in a carry-on.`;
  }
  $("#trip").addEventListener("input", renderPack);

  /* ================= STYLE DNA ================= */
  const ARCH = {
    tailor: { name: "Quiet Tailor", d: "Clean lines, neutral palette, everything pressed. You'd rather own five perfect things than fifty fine ones.", c1: "#e8e2d6", c2: "#a59a89", pal: ["#1d1c1b", "#efe7d6", "#262b36", "#9b968d"] },
    street: { name: "Street Curator", d: "Drops, graphics, the right sneaker. You dress like the city is watching, because it is.", c1: "#ff8a3d", c2: "#ff5b1f", pal: ["#e2541b", "#1d1c1b", "#d9d3c7", "#5b6142"] },
    heritage: { name: "Heritage Maximalist", d: "Kente on a Tuesday. Prints, colour, stories in the cloth. You wear where you're from.", c1: "#f2b705", c2: "#c2410c", pal: ["#f2b705", "#1d7a3a", "#b3261e", "#111111"] },
    soft: { name: "Soft Romantic", d: "Silk, linen, things that move. Muted colour, gentle drape, quietly unforgettable.", c1: "#f0d9de", c2: "#b7a6d6", pal: ["#e9a3b4", "#b7a6d6", "#efe2c6", "#6b1f2a"] },
  };
  const QUIZ = [
    { q: "Saturday plans?", o: [["Gallery, then a long lunch", "tailor"], ["Sneaker drop queue", "street"], ["Cousin's naming ceremony", "heritage"], ["Farmers market, no rush", "soft"]] },
    { q: "Pick a fabric.", o: [["Wool suiting", "tailor"], ["Heavy fleece", "street"], ["Hand-woven kente", "heritage"], ["Washed silk", "soft"]] },
    { q: "Your colour rule?", o: [["Neutrals only", "tailor"], ["One loud piece", "street"], ["More is more", "heritage"], ["Pastels and cream", "soft"]] },
    { q: "Best compliment?", o: [["\"Very put together\"", "tailor"], ["\"Where'd you cop that?\"", "street"], ["\"That print is everything\"", "heritage"], ["\"You look so soft\"", "soft"]] },
  ];
  let qi = 0, tally = {};
  function renderQuiz() {
    const host = $("#quiz");
    const prog = `<div class="quiz__prog">${QUIZ.map((_, i) => `<i class="${i < qi ? "is-done" : ""}"></i>`).join("")}</div>`;
    if (qi < QUIZ.length) {
      const Q = QUIZ[qi];
      host.innerHTML = `${prog}<span class="mono dim">Question ${qi + 1} of ${QUIZ.length}</span><h3 class="quiz__q">${Q.q}</h3>
        <div class="quiz__opts">${Q.o.map(([t, k], i) => `<button class="quiz__opt" data-k="${k}" style="--i:${i * 0.06}s">${t}</button>`).join("")}</div>`;
    } else {
      const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0][0];
      const A = ARCH[top];
      host.innerHTML = `${prog}<div class="dna-card" style="--c1:${A.c1};--c2:${A.c2}"><span class="mono">Your Style DNA</span><h3>${A.name}</h3><p>${A.d}</p>
        <div class="pal">${A.pal.map((c) => `<i style="--c:${c}"></i>`).join("")}</div></div>
        <button class="btn btn--ghost btn--sm quiz__again magnetic">Retake</button>`;
      window.FX.refresh(host);
    }
  }
  $("#quiz").addEventListener("click", (e) => {
    const o = e.target.closest(".quiz__opt");
    if (o) { tally[o.dataset.k] = (tally[o.dataset.k] || 0) + 1; qi++; renderQuiz(); }
    if (e.target.closest(".quiz__again")) { qi = 0; tally = {}; renderQuiz(); }
  });
  renderQuiz();

  /* ================= SOCIAL ================= */
  $("#fitImg").innerHTML = figureSVG({ top: byId(3), outer: byId(10), bottom: byId(12), shoes: byId(17) }, { skin: SKINS[5], hair: "wrap", build: 0.94 });
  $("#votes").addEventListener("click", (e) => {
    const v = e.target.closest(".vote"); if (!v) return;
    const n = $(".vote__n", v), on = v.classList.toggle("is-on");
    n.textContent = +n.textContent + (on ? 1 : -1);
    if (on) for (let i = 0; i < 6; i++) {
      const s = document.createElement("span");
      s.className = "burst"; s.innerHTML = $(".vote__ico", v).innerHTML;
      const a = (Math.PI * 2 * i) / 6;
      s.style.setProperty("--x", `${Math.cos(a) * 34}px`); s.style.setProperty("--y", `${Math.sin(a) * 34 - 10}px`);
      v.appendChild(s); setTimeout(() => s.remove(), 800);
    }
  });

  const getPersona = chips($("#personaPick"), () => renderPersona());
  function renderPersona() {
    if (!current) return;
    const ps = pieces(current), main = (current.top || current.dress).name.toLowerCase(), shoes = current.shoes.name.toLowerCase();
    const t = +tempEl.value;
    const lines = {
      hype: `The ${main} with the ${shoes}?? You're not going out, you're making an entrance.`,
      editor: `${ps.length} pieces. ${ps.some((p) => p.pattern !== "solid") ? "One pattern, good." : "All solids, safe."} Tuck the ${main} and go.`,
      grandma: t < 18 ? `It's ${t}°C, darling. Take the jacket. And eat something before you leave.` : `Very handsome. It's ${t}°C, so drink water and stay in the shade.`,
    };
    $("#personaLine").textContent = lines[getPersona()];
  }

  const BADGES = [
    { k: "rewore", n: "Rewore 50 items", s: "Unlocked in March", c: "#d8f24a", i: "50", on: true },
    { k: "eco", n: "Eco Hero", s: "41 kg CO₂ saved", c: "#9aae8f", i: "E", on: true },
    { k: "norepeat", n: "30-day no-repeat", s: "18 of 30 days", c: "#ff8a3d", i: "30", on: false },
    { k: "concept", n: "First concept", s: "Save a Studio design", c: "#b7a6d6", i: "C", on: false },
    { k: "kente", n: "Kente Sunday", s: "Wear heritage cloth", c: "#f2b705", i: "K", on: false },
  ];
  function renderBadges() {
    $("#badges").innerHTML = BADGES.map((b) => `<div class="badge ${b.on ? "" : "is-locked"}"><i style="--c:${b.c}">${b.i}</i><div><b>${b.n}</b><small>${b.s}</small></div></div>`).join("");
  }
  function unlock(k) {
    const b = BADGES.find((x) => x.k === k);
    if (!b || b.on) return;
    b.on = true; b.s = "Unlocked just now"; renderBadges();
    setTimeout(() => window.FX.toast(`Badge unlocked: ${b.n}`), 2800);
  }
  renderBadges();

  /* ================= WAITLIST ================= */
  $("#waitlist").addEventListener("submit", (e) => {
    e.preventDefault();
    $("#waitMsg").textContent = "You're on the list. We'll write when the closet opens.";
    e.target.reset();
  });

  /* ================= BOOT ================= */
  run();
  renderTracker();
  window.FX.refresh();
})();
