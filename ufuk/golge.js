export const fragment = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uRes; uniform float uTime; uniform vec3 uCam; uniform vec2 uShift; uniform float uZoom; uniform float uDark; uniform float uHeat;
uniform vec4 uForm; uniform vec4 uMore; uniform vec4 uDisc; uniform vec3 uSpan; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform vec3 uK; uniform vec3 uL;
uniform sampler2D uSky;
float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float gas(float r, float a) {
  float w = 0.;
  float s = 0.;
  for (int k = 0; k < 2; k++) {
    float ph = fract(uTime * .045 + float(k) * .5);
    float b = a + (ph * 22. + 3.) * 1.9 / pow(r, 1.5);
    vec3 q = vec3(r * 2.6, cos(b) * 2.1, sin(b) * 2.1 + float(k) * 9.);
    float n = noise(q) * .5 + noise(q * vec3(2.7, 2., 2.)) * .3 + noise(q * vec3(6.5, 3.6, 3.6)) * .2;
    float m = 1. - abs(ph * 2. - 1.);
    w += n * m; s += m;
  }
  return w / s;
}
vec3 heat(float t) {
  vec3 c = mix(uA, uB, smoothstep(0., .42, t));
  c = mix(c, uC, smoothstep(.36, .72, t));
  return mix(c, vec3(1., .97, .95), smoothstep(.68, 1., t));
}
mat2 turn(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
float fbm(vec3 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.9) * .08; }
float ringAt(float r) {
  float k = (r - uSpan.x) / (uSpan.y - uSpan.x);
  float d = .3 + noise(vec3(r * 5., 3., 1.)) * .6 + (noise(vec3(r * 17., 9., 4.)) - .5) * .5;
  d *= 1. - .92 * smoothstep(.045, .02, abs(k - .64));
  d *= mix(.45, 1., smoothstep(.16, .3, k));
  return clamp(d, 0., 1.) * smoothstep(0., .03, k) * smoothstep(1., .97, k);
}
vec3 surface(vec3 n, vec3 e, vec3 sun) {
  float face = clamp(dot(n, -e), 0., 1.);
  vec3 c = vec3(0.);
  if (uForm.z > .001) {
    vec3 q = n * 3.4;
    q.xz *= turn(uTime * .03);
    vec3 drift = vec3(noise(q * 1.3 + uTime * .07), noise(q * 1.3 + 5.), noise(q * 1.3 + 9. - uTime * .06)) - .5;
    float g = noise(q * 1.2 + drift * 2.6);
    float f = 1. - abs(noise(q * 4.6 + drift * 4. + uTime * .1) * 2. - 1.);
    float k = noise(q * 13. + drift * 5. - uTime * .16);
    float t = g * .5 + f * .28 + k * .22;
    vec3 fire = mix(uK, uL, smoothstep(.2, .7, t)) * (.7 + t * 1.25);
    fire += uL * pow(f, 7.) * smoothstep(.5, .8, g) * .9;
    c += fire * mix(vec3(.8), vec3(1.35), sqrt(face)) * 1.45 * uForm.z;
  }
  if (uForm.w > .001) {
    float lit = dot(n, sun);
    vec3 m = n;
    m.xz *= turn(uTime * .035);
    vec3 giant = vec3(0.);
    if (uMore.x < .999) {
      float wave = fbm(vec3(m.x * 2.4, m.y * 7., m.z * 2.4));
      float lat = m.y * 6.5 + (wave - .5) * .75;
      float band = noise(vec3(lat * 1.5, 2., 5.)) * .65 + noise(vec3(lat * 4.6, 8., 1.)) * .35;
      giant = mix(uK, uL, smoothstep(.25, .75, band)) * (.82 + wave * .4);
      if (sun.y * n.y < 0. && uDisc.y > .001) {
        vec3 hit = n * uForm.y - sun * (n.y * uForm.y / sun.y);
        giant *= 1. - ringAt(length(hit.xz)) * .72 * uDisc.y;
      }
      giant *= smoothstep(-.12, .85, lit) * 1.5 + .012;
    }
    vec3 home = vec3(0.);
    if (uMore.x > .001) {
      float land = smoothstep(.5, .54, fbm(m * 2.1 + 4.2));
      float high = fbm(m * 6. + 1.);
      vec3 cq = m * 3.2;
      cq.xz *= turn(uTime * .012);
      float cloud = smoothstep(.42, .66, fbm(cq * vec3(1., 1.7, 1.) + fbm(cq * 1.4) * 1.5));
      vec3 ground = mix(vec3(.1, .2, .08), vec3(.42, .33, .2), smoothstep(.4, .62, high));
      ground = mix(ground, vec3(.9, .95, 1.), smoothstep(.8, .9, abs(m.y) + (high - .5) * .3));
      vec3 sea = mix(uK, uL, high * .5);
      float glint = pow(max(dot(reflect(e, n), sun), 0.), 36.) * (1. - land);
      float day = smoothstep(-.1, .55, lit);
      home = mix(mix(sea, ground, land), vec3(1.), cloud * .88) * day * 1.5 + glint * vec3(1., .85, .65) * .8 * (1. - cloud);
      float town = smoothstep(.66, .82, noise(m * 34.)) * smoothstep(.45, .65, noise(m * 7.));
      home += town * land * (1. - cloud) * smoothstep(.06, -.12, lit) * vec3(1.5, .85, .35);
    }
    vec3 rim = uB * pow(1. - face, 3.) * smoothstep(-.25, .6, lit) * uSpan.z * 1.3;
    c += (mix(giant, home, uMore.x) + rim) * uForm.w;
  }
  if (uMore.y > .001) {
    vec3 w = refract(e, n, .62);
    w.xz *= turn(uTime * .05 + 2.1);
    w.xy *= turn(.8 + (1. - face) * 1.6);
    float cloud = fbm(w * 3.1 + fbm(w * 2.2 + uTime * .02) * 1.5);
    float vein = 1. - abs(fbm(w * 4.7 + 9.) * 2. - 1.);
    vec2 sky = vec2(atan(w.z, w.x) / 6.28318 + .5, asin(clamp(w.y, -1., 1.)) / 3.14159 + .5);
    vec3 far = mix(uK, uL, smoothstep(.35, .68, cloud)) * smoothstep(.28, .75, cloud) * 1.5;
    far += uC * pow(vein, 9.) * smoothstep(.4, .7, cloud) * .9;
    far += textureLod(uSky, sky, 0.).rgb * 1.6;
    far += uB * pow(1. - face, 2.6) * 2.4;
    c += far * uMore.y;
  }
  return c;
}
void main() {
  vec2 q = v * vec2(uRes.x / uRes.y, 1.);
  vec3 F = normalize(-uCam), R = normalize(cross(F, vec3(0., 1., 0.))), U = cross(R, F);
  vec2 s = q - uShift;
  vec2 lean = turn(uMore.w) * s;
  vec3 d = normalize(F * uZoom + R * lean.x + U * lean.y);
  vec3 sun = normalize(-R * .74 + U * .5 - F * .42);
  vec3 p = uCam;
  vec3 h = cross(p, d);
  float bend = 1.5 * dot(h, h) * uForm.x;
  float body = uForm.y;
  float solid = clamp(uForm.z + uForm.w + uMore.y, 0., 1.);
  vec3 col = vec3(0.);
  float through = 1.;
  float close = 1e3;
  vec3 where = vec3(0., 1., 0.);
  vec3 pole = vec3(sin(.62) * cos(uTime * .8), cos(.62), sin(.62) * sin(uTime * .8));
  float jit = hash(vec3(gl_FragCoord.xy, fract(uTime) * 50.));
  int steps = STEPS;
  if (uForm.x < .0005) {
    float bound = uMore.z > .001 ? 17. : 12.;
    float b = dot(p, d);
    where = p - d * b;
    close = length(where);
    float cut = bound * bound - close * close;
    if (cut < 0.) steps = 0;
    else p += d * max(-b - sqrt(cut), 0.);
  }
  for (int i = 0; i < steps; i++) {
    float r2 = dot(p, p);
    float r = sqrt(r2);
    if (r > 24. && dot(p, d) > 0.) break;
    float dt = max(mix(.12, .035, uForm.x), r * mix(.13, .085, uForm.x)) * (i == 0 ? .4 + jit * .6 : 1.);
    if (r > 12.) dt = max(dt, r - 11.) * .7;
    vec3 a = p;
    d += -bend * p / (r2 * r2 * r) * dt;
    p += d * dt;
    vec3 g = p - a;
    float gg = dot(g, g), ag = dot(a, g);
    float mid = clamp(-ag / gg, 0., 1.);
    vec3 m = a + g * mid;
    float ml = length(m);
    if (ml < close) { close = ml; where = m; }
    float hit = 2.;
    if (ml < body) hit = clamp((-ag - sqrt(max(ag * ag - gg * (r2 - body * body), 0.))) / gg, 0., 1.);
    float flat1 = length(p.xz);
    float mist = uDisc.x + uDisc.z * .8;
    if (mist > .001) {
      float haze = exp(-abs(p.y) * 5.5) * smoothstep(uSpan.x - .15, uSpan.x + 1.05, flat1) * smoothstep(uSpan.y - .1, uSpan.y * .5, flat1);
      col += through * heat(.34) * haze * dt * .035 * uHeat * mist;
    }
    if (uDisc.z > .001) col += through * uC * exp(-length(p * vec3(1., 1.7, 1.)) * 1.25) * dt * .85 * uDisc.z;
    if (uMore.z > .001) {
      vec3 z = a + g * .5;
      float along = dot(z, pole);
      float wide = .07 + abs(along) * .085;
      float off = length(z - pole * along) / wide;
      col += through * mix(uC, uB, clamp(abs(along) * .11, 0., 1.)) * exp(-off * off) * dt * uMore.z * 1.5 / (.55 + abs(along) * .5) * smoothstep(17., 5., abs(along));
    }
    if (a.y * p.y < 0.) {
      float at = a.y / (a.y - p.y);
      vec3 c = mix(a, p, at);
      float cr = length(c.xz);
      if (at < hit && cr < uSpan.y && cr > uSpan.x * .4) {
        float edge = smoothstep(uSpan.x, uSpan.x + .65, cr) * smoothstep(uSpan.y, uSpan.y * .49, cr);
        if (edge * uDisc.x > .001) {
          float n = gas(cr, atan(c.z, c.x));
          vec3 orbit = normalize(vec3(-c.z, 0., c.x));
          float beta = min(.62 / sqrt(cr * .42), .66);
          float shift = 1. / (1. + dot(normalize(d), orbit) * beta);
          float hot = clamp(pow(3. / cr, .95) * (.5 + n * .75) * mix(1., shift, .55), 0., 1.25);
          float dense = clamp(edge * (n * 1.75 - .28), 0., 1.) * min(uDisc.x, 1.);
          col += through * heat(hot) * dense * pow(shift, 2.4) * (1.35 * pow(3. / cr, 1.3) + .1) * 1.3 * uHeat;
          through *= 1. - dense * .72;
        }
        if (uDisc.y > .001) {
          float ice = ringAt(cr) * uDisc.y;
          float b = dot(c, sun);
          float dark = b < 0. ? 1. - smoothstep(body * .97, body * 1.03, length(c - sun * b)) : 0.;
          vec3 tone = mix(uK, uC, noise(vec3(cr * 3.1, 1., 7.)));
          col += through * tone * ice * (1. - dark * .95) * 1.15;
          through *= 1. - ice * .86;
        }
        if (uDisc.z > .001) {
          vec2 w = turn(-uTime * .045) * c.xz;
          float n = fbm(vec3(w * 1.15, 2.));
          float n2 = fbm(vec3(w * 3.4, 6.));
          float swirl = .5 + .5 * cos(2. * (atan(w.y, w.x) - log(cr + .25) * 3.5) + (n - .5) * 2.4);
          float fade = exp(-cr * .21) * smoothstep(uSpan.y, uSpan.y * .45, cr);
          float lane = pow(max(swirl, 0.), 2.6);
          float glow = (lane * 1.2 + .2) * (.35 + .95 * smoothstep(.25, .75, n2)) * fade;
          vec3 tone = mix(uC, uB, smoothstep(.6, 4.8, cr));
          tone = mix(tone, uA, smoothstep(.6, .78, noise(vec3(w * 4.4, 1.))) * smoothstep(.35, .9, lane) * .42);
          float dots = 0.;
          for (int k = 0; k < 2; k++) {
            vec2 cell = turn(float(k) * 1.1 + .5) * w * (6.5 + float(k) * 6.5);
            vec3 id = vec3(floor(cell), 3. + float(k));
            float seed = hash(id);
            vec2 spot = fract(cell) - .5 - (vec2(hash(id + 5.3), hash(id + 9.1)) - .5) * .76;
            dots += smoothstep(.13, 0., length(spot)) * pow(seed, 7.) * 2.2;
          }
          dots *= fade * (lane + .2);
          float dust = smoothstep(.42, .7, n2) * smoothstep(.5, 0., abs(swirl - .52)) * fade;
          col += through * (tone * glow * 2.1 * (1. - dust * .8) + mix(uC, vec3(1.), .6) * dots * 2.4) * uDisc.z;
          through *= 1. - clamp(glow * 1.1 + dust * .7, 0., .85) * uDisc.z;
        }
      }
    }
    if (hit < 1.5) {
      vec3 n = normalize(a + g * hit);
      vec3 e = normalize(d);
      float cover = mix(1., smoothstep(0., .2, dot(n, -e)), solid);
      if (solid > .001) col += through * surface(n, e, sun) * cover;
      through *= 1. - cover;
      break;
    }
    if (through < .02) break;
  }
  if (through > .004) {
    vec3 n = where / close;
    float gap = max(close - body, 0.);
    if (uDisc.w > .001) {
      float ray = noise(n * 4.5 + vec3(0., uTime * .1, 0.)) * .6 + noise(n * 11. - uTime * .06) * .4;
      col += through * mix(uL, uB, clamp(gap * .5, 0., 1.)) * (exp(-gap * 2.6 / body) * (.35 + ray * .75) + exp(-gap * 14. / body) * .8) * uDisc.w;
    }
    if (uSpan.z > .001) col += through * uB * exp(-gap * 9.) * smoothstep(-.35, .7, dot(n, sun)) * uSpan.z * .9;
  }
  if (through > .004) {
    vec3 e = normalize(d);
    vec2 sky = vec2(atan(e.z, e.x) / 6.28318 + .5, asin(clamp(e.y, -1., 1.)) / 3.14159 + .5);
    col += through * textureLod(uSky, sky, 0.).rgb * 1.15;
  }
  col *= uDark;
  col = 1. - exp(-col * 1.25);
  col += (jit - .5) / 200.;
  o = vec4(pow(max(col, 0.), vec3(.88)), through);
}`;
export const finish = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uRes; uniform vec2 uGrid; uniform vec2 uShift; uniform float uTime; uniform float uSuck; uniform float uSwirl; uniform float uName; uniform float uDark; uniform vec3 uB; uniform vec4 uBox; uniform vec3 uPull;
uniform sampler2D uScene; uniform sampler2D uText; uniform sampler2D uShot;
vec4 smoothScene(vec2 uv) {
  vec2 g = uv * uGrid;
  vec2 c = floor(g - .5) + .5;
  vec2 f = g - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f));
  vec2 w1 = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (.5 + f * (2. - 1.5 * f));
  vec2 w3 = f * f * (-.5 + .5 * f);
  vec2 w = w1 + w2;
  vec2 a = (c - 1.) / uGrid, b = (c + w2 / w) / uGrid, e = (c + 2.) / uGrid;
  vec4 r = texture(uScene, b) * w.x * w.y;
  r += texture(uScene, vec2(b.x, a.y)) * w.x * w0.y + texture(uScene, vec2(b.x, e.y)) * w.x * w3.y;
  r += texture(uScene, vec2(a.x, b.y)) * w0.x * w.y + texture(uScene, vec2(e.x, b.y)) * w3.x * w.y;
  float sum = w.x * w.y + w.x * (w0.y + w3.y) + w.y * (w0.x + w3.x);
  return clamp(r / sum, 0., 1.);
}
void main() {
  float wide = uRes.x / uRes.y;
  vec4 scene = smoothScene(v * .5 + .5);
  vec3 col = scene.rgb;
  float through = scene.a;
  vec2 s = v * vec2(wide, 1.) - uShift;
  float l = length(s);
  float ang = uSwirl / (l * l + .05);
  vec2 t = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * s * (1. + uSuck / (l * l + .015)) + uShift;
  vec2 uv = t / vec2(wide, 1.) * .5 + .5;
  float ink = texture(uText, uv).a * uName;
  if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) {
    vec3 lit = mix(vec3(3.4, 3.3, 3.2), vec3(3., 1.15, .5), smoothstep(.95, .3, l) * .75) * uDark;
    col = mix(col, pow(1. - exp(-lit * 1.25), vec3(.88)), ink * through);
  }
  float w = uPull.y / (l * l + .05);
  vec2 b = mat2(cos(w), -sin(w), sin(w), cos(w)) * s * (1. + uPull.x / (l * l + .02)) + uShift;
  vec2 k = (b - uBox.xy) / uBox.zw * .5 + .5;
  vec3 shot = texture(uShot, k).rgb;
  vec2 near = smoothstep(vec2(0.), vec2(.004), k) * smoothstep(vec2(0.), vec2(.004), 1. - k);
  shot = mix(shot, shot * min(uB * 1.3 + .15, 1.), clamp(uPull.x * .5, 0., .8)) * uDark;
  col = mix(col, shot, near.x * near.y * uPull.z * through);
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)) + uTime) * 43758.5453) - .5) / 255.;
  o = vec4(col, 1.);
}`;
