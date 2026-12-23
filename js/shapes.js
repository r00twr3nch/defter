import { atlas } from "./atlas.js?v=18";

const TAU = Math.PI * 2;

export const randomFrom = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const lerp = (a, b, t) => a + (b - a) * t;
const pick = (list, r) => list[Math.floor(r() * list.length)];
const gauss = (r) => (r() + r() + r() + r() - 2) * 0.7;

const cloud = (n, r, place) => {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const p = place(i, r);
    out[i * 3] = p[0];
    out[i * 3 + 1] = p[1];
    out[i * 3 + 2] = p[2];
  }
  return out;
};

const flatten = (segments) => new Float32Array(segments.flat(2));

const between = (a, b, t, r, spread = 0) => [
  lerp(a[0], b[0], t) + gauss(r) * spread,
  lerp(a[1], b[1], t) + gauss(r) * spread,
  lerp(a[2], b[2], t) + gauss(r) * spread
];

const girth = [
  [0, 0.05], [0.05, 0.13], [0.105, 0.19], [0.135, 0.36], [0.19, 0.56], [0.28, 0.76],
  [0.4, 0.88], [0.52, 0.82], [0.66, 0.58], [0.8, 0.32], [0.92, 0.16], [1, 0.1]
];

const radiusAt = (t) => {
  for (let i = 1; i < girth.length; i++) {
    if (t <= girth[i][0]) {
      const [a, ra] = girth[i - 1];
      const [b, rb] = girth[i];
      const k = (t - a) / (b - a);
      return lerp(ra, rb, k * k * (3 - 2 * k));
    }
  }
  return 0.1;
};

const spine = (t) => [4.1 - 8 * t, 1.9 * Math.sin(Math.PI * (t * 0.92 + 0.06)) - 1.05];

const spineFrame = (t) => {
  const [x, y] = spine(t);
  const [x2, y2] = spine(t + 0.001);
  const len = Math.hypot(x2 - x, y2 - y);
  const dx = (x2 - x) / len;
  const dy = (y2 - y) / len;
  return { x, y, dx, dy, nx: dy, ny: -dx };
};

const onSpine = (t, along, up, side) => {
  const f = spineFrame(t);
  return [f.x + f.dx * along + f.nx * up, f.y + f.dy * along + f.ny * up, side];
};

const bodyPoint = (t, angle) => {
  const rad = radiusAt(t);
  const beak = t < 0.12 ? -0.08 : 0;
  return onSpine(t, 0, Math.cos(angle) * rad + beak, Math.sin(angle) * rad * 0.74);
};

export const dolphin = (n, r) => cloud(n, r, () => {
  const roll = r();
  if (roll < 0.55) {
    const line = Math.floor(r() * 30);
    return bodyPoint(Math.pow(r(), 0.92), (line / 30) * TAU + gauss(r) * 0.02);
  }
  if (roll < 0.84) {
    let t = r();
    while (r() > radiusAt(t) / 0.88) t = r();
    return bodyPoint(t, r() * TAU);
  }
  if (roll < 0.91) {
    const h = 1 - Math.sqrt(r());
    const chord = lerp(1.35, 0.12, Math.pow(h, 0.8));
    return onSpine(0.42, h * 1.25 + r() * chord, 0.8 + h * 1.02, gauss(r) * 0.05 * (1 - h));
  }
  if (roll < 0.94) {
    const side = r() < 0.5 ? -1 : 1;
    const h = 1 - Math.sqrt(r());
    const chord = lerp(0.72, 0.1, h);
    return onSpine(0.25, h * 0.95 + r() * chord, -0.42 - h * 0.85, side * (0.4 + h * 0.7));
  }
  const side = r() < 0.5 ? -1 : 1;
  const h = 1 - Math.sqrt(r());
  const chord = lerp(0.85, 0.12, h);
  return onSpine(0.985, h * 0.72 + r() * chord - 0.1, h * 0.3 + gauss(r) * 0.03, side * h * 1.55);
});

const delphinusStars = [[0, 0], [0.579, 0.166], [0.818, 0.221], [1.014, 0], [0.787, 0.007]].map(([u, v]) => {
  const t = lerp(0.84, 0.17, u / 1.014);
  return onSpine(t, 0, (v - 0.09) * 4.2, 0.55);
});
const delphinusLinks = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]];

const COLS = 64;
const ROWS = 40;
const LAYERS = 3;
const rain = (n, r) => cloud(n, r, () => [
  (Math.floor(r() * COLS) / (COLS - 1) - 0.5) * 27,
  (Math.floor(r() * ROWS) / (ROWS - 1) - 0.5) * 16,
  -Math.floor(r() * LAYERS) * 2.6
]);

