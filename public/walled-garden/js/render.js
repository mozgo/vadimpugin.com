// WebGL2: the sky, the cells of the garden as points, the eyes, the works, and the light points
// (water, motes, sparks) added on top. The camera always sits at the origin; every cell is drawn
// relative to it, and space is bent (the fold) after that, in the vertex shader.

const PRE = `#version 300 es
precision highp float; precision highp int;
uniform mat4 uProj, uView; uniform float uTime, uBend, uFocal, uFogD; uniform vec3 uFog, uTint;
uint hh(uint x){ x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x; }
float rnd(uint x){ return float(hh(x)) * (1.0 / 4294967295.0); }
vec3 bend(vec3 p){ p.y += uBend * dot(p.xz, p.xz); return p; }
float fogf(vec3 p){ float d = length(p.xz) * uFogD; float d2 = d * d; return exp(-d2 * d2); }
`;

const SOLID_VS = PRE + `
in vec3 aPos; in vec4 aCol;
uniform vec3 uOff; uniform vec2 uMir; uniform float uSize, uDim, uWallH;
out vec3 vC;
void main(){
  uint id = uint(gl_VertexID) >> 1; // a point and its twin (see mirror in garden.js) move and shine as one
  float r1 = rnd(id * 3u + 1u), r2 = rnd(id * 3u + 2u);
  vec3 p = aPos; int kind = int(aCol.a * 255.0 + 0.5);
  vec3 c = aCol.rgb;
  if (kind == 1) { float s = sin(uTime * 0.9 + p.x * 0.7 + p.z * 0.5 + r1 * 6.28) * 0.022 * clamp(p.y, 0.0, 3.0); p.x += s; p.z += s * 0.7; }
  else if (kind == 7) { p.y = mod(p.y - uTime * 0.32 * (0.6 + r1 * 0.8), uWallH); c *= 0.75 + 0.5 * r2; }
  else if (kind == 6) { float g = pow(max(0.0, sin(uTime * 1.3 + r1 * 60.0)), 40.0); c = mix(c, vec3(1.0), g); }
  p.xz *= uMir; p += uOff;
  vec3 w = bend(p);
  vec4 v = uView * vec4(w, 1.0);
  gl_Position = uProj * v;
  vC = mix(uFog, c * uDim * uTint, fogf(p));
  gl_PointSize = clamp(uSize * (0.75 + 0.5 * r2) * uFocal / max(-v.z, 3.2), 1.0, 24.0);
}`;
const SOLID_FS = `#version 300 es
precision mediump float; in vec3 vC; out vec4 o;
void main(){ vec2 q = gl_PointCoord - 0.5; if (dot(q, q) > 0.25) discard; o = vec4(vC, 1.0); }`;

