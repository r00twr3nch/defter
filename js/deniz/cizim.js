export const NODES = 17;
export const LINKS = 12;

const noise = `
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= 0.5; }
    return v;
  }
`;

const waves = `
  uniform float uTime;
  uniform vec4 uSplash[2];
  vec3 wave(vec2 p, vec2 d, float k, float a, float w) {
    float f = dot(d, p) * k + uTime * w;
    float e = a * exp(sin(f) - 1.0);
    float g = e * cos(f) * k;
    return vec3(e, d * g);
  }
  vec3 swell(vec2 p) {
    vec3 h = wave(p, vec2(0.28, 0.96), 0.55, 0.2, 0.85);
    h += wave(p, vec2(-0.62, 0.784), 0.95, 0.12, 1.15);
    h += wave(p + h.yz * 0.4, vec2(0.86, 0.51), 1.7, 0.062, 1.6);
    h += wave(p + h.yz * 0.4, vec2(-0.2, 0.98), 2.9, 0.034, 2.1);
    h += wave(p - h.yz * 0.3, vec2(0.97, -0.24), 4.7, 0.017, 2.7);
    h.x -= 0.17;
    for (int i = 0; i < 2; i++) {
      vec2 q = p - uSplash[i].xy;
      float d = length(q) + 0.001;
      float age = uSplash[i].z;
      float ring = d - age * 1.9 - 0.25;
      float amp = uSplash[i].w * 0.2 * exp(-ring * ring * 1.6) / (1.0 + age * 0.9);
      h.x += amp * cos(ring * 5.0);
      h.yz += q / d * amp * -5.0 * sin(ring * 5.0);
    }
    return h;
  }
`;

const air = `
  vec3 heaven(vec3 d) {
    float y = max(d.y, 0.0);
    vec3 c = mix(vec3(0.019, 0.034, 0.082), vec3(0.0035, 0.006, 0.019), pow(smoothstep(0.0, 0.62, y), 0.6));
    vec3 l = normalize(vec3(-0.62, 0.13, -0.78));
    float m = max(dot(normalize(vec3(d.x, y, d.z)), l), 0.0);
    c += vec3(0.075, 0.115, 0.215) * pow(m, 7.0) * exp(-y * 3.2);
    c += vec3(0.2, 0.25, 0.36) * pow(m, 60.0) * exp(-y * 5.0) * 0.8;
    c += vec3(0.09, 0.055, 0.02) * exp(-y * 16.0) * pow(max(dot(normalize(vec3(d.x, 0.0, d.z) + 0.0001), normalize(vec3(-0.2, 0.0, -1.0))), 0.0), 12.0);
    return c;
  }
`;

const thread = `
  uniform vec3 uThread[${LINKS + 1}];
  uniform float uHeat;
  vec3 nearest(vec3 p) {
    vec3 best = uThread[0];
    float far = 1e9;
    for (int i = 0; i < ${LINKS}; i++) {
      vec3 a = uThread[i];
      vec3 b = uThread[i + 1] - a;
      vec3 q = a + b * clamp(dot(p - a, b) / max(dot(b, b), 0.0001), 0.0, 1.0);
      float d = dot(p - q, p - q);
      if (d < far) { far = d; best = q; }
    }
    return best;
  }
`;

export const skyVertex = `
  varying vec3 vRay;
  uniform mat4 uUnproject;
  void main() {
    vec4 a = uUnproject * vec4(position.xy, 1.0, 1.0);
    vRay = a.xyz / a.w - cameraPosition;
    gl_Position = vec4(position.xy, 0.999999, 1.0);
  }
`;

