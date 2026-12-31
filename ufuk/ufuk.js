import { finish, fragment } from "./golge.js?v=11";

const root = document.documentElement;
const canvas = document.getElementById("ufuk");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const all = (q, el = document) => [...el.querySelectorAll(q)];
const one = (q, el = document) => el.querySelector(q);
if (calm) root.classList.add("sakin");

const secret = {
  tr: { title: "Ufku geçtin", text: "Buradan ışık bile çıkamaz. Kendime yazdıklarım bu yüzden burada duruyor.", enter: "Harâbât’a gir", leave: "Dışarı çık" },
  en: { title: "You crossed the horizon", text: "Not even light gets out of here. That’s why I keep what I write for myself in this place.", enter: "Enter Harâbât", leave: "Go back out" }
};
const inside = document.createElement("div");
inside.className = "ic";
inside.inert = true;
inside.setAttribute("role", "dialog");
inside.setAttribute("aria-modal", "true");
inside.innerHTML = '<h2 id="ic-ad"></h2><p></p><div class="isler"><a class="dugme" href="/kenar/"></a><button class="bag" type="button"></button></div>';
inside.setAttribute("aria-labelledby", "ic-ad");
document.body.append(inside);

const headings = all(".is h2, .yol h2, .album h2").map((el) => ({ el, tr: el.textContent, en: el.dataset.en, words: [], cx: 0, cy: 0 }));
const translated = all("[data-en]").filter((el) => !headings.some((h) => h.el === el)).map((el) => ({ el, tr: el.innerHTML, en: el.dataset.en }));
const labelled = all("[data-en-label]").map((el) => ({ el, tr: el.getAttribute("aria-label"), en: el.dataset.enLabel }));
const titles = { tr: document.title, en: root.dataset.enTitle };
const switcher = one(".dil");
let lang = "tr";
const speak = (next) => {
  lang = next;
  root.lang = lang;
  document.title = titles[lang];
  translated.forEach((t) => { t.el.innerHTML = t[lang]; });
  labelled.forEach((t) => t.el.setAttribute("aria-label", t[lang]));
  headings.forEach((h) => {
    h.el.innerHTML = h[lang].split(" ").map((w) => `<span>${w}</span>`).join(" ");
    h.words = [...h.el.children].map((el) => ({ el, x: 0, y: 0 }));
  });
  switcher.textContent = lang === "tr" ? "EN" : "TR";
  switcher.lang = lang === "tr" ? "en" : "tr";
  switcher.setAttribute("aria-label", lang === "tr" ? "Switch to English" : "Türkçeye geç");
  const s = secret[lang];
  one("h2", inside).textContent = s.title;
  one("p", inside).textContent = s.text;
  one("a", inside).textContent = s.enter;
  one("button", inside).textContent = s.leave;
  measure();
};
switcher.addEventListener("click", () => {
  const next = lang === "tr" ? "en" : "tr";
  try { localStorage.setItem("defter-lang", next); } catch {}
  speak(next);
});

const sections = { giris: one(".giris"), arayuz: one("#arayuz"), backend: one("#backend"), yapay: one("#yapay"), guvenlik: one("#guvenlik"), yol: one("#yol"), projeler: one("#projeler"), album: one("#album"), iletisim: one("#iletisim") };
const place = {};
const stage = one(".cerceve");
const box = { x: 0, y: 0, w: 1, h: 1 };
let width = innerWidth;
let height = innerHeight;
const offset = (el) => {
  let x = 0;
  let y = 0;
  for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
  return [x, y];
};
function measure() {
  width = canvas.clientWidth || root.clientWidth;
  height = canvas.clientHeight || innerHeight;
  Object.entries(sections).forEach(([k, el]) => { place[k] = el.hidden ? null : { top: offset(el)[1], h: el.offsetHeight }; });
  [box.x, box.y] = offset(stage);
  box.w = stage.offsetWidth;
  box.h = stage.offsetHeight;
  headings.forEach((h) => {
    if (h.el.closest("[hidden]")) return;
    h.words.forEach((w) => {
      const [x, y] = offset(w.el);
      w.x = x + w.el.offsetWidth / 2;
      w.y = y + w.el.offsetHeight / 2;
    });
  });
}

