import {
  BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, DepthTexture, DoubleSide, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, NoBlending,
  NormalBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, WebGLRenderer
} from "../../vendor/three.deniz.min.js";
import { dolphin, smooth } from "./yunus.js?v=22";
import * as cizim from "./cizim.js?v=22";
import { barrier, city, DOOR, ground, leaf } from "./sehir.js?v=22";

const SIZE = 3.1;
const { NODES, LINKS } = cizim;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (v, a, b) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const HEIGHT = 2.35;
const HALF = 4.1;
const GAP = 14;
const COUNT = 6;
const MORE = (COUNT - 4) * GAP;
const FAR = new Vector3(178 + MORE, 0, -27);
const STREET = -27;
const DEEP = -13;
const GATE = 134 + MORE;
const FIRST = 66;
const VIEW = [10.4, 6.5];
const VIEWS = Array.from({ length: COUNT }, (_, i) => [FIRST + i * GAP, -9.4, STREET - 5, ...VIEW]);
const arc = (from) => Array.from({ length: 17 }, (_, i) => {
  const x = -HALF + (i / 16) * HALF * 2;
  return new Vector3(x, HEIGHT * (1 - (x * x) / (HALF * HALF)), 0).add(from);
});
const leap = arc(new Vector3());
const route = new CatmullRomCurve3([
  new Vector3(-9.5, -7.2, 1.2), new Vector3(-7.4, -4.6, 0.5), new Vector3(-5.6, -1.95, 0.1), ...leap,
  new Vector3(5.6, -1.95, -0.1), new Vector3(7.5, -3.9, -0.4), new Vector3(10.2, -5.5, -1.2), new Vector3(13.8, -6.5, -2.6), new Vector3(18, -7.2, -4.8),
  new Vector3(22.6, -8, -8), new Vector3(27.4, -8.9, -12.2), new Vector3(33, -10.1, -17.2), new Vector3(40, -11.5, -22.2), new Vector3(48, -12.6, -25.7),
  ...[56, 64, ...Array.from({ length: Math.round((GATE - 76) / 12) }, (_, i) => 76 + i * 12), GATE, GATE + 8].map((x) => new Vector3(x, DEEP, STREET)), new Vector3(GATE + 16, -12.2, STREET), new Vector3(GATE + 24, -10.4, STREET), new Vector3(FAR.x - 12.5, -8.6, STREET),
  new Vector3(FAR.x - 7.9, -4.9, STREET), new Vector3(FAR.x - 5.6, -1.95, STREET), ...arc(FAR), new Vector3(FAR.x + 5.6, -1.95, STREET), new Vector3(FAR.x + 9, -5, STREET)
], false, "centripetal");
route.arcLengthDivisions = 5000;
const LONG = route.getLength();
const STAMPS = 2600;
const road = Array.from({ length: STAMPS + 1 }, (_, i) => route.getPointAt(i / STAMPS));
const at = (length, out) => {
  const x = clamp(length / LONG, 0, 0.99999) * STAMPS;
  const i = Math.floor(x);
  return out.lerpVectors(road[i], road[i + 1], x - i);
};
const meet = (x, from = 0) => {
  for (let i = from; i < STAMPS; i++) if (road[i].x <= x && road[i + 1].x > x) return ((i + (x - road[i].x) / (road[i + 1].x - road[i].x)) / STAMPS) * LONG;
  return 0;
};
const OUT = meet(-HALF);
const PEAK = meet(0);
const BACK = meet(HALF);
const [OUT2, PEAK2, BACK2] = [-HALF, 0, HALF].map((x) => meet(FAR.x + x));

