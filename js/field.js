/* The moving background: a silk ribbon of points that gathers into the R logo while you scroll the hero.
   main.js sets field.morph, field.zoom and field.dim (all 0 to 1). */
const field = { morph: 0, zoom: 0, dim: 1, on: true };
(() => {
  const cv = document.getElementById("field");
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = innerWidth < 750;
  const strands = small ? 46 : 84, per = small ? 330 : 460, N = strands * per;

  /* Pick random spots inside the logo */
  const c2 = Object.assign(document.createElement("canvas"), { width: 168, height: 194 }).getContext("2d", { willReadFrequently: true });
  c2.scale(4, 4);
  c2.fill(new Path2D(cv.dataset.mark));
  const px = c2.getImageData(0, 0, 168, 194).data;
  const inside = [], edge = [];
  const at = (x, y) => x >= 0 && y >= 0 && x < 168 && y < 194 && px[(y * 168 + x) * 4 + 3] > 128;
  for (let y = 0; y < 194; y++) for (let x = 0; x < 168; x++) if (at(x, y)) (at(x - 2, y) && at(x + 2, y) && at(x, y - 2) && at(x, y + 2) ? inside : edge).push([x, y]);

  const data = new Float32Array(N * 7);
  for (let i = 0; i < N; i++) {
    const rim = Math.random() < .45;
    const set = rim ? edge : inside, [x, y] = set[Math.random() * set.length | 0];
    data.set([Math.random(), ((i % strands) / (strands - 1)) * 2 - 1, Math.random(), Math.random(),
      (x + Math.random() - 84) / 97, -(y + Math.random() - 97) / 97, rim ? Math.random() - .5 : (Math.random() < .5 ? -.5 : .5)], i * 7);
  }

  const vs = `
  attribute vec4 a; attribute vec3 m;
  uniform float T, M, Z, A, P, D; uniform vec2 C;
  varying float o, h;
  mat2 r(float t) { float c = cos(t), s = sin(t); return mat2(c, -s, s, c); }
  void main() {
    float u = fract(a.x + T * .010 * (.5 + a.w)), v = a.y;
    float tw = u * 4.4 + T * .11 + C.x * .35, w = 1.7 + .9 * sin(u * 3.3 + T * .16);
    vec3 q = vec3((u - .5) * 17., sin(u * 5.4 - T * .15) * 1.05 + v * w * cos(tw), cos(u * 3.4 + T * .12) * 1.5 + v * w * sin(tw));
    q.xy = r(.2) * q.xy; q.y -= .35 + C.y * .15;
    float fold = pow(abs(sin(tw + v * .8)), 2.);
    vec3 k = m * vec3(1., 1., .34) * 1.5 * min(1., A * 1.25);
    float t = sin(T * .5) * .55 + C.x * .3; k.xz = r(t) * k.xz;
    float e = clamp(M * 1.7 - a.z * .7, 0., 1.); e = e * e * (3. - 2. * e);
    float s = sin(e * 3.1416);
    vec3 p = mix(q, k, e);
    p.xy = r(s * .9) * p.xy; p.z += s * (a.w - .5) * 2.4;
    float d = 7. - Z * 6.7 - p.z;
    gl_Position = vec4(p.x * 1.9 / A, p.y * 1.9, 0., d);
    gl_PointSize = clamp(P * (1. + a.z) * 6. / max(d, .1), 1., 14.);
    float ends = smoothstep(0., .12, u) * smoothstep(1., .88, u);
    o = mix(ends * (.22 + .8 * fold) * (.5 + .5 * a.w), .34 + .4 * a.w, e) * D * smoothstep(.1, 1.2, d);
    h = mix(fold, .7, e);
  }`;
  const fs = `
  precision mediump float; varying float o, h;
  void main() {
    float d = length(gl_PointCoord - .5);
    gl_FragColor = vec4(mix(vec3(.38, .74, .72), vec3(1.), h), 1.) * o * smoothstep(.5, .15, d);
  }`;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  [["a", 4, 0], ["m", 3, 16]].forEach(([n, size, off]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 28, off); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const U = Object.fromEntries(["T", "M", "Z", "A", "P", "D", "C"].map((n) => [n, gl.getUniformLocation(prog, n)]));

  let w = 0, H = 0, dpr = 1;
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.5);
    w = cv.clientWidth; H = cv.clientHeight;
    cv.width = w * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
  };
  addEventListener("resize", () => { size(); if (still) draw(); });
  let mx = 0, my = 0, cx = 0, cy = 0;
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  const cur = { morph: 0, zoom: 0, dim: 0 };
  let T = 20, last = 0;
  const draw = () => {
    gl.uniform1f(U.T, T); gl.uniform1f(U.M, cur.morph); gl.uniform1f(U.Z, cur.zoom); gl.uniform1f(U.A, w / H);
    gl.uniform1f(U.P, dpr * H / 800); gl.uniform1f(U.D, cur.dim); gl.uniform2f(U.C, cx, cy);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, N);
  };
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!field.on) return;
    T += dt;
    const e = 1 - Math.exp(-dt * 7);
    for (const n in cur) cur[n] += (field[n] - cur[n]) * e;
    cx += (mx - cx) * e * .4; cy += (my - cy) * e * .4;
    draw();
  };
  size();
  if (still) { cur.dim = .8; draw(); } else requestAnimationFrame(tick);
})();
