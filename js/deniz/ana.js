import { createSea, HOLD } from "./sahne.js?v=22";
import { smooth as curve } from "./yunus.js?v=22";

const root = document.documentElement;
const loader = window.yukle;
loader.started();
const canvas = document.getElementById("deniz");
const door = document.querySelector(".kapi");
const film = document.querySelector(".film");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => v * v * (3 - 2 * v);
const reel = curve([[-60, 0.22], [0, HOLD], [500, 1], [1130, 2.6], [1300, 3.2], [1520, 4.1], [1700, 4.75], [1840, 5.3], [2060, 6], [2120, 6.05]]);
const SPAN = 2060;
const seek = (p) => {
  let a = 0;
  let b = SPAN;
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2;
    if (reel(m) < p) a = m; else b = m;
  }
  return a / SPAN;
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const lang = document.querySelector(".dil");
const texts = [...document.querySelectorAll("[data-en]")].map((el) => ({ el, tr: el.textContent, en: el.dataset.en }));
const labels = [...document.querySelectorAll("[data-en-label]")].map((el) => ({ el, tr: el.getAttribute("aria-label"), en: el.dataset.enLabel }));
const titles = { tr: document.title, en: root.dataset.enTitle };
const speak = (next) => {
  root.lang = next;
  document.title = titles[next];
  texts.forEach(({ el, tr, en }) => { el.textContent = next === "en" ? en : tr; });
  labels.forEach(({ el, tr, en }) => el.setAttribute("aria-label", next === "en" ? en : tr));
  lang.textContent = next === "en" ? "TR" : "EN";
  lang.setAttribute("aria-label", next === "en" ? "Türkçeye geç" : "Switch to English");
};
let saved = "tr";
try { saved = localStorage.getItem("defter-lang") || "tr"; } catch { saved = "tr"; }
speak(saved === "en" ? "en" : "tr");
lang.addEventListener("click", () => {
  const next = root.lang === "en" ? "tr" : "en";
  speak(next);
  try { localStorage.setItem("defter-lang", next); } catch { return; }
});

const lines = [...document.querySelectorAll("[data-an]")].map((el) => {
  const [from, to] = el.dataset.an.split(" ").map(Number);
  return { el, from, to };
});
const write = (p, wake) => lines.forEach(({ el, from, to }) => {
  const first = from <= HOLD;
  const come = first ? smooth(clamp((wake - 0.55) / 0.4)) : smooth(clamp((p - from) / 0.05));
  const leave = to >= 6 ? 0 : smooth(clamp((p - to + 0.055) / 0.055));
  const seen = come * (1 - leave);
  el.style.opacity = seen.toFixed(3);
  el.style.filter = seen > 0.995 || seen < 0.002 ? "" : `blur(${((1 - come) * 16 + leave * 12).toFixed(1)}px)`;
  el.style.transform = `translate3d(0, ${((1 - come) * 26 - leave * 34).toFixed(1)}px, 0)`;
  el.style.visibility = seen < 0.01 ? "hidden" : "visible";
});

const works = document.querySelector(".projeler");
const cards = [...works.querySelectorAll(".kart")];
const picks = [...works.querySelectorAll(".sec")];
const steps = [...works.querySelectorAll(".adim")];
let chosen = 0;
const choose = (next) => {
  chosen = clamp(next, 0, cards.length - 1);
  cards.forEach((card, i) => card.classList.toggle("acik", i === chosen));
  picks.forEach((pick, i) => { if (i === chosen) pick.setAttribute("aria-current", "true"); else pick.removeAttribute("aria-current"); });
  steps[0].disabled = chosen === 0;
  steps[1].disabled = chosen === cards.length - 1;
};
choose(0);
picks.forEach((pick, i) => pick.addEventListener("click", () => choose(i)));
steps.forEach((step, i) => step.addEventListener("click", () => choose(chosen + (i ? 1 : -1))));