const cards = all(".kart");
const shots = cards.map((card) => {
  const img = new Image();
  img.src = card.dataset.img;
  img.alt = "";
  img.draggable = false;
  stage.append(img);
  return img;
});
const count = one(".sayi");
const film = { at: 0, shown: 0, phase: 1, dir: 1 };
const select = (next, quick) => {
  const n = (next + cards.length) % cards.length;
  film.at = n;
  if (quick || calm || root.classList.contains("duz")) { film.shown = n; film.phase = 1; }
  else if (n !== film.shown) { if (film.phase >= 0.5) film.phase = 1 - film.phase; }
  cards.forEach((c, i) => c.classList.toggle("secili", i === n));
  count.textContent = `${n + 1} / ${cards.length}`;
  if (root.classList.contains("duz") || calm) shots.forEach((s, i) => s.classList.toggle("acik", i === n));
};
all(".adim").forEach((b, i) => b.addEventListener("click", () => select(film.at + (i ? 1 : -1))));
let grab = null;
stage.addEventListener("pointerdown", (e) => { grab = e.clientX; stage.setPointerCapture(e.pointerId); });
stage.addEventListener("pointerup", (e) => {
  if (grab !== null && Math.abs(e.clientX - grab) > 40) select(film.at + (e.clientX < grab ? 1 : -1));
  grab = null;
});
stage.addEventListener("pointercancel", () => { grab = null; });
addEventListener("keydown", (e) => {
  if (!/^Arrow(Left|Right)$/.test(e.key) || e.altKey || e.ctrlKey || e.metaKey || open || one(".foto").open) return;
  if (document.activeElement?.closest(".serit")) return;
  if (Math.abs(scrollY - place.projeler.top) < height * 0.5) select(film.at + (e.key === "ArrowRight" ? 1 : -1));
});

const viewer = one(".foto");
fetch("/ufuk/album/album.json").then((r) => r.json()).then((list) => {
  if (!list.length) return;
  one(".serit").append(...list.map(({ dosya, tr = "", en = tr, w, h }) => {
    const b = document.createElement("button");
    b.type = "button";
    const img = new Image();
    img.loading = "lazy";
    img.src = `/ufuk/album/${dosya}`;
    img.alt = tr;
    if (w) { img.width = w; img.height = h; }
    img.addEventListener("load", measure);
    b.append(img);
    b.addEventListener("click", () => {
      one("img", viewer).src = img.src;
      one("img", viewer).alt = lang === "tr" ? tr : en;
      one("p", viewer).textContent = lang === "tr" ? tr : en;
      viewer.showModal();
    });
    return b;
  }));
  sections.album.hidden = false;
  one(".albume").hidden = false;
  measure();
}).catch(() => {});
one("button", viewer).addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });

let lastY = scrollY;
addEventListener("scroll", () => {
  if (Math.abs(scrollY - lastY) < 6) return;
  root.classList.toggle("cekil", scrollY > lastY && scrollY > height * 0.5);
  lastY = scrollY;
}, { passive: true });

const pointer = { x: 0, y: 0, lx: 0, ly: 0 };
addEventListener("pointermove", (e) => {
  pointer.x = e.clientX / innerWidth * 2 - 1;
  pointer.y = 1 - e.clientY / innerHeight * 2;
}, { passive: true });

