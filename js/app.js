import { film, chapters, chapter, seek, measure, split, start, stop, find } from "./film.js?v=18";

const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v) => Math.min(1, Math.max(0, v));
let universe = null;

const translatable = [...document.querySelectorAll("[data-en]")].map((el) => ({ el, tr: el.textContent, en: el.dataset.en }));
const labelled = [...document.querySelectorAll("[data-en-label]")].map((el) => ({ el, tr: el.getAttribute("aria-label"), en: el.dataset.enLabel }));
const titles = { tr: document.title, en: root.dataset.enTitle || document.title };
const langButton = document.querySelector(".lang");
const remember = (lang) => {
  try {
    localStorage.setItem("defter-lang", lang);
  } catch {}
};
const recall = () => {
  try {
    return localStorage.getItem("defter-lang");
  } catch {
    return null;
  }
};
const speak = (lang) => {
  root.lang = lang;
  translatable.forEach((item) => { item.el.textContent = item[lang]; });
  labelled.forEach((item) => item.el.setAttribute("aria-label", item[lang]));
  document.title = titles[lang];
  if (langButton) {
    langButton.textContent = lang === "tr" ? "EN" : "TR";
    langButton.setAttribute("aria-label", lang === "tr" ? "Switch to English" : "Türkçeye geç");
  }
};
if (recall() === "en") speak("en");
langButton?.addEventListener("click", () => {
  const next = root.lang === "en" ? "tr" : "en";
  speak(next);
  if (root.classList.contains("live")) split();
  remember(next);
  universe?.spell();
});

const top = document.querySelector(".top");
const menu = document.querySelector(".menu");
const nav = document.querySelector("#menu");
const toggle = (open) => {
  top.classList.toggle("open", open);
  root.classList.toggle("locked", open);
  menu.setAttribute("aria-expanded", String(open));
};
menu?.addEventListener("click", () => toggle(!top.classList.contains("open")));
nav?.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && top?.classList.contains("open")) {
    toggle(false);
    menu.focus();
  }
});
matchMedia("(min-width: 56.001rem)").addEventListener("change", (e) => { if (e.matches && menu) toggle(false); });

const links = [...document.querySelectorAll("#menu a[href^='/#']")];
const main = document.querySelector("main");

