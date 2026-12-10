/* VisionFit — garment renderer.
   Every garment is drawn as SVG so it can be recoloured, repatterned and reshaped live. */

let uid = 0;

const PATHS = {
  tee: (l) => `M60 30 L85 22 Q100 36 115 22 L140 30 L178 64 L160 88 L142 76 L142 ${150 + l} Q100 ${156 + l} 58 ${150 + l} L58 76 L40 88 L22 64 Z`,
  shirt: (l) => `M62 28 L86 20 L100 34 L114 20 L138 28 L172 120 L176 176 L158 178 L146 120 L144 ${152 + l} Q100 ${158 + l} 56 ${152 + l} L54 120 L42 178 L24 176 L28 120 Z`,
  hoodie: (l) => `M58 44 Q72 34 84 30 Q100 46 116 30 Q128 34 142 44 L170 120 L176 188 L156 192 L148 124 L146 ${150 + l} Q100 ${158 + l} 54 ${150 + l} L52 124 L44 192 L24 188 L30 120 Z`,
  jacket: (l) => `M60 30 L86 20 L100 60 L114 20 L140 30 L172 120 L176 190 L156 192 L148 124 L148 ${150 + l} L104 ${154 + l} L100 60 L96 ${154 + l} L52 ${150 + l} L52 124 L44 192 L24 190 L28 120 Z`,
  trousers: (l) => `M62 14 L138 14 L144 ${128 + l} L110 ${128 + l} L100 70 L90 ${128 + l} L56 ${128 + l} Z`,
  shorts: (l) => `M60 20 L140 20 L148 ${90 + l / 3} L106 ${94 + l / 3} L100 62 L94 ${94 + l / 3} L52 ${90 + l / 3} Z`,
  skirt: (l) => `M70 20 L130 20 Q156 ${90 + l / 2} 166 ${118 + l} Q100 ${130 + l} 34 ${118 + l} Q44 ${90 + l / 2} 70 20 Z`,
  dress: (l) => `M80 16 L92 16 Q100 30 108 16 L120 16 L124 62 Q154 120 166 ${140 + l} Q100 ${152 + l} 34 ${140 + l} Q46 120 76 62 Z`,
  sneaker: () => `M20 150 Q22 116 50 110 L84 100 Q104 116 140 122 Q178 128 180 156 L180 164 Q100 172 20 164 Z`,
  boot: () => `M44 60 L96 60 L98 120 Q150 124 172 140 Q182 152 180 168 Q100 176 30 168 Q36 120 44 60 Z`,
};

const DETAILS = {
  tee: () => `<path d="M85 22 Q100 36 115 22" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="3"/>`,
  shirt: (l) => `<path d="M86 20 L100 34 L92 46 L80 26 Z M114 20 L100 34 L108 46 L120 26 Z" fill="rgba(255,255,255,.18)" stroke="rgba(0,0,0,.25)"/>
    <line x1="100" y1="34" x2="100" y2="${150 + l}" stroke="rgba(0,0,0,.22)" stroke-width="1.5"/>
    ${[56, 80, 104, 128].map((y) => `<circle cx="104" cy="${y}" r="2" fill="rgba(0,0,0,.35)"/>`).join("")}`,
  hoodie: (l) => `<path d="M78 40 Q72 6 100 4 Q128 6 122 40 Q100 54 78 40 Z" fill="currentColor"/>
    <path d="M78 40 Q72 6 100 4 Q128 6 122 40 Q100 54 78 40 Z" fill="url(#SHADE)"/>
    <path d="M87 36 Q86 15 100 14 Q114 15 113 36 Q100 44 87 36 Z" fill="rgba(0,0,0,.42)"/>
    <path d="M70 ${112 + l / 2} L130 ${112 + l / 2} L138 ${138 + l / 2} L62 ${138 + l / 2} Z" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <path d="M94 44 L92 84 M106 44 L108 84" stroke="rgba(255,255,255,.7)" stroke-width="2" stroke-linecap="round"/>
    <path d="M54 ${142 + l} Q100 ${150 + l} 146 ${142 + l}" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="3"/>`,
  jacket: (l) => `<path d="M86 20 L100 60 L84 74 L72 30 Z M114 20 L100 60 L116 74 L128 30 Z" fill="rgba(0,0,0,.18)"/>
    <line x1="64" y1="${100 + l / 2}" x2="86" y2="${100 + l / 2}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>
    <line x1="114" y1="${100 + l / 2}" x2="136" y2="${100 + l / 2}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>`,
  trousers: (l) => `<line x1="62" y1="26" x2="138" y2="26" stroke="rgba(0,0,0,.25)" stroke-width="2"/>
    <path d="M100 26 L100 70" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>
    <path d="M76 28 Q72 50 64 54 M124 28 Q128 50 136 54" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>`,
  shorts: () => `<line x1="60" y1="32" x2="140" y2="32" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`,
  skirt: () => `<line x1="70" y1="30" x2="130" y2="30" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`,
  dress: () => `<path d="M76 62 Q100 72 124 62" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="2"/>`,
  sneaker: () => `<path d="M20 156 Q100 164 180 156 L180 166 Q100 174 20 166 Z" fill="#f4f1ea"/>
    <path d="M70 108 L96 140 M84 104 L108 132 M98 112 L118 134" stroke="rgba(255,255,255,.75)" stroke-width="3" stroke-linecap="round"/>`,
  boot: () => `<path d="M30 160 Q100 170 180 160 L180 170 Q100 178 30 170 Z" fill="#1c1a18"/>
    <line x1="44" y1="74" x2="96" y2="74" stroke="rgba(0,0,0,.3)" stroke-width="2"/>`,
};