export const HOLD = 0.3;
const travel = smooth([[0, OUT - 2.6], [HOLD, PEAK - 0.1], [0.52, BACK + 0.3], [0.66, BACK + 5.4], [0.82, BACK + 13.5], [1, BACK + 24], [1.5, meet(37)], [2.1, meet(51)], [2.6, meet(FIRST)], [3.2, meet(FIRST) + 0.01], [3.75, meet(GATE - 18)], [4.1, meet(GATE - 12)], [4.75, meet(GATE - 8)], [5.05, meet(GATE)], [5.45, meet(GATE + 19)], [5.8, OUT2 + 0.2], [6, PEAK2 - 0.1], [6.2, PEAK2 - 0.05]]);
const murk = smooth([[0, 1], [1, 1], [1.7, 0.56], [2.6, 0.5], [3.3, 0.5], [4, 0.55], [5, 0.6], [5.5, 1], [6, 1]]);
const shots = {
  wide: [
    [0, -2.6, 0.62, 8.8, -1.5, 0.9, 0, 40], [HOLD, -0.5, 0.52, 6.7, -1.25, 1.42, 0, 40], [0.42, 2.9, 0.42, 5.3, 1.7, 1.15, 0, 41], [0.52, 4.5, 0.26, 4.7, 3.95, 0.1, 0, 44],
    [0.6, 5.3, -0.7, 4.7, 5.6, -1.75, 0, 46], [1, 5.8, -2, 4.6, 6.4, -3, 0, 46]
  ],
  tall: [
    [0, -2.6, 0.7, 13, -1.8, 1.4, 0, 46], [HOLD, -0.35, 0.6, 11.2, -0.3, 0.55, 0, 46], [0.42, 2.2, 0.5, 9.8, 2, 0.3, 0, 46], [0.52, 4, 0.28, 8.2, 3.8, -0.35, 0, 48],
    [0.6, 5.2, -0.8, 6.8, 5.6, -2.2, 0, 50], [1, 5.8, -2, 6.6, 6.4, -3, 0, 50]
  ]
};
const chase = {
  wide: [[0.5, -0.8, 1.1, 4.7, 0.2, -0.1, 0, 46], [0.6, -0.5, 0.9, 4.5, 0.35, -0.2, 0, 45], [0.72, 0.9, -0.5, 3.9, 0.35, 0.1, 0, 44], [0.84, 1.7, -0.6, 3.6, -0.45, 0.1, 0, 44], [1, 0.5, 0.95, 4.3, -1.05, -0.35, 0, 46],
    [1.35, -2.6, 1.3, 5.6, 0.7, -0.2, 0, 48], [1.75, -4.4, 1.7, 4.8, 1.6, 0.2, -0.8, 50], [2.1, -3.6, 1.2, 4.8, 1.4, 0.6, -0.6, 50], [2.6, -4.7, 1.7, 11.5, -4.7, 1.7, 0, 46], [3.2, -4.7, 1.7, 11.5, -4.7, 1.7, 0, 46],
    [3.7, -7.5, 1.6, 5, 3, 0.4, -1, 50], [4.1, -7.6, 1.8, 4.6, 6, 0.2, -2.9, 48], [4.75, -7, 1.6, 4, 6, 0.2, -2.9, 48], [5.05, -5.4, 0.9, 1.7, 4, 0, 0, 52], [5.45, -4.5, -1.4, 3.4, 2.5, 1.4, 0, 50], [5.8, -1.5, -0.4, 7.4, 0.4, 0.8, 0, 52], [6.2, -1.5, -0.4, 7.4, 0.4, 0.8, 0, 52]],
  tall: [[0.5, -0.8, 1.1, 8.4, 0, -0.5, 0, 50], [0.6, -0.4, 0.8, 8.4, 0, -0.6, 0, 50], [0.72, 0.9, -0.5, 8, -0.1, -0.5, 0, 50], [0.84, 2.4, -0.7, 7, -0.2, -0.6, 0, 50], [1, -0.9, 1.4, 7.4, -0.15, -1.1, 0, 52],
    [1.35, -3.4, 1.7, 7.4, 0.2, -0.8, 0, 54], [1.75, -5.4, 1.9, 5, 0.8, -0.8, -0.2, 58], [2.1, -4.8, 1.6, 5, 0.8, -0.8, -0.2, 58], [2.6, 0, 0.4, 21, 0, -1.6, 0, 50], [3.2, 0, 0.4, 21, 0, -1.6, 0, 50],
    [3.7, -9, 1.6, 7, 3, -0.8, 0, 54], [4.1, -10.6, 2, 4.6, 6, -1.6, 0.6, 56], [4.75, -9.6, 1.8, 4, 6, -1.6, 0.6, 56], [5.05, -6.6, 0.9, 1.7, 4, -0.4, 0, 56], [5.45, -4.2, -1.4, 7.4, 0.8, 0.8, 0, 52], [5.8, -1.6, -0.6, 10, -0.2, 0.8, 0, 50], [6.2, -1.6, -0.6, 10, -0.2, 0.8, 0, 50]]
};
const cut = (set) => Object.fromEntries(Object.entries(set).map(([name, keys]) => [name, [1, 2, 3, 4, 5, 6, 7].map((f) => smooth(keys.map((k) => [k[0], k[f]])))]));
const reels = cut(shots);
const last = { wide: [FAR.x + 1.9, 0.5, STREET + 8.6, FAR.x + 2.6, 2.05, STREET, 42], tall: [FAR.x - 0.1, 0.6, STREET + 11.6, FAR.x, 0.5, STREET, 48] };
const tails = cut(chase);

const letters = () => {
  const set = "0123456789ABCDEFÇĞİÖŞÜçğıöşü<>{}[]()/\\=+-*#$&%;:|~^?!@xzkwvr01";
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#fff";
  ctx.font = "600 46px Consolas, Menlo, 'DejaVu Sans Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 64; i++) ctx.fillText(set[i % set.length], (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return texture;
};

