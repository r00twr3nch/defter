import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Points, LineSegments, Mesh, PlaneGeometry, BufferGeometry,
  BufferAttribute, ShaderMaterial, CanvasTexture, Vector2, Vector3, AdditiveBlending, LinearFilter
} from "../vendor/three.min.js";
import { formations, dolphin, drawings, stars, sky, word, randomFrom } from "./shapes.js?v=18";
import { step, paint, quiet as hushed, route, WORKS } from "./film.js?v=18";

const FOV = 45;
const DISTANCE = 14;
const TAN = Math.tan((FOV * Math.PI) / 360);

const rgb = (hex) => new Vector3((hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255);
const ICE = rgb(0xc3d3ff);
const PALE = rgb(0xeef0f6);
const GOLD = rgb(0xe4c27a);
const GREEN = rgb(0x4fe39a);
const FROST = rgb(0x9fd4ff);

const stops = [
  { main: ICE, accent: GOLD, turn: () => [0, 0] },
  { main: GREEN, accent: PALE, turn: () => [0, 0], wide: true },
  { main: ICE, accent: GOLD, turn: (t) => [0, Math.sin(t * 0.25) * 0.22] },
  { main: ICE, accent: GOLD, turn: (t) => [0.12, Math.sin(t * 0.2) * 0.85] },
  { main: FROST, accent: PALE, fit: 0.7, turn: (t) => [-0.08, -0.38 + Math.sin(t * 0.3) * 0.2] },
  { main: ICE, accent: GOLD, turn: (t) => [0.62, Math.sin(t * 0.15) * 0.5] },
  { main: GOLD, accent: PALE, turn: (t) => [0.42, 0.55 + Math.sin(t * 0.22) * 0.3] },
  { main: GREEN, accent: PALE, turn: () => [0.28, 0] },
  { main: ICE, accent: GOLD, turn: () => [0, 0] },
  { main: GOLD, accent: PALE, turn: (t) => [0.05, Math.sin(t * 0.35) * 0.16] },
  { main: GREEN, accent: PALE, turn: (t) => [-0.06, Math.sin(t * 0.35) * 0.18] }
];
const LAST = 8;
const SWIM = 20;
const paths = {
  wide: [
    [0, 0.15, 0.1, 0.6], [0.5, 0.13, 0.12, 0.54], [1.3, -0.24, 0.1, 0.34], [1.75, -0.27, 0.06, 0.32], [2.6, -0.3, -0.24, 0.24], [3.4, 0.3, -0.29, 0.22],
    [4, 0.05, -0.36, 0.2], [4.6, -0.33, -0.24, 0.22], [5.15, -0.05, -0.3, 0.24], [5.7, 0.24, 0.02, 0.32], [6.4, -0.16, -0.12, 0.28],
    [7.1, 0.2, 0.12, 0.3], [7.8, -0.22, 0.14, 0.28], [8.5, 0.25, 0.04, 0.3], [9.4, 0.37, -0.35, 0.14], [11.3, 0.37, -0.35, 0.14],
    [11.9, -0.3, 0.22, 0.22], [12.7, -0.32, 0.24, 0.22], [13.4, -0.24, 0.31, 0.18], [14.4, -0.24, 0.3, 0.19], [15.3, -0.2, 0.17, 0.45], [17, -0.2, 0.17, 0.46]
  ],
  low: [
    [0, 0.2, 0.03, 0.42], [0.5, 0.2, 0.05, 0.38], [1.3, -0.24, 0.08, 0.32], [1.75, -0.27, 0.04, 0.3], [2.6, -0.32, -0.26, 0.18], [3.1, 0.36, -0.36, 0.14], [3.5, 0.37, -0.35, 0.14],
    [4, 0.05, -0.38, 0.12], [4.6, -0.35, -0.3, 0.16], [5.15, -0.05, -0.32, 0.18], [5.7, 0.26, 0, 0.3], [6.4, -0.18, -0.1, 0.26],
    [7.1, 0.22, 0.08, 0.28], [7.8, -0.22, 0.08, 0.26], [8.5, 0.27, 0.02, 0.28], [9.4, 0.42, -0.23, 0.1], [11.3, 0.42, -0.23, 0.1],
    [11.9, -0.32, 0.18, 0.2], [12.7, -0.3, 0.16, 0.18], [13.3, 0, -0.38, 0.12], [14.4, 0, -0.38, 0.12], [15.3, -0.28, 0.05, 0.34], [17, -0.28, 0.05, 0.35]
  ],
  tall: [
    [0, 0, 0.17, 0.84], [0.5, 0, 0.18, 0.8], [1.75, -0.02, 0.2, 0.62], [2.6, -0.1, -0.22, 0.5], [3.4, 0.16, -0.27, 0.48],
    [4, 0, -0.32, 0.46], [4.6, -0.14, -0.27, 0.48], [5.15, 0.05, -0.16, 0.48], [5.7, 0.08, 0.2, 0.6], [6.4, -0.08, -0.06, 0.58],
    [7.1, 0.1, 0.12, 0.6], [7.8, -0.1, 0.25, 0.54], [8.5, 0.08, 0.17, 0.6], [9.4, 0.31, 0.355, 0.26], [11.3, 0.31, 0.355, 0.26],
    [11.9, -0.2, 0.345, 0.34], [12.7, -0.22, 0.345, 0.32], [13.2, 0.14, -0.375, 0.36], [14.4, 0.14, -0.37, 0.36], [15.3, 0, 0.225, 0.8], [17, 0, 0.225, 0.84]
  ]
};
const along = (keys, at, field) => {
  let i = 0;
  while (i < keys.length - 2 && at >= keys[i + 1][0]) i++;
  const lean = (j) => {
    if (j < 1 || j > keys.length - 2) return 0;
    const before = (keys[j][field] - keys[j - 1][field]) / (keys[j][0] - keys[j - 1][0]);
    const after = (keys[j + 1][field] - keys[j][field]) / (keys[j + 1][0] - keys[j][0]);
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  };
  const span = keys[i + 1][0] - keys[i][0];
  const v = Math.min(1, Math.max(0, (at - keys[i][0]) / span));
  const w = v * v;
  const c = w * v;
  return (2 * c - 3 * w + 1) * keys[i][field] + (c - 2 * w + v) * span * lean(i) + (3 * w - 2 * c) * keys[i + 1][field] + (c - w) * span * lean(i + 1);
};

const placing = `
  uniform float uTime;
  uniform float uStroke;
  vec3 place(vec3 p, int kind) {
    if (kind == 20) {
      float flex = smoothstep(3.0, -4.0, p.x);
      p.y += sin(p.x * 0.85 + uStroke) * (0.05 + 0.3 * flex * flex);
    } else if (kind == 5) {
      if (p.y == 0.0) {
        float d = length(p.xz);
        p.y = sin(d * 2.4 - uTime * 2.2) * 0.2 * smoothstep(0.2, 1.2, d);
      }
    } else if (kind == 6) {
      float rise = smoothstep(1.7, 3.4, p.y);
      p.x += sin(uTime * 1.1 + p.y * 2.6) * 0.22 * rise;
    } else if (kind == 7) {
      float a = uTime * 0.12;
      p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    }
    return p;
  }
`;

const quiet = `
  uniform vec2 uAxis;
  uniform vec2 uEdge;
  uniform float uHush;
  float calm(vec4 clip) {
    vec2 q = max(abs(clip.xy / clip.w - uAxis) - uEdge, 0.0);
    return mix(1.0 - uHush, 1.0, smoothstep(0.0, 0.3, length(q)));
  }
`;

const swarmVertex = `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec4 aSeed;
  uniform int uKindFrom;
  uniform int uKindTo;
  uniform float uMix;
  uniform float uPixel;
  uniform float uLeast;
  uniform vec3 uMain;
  uniform vec3 uAccent;
  uniform int uStyle;
  uniform vec3 uPointer;
  uniform vec3 uWave;
  uniform float uDive;
  uniform vec4 uBerth;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlyph;
  varying vec2 vCell;
  ${placing}
  ${quiet}
  float hash(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    float order = aSeed.x;
    if (uStyle == 0) order = mix(aSeed.x, clamp(0.5 + aFrom.x * 0.11, 0.0, 1.0), 0.75);
    if (uStyle == 1) order = mix(aSeed.x, clamp(length(aTo) * 0.2, 0.0, 1.0), 0.6);
    if (uStyle == 2) order = mix(aSeed.x, clamp(0.5 - aTo.x * 0.12, 0.0, 1.0), 0.8);
    if (uStyle == 3) order = mix(aSeed.x, clamp(0.5 - aTo.y * 0.13, 0.0, 1.0), 0.7);
    float m = smoothstep(order * 0.5, order * 0.5 + 0.5, uMix);
    vec3 p = mix(place(aFrom, uKindFrom), place(aTo, uKindTo), m);
    float loose = sin(3.14159 * m);
    vec3 stray = aSeed.yzw - 0.5;
    if (uStyle == 0) {
      p += vec3(stray.x * 3.0, 3.4 * aSeed.z - 0.8, stray.z * 5.0) * loose;
    } else if (uStyle == 1) {
      float a = loose * (2.4 + aSeed.y * 2.2);
      p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz * (1.0 + loose * 0.45);
      p.y += stray.y * loose * 3.0;
    } else if (uStyle == 2) {
      p.z += loose * (1.0 + aSeed.y * 5.0);
      p.y += sin(p.x * 1.4 + aSeed.w * 2.0) * loose * 1.3;
      p.x += stray.x * loose * 2.4;
    } else {
      float a = loose * (3.6 - aSeed.y * 1.6);
      p.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xy * (1.0 + loose * (0.5 + aSeed.z));
      p.z += stray.z * loose * 6.0;
    }
    p += normalize(p + stray) * uDive * uDive * (2.0 + aSeed.y * 9.0);
    vec4 view = modelViewMatrix * vec4(p, 1.0);
    vec2 away = view.xy - uPointer.xy * -view.z;
    float press = exp(-dot(away, away) * 0.9) * uPointer.z;
    view.xy += normalize(away + 0.0001) * press * 0.75;
    vec2 ring = view.xy - uWave.xy * -view.z;
    float crest = exp(-pow((length(ring) - uWave.z * 9.0) * 1.3, 2.0)) * smoothstep(1.0, 0.1, uWave.z);
    view.xyz += vec3(normalize(ring + 0.0001) * 0.7, 1.1) * crest;
    gl_Position = projectionMatrix * view;

    float glyph = (uKindFrom == 1 ? 1.0 - m : 0.0) + (uKindTo == 1 ? m : 0.0);
    float column = hash(floor(p.x * 2.3 + 40.0) + floor(p.z) * 17.0);
    float trail = fract(p.y / 16.0 + 0.5 + uTime * (0.09 + column * 0.15) + column * 7.0);
    float falling = pow(1.0 - trail, 2.6) * 1.1 + 0.03;
    float head = smoothstep(0.045, 0.0, trail);

    float accent = step(0.83, aSeed.y);
    vColor = mix(uMain, uAccent, mix(accent, head, glyph));
    float twinkle = 0.62 + 0.38 * sin(uTime * (0.6 + aSeed.z * 1.6) + aSeed.w * 6.283);
    float near = mix(0.22, 1.0, smoothstep(-18.0, -10.6, view.z));
    float scan = 0.0;
    if (uKindTo == 7 || uKindFrom == 7) {
      float band = sin(uTime * 0.7) * 3.6;
      scan = smoothstep(0.42, 0.0, abs(p.y - band)) * ((uKindTo == 7 ? m : 0.0) + (uKindFrom == 7 ? 1.0 - m : 0.0));
    }
    vAlpha = mix((0.24 + aSeed.w * 0.5) * twinkle * near + scan * 0.7 + crest * 0.5 + press * 0.25, falling, glyph) * calm(gl_Position);
    vAlpha *= mix(1.0, smoothstep(0.55, 1.25, length((gl_Position.xy / gl_Position.w - uBerth.xy) / max(uBerth.zw, 0.001))), 0.9 * step(0.001, uBerth.z));
    float size = mix(0.036 + aSeed.z * aSeed.z * 0.045 + accent * 0.02 + scan * 0.03, 0.36, glyph);
    gl_PointSize = max(size * uPixel / -view.z, mix(uLeast, 7.0, glyph));
    vGlyph = glyph;
    float letter = floor(hash(aSeed.x * 91.0 + floor(uTime * (0.6 + aSeed.y * 2.4))) * 64.0);
    vCell = vec2(mod(letter, 8.0), floor(letter / 8.0));
  }
`;

const swarmFragment = `
  uniform sampler2D uAtlas;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vGlyph;
  varying vec2 vCell;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float dot = smoothstep(1.0, 0.25, d);
    float letter = texture2D(uAtlas, (vCell + gl_PointCoord) / 8.0).r;
    float a = mix(dot, letter, smoothstep(0.35, 0.9, vGlyph)) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor * a, a);
  }
`;

const lineVertex = `
  attribute float aOrder;
  uniform int uKind;
  varying float vOrder;
  varying float vCalm;
  ${placing}
  ${quiet}
  void main() {
    vec4 view = modelViewMatrix * vec4(place(position, uKind), 1.0);
    gl_Position = projectionMatrix * view;
    vOrder = aOrder;
    vCalm = calm(gl_Position) * mix(0.3, 1.0, smoothstep(-18.0, -10.6, view.z));
  }
`;

const lineFragment = `
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uReveal;
  varying float vOrder;
  varying float vCalm;
  void main() {
    float a = uOpacity * vCalm * smoothstep(vOrder - 0.01, vOrder + 0.06, uReveal * 1.08);
    gl_FragColor = vec4(uColor * a, a);
  }
`;

const starVertex = `
  attribute float aOrder;
  uniform int uKind;
  uniform float uPixel;
  uniform float uSize;
  uniform float uLit;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec3 uBright;
  varying vec3 vColor;
  varying float vAlpha;
  ${placing}
  ${quiet}
  void main() {
    vec4 view = modelViewMatrix * vec4(place(position, uKind), 1.0);
    gl_Position = projectionMatrix * view;
    float lit = smoothstep(aOrder, aOrder + 0.8, uLit);
    float beat = 0.88 + 0.12 * sin(uTime * 1.7 + aOrder * 1.3);
    gl_PointSize = uSize * mix(0.55, 1.0, lit) * beat * uPixel / -view.z;
    vColor = mix(uColor, uBright, lit);
    vAlpha = uOpacity * mix(0.5, 1.0, lit) * calm(gl_Position);
  }
`;

const starFragment = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    float d = length(q);
    float core = smoothstep(0.13, 0.05, d);
    float halo = pow(max(0.0, 1.0 - d), 3.2) * 0.5;
    float rays = (max(0.0, 1.0 - abs(q.x) * 34.0) * pow(max(0.0, 1.0 - abs(q.y)), 2.5)
      + max(0.0, 1.0 - abs(q.y) * 34.0) * pow(max(0.0, 1.0 - abs(q.x)), 2.5)) * 0.5;
    float a = (core + halo + rays) * vAlpha;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.7) * a, a);
  }
