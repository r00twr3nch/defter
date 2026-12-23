const root = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v) => Math.min(1, Math.max(0, v));

const NAME = "Berna";
const latin = Array.from("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ");
const marks = Array.from("@#$%&*!?+-/=~^·<>[]{}");
const turk = Array.from("çğıöşüÇĞİÖŞÜ");
const glyph = () => {
  const roll = Math.random();
  const bag = roll < 0.02 ? turk : roll < 0.7 ? latin : marks;
  return bag[Math.floor(Math.random() * bag.length)];
};
const reelOf = () => {
  const words = new Set();
  while (words.size < 99) {
    const word = Array.from({ length: 5 }, glyph).join("");
    if (word !== NAME) words.add(word);
  }
  const reel = [...words];
  reel.splice(Math.floor(Math.random() * (reel.length + 1)), 0, NAME);
  return reel;
};
const make = (className, text, hidden) => {
  const el = document.createElement("span");
  el.className = className;
  el.textContent = text;
  if (hidden) el.setAttribute("aria-hidden", "true");
  return el;
};
const textsIn = (el) => {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  return nodes;
};

const letter = document.querySelector(".mektup");
if (letter) {
  textsIn(letter).filter((node) => node.nodeValue.includes(NAME)).forEach((node) => {
    const parts = node.nodeValue.split(NAME);
    node.replaceWith(...parts.flatMap((part, i) => {
      if (!i) return [part];
      const hold = document.createElement("span");
      hold.className = "bozuk";
      hold.append(make("sr", NAME), make("olcu", NAME, true), make("yuz", NAME, true));
      return [hold, part];
    }));
  });
  if (!reduce) {
    const faces = letter.querySelectorAll(".yuz");
    const reel = reelOf();
    let index = 0;
    const show = () => {
      faces.forEach((face) => { face.textContent = reel[index % reel.length]; });
      index += 1;
    };
    show();
    setInterval(show, 260);
  }
}

if (localStorage.getItem("defter-lang") === "en") {
  root.lang = "en";
  document.querySelectorAll("[data-en]").forEach((el) => { el.textContent = el.dataset.en; });
}

const passages = letter && !reduce ? [...letter.querySelectorAll("p")].map((el) => {
  textsIn(el).filter((node) => !node.parentElement.closest(".bozuk") && node.nodeValue.trim()).forEach((node) => {
    node.replaceWith(...node.nodeValue.split(/(\s+)/).filter(Boolean).map((part) => (part.trim() ? make("kelime", part) : part)));
  });
  return { el, words: [...el.querySelectorAll(".kelime, .bozuk")], lit: -1 };
}) : [];

let dirty = true;
const kindle = () => {
  requestAnimationFrame(kindle);
  if (!dirty) return;
  dirty = false;
  const boxes = passages.map(({ el }) => el.getBoundingClientRect());
  const ended = scrollY > root.scrollHeight - innerHeight - 4;
  passages.forEach((passage, i) => {
    const { top, height } = boxes[i];
    const lit = ended ? 1 : clamp((innerHeight * 0.8 - top) / (height + innerHeight * 0.12));
    if (Math.abs(lit - passage.lit) < 0.001) return;
    passage.lit = lit;
    const reach = lit * (passage.words.length + 7);
    passage.words.forEach((word, j) => {
      const heat = clamp((reach - j) / 7);
      if (word.heat === heat) return;
      word.heat = heat;
      word.style.setProperty("--ates", heat.toFixed(2));
    });
  });
};
if (passages.length) {
  root.classList.add("tutusur");
  const mark = () => { dirty = true; };
  addEventListener("scroll", mark, { passive: true });
  addEventListener("resize", mark);
  document.fonts?.ready.then(mark);
  kindle();
}

const open = async () => {
  if (reduce) throw new Error("still");
  const { createHarabat } = await import("./harabat.js?v=18");
  const scene = createHarabat({
    canvas: document.getElementById("harabat"),
    place: document.body.dataset.yer,
    progress: () => {
      const room = Math.max(1, root.scrollHeight - innerHeight);
      return { at: clamp(scrollY / room), span: room / innerHeight };
    }
  });
  document.querySelectorAll(".kapi").forEach((link) => link.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    root.classList.add("iniyor");
    const go = () => { location.href = link.href; };
    scene.enter(go);
    setTimeout(go, 1900);
  }));
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    root.classList.remove("iniyor");
    scene.surface();
  });
  requestAnimationFrame(() => root.classList.add("ready"));
};
open().catch(() => {
  root.classList.remove("live");
  root.classList.add("flat");
});