const plain = (still) => {
  if (still !== true) root.classList.add("bos");
  root.classList.remove("canli");
  root.classList.add("sade");
  door.style.cssText = "";
  lines.forEach(({ el }) => { el.style.cssText = ""; });
  loader.done();
};

const start = () => {
  if (root.classList.contains("sade")) return plain();
  let sea;
  try {
    sea = createSea(canvas, { onLost: plain, images: cards.map((card) => card.querySelector("img").getAttribute("src")) });
  } catch (error) {
    console.warn("3B sahne açılamadı.", error);
    return plain();
  }
  if (calm) {
    plain(true);
    const still = () => sea.draw(HOLD, 0, { idle: 0, held: 0, speed: 0, wake: 1, open: 1, shade: 0, slide: 0, turn: 0, drift: 0 });
    still();
    addEventListener("resize", still);
    return;
  }
  root.classList.add("canli");
  setTimeout(() => root.classList.add("hazir"), 600);
  history.scrollRestoration = "manual";
  const LEAD = 3.4;
  const height = () => Math.max(1, film.offsetHeight - innerHeight);
  const target = (hash) => {
    const el = hash.length > 1 && document.querySelector(`[data-yer="${CSS.escape(hash.slice(1))}"]`);
    return el ? seek(Number(el.dataset.p)) : null;
  };
  let journey = null;
  const go = (to) => {
    const from = scrollY;
    const end = to * height();
    journey = { from, end, t: 0, time: clamp(Math.abs(end - from) / innerHeight / 5, 1.2, 4.2) };
  };
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((name) => addEventListener(name, () => { journey = null; }, { passive: true, capture: true }));
  addEventListener("click", (e) => {
    const link = e.target.closest?.("a[href^='#']");
    if (!link) return;
    const to = link.getAttribute("href") === "#" ? 0 : target(link.getAttribute("href"));
    if (to === null) return;
    e.preventDefault();
    history.replaceState(null, "", link.getAttribute("href") === "#" ? location.pathname : link.getAttribute("href"));
    go(to);
  });
  addEventListener("hashchange", () => {
    const to = target(location.hash);
    if (to !== null) go(to);
  });
  const opening = target(location.hash);
  scrollTo(0, (opening || 0) * height());

  let pull = null;
  let shift = 0;
  const inWorks = () => now > 2.45 && now < 3.35;
  let now = HOLD;
  addEventListener("pointerdown", (e) => { if (inWorks() && !e.target.closest("button")) pull = { x: e.clientX, y: e.clientY }; });
  addEventListener("pointermove", (e) => {
    if (!pull) return;
    shift = -(e.clientX - pull.x) / Math.min(innerWidth, 900);
    if (Math.abs(shift) > 0.03) root.classList.add("cekiyor");
  }, { passive: true });
  const drop = () => {
    if (!pull) return;
    if (Math.abs(shift) > 0.09) choose(chosen + Math.sign(shift));
    pull = null;
    shift = 0;
    setTimeout(() => root.classList.remove("cekiyor"));
  };
  addEventListener("pointerup", drop);
  addEventListener("pointercancel", drop);
  addEventListener("click", (e) => {
    if (root.classList.contains("cekiyor") && e.target.closest("a")) e.preventDefault();
  }, true);
  addEventListener("keydown", (e) => {
    if (!inWorks()) return;
    if (e.key === "ArrowRight") choose(chosen + 1);
    if (e.key === "ArrowLeft") choose(chosen - 1);
  });
  let wheel = 0;
  let rest = 0;
  addEventListener("wheel", (e) => {
    if (!inWorks() || Math.abs(e.deltaX) < Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (performance.now() < rest) return;
    wheel += e.deltaX;
    if (Math.abs(wheel) > 60) {
      choose(chosen + Math.sign(wheel));
      wheel = 0;
      rest = performance.now() + 650;
    }
  }, { passive: false });

  let slide = 0;
  let glide = 0;
  let turn = 0;
  let facing = 0;
  let clock = opening ? LEAD : 0;
  let last = 0;
  let place = opening || 0;
  let pace = 0;
  let held = 0;
  let before = 0;
  const box = { x: 0, y: 0, size: 0 };
  const frame = (stamp) => {
    if (root.classList.contains("sade")) return;
    requestAnimationFrame(frame);
    const raw = last ? (stamp - last) / 1000 : 0.016;
    last = stamp;
    const dt = Math.min(raw, 0.1);
    clock += dt;
    if (journey) {
      journey.t = Math.min(1, journey.t + dt / journey.time);
      const k = journey.t;
      scrollTo(0, journey.from + (journey.end - journey.from) * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2));
      if (k === 1) journey = null;
    }
    const goal = clamp(scrollY / height());
    const tight = 4.2;
    const gap = clamp(place - goal, -0.5, 0.5);
    const aim = place - gap;
    const fade = Math.exp(-tight * dt);
    const lean = (pace + tight * gap) * dt;
    pace = (pace - tight * lean) * fade;
    place = clamp(aim + (gap + lean) * fade);
    const wake = clamp(clock / LEAD);
    const rise = 1 - Math.pow(1 - wake, 2.6);
    const p = reel(place * SPAN) - (1 - rise) * HOLD;
    now = p;
    const idle = 1 - clamp(place * SPAN / 50);
    const end = smooth(clamp((p - 5.9) / 0.1));
    const want = clamp(chosen + (pull && inWorks() ? shift * 1.2 : 0), -0.25, cards.length - 0.75);
    const away = slide - want;
    const hush = Math.exp(-3.6 * dt);
    const push = (glide + 3.6 * away) * dt;
    glide = (glide - 3.6 * push) * hush;
    slide = want + (away + push) * hush;
    if (Math.abs(glide) > 0.12) facing = glide < 0 ? 1 : 0;
    if (p < 2.5 || p > 3.22) facing = 0;
    turn += (facing - turn) * (1 - Math.exp(-dt * 4.5));
    held = wake >= 1 && (idle > 0.5 || end > 0.5) ? held + dt : Math.max(0, held - dt * 2);
    const speed = (p - before) / Math.max(dt, 0.001);
    before = p;
    sea.draw(p, raw, { idle: Math.max(idle, end), held, speed, slide, turn, drift: glide * 0.3, wake, open: smooth(clamp(clock / 1.1)), shade: idle });
    write(p, wake);
    sea.where(box);
    const w = Math.max(64, box.size * 1.9);
    const h = Math.max(64, box.size * 1.1);
    door.style.transform = `translate(${(box.x - w / 2).toFixed(1)}px, ${(box.y - h / 2).toFixed(1)}px)`;
    door.style.width = `${w.toFixed(0)}px`;
    door.style.height = `${h.toFixed(0)}px`;
    root.style.setProperty("--ilerleme", place.toFixed(4));
    root.classList.toggle("yolda", place * SPAN > 40);
  };
  document.addEventListener("visibilitychange", () => { last = 0; });
  loader.light(4);
  const letters = Promise.all([document.fonts.load("440 1em Archivo", "Yunus"), document.fonts.load("440 1em Archivo", "ğş")]);
  const limit = new Promise((resolve) => setTimeout(resolve, 6000));
  Promise.race([Promise.allSettled([sea.ready(), letters]), limit]).then(() => {
    if (root.classList.contains("sade")) return;
    loader.light(5);
    sea.draw(reel(place * SPAN) - (opening ? 0 : HOLD), 0, { idle: opening ? 0 : 1, held: 0, speed: 0, slide: 0, turn: 0, drift: 0, wake: opening ? 1 : 0, open: 0, shade: opening ? 0 : 1 });
    setTimeout(() => {
      loader.done();
      requestAnimationFrame(frame);
    }, 450);
  });
};
setTimeout(start, 30);