const GLOW_VS = PRE + `
in vec3 aPos; in vec4 aCol;
uniform vec3 uOff; uniform vec2 uMir; uniform float uSize, uDim; uniform int uMotion; uniform float uJetH;
out vec3 vC;
void main(){
  uint id = uint(gl_VertexID);
  float r1 = rnd(id * 5u + 1u), r2 = rnd(id * 5u + 2u), r3 = rnd(id * 5u + 3u);
  vec3 p = aPos; int kind = int(aCol.a * 255.0 + 0.5);
  float b = 1.0, sz = 1.0; float t = uTime;
  if (kind == 2) { // the pool's surface, rippling out from the jet
    float r = length(p.xz);
    float w = sin(r * 5.5 - t * 2.4 + r1 * 0.6);
    p.y += 0.03 * w; b = 0.25 + 0.55 * pow(0.5 + 0.5 * w, 3.0);
  } else if (kind == 3) { // jets
    if (length(p.xz) < 0.1) {
      float s = fract(t * 0.42 + r1), a = r2 * 6.2832, hmax = uJetH * (0.82 + 0.18 * r3);
      float k = 4.0 * s * (1.0 - s);
      p += vec3(cos(a) * 0.09 * s * (1.0 + r3), hmax * k, sin(a) * 0.09 * s * (1.0 + r3));
      b = 0.5 + 0.5 * (1.0 - s); sz = 0.8;
    } else {
      float s = fract(t * 0.5 + r1); vec2 dir = -normalize(p.xz);
      p.xz += dir * 1.75 * s + vec2(dir.y, -dir.x) * (r2 - 0.5) * 0.08;
      p.y += 0.95 * 4.0 * s * (1.0 - s);
      b = 0.6; sz = 0.7;
    }
  } else if (kind == 4) { // motes: the small perceptions
    if (uMotion == 0) { p += vec3(sin(t * 0.31 + r1 * 30.0) * 0.9, sin(t * 0.53 + r2 * 20.0) * 0.35, cos(t * 0.27 + r3 * 17.0) * 0.9); b = pow(0.5 + 0.5 * sin(t * 1.3 + r1 * 50.0), 5.0); }
    else if (uMotion == 1) { p.y = mod(p.y + t * 0.45 * (0.4 + r1), 5.5); p.x += sin(t * 1.7 + r2 * 40.0) * 0.12; b = 1.0 - p.y / 5.5; }
    else if (uMotion == 2) { b = step(fract(t * 0.5 + floor(r1 * 8.0) / 8.0), 0.11) + 0.08; }
    else if (uMotion == 3) { b = 0.08 + pow(max(0.0, sin(t * 0.8 + r1 * 80.0)), 24.0) * 1.6; }
    else { p.x = mod(p.x + t * 0.7 * (0.4 + r1) + 12.0, 24.0) - 12.0; p.y *= 0.6; b = 0.35 + 0.65 * r2; }
    sz = 0.9;
  } else if (kind == 8) { // drops falling from the arches
    float s = fract(t * 0.35 + r1); p.y *= 1.0 - s * s; b = 1.0 - s; sz = 0.6;
  } else if (kind == 9) { // sparks
    float s = fract(t * 0.3 + r1); p.y += s * 2.6; p.x += sin(t * 2.0 + r2 * 30.0) * 0.2 * s; p.z += cos(t * 1.6 + r3 * 30.0) * 0.2 * s; b = (1.0 - s) * 1.2; sz = 0.7;
  }
  p.xz *= uMir; p += uOff;
  vec3 w = bend(p);
  vec4 v = uView * vec4(w, 1.0);
  gl_Position = uProj * v;
  vC = aCol.rgb * b * uDim * uTint * fogf(p);
  gl_PointSize = clamp(uSize * sz * uFocal / max(-v.z, 0.05), 1.5, 40.0);
}`;
const GLOW_FS = `#version 300 es
precision mediump float; in vec3 vC; out vec4 o;
void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q, q); if (d > 0.25) discard; o = vec4(vC * exp(-d * 14.0), 1.0); }`;

const EYE_VS = PRE + `
in vec4 aE; in vec4 aB;
uniform vec3 uOff; uniform vec2 uMir; uniform vec3 uWhite, uPupil; uniform float uDim;
out vec3 vC;
void main(){
  vec3 c = aE.xyz; c.xz *= uMir; c += uOff;
  vec3 n = vec3(aB.z * uMir.x, 0.0, aB.w * uMir.y);
  vec3 tg = vec3(-n.z, 0.0, n.x);
  vec3 toCam = normalize(-c);
  float ph = fract(uTime / 7.3);
  float blink = ph < 0.022 ? 0.08 : 1.0;   // every eye in every garden blinks at once
  vec2 look = vec2(dot(toCam, tg), dot(toCam, vec3(0, 1, 0))) * aE.w * 0.75;
  float pupil = step(0.0001, aE.w);
  vec3 p = c + n * (0.012 + 0.012 * pupil) + tg * (aB.x + look.x) + vec3(0, 1, 0) * (aB.y * blink + look.y);
  vec3 w = bend(p);
  vec4 v = uView * vec4(w, 1.0);
  gl_Position = uProj * v;
  vC = mix(uFog, mix(uWhite * uTint, uPupil, pupil) * uDim, fogf(p));
  gl_PointSize = clamp(0.03 * uFocal / max(-v.z, 0.05), 1.0, 30.0);
}`;

