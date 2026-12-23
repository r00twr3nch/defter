import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Mesh, PerspectiveCamera, PlaneGeometry,
  Points, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer
} from "../vendor/three.min.js";
import { randomFrom, stars } from "./shapes.js?v=18";

const TAU = Math.PI * 2;
const RADIUS = 5;
const COURSE = 1.5;
const COURSES = 32;
const DEPTH = COURSE * COURSES;
const FLOOR = -4.5;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

const noise = `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float grain(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
`;

const stoneVertex = `
  attribute vec3 aFace;
  attribute vec4 aStone;
  uniform float uFall;
  uniform float uLoop;
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vSeed;
  void main() {
    vec3 p = position;
    if (uLoop > 0.0) p.z += mod(aStone.y + uFall, uLoop) - uLoop + 3.0 - aStone.y;
    vAt = p;
    vNormal = normal;
    vFace = aFace;
    vSeed = aStone.x;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const stoneFragment = `
  uniform vec3 uLight;
  uniform float uGlow;
  uniform float uReach;
  uniform float uHeat;
  uniform vec3 uMoon;
  uniform float uFog;
  varying vec3 vAt;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vSeed;
  ${noise}
  void main() {
    vec2 q = vFace.xy * vec2(vFace.z, 1.0);
    float rough = grain(q * 5.0 + vSeed * 90.0) * 0.55 + grain(q * 17.0 + vSeed * 40.0) * 0.45;
    float pores = smoothstep(0.72, 0.92, grain(q * 46.0 + vSeed * 210.0));
    vec2 rim = min(vFace.xy, 1.0 - vFace.xy) * vec2(vFace.z, 1.0);
    float edge = min(rim.x, rim.y) + (rough - 0.5) * 0.09;
    float worn = smoothstep(0.0, 0.11, edge);
    vec3 n = normalize(vNormal + (rough - 0.5) * 0.7);
    vec3 to = uLight - vAt;
    float far = dot(to, to);
    float lit = max(0.0, dot(n, normalize(to))) * 0.85 + 0.15;
    float warm = uGlow * lit / (1.0 + far * uReach);
    vec3 basalt = mix(vec3(0.2, 0.225, 0.28), vec3(0.4, 0.41, 0.45), vSeed) * (0.55 + rough * 0.7) * (1.0 - pores * 0.4);
    vec3 color = basalt * (vec3(1.0, 0.6, 0.32) * warm * uHeat + vec3(0.42, 0.55, 0.85) * (0.1 + 0.3 * max(0.0, dot(n, uMoon))));
    color *= mix(0.16, 1.0, worn);
    float haze = exp(-pow(length(vAt - cameraPosition) * uFog, 1.6));
    gl_FragColor = vec4(mix(vec3(0.024, 0.017, 0.016), color, haze), 1.0);
  }
`;

const emberVertex = `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uPixel;
  uniform float uFall;
  uniform float uWell;
  varying float vHeat;
  void main() {
    vec3 p = position;
    if (uWell > 0.5) {
      p.z = mod(p.z + uFall * 1.25 + uTime * (0.5 + aSeed.x), 40.0) - 38.0;
      p.xy += vec2(sin(uTime * 0.5 + aSeed.y * 40.0), cos(uTime * 0.4 + aSeed.z * 40.0)) * 0.5;
    } else {
      p.y = mod(p.y + uTime * (0.25 + aSeed.x * 0.5), 10.0) - 4.6;
      p.x += sin(uTime * (0.4 + aSeed.y) + aSeed.z * 40.0) * 0.6;
    }
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((0.035 + aSeed.w * 0.05) * uPixel / max(0.4, -view.z), 1.5, 22.0);
    vHeat = (0.45 + 0.55 * sin(uTime * (2.0 + aSeed.y * 5.0) + aSeed.z * 60.0)) * smoothstep(-36.0, -14.0, view.z) * smoothstep(-0.6, -2.5, view.z);
  }
`;

const emberFragment = `
  varying float vHeat;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(mix(vec3(0.95, 0.3, 0.08), vec3(1.0, 0.8, 0.45), a * a) * a * a * vHeat, 1.0);
  }