const track = document.querySelector(".track");
const slides = [...document.querySelectorAll(".slide")];
const picks = [...document.querySelectorAll(".pick")];
const steps = [...document.querySelectorAll(".step")];
let slideAt = 0;
let chosen = 0;
const slide = () => slideAt;
const choose = (i) => {
  const next = Math.min(slides.length - 1, Math.max(0, i));
  track.scrollTo({ left: next * track.clientWidth, behavior: reduce.matches ? "auto" : "smooth" });
};
const slid = () => {
  slideAt = track.scrollLeft / Math.max(1, track.clientWidth);
  chosen = Math.round(slideAt);
  slides.forEach((el, i) => {
    const off = i - slideAt;
    el.style.opacity = clamp(1 - Math.abs(off) * 1.9);
    el.toggleAttribute("data-on", i === chosen);
    if (!reduce.matches) [...el.firstElementChild.children].forEach((part, j) => { part.style.transform = off ? `translateX(${off * (40 + j * 55)}px)` : ""; });
  });
  picks.forEach((el, i) => {
    if (i === chosen) el.setAttribute("aria-current", "true");
    else el.removeAttribute("aria-current");
  });
  steps.forEach((el) => { el.disabled = Number(el.dataset.step) < 0 ? chosen === 0 : chosen === slides.length - 1; });
};
if (track) {
  track.addEventListener("scroll", slid, { passive: true });
  picks.forEach((el, i) => el.addEventListener("click", () => choose(i)));
  steps.forEach((el) => el.addEventListener("click", () => choose(chosen + Number(el.dataset.step))));
  let grab = null;
  let dragged = false;
  track.addEventListener("pointerdown", (e) => {
    dragged = false;
    if (e.pointerType === "mouse" && e.button === 0) grab = { x: e.clientX, left: track.scrollLeft, from: chosen };
  });
  addEventListener("pointermove", (e) => {
    if (!grab) return;
    const moved = e.clientX - grab.x;
    if (!dragged && Math.abs(moved) < 6) return;
    dragged = true;
    track.classList.add("grabbed");
    track.scrollLeft = grab.left - moved;
  });
  const release = (e) => {
    if (!grab) return;
    const { x, from } = grab;
    grab = null;
    if (!dragged) return;
    const moved = e.clientX - x;
    choose(Math.abs(moved) > 60 ? from - Math.sign(moved) : from);
    setTimeout(() => track.classList.remove("grabbed"), reduce.matches ? 0 : 600);
  };
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  track.addEventListener("dragstart", (e) => e.preventDefault());
  track.addEventListener("click", (e) => {
    if (dragged) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
  slid();
}

let shown = null;
const follow = () => {
  top?.classList.toggle("scrolled", film.at > 0.75);
  const now = chapter();
  if (now === shown) return;
  shown = now;
  links.forEach((a) => {
    if (a.hash.slice(1) === now) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
};
const travel = (hash, cut) => {
  const at = chapters[hash.slice(1)];
  if (at === undefined || !root.classList.contains("live")) return false;
  seek(at, cut);
  return true;
};
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href*='#']");
  if (!a || a.pathname !== location.pathname || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (travel(a.hash)) {
    e.preventDefault();
    history.pushState(null, "", a.hash);
  }
});
addEventListener("popstate", () => { if (location.hash) travel(location.hash); });
document.addEventListener("focusin", (e) => {
  if (!root.classList.contains("live") || !e.target.matches(":focus-visible")) return;
  const beat = find(e.target);
  if (beat && beat.seen < 0.5) seek(beat.at);
});

const decode = () => {
  const bag = "0123456789ABCDEFÇĞİÖŞÜ<>{}[]#$%&";
  const parts = [...document.querySelectorAll("h1 [data-decode]")].map((el) => ({ el, text: el.textContent }));
  const began = performance.now();
  const step = (now) => {
    const k = (now - began) / 950;
    parts.forEach(({ el, text }, row) => {
      const settled = Math.floor((k * 1.25 - row * 0.2) * text.length);
      el.textContent = Array.from(text).map((c, i) => (i <= settled || c === " " ? c : bag[Math.floor(Math.random() * bag.length)])).join("");
    });
    if (k < 1) requestAnimationFrame(step);
    else parts.forEach(({ el, text }) => { el.textContent = text; });
  };
  requestAnimationFrame(step);
};

const canvas = document.getElementById("space");
const door = document.querySelector(".door");
const plain = () => {
  stop();
  root.classList.remove("live", "ready");
  root.classList.add("flat");
};
const launch = async () => {
  if (!canvas) return;
  if (reduce.matches) return plain();
  if (main.querySelector("[data-beat]")) {
    history.scrollRestoration = "manual";
    start(main);
    addEventListener("resize", measure);
    if (!travel(location.hash, true)) seek(0, true);
    const watch = () => {
      follow();
      requestAnimationFrame(watch);
    };
    watch();
  }
  if (film.at < 0.1) decode();
  try {
    await Promise.race([document.fonts.load("800 80px Archivo", "Kur"), new Promise((done) => setTimeout(done, 1500))]);
    const { createScene } = await import("./scene.js?v=18");
    const scene = createScene(canvas, {
      slide,
      words: () => (root.lang === "en" ? ["Build.", "Break."] : ["Kur.", "Boz."]),
      onLost: plain,
      onDoor: (box) => {
        door.hidden = !box;
        if (!box) return;
        const w = Math.max(56, box.w + 16);
        const h = Math.max(56, box.h + 16);
        door.style.transform = `translate(${box.x + box.w / 2 - w / 2}px, ${box.y + box.h / 2 - h / 2}px)`;
        door.style.width = `${w}px`;
        door.style.height = `${h}px`;
      }
    });
    universe = scene;
    ["pointerenter", "focus"].forEach((name) => door.addEventListener(name, () => scene.hover(true)));
    ["pointerleave", "blur"].forEach((name) => door.addEventListener(name, () => scene.hover(false)));
    door.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      root.classList.add("diving");
      const go = () => { location.href = door.href; };
      scene.enter(go);
      setTimeout(go, 1800);
    });
    addEventListener("pageshow", (e) => {
      if (!e.persisted) return;
      root.classList.remove("diving");
      scene.surface();
    });
    root.classList.add("ready");
  } catch (error) {
    console.warn("3B sahne açılamadı, sade sürüm gösteriliyor.", error);
    plain();
  }
};
launch();