const hole = { x: 0, y: 0, r: 0.3 };
let held = false;
let dive = 0;
let open = false;
const over = (e) => {
  const x = (e.clientX / width * 2 - 1) * width / height;
  const y = 1 - e.clientY / height * 2;
  return Math.hypot(x - hole.x, y - hole.y) < hole.r;
};
canvas.addEventListener("pointerdown", (e) => { held = e.button === 0 && over(e); });
canvas.addEventListener("pointermove", (e) => { canvas.style.cursor = over(e) ? "pointer" : ""; });
["pointerup", "pointercancel", "blur"].forEach((n) => addEventListener(n, () => { held = false; }));
canvas.addEventListener("contextmenu", (e) => { if (over(e)) e.preventDefault(); });
const others = () => [one("main"), one("header"), one(".atla")];
const enter = () => {
  open = true;
  held = false;
  inside.inert = false;
  inside.classList.add("acik");
  others().forEach((el) => { el.inert = true; });
  root.style.overflow = "hidden";
  one("a", inside).focus({ preventScroll: true });
};
const leave = () => {
  open = false;
  inside.classList.remove("acik");
  inside.inert = true;
  others().forEach((el) => { el.inert = false; });
  root.style.overflow = "";
};
one("button", inside).addEventListener("click", leave);
addEventListener("keydown", (e) => { if (e.key === "Escape" && open) leave(); });
addEventListener("pageshow", (e) => { if (e.persisted && open) leave(); });

const hollow = {
  form: [1, 1, 0, 0], more: [0, 0, 0, 0], disc: [1, 0, 0, 0], span: [2.35, 10.6, 0],
  a: [0.42, 0.015, 0.01], b: [1, 0.17, 0.045], c: [1, 0.66, 0.42], k: [0, 0, 0], l: [0, 0, 0]
};
const star = {
  form: [0, 2.7, 1, 0], more: [0, 0, 0, 0.2], disc: [0.1, 0, 0, 1], span: [4.6, 11, 0],
  a: [0.4, 0.06, 0.01], b: [1, 0.36, 0.05], c: [1, 0.78, 0.45], k: [0.95, 0.24, 0.02], l: [1, 0.74, 0.3]
};
const ringed = {
  form: [0, 2.9, 0, 1], more: [0, 0, 0, 0.36], disc: [0, 1, 0, 0], span: [3.7, 7.2, 0.35],
  a: [0.3, 0.2, 0.12], b: [0.95, 0.72, 0.46], c: [0.95, 0.88, 0.76], k: [0.5, 0.32, 0.18], l: [0.98, 0.83, 0.6]
};
const galaxy = {
  form: [0, 0.16, 1, 0], more: [0, 0, 0, -0.42], disc: [0, 0, 1, 0.25], span: [0.2, 11.5, 0],
  a: [1, 0.22, 0.46], b: [0.3, 0.42, 1], c: [1, 0.84, 0.66], k: [1, 0.75, 0.5], l: [1, 0.93, 0.82]
};
const pulsar = {
  form: [0.55, 0.62, 1, 0], more: [0, 0, 1, 0.24], disc: [0.34, 0, 0, 1], span: [2.2, 7.6, 0],
  a: [0.01, 0.07, 0.22], b: [0.08, 0.5, 1], c: [0.62, 0.93, 1], k: [0.4, 0.8, 1], l: [0.9, 0.98, 1]
};
const home = {
  form: [0, 3, 0, 1], more: [1, 0, 0, 0.38], disc: [0, 0, 0, 0], span: [4, 7, 1],
  a: [0.02, 0.1, 0.3], b: [0.25, 0.58, 1], c: [0.8, 0.92, 1], k: [0.012, 0.07, 0.2], l: [0.05, 0.3, 0.5]
};
const gate = {
  form: [0.8, 2.1, 0, 0], more: [0, 1, 0, -0.2], disc: [0.3, 0, 0, 0.45], span: [2.9, 8, 0],
  a: [0.1, 0.02, 0.32], b: [0.5, 0.24, 1], c: [0.55, 0.95, 1], k: [0.16, 0.06, 0.6], l: [0.12, 0.8, 0.85]
};
const nebula = {
  form: [0, 0.2, 1, 0], more: [0, 0, 0, 0.3], disc: [1, 0, 0, 0.6], span: [1.6, 9, 0],
  a: [0.55, 0.05, 0.22], b: [0.1, 0.6, 0.62], c: [0.65, 1, 0.86], k: [0.7, 0.9, 1], l: [1, 1, 1]
};
const views = {
  giris: { up: 0.115, far: 15.5, x: 0.22, y: 0.27, tfar: 23, tx: 0, ty: 0.4, shape: hollow },
  arayuz: { up: 0.2, far: 11.5, x: 0.48, y: 0.06, tfar: 17, tx: 0.08, ty: 0.46, shape: star },
  backend: { up: 0.34, far: 15, x: -0.52, y: 0.02, tfar: 25, tx: 0, ty: 0.44, shape: ringed },
  yapay: { up: 0.66, far: 17, x: -0.5, y: 0.04, tfar: 26, tx: 0, ty: 0.44, shape: galaxy },
  guvenlik: { up: -0.2, far: 11.5, x: 0.44, y: 0.04, tfar: 19, tx: 0, ty: 0.44, shape: pulsar },
  yol: { up: 0.16, far: 21, x: -0.6, y: -0.44, tfar: 34, tx: 0.24, ty: 0.7, shape: home },
  projeler: { up: 0.2, far: 19, x: 0.56, y: 0.44, tfar: 38, tx: 0, ty: -0.74, shape: gate },
  album: { up: 1.1, far: 20, x: 0.6, y: 0.6, tfar: 30, tx: 0.2, ty: 0.7, shape: nebula },
  iletisim: { up: -0.09, far: 10.4, x: 0.04, y: 0.36, tfar: 15, tx: 0, ty: 0.34, shape: hollow }
};
const melt = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k].map((n, i) => mix(n, b[k][i], t))]));
const viewAt = (y, tall) => {
  const keys = Object.keys(views).filter((k) => place[k]);
  const stops = keys.map((k) => {
    const p = place[k];
    if (k === "giris") return 0;
    return clamp(p.top + p.h / 2 - height / 2, 0, root.scrollHeight - height);
  });
  let i = 0;
  while (i < stops.length - 2 && y > stops[i + 1]) i++;
  const gap = stops[i + 1] - stops[i];
  const t = step(0.14, 0.86, (y - stops[i]) / Math.max(1, gap));
  const [a, b] = [views[keys[i]], views[keys[i + 1]]];
  const m = (k) => mix(a[k], b[k], t);
  return { up: m("up"), far: Math.exp(mix(Math.log(tall ? a.tfar : a.far), Math.log(tall ? b.tfar : b.far), t)), x: tall ? m("tx") : m("x"), y: tall ? m("ty") : m("y"), turn: i + t, shape: melt(a.shape, b.shape, t), stir: a.shape === b.shape ? 0 : Math.sin(Math.PI * t) };
};

