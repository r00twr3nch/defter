import { BufferAttribute, BufferGeometry } from "../../vendor/three.deniz.min.js";

export const FLOOR = -17;
export const DOOR = 4.4;

const builder = () => {
  const position = [];
  const normal = [];
  const face = [];
  const kind = [];
  const index = [];
  const quad = (points, n, w, h, id, seed) => {
    const base = position.length / 3;
    points.forEach((p, i) => {
      position.push(...p);
      normal.push(...n);
      face.push(i === 1 || i === 2 ? w : 0, i > 1 ? h : 0, seed);
      kind.push(id);
    });
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const box = ([cx, cy, cz], [w, h, d], turn, id, seed) => {
    const x = w / 2;
    const y = h / 2;
    const z = d / 2;
    const put = (p) => {
      const q = turn(p);
      return [q[0] + cx, q[1] + cy, q[2] + cz];
    };
    [
      [[[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], [0, 0, 1], w, h], [[[x, -y, -z], [-x, -y, -z], [-x, y, -z], [x, y, -z]], [0, 0, -1], w, h],
      [[[x, -y, z], [x, -y, -z], [x, y, -z], [x, y, z]], [1, 0, 0], d, h], [[[-x, -y, -z], [-x, -y, z], [-x, y, z], [-x, y, -z]], [-1, 0, 0], d, h],
      [[[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]], [0, 1, 0], w, d], [[[-x, -y, -z], [x, -y, -z], [x, -y, z], [-x, -y, z]], [0, -1, 0], w, d]
    ].forEach(([points, n, u, v], i) => quad(points.map(put), turn(n), u, v, i > 3 ? 1 : id, seed + i * 0.13));
  };
  const finish = () => {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
    geometry.setAttribute("normal", new BufferAttribute(new Float32Array(normal), 3));
    geometry.setAttribute("aFace", new BufferAttribute(new Float32Array(face), 3));
    geometry.setAttribute("aKind", new BufferAttribute(new Float32Array(kind), 1));
    geometry.setIndex(index);
    return geometry;
  };
  return { position, normal, face, kind, index, box, finish };
};

const spin = (yaw, lean = 0, roll = 0) => ([x, y, z]) => {
  const a = [x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll), z];
  const b = [a[0], a[1] * Math.cos(lean) - a[2] * Math.sin(lean), a[1] * Math.sin(lean) + a[2] * Math.cos(lean)];
  return [b[0] * Math.cos(yaw) + b[2] * Math.sin(yaw), b[1], -b[0] * Math.sin(yaw) + b[2] * Math.cos(yaw)];
};

export const city = (r, { arches, screens, wall }) => {
  const make = builder();
  for (let x = 26; x < wall - 5; x += 4.2) {
    [[-41, 5], [-49, 8], [-59, 12]].forEach(([z, spread], row) => {
      if (r() < 0.16) return;
      const w = 2.4 + r() * 2.6;
      const h = Math.min(14, 4 + Math.pow(r(), 0.8) * (7 + row * 3));
      const fallen = r() < 0.13;
      const at = [x + (r() - 0.5) * 3, FLOOR + h / 2 - 0.6, z - r() * spread];
      make.box(at, [w, h, 2.2 + r() * 2], fallen ? spin(r() * 3, (r() - 0.5) * 0.5, (r() - 0.5) * 0.7) : spin((r() - 0.5) * 0.35, (r() - 0.5) * 0.06, (r() - 0.5) * 0.06), 0, r() * 90 + 1);
      if (!fallen && r() < 0.5) make.box([at[0], FLOOR + h - 0.6 + 0.5, at[2]], [w * 0.5, 1.4, 1.2], spin(r() * 0.4), 1, r() * 90);
    });
  }
  for (let i = 0; i < 90; i++) {
    const s = 0.25 + Math.pow(r(), 3) * 1.5;
    make.box([28 + r() * (wall - 34), FLOOR + s * 0.25, r() < 0.4 ? -13 - r() * 9 : -33 - r() * 8], [s * (1 + r()), s * 0.8, s], spin(r() * 3, (r() - 0.5) * 0.8, (r() - 0.5) * 0.8), r() < 0.25 ? 0 : 1, r() * 90);
  }
  arches.forEach(([x, z, radius, yaw]) => {
    const spring = -12.5;
    const place = spin(yaw);
    [-1, 1].forEach((s) => {
      const blocks = 4;
      const tall = (spring - FLOOR + 0.8) / blocks;
      for (let i = 0; i < blocks; i++) {
        const o = place([0, 0, s * (radius + 0.7)]);
        make.box([x + o[0], FLOOR - 0.6 + tall * (i + 0.5), z + o[2]], [1.7 + (i ? 0 : 0.4), tall * 0.97, 1.5 + (i ? 0 : 0.4)], spin(yaw + (r() - 0.5) * 0.05), 1, r() * 90);
      }
    });
    const stones = 17;
    for (let i = 0; i < stones; i++) {
      const a = ((i + 0.5) / stones) * Math.PI;
      const o = place([0, 0, Math.cos(a) * (radius + 0.7)]);
      make.box([x + o[0], spring + Math.sin(a) * (radius + 0.7) * 0.86, z + o[2]], [1.6, 1.5 + (i === 8 ? 0.5 : 0), (Math.PI * (radius + 0.7)) / stones * 0.95], (p) => place(spin(0, Math.PI / 2 - a)(p)), 1, r() * 90);
    }
  });
  screens.forEach(([x, y, z, w, h]) => {
    [[0, h / 2 + 0.24, w + 0.9, 0.44], [0, -h / 2 - 0.24, w + 0.9, 0.44], [-w / 2 - 0.24, 0, 0.44, h], [w / 2 + 0.24, 0, 0.44, h]].forEach(([ox, oy, sw, sh]) => make.box([x + ox, y + oy, z - 0.1], [sw, sh, 0.7], spin(0), 1, r() * 90));
    make.box([x, y, z - 0.7], [w + 0.7, h + 0.7, 0.8], spin(0), 0, r() * 90);
    [-1, 1].forEach((s) => make.box([x + s * w * 0.33, (FLOOR + y - h / 2) / 2 - 0.4, z - 0.7], [0.8, y - h / 2 - FLOOR + 0.8, 0.8], spin(0), 1, r() * 90));
  });
  return make.finish();
};

export const ground = (from, to) => {
  const make = builder();
  const cols = 90;
  const rows = 40;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const x = from + ((to - from) * i) / cols;
    const z = -95 + (107 * j) / rows;
    const y = FLOOR + Math.sin(x * 0.23 + z * 0.11) * 0.3 + Math.sin(z * 0.37 - x * 0.07) * 0.22 + Math.max(0, z + 6) * 0.16;
    make.position.push(x, y, z);
    make.normal.push(0, 1, 0);
    make.face.push(x, z, 0);
    make.kind.push(2);
    if (i && j) {
      const a = j * (cols + 1) + i;
      make.index.push(a - cols - 2, a - 1, a, a - cols - 2, a, a - cols - 1);
    }
  }
  return make.finish();
};