`;

const flameVertex = `
  uniform vec3 uAt;
  uniform vec2 uSize;
  varying vec2 vUv;
  void main() {
    vUv = uv * 2.0 - 1.0;
    vec4 view = viewMatrix * vec4(uAt, 1.0);
    view.xy += position.xy * uSize;
    gl_Position = projectionMatrix * view;
  }
`;

const flameFragment = `
  uniform float uTime;
  uniform float uGlow;
  uniform float uLean;
  uniform float uCandle;
  varying vec2 vUv;
  ${noise}
  void main() {
    vec2 p = vUv;
    float halo = exp(-dot(p, p) * 5.5) * 0.34;
    vec3 color = vec3(1.0, 0.46, 0.14) * halo;
    float h = clamp((p.y + 0.16) / 0.52, 0.0, 1.0);
    float sway = (grain(vec2(uTime * 1.7, p.y * 2.0 - uTime * 2.4)) - 0.5) * 0.13 * h + uLean * h * h * 0.24;
    float wide = 0.085 * sqrt(h) * (1.0 - h) * 2.9;
    float body = smoothstep(wide, wide * 0.25, abs(p.x + sway)) * step(0.001, h) * step(h, 0.999);
    vec3 fire = mix(vec3(1.0, 0.9, 0.66), vec3(1.0, 0.45, 0.1), smoothstep(0.25, 1.0, h));
    fire = mix(vec3(0.3, 0.42, 0.9), fire, smoothstep(0.0, 0.2, h));
    color += fire * body * uCandle;
    color += vec3(1.0, 0.7, 0.4) * exp(-dot(p, p) * 900.0) * (1.0 - uCandle) * 1.3;
    gl_FragColor = vec4(color * uGlow * smoothstep(1.0, 0.7, length(p)), 1.0);
  }
`;

const mothVertex = `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uPixel;
  uniform vec3 uAt;
  uniform vec2 uCall;
  varying float vFlap;
  varying float vTurn;
  varying float vNear;
  void main() {
    float t = uTime * (0.8 + aSeed.x * 0.9) + aSeed.y * 40.0;
    float r = 0.55 + aSeed.z * 1.5 + sin(t * 1.7) * 0.35;
    vec3 p = uAt + vec3(cos(t) * r, 0.35 + sin(t * 1.3 + aSeed.w * 9.0) * 0.75 + aSeed.z * 0.6, sin(t) * r * 0.8);
    p.xy += uCall * (0.35 + aSeed.w * 0.5);
    p.xy += vec2(sin(uTime * 9.0 + aSeed.y * 50.0), cos(uTime * 7.0 + aSeed.x * 50.0)) * 0.05;
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((0.2 + aSeed.w * 0.12) * uPixel / -view.z, 6.0, 60.0);
    vFlap = abs(sin(uTime * (15.0 + aSeed.x * 9.0) + aSeed.y * 30.0));
    vTurn = t + 1.57;
    vNear = 1.0 / (0.7 + r * r * 0.5);
  }
`;

const mothFragment = `
  varying float vFlap;
  varying float vTurn;
  varying float vNear;
  void main() {
    vec2 p = (gl_PointCoord - 0.5) * 2.0;
    float c = cos(sin(vTurn) * 0.7);
    float s = sin(sin(vTurn) * 0.7);
    p = mat2(c, -s, s, c) * p;
    float open = 0.25 + vFlap * 0.75;
    vec2 w = vec2(abs(p.x) / open, p.y);
    float upper = smoothstep(1.0, 0.75, length((w - vec2(0.42, -0.18)) / vec2(0.46, 0.4)));
    float lower = smoothstep(1.0, 0.7, length((w - vec2(0.3, 0.3)) / vec2(0.3, 0.34)));
    float body = smoothstep(1.0, 0.6, length(p / vec2(0.07, 0.42)));
    float a = max(max(upper, lower * 0.8), body);
    if (a < 0.02) discard;
    gl_FragColor = vec4(mix(vec3(0.93, 0.68, 0.38), vec3(0.4, 0.25, 0.14), body) * vNear, a * 0.92);
  }