const WORK_VS = PRE + `
in vec3 aPos; in vec4 aCol;
uniform vec3 uCenter; uniform float uYaw, uClar, uBurst, uSize, uScale, uGrow; uniform vec3 uAccent;
out vec3 vC;
void main(){
  uint id = uint(gl_VertexID);
  float r1 = rnd(id * 7u + 1u), r2 = rnd(id * 7u + 2u), r3 = rnd(id * 7u + 3u);
  float cs = cos(uYaw), sn = sin(uYaw);
  vec3 home = vec3(cs * aPos.x + sn * aPos.z, aPos.y, -sn * aPos.x + cs * aPos.z);
  float a = r1 * 6.2832 + uTime * (0.12 + r2 * 0.25);
  float rad = 0.5 + r3 * 1.7;
  vec3 conf = vec3(cos(a) * rad, (r2 - 0.5) * 2.8 + sin(uTime * 0.4 + r1 * 9.0) * 0.25, sin(a) * rad);
  float ci = smoothstep(r3 * 0.5, r3 * 0.5 + 0.5, uClar);
  vec3 p = mix(conf, home, ci) * uGrow;
  p += normalize(p + vec3(0.001)) * uBurst * (2.0 + r1 * 10.0);
  p += uCenter;
  vec3 w = bend(p);
  vec4 v = uView * vec4(w, 1.0);
  gl_Position = uProj * v;
  vec3 c = mix(uAccent * (0.5 + r2), aCol.rgb, ci) * mix(vec3(1.0), uTint, 0.3);
  vC = mix(uFog, c, fogf(p));
  gl_PointSize = clamp(mix(0.045, uSize, ci) * uScale * uFocal / max(-v.z, 0.05), 1.0, 64.0);
}`;