`;

const fieldVertex = `
  attribute vec2 aSeed;
  uniform float uTravel;
  uniform float uPixel;
  uniform float uTime;
  varying float vAlpha;
  varying float vWarm;
  ${quiet}
  void main() {
    vec3 p = position;
    p.z = mod(p.z + uTravel, 76.0) - 66.0;
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    float edge = smoothstep(-66.0, -44.0, p.z) * smoothstep(10.0, 4.0, p.z);
    vAlpha = edge * (0.3 + aSeed.x * 0.6) * (0.75 + 0.25 * sin(uTime * (0.5 + aSeed.y * 2.0) + aSeed.x * 30.0));
    vAlpha *= mix(0.45, 1.0, calm(gl_Position));
    vWarm = step(0.9, aSeed.y);
    gl_PointSize = clamp((0.05 + aSeed.x * aSeed.x * 0.09) * uPixel / -view.z, 1.2, 9.0);
  }
`;

const streakVertex = `
  attribute vec2 aSeed;
  attribute float aEnd;
  uniform float uTravel;
  uniform float uWarp;
  varying float vAlpha;
  varying float vWarm;
  ${quiet}
  void main() {
    vec3 p = position;
    p.z = mod(p.z + uTravel, 76.0) - 66.0;
    float edge = smoothstep(-66.0, -44.0, p.z) * smoothstep(12.0, 2.0, p.z);
    p.z -= aEnd * (5.0 + aSeed.x * 11.0);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vAlpha = edge * (1.0 - aEnd) * uWarp * (0.35 + aSeed.x * 0.6) * mix(0.3, 1.0, calm(gl_Position));
    vWarm = step(0.86, aSeed.y);
  }