export const barrier = (x, y, z) => {
  const make = builder();
  const spokes = 96;
  const rings = 26;
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= spokes; j++) {
    const a = (j / spokes) * Math.PI * 2;
    const q = i < 2 ? DOOR : DOOR + Math.pow((i - 1) / (rings - 1), 1.7) * 60;
    const up = Math.min(-2.6 - Math.abs(Math.sin(a * 9)) * 0.7, y + Math.sin(a) * q);
    const deep = i === 0 ? 2.2 : 0;
    make.position.push(x + deep, up, z + Math.cos(a) * q);
    make.normal.push(...(i < 2 && i === 0 ? [0, -Math.sin(a), -Math.cos(a)] : [-1, 0, 0]));
    make.face.push(Math.cos(a) * q, Math.sin(a) * q, 0);
    make.kind.push(3);
    if (i && j) {
      const k = i * (spokes + 1) + j;
      make.index.push(k - spokes - 2, k - 1, k, k - spokes - 2, k, k - spokes - 1);
    }
  }
  return make.finish();
};

export const leaf = (side) => {
  const make = builder();
  const spokes = 48;
  const rings = 20;
  const radius = DOOR + 0.12;
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= spokes; j++) {
    const a = -Math.PI / 2 + (j / spokes) * Math.PI;
    const q = (i / rings) * radius;
    make.position.push(0, Math.sin(a) * q, Math.cos(a) * q * side);
    make.normal.push(-1, 0, 0);
    make.face.push(Math.cos(a) * q * side, Math.sin(a) * q, 0);
    make.kind.push(4);
    if (i && j) {
      const k = i * (spokes + 1) + j;
      make.index.push(k - spokes - 2, k - 1, k, k - spokes - 2, k, k - spokes - 1);
    }
  }
  make.box([0.45, 0, side * 0.02], [0.9, radius * 2, 0.04], spin(0), 1, 3);
  return make.finish();
};