export const skyFragment = `
  varying vec3 vRay;
  uniform float uTime;
  ${noise}
  ${air}
  float stars(vec3 d, float scale, float keep) {
    vec2 p = vec2(atan(d.x, -d.z), asin(clamp(d.y, -1.0, 1.0))) * scale;
    vec2 i = floor(p);
    vec2 f = fract(p) - 0.5;
    float h = hash(i + scale);
    vec2 o = (vec2(hash(i + 7.0), hash(i + 13.0)) - 0.5) * 0.7;
    float r = length((f - o) * vec2(cos(asin(clamp(d.y, -1.0, 1.0))), 1.0));
    float s = step(keep, h) * pow((h - keep) / (1.0 - keep), 3.0);
    return s * smoothstep(0.13, 0.0, r) * (0.75 + 0.25 * sin(uTime * (1.0 + h * 3.0) + h * 90.0));
  }
  void main() {
    vec3 d = normalize(vRay);
    vec3 c = heaven(d);
    vec2 q = d.xz / (max(d.y, 0.0) + 0.16);
    float cloud = smoothstep(0.42, 0.82, fbm(q * 0.75 + vec2(uTime * 0.004, 3.0)));
    float low = smoothstep(0.5, 0.02, d.y);
    vec3 lit = heaven(normalize(d + vec3(-0.12, 0.05, -0.15)));
    c = mix(c, c * 0.5 + lit * 0.85, cloud * low * 0.75);
    float band = exp(-pow((d.y - 0.42 - d.x * 0.5) * 2.7, 2.0));
    c += vec3(0.016, 0.02, 0.038) * band * (0.3 + fbm(q * 3.0) * 1.1);
    float s = stars(d, 46.0, 0.74) * 1.5 + stars(d, 92.0, 0.7) * 0.6 + stars(d, 21.0, 0.86) * 3.2;
    c += vec3(0.8, 0.88, 1.0) * s * (1.0 - cloud * low * 0.85) * smoothstep(0.0, 0.16, d.y);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const seaVertex = `
  varying vec3 vPos;
  ${waves}
  void main() {
    vec3 p = position;
    p.xz += floor(cameraPosition.xz * 4.0) / 4.0;
    float r = length(p.xz - cameraPosition.xz);
    p.y = swell(p.xz).x / (1.0 + r * r / 9000.0);
    vPos = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const seaFragment = `
  varying vec3 vPos;
  uniform sampler2D uMirror;
  uniform vec2 uView;
  ${noise}
  ${waves}
  ${air}
  ${thread}
  vec2 ripple(vec2 p) {
    float e = 0.04;
    vec2 t = vec2(uTime * 0.22, uTime * 0.16);
    float a = noise(p * 5.0 + t * 3.0) * 0.55 + noise(p * 11.0 - t * 4.0) * 0.3 + noise(p * 23.0 + t * 7.0) * 0.15;
    vec2 x = p + vec2(e, 0.0);
    vec2 y = p + vec2(0.0, e);
    float b = noise(x * 5.0 + t * 3.0) * 0.55 + noise(x * 11.0 - t * 4.0) * 0.3 + noise(x * 23.0 + t * 7.0) * 0.15;
    float c = noise(y * 5.0 + t * 3.0) * 0.55 + noise(y * 11.0 - t * 4.0) * 0.3 + noise(y * 23.0 + t * 7.0) * 0.15;
    return vec2(b - a, c - a) / e;
  }
  void main() {
    vec3 toEye = cameraPosition - vPos;
    float dist = length(toEye);
    vec3 v = toEye / dist;
    vec3 h = swell(vPos.xz);
    vec2 fine = ripple(vPos.xz) * 0.085 / (1.0 + dist * 0.045);
    vec2 slope = h.yz / (1.0 + dist * dist / 5000.0) + fine;
    vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 near = nearest(vPos);
    vec3 way = near - vPos;
    float d2 = dot(way, way);
    vec3 gold = vec3(1.0, 0.56, 0.17) * uHeat;
    vec3 c;
    if (cameraPosition.y > h.x) {
      float nv = max(dot(n, v), 0.02);
      float f = 0.02 + 0.98 * pow(1.0 - nv, 5.0);
      f = mix(f, 0.45, smoothstep(30.0, 160.0, dist) * 0.55);
      vec3 r = reflect(-v, n);
      r.y = abs(r.y);
      vec3 back = heaven(r) * 1.35;
      vec2 uv = gl_FragCoord.xy / uView + vec2(n.x, n.z) * vec2(0.1, 0.16) / (0.5 + dist * 0.1);
      vec4 m = texture2D(uMirror, uv);
      back = back * (1.0 - m.a) + m.rgb;
      vec3 deep = vec3(0.0018, 0.0065, 0.016) + vec3(0.004, 0.017, 0.026) * smoothstep(-0.1, 0.26, h.x);
      deep += gold * 0.3 / (1.0 + d2 * 5.0) * vec3(0.55, 0.8, 0.9);
      c = mix(deep, back, f);
      vec3 l = normalize(way + vec3(0.0, 0.12, 0.0));
      float spec = pow(max(dot(n, normalize(l + v)), 0.0), 90.0);
      c += gold * spec * 1.6 / (0.25 + d2 * 0.35);
      vec3 moon = normalize(vec3(-0.62, 0.2, -0.78));
      c += vec3(0.55, 0.7, 1.0) * pow(max(dot(n, normalize(moon + v)), 0.0), 420.0) * 1.1;
      float foam = 0.0;
      for (int i = 0; i < 2; i++) {
        vec2 q = vPos.xz - uSplash[i].xy;
        float age = uSplash[i].z;
        float d = length(q);
        float disc = smoothstep(0.55 + age * 1.3, 0.0, d) * uSplash[i].w / (1.0 + age * 0.55);
        float lace = 1.0 - abs(noise(q * 5.5 + age * 0.6) * 2.0 - 1.0);
        lace *= 1.0 - abs(noise(q * 12.0 - age * 0.4) * 2.0 - 1.0);
        foam += disc * smoothstep(0.62 - disc * 0.62, 0.98 - disc * 0.35, lace + 0.12);
      }
      vec3 light = vec3(0.1, 0.14, 0.23) + gold * 0.55 / (0.5 + d2);
      c = mix(c, light, clamp(foam, 0.0, 0.92));
      vec3 far = heaven(normalize(vec3(-v.x, 0.012, -v.z)));
      c = mix(c, far, 1.0 - exp(-max(0.0, dist - 14.0) * 0.012));
    } else {
      vec3 m = -n;
      vec3 r = refract(-v, m, 1.33);
      vec3 deep = vec3(0.002, 0.016, 0.032);
      float glint = pow(noise(vPos.xz * 3.2 + n.xz * 5.0 + uTime * 0.3), 3.0);
      c = deep + vec3(0.02, 0.08, 0.11) * glint;
      if (dot(r, r) > 0.0) {
        float f = 1.0 - pow(1.0 - max(dot(m, v), 0.0), 3.0);
        c = mix(c, heaven(normalize(vec3(r.x, abs(r.y), r.z))) * 3.0 + vec3(0.03, 0.1, 0.15) * (0.6 + glint), f);
      }
      c += gold * 0.5 / (0.6 + d2 * 1.4) * (0.5 + glint);
      for (int i = 0; i < 2; i++) {
        vec2 q = vPos.xz - uSplash[i].xy;
        c += vec3(0.09, 0.16, 0.2) * uSplash[i].w * smoothstep(1.3 + uSplash[i].z, 0.0, length(q)) * noise(q * 7.0 + uTime) / (1.0 + uSplash[i].z * 0.4);
      }
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const bodyVertex = `
  attribute float aPart;
  uniform vec3 uSpine[${NODES}];
  uniform vec3 uUp[${NODES}];
  uniform float uSize;
  uniform float uFlip;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vLocal;
  varying float vPart;
  vec3 spine(float s) {
    float x = clamp(s, 0.0, 0.9999) * ${NODES - 1}.0;
    int i = int(x);
    float t = x - float(i);
    vec3 p1 = uSpine[i];
    vec3 p2 = uSpine[i + 1];
    vec3 p0 = i > 0 ? uSpine[i - 1] : p1 * 2.0 - p2;
    vec3 p3 = i < ${NODES - 2} ? uSpine[i + 2] : p2 * 2.0 - p1;
    return 0.5 * (2.0 * p1 + (p2 - p0) * t + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t * t + (3.0 * p1 - p0 - 3.0 * p2 + p3) * t * t * t);
  }
  void main() {
    float s = clamp(position.x, 0.0, 0.999);
    vec3 a = spine(s - 0.01 < 0.0 ? 0.0 : s - 0.01);
    vec3 b = spine(s + 0.01 > 1.0 ? 1.0 : s + 0.01);
    vec3 back = normalize(b - a);
    float x = s * ${NODES - 1}.0;
    int i = int(x);
    vec3 up = mix(uUp[i], uUp[i + 1], x - float(i));
    up = normalize(up - back * dot(up, back));
    vec3 side = cross(up, back);
    vec3 p = spine(s) + back * (position.x - s) * uSize + (up * position.y + side * position.z) * uSize;
    vNormal = back * normal.x + up * normal.y + side * normal.z;
    vLocal = position;
    vPart = aPart;
    vPos = p;
    p.y *= uFlip;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const bodyFragment = `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vLocal;
  varying float vPart;
  uniform float uFlip;
  uniform float uGlow;
  uniform vec3 uMarks[5];
  uniform vec3 uLamp;
  uniform vec3 uShine;
  ${noise}
  ${waves}
  ${air}
  ${thread}
  float ggx(vec3 n, vec3 v, vec3 l, float rough) {
    vec3 h = normalize(l + v);
    float a = rough * rough;
    float nh = max(dot(n, h), 0.0);
    float d = nh * nh * (a * a - 1.0) + 1.0;
    float nl = max(dot(n, l), 0.0);
    float f = 0.03 + 0.97 * pow(1.0 - max(dot(h, v), 0.0), 5.0);
    return a * a / (3.14159 * d * d) * nl * f * 0.6;
  }
  float ray(vec2 p, vec2 a, vec2 b) {
    vec2 d = b - a;
    return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0));
  }
  void main() {
    float level = uFlip < 0.0 ? 0.0 : swell(vPos.xz).x;
    if (uFlip < 0.0 && vPos.y < -0.02) discard;
    float wet = smoothstep(0.06, -0.12, vPos.y - level);
    vec3 eye = cameraPosition;
    eye.y *= uFlip;
    vec3 v = normalize(eye - vPos);
    vec3 n = normalize(vNormal);
    if (dot(n, v) < 0.0 && vPart > 0.5) n = -n;
    float grain = noise(vLocal.xy * 260.0) * 0.5 + noise(vLocal.xy * vec2(60.0, 170.0)) * 0.5;
    float s = vLocal.x;
    float y = vLocal.y;
    float line = -0.012 + 0.03 * smoothstep(0.1, 0.3, s) - 0.042 * smoothstep(0.42, 0.72, s) + (noise(vec2(s * 22.0, 3.0)) - 0.5) * 0.012;
    float shade = vPart < 0.5 ? smoothstep(line - 0.028, line + 0.03, y) : 1.0;
    vec3 back = vec3(0.034, 0.044, 0.06);
    vec3 belly = vec3(0.33, 0.35, 0.38);
    vec3 flank = vec3(0.105, 0.122, 0.15);
    vec3 skin = mix(belly, flank, smoothstep(0.0, 0.55, shade));
    skin = mix(skin, back, smoothstep(0.045 - 0.02, 0.07, y) * step(vPart, 0.5) + (vPart > 0.5 ? 1.0 : 0.0));
    skin *= 0.88 + grain * 0.24;
    float eyeAt = 0.0;
    float gloss = 0.3;
    if (vPart < 0.5) {
      vec2 q = vec2(s - 0.142, (y + 0.004) * 1.25);
      float r = length(q);
      skin *= mix(0.32, 1.0, smoothstep(0.005, 0.018, r));
      eyeAt = smoothstep(0.0064, 0.0052, r);
      float mouth = -0.0035 - smoothstep(0.05, 0.125, s) * 0.012 + smoothstep(0.1, 0.128, s) * 0.007;
      float lip = smoothstep(0.0022, 0.0004, abs(y - mouth)) * smoothstep(0.13, 0.12, s) * smoothstep(0.004, 0.012, s);
      skin *= 1.0 - lip * 0.8;
      float hole = length(vec2((s - 0.152) * 0.8, vLocal.z)) ;
      skin *= mix(0.4, 1.0, step(0.0, -y) + (1.0 - step(0.0, -y)) * smoothstep(0.003, 0.007, hole));
    }
    skin = mix(skin, vec3(0.004), eyeAt);
    gloss = mix(gloss, 0.12, eyeAt);
    vec3 l = normalize(vec3(-0.5, 0.62, -0.6));
    vec3 cold = vec3(0.62, 0.8, 1.2);
    float wrap = max((dot(n, l) + 0.28) / 1.28, 0.0);
    vec3 c = skin * cold * wrap * 0.7;
    c += cold * ggx(n, v, l, gloss) * 3.2 + cold * ggx(n, v, l, 0.13) * 0.5;
    vec3 side = normalize(vec3(0.5, 0.35, 0.8));
    c += skin * vec3(0.12, 0.17, 0.27) * (0.42 + 0.4 * n.y);
    c += skin * vec3(0.1, 0.14, 0.22) * max(dot(n, side), 0.0);
    c += vec3(0.3, 0.4, 0.62) * ggx(n, v, side, gloss * 1.3) * 0.5;
    float rim = pow(1.0 - max(dot(n, v), 0.0), 4.0);
    c += heaven(vec3(reflect(-v, n).x, abs(reflect(-v, n).y), reflect(-v, n).z)) * (0.14 + rim * 3.4);
    vec3 near = nearest(vPos);
    vec3 way = near - vPos;
    float d2 = dot(way, way);
    vec3 g = way / sqrt(d2 + 0.0001);
    vec3 gold = vec3(1.0, 0.56, 0.17) * uHeat;
    float lamp = 1.0 / (0.7 + d2 * 0.42);
    c += skin * gold * max((dot(n, g) + 0.2) / 1.2, 0.0) * lamp * 1.9;
    c += gold * ggx(n, v, g, gloss * 1.15) * lamp * 1.5;
    if (wet > 0.0) {
      vec2 q = vPos.xz * 2.2 + n.xz * 0.4;
      float a = noise(q + uTime * 0.7);
      float b = noise(q * 1.7 - uTime * 0.55 + 4.0);
      float net = pow(1.0 - abs(a - b), 9.0);
      float day = exp((vPos.y - level) * 0.11);
      vec3 hide = skin * skin * 2.5 + skin * 0.16;
      vec3 under = hide * vec3(0.16, 0.62, 0.78) * (0.2 + 1.25 * max(n.y, 0.0) * (0.22 + net * 3.4)) * day;
      under += hide * vec3(0.05, 0.24, 0.36);
      under += vec3(0.1, 0.42, 0.52) * pow(max(n.y, 0.0), 5.0) * (0.12 + net * 0.9) * day * 0.5;
      under += vec3(0.05, 0.24, 0.32) * rim * 0.8 * day;
      under += hide * 1.6 * gold * max((dot(n, g) + 0.3) / 1.3, 0.0) * lamp * 0.95 + gold * ggx(n, v, g, 0.36) * lamp;
      vec3 beam = uLamp - vPos;
      float b2 = dot(beam, beam);
      vec3 bl = beam / sqrt(b2 + 0.0001);
      under += (hide + 0.012) * uShine * max((dot(n, bl) + 0.25) / 1.25, 0.0) * 9.0 / (4.0 + b2);
      under += uShine * (ggx(n, v, bl, 0.36) * 2.0 + rim * 0.12) * 9.0 / (4.0 + b2);
      c = mix(c, under, wet);
    }
    if (vPart < 0.5) {
      vec2 p = vec2(s, y);
      float glow = 0.0;
      float links = 1.0;
      for (int i = 0; i < 5; i++) {
        float r = length(p - uMarks[i].xy);
        glow += smoothstep(0.0038, 0.0016, r) * 3.0 + 0.0000045 / (r * r + 0.000006);
      }
      links = min(ray(p, uMarks[0].xy, uMarks[1].xy), min(ray(p, uMarks[1].xy, uMarks[2].xy), min(ray(p, uMarks[2].xy, uMarks[3].xy), min(ray(p, uMarks[3].xy, uMarks[4].xy), ray(p, uMarks[4].xy, uMarks[1].xy)))));
      glow += smoothstep(0.0011, 0.0003, links) * 0.5;
      c += vec3(1.0, 0.68, 0.3) * glow * uGlow;
    }
    gl_FragColor = vec4(c, 1.0);
  }
`;

const veil = `
  uniform sampler2D uDepth;
  uniform vec2 uView;
  uniform vec2 uRange;
  uniform float uSolid;
  uniform float uSunk;
  varying float vFar;
  float open() {
    float z = texture2D(uDepth, gl_FragCoord.xy / uView).r;
    float d = uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x));
    return mix(1.0, smoothstep(-0.02, 0.12, d - vFar + 0.05), uSolid) * mix(1.0, exp(-vFar * 0.045), uSunk);
  }
`;

export const threadVertex = `
  attribute vec3 aNext;
  attribute vec2 aSide;
  uniform vec2 uView;
  uniform float uFlip;
  uniform float uThick;
  varying float vFar;
  varying vec2 vUv;
  varying float vY;
  ${waves}
  vec3 lift(vec3 p) {
    float near = 1.0 - smoothstep(0.0, 0.5, abs(p.y));
    float r = length(p.xz - cameraPosition.xz);
    p.y += swell(p.xz).x * near / (1.0 + r * r / 9000.0) + near * 0.03;
    p.x += sin(p.z * 0.9 + uTime * 0.7) * 0.05;
    return p;
  }
  void main() {
    vec3 p = lift(position);
    vec3 q = lift(aNext);
    vY = p.y;
    p.y *= uFlip;
    q.y *= uFlip;
    vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vec4 b = projectionMatrix * viewMatrix * vec4(q, 1.0);
    vec2 aspect = vec2(uView.x / uView.y, 1.0);
    vec2 d = (b.xy / max(b.w, 0.05) - a.xy / max(a.w, 0.05)) * aspect;
    d = d / max(length(d), 0.00001);
    float width = max(uThick * projectionMatrix[1][1] / max(a.w, 0.3), 5.0 / uView.y);
    a.xy += vec2(-d.y, d.x) / aspect * width * aSide.x * a.w;
    vFar = a.w;
    vUv = vec2(aSide.x, aSide.y);
    gl_Position = a.w < 0.12 || b.w < 0.12 ? vec4(2.0, 2.0, 2.0, 1.0) : a;
  }
`;

export const threadFragment = `
  varying vec2 vUv;
  varying float vY;
  uniform float uTime;
  uniform float uHeat;
  uniform float uFlip;
  uniform vec2 uReach;
  ${veil}
  void main() {
    if (uFlip < 0.0 && vY < 0.0) discard;
    float r = abs(vUv.x);
    float core = smoothstep(0.24, 0.05, r);
    float halo = pow(max(0.0, 1.0 - r), 3.0) * 0.3;
    float run = pow(0.5 + 0.5 * sin(vUv.y * 0.9 - uTime * 2.4), 12.0);
    float seen = smoothstep(uReach.x, uReach.x + 2.0, vUv.y) * smoothstep(uReach.y, uReach.y - 5.0, vUv.y);
    float a = seen * open() * uHeat * mix(1.0, 0.42, smoothstep(0.6, 5.0, vY));
    vec3 c = vec3(1.0, 0.9, 0.68) * core * (2.2 + run * 5.0) + vec3(1.0, 0.5, 0.14) * halo * (1.6 + run * 2.0);
    gl_FragColor = vec4(c * a, min(1.0, core * a));
  }
`;

export const starVertex = `
  attribute float aSize;
  uniform vec2 uView;
  varying float vFar;
  void main() {
    vec4 a = projectionMatrix * viewMatrix * vec4(position, 1.0);
    vFar = a.w;
    gl_PointSize = aSize * uView.y / 800.0;
    gl_Position = a;
  }
`;
export const starFragment = `
  uniform float uHeat;
  ${veil}
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    float r = length(q);
    float core = smoothstep(0.16, 0.04, r);
    float halo = pow(max(0.0, 1.0 - r), 4.0) * 0.5;
    float cross = (max(0.0, 1.0 - abs(q.x) * 30.0) * pow(max(0.0, 1.0 - abs(q.y)), 3.0) + max(0.0, 1.0 - abs(q.y) * 30.0) * pow(max(0.0, 1.0 - abs(q.x)), 3.0)) * 0.5;
    gl_FragColor = vec4((vec3(1.0, 0.9, 0.7) * core * 3.5 + vec3(1.0, 0.62, 0.24) * (halo + cross)) * open() * (1.0 - uSunk), 0.0);
  }
`;

export const dropVertex = `
  attribute vec3 aSpeed;
  attribute vec3 aSeed;
  uniform float uFall;
  uniform vec3 uBase;
  uniform vec2 uView;
  uniform float uFlip;
  varying float vFar;
  varying float vKind;
  varying float vAlpha;
  varying vec3 vPos;
  void main() {
    float t = uFall - aSeed.x;
    float drag = mix(1.0, 0.45, step(0.8, aSeed.z));
    vec3 p = position + uBase + aSpeed * (1.0 - exp(-t * 0.6)) / 0.6 - vec3(0.0, 4.9 * drag * t * t, 0.0);
    vPos = p;
    float live = step(0.0, t) * smoothstep(-0.02, 0.06, p.y);
    vKind = step(0.8, aSeed.z);
    vAlpha = live * mix(1.0, smoothstep(0.0, 0.1, t) * exp(-t * 1.6), vKind);
    float size = mix(0.007 + 0.021 * aSeed.y * aSeed.y * aSeed.y, 0.16 + aSeed.y * 0.3 + t * 0.25, vKind);
    p.y *= uFlip;
    vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vFar = a.w;
    gl_PointSize = clamp(size * projectionMatrix[1][1] * uView.y / max(a.w, 0.2), 1.3, 170.0);
    gl_Position = live < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : a;
  }
`;
export const dropFragment = `
  varying float vKind;
  varying float vAlpha;
  varying vec3 vPos;
  ${air}
  ${thread}
  ${veil}
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    q.y = -q.y;
    float r = length(q);
    if (r > 1.0) discard;
    vec3 way = nearest(vPos) - vPos;
    float d2 = dot(way, way);
    vec3 gold = vec3(1.0, 0.56, 0.17) * uHeat / (0.4 + d2 * 0.6);
    float see = open() * vAlpha;
    if (vKind > 0.5) {
      float a = pow(1.0 - r, 2.0) * 0.04 * see;
      gl_FragColor = vec4((vec3(0.3, 0.38, 0.56) + gold * 0.9) * a, a);
      return;
    }
    vec3 n = vec3(q, sqrt(1.0 - r * r));
    float rim = pow(1.0 - n.z, 2.0);
    float glint = pow(max(dot(n, normalize(vec3(-0.55, 0.6, 0.45))), 0.0), 26.0);
    float low = pow(max(dot(n, normalize(vec3(0.25, -0.75, 0.4))), 0.0), 9.0);
    vec3 c = vec3(0.16, 0.22, 0.36) * rim + vec3(0.9, 1.1, 1.5) * glint + gold * (low * 1.3 + rim * 0.3) + vec3(0.012, 0.018, 0.034);
    float a = (0.28 + rim * 0.5) * see;
    gl_FragColor = vec4(c * see, a);
  }
`;

export const bubbleVertex = `
  attribute vec4 aSeed;
  uniform float uTime;
  uniform float uBurst;
  uniform vec2 uView;
  varying float vFar;
  varying float vAlpha;
  void main() {
    float age = uBurst - aSeed.x;
    vec3 p = position;
    float rise = age * (0.55 + aSeed.y * 0.9) + fract(uTime * 0.08 * (0.5 + aSeed.y) + aSeed.z) * 0.6;
    p.y += rise;
    p.x += sin(uTime * 1.6 + aSeed.z * 40.0 + p.y * 3.0) * 0.05;
    p.z += cos(uTime * 1.3 + aSeed.w * 40.0 + p.y * 3.0) * 0.05;
    vAlpha = step(0.0, age) * smoothstep(-0.02, -0.25, p.y) * smoothstep(7.0, 2.5, age);
    vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vFar = a.w;
    gl_PointSize = clamp((0.008 + aSeed.w * aSeed.w * aSeed.w * 0.05) * projectionMatrix[1][1] * uView.y / max(a.w, 0.25), 1.4, 120.0);
    gl_Position = vAlpha < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : a;
  }
`;
export const bubbleFragment = `
  varying float vAlpha;
  uniform float uHeat;
  ${veil}
  void main() {
    vec2 q = (gl_PointCoord - 0.5) * 2.0;
    q.y = -q.y;
    float r = length(q);
    if (r > 1.0) discard;
    float ring = smoothstep(0.55, 0.92, r) * smoothstep(1.0, 0.94, r);
    float glint = smoothstep(0.3, 0.05, length(q - vec2(-0.32, 0.42)));
    vec3 c = vec3(0.16, 0.42, 0.52) * (ring * 0.8 + 0.05) * (0.7 + 0.5 * q.y) + vec3(0.7, 1.0, 1.1) * glint * 0.6 + vec3(1.0, 0.6, 0.2) * ring * max(0.0, -q.y) * 0.35 * uHeat;
    gl_FragColor = vec4(c * vAlpha * open(), 0.0);
  }
`;

export const siltVertex = `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform vec2 uView;
  varying float vFar;
  varying float vAlpha;
  void main() {
    vec3 box = vec3(14.0, 10.0, 14.0);
    vec3 p = position + vec3(sin(uTime * 0.2 + aSeed.x * 20.0) * 0.4, -uTime * 0.05 * (0.4 + aSeed.y), cos(uTime * 0.17 + aSeed.z * 20.0) * 0.4);
    p = mod(p - cameraPosition + box * 0.5, box) - box * 0.5 + cameraPosition;
    vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vFar = a.w;
    vAlpha = smoothstep(-0.05, -0.5, p.y) * smoothstep(0.3, 1.2, a.w) * smoothstep(7.0, 3.0, a.w) * (0.3 + aSeed.x * 0.7);
    gl_PointSize = clamp((0.006 + aSeed.y * 0.012) * projectionMatrix[1][1] * uView.y / max(a.w, 0.2), 1.0, 26.0);
    gl_Position = vAlpha < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : a;
  }
`;
export const siltFragment = `
  varying float vAlpha;
  ${veil}
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    gl_FragColor = vec4(vec3(0.2, 0.42, 0.5) * pow(max(0.0, 1.0 - r), 1.6) * vAlpha * open() * 0.55, 0.0);
  }
`;

export const codeVertex = `
  attribute vec3 aSeed;
  uniform float uTime;
  uniform float uCode;
  uniform vec2 uView;
  varying float vFar;
  varying vec2 vCell;
  varying vec3 vColor;
  float hash1(float n) { return fract(sin(n) * 43758.5453); }
  void main() {
    vec3 p = position;
    vec4 a = projectionMatrix * viewMatrix * vec4(p, 1.0);
    vFar = a.w;
    float turn = fract(uTime * (0.045 + aSeed.x * 0.06) + aSeed.x * 7.0 + (p.y + 32.0) / 32.0);
    float trail = pow(1.0 - turn, 7.0);
    float head = smoothstep(0.02, 0.0, turn);
    float near = smoothstep(1.2, 3.5, a.w);
    vColor = (mix(vec3(0.06, 0.5, 0.42), vec3(0.95, 0.72, 0.34), aSeed.z) * trail * 3.4 + vec3(1.0, 1.0, 0.85) * head * 4.0) * uCode * near;
    float letter = floor(hash1(aSeed.y * 91.0 + floor(uTime * (0.4 + aSeed.y * 2.0))) * 64.0);
    vCell = vec2(mod(letter, 8.0), floor(letter / 8.0));
    gl_PointSize = clamp(0.3 * projectionMatrix[1][1] * uView.y * 0.5 / max(a.w, 0.3), 3.0, 90.0);
    gl_Position = trail * uCode < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : a;
  }
`;
export const codeFragment = `
  uniform sampler2D uLetters;
  varying vec2 vCell;
  varying vec3 vColor;
  ${veil}
  void main() {
    float a = texture2D(uLetters, (vCell + gl_PointCoord) / 8.0).r;
    gl_FragColor = vec4(vColor * a * open(), 0.0);
  }
`;

export const flatVertex = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const waterFragment = `
  varying vec2 vUv;
  uniform sampler2D uColor;
  uniform sampler2D uDepth;
  uniform vec2 uRange;
  uniform mat4 uUnproject;
  uniform vec3 uEye;
  uniform vec3 uFront;
  uniform float uHeat;
  uniform float uMurk;
  ${noise}
  ${waves}
  void main() {
    vec3 c = texture2D(uColor, vUv).rgb;
    float z = texture2D(uDepth, vUv).r;
    vec4 w = uUnproject * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
    vec3 ray = normalize(w.xyz / w.w - uEye);
    float along = uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x)) / max(dot(ray, uFront), 0.05);
    vec3 lens = uEye + ray * 0.14;
    float gap = lens.y - swell(lens.xz).x;
    if (gap < 0.0) {
      float dist = min(along, 90.0);
      float deep = exp(min(uEye.y, 0.0) * 0.075);
      vec3 fog = mix(vec3(0.0012, 0.007, 0.018), vec3(0.012, 0.075, 0.115), pow(clamp(ray.y * 0.5 + 0.5, 0.0, 1.0), 2.6)) * (0.35 + deep * 0.9);
      vec3 fade = exp(-dist * vec3(0.15, 0.062, 0.05) * uMurk);
      c = c * fade + fog * (1.0 - fade.y);
      vec3 l = normalize(vec3(-0.28, 1.0, -0.34));
      float reach = min(dist, 26.0);
      float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      float shaft = 0.0;
      for (int i = 0; i < STEPS; i++) {
        float t = (float(i) + jitter) / float(STEPS) * reach;
        vec3 p = uEye + ray * t;
        if (p.y > 0.0) break;
        vec2 q = p.xz - l.xz / l.y * p.y;
        float beam = noise(q * 0.62 + uTime * 0.07) * noise(q * 1.5 - uTime * 0.05 + 9.0);
        shaft += smoothstep(0.26, 0.62, beam) * exp(p.y * 0.1) * exp(-t * 0.055);
      }
      c += vec3(0.05, 0.235, 0.31) * shaft / float(STEPS) * reach * 0.075;
    }
    float edge = smoothstep(0.003, 0.0, abs(gap));
    c = mix(c, vec3(0.05, 0.12, 0.17), edge * 0.5);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const shrinkFragment = `
  varying vec2 vUv;
  uniform sampler2D uColor;
  uniform vec2 uTexel;
  uniform float uFirst;
  void main() {
    vec3 s = vec3(0.0);
    float total = 0.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      float w = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
      vec3 c = texture2D(uColor, vUv + vec2(float(x), float(y)) * uTexel).rgb;
      if (uFirst > 0.5) {
        float l = max(c.r, max(c.g, c.b));
        w /= 1.0 + l * 0.6;
      }
      s += c * w;
      total += w;
    }
    gl_FragColor = vec4(min(s / total, vec3(24.0)), 1.0);
  }
`;

export const growFragment = `
  varying vec2 vUv;
  uniform sampler2D uColor;
  uniform sampler2D uBase;
  uniform vec2 uTexel;
  uniform float uBlend;
  void main() {
    vec3 s = vec3(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
      float w = (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
      s += texture2D(uColor, vUv + vec2(float(x), float(y)) * uTexel).rgb * w;
    }
    gl_FragColor = vec4(mix(texture2D(uBase, vUv).rgb, s / 16.0, uBlend), 1.0);
  }
`;

export const focusFragment = `
  varying vec2 vUv;
  uniform sampler2D uColor;
  uniform sampler2D uDepth;
  uniform vec2 uRange;
  uniform vec2 uTexel;
  uniform float uFocus;
  uniform float uBlur;
  float coc(vec2 uv) {
    float z = texture2D(uDepth, uv).r;
    float d = uRange.x * uRange.y / (uRange.y - z * (uRange.y - uRange.x));
    float near = clamp((uFocus - 1.7 - d) / max(uFocus * 0.45, 0.5), 0.0, 1.0);
    float far = clamp((d - uFocus - 5.0) / (uFocus * 7.0), 0.0, 1.0);
    return max(near * 1.25, far * 0.1);
  }
  void main() {
    float own = coc(vUv);
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
    vec3 s = texture2D(uColor, vUv).rgb;
    float total = 1.0;
    float spread = own;
    for (int i = 1; i < TAPS; i++) {
      float r = sqrt(float(i) / float(TAPS));
      float a = float(i) * 2.39996 + turn;
      vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uBlur * uTexel;
      float k = coc(uv);
      float w = smoothstep(r - 0.12, r + 0.02, max(k, own * 0.98));
      vec3 c = texture2D(uColor, uv).rgb;
      w *= 1.0 + min(max(c.r, max(c.g, c.b)), 3.0) * 0.6;
      s += c * w;
      total += w;
      spread = max(spread, k * smoothstep(r - 0.12, r + 0.02, k));
    }
    gl_FragColor = vec4(s / total, spread);
  }
`;

export const finalFragment = `
  varying vec2 vUv;
  uniform sampler2D uColor;
  uniform sampler2D uSoft;
  uniform sampler2D uBloom;
  uniform vec2 uView;
  uniform float uTime;
  uniform float uOpen;
  uniform float uRush;
  uniform float uShade;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 look(vec2 uv) {
    vec4 soft = texture2D(uSoft, uv);
    return mix(texture2D(uColor, uv).rgb, soft.rgb, smoothstep(0.04, 0.22, soft.a));
  }
  vec3 film(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
  void main() {
    vec2 d = vUv - 0.5;
    float r = dot(d, d);
    vec2 shift = d * r * (0.011 + uRush * 0.03);
    vec3 c = vec3(look(vUv - shift).r, look(vUv).g, look(vUv + shift).b);
    vec3 glow = texture2D(uBloom, vUv).rgb;
    c = mix(c, glow, 0.13) + glow * 0.16;
    c *= 1.0 - smoothstep(0.12, 0.72, r) * 0.62;
    c *= 1.0 - uShade * smoothstep(0.62, 0.0, length((vUv - vec2(0.12, 0.18)) * vec2(1.0, 1.1))) * 0.55;
    c = film(c * 0.9);
    c = pow(c, vec3(1.0 / 2.2));
    float g = hash(gl_FragCoord.xy + fract(uTime * 7.13) * 311.0) + hash(gl_FragCoord.yx + fract(uTime * 5.7) * 173.0) - 1.0;
    c += g * mix(0.034, 0.016, dot(c, vec3(0.33)));
    gl_FragColor = vec4(c * uOpen, 1.0);
  }
`;

export const stoneVertex = `
  attribute vec3 aFace;
  attribute float aKind;
  uniform vec3 uShift;
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vKind;
  void main() {
    vec3 p = position + uShift;
    vPos = p;
    vNormal = normal;
    vFace = aFace;
    vKind = aKind;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const stoneFragment = `
  varying vec3 vPos;
  varying vec3 vNormal;
  varying vec3 vFace;
  varying float vKind;
  uniform float uTime;
  uniform float uLock;
  uniform vec3 uLamp;
  uniform vec3 uShine;
  ${noise}
  ${thread}
  float ring(float r, float a, float from, float to, float turn, float teeth) {
    float inside = step(from, r) * step(r, to);
    float b = a + turn * (1.0 - uLock);
    float t = abs(fract(b / 6.28318 * teeth) - 0.5) * 2.0;
    float edge = min(r - from, to - r);
    return inside * smoothstep(0.0, 0.07, edge) * (0.55 + 0.45 * smoothstep(0.24, 0.34, t));
  }
  float slot(float r, float a, float from, float to, float turn) {
    float b = a + turn * (1.0 - uLock);
    float d = abs(cos(b)) * r;
    return step(from + 0.12, r) * step(r, to - 0.12) * smoothstep(0.1, 0.05, d);
  }
  float relief(vec2 p) {
    float r = length(p);
    float a = atan(p.y, p.x);
    float h = ring(r, a, 0.25, 1.15, 2.2, 6.0) * 1.2;
    h += ring(r, a, 1.25, 2.1, -1.4, 12.0) * 0.8;
    h += ring(r, a, 2.2, 3.05, 0.9, 24.0);
    h += ring(r, a, 3.15, 3.8, -2.6, 40.0) * 0.7;
    h += ring(r, a, 3.9, 4.6, 0.0, 16.0) * 1.1;
    return h - keyhole(p) * 0.7;
  }
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(cameraPosition - vPos);
    vec3 skin = vec3(0.1, 0.115, 0.13);
    vec3 own = vec3(0.0);
    float gloss = 14.0;
    float rough = fbm(vFace.xy * 1.7 + vFace.z * 7.0);
    float age = fbm(vPos.xz * 0.35 + vPos.y * 0.5);
    if (vKind < 0.5) {
      vec2 g = vFace.xy / vec2(1.15, 0.34);
      vec2 cell = floor(g);
      vec2 q = fract(g);
      float unit = smoothstep(0.0, 0.05, q.x) * smoothstep(1.0, 0.95, q.x) * smoothstep(0.0, 0.14, q.y) * smoothstep(1.0, 0.86, q.y);
      float id = hash(cell + floor(vFace.z * 17.0));
      skin = mix(vec3(0.022, 0.028, 0.036), vec3(0.05, 0.062, 0.078), unit * (0.5 + id * 0.7));
      float alive = step(0.5, hash(floor(cell / vec2(2.0, 5.0)) + floor(vFace.z * 5.0)));
      vec2 led = vec2(fract(q.x * 9.0) - 0.5, (q.y - 0.5) * 2.7);
      float spot = floor(q.x * 9.0);
      float on = step(0.62, hash(cell * 3.1 + spot + floor(uTime * (0.6 + id * 2.4)) * 0.37)) * step(spot, 2.0 + id * 5.0);
      float dot_ = smoothstep(0.42, 0.16, length(led));
      vec3 tint = mix(vec3(0.12, 0.95, 0.72), vec3(1.0, 0.66, 0.24), step(0.7, id));
      own += tint * dot_ * on * alive * unit * 1.7;
      gloss = 40.0;
    } else if (vKind < 1.5) {
      skin = mix(vec3(0.07, 0.085, 0.09), vec3(0.17, 0.18, 0.175), rough);
      vec2 joint = abs(fract(vFace.xy / vec2(1.4, 0.7)) - 0.5);
      skin *= 0.75 + 0.25 * smoothstep(0.5, 0.46, max(joint.x, joint.y));
    } else if (vKind < 2.5) {
      float x = fbm(vPos.xz * 1.1);
      float ripple = sin(vPos.x * 3.4 + x * 7.0 + vPos.z * 0.6);
      skin = vec3(0.13, 0.14, 0.135) * (0.6 + x * 0.6 + ripple * 0.07);
      n = normalize(vec3(-cos(vPos.x * 3.4 + x * 7.0) * 0.13, 1.0, (x - 0.5) * 0.3));
    } else if (vKind < 3.5) {
      float r = length(vFace.xy);
      float a = atan(vFace.y, vFace.x);
      vec2 q = abs(fract(vFace.xy / vec2(3.2, 2.2)) - 0.5);
      float seam = smoothstep(0.5, 0.485, max(q.x, q.y));
      skin = mix(vec3(0.035, 0.044, 0.055), vec3(0.085, 0.1, 0.115), rough) * (0.45 + 0.55 * seam);
      float collar = smoothstep(6.3, 6.2, r);
      float bolt = length(vec2((fract(a / 6.28318 * 24.0) - 0.5) * r * 0.2618, r - 5.55));
      skin = mix(skin, vec3(0.1, 0.092, 0.075) * (0.7 + rough * 0.6), collar);
      skin *= 1.0 - 0.7 * smoothstep(0.05, 0.0, abs(r - 6.2)) - 0.55 * smoothstep(0.3, 0.24, bolt) * smoothstep(0.12, 0.2, bolt);
      float lit = step(fract(a / 6.28318 + 0.25), uLock);
      own += mix(vec3(0.5, 0.06, 0.03), vec3(0.95, 0.6, 0.2), lit) * smoothstep(0.075, 0.02, abs(r - 4.85)) * (0.35 + lit * 1.5);
      gloss = 26.0;
    } else {
      vec2 p = vFace.xy;
      float h = relief(p);
      vec2 d = vec2(relief(p + vec2(0.03, 0.0)) - h, relief(p + vec2(0.0, 0.03)) - h) / 0.03;
      n = normalize(vec3(-1.0, -d.y * 0.16, -d.x * 0.16));
      skin = mix(vec3(0.05, 0.05, 0.052), vec3(0.17, 0.145, 0.1), clamp(h, 0.0, 1.0)) * (0.65 + rough * 0.7);
      float key = keyhole(p);
      own += mix(vec3(0.4, 0.05, 0.025), vec3(1.0, 0.64, 0.24), uLock) * key * (0.8 + uLock * 3.0);
      gloss = 60.0;
    }
    float day = exp(vPos.y * 0.055);
    float a = noise(vPos.xz * 0.9 + uTime * 0.35);
    float b = noise(vPos.xz * 1.5 - uTime * 0.3 + 5.0);
    float net = pow(1.0 - abs(a - b), 11.0);
    vec3 c = skin * vec3(0.12, 0.42, 0.56) * (0.28 + max(n.y, 0.0) * (0.5 + net * 1.8) + max(-n.z * -0.4, 0.0)) * day;
    c *= 0.7 + age * 0.5;
    vec3 way = nearest(vPos) - vPos;
    float d2 = dot(way, way);
    vec3 g = way / sqrt(d2 + 0.0001);
    vec3 gold = vec3(1.0, 0.56, 0.17) * uHeat;
    float near = 1.0 / (0.8 + d2 * 0.3);
    c += skin * gold * max((dot(n, g) + 0.15) / 1.15, 0.0) * near * 1.9;
    c += gold * pow(max(dot(n, normalize(g + v)), 0.0), gloss) * near * 0.45;
    vec3 beam = uLamp - vPos;
    float b2 = dot(beam, beam);
    vec3 l = beam / sqrt(b2 + 0.0001);
    c += (skin * max((dot(n, l) + 0.2) / 1.2, 0.0) + pow(max(dot(n, normalize(l + v)), 0.0), gloss) * 0.12) * uShine * 14.0 / (7.0 + b2);
    gl_FragColor = vec4(c + own, 1.0);
  }
`.replace("  float relief(", `  float keyhole(vec2 p) {
    float r = length(p);
    float a = atan(p.y, p.x);
    return max(max(slot(r, a, 0.25, 1.15, 2.2), slot(r, a, 1.25, 2.1, -1.4)), max(slot(r, a, 2.2, 3.05, 0.9), slot(r, a, 3.15, 3.8, -2.6)));
  }
  float relief(`);

export const screenVertex = `varying vec2 vUv; varying vec3 vPos; void main() { vUv = uv; vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }`;

export const screenFragment = `
  varying vec2 vUv;
  varying vec3 vPos;
  uniform sampler2D uImage;
  uniform sampler2D uLetters;
  uniform float uOn;
  uniform float uReady;
  uniform float uTime;
  uniform float uMurk;
  ${noise}
  void main() {
    vec2 grid = vUv * vec2(56.0, 28.0);
    vec2 cell = floor(grid);
    float seed = hash(cell);
    float wait = seed * 0.45 + (1.0 - vUv.y) * 0.55;
    float open = clamp(uOn, 0.0, 1.0) * uReady * 1.2 - wait;
    float shown = smoothstep(0.0, 0.05, open);
    float letter = floor(hash(cell + floor(uTime * (2.0 + seed * 7.0))) * 64.0);
    vec2 q = fract(grid);
    float glyph = texture2D(uLetters, (vec2(mod(letter, 8.0), floor(letter / 8.0)) + vec2(q.x, 1.0 - q.y)) / 8.0).r;
    float stream = pow(fract(vUv.y + uTime * (0.1 + hash(vec2(cell.x, 3.0)) * 0.22) + hash(vec2(cell.x, 9.0))), 5.0);
    vec3 idle = vec3(0.004, 0.014, 0.022) + vec3(0.05, 0.6, 0.45) * glyph * stream * 0.7;
    float front = smoothstep(-0.16, 0.0, open) * (1.0 - shown);
    idle += vec3(0.35, 1.0, 0.72) * glyph * front * 1.8;
    vec3 image = pow(texture2D(uImage, vUv).rgb, vec3(2.2)) * vec3(0.9, 0.97, 1.0);
    image *= 0.54 * (0.97 + 0.03 * sin(vUv.y * 900.0)) * (0.35 + 0.65 * smoothstep(0.2, 1.0, uOn));
    vec3 c = mix(idle, image + 0.002, shown);
    vec2 e = min(vUv, 1.0 - vUv) * vec2(1.6, 1.0);
    c *= smoothstep(0.0, 0.012, min(e.x, e.y));
    float dist = distance(cameraPosition, vPos);
    c /= mix(vec3(1.0), exp(-dist * vec3(0.15, 0.062, 0.05) * uMurk), 0.82);
    gl_FragColor = vec4(c, 1.0);
  }
`;

export const haloVertex = `varying vec2 vUv; varying float vFar; void main() { vUv = uv; vec4 a = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vFar = a.w; gl_Position = a; }`;
export const haloFragment = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAmount;
  uniform vec3 uTint;
  ${noise}
  ${veil}
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float a = atan(p.y, p.x);
    float rays = 0.65 + 0.35 * noise(vec2(a * 5.0, uTime * 0.25)) + 0.2 * noise(vec2(a * 14.0, -uTime * 0.4));
    float c = (pow(max(0.0, 1.0 - r), 5.0) * 1.7 + 0.12 * pow(max(0.0, 1.0 - r), 1.5)) * rays * uAmount * open() * smoothstep(0.4, 4.0, vFar);
    gl_FragColor = vec4(uTint * c, 0.0);
  }
`;