`;

const chartCommon = `
  attribute vec3 aCentre;
  attribute vec2 aSeed;
  uniform float uTime;
  uniform float uVoyage;
  uniform float uSpread;
  uniform float uAspect;
  uniform vec2 uCursor;
  varying float vGlow;
  ${quiet}
  float turnOf(float z) { return sin(uTime * 0.06 + aSeed.x * 40.0) * 0.07 + (z + 50.0) * 0.004; }
  vec4 seat(vec3 local, out float depth) {
    vec3 c = aCentre;
    c.x *= uSpread;
    c.z += uVoyage * 13.0;
    depth = c.z;
    float a = turnOf(c.z);
    local.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * local.xy;
    float yaw = sin(uTime * 0.1 + aSeed.x * 20.0) * 0.25;
    local.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * local.xz;
    vec4 heart = projectionMatrix * viewMatrix * vec4(c, 1.0);
    vec2 gap = (heart.xy / max(heart.w, 0.1) - uCursor) * vec2(uAspect, 1.0);
    vGlow = smoothstep(0.42, 0.1, length(gap)) * step(0.1, heart.w);
    return viewMatrix * vec4(c + local, 1.0);
  }
  float haze(float z) { return smoothstep(-108.0, -62.0, z) * smoothstep(8.0, -6.0, z); }
