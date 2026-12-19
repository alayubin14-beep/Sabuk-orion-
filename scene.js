/* Data bintang, jalur kamera sinematik, dan renderer WebGL2 */
(function () {
  const E = window.EARTHORIA;
  const D2R = Math.PI / 180;

  // ---------- util vektor ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // RA (jam), Dec (derajat), jarak (tahun cahaya) -> koordinat ekuatorial 3D
  function radec(raH, decD, d) {
    const a = raH * 15 * D2R, de = decD * D2R, c = Math.cos(de);
    return [c * Math.cos(a) * d, c * Math.sin(a) * d, Math.sin(de) * d];
  }

  // ---------- data bintang (perkiraan, tahun cahaya) ----------
  // Tiga bintang sabuk: radius adalah skala sinematik (bukan skala sebenarnya).
  const S = [
    { name: 'Alnitak',    ra: 5 + 40.76 / 60, dec: -1.9426, d: 1260, R: 1.00, col: [0.58, 0.72, 1.00], gain: 1.00, seed: 1.3 },
    { name: 'Alnilam',    ra: 5 + 36.21 / 60, dec: -1.2019, d: 2000, R: 1.25, col: [0.64, 0.77, 1.00], gain: 1.25, seed: 4.1 },
    { name: 'Mintaka',    ra: 5 + 32.00 / 60, dec: -0.2991, d: 1200, R: 0.85, col: [0.56, 0.70, 1.00], gain: 0.95, seed: 7.7 },
    { name: 'Betelgeuse', ra: 5 + 55.17 / 60, dec:  7.4071, d:  550, R: 0, col: [1.00, 0.52, 0.28], gain: 1.15, seed: 0 },
    { name: 'Rigel',      ra: 5 + 14.53 / 60, dec: -8.2016, d:  860, R: 0, col: [0.70, 0.80, 1.00], gain: 1.30, seed: 0 },
    { name: 'Bellatrix',  ra: 5 + 25.13 / 60, dec:  6.3497, d:  250, R: 0, col: [0.65, 0.78, 1.00], gain: 0.85, seed: 0 },
    { name: 'Saiph',      ra: 5 + 47.76 / 60, dec: -9.6696, d:  650, R: 0, col: [0.62, 0.75, 1.00], gain: 0.80, seed: 0 },
    { name: 'Meissa',     ra: 5 + 35.14 / 60, dec:  9.9342, d: 1100, R: 0, col: [0.66, 0.78, 1.00], gain: 0.70, seed: 0 }
  ];
  S.forEach((s) => (s.p = radec(s.ra, s.dec, s.d)));
  // pendamping Mintaka (sistem ganda), posisi dihitung tiap frame
  S.push({ name: 'Mintaka B', R: 0.6, col: [0.52, 0.68, 1.0], gain: 0.6, seed: 9.9, p: [0, 0, 0] });
  const P0 = S[0].p, P1 = S[1].p, P2 = S[2].p.slice();
  S[8].p = P2.slice();

  // kerangka: F = arah ke sabuk, U = utara langit, Rr = kanan
  const F = norm(P1);
  const U = norm(sub([0, 0, 1], mul(F, F[2])));
  const Rr = cross(F, U);

  // posisi relatif target: az=0/el=0 => kamera di sisi Bumi, menatap target
  function orb(T, dist, az, el) {
    const a = az * D2R, e = el * D2R;
    const dir = add(add(mul(mul(F, -1), Math.cos(e) * Math.cos(a)), mul(Rr, Math.cos(e) * Math.sin(a))), mul(U, Math.sin(e)));
    return mul(dir, dist);
  }
  const eye = (T) => mul(T, -1); // kamera tepat di Bumi

  // ---------- jalur kamera (f = pecahan durasi narasi) ----------
  const NREF = 181.66;                       // durasi audio acuan (detik)
  // K(detik, titik pandang, posisi relatif kamera, fov, opsi)
  const K = (s, look, rel, fov, o) => Object.assign({ f: s / NREF, look, rel, fov, up: 0, beams: 0, lines: 0, earth: 0, exp: 1, neb: 1 }, o || {});
  const mid = mul(P1, 0.5);
  const far = mul(P1, 0.45);
  // titik pandang akhir digeser agar Orion berada di bagian atas bingkai (ruang untuk judul)
  const LL = sub(P1, mul(U, 230));
  // Waktu dipetakan ke jeda audio VEGA (naskah dari pengguna). Lihat NASKAH.md.
  const KEYS = [
    // 0-10,8 hook: langit malam, mendekati sabuk
    K(0.0, P1, eye(P1), 62),
    K(6.0, P1, eye(P1), 46),
    K(10.8, P1, eye(P1), 38),
    // 11,7-19,7 Sabuk Orion bagian dari rasi Orion
    K(15.0, LL, eye(LL), 37, { lines: 0.9 }),
    K(19.7, LL, eye(LL), 33, { lines: 1 }),
    // 20-32 tiga nama, dari Bumi tampak satu garis
    K(24.2, P1, eye(P1), 14, { lines: 0.15 }),
    K(28.5, P1, eye(P1), 9),
    K(34.0, P1, eye(P1), 7),
    // 35-50 jarak sebenarnya berbeda: tampak samping + sinar cahaya
    K(41.0, mid, orb(mid, 2600, 90, 12), 36, { up: 1, beams: 1, earth: 1 }),
    K(49.6, mid, orb(mid, 2900, 100, 20), 36, { up: 1, beams: 1, earth: 1 }),
    // 54-65 Alnitak (dan nebula di sekitarnya)
    K(54.4, P0, orb(P0, 45, 15, 6), 30, { beams: 0.2, neb: 2.2 }),
    K(59.0, P0, orb(P0, 5.2, 35, 8), 34, { exp: 0.85, neb: 2.8 }),
    K(65.5, P0, orb(P0, 4.4, 70, 4), 34, { exp: 0.85, neb: 2.8 }),
    // 66-81 Alnilam
    K(68.0, P1, orb(P1, 60, 25, 5), 30),
    K(72.0, P1, orb(P1, 6.4, 40, 8), 34, { exp: 0.85 }),
    K(80.8, P1, orb(P1, 5.6, 85, 2), 34, { exp: 0.85 }),
    // 82-89 Mintaka (sistem ganda)
    K(83.0, P2, orb(P2, 60, 20, 5), 30),
    K(85.5, P2, orb(P2, 12.0, 35, 8), 34, { exp: 0.9 }),
    K(89.0, P2, orb(P2, 11.0, 70, 4), 34, { exp: 0.9 }),
    // 89-103 suhu tinggi, warna biru-putih: menjauh perlahan
    K(95.0, P2, orb(P2, 45, 80, 4), 30),
    K(100.0, P1, eye(P1), 11),
    // 103-131 bintang masif: umur singkat, supernova (tanpa menampilkan ledakan)
    K(112.6, P1, eye(P1), 6.5),
    K(125.0, P1, eye(P1), 4.5),
    K(131.0, P1, eye(P1), 3.4),
    // 131-143 cahaya menempuh ruang dan waktu
    K(136.0, far, orb(far, 7000, 115, 28), 40, { up: 0.8, beams: 1, earth: 1 }),
    K(143.5, far, orb(far, 11000, 125, 38), 46, { up: 0.4, beams: 0.8, earth: 1 }),
    // 143-157 kembali ke Bumi
    K(150.0, P1, eye(P1), 20, { beams: 0.35, earth: 0.3 }),
    K(156.0, P1, eye(P1), 12),
    // 158-181 ingat namanya, Orion utuh
    K(160.0, LL, eye(LL), 24, { lines: 0.4 }),
    K(165.0, LL, eye(LL), 34, { lines: 1 }),
    K(175.0, LL, eye(LL), 39, { lines: 1 }),
    K(190.0, LL, eye(LL), 37, { lines: 1 })
  ];

  // vektor parameter: look(3) dir(3) logLen logFov up beams lines earth exp neb
  function pack(k) {
    const l = len(k.rel), d = norm(k.rel);
    return [k.look[0], k.look[1], k.look[2], d[0], d[1], d[2], Math.log(l), Math.log(k.fov), k.up, k.beams, k.lines, k.earth, k.exp, k.neb];
  }
  const PK = KEYS.map(pack);

  function evalTrack(t, N) {
    const n = KEYS.length;
    const T = KEYS.map((k) => k.f * N);
    if (t <= T[0]) return PK[0].slice();
    if (t >= T[n - 1]) return PK[n - 1].slice();
    let i = 0;
    while (i < n - 2 && t >= T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h;
    const i0 = Math.max(i - 1, 0), i3 = Math.min(i + 2, n - 1);
    const out = new Array(PK[0].length);
    const u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
    for (let c = 0; c < out.length; c++) {
      // titik pandang (c<3): ease-in/out murni agar tidak melenceng saat berpindah bintang
      const m1 = c < 3 ? 0 : (PK[i + 1][c] - PK[i0][c]) / (T[i + 1] - T[i0] || 1);
      const m2 = c < 3 ? 0 : (PK[i3][c] - PK[i][c]) / (T[i3] - T[i] || 1);
      out[c] = h00 * PK[i][c] + h10 * h * m1 + h01 * PK[i + 1][c] + h11 * h * m2;
    }
    return out;
  }

  // ---------- WebGL ----------
  function compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n'));
    return s;
  }
  function program(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    p.u = {};
    p.loc = (n) => (n in p.u ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)));
    return p;
  }

  function mulberry(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  E.Scene = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 tidak tersedia di browser ini.');
    this.gl = gl; this.canvas = canvas;
    const sky = program(gl, E.SHADERS.vert, E.SHADERS.frag);
    const pts = program(gl, E.SHADERS.ptVert, E.SHADERS.ptFrag);
    this.sky = sky; this.pts = pts;

    // quad layar penuh
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vaoSky = gl.createVertexArray();
    gl.bindVertexArray(this.vaoSky);
    const la = gl.getAttribLocation(sky, 'aPos');
    gl.enableVertexAttribArray(la);
    gl.vertexAttribPointer(la, 2, gl.FLOAT, false, 0, 0);

    // bintang medan 3D
    const rnd = mulberry(20241219), N = 3200, data = new Float32Array(N * 5);
    for (let i = 0; i < N; i++) {
      const r = 5200 * Math.cbrt(rnd()), th = Math.acos(2 * rnd() - 1), ph = 2 * Math.PI * rnd();
      data[i * 5] = r * Math.sin(th) * Math.cos(ph);
      data[i * 5 + 1] = r * Math.sin(th) * Math.sin(ph);
      data[i * 5 + 2] = r * Math.cos(th);
      data[i * 5 + 3] = 0.25 + Math.pow(rnd(), 2.2) * 1.5;
      data[i * 5 + 4] = rnd();
    }
    this.nPts = N;
    const pb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    this.vaoPts = gl.createVertexArray();
    gl.bindVertexArray(this.vaoPts);
    const a1 = gl.getAttribLocation(pts, 'aPos'), a2 = gl.getAttribLocation(pts, 'aAttr');
    gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a2, 2, gl.FLOAT, false, 20, 12);
    gl.bindVertexArray(null);

    this.nebA = norm(radec(5 + 35.4 / 60, -5.39, 1));
    this.nebB = norm(radec(5 + 41.0 / 60, -2.45, 1));
  };

  E.Scene.prototype.resize = function (w, h) {
    this.canvas.width = w; this.canvas.height = h;
    this.gl.viewport(0, 0, w, h);
  };

  // t = detik video, N = durasi narasi
  E.Scene.prototype.render = function (t, N) {
    const gl = this.gl, W = this.canvas.width, H = this.canvas.height;
    const v = evalTrack(t, N);
    const look = [v[0], v[1], v[2]];
    const dir = norm([v[3], v[4], v[5]]);
    const L = Math.exp(v[6]);
    const fovDeg = Math.exp(v[7]);
    const upMix = Math.min(Math.max(v[8], 0), 1);
    const beams = Math.min(Math.max(v[9], 0), 1);
    const lines = Math.min(Math.max(v[10], 0), 1);
    const earth = Math.min(Math.max(v[11], 0), 1);
    const expo = v[12];
    const nebI = Math.max(v[13], 0);

    // Mintaka: dua bintang saling mengorbit pusat massa bersama
    const oa = t * 0.8, off = add(mul(Rr, Math.cos(oa)), mul(U, Math.sin(oa)));
    S[2].p = add(P2, mul(off, 1.0));
    S[8].p = sub(P2, mul(off, 2.3));
    const pos = add(look, mul(dir, L));
    let fwd = norm(sub(look, pos));
    const upRef = norm(add(mul(U, 1 - upMix), mul(F, upMix)));
    let right = norm(cross(fwd, upRef));
    let up = cross(right, fwd);
    // getaran kamera sangat halus (handheld sinematik)
    const tanH = Math.tan(fovDeg * D2R / 2);
    const jx = tanH * 0.006 * Math.sin(t * 0.61 + 1.3), jy = tanH * 0.005 * Math.cos(t * 0.47);
    fwd = norm(add(fwd, add(mul(right, jx), mul(up, jy))));
    right = norm(cross(fwd, upRef));
    up = cross(right, fwd);

    // foton bergerak (kecepatan sama => bintang dekat tiba lebih dulu)
    const phSpeed = 240, cycle = 2000 / phSpeed + 3.0;
    const phase = ((t - 0.0) % cycle + cycle) % cycle;
    const photon = phase * phSpeed;

    this.pose = { pos, look, L, fovDeg, dir, rel0: sub(S[0].p, pos) };
    const rel = new Float32Array(27), R = new Float32Array(9), C = new Float32Array(27), G = new Float32Array(9), SD = new Float32Array(9);
    for (let i = 0; i < 9; i++) {
      const r = sub(S[i].p, pos);
      rel.set(r, i * 3); R[i] = S[i].R; C.set(S[i].col, i * 3); G[i] = S[i].gain; SD[i] = S[i].seed;
    }
    const earthRel = mul(pos, -1);

    let fade = Math.min(1, Math.max(0, (t - 0.1) / 1.6));
    fade = fade * fade * (3 - 2 * fade);

    gl.disable(gl.BLEND);
    gl.useProgram(this.sky);
    const sk = this.sky;
    gl.uniform2f(sk.loc('uRes'), W, H);
    gl.uniform1f(sk.loc('uTime'), t);
    gl.uniform3fv(sk.loc('uRight'), right); gl.uniform3fv(sk.loc('uUp'), up); gl.uniform3fv(sk.loc('uFwd'), fwd);
    gl.uniform1f(sk.loc('uTan'), tanH);
    gl.uniform3fv(sk.loc('uS[0]'), rel);
    gl.uniform1fv(sk.loc('uR[0]'), R);
    gl.uniform3fv(sk.loc('uC[0]'), C);
    gl.uniform1fv(sk.loc('uGain[0]'), G);
    gl.uniform1fv(sk.loc('uSeed[0]'), SD);
    gl.uniform3fv(sk.loc('uEarth'), earthRel);
    gl.uniform1f(sk.loc('uEarthOn'), earth);
    gl.uniform1f(sk.loc('uBeams'), beams);
    gl.uniform1f(sk.loc('uLines'), lines);
    gl.uniform1f(sk.loc('uPhoton'), photon);
    gl.uniform1f(sk.loc('uNeb'), nebI);
    gl.uniform1f(sk.loc('uExposure'), expo);
    gl.uniform1f(sk.loc('uFade'), fade);
    gl.uniform3fv(sk.loc('uNeb1'), this.nebA);
    gl.uniform3fv(sk.loc('uNeb2'), this.nebB);
    gl.bindVertexArray(this.vaoSky);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // bintang medan (aditif)
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(this.pts);
    const p = this.pts;
    gl.uniform3fv(p.loc('uCam'), pos);
    gl.uniform3fv(p.loc('uRight'), right); gl.uniform3fv(p.loc('uUp'), up); gl.uniform3fv(p.loc('uFwd'), fwd);
    gl.uniform1f(p.loc('uTan'), tanH);
    gl.uniform1f(p.loc('uAspect'), W / H);
    gl.uniform1f(p.loc('uPx'), H / 1280);
    gl.uniform1f(p.loc('uFade'), fade * 0.9);
    gl.uniform3fv(p.loc('uHero[0]'), rel.subarray(0, 9));
    gl.uniform1fv(p.loc('uHeroR[0]'), R.subarray(0, 3));
    gl.bindVertexArray(this.vaoPts);
    gl.drawArrays(gl.POINTS, 0, this.nPts);
    gl.bindVertexArray(null);
  };
})();