const start = () => {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL2 yok");
  const build = (type, text) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  };
  const link = (text) => {
    const program = gl.createProgram();
    gl.attachShader(program, build(gl.VERTEX_SHADER, "#version 300 es\nlayout(location = 0) in vec2 p; out vec2 v; void main() { v = p; gl_Position = vec4(p, 0., 1.); }"));
    gl.attachShader(program, build(gl.FRAGMENT_SHADER, text));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    return { program, at: new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(program, k)) }) };
  };
  const { program, at } = link(fragment.replace("STEPS", small ? "100" : "150"));
  const { program: polish, at: on } = link(finish);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const surface = (unit) => {
    const id = gl.createTexture();
    const bind = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, id); };
    bind();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return { bind, fill: (source) => {
      bind();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, unit === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    } };
  };
  const nameplate = surface(0);
  const sky = surface(1);
  const films = shots.map((img) => {
    const s = surface(2);
    const ready = () => { s.fill(img); s.ready = true; };
    if (img.complete && img.naturalWidth) ready(); else img.addEventListener("load", ready);
    return s;
  });

  const write = () => {
    const c = document.createElement("canvas");
    const k = Math.min(Math.max(1.5, Math.min(devicePixelRatio, 3)), 2800 / Math.max(width, height));
    c.width = width * k;
    c.height = height * k;
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    const pad = clamp(width * 0.026, 17.6, 48) * k;
    const lines = c.width > c.height * 1.05 ? ["YUNUS EMRE DURAK"] : ["YUNUS", "EMRE", "DURAK"];
    x.font = "800 200px Shoulders";
    x.letterSpacing = "-2px";
    let size = Math.min(...lines.map((l) => 200 * (c.width - pad * 2) / x.measureText(l).width));
    if (lines.length > 1) size = Math.min(size, c.height * 0.2);
    x.font = `800 ${size}px Shoulders`;
    lines.forEach((l, i) => x.fillText(l, pad - size * 0.02, c.height - pad * 1.1 - (lines.length - 1 - i) * size * 0.83));
    nameplate.fill(c);
  };
  const levels = small ? [2, 1.7, 1.45, 1.2, 1] : [1.25, 1.05, 0.88, 0.75];
  let level = small ? 1 : 0;
  const grid = { w: 2, h: 2, id: gl.createTexture(), frame: gl.createFramebuffer() };
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, grid.id);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, n]) => gl.texParameteri(gl.TEXTURE_2D, k, n));
  const resize = () => {
    const full = Math.min(devicePixelRatio, small ? 2.5 : 2);
    const ratio = Math.min(devicePixelRatio, levels[level]);
    const w = Math.max(2, Math.round(width * full));
    const h = Math.max(2, Math.round(height * full));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    grid.w = Math.max(2, Math.round(width * ratio));
    grid.h = Math.max(2, Math.round(height * ratio));
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, grid.id);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, grid.w, grid.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, grid.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, grid.id, 0);
  };
  const pace = { sum: 0, count: 0, before: 0, climb: small, hold: false };
  const watch = (gap) => {
    if (gap > 0.25) return;
    pace.sum += gap;
    if (++pace.count < 45) return;
    const mean = pace.sum / pace.count;
    pace.sum = pace.count = 0;
    if (pace.hold) return;
    if (pace.before && mean > pace.before * 0.92) {
      level = Math.max(small ? 1 : 0, level - 1);
      pace.hold = true;
      pace.before = 0;
      resize();
      return;
    }
    pace.before = 0;
    if (mean > 0.036 && level < levels.length - 1) {
      pace.before = mean;
      pace.climb = false;
      level += 1;
      resize();
    } else if (mean < 0.0185 && pace.climb && level > 0) {
      pace.climb = false;
      level -= 1;
      resize();
    }
  };
  resize();
  write();
  let settle = 0;
  addEventListener("resize", () => {
    clearTimeout(settle);
    settle = setTimeout(() => {
      const [w, h] = [width, height];
      measure();
      resize();
      if (w !== width || Math.abs(h - height) > 90 || !small) write();
      if (calm) draw(performance.now());
    }, 90);
  });

  fetch("/ufuk/yildiz.json").then((r) => r.json()).then((stars) => {
    const c = document.createElement("canvas");
    c.width = 4096;
    c.height = c.width / 2;
    const x = c.getContext("2d");
    x.fillStyle = "#000";
    x.fillRect(0, 0, c.width, c.height);
    stars.forEach(([ra, dec, mag]) => {
      const r = Math.max(0.42, 1.75 - mag * 0.25) * c.width / 4096;
      x.globalAlpha = clamp(1.25 - mag * 0.13);
      x.fillStyle = ra * 7 % 3 < 1 ? "#ffd9c7" : "#fff";
      x.beginPath();
      x.ellipse((ra + 180) / 360 * c.width, (90 - dec) / 180 * c.height, r / Math.max(0.2, Math.cos(dec * Math.PI / 180)), r, 0, 0, 7);
      x.fill();
    });
    sky.fill(c);
    if (calm) draw(performance.now());
  });

  let last = 0;
  let clock = 0;
  let begin = calm ? 1 : 0;
  let y = scrollY;
  let lost = false;
  const draw = (stamp) => {
    if (last && begin >= 1 && !calm) watch((stamp - last) / 1000);
    const dt = last ? Math.min((stamp - last) / 1000, 0.05) : 0.016;
    last = stamp;
    if (lost) return;
    if (!calm) clock += dt;
    begin = Math.min(1, begin + dt / 2.6);
    const arrive = 1 - (1 - begin) ** 3;
    y = calm ? scrollY : y + (scrollY - y) * (1 - Math.exp(-dt * 6));
    const soft = 1 - Math.exp(-dt * 3);
    pointer.lx += (pointer.x - pointer.lx) * soft;
    pointer.ly += (pointer.y - pointer.ly) * soft;
    if (!open) dive = clamp(dive + (held ? dt / 1.8 : -dt / 0.8));
    if (dive >= 1 && !open) enter();
    const wide = width / height;
    const tall = wide < 1;
    const v = viewAt(y, tall);
    const up = v.up + (calm ? 0 : pointer.ly * 0.05);
    const turn = 0.5 + clock * 0.012 + v.turn * 0.95 + (calm ? 0 : pointer.lx * 0.16);
    const far = mix(v.far * mix(1.7, 1, arrive), 1.35, dive ** 2.2);
    hole.x = mix(v.x * wide, 0, dive * dive);
    hole.y = mix(v.y, 0, dive * dive);
    hole.r = clamp(5.4 / v.far, 0.13, 0.6);
    const shape = melt(v.shape, hollow, step(0, 0.45, dive));
    const stir = v.stir * (1 - dive);
    shape.form[1] *= 1 - stir * 0.3;
    shape.disc[0] += stir * 0.55;
    const drain = calm ? 0 : step(0.03, 0.72, y / height);

    const px = hole.x / wide;
    const holeX = (px + 1) * width / 2;
    const holeY = (1 - hole.y) * height / 2;
    if (!calm) headings.forEach((h) => h.words.forEach((w, i) => {
      const wy = w.y - y;
      if (wy < -height || wy > height * 2) return;
      const inn = 1 - step(1.02, tall ? 0.86 : 0.7, wy / height + (i % 4) * 0.035);
      const out = step(0.2, -0.12, wy / height + (i % 3) * 0.03);
      const pull = Math.max(inn, out);
      if (pull < 0.001) { if (w.on) { w.el.style.transform = w.el.style.opacity = ""; w.on = false; } return; }
      w.on = true;
      const k = pull * pull;
      w.el.style.transform = `translate(${((holeX - w.x) * k * 0.7).toFixed(1)}px, ${((holeY - wy) * k * 0.7).toFixed(1)}px) rotate(${((out > inn ? 1 : -1) * k * 70).toFixed(1)}deg) scale(${(1 - k * 0.92).toFixed(3)}, ${(1 - k * 0.7).toFixed(3)})`;
      w.el.style.opacity = (1 - pull ** 3).toFixed(3);
    }));

    if (film.phase < 1) {
      const before = film.phase;
      film.phase = Math.min(1, film.phase + dt / 1.25);
      if (before < 0.5 && film.phase >= 0.5) film.shown = film.at;
    }
    const away = (y - place.projeler.top) / height;
    const visit = Math.abs(away) < 1.4 ? step(0.62, 0.1, Math.abs(away)) : 0;
    const swap = film.phase >= 1 ? 0 : 1 - Math.abs(film.phase * 2 - 1);
    const pull = Math.max(swap ** 1.6, (1 - visit) ** 1.6);
    const crisp = !swap && visit > 0.995 && dive < 0.01 && films[film.shown].ready;
    if (!calm) shots.forEach((s, i) => s.classList.toggle("acik", crisp && i === film.shown));
    const unit = 2 / height;
    const boxed = [(box.x + box.w / 2 - width / 2) * unit, 1 - (box.y - y + box.h / 2) * unit, box.w / 2 * unit, box.h / 2 * unit];
    const pulled = [pull ** 2 * 7 + dive * dive * 4, pull * 1.5 + dive, calm ? 0 : visit > 0 && films[film.shown].ready ? step(0, 0.08, visit) : 0];
    films[film.shown].bind();
    const dark = arrive * (1 - step(0.86, 1, dive));

    gl.useProgram(program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, grid.frame);
    gl.viewport(0, 0, grid.w, grid.h);
    gl.uniform2f(at.uRes, grid.w, grid.h);
    gl.uniform1f(at.uTime, clock + 30);
    gl.uniform3f(at.uCam, Math.cos(turn) * Math.cos(up) * far, Math.sin(up) * far, Math.sin(turn) * Math.cos(up) * far);
    gl.uniform2f(at.uShift, hole.x, hole.y);
    gl.uniform1f(at.uZoom, 1.9);
    gl.uniform4fv(at.uForm, shape.form);
    gl.uniform4fv(at.uMore, shape.more);
    gl.uniform4fv(at.uDisc, shape.disc);
    gl.uniform3fv(at.uSpan, shape.span);
    gl.uniform3fv(at.uA, shape.a);
    gl.uniform3fv(at.uB, shape.b);
    gl.uniform3fv(at.uC, shape.c);
    gl.uniform3fv(at.uK, shape.k);
    gl.uniform3fv(at.uL, shape.l);
    gl.uniform1f(at.uDark, dark);
    gl.uniform1f(at.uHeat, 1 + dive * 0.8);
    gl.uniform1i(at.uSky, 1);
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, null);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(polish);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, grid.id);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(on.uRes, canvas.width, canvas.height);
    gl.uniform2f(on.uGrid, grid.w, grid.h);
    gl.uniform2f(on.uShift, hole.x, hole.y);
    gl.uniform1f(on.uTime, clock % 60);
    gl.uniform1f(on.uDark, dark);
    gl.uniform3fv(on.uB, shape.b);
    gl.uniform4fv(on.uBox, boxed);
    gl.uniform3fv(on.uPull, pulled);
    gl.uniform1f(on.uSuck, 0.028 + Math.sin(clock * 0.6) * 0.006 + (1 - arrive) * 1.4 + drain ** 2 * 5 + dive * dive * 4);
    gl.uniform1f(on.uSwirl, (1 - arrive) * 0.9 + drain * 0.85 + dive * 1.1);
    gl.uniform1f(on.uName, calm ? 1 - step(0.02, 0.25, y / height) : 1 - step(0.6, 0.8, y / height));
    gl.uniform1i(on.uText, 0);
    gl.uniform1i(on.uShot, 2);
    gl.uniform1i(on.uScene, 3);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  canvas.addEventListener("webglcontextlost", () => { lost = true; root.classList.add("duz"); shots[film.at].classList.add("acik"); });
  document.addEventListener("visibilitychange", () => { last = 0; });
  if (calm) {
    draw(0);
    let waiting = false;
    const again = () => { if (!waiting) { waiting = true; requestAnimationFrame((t) => { waiting = false; draw(t); }); } };
    addEventListener("scroll", again, { passive: true });
    let timer = 0;
    canvas.addEventListener("pointerdown", (e) => { if (over(e)) timer = setTimeout(enter, 1200); });
    addEventListener("pointerup", () => clearTimeout(timer));
  } else {
    const frame = (stamp) => { if (!open) draw(stamp); else last = 0; requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
};

const fonts = Promise.all([document.fonts.load("800 100px Shoulders", "YUNUS"), document.fonts.load("400 16px Familjen", "ğış"), document.fonts.load("600 16px Familjen")]);
Promise.race([fonts, new Promise((r) => setTimeout(r, 3500))]).then(() => {
  let saved = null;
  try { saved = localStorage.getItem("defter-lang"); } catch {}
  speak(saved === "tr" || saved === "en" ? saved : /^tr/i.test(navigator.language) ? "tr" : "en");
  select(0, true);
  try { start(); } catch (error) {
    console.warn("Kara delik açılamadı.", error);
    root.classList.add("duz");
    select(0, true);
  }
  root.classList.remove("bekle");
  measure();
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  new ResizeObserver(measure).observe(one("main"));
});