function patternDef(id, pattern, color) {
  const ink = "rgba(0,0,0,.28)";
  const light = "rgba(255,255,255,.35)";
  switch (pattern) {
    case "stripes":
      return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="6" fill="${light}"/></pattern>`;
    case "pinstripe":
      return `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="1.2" height="9" fill="${light}"/></pattern>`;
    case "checks":
      return `<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="8" fill="${ink}"/><rect width="8" height="24" fill="${ink}"/><rect x="16" width="2" height="24" fill="${light}"/></pattern>`;
    case "dots":
      return `<pattern id="${id}" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="2.6" fill="${light}"/></pattern>`;
    case "kente":
      return `<pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse">
        <rect width="40" height="6" fill="#f2b705"/><rect y="6" width="40" height="3" fill="#1d7a3a"/>
        <rect y="20" width="40" height="6" fill="#f2b705"/><rect y="26" width="40" height="3" fill="#b3261e"/>
        <rect x="8" y="9" width="6" height="11" fill="#111"/><rect x="28" y="29" width="6" height="11" fill="#111"/>
        <rect x="22" y="9" width="3" height="11" fill="#1d7a3a"/><rect x="2" y="29" width="3" height="11" fill="#b3261e"/></pattern>`;
    case "ankara":
      return `<pattern id="${id}" width="36" height="36" patternUnits="userSpaceOnUse">
        <circle cx="18" cy="18" r="11" fill="none" stroke="#f2b705" stroke-width="4"/>
        <circle cx="18" cy="18" r="4" fill="#0f5c8c"/><circle cx="0" cy="0" r="7" fill="#c2410c"/>
        <circle cx="36" cy="0" r="7" fill="#c2410c"/><circle cx="0" cy="36" r="7" fill="#c2410c"/><circle cx="36" cy="36" r="7" fill="#c2410c"/></pattern>`;
    case "tiedye":
      return `<radialGradient id="${id}" cx="50%" cy="45%" r="60%">
        <stop offset="0" stop-color="#ffd166" stop-opacity=".8"/><stop offset=".3" stop-color="#ef476f" stop-opacity=".55"/>
        <stop offset=".6" stop-color="#118ab2" stop-opacity=".55"/><stop offset="1" stop-color="#06d6a0" stop-opacity=".5"/></radialGradient>`;
    case "camo":
      return `<pattern id="${id}" width="60" height="60" patternUnits="userSpaceOnUse">
        <path d="M5 10 Q20 0 30 12 Q38 22 22 26 Q6 28 5 10Z" fill="rgba(30,40,20,.45)"/>
        <path d="M36 34 Q52 28 58 44 Q54 58 40 52 Q28 46 36 34Z" fill="rgba(90,80,40,.45)"/>
        <path d="M2 40 Q14 36 18 48 Q12 58 2 54Z" fill="rgba(20,20,10,.4)"/>
        <path d="M40 4 Q54 2 56 14 Q46 20 40 4Z" fill="rgba(140,130,90,.4)"/></pattern>`;
    case "floral":
      return `<pattern id="${id}" width="30" height="30" patternUnits="userSpaceOnUse">
        ${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="15" cy="9" rx="3" ry="6" fill="${light}" transform="rotate(${a} 15 15)"/>`).join("")}
        <circle cx="15" cy="15" r="2.6" fill="#f2b705"/></pattern>`;
    default:
      return "";
  }
}

const FABRIC = {
  cotton: { hi: 0.12, lo: 0.22 },
  denim: { hi: 0.1, lo: 0.3 },
  silk: { hi: 0.45, lo: 0.2 },
  leather: { hi: 0.55, lo: 0.4 },
  linen: { hi: 0.08, lo: 0.14 },
  knit: { hi: 0.1, lo: 0.25 },
  velvet: { hi: 0.3, lo: 0.5 },
  suede: { hi: 0.06, lo: 0.3 },
};

/**
 * Render a garment as an SVG string.
 * @param {object} g  { type, color, pattern, length, fabric }
 */
function garmentSVG(g, extraAttrs = "") {
  const type = g.type;
  const l = g.length ?? 40;
  const id = `g${++uid}`;
  const pat = g.pattern && g.pattern !== "solid" ? patternDef(`${id}p`, g.pattern, g.color) : "";
  const f = FABRIC[g.fabric] || FABRIC.cotton;
  const d = PATHS[type](l);
  const details = (DETAILS[type] ? DETAILS[type](l) : "").replaceAll("url(#SHADE)", `url(#${id}s)`);
  const texture =
    g.fabric === "denim"
      ? `<pattern id="${id}t" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1" height="4" fill="rgba(255,255,255,.08)"/></pattern>`
      : g.fabric === "knit"
      ? `<pattern id="${id}t" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0 L3 4 L6 0" fill="none" stroke="rgba(0,0,0,.12)"/></pattern>`
      : "";
  return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" ${extraAttrs} style="color:${g.color}">
    <defs>
      <linearGradient id="${id}s" x1="0" x2="1" y1="0" y2="1">
        <stop offset="0" stop-color="#fff" stop-opacity="${f.hi}"/>
        <stop offset=".45" stop-color="#fff" stop-opacity="0"/>
        <stop offset="1" stop-color="#000" stop-opacity="${f.lo}"/>
      </linearGradient>
      ${pat}${texture}
    </defs>
    <path d="${d}" fill="currentColor"/>
    ${pat ? `<path d="${d}" fill="url(#${id}p)"/>` : ""}
    ${texture ? `<path d="${d}" fill="url(#${id}t)"/>` : ""}
    <path d="${d}" fill="url(#${id}s)"/>
    ${details}
    <path d="${d}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.2"/>
  </svg>`;
}

/* ---------- Wardrobe data ---------- */

const SLOT = {
  tee: "top", shirt: "top", hoodie: "top",
  jacket: "outer",
  trousers: "bottom", shorts: "bottom", skirt: "bottom",
  dress: "dress",
  sneaker: "shoes", boot: "shoes",
};

const WARDROBE = [
  { id: 1, img: "tee-white", name: "Graphic tee", type: "tee", color: "#efede6", colorName: "white", pattern: "graphic", fabric: "cotton", formality: 1, warmth: 1, cost: 28, wears: 41, last: 2 },
  { id: 2, img: "tee-black", name: "Black tee", type: "tee", color: "#1b1b1b", colorName: "black", fabric: "cotton", formality: 1, warmth: 1, cost: 24, wears: 37, last: 1 },
  { id: 3, img: "shirt-blue", name: "Light blue shirt", type: "shirt", color: "#b9cfe6", colorName: "sky blue", fabric: "cotton", formality: 4, warmth: 2, cost: 55, wears: 9, last: 18 },
  { id: 4, img: "shirt-linen", name: "Linen tunic shirt", type: "shirt", color: "#ece6d6", colorName: "sand", fabric: "linen", formality: 3, warmth: 1, cost: 48, wears: 6, last: 34 },
  { id: 5, img: "shirt-check", name: "Gingham shirt", type: "shirt", color: "#c9d3ea", colorName: "blue", pattern: "checks", fabric: "cotton", formality: 3, warmth: 2, cost: 45, wears: 4, last: 63 },
  { id: 6, img: "hoodie-white", name: "Zip hoodie", type: "hoodie", color: "#eeeeee", colorName: "white", fabric: "knit", formality: 1, warmth: 4, cost: 60, wears: 22, last: 5 },
  { id: 7, img: "blazer-cord", name: "Corduroy blazer", type: "jacket", color: "#2e211b", colorName: "dark brown", fabric: "velvet", formality: 4, warmth: 3, cost: 140, wears: 12, last: 21 },
  { id: 8, img: "blazer-navy", name: "Navy double-breasted", type: "jacket", color: "#2b3550", colorName: "navy", fabric: "cotton", formality: 5, warmth: 3, cost: 160, wears: 5, last: 40 },
  { id: 9, img: "coat-leather", name: "Leather coat", type: "jacket", color: "#1c1c1e", colorName: "black", fabric: "leather", formality: 3, warmth: 5, cost: 180, wears: 3, last: 71 },
  { id: 10, img: "jeans-blue", name: "Flared jeans", type: "trousers", color: "#3a5a8c", colorName: "indigo", fabric: "denim", formality: 2, warmth: 3, cost: 90, wears: 58, last: 1 },
  { id: 11, img: "jeans-black", name: "Black studded jeans", type: "trousers", color: "#2a2a2c", colorName: "black", fabric: "denim", formality: 2, warmth: 3, cost: 75, wears: 14, last: 11 },
  { id: 12, img: "shorts-white", name: "White twill shorts", type: "shorts", color: "#efebe1", colorName: "white", fabric: "cotton", formality: 1, warmth: 1, cost: 35, wears: 8, last: 27 },
  { id: 13, img: "skirt-patchwork", name: "Patchwork maxi skirt", type: "skirt", color: "#c8452c", colorName: "rust", pattern: "floral", fabric: "cotton", formality: 3, warmth: 2, cost: 52, wears: 2, last: 88 },
  { id: 14, img: "dress-purple", name: "Belted shift dress", type: "dress", color: "#4b4f9a", colorName: "violet", fabric: "silk", formality: 4, warmth: 1, cost: 120, wears: 3, last: 52 },
  { id: 15, img: "sneaker-white", name: "Fringe canvas shoes", type: "sneaker", color: "#e9e6e0", colorName: "white", fabric: "linen", formality: 2, warmth: 2, cost: 85, wears: 64, last: 1 },
  { id: 16, img: "boots-brown", name: "Lace-up boots", type: "boot", color: "#6b4a38", colorName: "brown", fabric: "leather", formality: 4, warmth: 3, cost: 140, wears: 19, last: 6 },
  { id: 17, img: "sneaker-red", name: "Suede sneakers", type: "sneaker", color: "#a33a2c", colorName: "red", fabric: "suede", formality: 1, warmth: 2, cost: 70, wears: 30, last: 3 },
  { id: 18, img: "boots-black", name: "Black riding boots", type: "boot", color: "#1f1d1c", colorName: "black", fabric: "leather", formality: 3, warmth: 4, cost: 150, wears: 9, last: 45 },
].map((it) => ({ pattern: "solid", length: 40, ...it }));

/* ---------- Colour logic ---------- */

function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  let r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}

const isNeutral = (hex) => {
  const { s, l } = hexToHsl(hex);
  return s < 0.22 || l < 0.16 || l > 0.86;
};

/** Pairwise compatibility 0..1 with a reason. */
function pairScore(a, b) {
  let score = 0.6;
  let why = "";
  const na = isNeutral(a.color), nb = isNeutral(b.color);
  if (na && nb) { score += 0.2; why = `${a.colorName} and ${b.colorName} are both neutrals`; }
  else if (na || nb) { score += 0.25; why = `a ${na ? a.colorName : b.colorName} base lets the ${na ? b.colorName : a.colorName} lead`; }
  else {
    const ha = hexToHsl(a.color).h, hb = hexToHsl(b.color).h;
    const diff = Math.min(Math.abs(ha - hb), 360 - Math.abs(ha - hb));
    if (diff < 35) { score += 0.2; why = `${a.colorName} and ${b.colorName} sit side by side on the colour wheel`; }
    else if (diff > 150) { score += 0.15; why = `${a.colorName} against ${b.colorName} is a complementary contrast`; }
    else { score -= 0.25; why = `${a.colorName} and ${b.colorName} compete for attention`; }
  }
  const pa = a.pattern !== "solid", pb = b.pattern !== "solid";
  if (pa && pb) { score -= 0.3; why = "two patterns fight each other"; }
  score -= Math.abs(a.formality - b.formality) * 0.07;
  return { score: Math.max(0, Math.min(1, score)), why };
}

/** Real photo when the item has one, drawn SVG otherwise (Studio concepts, avatar). */
function itemVisual(it) {
  return it.img
    ? `<img src="assets/clothes/${it.img}.webp" alt="${it.name}" loading="lazy" decoding="async" draggable="false" />`
    : garmentSVG(it);
}

window.VF = { itemVisual, garmentSVG, WARDROBE, SLOT, pairScore, hexToHsl, FABRIC };