const brain = (() => {
  const r = randomFrom(19);
  const nodes = [];
  let guard = 0;
  while (nodes.length < 74 && guard++ < 20000) {
    const side = nodes.length % 2 ? 1 : -1;
    const a = r() * TAU;
    const z = r() * 2 - 1;
    const s = Math.sqrt(1 - z * z);
    const shell = 0.55 + r() * 0.45;
    const p = [side * 1.35 + Math.cos(a) * s * 1.75 * shell, Math.sin(a) * s * 2.55 * shell, z * 2.5 * shell];
    if (side * p[0] < 0.12) continue;
    if (nodes.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.62)) continue;
    nodes.push(p);
  }
  const links = [];
  const seen = new Set();
  nodes.forEach((p, i) => {
    nodes.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j])
      .sort((a, b) => a[0] - b[0]).slice(1, 4).forEach(([, j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) {
          seen.add(key);
          links.push([p, nodes[j]]);
        }
      });
  });
  return { nodes, links };
})();

const synapsis = (n, r) => cloud(n, r, () => {
  if (r() < 0.55) {
    const p = pick(brain.nodes, r);
    const a = r() * TAU;
    const z = r() * 2 - 1;
    const s = Math.sqrt(1 - z * z) * 0.17;
    return [p[0] + Math.cos(a) * s, p[1] + Math.sin(a) * s, p[2] + z * 0.17];
  }
  const [a, b] = pick(brain.links, r);
  return between(a, b, r(), r, 0.03);
});