const SKY_VS = `#version 300 es
in vec2 aP; out vec2 vP; void main(){ vP = aP; gl_Position = vec4(aP, 0.9999, 1.0); }`;
const SKY_FS = `#version 300 es
precision highp float; in vec2 vP; out vec4 o;
uniform mat3 uRot; uniform float uTan, uAsp, uTime; uniform vec3 uSky, uHor, uAccent;
uniform vec3 uBody, uBodyCol; uniform float uBodySize, uBodyAmt, uPhase, uHalo, uGlow;
void main(){
  vec3 d = normalize(uRot * vec3(vP.x * uTan * uAsp, vP.y * uTan, -1.0));
  float h = d.y;
  // the fog's own colour in every direction: the garden ends nowhere you can see
  vec3 c = uHor * (1.0 + 0.25 * exp(-abs(h) * 6.0));
  // the low sun warms the horizon on its side
  vec2 bz = normalize(uBody.xz + vec2(1e-5)), dz = normalize(d.xz + vec2(1e-5));
  c += uBodyCol * uGlow * exp(-abs(h) * 7.0) * pow(0.5 + 0.5 * dot(bz, dz), 3.0) * 0.55;
  // the sun or the moon, seen through the haze
  float a = dot(d, uBody);
  c += uBodyCol * uHalo * uBodyAmt * (pow(max(a, 0.0), 90.0) * 0.6 + pow(max(a, 0.0), 12.0) * 0.12);
  vec3 rt = normalize(cross(uBody, vec3(0.0, 1.0, 0.0))), up = cross(rt, uBody);
  vec2 q = vec2(dot(d, rt), dot(d, up)) / uBodySize;
  float r = length(q);
  if (a > 0.0 && r < 1.05) {
    float disc = 1.0 - smoothstep(0.94, 1.04, r);
    float lit = 1.0;
    if (uPhase >= 0.0) { // the moon in its real phase: lit beyond the terminator, a little earthshine before it
      float s = sqrt(max(0.0, 1.0 - q.y * q.y)), k = cos(6.2832 * uPhase) * s;
      lit = uPhase < 0.5 ? smoothstep(k - 0.06, k + 0.06, q.x) : 1.0 - smoothstep(-k - 0.06, -k + 0.06, q.x);
      lit = max(lit, 0.07);
    }
    c = mix(c, uBodyCol * lit, disc * uBodyAmt * 0.92);
  }
  o = vec4(c, 1.0);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 1 + ': ' + l).join('\n'));
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl; this.canvas = canvas;
    this.solid = program(gl, SOLID_VS, SOLID_FS);
    this.glow = program(gl, GLOW_VS, GLOW_FS);
    this.eye = program(gl, EYE_VS, SOLID_FS);
    this.work = program(gl, WORK_VS, SOLID_FS);
    this.sky = program(gl, SKY_VS, SKY_FS);
    this.skyVao = gl.createVertexArray(); gl.bindVertexArray(this.skyVao);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.sky.p, 'aP'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }

  cloudVao(prog, pos, col) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const bufs = [];
    const add = (name, data, size, type, norm) => {
      const loc = gl.getAttribLocation(prog.p, name); if (loc < 0) return;
      const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0);
    };
    add('aPos', pos, 3, gl.FLOAT, false); add('aCol', col, 4, gl.UNSIGNED_BYTE, true);
    gl.bindVertexArray(null);
    return { vao, bufs };
  }
  eyeVao(e) {
    const gl = this.gl, vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const bufs = [];
    for (const [name, data] of [['aE', e.a], ['aB', e.b]]) {
      const loc = gl.getAttribLocation(this.eye.p, name), b = gl.createBuffer(); bufs.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
    }
    gl.bindVertexArray(null);
    return { vao, bufs };
  }
  free(o) { if (!o) return; const gl = this.gl; gl.deleteVertexArray(o.vao); o.bufs.forEach((b) => gl.deleteBuffer(b)); }

  common(prog, f) {
    const gl = this.gl, u = prog.u;
    gl.useProgram(prog.p);
    gl.uniformMatrix4fv(u.uProj, false, f.proj); gl.uniformMatrix4fv(u.uView, false, f.view);
    if (u.uTime) gl.uniform1f(u.uTime, f.time);
    if (u.uBend) gl.uniform1f(u.uBend, f.bend);
    if (u.uFocal) gl.uniform1f(u.uFocal, f.focal);
    if (u.uFogD) gl.uniform1f(u.uFogD, f.fogD);
    if (u.uFog) gl.uniform3fv(u.uFog, f.fog);
    if (u.uTint) gl.uniform3fv(u.uTint, f.tint);
  }

  drawSky(f) {
    const gl = this.gl, u = this.sky.u;
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.useProgram(this.sky.p);
    gl.uniformMatrix3fv(u.uRot, false, f.rot3); gl.uniform1f(u.uTan, f.tan); gl.uniform1f(u.uAsp, f.aspect);
    if (u.uSky) gl.uniform3fv(u.uSky, f.sky);
    gl.uniform3fv(u.uHor, f.fog);
    if (u.uAccent) gl.uniform3fv(u.uAccent, f.accent);
    const L = f.light;
    gl.uniform3fv(u.uBody, L.dir); gl.uniform3fv(u.uBodyCol, L.body.col.map((v) => v * f.dimSky));
    gl.uniform1f(u.uBodySize, L.body.size); gl.uniform1f(u.uBodyAmt, L.body.amt); gl.uniform1f(u.uPhase, L.body.phase);
    gl.uniform1f(u.uHalo, L.body.halo); gl.uniform1f(u.uGlow, L.glow);
    gl.bindVertexArray(this.skyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