`;

const skyVertex = `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uPixel;
  varying float vHeat;
  void main() {
    vec4 view = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = clamp((0.14 + aSeed.x * aSeed.x * 0.34) * uPixel / -view.z, 1.5, 12.0);
    vHeat = 0.45 + 0.4 * sin(uTime * (0.6 + aSeed.y * 1.6) + aSeed.z * 50.0);
  }
`;

const skyFragment = `
  varying float vHeat;
  void main() {
    float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    gl_FragColor = vec4(vec3(0.78, 0.84, 1.0) * a * a * vHeat, 1.0);
  }
`;

const waterVertex = `
  varying vec2 vAt;
  void main() {
    vAt = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const waterFragment = `
  uniform float uTime;
  uniform float uNear;
  uniform float uGlow;
  uniform vec2 uTouch;
  uniform vec3 uDrop;
  uniform vec2 uStars[5];
  uniform vec4 uLinks[5];
  varying vec2 vAt;
  ${noise}
  float thread(vec2 p, vec2 a, vec2 b) {
    vec2 q = p - a;
    vec2 d = b - a;
    return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0));
  }
  void main() {
    float r = length(vAt);
    vec2 away = vAt - uTouch;
    float ring = length(away);
    float slow = sin(ring * 5.0 - uTime * 2.2) * exp(-ring * 0.7) * 0.07;
    vec2 off = vAt - uDrop.xy;
    float wave = length(off);
    float splash = sin((wave - uDrop.z * 3.2) * 7.0) * exp(-pow(wave - uDrop.z * 3.2, 2.0) * 1.6) * exp(-uDrop.z * 0.9) * 0.4;
    vec2 p = vAt + normalize(away + 0.0001) * slow + normalize(off + 0.0001) * splash;
    p += (vec2(grain(p * 1.6 + uTime * 0.25), grain(p * 1.6 - uTime * 0.2 + 9.0)) - 0.5) * 0.09;
    float mouth = smoothstep(3.7, 3.3, length(p));
    vec3 color = vec3(0.012, 0.018, 0.04) + vec3(0.03, 0.06, 0.15) * mouth;
    vec2 cell = floor(p * 5.0);
    vec2 seat = fract(p * 5.0) - 0.5 - (vec2(hash(cell), hash(cell + 7.0)) - 0.5) * 0.7;
    color += vec3(0.7, 0.8, 1.0) * step(0.62, hash(cell + 3.0)) * exp(-dot(seat, seat) * 160.0) * mouth * 0.7;
    for (int i = 0; i < 5; i++) {
      vec2 d = p - uStars[i];
      float g = dot(d, d);
      color += vec3(1.0, 0.82, 0.5) * (exp(-g * 260.0) * 1.3 + exp(-g * 22.0) * 0.3);
      color += vec3(1.0, 0.74, 0.4) * smoothstep(0.022, 0.004, thread(p, uLinks[i].xy, uLinks[i].zw)) * 0.5;
    }
    color += vec3(1.0, 0.5, 0.2) * exp(-ring * 1.5) * 0.16 * uGlow;
    color += vec3(0.4, 0.5, 0.75) * abs(splash) * 0.8;
    color *= smoothstep(5.2, 4.4, r);
    gl_FragColor = vec4(mix(vec3(0.024, 0.017, 0.016), color, uNear), 1.0);
  }
`;

const mason = () => {
  const at = [];
  const normal = [];
  const face = [];
  const stone = [];
  const sides = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  const lay = (map, seed, row = 0) => {
    const c = Array.from({ length: 8 }, (_, i) => map(i & 1, (i >> 1) & 1, (i >> 2) & 1));
    const heart = [0, 1, 2].map((k) => c.reduce((sum, p) => sum + p[k], 0) / 8);
    sides.forEach((side) => {
      const [a, b, d, e] = side.map((i) => c[i]);
      const u = b.map((v, k) => v - a[k]);
      const v = e.map((w, k) => w - a[k]);
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const size = Math.hypot(...n) || 1;
      const out = n.reduce((sum, w, k) => sum + w * ((a[k] + d[k]) / 2 - heart[k]), 0) < 0 ? -1 : 1;
      n = n.map((w) => (w / size) * out);
      const ratio = Math.hypot(...u) / Math.max(0.01, Math.hypot(...v));
      [[a, 0, 0], [b, 1, 0], [d, 1, 1], [a, 0, 0], [d, 1, 1], [e, 0, 1]].forEach(([p, s, t]) => {
        at.push(...p);
        normal.push(...n);
        face.push(s, t, ratio);
        stone.push(seed, row, 0, 0);
      });
    });
  };
  const box = (x, y, z, w, h, d, seed, tilt = 0) => lay((i, j, k) => {
    const px = (i - 0.5) * w;
    const py = (j - 0.5) * h;
    return [x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt), z + (k - 0.5) * d];
  }, seed);
  const build = () => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    g.setAttribute("aFace", new BufferAttribute(new Float32Array(face), 3));
    g.setAttribute("aStone", new BufferAttribute(new Float32Array(stone), 4));
    return g;
  };
  return { lay, box, build };
};