const digits = {
  1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  3: ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  4: ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  5: ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  6: [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  7: ["#####", "....#", "...#.", "..#..", "..#..", ".#...", ".#..."],
  8: [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  9: [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."]
};
const puzzle = ["53..7....", "6..195...", ".98....6.", "8...6...3", "4..8.3..1", "7...2...6", ".6....28.", "...419..5", "....8..79"];
const CELL = 0.76;
const HALF = CELL * 4.5;
const inkCells = [];
puzzle.forEach((row, y) => Array.from(row).forEach((d, x) => {
  if (d === ".") return;
  digits[d].forEach((line, gy) => Array.from(line).forEach((c, gx) => {
    if (c === "#") inkCells.push([(x + 0.5) * CELL - HALF + (gx - 2) * 0.085, HALF - (y + 0.5) * CELL - (gy - 3) * 0.075]);
  }));
}));
const melt = (x, y) => {
  const depth = Math.max(0, (-y - 1.3) / (HALF - 1.3));
  const drip = Math.pow(0.5 + 0.5 * Math.sin(x * 3.1 + 0.7) * Math.cos(x * 1.27), 2);
  return y - depth * depth * drip * 1.9;
};
const sudoku = (n, r) => cloud(n, r, () => {
  const roll = r();
  if (roll < 0.42) {
    const p = pick(inkCells, r);
    const x = p[0] + (r() - 0.5) * 0.08;
    const y = p[1] + (r() - 0.5) * 0.07;
    return [x, melt(x, y), 0.32 + gauss(r) * 0.03];
  }
  const heavy = roll < 0.74;
  const i = heavy ? Math.floor(r() * 4) * 3 : Math.floor(r() * 10);
  const line = i * CELL - HALF;
  const along = r() * HALF * 2 - HALF;
  const z = (r() < 0.6 ? 0.3 : -0.3) + gauss(r) * (heavy ? 0.05 : 0.02);
  const fat = gauss(r) * (heavy ? 0.035 : 0.012);
  const [x, y] = r() < 0.5 ? [line + fat, along] : [along, line + fat];
  return [x, melt(x, y), z];
});
const sudokuLines = () => {
  const segments = [];
  for (const z of [0.3, -0.3]) {
    for (let i = 0; i <= 9; i += 3) {
      const line = i * CELL - HALF;
      for (let k = 0; k < 40; k++) {
        const a = -HALF + (k / 40) * HALF * 2;
        const b = -HALF + ((k + 1) / 40) * HALF * 2;
        segments.push([[line, melt(line, a), z], [line, melt(line, b), z]]);
        segments.push([[a, melt(a, line), z], [b, melt(b, line), z]]);
      }
    }
  }
  return flatten(segments);
};

const players = Array.from({ length: 6 }, (_, i) => {
  const a = (i / 6) * TAU + 0.35;
  return [Math.cos(a) * 3.3, 0.55, Math.sin(a) * 3.3];
});
const signal = (n, r) => cloud(n, r, () => {
  const roll = r();
  if (roll < 0.16) {
    const p = pick(players, r);
    const a = r() * TAU;
    const z = r() * 2 - 1;
    const s = Math.sqrt(1 - z * z) * 0.27;
    return [p[0] + Math.cos(a) * s, p[1] + z * 0.27, p[2] + Math.sin(a) * s];
  }
  if (roll < 0.23) {
    const a = r() * TAU;
    const y = r() * 2.4;
    const s = 0.07 + 0.1 * (1 - y / 2.4);
    return [Math.cos(a) * s, y, Math.sin(a) * s];
  }
  const ring = 0.45 + Math.floor(r() * 9) * 0.45;
  const a = r() * TAU;
  return [Math.cos(a) * ring + gauss(r) * 0.03, 0, Math.sin(a) * ring + gauss(r) * 0.03];
});

const TILE = 1.24;
const board = (() => {
  const r = randomFrom(7);
  const tiles = [];
  for (let x = 0; x < 5; x++) {
    for (let z = 0; z < 5; z++) {
      const centre = x === 2 && z === 2;
      tiles.push({ x: (x - 2) * TILE, z: (z - 2) * TILE, h: centre ? 0.2 : pick([0.2, 0.2, 0.42, 0.68], r) });
    }
  }
  return tiles;
})();
const FLOOR = -2.2;
const tileEdges = board.flatMap(({ x, z, h }) => {
  const s = TILE * 0.45;
  const corners = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([a, b]) => [x + a, z + b]);
  return corners.flatMap(([a, b], i) => {
    const [c, d] = corners[(i + 1) % 4];
    return [
      [[a, FLOOR, b], [c, FLOOR, d]],
      [[a, FLOOR + h, b], [c, FLOOR + h, d]],
      [[a, FLOOR, b], [a, FLOOR + h, b]]
    ];
  });
});
const glassRadius = (k) => {
  const stops = [[0, 0.62], [0.12, 0.8], [0.3, 0.84], [0.55, 0.56], [0.72, 0.58], [1, 0.88]];
  for (let i = 1; i < stops.length; i++) {
    if (k <= stops[i][0]) {
      const q = (k - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return lerp(stops[i - 1][1], stops[i][1], q * q * (3 - 2 * q));
    }
  }
  return 0.88;
};
const teaTable = (n, r) => cloud(n, r, () => {
  const roll = r();
  const a = r() * TAU;
  if (roll < 0.34) {
    const [p, q] = pick(tileEdges, r);
    return between(p, q, r(), r, 0.015);
  }
  if (roll < 0.44) {
    const t = pick(board, r);
    return [t.x + (r() - 0.5) * TILE * 0.9, FLOOR + t.h, t.z + (r() - 0.5) * TILE * 0.9];
  }
  if (roll < 0.54) {
    const s = 0.55 + Math.sqrt(r()) * 0.85;
    return [Math.cos(a) * s, FLOOR + 0.26 + Math.pow(s / 1.4, 3) * 0.24, Math.sin(a) * s];
  }
  if (roll < 0.6) {
    const s = pick([0.88, 0.62], r) + gauss(r) * 0.01;
    return [Math.cos(a) * s, FLOOR + (s > 0.7 ? 3.75 : 0.42), Math.sin(a) * s];
  }
  if (roll < 0.9) {
    const k = r();
    const s = glassRadius(k);
    return [Math.cos(a) * s, FLOOR + 0.42 + k * 3.33, Math.sin(a) * s];
  }
  if (roll < 0.95) {
    const s = Math.sqrt(r()) * 0.7;
    return [Math.cos(a) * s, FLOOR + 3.2, Math.sin(a) * s];
  }
  const k = r();
  return [Math.sin(k * 7) * 0.22 * k + gauss(r) * 0.08, FLOOR + 3.9 + k * 1.7, Math.cos(k * 6) * 0.2 * k];
});

const R = 3.35;
const spherePoint = (i, n) => {
  const y = 1 - (i / (n - 1)) * 2;
  const s = Math.sqrt(1 - y * y);
  const a = i * 2.399963;
  return [Math.cos(a) * s * R, y * R, Math.sin(a) * s * R];
};
const hubs = Array.from({ length: 26 }, (_, i) => spherePoint(i + 1, 28));
const arcs = (() => {
  const r = randomFrom(41);
  return Array.from({ length: 30 }, () => {
    const a = pick(hubs, r);
    let b = pick(hubs, r);
    let guard = 0;
    while ((b === a || a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0) && guard++ < 60) b = pick(hubs, r);
    return [a, b];
  });
})();
const arcPoint = ([a, b], t) => {
  const p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const len = Math.hypot(...p) || 1;
  const lift = R * (1 + Math.sin(Math.PI * t) * 0.2);
  return p.map((v) => (v / len) * lift);
};
const globe = (n, r) => cloud(n, r, () => {
  const roll = r();
  if (roll < 0.56) return spherePoint(Math.floor(r() * 1500), 1500);
  if (roll < 0.8) return arcPoint(pick(arcs, r), r());
  const p = pick(hubs, r);
  return p.map((v) => v + gauss(r) * 0.1);
});

export const formations = (n) => {
  const river = cloud(n, randomFrom(3), (i, r) => {
    const x = (r() - 0.5) * 30;
    const thin = r() < 0.7 ? 0.8 : 2.2;
    return [x, x * 0.62 + Math.sin(x * 0.7) * 0.6 + gauss(r) * thin, gauss(r) * 3.4 - 1.5];
  });
  return [
    river, rain(n, randomFrom(5)), river, synapsis(n, randomFrom(13)), sudoku(n, randomFrom(17)),
    signal(n, randomFrom(23)), teaTable(n, randomFrom(29)), globe(n, randomFrom(31)), river
  ];
};

const belt = hubs.filter((p) => Math.abs(p[1]) < 2.3);
const spread = [belt[0]];
while (spread.length < 6) {
  const room = (p) => Math.min(...spread.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])));
  spread.push(belt.reduce((best, p) => (room(p) > room(best) ? p : best)));
}
export const stars = { delphinus: delphinusStars, globe: spread };