const cloud = (count, build) => {
  const lists = {};
  for (let i = 0; i < count; i++) Object.entries(build(i)).forEach(([key, value]) => (lists[key] ||= []).push(...value));
  const geometry = new BufferGeometry();
  Object.entries(lists).forEach(([key, list]) => geometry.setAttribute(key, new BufferAttribute(new Float32Array(list), list.length / count)));
  return geometry;
};

export const createSea = (canvas, { onLost, images }) => {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, powerPreference: "high-performance" });
  renderer.autoClear = false;
  const small = Math.min(innerWidth, innerHeight) < 600;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  const camera = new PerspectiveCamera(40, 1, 0.1, 420);
  const lens = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const shared = {
    uTime: { value: 0 }, uHeat: { value: 1 }, uView: { value: new Vector2(1, 1) }, uRange: { value: new Vector2(0.1, 420) }, uDepth: { value: null },
    uSplash: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uThread: { value: Array.from({ length: LINKS + 1 }, () => new Vector3()) }, uSunk: { value: 0 }, uUnproject: { value: new Matrix4() },
    uFall: { value: 0 }, uBase: { value: new Vector3() }, uMurk: { value: 1 }, uLamp: { value: new Vector3() }, uShine: { value: new Vector3() }, uLock: { value: 0 }
  };
  const paint = (vertexShader, fragmentShader, uniforms = {}, extra = {}) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms }, ...extra });
  const free = (object, scene) => {
    object.frustumCulled = false;
    scene.add(object);
    return object;
  };

  const world = new Scene();
  const mirrored = new Scene();
  const glow = new Scene();
  const sheet = new PlaneGeometry(2, 2);
  free(new Mesh(sheet, paint(cizim.skyVertex, cizim.skyFragment, {}, { depthWrite: false })), world).renderOrder = -1;

  const RINGS = small ? 170 : 250;
  const SPOKES = small ? 170 : 256;
  const sea = new BufferGeometry();
  const seaAt = [0, 0, 0];
  const seaIndex = [];
  for (let i = 1; i <= RINGS; i++) {
    const r = 0.03 * i + Math.pow(i / RINGS, 5.2) * 390;
    for (let j = 0; j < SPOKES; j++) seaAt.push(Math.cos((j / SPOKES) * Math.PI * 2) * r, 0, Math.sin((j / SPOKES) * Math.PI * 2) * r);
  }
  for (let j = 0; j < SPOKES; j++) {
    const k = (j + 1) % SPOKES;
    seaIndex.push(0, 1 + k, 1 + j);
    for (let i = 0; i < RINGS - 1; i++) {
      const a = 1 + i * SPOKES;
      const b = a + SPOKES;
      seaIndex.push(a + j, a + k, b + j, a + k, b + k, b + j);
    }
  }
  sea.setAttribute("position", new BufferAttribute(new Float32Array(seaAt), 3));
  sea.setIndex(seaIndex);
  const mirror = { value: null };
  free(new Mesh(sea, paint(cizim.seaVertex, cizim.seaFragment, { uMirror: mirror }, { side: DoubleSide })), world);

  const spine = Array.from({ length: NODES }, () => new Vector3());
  const ups = Array.from({ length: NODES }, () => new Vector3(0, 1, 0));
  const marks = [[0.6, 0.012], [0.44, 0.03], [0.375, 0.046], [0.32, 0.002], [0.385, -0.006]].map(([x, y]) => new Vector2(x, y));
  const flesh = { uSpine: { value: spine }, uUp: { value: ups }, uSize: { value: SIZE }, uGlow: { value: 1 }, uMarks: { value: marks.map((m) => new Vector3(m.x, m.y, 0)) } };
  const body = dolphin();
  free(new Mesh(body, paint(cizim.bodyVertex, cizim.bodyFragment, { ...flesh, uFlip: { value: 1 } }, { side: DoubleSide })), world);
  free(new Mesh(body, paint(cizim.bodyVertex, cizim.bodyFragment, { ...flesh, uFlip: { value: -1 } }, { side: DoubleSide })), mirrored);

  const soft = { transparent: true, depthTest: false, depthWrite: false, blending: NormalBlending, premultipliedAlpha: true };
  const narrow = innerWidth < innerHeight;
  const shift = narrow ? 0 : -15;
  const constellation = [[-11.6, 25.5, -78], [-6.2, 30.6, -78], [-3.6, 33, -78], [-1.7, 29.2, -78], [-4.4, 27.8, -78]].map(([x, y, z]) => new Vector3(x + shift, y, z));
  const [reachX, reachY] = narrow ? [4.5, 21.5] : [7, 21];
  const second = constellation.map((v) => new Vector3(FAR.x + reachX + (v.x - constellation[0].x), reachY + (v.y - constellation[0].y), STREET - 78));
  const trail = [];
  for (let d = 1.4; BACK + d < meet(FAR.x - 11); d += d < 10 ? 2.4 : 4.4) trail.push(at(BACK + d, new Vector3()).add(new Vector3(0, -0.3 - Math.sin(d * 0.35) * 0.25, -0.95)));
  const string = new CatmullRomCurve3([
    constellation[0].clone(), ...(narrow
      ? [[-15.5, 19, -78], [-15, 12, -79], [-9, 6.4, -80], [-3, 2.6, -80], [-1, 0, -74], [-5, 0, -58], [-6.5, 0, -42], [-2, 0, -28]]
      : [[-32.5, 20.5, -79], [-35, 14, -80], [-31, 8.2, -82], [-20, 4.4, -84], [-9, 1.8, -84], [-3, 0, -78], [-6, 0, -60], [-12, 0, -44], [-6, 0, -29]]).map((p) => new Vector3(...p)),
    new Vector3(-0.5, 0, -19), new Vector3(-1.5, 0, -12), new Vector3(-3.4, 0, -7), new Vector3(-2.6, 0, -3.2), new Vector3(0, 0, -1.3), new Vector3(2.4, 0, -0.9), new Vector3(4, -0.2, -0.85),
    ...trail, ...[[-8.4, -5, -1.6], [-6, -1.4, -2], [-4, 0, -2.2], [0, 0, -2.6], [4.5, 0, -4.2], [5, 0, -9], [0, 0, -16], [-3, 0, -26], [4, 0, -42], [narrow ? 6 : 14, 0, -62], [narrow ? 9 : 22, 1.6, -80],
      [narrow ? 11 : 30, 5, -81], [narrow ? 12 : 31, 11, -80], [narrow ? 9 : 21, 17, -79]].map(([x, y, z]) => new Vector3(FAR.x + x, y, STREET + z)),
    second[0].clone()
  ], false, "centripetal");
  string.arcLengthDivisions = 5000;
  const REEL = string.getLength();
  const beads = 3000;
  const line = string.getSpacedPoints(beads);
  const ribbon = (points, start, length) => {
    const p = [];
    const n = [];
    const s = [];
    const index = [];
    points.forEach((v, i) => {
      const w = points[i + 1] || v.clone().multiplyScalar(2).sub(points[i - 1]);
      [-1, 1].forEach((side) => {
        p.push(v.x, v.y, v.z);
        n.push(w.x, w.y, w.z);
        s.push(side, start + (i / (points.length - 1)) * length);
      });
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    geometry.setAttribute("aNext", new BufferAttribute(new Float32Array(n), 3));
    geometry.setAttribute("aSide", new BufferAttribute(new Float32Array(s), 2));
    geometry.setIndex(index);
    return geometry;
  };
  const reach = { value: new Vector2(-10, 0) };
  const cord = ribbon(line, 0, REEL);
  const cordOf = (flip, scene, solid) => free(new Mesh(cord, paint(cizim.threadVertex, cizim.threadFragment, { uFlip: { value: flip }, uThick: { value: 0.085 }, uReach: reach, uSolid: { value: solid } }, { ...soft, side: DoubleSide })), scene);
  cordOf(1, glow, 1);
  cordOf(-1, mirrored, 0);
  [constellation, second].forEach((stars) => [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]].forEach(([a, b]) => {
    const points = Array.from({ length: 12 }, (_, i) => stars[a].clone().lerp(stars[b], i / 11));
    free(new Mesh(ribbon(points, 0, 1), paint(cizim.threadVertex, cizim.threadFragment, { uFlip: { value: 1 }, uThick: { value: 0.03 }, uReach: { value: new Vector2(-10, 99) }, uSolid: { value: 1 }, uHeat: { value: 0.22 } }, { ...soft, side: DoubleSide })), glow);
  }));
  free(new Points(cloud(10, (i) => ({ position: [...constellation, ...second][i].toArray(), aSize: [[54], [46], [58], [44], [42]][i % 5] })), paint(cizim.starVertex, cizim.starFragment, { uSolid: { value: 1 } }, soft)), glow);

  const r = random(9);
  const bell = () => (r() + r() + r() - 1.5) / 1.5;
  const AIR = 1.4;
  const spot = new Vector3();
  const spray = small ? 2600 : 5200;
  const drops = cloud(spray, (i) => {
    const kind = i / spray;
    if (kind < 0.4) {
      const birth = -0.16 + Math.pow(r(), 1.6) * 0.62;
      const a = r() * Math.PI * 2;
      const wide = 0.12 + r() * 0.42;
      const up = 1.2 + Math.pow(r(), 1.7) * 5.4;
      return { position: [-HALF + 0.35 + Math.cos(a) * wide * 1.3, 0, Math.sin(a) * wide], aSpeed: [Math.cos(a) * (0.4 + r() * 1.7) + 1.5 * r(), up, Math.sin(a) * (0.4 + r() * 1.7)], aSeed: [birth, r(), r()] };
    }
    if (kind < 0.72) {
      const birth = r() * 1.05;
      const u = birth / AIR;
      const s = Math.pow(r(), 0.7);
      at(mix(OUT, BACK, u) + (0.4 - s) * SIZE, spot);
      const fat = 0.27 * Math.sin(Math.PI * clamp(s * 0.9 + 0.08));
      const a = r() * Math.PI * 2;
      return { position: [spot.x, spot.y + Math.cos(a) * fat - 0.05, spot.z + Math.sin(a) * fat], aSpeed: [3.4 + bell() * 1.1, 3.1 - birth * 5.2 + bell() * 0.7, bell() * 0.75 + Math.sin(a) * 0.4], aSeed: [birth, r(), r() * 0.86] };
    }
    const birth = AIR - 0.2 + Math.pow(r(), 1.5) * 0.7;
    const a = r() * Math.PI * 2;
    const wide = 0.15 + r() * 0.4;
    return { position: [HALF - 0.1 + Math.cos(a) * wide, 0, Math.sin(a) * wide], aSpeed: [Math.cos(a) * (0.5 + r() * 2) + 0.7, 1.4 + Math.pow(r(), 1.8) * 5, Math.sin(a) * (0.5 + r() * 2)], aSeed: [birth, r(), r()] };
  });
  const wetOf = (flip, scene, solid) => free(new Points(drops, paint(cizim.dropVertex, cizim.dropFragment, { uFlip: { value: flip }, uSolid: { value: solid } }, soft)), scene);
  wetOf(-1, mirrored, 0);
  wetOf(1, glow, 1);

  const burst = { value: 0 };
  const crowd = small ? 900 : 2000;
  free(new Points(cloud(crowd * 1.7, (i) => {
    const far = i < crowd ? Math.pow(r(), 1.7) * 26 : 26 + r() * (OUT2 - BACK - 28);
    at(BACK + 0.2 + far, spot);
    const wide = 0.12 + 0.42 / (1 + far * 0.5);
    return { position: [spot.x + bell() * wide * 1.5, spot.y + bell() * wide, spot.z + bell() * wide * 1.5], aSeed: [far * 0.17 + r() * 0.25, r(), r(), r()] };
  }), paint(cizim.bubbleVertex, cizim.bubbleFragment, { uBurst: burst, uSolid: { value: 1 } }, soft)), glow);
  free(new Points(cloud(small ? 700 : 1500, () => ({ position: [r() * 14, r() * 10, r() * 14], aSeed: [r(), r(), r()] })), paint(cizim.siltVertex, cizim.siltFragment, { uSolid: { value: 1 } }, soft)), glow);

  const code = { value: 0 };
  const glyphs = { value: letters() };
  const rows = [];
  const falls = small ? 110 : 230;
  for (let i = 0; i < falls; i++) {
    const seed = r();
    const gilt = r() < 0.24 ? 1 : 0;
    const z = -5 - r() * 36;
    const x = 20 + (r() - 0.5) * 62 - z * 0.25;
    if (z > -0.72 * (x - 14) - 4.5 && x > 12) continue;
    const start = Math.floor(r() * 10);
    for (let j = 0; j < 58; j++) rows.push([x, -1.2 - (start + j) * 0.42, z, seed, r(), gilt]);
  }
  for (let i = 0; i < (small ? 60 : 120); i++) {
    const seed = r();
    const gilt = r() < 0.4 ? 1 : 0;
    const a = r() * Math.PI * 2;
    const wide = 3.4 + r() * 11;
    const x = GATE + 5 + r() * 34;
    const start = Math.floor(r() * 8);
    for (let j = 0; j < 40; j++) rows.push([x, -1 - (start + j) * 0.42, STREET + Math.sin(a) * wide, seed, r(), gilt]);
  }
  free(new Points(cloud(rows.length, (i) => ({ position: rows[i].slice(0, 3), aSeed: rows[i].slice(3) })), paint(cizim.codeVertex, cizim.codeFragment, { uCode: code, uLetters: glyphs, uSolid: { value: 1 } }, soft)), glow);

  const nowhere = { value: new Vector3() };
  const stone = (geometry, shift = nowhere, extra = {}) => free(new Mesh(geometry, paint(cizim.stoneVertex, cizim.stoneFragment, { uShift: shift }, { side: DoubleSide, ...extra })), world);
  const town = [
    stone(city(random(23), { arches: [[41, -22.8, 6.4, 0.45], [48.5, -25.8, 6.6, 0.25]], screens: VIEWS, wall: GATE })),
    stone(ground(14, GATE + 48)), stone(barrier(GATE, DEEP, STREET))
  ];
  const leaves = [1, -1].map((s) => {
    const shift = { value: new Vector3(GATE + 0.5, DEEP, STREET) };
    town.push(stone(leaf(s), shift));
    return { shift, s };
  });
  const blank = document.createElement("canvas");
  blank.width = blank.height = 2;
  const nothing = new CanvasTexture(blank);
  const panels = VIEWS.map(([x, y, z, w, h], i) => {
    const uniforms = { uImage: { value: nothing }, uLetters: glyphs, uOn: { value: 0 }, uReady: { value: 0 } };
    const mesh = free(new Mesh(new PlaneGeometry(w, h), paint(cizim.screenVertex, cizim.screenFragment, uniforms)), world);
    mesh.position.set(x, y, z + 0.06);
    town.push(mesh);
    const image = new Image();
    image.onload = () => {
      const texture = new CanvasTexture(image);
      texture.anisotropy = 8;
      uniforms.uImage.value = texture;
      uniforms.uReady.value = 1;
    };
    image.src = images[i];
    return uniforms;
  });
  const dawn = { uAmount: { value: 0 }, uTint: { value: new Vector3(1, 0.72, 0.36) }, uSolid: { value: 1 } };
  const halo = free(new Mesh(new PlaneGeometry(26, 26), paint(cizim.haloVertex, cizim.haloFragment, dawn, { ...soft, side: DoubleSide })), glow);
  halo.position.set(GATE + 7, DEEP, STREET);
  halo.rotation.y = -Math.PI / 2;

  const targets = [];
  const target = (options = {}) => {
    const t = new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false, ...options });
    targets.push(t);
    return t;
  };
  const raw = target({ depthBuffer: true, samples: 4 });
  const twin = target({ depthBuffer: true });
  const wet = target();
  const hazy = target();
  const LEVELS = 6;
  const downs = Array.from({ length: LEVELS }, () => target());
  const climbs = Array.from({ length: LEVELS - 1 }, () => target());
  mirror.value = twin.texture;

  const stage = new Scene();
  const slate = new Mesh(sheet);
  slate.frustumCulled = false;
  stage.add(slate);
  const pass = (fragmentShader, uniforms, defines = {}) => new ShaderMaterial({ vertexShader: cizim.flatVertex, fragmentShader, uniforms: { ...shared, ...uniforms }, defines, depthTest: false, depthWrite: false, blending: NoBlending });
  const run = (material, to) => {
    slate.material = material;
    renderer.setRenderTarget(to);
    renderer.render(stage, lens);
  };
  const front = new Vector3();
  const water = pass(cizim.waterFragment, { uColor: { value: raw.texture }, uEye: { value: camera.position }, uFront: { value: front } }, { STEPS: small ? 12 : 24 });
  const texel = () => ({ value: new Vector2() });
  const shrink = downs.map((_, i) => pass(cizim.shrinkFragment, { uColor: { value: i ? downs[i - 1].texture : wet.texture }, uTexel: texel(), uFirst: { value: i ? 0 : 1 } }));
  const grow = climbs.map((_, i) => pass(cizim.growFragment, { uColor: { value: i === LEVELS - 2 ? downs[LEVELS - 1].texture : climbs[i + 1].texture }, uBase: { value: downs[i].texture }, uTexel: texel(), uBlend: { value: 0.62 } }));
  const focus = pass(cizim.focusFragment, { uColor: { value: wet.texture }, uTexel: texel(), uFocus: { value: 6 }, uBlur: { value: 10 } }, { TAPS: small ? 20 : 36 });
  const final = pass(cizim.finalFragment, { uColor: { value: wet.texture }, uSoft: { value: hazy.texture }, uBloom: { value: climbs[0].texture }, uOpen: { value: 0 }, uRush: { value: 0 }, uShade: { value: 0 } });

  let width = 0;
  let height = 0;
  let tall = false;
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    const w = Math.round(width * ratio);
    const h = Math.round(height * ratio);
    tall = w < h;
    shared.uView.value.set(w, h);
    raw.dispose();
    raw.depthTexture?.dispose();
    raw.depthTexture = new DepthTexture(w, h, UnsignedIntType);
    raw.depthTexture.minFilter = raw.depthTexture.magFilter = NearestFilter;
    raw.setSize(w, h);
    shared.uDepth.value = raw.depthTexture;
    wet.setSize(w, h);
    hazy.setSize(w >> 1, h >> 1);
    twin.setSize(w >> 1, h >> 1);
    downs.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    climbs.forEach((t, i) => t.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
    shrink.forEach((m, i) => m.uniforms.uTexel.value.set(1 / Math.max(2, w >> i), 1 / Math.max(2, h >> i)));
    grow.forEach((m, i) => m.uniforms.uTexel.value.set(1 / Math.max(2, w >> (i + 2)), 1 / Math.max(2, h >> (i + 2))));
    focus.uniforms.uTexel.value.set(1 / w, 1 / h);
    focus.uniforms.uBlur.value = h * 0.016;
    camera.aspect = w / h;
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    pointer.tx = e.clientX / innerWidth - 0.5;
    pointer.ty = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  const a = new Vector3();
  const b = new Vector3();
  const way = new Vector3();
  const side = new Vector3();
  const look = new Vector3();
  const middle = new Vector3();
  let stroke = 0;
  let pushed = 0;
  let slow = 0;
  let frames = 0;
  const spot2 = new Vector3();
  const whirl = (v, c, s) => v.set(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
  const pose = (length, dt, rush, turn) => {
    stroke += dt * (1.5 + Math.min(6, rush * 26));
    for (let i = 0; i < NODES; i++) {
      const s = i / (NODES - 1);
      const d = length + (0.4 - s) * SIZE;
      at(d, spine[i]);
      at(d + 0.12, a);
      at(d - 0.12, b);
      way.subVectors(a, b).normalize();
      side.crossVectors(way, ups[i].set(0, 1, 0)).normalize();
      ups[i].crossVectors(side, way).normalize();
      const under = ease(spine[i].y, 0.4, -0.8);
      const beat = Math.sin(stroke * 1.35 - s * 3.6) * (0.02 + under * 0.05) * SIZE * Math.pow(s, 1.8);
      spine[i].addScaledVector(ups[i], beat);
      const roll = mix(0.16, 0.34, under) + Math.sin(stroke * 0.31) * 0.07;
      ups[i].addScaledVector(side, Math.sin(roll)).normalize();
    }
    middle.copy(spine[6]);
    if (turn > 0.0005) {
      for (let i = 0; i < NODES; i++) {
        const angle = Math.PI * ease(turn * 1.4 - (i / (NODES - 1)) * 0.4, 0, 1);
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        spine[i].copy(whirl(spot2.subVectors(spine[i], middle), c, s)).add(middle);
        whirl(ups[i], c, s);
      }
    }
  };

  const lamp = () => {
    let best = 0;
    let far = 1e9;
    for (let i = 0; i <= beads; i += 5) {
      const d = line[i].distanceToSquared(middle);
      if (d < far) { far = d; best = i; }
    }
    const gap = 11;
    const first = clamp(best - (LINKS / 2) * gap, 0, beads - LINKS * gap);
    shared.uThread.value.forEach((v, i) => {
      v.copy(line[first + i * gap]);
      if (Math.abs(v.y) < 0.2) v.y += 0.04;
    });
  };

  const draw = (p, raw_, extra) => {
    const dt = Math.min(raw_, 0.05);
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
    if (!width) return;
    if (raw_ < 0.2 && raw_ > 0) {
      slow += raw_;
      frames += 1;
      if (frames === 80) {
        if (slow / frames > 0.024 && ratio > 1) {
          ratio = Math.max(1, ratio * 0.8);
          resize();
        }
        slow = frames = 0;
      }
    }
    shared.uTime.value += dt;
    const t = shared.uTime.value;
    const hover = extra.idle * 0.16 * (1 - Math.exp(-extra.held * 0.12));
    const slide = extra.slide * GAP * ease(p, 2.15, 2.6) * (1 - ease(p, 3.2, 3.7));
    const length = travel(p) + hover + slide;
    const rush = Math.abs(extra.speed) * (p > 1 ? 0.45 : 1) + Math.abs(extra.drift);
    pushed += (Math.min(1, rush * 1.5) - pushed) * (1 - Math.exp(-dt * 5));
    pose(length, dt, rush, extra.turn);
    lamp();

    const again = p > 4.5;
    shared.uBase.value.copy(again ? FAR : nowhere.value);
    const flight = again ? ((length - OUT2) / (BACK2 - OUT2)) * AIR : ((length - OUT) / (BACK - OUT)) * AIR;
    shared.uFall.value = flight + (again ? 0 : ease(p, 0.52, 0.7) * 1.2);
    const splash = shared.uSplash.value;
    splash[0] = -HALF + 0.35 + shared.uBase.value.x;
    splash[1] = shared.uBase.value.z;
    splash[2] = Math.max(0, flight + 0.18) * 1.15;
    splash[3] = ease(flight, -0.2, 0.05);
    splash[4] = HALF - 0.1 + shared.uBase.value.x;
    splash[5] = shared.uBase.value.z;
    splash[6] = Math.max(0, flight - AIR + 0.22) * 1.1;
    splash[7] = ease(flight, AIR - 0.22, AIR + 0.02);
    burst.value = Math.max(0, length - BACK) * 0.17 + ease(p, 0.5, 0.7) * 0.2;
    code.value = ease(p, 0.66, 0.92) * mix(1, 0.3, ease(p, 1.3, 2.4)) + ease(p, 4.5, 5) * 0.9;
    reach.value.set(-10, mix(52, 320, ease(extra.wake, 0, 1)) + ease(p, 0.5, 1) * (REEL - 310));
    shared.uMurk.value = mix(1, murk(p), tall ? 1.25 : 1);
    const hall = p > 0.6 && p < 5.75;
    town.forEach((mesh) => { mesh.visible = hall; });
    const lock = ease(p, 3.85, 4.4);
    const part = ease(p, 4.42, 4.85);
    shared.uLock.value = lock;
    leaves.forEach(({ shift, s }) => { shift.value.z = STREET + s * part * (DOOR + 0.3); });
    dawn.uAmount.value = part * mix(1.1, 0.7, ease(p, 4.9, 5.15)) * (1 - ease(p, 5.1, 5.4));
    const near = ease(p, 2, 2.6) * (1 - ease(p, 3.4, 3.9));
    panels.forEach((u, i) => { u.uOn.value = Math.max(clamp(1 - Math.abs(extra.slide - i) * 1.1) * near, ease(p, 1.7 + i * 0.12, 2.3 + i * 0.12) * 0.2); });
    if (p < 3.7) {
      shared.uLamp.value.set(FIRST + extra.slide * GAP, -9.4, STREET - 3.6);
      shared.uShine.value.set(0.5, 0.75, 1).multiplyScalar(near * 0.9);
    } else {
      shared.uLamp.value.set(GATE + mix(-2.5, 2.4, part), DEEP + 0.4, STREET);
      shared.uShine.value.set(1, 0.62, 0.27).multiplyScalar((ease(p, 3.75, 4) * (0.35 + lock * 0.4) + part * 4) * (1 - ease(p, 5.2, 5.5)));
    }

    pointer.x += (pointer.tx - pointer.x) * (1 - Math.exp(-dt * 3));
    pointer.y += (pointer.ty - pointer.y) * (1 - Math.exp(-dt * 3));
    const still = (tall ? reels.tall : reels.wide).map((f) => f(p));
    const after = (tall ? tails.tall : tails.wide).map((f) => f(Math.max(0.5, p)));
    at(length, a);
    const [x, y, z, lx, ly, lz, fov] = still.map((v, i) => mix(mix(v, after[i] + [a.x, a.y, a.z, a.x, a.y, a.z, 0][i], ease(p, 0.5, 0.64)), (tall ? last.tall : last.wide)[i], ease(p, 5.62, 5.97)));
    camera.position.set(x + pointer.x * 0.55 + Math.sin(t * 0.21) * 0.07, y - pointer.y * 0.16 + Math.sin(t * 0.33) * 0.025, z);
    look.set(lx + pointer.x * 0.16, ly, lz);
    camera.up.set(Math.sin(Math.sin(Math.min(p, 1.2) * 5.2) * 0.045 * (1 - ease(p, 1, 1.4)) + Math.sin(t * 0.17) * 0.006), 1, 0);
    camera.lookAt(look);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    camera.getWorldDirection(front);
    shared.uUnproject.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
    shared.uSunk.value = ease(camera.position.y, 0.05, -0.15);
    focus.uniforms.uFocus.value = a.subVectors(middle, camera.position).dot(front);
    final.uniforms.uOpen.value = extra.open;
    final.uniforms.uRush.value = pushed * ease(p, HOLD, 0.45) * 0.7;
    final.uniforms.uShade.value = extra.shade;

    if (camera.position.y > -0.2) {
      renderer.setRenderTarget(twin);
      renderer.setClearColor(0, 0);
      renderer.clear(true, true, false);
      renderer.render(mirrored, camera);
    }
    renderer.setRenderTarget(raw);
    renderer.clear(true, true, false);
    renderer.render(world, camera);
    run(water, wet);
    renderer.render(glow, camera);
    run(focus, hazy);
    shrink.forEach((m, i) => run(m, downs[i]));
    for (let i = LEVELS - 2; i >= 0; i--) run(grow[i], climbs[i]);
    run(final, null);
  };

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    onLost();
  });
  resize();
  const where = (out) => {
    a.copy(middle).project(camera);
    out.x = (a.x * 0.5 + 0.5) * width;
    out.y = (0.5 - a.y * 0.5) * height;
    out.size = (SIZE * 0.5 * camera.projectionMatrix.elements[5] * height * 0.5) / Math.max(0.5, b.subVectors(middle, camera.position).dot(front));
    return out;
  };
  const ready = () => {
    renderer.setRenderTarget(raw);
    const jobs = [world, glow].map((scene) => renderer.compileAsync(scene, camera));
    renderer.setRenderTarget(twin);
    jobs.push(renderer.compileAsync(mirrored, camera));
    renderer.setRenderTarget(null);
    return Promise.all(jobs);
  };
  return { draw, where, ready };
};
