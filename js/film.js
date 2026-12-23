const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (v) => v * v * (3 - 2 * v);
const ramp = (v, a, b) => smooth(clamp((v - a) / (b - a)));

export const END = 16.1;
export const WORKS = 3;
export const chapters = { hakkinda: 1.85, projeler: 10.2, guvenlik: 12.35, iletisim: END };
const opens = { hakkinda: 1.1, projeler: 8.95, guvenlik: 11.7, iletisim: 14.9 };
const morphs = [
  [0, 1, 0.7, 1.7], [1, 9, 2.25, 3.05], [9, 10, 3.6, 4.3], [10, 1, 4.85, 5.7], [1, "work", 8.45, 9.35],
  ["work", 7, 11.3, 12.15], [7, 8, 14.4, 15.4]
];

export const film = { at: 0, speed: 0, goal: 0 };
let unit = 1;
let wide = 0;
let main = null;
let beats = [];
let ready = false;

export const route = (at, across) => {
  const base = Math.min(Math.floor(across), 2);
  const shown = WORKS + Math.round(clamp(across, 0, 3));
  const real = (kind) => (kind === "work" ? shown : kind);
  let kind = 0;
  for (const [from, to, a, b] of morphs) {
    if (at < a) break;
    if (at < b) return [real(from), real(to), (at - a) / (b - a)];
    kind = to;
  }
  return kind === "work" ? [WORKS + base, WORKS + base + 1, clamp(across - base)] : [kind, kind, 0];
};

export const measure = () => {
  if (!main) return;
  if (innerWidth !== wide) {
    const held = scrollY / unit;
    const first = !wide;
    wide = innerWidth;
    unit = Math.max(360, innerHeight) * (innerWidth < 700 ? 0.8 : 1);
    main.style.height = `${END * unit + innerHeight}px`;
    if (!first) scrollTo({ top: held * unit, behavior: "instant" });
  }
};
export const seek = (at, cut) => {
  scrollTo({ top: at * unit, behavior: "instant" });
  if (cut) {
    film.at = film.goal = at;
    film.speed = 0;
  }
};

const PULL = 5;
const LIMIT = 11;
export const step = (raw) => {
  const dt = Math.min(raw, 0.1);
  film.goal = clamp(scrollY / unit, 0, END);
  const reach = (LIMIT * 2) / PULL;
  const gap = clamp(film.at - film.goal, -reach, reach);
  const goal = film.at - gap;
  const fade = Math.exp(-PULL * dt);
  const lean = (film.speed + PULL * gap) * dt;
  film.speed = (film.speed - PULL * lean) * fade;
  film.at = clamp(goal + (gap + lean) * fade, 0, END);
  return film;
};

export const split = () => {
  document.querySelectorAll(".live .say").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.replaceChildren(...words.flatMap((word, i) => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = word;
      return i ? [" ", span] : [span];
    }));
  });
  beats = [...document.querySelectorAll("[data-beat]")].map((el) => {
    const [from, to] = el.dataset.beat.split(" ").map(Number);
    return { el, from, to, words: [...el.querySelectorAll(".word")], pin: el.dataset.pin, seen: -1, state: "" };
  });
};

export const start = (el) => {
  main = el;
  ready = true;
  split();
  measure();
};
export const stop = () => {
  ready = false;
  if (main) main.style.height = "";
  beats.forEach(({ el, words }) => [el, ...words].forEach((part) => { part.style.cssText = ""; }));
};

export const find = (node) => {
  const beat = beats.find(({ el }) => el.contains(node));
  return beat ? { at: clamp((Math.max(0, beat.from) + Math.min(END, beat.to)) / 2, 0, END), seen: beat.seen } : null;
};
export const chapter = () => Object.keys(opens).reduce((now, key) => (film.at >= opens[key] ? key : now), "");

export const quiet = { x: 0, y: 0, w: 0, h: 0, hush: 0 };
export const paint = (pin) => {
  if (!ready) return;
  const at = film.at;
  let loud = null;
  beats.forEach((beat) => {
    const { el, from, to, words } = beat;
    const gone = at < from - 0.02 || at > to + 0.02;
    if (gone) {
      if (beat.seen !== 0) {
        beat.seen = 0;
        el.style.opacity = 0;
        el.style.pointerEvents = "none";
        el.style.transform = "translateZ(-600px)";
      }
      return;
    }
    const enter = from < 0 ? 1 : clamp((at - from) / 0.34);
    const leave = to > END ? 0 : ramp(at, to - 0.26, to);
    const life = from < 0 ? clamp(at / to) * 0.5 + 0.5 : clamp((at - from) / (Math.min(to, END) - from));
    const come = 1 - Math.pow(1 - enter, 3);
    const spot = beat.pin === undefined ? null : pin(beat.pin);
    const shown = come * (1 - leave) * (spot ? spot.seen : 1);
    const depth = -360 * (1 - come) + (life - 0.5) * 90 + leave * 330;
    let place = "";
    if (spot) {
      el.classList.toggle("left", spot.x + 185 > innerWidth);
      place = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px) `;
    }
    el.style.transform = spot ? place : `translateZ(${depth.toFixed(1)}px)`;
    el.style.opacity = shown.toFixed(3);
    if ((shown > 0.5) !== (beat.seen > 0.5) || beat.seen <= 0) el.style.pointerEvents = shown > 0.5 ? "auto" : "none";
    beat.seen = Math.max(shown, 0.001);
    words.forEach((word, i) => {
      const own = clamp((enter * (1 + words.length * 0.09) - i * 0.09) / 0.8);
      const rest = Math.pow(1 - own, 3);
      const side = i % 2 ? 1 : -1;
      word.style.transform = rest > 0.001 || leave ? `translate3d(${(side * leave * (20 + i * 9)).toFixed(1)}px, ${(rest * 60 - leave * i * 5).toFixed(1)}px, ${(-rest * 240 + leave * i * 30).toFixed(1)}px) rotateX(${(-rest * 70).toFixed(1)}deg)` : "";
      word.style.opacity = rest > 0.001 ? (1 - rest).toFixed(3) : "";
    });
    if (!spot && !el.hasAttribute("data-open") && (!loud || shown > loud.shown)) loud = { el, shown };
  });
  const hush = loud ? loud.shown : 0;
  quiet.hush += (hush * 0.88 - quiet.hush) * 0.14;
  if (loud && loud.shown > 0.15) {
    const inner = loud.el.querySelector(".slide[data-on] .card") || loud.el;
    const box = inner.getBoundingClientRect();
    const next = {
      x: ((box.left + box.right) / innerWidth) - 1, y: 1 - (box.top + box.bottom) / innerHeight,
      w: box.width / innerWidth, h: box.height / innerHeight
    };
    const rate = quiet.hush < 0.12 ? 1 : 0.12;
    ["x", "y", "w", "h"].forEach((key) => { quiet[key] += (next[key] - quiet[key]) * rate; });
  }
};