const well = () => {
  const r = randomFrom(33);
  const { lay, build } = mason();
  const around = 15;
  for (let row = 0; row < COURSES; row++) {
    const z = row * COURSE;
    for (let i = 0; i < around; i++) {
      const seed = r();
      const push = r() < 0.12 ? -0.5 - r() * 0.3 : (r() - 0.4) * 0.35;
      if (r() < 0.05) continue;
      const a0 = ((i + (row % 2) * 0.5) / around) * TAU + 0.012;
      const a1 = a0 + TAU / around - 0.024 - r() * 0.02;
      lay((u, v, w) => {
        const a = mix(a0, a1, u);
        const d = v ? RADIUS + 1.3 : RADIUS + push;
        return [Math.cos(a) * d, Math.sin(a) * d, z + 0.04 + w * (COURSE - 0.08)];
      }, seed, z + COURSE / 2);
    }
  }
  return build();
};

const ruins = (w) => {
  const r = randomFrom(58);
  const { lay, box, build } = mason();
  const t = clamp(w * 0.3, 0.55, 1.05);
  const c = w * 0.5;
  const reach = w + c;
  const spring = 4.05 - w * Math.SQRT2;
  const top = Math.acos(c / reach);
  for (let k = 0; k < 6; k++) {
    const z = -k * 5;
    const deep = 1.1;
    [-1, 1].forEach((side) => {
      const rows = Math.max(1, Math.round((spring - FLOOR) / 0.72));
      const high = (spring - FLOOR) / rows;
      for (let i = 0; i < rows; i++) {
        const j = (r() - 0.5) * 0.09;
        box(side * (w + t / 2 + j), FLOOR + (i + 0.5) * high, z, t - 0.04, high - 0.04, deep + r() * 0.12, r(), (r() - 0.5) * 0.015);
      }
      const n = Math.max(5, Math.round((reach * top) / 0.62));
      for (let i = 0; i < n; i++) {
        const seed = r();
        const chance = r();
        const share = i / n;
        const broken = k === 0 ? side > 0 && share > 0.6 : k === 2 ? side < 0 && share > 0.45 : k > 2 && chance < share * 0.4;
        if (broken) continue;
        const a0 = share * top + 0.006;
        const a1 = ((i + 1) / n) * top - 0.006;
        const rise = (r() - 0.5) * 0.1;
        lay((u, v, d) => {
          const a = mix(a0, a1, u);
          const q = reach + rise + v * t;
          return [side * (Math.cos(a) * q - c), spring + Math.sin(a) * q, z + (d - 0.5) * deep];
        }, seed);
      }
      const wide = 1.35;
      for (let row = 0; row < 13; row++) {
        const y = FLOOR + (row + 0.5) * 0.72;
        for (let i = 0; i < 9; i++) {
          const x = w + t + (i + 0.5 - (row % 2) * 0.5) * wide;
          const seed = r();
          const crest = 3.7 - (x - w) * (side > 0 ? 0.75 : 0.42) + (r() - 0.5) * 1.5 - k * 0.25;
          if (y > crest) continue;
          if (y > spring && Math.hypot(x - wide * 0.5 + c, y - spring) < reach + t * 0.5) continue;
          if (x > 13) continue;
          box(side * x, y, z - 0.18 + (r() - 0.5) * 0.12, wide - 0.05, 0.67, 0.75, seed);
        }
      }
    });
  }
  for (let x = -9; x <= 9; x++) {
    for (let z = 3; z > -30; z -= 1.5) {
      const shift = (Math.round(z / 1.5) & 1) * 0.6;
      box(x * 1.3 + shift, FLOOR - 0.2 + (r() - 0.5) * 0.07, z, 1.24, 0.36, 1.44, r(), (r() - 0.5) * 0.02);
    }
  }
  const scatter = [[0.62, 0.8, 0.66], [0.84, 0.35, 0.5], [0.72, 1.5, 0.42], [-0.86, 0.7, 0.36]];
  scatter.forEach(([x, z, s]) => box(x * w, FLOOR + s * 0.38, z, s * 1.25, s * 0.8, s, r(), (r() - 0.5) * 0.9));
  return build();
};