`;

const chartLineVertex = `
  ${chartCommon}
  varying float vAlpha;
  void main() {
    float z;
    gl_Position = projectionMatrix * seat(position, z);
    float drawnTo = smoothstep(-100.0, -58.0, z) * 1.15;
    vAlpha = haze(z) * smoothstep(aSeed.y - 0.02, aSeed.y + 0.1, drawnTo) * (0.24 + vGlow * 0.6) * max(0.12, calm(gl_Position));
  }
`;

const chartLineFragment = `
  varying float vAlpha;
  varying float vGlow;
  void main() {
    gl_FragColor = vec4(mix(vec3(0.72, 0.81, 1.0), vec3(0.95, 0.8, 0.5), vGlow) * vAlpha, vAlpha);
  }
`;

const chartStarVertex = `
  ${chartCommon}
  uniform float uPixel;
  uniform float uWarp;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float z;
    vec4 view = seat(position, z);
    gl_Position = projectionMatrix * view;
    float beat = 0.72 + 0.28 * sin(uTime * (1.0 + aSeed.y * 2.0) + aSeed.y * 40.0);
    gl_PointSize = clamp((1.25 + aSeed.y * 0.7 + vGlow * 0.8) * beat * (1.0 + uWarp * 0.5) * uPixel / -view.z, 3.0, 90.0);
    vColor = mix(vec3(0.76, 0.84, 1.0), vec3(1.0, 0.86, 0.6), max(vGlow, step(0.8, aSeed.y)));
    vAlpha = haze(z) * (0.8 + vGlow * 0.4) * max(0.12, calm(gl_Position));
  }
`;

const nameVertex = `
  ${chartCommon}
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    float z;
    gl_Position = projectionMatrix * seat(position, z);
    vAlpha = smoothstep(-74.0, -48.0, z) * smoothstep(2.0, -10.0, z) * (0.3 + vGlow * 0.7) * (calm(gl_Position) - 0.07);
  }
`;

const nameFragment = `
  uniform sampler2D uNames;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float a = texture2D(uNames, vUv).r * max(0.0, vAlpha);
    gl_FragColor = vec4(vec3(0.93, 0.8, 0.52) * a, a);
  }
`;

const meteorVertex = `
  attribute float aFade;
  varying float vAlpha;
  varying float vWarm;
  void main() {
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    vAlpha = aFade;
    vWarm = 0.4;
  }
`;

const fieldFragment = `
  varying float vAlpha;
  varying float vWarm;
  void main() {
    float a = smoothstep(1.0, 0.1, length(gl_PointCoord - 0.5) * 2.0) * vAlpha;
    gl_FragColor = vec4(mix(vec3(0.8, 0.87, 1.0), vec3(0.95, 0.8, 0.5), vWarm) * a, a);
  }
`;

const fieldFragmentLine = `
  varying float vAlpha;
  varying float vWarm;
  void main() {
    gl_FragColor = vec4(mix(vec3(0.8, 0.87, 1.0), vec3(0.95, 0.8, 0.5), vWarm) * vAlpha, vAlpha);
  }
`;

const skyFragment = `
  uniform float uTime;
  uniform float uShift;
  uniform float uSignal;
  uniform vec2 uView;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  void main() {
    vec2 p = (vUv - 0.5) * vec2(uView.x / uView.y, 1.0);
    vec2 q = p * 2.2 + vec2(uTime * 0.006, uShift * 0.35);
    float n = noise(q) * 0.55 + noise(q * 2.1 + 4.0) * 0.3 + noise(q * 4.3 + 9.0) * 0.15;
    float band = exp(-pow((p.y - p.x * 0.62 + (n - 0.5) * 0.5) * 2.1, 2.0));
    vec3 low = vec3(0.016, 0.032, 0.09);
    vec3 high = mix(vec3(0.05, 0.095, 0.235), vec3(0.02, 0.105, 0.125), uSignal);
    vec3 c = mix(low, high, band * n * 1.5);
    c += vec3(0.075, 0.055, 0.025) * band * pow(n, 3.0) * (1.0 - uSignal);
    c += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
    gl_FragColor = vec4(c, 1.0);
  }
