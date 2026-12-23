import { BufferAttribute, BufferGeometry } from "../../vendor/three.deniz.min.js";

const curve = (points) => {
  const slope = points.map((p, i) => {
    if (i === 0 || i === points.length - 1) return 0;
    const a = (p[1] - points[i - 1][1]) / (p[0] - points[i - 1][0]);
    const b = (points[i + 1][1] - p[1]) / (points[i + 1][0] - p[0]);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (x) => {
    let i = 0;
    while (i < points.length - 2 && x > points[i + 1][0]) i++;
    const span = points[i + 1][0] - points[i][0];
    const t = Math.min(1, Math.max(0, (x - points[i][0]) / span));
    const u = t * t;
    const c = u * t;
    return (2 * c - 3 * u + 1) * points[i][1] + (c - 2 * u + t) * span * slope[i] + (3 * u - 2 * c) * points[i + 1][1] + (c - u) * span * slope[i + 1];
  };
};

const top = curve([[0, 0.001], [0.008, 0.009], [0.03, 0.0125], [0.066, 0.0165], [0.082, 0.029], [0.105, 0.05], [0.14, 0.066], [0.2, 0.08], [0.33, 0.097], [0.47, 0.092], [0.62, 0.066], [0.76, 0.042], [0.88, 0.026], [0.95, 0.013], [1, 0.004]]);
const bottom = curve([[0, -0.004], [0.008, -0.013], [0.03, -0.0165], [0.066, -0.021], [0.1, -0.031], [0.15, -0.05], [0.22, -0.074], [0.33, -0.094], [0.46, -0.09], [0.62, -0.062], [0.76, -0.038], [0.88, -0.022], [0.95, -0.01], [1, -0.003]]);
const girth = curve([[0, 0.003], [0.008, 0.0105], [0.03, 0.0145], [0.066, 0.0195], [0.09, 0.034], [0.13, 0.054], [0.2, 0.075], [0.33, 0.088], [0.47, 0.079], [0.62, 0.052], [0.76, 0.029], [0.88, 0.015], [0.95, 0.009], [1, 0.003]]);

const shell = (position, normal, part, index, rows, cols, at, id, wrap) => {
  const base = position.length / 3;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    position.push(...at(i / rows, j / cols));
    part.push(id);
  }
  const grid = (i, j) => base + i * (cols + 1) + (wrap ? (j + cols) % cols : Math.min(cols, Math.max(0, j)));
  const read = (k) => [position[k * 3], position[k * 3 + 1], position[k * 3 + 2]];
  const seam = base;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const a = read(grid(Math.max(0, i - 1), j));
    const b = read(grid(Math.min(rows, i + 1), j));
    const c = read(grid(i, j - 1));
    const d = read(grid(i, j + 1));
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n) || 1;
    normal.push(n[0] / len, n[1] / len, n[2] / len);
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = seam + i * (cols + 1) + j;
    const b = a + cols + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
};

export const dolphin = () => {
  const position = [];
  const normal = [];
  const part = [];
  const index = [];
  const power = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

  shell(position, normal, part, index, 190, 56, (u, v) => {
    const s = u < 0.3 ? Math.pow(u / 0.3, 1.5) * 0.16 : 0.16 + ((u - 0.3) / 0.7) * 0.84;
    const a = v * Math.PI * 2;
    const c = Math.cos(a);
    const up = top(s);
    const low = bottom(s);
    const mid = (up + low) / 2;
    const y = mid + power(c, 0.95) * (up - low) / 2;
    const keel = 1 - 0.14 * Math.max(0, c) * Math.min(1, s * 4);
    return [s, y, power(Math.sin(a), 0.95) * girth(s) * keel];
  }, 0, true);

  const foil = (v) => {
    const front = v < 0.5;
    const u = front ? 1 - v * 2 : v * 2 - 1;
    const c = u * u * (3 - 2 * u);
    const thick = 2.6 * Math.sqrt(Math.max(0, c)) * Math.pow(1 - c, 1.15);
    return [c, front ? thick : -thick];
  };
  const flare = (h) => 1 + 2.2 * Math.pow(Math.max(0, 1 - h * 6), 2);

  shell(position, normal, part, index, 34, 40, (h, v) => {
    const [c, t] = foil(v);
    const lead = 0.385 + 0.128 * Math.pow(h, 1.12) + 0.024 * h * h * h;
    const chord = 0.142 * Math.pow(1 - h, 0.72) * (1 - 0.32 * Math.sin(Math.PI * Math.min(1, h * 1.1)) ) + 0.004;
    const s = lead + c * chord;
    const root = top(s) - 0.012;
    const rise = h * 0.102;
    return [s, root * (1 - h) + (top(0.45) - 0.012) * h + rise, t * 0.0075 * (1 - h * 0.75) * flare(h)];
  }, 1, false);

  [1, -1].forEach((side) => shell(position, normal, part, index, 34, 40, (h, w) => {
    const v = side > 0 ? 1 - w : w;
    const [c, t] = foil(v);
    const lead = 0.2 + 0.088 * Math.pow(h, 1.25) + 0.03 * h * h * h;
    const chord = 0.062 * Math.pow(1 - h, 0.55) * (1 - 0.12 * h) + 0.003;
    const out = 0.052 + h * 0.086;
    const drop = -0.044 - h * 0.074 - 0.014 * Math.sin(h * Math.PI);
    return [lead + c * chord, drop + t * 0.0065 * (1 - h * 0.7) * flare(h) * 0.8, side * (out + t * 0.004)];
  }, 2, false));

  [1, -1].forEach((side) => shell(position, normal, part, index, 40, 40, (h, w) => {
    const v = side > 0 ? 1 - w : w;
    const [c, t] = foil(v);
    const lead = 0.922 + 0.07 * Math.pow(h, 1.35) + 0.018 * h * h * h;
    const notch = 0.012 * Math.max(0, 1 - h * 5);
    const chord = (0.072 + 0.02 * Math.sin(Math.PI * Math.min(1, h * 1.8))) * Math.pow(1 - h, 0.62) - notch + 0.003;
    return [lead + c * chord, 0.002 + t * 0.006 * (1 - h * 0.75) * (1 + 0.5 * Math.max(0, 1 - h * 6)) + 0.006 * h * h, side * h * 0.132];
  }, 3, false));

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 1));
  geometry.setIndex(index);
  return geometry;
};

export const smooth = curve;