export const createHarabat = ({ canvas, place, progress }) => {
  const kuyu = place === "kuyu";
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x060404, 1);
  const scene = new Scene();
  const camera = new PerspectiveCamera(kuyu ? 62 : 50, 1, 0.1, 160);
  const time = { value: 0 };
  const pixel = { value: 1 };
  const fall = { value: 0 };
  const glow = { value: 1 };
  const light = { value: new Vector3(0, 0, -4) };
  const r = randomFrom(12);
  const seeds = (n) => new BufferAttribute(Float32Array.from({ length: n * 4 }, r), 4);
  const add = (object, order = 0) => {
    object.frustumCulled = false;
    object.renderOrder = order;
    scene.add(object);
    return object;
  };
  const shiny = (vertexShader, fragmentShader, uniforms, extra) => new ShaderMaterial({
    vertexShader, fragmentShader, uniforms: { uTime: time, uPixel: pixel, uGlow: glow, ...uniforms },
    transparent: true, depthWrite: false, blending: AdditiveBlending, ...extra
  });

  const stones = add(new Mesh(new BufferGeometry(), new ShaderMaterial({
    vertexShader: stoneVertex, fragmentShader: stoneFragment, side: 2,
    uniforms: {
      uFall: fall, uLoop: { value: kuyu ? DEPTH : 0 }, uLight: light, uGlow: glow,
      uHeat: { value: kuyu ? 2.1 : 8 }, uReach: { value: kuyu ? 0.055 : 0.07 }, uFog: { value: kuyu ? 0.05 : 0.036 },
      uMoon: { value: kuyu ? new Vector3(0.2, 0.3, 0.93) : new Vector3(-0.45, 0.8, 0.4) }
    }
  })));
  if (kuyu) stones.geometry = well();

  const emberCount = kuyu ? 150 : 60;
  const embers = new BufferGeometry();
  embers.setAttribute("position", new BufferAttribute(Float32Array.from({ length: emberCount * 3 }, (_, i) => (i % 3 === 2 ? (kuyu ? r() * 40 : r() * 9 - 6) : i % 3 === 1 && !kuyu ? r() * 10 : (r() - 0.5) * (kuyu ? 7.6 : 11))), 3));
  embers.setAttribute("aSeed", seeds(emberCount));
  add(new Points(embers, shiny(emberVertex, emberFragment, { uFall: fall, uWell: { value: kuyu ? 1 : 0 } })), 4);

  const flame = add(new Mesh(new PlaneGeometry(2, 2), shiny(flameVertex, flameFragment, {
    uAt: { value: new Vector3() }, uSize: { value: new Vector2(kuyu ? 1.1 : 1.9, kuyu ? 1.1 : 1.9) },
    uLean: { value: 0 }, uCandle: { value: kuyu ? 0 : 1 }
  }, { depthTest: !kuyu })), 5);

  let water = null;
  let moths = null;
  if (kuyu) {
    const turned = stars.delphinus.map(([x, y]) => new Vector2(-x, y));
    const heart = turned.reduce((sum, s) => sum.add(s), new Vector2()).multiplyScalar(1 / turned.length);
    const span = Math.max(...turned.map((s) => s.clone().sub(heart).length()));
    const seats = turned.map((s) => s.clone().sub(heart).multiplyScalar(2 / span));
    const tail = seats.reduce((best, s, i) => (s.length() > seats[best].length() ? i : best), 0);
    const box = seats.map((_, i) => i).filter((i) => i !== tail);
    const hub = box.reduce((sum, i) => sum.add(seats[i]), new Vector2()).multiplyScalar(0.25);
    const turn = (i) => Math.atan2(seats[i].y - hub.y, seats[i].x - hub.x);
    const ring = box.sort((a, b) => turn(a) - turn(b));
    const join = ring.reduce((best, i) => (seats[i].distanceTo(seats[tail]) < seats[best].distanceTo(seats[tail]) ? i : best), ring[0]);
    const pairs = [...ring.map((a, i) => [a, ring[(i + 1) % ring.length]]), [join, tail]];
    water = add(new Mesh(new PlaneGeometry(16, 16), new ShaderMaterial({
      vertexShader: waterVertex, fragmentShader: waterFragment,
      uniforms: {
        uTime: time, uGlow: glow, uNear: { value: 0 }, uTouch: { value: new Vector2(0, 0) }, uDrop: { value: new Vector3(0, 0, 9) },
        uStars: { value: seats }, uLinks: { value: new Float32Array(pairs.flatMap(([a, b]) => [seats[a].x, seats[a].y, seats[b].x, seats[b].y])) }
      }
    })));
  } else {
    const night = new BufferGeometry();
    night.setAttribute("position", new BufferAttribute(Float32Array.from({ length: 900 * 3 }, (_, i) => (i % 3 === 2 ? -70 : i % 3 === 1 ? r() * 60 - 12 : (r() - 0.5) * 150)), 3));
    night.setAttribute("aSeed", seeds(900));
    add(new Points(night, shiny(skyVertex, skyFragment, {})), 1);
    const flock = new BufferGeometry();
    flock.setAttribute("position", new BufferAttribute(new Float32Array(11 * 3), 3));
    flock.setAttribute("aSeed", seeds(11));
    moths = add(new Points(flock, shiny(mothVertex, mothFragment, { uAt: { value: new Vector3() }, uCall: { value: new Vector2() } }, { blending: 1 })), 6);
  }

  let aspect = 0;
  let built = 0;
  let ratio = Math.min(devicePixelRatio || 1, 1.75);
  const candle = new Vector3(0, -3.55, 0.9);
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    aspect = w / h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    pixel.value = (h * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
    if (!kuyu && Math.abs(aspect - built) > 0.12) {
      built = aspect;
      stones.geometry.dispose();
      stones.geometry = ruins(clamp(4.66 * aspect * 0.8, 1.35, 3.7));
    }
  };
  resize();
  addEventListener("resize", resize);

  const hand = { x: 0, y: 0, tx: 0, ty: 0, live: 0, lean: 0 };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    hand.tx = (e.clientX / innerWidth) * 2 - 1;
    hand.ty = 1 - (e.clientY / innerHeight) * 2;
    hand.live = 1;
  }, { passive: true });
  addEventListener("pointerdown", (e) => {
    if (!water || e.target.closest("a, button")) return;
    const deep = -water.position.z * Math.tan((camera.fov * Math.PI) / 360);
    water.material.uniforms.uDrop.value.set(((e.clientX / innerWidth) * 2 - 1) * deep * aspect, (1 - (e.clientY / innerHeight) * 2) * deep, 0);
  }, { passive: true });

  let then = performance.now();
  let intro = 0;
  let leaving = 0;
  let gone = null;
  let depth = null;
  let pace = 0;
  let slow = 0;
  let frames = 0;
  const frame = (now) => {
    requestAnimationFrame(frame);
    const raw = (now - then) / 1000;
    const dt = Math.min(0.05, raw);
    then = now;
    if (++frames > 40 && raw < 0.2) {
      slow = mix(slow, raw, 0.05);
      if (slow > 0.026 && ratio > 0.9) {
        ratio = Math.max(0.85, ratio * 0.8);
        slow = 0;
        frames = 0;
        resize();
      }
    }
    time.value += dt;
    const t = time.value;
    intro = Math.min(1, intro + dt / 2.6);
    const settle = 1 - Math.pow(1 - intro, 3);
    if (gone) leaving = Math.min(1, leaving + dt / 1.25);
    const beforeX = hand.x;
    hand.x += (hand.tx - hand.x) * (1 - Math.exp(-dt * 6));
    hand.y += (hand.ty - hand.y) * (1 - Math.exp(-dt * 6));
    hand.lean += (clamp((hand.x - beforeX) * 22, -1, 1) - hand.lean) * 0.12;
    glow.value = (0.86 + 0.09 * Math.sin(t * 9.1) * Math.sin(t * 3.7) + 0.07 * Math.sin(t * 23)) * (0.25 + settle * 0.75);

    if (kuyu) {
      const { at, span } = progress();
      const total = span * 11;
      const want = at * total;
      if (depth === null) depth = want;
      const step = (want - depth) * (1 - Math.exp(-dt * 7));
      depth += step;
      pace += (clamp(step / Math.max(dt, 0.004) / 26, -1, 1) - pace) * (1 - Math.exp(-dt * 8));
      const drop = depth - (1 - settle) * 16;
      fall.value = drop;
      const x = hand.live ? hand.x : Math.sin(t * 0.5) * 0.5;
      const y = hand.live ? hand.y : Math.cos(t * 0.37) * 0.4 - 0.1;
      const wide = Math.min(3.6, 4 * 0.6 * aspect);
      light.value.set(x * wide * 0.95, y * 2.3, -4);
      flame.material.uniforms.uAt.value.copy(light.value);
      water.position.z = -(total - drop) - Math.max(5.6, 2.7 / (Math.tan((camera.fov * Math.PI) / 360) * aspect));
      const u = water.material.uniforms;
      u.uNear.value = clamp((water.position.z + 34) / 22, 0, 1);
      u.uTouch.value.set(x * wide, y * 2.4);
      u.uDrop.value.z += dt;
      water.visible = water.position.z > -46;
      camera.position.set(Math.sin(t * 0.31) * 0.22 + x * 0.35, Math.cos(t * 0.27) * 0.2 + y * 0.25, 0);
      camera.rotation.set(Math.cos(t * 0.23) * 0.02, Math.sin(t * 0.19) * 0.03, drop * 0.011 + pace * 0.09);
      const lens = (aspect < 0.8 ? 72 : 62) + Math.abs(pace) * 16 + (1 - settle) * 22;
      if (Math.abs(lens - camera.fov) > 0.02) {
        camera.fov = lens;
        camera.updateProjectionMatrix();
      }
    } else {
      const go = leaving * leaving * leaving;
      const sway = hand.live;
      camera.position.set(hand.x * 0.55 * sway * (1 - go), hand.y * 0.25 * sway * (1 - go) + go * -0.6, 10 + (1 - settle) * 7 - go * 36);
      camera.rotation.set(0, -hand.x * 0.035 * sway * (1 - go), go * 0.5);
      light.value.copy(candle);
      light.value.y += 0.5;
      light.value.z += 0.6;
      light.value.x += Math.sin(t * 7.3) * 0.05;
      flame.material.uniforms.uAt.value.copy(candle);
      flame.material.uniforms.uLean.value = hand.lean;
      moths.material.uniforms.uAt.value.copy(candle);
      moths.material.uniforms.uCall.value.set(hand.x * 1.1 * sway, (hand.y + 0.8) * 0.9 * sway);
    }
    renderer.render(scene, camera);
    if (leaving >= 1 && gone) {
      const done = gone;
      gone = null;
      done();
    }
  };
  requestAnimationFrame(frame);

  return {
    enter: (done) => { gone = done; },
    surface: () => {
      gone = null;
      leaving = 0;
      intro = 0;
    }
  };
};