`;

const letters = () => {
  const set = Array.from("0123456789ABCDEFÇĞİÖŞÜçğıöşü<>{}[]()/\\=+-*#$&%;:|~^?!@xzkwvr01").slice(0, 64);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "#fff";
  ctx.font = "600 46px Consolas, Menlo, 'DejaVu Sans Mono', monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 64; i++) ctx.fillText(set[i % set.length], (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 34);
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  return texture;
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;

export const createScene = (canvas, { slide, words, onDoor, onLost }) => {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
  const small = Math.min(innerWidth, innerHeight) < 600;
  const count = small ? 6500 : 14000;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 120);
  camera.position.z = DISTANCE;
  const rig = new Group();
  scene.add(rig);

  const time = { value: 0 };
  const stroke = { value: 0 };
  const pixel = { value: 1 };
  const axis = { value: new Vector2(0, 0) };
  const edge = { value: new Vector2(0, 0) };
  const hush = { value: 0 };
  const shared = { uTime: time, uStroke: stroke, uPixel: pixel, uAxis: axis, uEdge: edge, uHush: hush };

  const material = (vertexShader, fragmentShader, uniforms) => new ShaderMaterial({
    vertexShader, fragmentShader, uniforms: { ...shared, ...uniforms },
    transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending, premultipliedAlpha: true
  });

  const backdrop = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }",
    fragmentShader: skyFragment,
    uniforms: { uTime: time, uShift: { value: 0 }, uSignal: { value: 0 }, uView: { value: new Vector2(1, 1) } },
    depthTest: false, depthWrite: false
  }));
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -2;
  scene.add(backdrop);

  const r = randomFrom(101);
  const farCount = small ? 900 : 2000;
  const far = new BufferGeometry();
  far.setAttribute("position", new BufferAttribute(Float32Array.from({ length: farCount * 3 }, (_, i) => (i % 3 === 0 ? (r() - 0.5) * 84 : i % 3 === 1 ? (r() - 0.5) * 60 : r() * 76)), 3));
  far.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: farCount * 2 }, r), 2));
  const field = new Points(far, material(fieldVertex, fieldFragment, { uTravel: { value: 0 } }));
  field.frustumCulled = false;
  field.renderOrder = -1;
  scene.add(field);

  const shapes = formations(count).map((data) => new BufferAttribute(data, 3));
  const spell = (list) => list.forEach((text, i) => { shapes[9 + i] = new BufferAttribute(word(count, text, i === 1), 3); });
  spell(words());
  const swarm = new BufferGeometry();
  swarm.setAttribute("position", shapes[0]);
  swarm.setAttribute("aFrom", shapes[0]);
  swarm.setAttribute("aTo", shapes[1]);
  swarm.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: count * 4 }, r), 4));
  const swarmMaterial = material(swarmVertex, swarmFragment, {
    uKindFrom: { value: 0 }, uKindTo: { value: 1 }, uMix: { value: 0 }, uStyle: { value: 0 }, uPointer: { value: new Vector3() }, uWave: { value: new Vector3(0, 0, 2) }, uDive: { value: 0 }, uBerth: { value: [0, 0, 0, 0] }, uLeast: { value: 1.6 },
    uMain: { value: new Vector3() }, uAccent: { value: new Vector3() }, uAtlas: { value: letters() }
  });
  const points = new Points(swarm, swarmMaterial);
  points.frustumCulled = false;
  rig.add(points);

  const linesOf = (data, kind, color, opacity, parent = rig) => {
    const geometry = new BufferGeometry();
    const total = data.length / 3;
    geometry.setAttribute("position", new BufferAttribute(data, 3));
    geometry.setAttribute("aOrder", new BufferAttribute(Float32Array.from({ length: total }, (_, i) => i / Math.max(1, total - 1)), 1));
    const object = new LineSegments(geometry, material(lineVertex, lineFragment, {
      uKind: { value: kind }, uColor: { value: color }, uOpacity: { value: opacity }, uReveal: { value: 1 }
    }));
    object.frustumCulled = false;
    object.userData.opacity = opacity;
    parent.add(object);
    return object;
  };
  const starsOf = (data, kind, size, color, bright, parent = rig) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(data, 3));
    geometry.setAttribute("aOrder", new BufferAttribute(Float32Array.from({ length: data.length / 3 }, (_, i) => i), 1));
    const object = new Points(geometry, material(starVertex, starFragment, {
      uKind: { value: kind }, uSize: { value: size }, uLit: { value: 99 }, uOpacity: { value: 1 },
      uColor: { value: color }, uBright: { value: bright }
    }));
    object.frustumCulled = false;
    parent.add(object);
    return object;
  };

  const drawn = drawings();
  const flat = (list) => new Float32Array(list.flat());
  const pet = new Group();
  scene.add(pet);
  const petCount = small ? 4200 : 10000;
  const petShape = new BufferAttribute(dolphin(petCount, randomFrom(3)), 3);
  const petGeometry = new BufferGeometry();
  ["position", "aFrom", "aTo"].forEach((name) => petGeometry.setAttribute(name, petShape));
  petGeometry.setAttribute("aSeed", new BufferAttribute(Float32Array.from({ length: petCount * 4 }, r), 4));
  const petPoints = new Points(petGeometry, material(swarmVertex, swarmFragment, {
    ...swarmMaterial.uniforms, uKindFrom: { value: SWIM }, uKindTo: { value: SWIM }, uMix: { value: 0 }, uStyle: { value: 0 }, uBerth: { value: [0, 0, 0, 0] }, uPointer: { value: new Vector3() },
    uMain: { value: ICE }, uAccent: { value: GOLD }
  }));
  petPoints.frustumCulled = false;
  pet.add(petPoints);
  const dolphinLines = linesOf(drawn.delphinus, SWIM, GOLD, 0.85, pet);
  const dolphinStars = starsOf(flat(stars.delphinus), SWIM, 1.5, GOLD, rgb(0xffe6ae), pet);
  const petHush = { value: 0 };
  [petPoints, dolphinLines, dolphinStars].forEach((object) => { object.material.uniforms.uHush = petHush; });
  const props = [
    [3, linesOf(drawn.synapsis, 3, ICE, 0.3)],
    [4, linesOf(drawn.sudoku, 4, FROST, 0.4)],
    [6, linesOf(drawn.tea, 6, GOLD, 0.45)],
    [7, linesOf(drawn.globe, 7, GREEN, 0.5)]
  ];
  const warp = { value: 0 };
  const cursor = { value: new Vector2(9, 9) };
  const voyaged = { value: 0 };
  const spread = { value: 1 };
  const aspect = { value: 1 };
  const chartUniforms = { uVoyage: voyaged, uSpread: spread, uAspect: aspect, uCursor: cursor, uWarp: warp };
  const chart = sky();
  const charted = ({ local, centre, seed }) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(local), 3));
    geometry.setAttribute("aCentre", new BufferAttribute(new Float32Array(centre), 3));
    geometry.setAttribute("aSeed", new BufferAttribute(new Float32Array(seed), 2));
    return geometry;
  };
  const place = (object) => {
    object.frustumCulled = false;
    object.renderOrder = -1;
    scene.add(object);
    return object;
  };
  place(new LineSegments(charted(chart.lines), material(chartLineVertex, chartLineFragment, chartUniforms)));
  place(new Points(charted(chart.dots), material(chartStarVertex, starFragment, chartUniforms)));

  const nameSheet = document.createElement("canvas");
  nameSheet.width = 1024;
  nameSheet.height = 640;
  const pen = nameSheet.getContext("2d");
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, 1024, 640);
  const plates = { local: [], centre: [], seed: [], uv: [] };
  chart.places.forEach(({ centre, size, mark }, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x0 = -size * 0.42;
    const y0 = -size * 0.56;
    const w = 7.2;
    const h = 1.8;
    const u0 = col / 4;
    const v1 = 1 - (row * 64) / 640;
    const v0 = v1 - 64 / 640;
    [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(([a, b]) => {
      plates.local.push(x0 + a * w, y0 + b * h, 0);
      plates.centre.push(...centre);
      plates.seed.push(mark, 0);
      plates.uv.push(u0 + a / 4, b ? v1 : v0);
    });
  });
  const nameTexture = new CanvasTexture(nameSheet);
  nameTexture.generateMipmaps = false;
  nameTexture.minFilter = LinearFilter;
  const write = () => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, 1024, 640);
    pen.fillStyle = "#fff";
    pen.font = "500 30px Archivo, 'Segoe UI', sans-serif";
    pen.textBaseline = "middle";
    chart.places.forEach(({ name }, i) => pen.fillText(name, (i % 4) * 256 + 6, Math.floor(i / 4) * 64 + 32));
    nameTexture.needsUpdate = true;
  };
  write();
  document.fonts?.ready.then(write);
  const plateGeometry = charted(plates);
  plateGeometry.setAttribute("uv", new BufferAttribute(new Float32Array(plates.uv), 2));
  place(new Mesh(plateGeometry, material(nameVertex, nameFragment, { ...chartUniforms, uNames: { value: nameTexture } })));

  const streakCount = small ? 420 : 900;
  const streaks = new BufferGeometry();
  const streakData = { p: [], s: [], e: [] };
  for (let i = 0; i < streakCount; i++) {
    const p = [(r() - 0.5) * 70, (r() - 0.5) * 46, r() * 76];
    const q = [r(), r()];
    streakData.p.push(...p, ...p);
    streakData.s.push(...q, ...q);
    streakData.e.push(0, 1);
  }
  streaks.setAttribute("position", new BufferAttribute(new Float32Array(streakData.p), 3));
  streaks.setAttribute("aSeed", new BufferAttribute(new Float32Array(streakData.s), 2));
  streaks.setAttribute("aEnd", new BufferAttribute(new Float32Array(streakData.e), 1));
  const streakLines = place(new LineSegments(streaks, material(streakVertex, fieldFragmentLine, { uTravel: field.material.uniforms.uTravel, uWarp: warp })));

  const METEORS = 7;
  const meteors = Array.from({ length: METEORS }, () => ({ life: 2, span: 1, x: 0, y: 0, z: -20, vx: 0, vy: 0 }));
  const meteorGeometry = new BufferGeometry();
  const meteorAt = new BufferAttribute(new Float32Array(METEORS * 6), 3);
  const meteorFade = new BufferAttribute(new Float32Array(METEORS * 2), 1);
  meteorGeometry.setAttribute("position", meteorAt);
  meteorGeometry.setAttribute("aFade", meteorFade);
  place(new LineSegments(meteorGeometry, material(meteorVertex, fieldFragmentLine, {})));
  let meteorWait = 1.5;
  const shower = (dt, speed) => {
    meteorWait -= dt * (1 + speed * 5);
    if (meteorWait < 0) {
      meteorWait = 1.2 + Math.random() * 3.2;
      const free = meteors.find((m) => m.life >= m.span);
      if (free) {
        const left = Math.random() < 0.5 ? 1 : -1;
        const z = -14 - Math.random() * 22;
        const wide = (DISTANCE - z) * TAN;
        Object.assign(free, { life: 0, span: 0.8 + Math.random() * 0.7, z, x: wide * camera.aspect * (Math.random() * 1.6 - 0.6), y: wide * (0.35 + Math.random() * 0.7), vx: left * (14 + Math.random() * 12), vy: -9 - Math.random() * 8 });
      }
    }
    meteors.forEach((m, i) => {
      m.life += dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const fade = m.life < m.span ? Math.sin((m.life / m.span) * Math.PI) : 0;
      meteorAt.setXYZ(i * 2, m.x, m.y, m.z);
      meteorAt.setXYZ(i * 2 + 1, m.x - m.vx * 0.22, m.y - m.vy * 0.22, m.z);
      meteorFade.setX(i * 2, fade);
      meteorFade.setX(i * 2 + 1, 0);
    });
    meteorAt.needsUpdate = meteorFade.needsUpdate = true;
  };

  let width = 0;
  let height = 0;
  let stacked = false;
  let world = { w: 1, h: 1 };
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    pixel.value = (h * ratio) / (2 * TAN);
    swarmMaterial.uniforms.uLeast.value = 1.35 * ratio;
    backdrop.material.uniforms.uView.value.set(w, h);
    world = { h: 2 * TAN * DISTANCE, w: 2 * TAN * DISTANCE * (w / h) };
    stacked = w / h <= 1;
    aspect.value = w / h;
    spread.value = clamp(w / h / 1.6, 0.36, 1.2);
  };

  const ease = (v, a, b) => {
    const k = clamp((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const sides = [0.22, -0.23, 0.2, -0.22];
  const layout = (kind, at) => {
    const { w, h } = world;
    if (kind < 2 || kind === LAST) return [0, 0, 1];
    if (kind > LAST) return stacked ? [0, h * 0.1, (w * 0.92) / 9] : [0, h * 0.04, Math.min((w * 0.56) / 9, (h * 0.62) / 4)];
    const fit = stops[kind].fit || 1;
    if (stacked) {
      const small = Math.min((w * 0.84) / 8.6, (h * 0.44) / 7.6) * fit;
      if (kind === 7) return [0, h * mix(0.1, 0.22, ease(at, 12.7, 13.4)), small * mix(1.12, 0.95, ease(at, 12.7, 13.4))];
      return [0, h * 0.225, small];
    }
    const size = Math.min((w * 0.5) / 8.6, 1.08);
    if (kind === 7) return [w * mix(0.08, 0.21, ease(at, 12.7, 13.4)), h * mix(0.02, 0, ease(at, 12.7, 13.4)), size * mix(1.12, 0.98, ease(at, 12.7, 13.4))];
    if (kind >= WORKS && kind < 7) return [w * sides[kind - WORKS], h * 0.03, size * (fit === 1 ? 1 : 0.82)];
    return [0, 0, size];
  };
  const pinned = new Vector3();
  const toScreen = (v) => {
    v.project(camera);
    return { x: (v.x * 0.5 + 0.5) * width, y: (0.5 - v.y * 0.5) * height };
  };
  const pin = (name) => {
    const s = stars.globe[Number(name.split(" ")[1])];
    const a = time.value * 0.12;
    pinned.set(Math.cos(a) * s[0] + Math.sin(a) * s[2], s[1], Math.cos(a) * s[2] - Math.sin(a) * s[0]).multiplyScalar(1.04).applyMatrix4(rig.matrixWorld);
    const front = (pinned.z - rig.position.z) / rig.scale.x;
    return { ...toScreen(pinned), seen: clamp((front - 0.3) / 0.9) };
  };

  const pointer = { x: 0, y: 0, tx: 0, ty: 0, live: 0, press: 0 };
  addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    pointer.tx = e.clientX / innerWidth - 0.5;
    pointer.ty = e.clientY / innerHeight - 0.5;
    pointer.live = 1;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { pointer.live = 0; });
  addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    swarmMaterial.uniforms.uWave.value.set((e.clientX / innerWidth * 2 - 1) * TAN * camera.aspect, (1 - e.clientY / innerHeight * 2) * TAN, 0);
  }, { passive: true });

  const probe = new Vector3();
  const outline = [[4.1, -0.75, 0], [-3.9, -0.9, 0], [0, 2.3, 0], [1.4, -0.3, 0], [-3.9, -0.4, 1.4], [-3.9, -0.4, -1.4]];
  const swimmer = { x: 0, y: 0, face: -0.42, aim: -0.42, pitch: 0, seen: false };
  const swim = (at, dt, t) => {
    const { w, h } = world;
    const keys = stacked ? paths.tall : height < 512 ? paths.low : paths.wide;
    const [, px, py, size] = [0, 1, 2, 3].map((field) => along(keys, at, field));
    const working = ease(at, 8.9, 9.4) * (1 - ease(at, 11.3, 11.7));
    const side = mix(1, Math.cos(across * Math.PI), working);
    const hop = working * Math.sin(across * Math.PI) ** 2 * (stacked ? 0.03 : 0.42);
    const x = w * px * side;
    const y = h * (py + hop);
    if (!swimmer.seen) Object.assign(swimmer, { x, y, seen: true });
    const vx = (x - swimmer.x) / Math.max(dt, 0.001);
    const vy = (y - swimmer.y) / Math.max(dt, 0.001);
    swimmer.x = x;
    swimmer.y = y;
    if (at < 0.25 || at > 15) swimmer.aim = -0.42;
    else if (Math.abs(vx) > 0.35) swimmer.aim = vx > 0 ? -0.42 : -2.72;
    swimmer.face += (swimmer.aim - swimmer.face) * (1 - Math.exp(-dt * 4));
    const climb = clamp(Math.atan2(vy, Math.abs(vx) + 2.5), -0.7, 0.7);
    swimmer.pitch += (climb - swimmer.pitch) * (1 - Math.exp(-dt * 3));
    const pull = dive * dive * dive;
    const scale = Math.min((w * size) / 8.6, stacked ? 2 : 1.3);
    pet.position.set(x + Math.sin(t * 0.43) * scale * 0.22, y + Math.sin(t * 0.8) * scale * 0.2, 0);
    pet.scale.setScalar(mix(scale, Math.max(scale, 0.9), pull));
    pet.rotation.set(0.14 + pointer.y * 0.16, swimmer.face + Math.sin(t * 0.3) * 0.14 + pointer.x * 0.25, swimmer.pitch + Math.sin(t * 0.8 + 1.2) * 0.05);
    const full = clamp(scale / (small ? 0.5 : 1.15), 0.14, 1);
    petGeometry.setDrawRange(0, Math.floor(petCount * Math.pow(full, 1.3)));
    petHush.value = hushed.hush * 0.3 * (1 - dive);
    glow += (wantGlow - glow) * 0.1;
    const breathe = 0.86 + Math.sin(t * 1.4) * 0.14;
    dolphinLines.material.uniforms.uOpacity.value = 0.55 * breathe + glow * 0.45;
    dolphinStars.material.uniforms.uSize.value = (1.45 + glow * 0.7) * Math.max(0.34, full);
  };
  const door = (open) => {
    if (!open) return onDoor(null);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    pet.updateMatrixWorld();
    outline.forEach((s) => {
      probe.set(s[0], s[1], s[2]).applyMatrix4(pet.matrixWorld).project(camera);
      const x = (probe.x * 0.5 + 0.5) * width;
      const y = (0.5 - probe.y * 0.5) * height;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    });
    swarmMaterial.uniforms.uBerth.value = [(x0 + x1) / width - 1, 1 - (y0 + y1) / height, (x1 - x0) / width, (y1 - y0) / height];
    onDoor({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  };

  let across = slide();
  let glow = 0;
  let last = 0;
  let slow = 0;
  let measured = 0;
  let running = true;
  let wantGlow = 0;
  let coast = 0;
  let dive = 0;
  let diving = false;
  let arrived = null;

  const frame = (now) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const raw = last ? (now - last) / 1000 : 0.016;
    last = now;
    const dt = Math.min(raw, 0.05);
    if (canvas.clientWidth !== width || canvas.clientHeight !== height) resize();
    if (!width) return;

    if (raw < 0.2) {
      slow += raw;
      measured += 1;
      if (measured === 90) {
        if (slow / measured > 0.026 && ratio > 1) {
          ratio = Math.max(1, ratio * 0.72);
          resize();
        }
        slow = 0;
        measured = 0;
      }
    }

    time.value += dt;
    const t = time.value;
    const { at, speed: velocity } = step(raw);
    across += (slide() - across) * (1 - Math.exp(-raw * 12));
    if (Math.abs(slide() - across) < 0.0004) across = slide();

    const [from, to, k] = route(at, across);
    const voyage = at * 0.65;
    const sway = Math.sin(at * 1.15);
    if (diving) dive = Math.min(1, dive + dt / 1.05);
    const speed = Math.min(1, Math.abs(velocity) * 0.42 + dive);
    warp.value = speed * speed * (3 - 2 * speed);
    voyaged.value = voyage + dive * dive * 2.4;
    stroke.value += dt * (1.5 + speed * 9);
    shower(dt, speed);
    coast += dt * 0.7;
    const u = swarmMaterial.uniforms;
    if (swarm.attributes.aFrom !== shapes[from] || swarm.attributes.aTo !== shapes[to]) {
      swarm.setAttribute("aFrom", shapes[from]);
      swarm.setAttribute("aTo", shapes[to]);
    }
    u.uKindFrom.value = from;
    u.uKindTo.value = to;
    u.uMix.value = k;
    u.uStyle.value = from === 0 || from === 10 ? 0 : from === 1 || from === 2 ? 1 : from === 9 || (from >= 3 && to <= 6) ? 2 : 3;
    u.uDive.value = dive;
    pointer.press += ((stacked ? 0 : pointer.live) - pointer.press) * 0.08;
    u.uPointer.value.set(pointer.tx * 2 * TAN * camera.aspect, -pointer.ty * 2 * TAN, pointer.press);
    if (u.uWave.value.z < 1.2) u.uWave.value.z += dt * 0.85;
    cursor.value.set(pointer.live ? pointer.tx * 2 : 9, pointer.live ? -pointer.ty * 2 : 9);
    u.uMain.value.lerpVectors(stops[from].main, stops[to].main, k);
    u.uAccent.value.lerpVectors(stops[from].accent, stops[to].accent, k);

    const a = layout(from, at);
    const b = layout(to, at);
    const turnA = stops[from].turn(t);
    const turnB = stops[to].turn(t);
    pointer.x += (pointer.tx - pointer.x) * 0.05;
    pointer.y += (pointer.ty - pointer.y) * 0.05;
    const near = (s) => clamp(1 - (1 - ((from === s ? 1 - k : 0) + (to === s ? k : 0))) * 2.4);
    const steady = 1 - near(1);
    const arc = Math.sin(Math.PI * k);
    const flip = from >= WORKS && to <= WORKS + 3 && from !== to ? 1 : 0;
    const free = steady * (1 - arc);
    rig.position.set(
      mix(a[0], b[0], k) ,
      mix(a[1], b[1], k) + sway * 0.12 * free,
      -arc * (flip ? 3.2 : 1.5) + ((from > LAST ? 1 - k : 0) + (to > LAST ? k : 0)) * (stacked ? 0 : 2.2)
    );
    rig.scale.setScalar(mix(a[2], b[2], k));
    rig.rotation.set(
      mix(turnA[0], turnB[0], k) + pointer.y * 0.16 * steady + sway * 0.08 * free,
      mix(turnA[1], turnB[1], k) + pointer.x * 0.3 * steady + sway * 0.4 * free + (flip ? arc * 0.9 : 0),
      0
    );
    swim(at, dt, t);
    const pull = dive * dive * dive;
    camera.position.x = mix(pointer.x * 0.5, pet.position.x, pull);
    camera.position.y = mix(-pointer.y * 0.35, pet.position.y, pull);
    camera.position.z = DISTANCE - pull * (DISTANCE - 1.2);
    camera.rotation.z = Math.sin(at * 0.7) * 0.035 + pull * 0.6;
    const lens = FOV + dive * 24;
    if (Math.abs(camera.fov - lens) > 0.02) {
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
    field.material.uniforms.uTravel.value = at * 12 + coast + dive * dive * 40;
    streakLines.visible = warp.value > 0.01;
    backdrop.material.uniforms.uShift.value = voyage;
    backdrop.material.uniforms.uSignal.value = Math.max(near(1), near(7));

    axis.value.set(hushed.x, hushed.y);
    edge.value.set(hushed.w, hushed.h);
    hush.value = hushed.hush * (1 - dive);

    props.forEach(([stop, object]) => {
      const w = near(stop);
      object.visible = w > 0.01;
      object.material.uniforms.uOpacity.value = w * object.userData.opacity;
      object.material.uniforms.uReveal.value = w;
    });

    rig.updateMatrixWorld();
    camera.updateMatrixWorld();
    paint(pin);
    door(!diving);
    renderer.render(scene, camera);
    if (dive >= 1 && arrived) {
      arrived();
      arrived = null;
    }
  };

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    running = false;
    onDoor(null);
    onLost();
  });
  document.addEventListener("visibilitychange", () => { last = 0; });

  resize();
  requestAnimationFrame(frame);
  return {
    spell: () => spell(words()),
    hover: (on) => { wantGlow = on ? 1 : 0; },
    enter: (done) => {
      diving = true;
      arrived = done;
    },
    surface: () => {
      diving = false;
      dive = 0;
    }
  };
};
