/*
 * The film: one WebGL2 stage behind the hero and the nine shots.
 *
 * Every plate in assets/plates is packed: colour on top (1280x720), estimated depth and
 * normals side by side below it (640x360 each). From those three the shaders can
 *   - shift the picture with the camera (parallax by depth),
 *   - light it with the visitor's key light, with shadows traced through the depth,
 *   - set the title inside the shot, behind whatever stands in front of it,
 *   - crumble one shot into dust and settle the same dust into the next one,
 *   - stand the shot up as a point cloud for the Technical Overview.
 */
(() => {
  'use strict';

  const PLATE = 16 / 9;
  const FOCAL = 1.25;
  const FAR = 3.4;   // distance of disparity 0
  const NEAR = 1.0;  // distance of disparity 1

  const COMMON = `
  precision highp float;
  precision highp sampler2D;
  const float PLATE = ${PLATE.toFixed(6)};
  const float FOCAL = ${FOCAL.toFixed(4)};
  vec3 plateCol(sampler2D s, vec2 uv) { uv = clamp(uv, vec2(.001), vec2(.999)); return texture(s, vec2(uv.x, uv.y * .66667)).rgb; }
  float plateDisp(sampler2D s, vec2 uv) { uv = clamp(uv, vec2(.004), vec2(.996)); return texture(s, vec2(uv.x * .5, .66667 + uv.y * .33333)).r; }
  vec3 plateNrm(sampler2D s, vec2 uv) { uv = clamp(uv, vec2(.004), vec2(.996)); return texture(s, vec2(.5 + uv.x * .5, .66667 + uv.y * .33333)).rgb * 2. - 1.; }
  float invZ(float d) { return mix(${(1 / FAR).toFixed(5)}, ${(1 / NEAR).toFixed(5)}, d); }
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  // When a pixel lets go (0 first, 1 last): cloudy noise carried by a wind from one side.
  float release(vec2 uv, float seed) {
    float n = vnoise(uv * vec2(9., 5.) + seed) * .5 + vnoise(uv * vec2(34., 19.) + seed) * .3 + hash(floor(uv * vec2(640., 360.)) + seed) * .2;
    float side = mod(seed, 2.) < 1. ? uv.x : 1. - uv.x;
    return clamp(mix(n, side, .5) * 1.12 - .06, 0., 1.);
  }`;

  const QUAD_VS = `#version 300 es
  in vec2 p; out vec2 q; uniform float uAsp;
  void main() { q = p * .5 * vec2(uAsp, -1.); gl_Position = vec4(p, 0., 1.); }`;

  // The shot itself: one full-screen pass per plate.
  const PLATE_FS = `#version 300 es
  ${COMMON}
  in vec2 q; out vec4 o;
  uniform sampler2D uTex, uTitle;
  uniform vec2 uCam, uPan, uShift, uLight;
  uniform vec4 uTitleBox;            // centre xy, size xy in plate units
  uniform vec3 uGel, uTitleCol;
  uniform float uS, uTitleDisp, uTitleOn, uEdge, uSeed, uDir, uAmb, uPower, uShadows, uView, uFeather, uTime, uKey, uGhost, uSoft;

  vec2 toUv(vec2 r) { return vec2(r.x / PLATE + .5, r.y + .5); }

  void main() {
    vec2 r0 = (q - uShift) * uS + uPan;
    // find the point of the plate that the moved camera sees at this pixel
    vec2 r = r0;
    for (int i = 0; i < 6; i++) r = r0 + uCam * (invZ(plateDisp(uTex, toUv(r))) - .55);
    vec2 uv = toUv(r);
    float d = plateDisp(uTex, uv);

    // dissolve
    float rel = release(uv, uSeed);
    float edge = uEdge * 1.08 - .04;
    float keep = smoothstep(rel - .012, rel + .012, edge);
    if (uSoft > 0.) {
      // the plain change of shot: the distance arrives first, the foreground last, through fine film grain
      float when = d * .3 + vnoise(uv * vec2(3., 2.) + uSeed) * .4 + hash(gl_FragCoord.xy + fract(uTime) * 61.) * .06;
      keep = smoothstep(when - uSoft, when + uSoft, mix(-uSoft, .76 + uSoft, uEdge));
    }
    if (uDir > 0.) keep = 1. - keep;
    float a = max(keep, uGhost);
    if (uFeather > 0.) {
      float n = vnoise(r * 14.) * .05 + vnoise(r * 60.) * .03;
      a *= smoothstep(.5, .5 - uFeather, abs(r.y) + n);
    }
    if (a < .004) discard;

    vec3 col = plateCol(uTex, uv);
    vec3 N = plateNrm(uTex, uv);
    N = normalize(vec3(N.xy * 1.9, N.z));

    vec3 outc;
    if (uView > 1.5) outc = normalize(vec3(N.xy, N.z)) * .5 + .5;
    else if (uView > .5) outc = vec3(pow(d, .9));
    else {
      // the title stands in the shot at its own depth
      vec2 rt = r0 + uCam * (invZ(uTitleDisp) - .55);
      vec2 tuv = (rt - uTitleBox.xy) / uTitleBox.zw + .5;
      float t = 0.;
      if (uTitleOn > 0. && tuv.x > 0. && tuv.x < 1. && tuv.y > 0. && tuv.y < 1.) {
        float front = smoothstep(uTitleDisp - .05, uTitleDisp + .05, d);
        // against a bright sky a luma key finds the fine edges that the depth misses
        if (uKey > 0.) front = max(front, 1. - smoothstep(uKey - .09, uKey + .03, dot(col, vec3(.3, .59, .11))));
        t = texture(uTitle, tuv).r * uTitleOn * (1. - front);
      }

      vec2 lr = (uLight - uShift) * uS + uPan;
      vec2 toL = lr - r;
      float dist2 = dot(toL, toL);
      vec3 L = normalize(vec3(toL.x, -toL.y, .34));
      float lam = max(dot(N, L), 0.);
      float spec = pow(max(dot(N, normalize(L + vec3(0, 0, 1))), 0.), 34.);
      float att = 1. / (1. + dist2 * 7.);
      float solid = mix(.4, 1., smoothstep(.0, .12, d));

      float sh = 1.;
      if (uShadows > 0.) {
        float j = hash(gl_FragCoord.xy + uTime);
        for (int i = 0; i < 14; i++) {
          float k = (float(i) + j) / 14.;
          float ds = plateDisp(uTex, toUv(r + toL * k * .8));
          sh -= smoothstep(.05, .22, ds - d - k * .16) * .16;
        }
        sh = clamp(sh, 0., 1.);
      }

      vec3 lin = pow(col, vec3(2.2));
      vec3 lit = uGel * att * uPower;
      outc = lin * uAmb + lit * solid * mix(.55, 1., sh) * sh * (lin * (lam * 2.1 + .25) + pow(lin, vec3(.55)) * lam * .05 + spec * .07 * (lin + .05));

      vec3 tc = pow(uTitleCol, vec3(2.2));
      vec3 tl = tc * (.82 + uGel * att * uPower * 1.3);
      outc = mix(outc, tl, t);
      // the lamp's own glow in the haze
      outc += uGel * exp(-dist2 * 60.) * .16 * uPower + uGel * exp(-dist2 * 7.) * .02 * uPower;
      outc = outc / (1. + max(outc - .75, 0.) * .6);
      outc = pow(outc, vec3(.45454));
      // the torn edge catches the light
      float rim = (1. - smoothstep(0., .05, abs(edge - rel))) * step(.001, uEdge) * step(uEdge, .999) * step(uSoft, 0.);
      outc += uGel * rim * .35 * (.4 + outc);
    }
    o = vec4(outc * a, a);
  }`;

  // Dust: the same points leave shot A and settle as shot B. In the Technical Overview they are the shot.
  const DUST_VS = `#version 300 es
  ${COMMON}
  uniform sampler2D uA, uB;
  uniform ivec2 uGrid;
  uniform vec2 uCam, uPanA, uPanB, uShift;
  uniform vec3 uGel, uOrbit;         // yaw, pitch, dolly
  uniform float uS, uT, uSeedA, uSeedB, uTech, uTime, uAsp, uPx, uView, uAmb;
  uniform vec3 uId;
  out vec4 vCol;

  vec3 unproject(vec2 r, float d) { float z = 1. / invZ(d); return vec3(r * z / FOCAL, z); }

  void main() {
    int i = gl_VertexID;
    vec2 cell = vec2(i % uGrid.x, i / uGrid.x);
    float h1 = hash(cell + 7.), h2 = hash(cell + 91.);
    vec2 uv = (cell + .5) / vec2(uGrid);
    vec2 r = vec2((uv.x - .5) * PLATE, uv.y - .5);

    float tr = .66 * (release(uv, uSeedA) + .04) / 1.08;
    float ts = max(.34 + .66 * (release(uv, uSeedB) + .04) / 1.08, tr + .14);
    float a = clamp((uT - tr) / (ts - tr), 0., 1.);
    float fly = sin(a * 3.14159);
    float moving = step(.0001, a) * step(a, .9999);

    float dA = plateDisp(uA, uv), dB = plateDisp(uB, uv);
    vec3 PA = unproject(r, dA), PB = unproject(r, dB);
    float e = a * a * (3. - 2. * a);
    vec3 P = mix(PA, PB, e);
    float side = mod(uSeedA, 2.) < 1. ? 1. : -1.;
    vec2 sw = vec2(vnoise(uv * 6. + a * 2.4 + uSeedA), vnoise(uv * 6. - a * 2.1 + 40.)) - .5;
    P.x += fly * (side * (.25 + h1 * .75) * .7 + sw.x * 1.1);
    P.y += fly * (sw.y * 1.2 - .22 * h2);
    P.z -= fly * (h1 * h1 * 1.1) * min(1., P.z * .6);
    P.z = max(P.z, .35);

    vec3 col = mix(plateCol(uA, uv), plateCol(uB, uv), e);
    if (uView > 2.5) col = uId * (.25 + .9 * dot(col, vec3(.3, .6, .1)));
    float nearness = mix(dA, dB, e);

    // orbit round the middle of the set
    vec3 piv = vec3(0., 0., 1.75);
    vec3 V = P - piv;
    float cy = cos(uOrbit.x), sy = sin(uOrbit.x), cp = cos(uOrbit.y), sp = sin(uOrbit.y);
    V = vec3(cy * V.x + sy * V.z, V.y, -sy * V.x + cy * V.z);
    V = vec3(V.x, cp * V.y + sp * V.z, -sp * V.y + cp * V.z);
    V += piv; V.z += uOrbit.z;
    vec2 pr = V.xy * FOCAL / max(V.z, .05) - uCam * (1. / max(V.z, .05) - .55);
    vec2 pan = mix(uPanA, uPanB, e) * (1. - uTech);
    vec2 s = (pr - pan) / uS + uShift;
    gl_Position = vec4(s.x / (uAsp * .5), -s.y * 2., clamp(V.z / 8., 0., 1.) * 2. - 1., 1.);

    float cellPx = uPx / uS / float(uGrid.y);
    float size = cellPx * mix(1.15, 1.75 * 2.3 / max(V.z, .3) * (.6 + .5 * nearness), uTech);
    size *= 1. + fly * .25 + fly * pow(h2, 30.) * 6.;
    float vis = max(moving, uTech);
    float alpha = mix(1., (.5 + .5 * h1) * mix(1., .35, step(.95, h2)), fly);
    col = pow(pow(col, vec3(2.2)) * mix(uAmb, 1., uTech), vec3(.45454));
    col += uGel * fly * h1 * .22;
    // under the title and far from the lens the dust thins out
    if (vis < .5 || V.z < .12) { gl_Position = vec4(2., 2., 2., 1.); size = 0.; }
    // in tech the cloud builds up point by point
    if (uTech > 0. && moving < .5 && h1 > uTech * 1.02) gl_Position = vec4(2., 2., 2., 1.);
    gl_PointSize = max(size, 1.);
    vCol = vec4(col, alpha);
  }`;
  const DUST_FS = `#version 300 es
  precision highp float; in vec4 vCol; out vec4 o; uniform float uTech;
  void main() {
    vec2 c = gl_PointCoord - .5; float d = dot(c, c);
    if (uTech > .5) { if (d > .25) discard; o = vec4(vCol.rgb, 1.); return; }
    float a = vCol.a * (vCol.a > .98 ? 1. : smoothstep(.25, .06, d));
    o = vec4(vCol.rgb * a, a * .9);
  }`;

  // Motes hanging in the beam, seen only where the light reaches them.
  const MOTE_VS = `#version 300 es
  ${COMMON}
  uniform float uTime, uAsp, uPx, uAmt; uniform vec2 uCam, uLight; uniform vec3 uGel; out vec4 vCol;
  void main() {
    float i = float(gl_VertexID);
    float a = hash(vec2(i, 1.)), b = hash(vec2(i, 2.)), c = hash(vec2(i, 3.));
    float z = mix(.35, 1.6, c);
    vec2 s = vec2(fract(a + uTime * (.004 + .008 * b) + sin(uTime * .2 + i) * .008), fract(b - uTime * (.006 + .01 * a))) - .5;
    s = s * vec2(uAsp, 1.) * 1.1 - uCam * .5 / z;
    vec2 d = s - uLight;
    float l = exp(-dot(d, d) * 9.) + .05;
    gl_Position = vec4(s.x / (uAsp * .5), -s.y * 2., 0., 1.);
    gl_PointSize = max(1.5, uPx * mix(.0022, .011, pow(1. - c, 5.)));
    vCol = vec4(uGel, l * (.35 + .65 * sin(uTime * (1. + a * 2.) + i)) * mix(.8, .25, pow(1. - c, 5.)) * uAmt);
  }`;
  const MOTE_FS = `#version 300 es
  precision highp float; in vec4 vCol; out vec4 o;
  void main() { float a = smoothstep(.5, .1, length(gl_PointCoord - .5)) * max(vCol.a, 0.); o = vec4(vCol.rgb * a, 0.); }`;

  // Rig lines and the title card in the point-cloud view.
  const RIG_VS = `#version 300 es
  in vec3 p; in vec2 t; out vec2 vt; uniform vec3 uOrbit; uniform vec2 uShift; uniform float uS, uAsp;
  void main() {
    vec3 piv = vec3(0., 0., 1.75), V = p - piv;
    float cy = cos(uOrbit.x), sy = sin(uOrbit.x), cp = cos(uOrbit.y), sp = sin(uOrbit.y);
    V = vec3(cy * V.x + sy * V.z, V.y, -sy * V.x + cy * V.z);
    V = vec3(V.x, cp * V.y + sp * V.z, -sp * V.y + cp * V.z);
    V += piv; V.z += uOrbit.z;
    vec2 pr = V.xy * ${FOCAL.toFixed(4)} / uS + uShift * V.z;
    gl_Position = vec4(pr.x / (uAsp * .5), -pr.y * 2., (V.z / 8. * 2. - 1.) * V.z, V.z); vt = t;
  }`;
  const RIG_FS = `#version 300 es
  precision highp float; in vec2 vt; out vec4 o; uniform vec4 uCol; uniform sampler2D uTitle; uniform float uUse;
  void main() { float a = uCol.a * (uUse > .5 ? texture(uTitle, vt).g : 1.); if (a < .02) discard; o = vec4(uCol.rgb * a, a); }`;

  // A single picture under the key light (the portraits).
  const LIT_FS = `#version 300 es
  ${COMMON}
  in vec2 q; out vec4 o; uniform sampler2D uTex; uniform vec2 uLight; uniform vec3 uGel; uniform float uAsp;
  void main() {
    vec2 uv = q / vec2(uAsp, 1.) + .5;
    float d = plateDisp(uTex, uv);
    vec2 toL = uLight - q;
    uv += clamp(uLight, vec2(-1.), vec2(1.)) * (d - .5) * .022;
    vec3 lin = pow(plateCol(uTex, uv), vec3(2.2));
    vec3 N = plateNrm(uTex, uv); N = normalize(vec3(N.xy * 1.7, N.z));
    vec3 L = normalize(vec3(toL.x, -toL.y, .4));
    float lam = max(dot(N, L), 0.), att = 1. / (1. + dot(toL, toL) * 3.);
    vec3 c = lin * .55 + uGel * att * (lin * (lam * 2.4 + .2) + pow(lin, vec3(.6)) * lam * .06);
    o = vec4(pow(c / (1. + max(c - .75, 0.) * .6), vec3(.45454)), 1.);
  }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 't');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);

  /*
   * scenes: [{ plate, title: { path, box: [x, y, w], disp, color }, amb, id }]
   * still: never play video (reduced motion, data saver).
   */
  window.createFilm = function createFilm(canvas, scenes, { still = false } = {}) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    let P;
    try {
      P = { plate: program(gl, QUAD_VS, PLATE_FS), dust: program(gl, DUST_VS, DUST_FS), mote: program(gl, MOTE_VS, MOTE_FS), rig: program(gl, RIG_VS, RIG_FS) };
    } catch (err) { console.warn('film: shaders unavailable', err); return null; }

    const quadVao = gl.createVertexArray();
    gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const emptyVao = gl.createVertexArray();
    const rigVao = gl.createVertexArray();
    const rigBuf = gl.createBuffer();
    gl.bindVertexArray(rigVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, rigBuf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);

    const tex = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 8, 10, 255]));
      return t;
    };

    // Scenes that share a plate share its texture and video.
    const plates = new Map();
    const plateOf = (src) => {
      if (!plates.has(src)) plates.set(src, { src, tex: tex(), ready: null, video: null, seen: -1 });
      return plates.get(src);
    };
    const S = scenes.map((s) => ({ ...s, p: plateOf(s.plate), titleTex: null }));

    function loadStill(p) {
      p.ready = p.ready || new Promise((done) => {
        const img = new Image();
        img.onload = () => {
          if (p.seen < 0) { gl.bindTexture(gl.TEXTURE_2D, p.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); }
          p.ok = true; done(true);
        };
        img.onerror = () => done(false);
        img.src = `${p.src}.webp`;
      });
      return p.ready;
    }
    function loadVideo(p) {
      if (p.video || still) return;
      const v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.src = `${p.src}.mp4`;
      p.video = v;
    }
    function pullFrame(p) {
      const v = p.video;
      if (!v || v.readyState < 2 || v.currentTime === p.seen) return;
      p.seen = v.currentTime;
      gl.bindTexture(gl.TEXTURE_2D, p.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    }

    // Title texture: fill in red, outline in green.
    function titleTex(s) {
      if (s.titleTex || !s.title) return s.titleTex;
      const { w, h, d } = s.title.path;
      const c = document.createElement('canvas');
      const k = 2048 / (w + 12);
      c.width = 2048; c.height = Math.ceil((h + 12) * k);
      const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
      x.setTransform(k, 0, 0, k, 6 * k, 6 * k);
      x.globalCompositeOperation = 'lighter';
      const path = new Path2D(d);
      x.fillStyle = '#f00'; x.fill(path);
      x.strokeStyle = '#0f0'; x.lineWidth = 3; x.stroke(path);
      s.titleTex = tex();
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
      return s.titleTex;
    }

    let W = 0; let H = 0; let asp = 1; let quality = 1; let portrait = false;
    const quality2 = { slow: 0, last: 0 };
    function resize() {
      const w = canvas.clientWidth; const hgt = canvas.clientHeight;
      if (!w || !hgt) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * quality;
      W = Math.round(w * dpr); H = Math.round(hgt * dpr);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      asp = W / H; portrait = asp < 1;
    }

    // How the plate sits in the frame: cover on wide screens, a band on phones.
    // room is how far the shot makes way for the breakdown sheet beside it.
    function framing(room) {
      if (portrait) return { s: 1.62, shift: [0, -0.16 - 0.08 * room], feather: 0.09 };
      const cover = Math.min(1, PLATE / asp) * 0.93;
      return { s: cover + (1.34 - cover) * room, shift: [-0.23 * asp * room, -0.02 * room], feather: 0.1 * room };
    }

    // Titles are placed for a 16:10 window. Other shapes scale them to what is visible and keep
    // them clear of the bar.
    function titleBox(s, fr, pan) {
      const ti = s.title;
      const ratio = (ti.path.h + 12) / (ti.path.w + 12);
      if (portrait) {
        const b = ti.boxP || ti.box;
        return [b[0] + pan[0], b[1], b[2] * 1.012, b[2] * 1.012 * ratio];
      }
      const k = Math.min(1, fr.s / 0.93, (asp * fr.s) / 1.42);
      const w = ti.box[2] * 1.012; const hh = w * ratio;
      const off = ti.box[1] - hh / 2 - ((s.pan || 0) - 0.465);
      const clear = (76 / canvas.clientHeight) * fr.s;
      const top = pan[1] - fr.s / 2 + Math.max(off * k, clear);
      return [ti.box[0] * k, top + (hh * k) / 2, w * k, hh * k];
    }

    function use(pr) { gl.useProgram(pr.p); return pr.u; }
    function bind(unit, t, loc) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unit); }

    let active = [];
    /*
     * f: { pos, tech, view, light:[x,y] in screen heights from the centre, gel:[r,g,b], power, cam:[x,y], time }
     * pos is the place in the film: 3 is shot 3 at rest, 3.5 is half way to shot 4.
     */
    function render(f) {
      resize();
      if (!W) return;
      const i = clamp(Math.floor(f.pos), 0, S.length - 1);
      const t = i === S.length - 1 ? 0 : clamp(f.pos - i, 0, 1);
      const A = S[i]; const B = S[Math.min(i + 1, S.length - 1)];
      const near = [A, B, S[i - 1]].filter(Boolean);
      near.forEach((s) => { loadStill(s.p); });
      const want = t > 0.001 ? [A.p, B.p] : [A.p];
      want.forEach(loadVideo);
      active.forEach((p) => { if (!want.includes(p) && p.video) p.video.pause(); });
      active = [...new Set(want)];
      active.forEach((p) => { if (p.video && p.video.paused) p.video.play().catch(() => {}); pullFrame(p); });

      const flatView = f.view === 'depth' ? 1 : f.view === 'normal' ? 2 : 0;
      const cloud = f.view === 'points' || f.view === 'id';
      const tech = cloud ? f.tech : 0;
      const fr = framing(f.tech * clamp(f.pos, 0, 1));
      const viewCode = f.tech > 0.5 ? flatView : 0;

      gl.viewport(0, 0, W, H);
      gl.clearColor(0.027, 0.027, 0.035, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const pa = clamp(t / 0.66, 0, 1);
      const pb = clamp((t - 0.34) / 0.66, 0, 1);
      const pan = (k, drift) => (portrait ? [clamp((S[k].focus || 0) + drift * 0.16, -0.5, 0.5), 0] : [0, (S[k].pan || 0) * (1 - f.tech)]);
      const panA = pan(i, t); const panB = pan(Math.min(i + 1, S.length - 1), t - 1);

      // In Beautiful mode only the title shot turns to dust. Every later change is a quiet dissolve,
      // and one title is gone before the next one comes. The Technical Overview keeps the dust.
      const plain = !!f.plain && tech === 0 && i > 0;
      const ramp = (x) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };

      // surfaces
      const surf = 1 - tech;
      if (surf > 0.002) {
        const u = use(P.plate);
        gl.bindVertexArray(quadVao);
        gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uS, fr.s); gl.uniform2fv(u.uShift, fr.shift);
        gl.uniform1f(u.uFeather, fr.feather); gl.uniform2fv(u.uCam, f.cam); gl.uniform2fv(u.uLight, f.light);
        gl.uniform3fv(u.uGel, f.gel); gl.uniform1f(u.uTime, f.time % 100); gl.uniform1f(u.uView, viewCode);
        gl.uniform1f(u.uShadows, quality > 0.7 ? 1 : 0);
        const draw = (s, k, edge, dir, pn, ghost = 0, titleOn = 1) => {
          gl.uniform1f(u.uKey, s.key || 0); gl.uniform1f(u.uGhost, ghost);
          bind(0, s.p.tex, u.uTex);
          gl.uniform2fv(u.uPan, pn);
          gl.uniform1f(u.uSeed, k); gl.uniform1f(u.uEdge, edge); gl.uniform1f(u.uDir, dir);
          gl.uniform1f(u.uAmb, s.amb ?? 0.7); gl.uniform1f(u.uPower, f.power * (s.power ?? 1));
          const tt = titleTex(s);
          gl.uniform1f(u.uTitleOn, tt ? (1 - f.tech) * titleOn : 0);
          gl.uniform1f(u.uSoft, plain ? 0.4 : 0);
          if (tt) {
            const ti = s.title;
            bind(1, tt, u.uTitle);
            gl.uniform4fv(u.uTitleBox, titleBox(s, fr, pn));
            gl.uniform1f(u.uTitleDisp, ti.disp); gl.uniform3fv(u.uTitleCol, hex(ti.color));
          }
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
        if (tech > 0) {
          // the switch to points: the settled shot crumbles where it stands
          draw(t < 0.5 ? A : B, t < 0.5 ? i : i + 1, tech, 1, t < 0.5 ? panA : panB);
        } else if (plain) {
          draw(A, i, 0, 1, panA, 1, 1 - ramp(t / 0.36));
          if (t > 0.14) draw(B, i + 1.5, clamp((t - 0.14) / 0.72, 0, 1), -1, panB, 0, ramp((t - 0.64) / 0.36));
        } else {
          // a ghost of both shots stays under the dust, so the crossing is never a black hole
          const veil = 0.2 * Math.sin(Math.PI * t);
          draw(A, i, pa, 1, panA, veil * (1 - t));
          if (pb > 0) draw(B, i + 1 + 0.5, pb, -1, panB, veil * t * 1.4);
        }
      }

      // dust, or the whole cloud
      if ((t > 0 && t < 1 && !plain) || tech > 0) {
        const u = use(P.dust);
        gl.bindVertexArray(emptyVao);
        const small = portrait || quality < 0.7;
        const gx = small ? 352 : 640; const gy = small ? 198 : 360;
        bind(0, A.p.tex, u.uA); bind(1, B.p.tex, u.uB);
        gl.uniform2i(u.uGrid, gx, gy);
        gl.uniform2fv(u.uCam, tech > 0 ? f.cam.map((c) => c * (1 - tech)) : f.cam);
        gl.uniform2fv(u.uPanA, panA); gl.uniform2fv(u.uPanB, panB); gl.uniform2fv(u.uShift, fr.shift);
        gl.uniform3fv(u.uGel, f.gel); gl.uniform3fv(u.uId, hex((t < 0.5 ? A : B).id || '#8080ff'));
        gl.uniform3fv(u.uOrbit, f.orbit.map((o) => o * tech));
        gl.uniform1f(u.uS, fr.s); gl.uniform1f(u.uT, t); gl.uniform1f(u.uSeedA, i); gl.uniform1f(u.uSeedB, i + 1.5);
        gl.uniform1f(u.uTech, tech); gl.uniform1f(u.uTime, f.time); gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uPx, H);
        gl.uniform1f(u.uView, f.view === 'id' ? 3 : 0); gl.uniform1f(u.uAmb, ((A.amb ?? 0.7) + (B.amb ?? 0.7)) / 2);
        if (tech > 0.5) gl.enable(gl.DEPTH_TEST);
        gl.drawArrays(gl.POINTS, 0, gx * gy);
        gl.disable(gl.DEPTH_TEST);
      }

      if (tech > 0.02) drawRig(f, fr, tech, t < 0.5 ? A : B, t);

      if (f.tech < 0.98 && !still) {
        const u = use(P.mote);
        gl.bindVertexArray(emptyVao);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform1f(u.uTime, f.time); gl.uniform1f(u.uAsp, asp); gl.uniform1f(u.uPx, H); gl.uniform1f(u.uAmt, (1 - f.tech) * (0.8 + (plain ? 0 : 0.6) * Math.sin(Math.PI * t)));
        gl.uniform2fv(u.uCam, f.cam); gl.uniform2fv(u.uLight, f.light); gl.uniform3fv(u.uGel, f.gel);
        gl.drawArrays(gl.POINTS, 0, portrait ? 220 : 520);
      }
    }

    // The camera that shot the frame, its frustum, and the title standing at its depth.
    function drawRig(f, fr, tech, s, t) {
      const u = use(P.rig);
      gl.bindVertexArray(rigVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, rigBuf);
      gl.uniform3fv(u.uOrbit, f.orbit.map((o) => o * tech)); gl.uniform2fv(u.uShift, fr.shift);
      gl.uniform1f(u.uS, fr.s); gl.uniform1f(u.uAsp, asp);
      const c = (z) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * PLATE / 2 * z / FOCAL, y / 2 * z / FOCAL, z]);
      const n = c(0.42); const far = c(FAR);
      const v = [];
      const seg = (a, b) => v.push(...a, 0, 0, ...b, 0, 0);
      for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; seg([0, 0, 0.05], n[k]); seg(n[k], n[m]); seg(n[k], far[k]); seg(far[k], far[m]); }
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.DYNAMIC_DRAW);
      gl.uniform1f(u.uUse, 0); gl.uniform4f(u.uCol, 0.5, 0.5, 1, 0.55 * tech);
      gl.drawArrays(gl.LINES, 0, v.length / 5);
      const tt = titleTex(s);
      if (tt) {
        const ti = s.title; const z = 1 / (1 / FAR + (1 / NEAR - 1 / FAR) * ti.disp);
        const w = ti.box[2] * 1.012 / 2; const hh = w * (ti.path.h + 12) / (ti.path.w + 12);
        const pt = (x, y, a, b) => [(ti.box[0] + x * w) * z / FOCAL, (ti.box[1] + y * hh) * z / FOCAL, z, a, b];
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([...pt(-1, -1, 0, 0), ...pt(1, -1, 1, 0), ...pt(-1, 1, 0, 1), ...pt(1, 1, 1, 1)]), gl.DYNAMIC_DRAW);
        bind(1, tt, u.uTitle); gl.uniform1f(u.uUse, 1);
        gl.uniform4f(u.uCol, 0.95, 0.93, 0.9, tech * (1 - Math.sin(Math.PI * t)));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    // Slow machine: lower the resolution first, then the point count and the shadows.
    function pace(dt) {
      if (dt > 200) return;
      quality2.slow = quality2.slow * 0.95 + (dt > 26 ? 1 : 0) * 0.05;
      const now = performance.now();
      if (quality2.slow > 0.7 && quality > 0.5 && now - quality2.last > 1500) { quality = Math.max(0.5, quality - 0.2); quality2.last = now; quality2.slow = 0; }
    }

    return {
      render, pace,
      ready: (i) => loadStill(S[i].p),
      prefetch(i) { [i, i + 1, i + 2].forEach((k) => S[k] && loadStill(S[k].p)); if (S[i + 1]) loadVideo(S[i + 1].p); },
      pause() { plates.forEach((p) => p.video && p.video.pause()); },
      get portrait() { return portrait; },
    };
  };

  /* items: [{ el, src }]: el holds an <img>; a lit canvas is laid over it once the plate is in. */
  window.createLitImages = function createLitImages(items) {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl2', { alpha: false, preserveDrawingBuffer: true });
    if (!gl) return null;
    let pr;
    try { pr = program(gl, QUAD_VS, LIT_FS); } catch (e) { return null; }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(pr.p);
    const list = items.map(({ el, src }) => ({ el, src, tex: null, out: null, x: null, started: false }));
    function load(it) {
      it.started = true;
      const img = new Image();
      img.onload = () => {
        it.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, it.tex);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
        it.out = document.createElement('canvas');
        it.out.setAttribute('aria-hidden', 'true');
        it.x = it.out.getContext('2d');
        it.el.append(it.out);
      };
      img.src = it.src;
    }
    return {
      render(lx, ly, gel) {
        for (const it of list) {
          if (!it.started) load(it);
          if (!it.tex) continue;
          const r = it.el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > innerHeight) continue;
          const dpr = Math.min(1.5, window.devicePixelRatio || 1);
          const w = Math.round(it.el.clientWidth * dpr); const hgt = Math.round(it.el.clientHeight * dpr);
          if (it.out.width !== w || it.out.height !== hgt) { it.out.width = w; it.out.height = hgt; }
          if (cv.width !== w || cv.height !== hgt) { cv.width = w; cv.height = hgt; }
          gl.viewport(0, 0, w, hgt);
          gl.bindTexture(gl.TEXTURE_2D, it.tex);
          gl.uniform1i(pr.u.uTex, 0);
          gl.uniform1f(pr.u.uAsp, w / hgt);
          gl.uniform2f(pr.u.uLight, (lx - r.left - r.width / 2) / r.height, (ly - r.top) / r.height - 0.5);
          gl.uniform3fv(pr.u.uGel, gel);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          it.x.drawImage(cv, 0, 0);
        }
      },
    };
  };
})();