export const word = (n, text, broken) => {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 420;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  let size = 300;
  const font = () => `800 ${size}px Archivo, "Segoe UI", sans-serif`;
  ctx.fontStretch = "expanded";
  ctx.font = font();
  size = Math.min(320, (size * 860) / ctx.measureText(text).width);
  ctx.font = font();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 450, 215);
  const data = ctx.getImageData(0, 0, 900, 420).data;
  const inside = [];
  const rim = [];
  const on = (x, y) => data[(y * 900 + x) * 4 + 3] > 120;
  for (let y = 4; y < 416; y += 2) for (let x = 4; x < 896; x += 2) {
    if (!on(x, y)) continue;
    inside.push([x, y]);
    if (!on(x - 4, y) || !on(x + 4, y) || !on(x, y - 4) || !on(x, y + 4)) rim.push([x, y]);
  }
  const r = randomFrom(broken ? 71 : 67);
  const chance = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  return cloud(n, r, () => {
    const [px, py] = pick(r() < 0.5 ? rim : inside, r);
    let x = ((px + r() * 2 - 450) / 900) * 9;
    let y = ((210 - py + r() * 2) / 900) * 9;
    let z = (r() - 0.5) * 0.7;
    if (broken) {
      const a = Math.floor((x + y * 0.55) / 0.85);
      const b = Math.floor((y - x * 0.3) / 0.95);
      const far = 0.12 + Math.max(0, x + 1) * 0.1;
      const turn = (chance(a, b) - 0.5) * 0.7 * far;
      const cx = x - Math.round(x);
      const cy = y - Math.round(y);
      x += -cy * turn + (chance(b, a + 3) - 0.35) * far * 1.5;
      y += cx * turn + (chance(a + 9, b) - 0.5) * far * 1.7;
      z += (chance(a, b + 5) - 0.4) * far * 4;
      if (r() < 0.12) {
        x += gauss(r) * 2.4;
        y += gauss(r) * 2.4;
        z += gauss(r) * 3;
      }
    }
    return [x, y, z];
  });
};

export const drawings = () => {
  const smooth = (link, steps) => Array.from({ length: steps }, (_, i) => [arcPoint(link, i / steps), arcPoint(link, (i + 1) / steps)]);
  return {
    delphinus: flatten(delphinusLinks.map(([a, b]) => [delphinusStars[a], delphinusStars[b]])),
    synapsis: flatten(brain.links),
    sudoku: sudokuLines(),
    tea: flatten(tileEdges),
    globe: flatten(arcs.flatMap((link) => smooth(link, 18)))
  };
};

export const sky = () => {
  const r = randomFrom(77);
  const dots = { local: [], centre: [], seed: [] };
  const lines = { local: [], centre: [], seed: [] };
  const places = [];
  atlas.forEach((figure, i) => {
    const angle = i * 2.399963 + 0.55;
    const reach = 0.5 + 0.55 * ((i * 0.618) % 1);
    const centre = [Math.cos(angle) * reach * 33, Math.sin(angle) * reach * 21, -24 - i * 5.4];
    const size = 11 + ((i * 0.381) % 1) * 7;
    const placed = figure.stars.map(([x, y]) => [(x - 0.5) * size, (0.5 - y) * size * 0.86, (r() - 0.5) * 7]);
    const mark = i / atlas.length;
    placed.forEach((p, j) => {
      dots.local.push(...p);
      dots.centre.push(...centre);
      dots.seed.push(mark, j / placed.length);
    });
    figure.links.forEach(([a, b], j) => {
      lines.local.push(...placed[a], ...placed[b]);
      lines.centre.push(...centre, ...centre);
      lines.seed.push(mark, j / figure.links.length, mark, (j + 1) / figure.links.length);
    });
    places.push({ name: figure.name, centre, size, mark });
  });
  return { dots, lines, places };
};
