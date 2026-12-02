/* Landing page: an ordered-dither halftone portrait that erases under the pointer and re-collects itself. */
(() => {
  requestAnimationFrame(() => document.body.classList.add('ready'));
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.querySelector('canvas.art');
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl || !window.PORTRAIT_SRC) return;

  /* ---------- shader: an ordered-dither halftone that dissolves where it is erased ---------- */
  const VS = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
  const FS = `
precision highp float;
uniform sampler2D uImg, uErase;
uniform vec2 uRes;
uniform vec4 uRect;          // portrait rect in device px: x, y (from top), w, h
uniform float uCell, uTime, uIntro, uMotion;
uniform vec3 uBg, uInk, uWarm;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bayer2(vec2 a){ a = floor(a); return fract(dot(a, vec2(.5, a.y * .75))); }
float bayer4(vec2 a){ return bayer2(.5 * a) * .25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(.5 * a) * .25 + bayer2(a); }

float tone(vec2 px){
  vec2 uv = (px - uRect.xy) / uRect.zw;
  if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) return 0.;
  vec4 c = texture2D(uImg, uv);
  return smoothstep(.05, .93, pow(c.r, .9)) * c.a;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 cell = floor(p / uCell);
  vec2 cc = (cell + .5) * uCell;
  vec2 uv = (cc - uRect.xy) / uRect.zw;

  // how erased this spot is: the pointer's trail, plus the opening "re-collect"
  float e = 0.;
  if (uv.x > -.05 && uv.y > -.05 && uv.x < 1.05 && uv.y < 1.05) e = texture2D(uErase, clamp(uv, 0., 1.)).r;
  float order = clamp(uv.y, 0., 1.) * .55 + hash(cell * .71) * .45;
  e = max(e, clamp((order - uIntro * 1.3 + .3) * 4., 0., 1.));

  // each cell snaps out and back on its own, so healing looks like the picture re-collecting itself
  float gone = step(hash(cell * 1.37) * .8 + .12, e);

  // the signal jams: rows slide sideways, cells scatter, the pattern turns to static
  float row = floor(p.y / (uCell * 3.));
  float tick = floor(uTime * 14.);
  float shift = (hash(vec2(row, tick)) - .5) * e * e * uCell * 26. * uMotion;
  vec2 jitter = (vec2(hash(cell + tick), hash(cell.yx + tick + 3.1)) - .5) * gone * uCell * 9. * uMotion;
  vec2 src = cc + vec2(floor(shift / uCell) * uCell, 0.) + jitter;
  float L = tone(src);

  float n = hash(cell + tick * 1.7);
  float ink = gone > .5 ? step(n, L * .5 + .03 * step(.001, L)) : step(bayer8(cell), L - .015);

  vec2 f = fract(p / uCell) - .5;
  float pix = step(max(abs(f.x), abs(f.y)), .43);
  vec3 col = mix(uInk, uWarm, gone * .85);
  gl_FragColor = vec4(mix(uBg, col, ink * pix), 1.);
}`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; }
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { res: U('uRes'), rect: U('uRect'), cell: U('uCell'), time: U('uTime'), intro: U('uIntro'), motion: U('uMotion'), bg: U('uBg'), ink: U('uInk'), warm: U('uWarm'), img: U('uImg'), erase: U('uErase') };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  gl.uniform3fv(u.bg, rgb('#1e3fae')); gl.uniform3fv(u.ink, rgb('#f1ece2')); gl.uniform3fv(u.warm, rgb('#f6c98a'));
  gl.uniform1f(u.motion, REDUCE ? 0 : 1);

  function tex(unit) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const imgTex = tex(0); gl.uniform1i(u.img, 0);
  const eraseTex = tex(1); gl.uniform1i(u.erase, 1);

  /* ---------- the erase field: painted by the pointer, healing over time ---------- */
  const EW = 180, EH = 204;
  const field = new Float32Array(EW * EH), bytes = new Uint8Array(EW * EH);
  function stamp(cx, cy, r, amt) {
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(EW - 1, Math.ceil(cx + r));
    const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(EH - 1, Math.ceil(cy + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x - cx, y - cy) / r; if (d >= 1) continue;
      const i = y * EW + x; field[i] = Math.min(1, field[i] + (1 - d * d) * amt * (1 - field[i] * 0.5));
    }
  }
  function ring(cx, cy, r, w, amt) {
    const R = r + w, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(EW - 1, Math.ceil(cx + R));
    const y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(EH - 1, Math.ceil(cy + R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const d = Math.abs(Math.hypot(x - cx, y - cy) - r) / w; if (d >= 1) continue;
      const i = y * EW + x; field[i] = Math.min(1, field[i] + (1 - d) * amt);
    }
  }

  /* ---------- layout ---------- */
  let W = 0, H = 0, dpr = 1, rect = [0, 0, 1, 1], aspect = 1;
  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.round(innerWidth * dpr); H = Math.round(innerHeight * dpr);
    cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
    const narrow = innerWidth < 760;
    let h = H * (narrow ? 0.72 : 0.9), w = h * aspect;
    if (w > W * (narrow ? 1.08 : 0.6)) { w = W * (narrow ? 1.08 : 0.6); h = w / aspect; }
    rect = [(W - w) / 2, H - h + 2, w, h];
    gl.uniform2f(u.res, W, H);
    gl.uniform4f(u.rect, rect[0], rect[1], rect[2], rect[3]);
    gl.uniform1f(u.cell, Math.max(2, Math.round(2.5 * dpr)));
  }
  const toField = (x, y) => [((x * dpr - rect[0]) / rect[2]) * EW, ((y * dpr - rect[1]) / rect[3]) * EH];

  /* ---------- pointer: a brush that widens with speed; a tap sends a shock ring ---------- */
  let last = null, lastMove = -1e9;
  const rings = [];
  function brushTo(x, y, now) {
    const [fx, fy] = toField(x, y);
    if (last) {
      const [lx, ly] = last.f, dist = Math.hypot(fx - lx, fy - ly), dt = Math.max(1, now - last.t);
      const r = Math.min(26, 9 + (dist / dt) * 16 * 1.6);
      const steps = Math.max(1, Math.ceil(dist / 2));
      for (let s = 1; s <= steps; s++) stamp(lx + (fx - lx) * s / steps, ly + (fy - ly) * s / steps, r, 0.22);
    } else stamp(fx, fy, 10, 0.3);
    last = { f: [fx, fy], t: now };
    lastMove = now;
  }
  addEventListener('pointermove', e => brushTo(e.clientX, e.clientY, performance.now()), { passive: true });
  addEventListener('pointerdown', e => {
    const now = performance.now(); brushTo(e.clientX, e.clientY, now);
    const [fx, fy] = toField(e.clientX, e.clientY); rings.push({ x: fx, y: fy, t: now });
  }, { passive: true });
  const endStroke = () => { last = null; };
  addEventListener('pointerup', endStroke); addEventListener('pointercancel', endStroke);
  document.documentElement.addEventListener('pointerleave', endStroke);

  /* ---------- leaving for the profile: the portrait dissolves first ---------- */
  let leaveAt = 0, leaveHref = '';
  document.querySelectorAll('a.go').forEach(a => a.addEventListener('click', e => {
    if (REDUCE || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); leaveHref = a.href; leaveAt = performance.now(); document.body.classList.add('leaving');
  }));
  addEventListener('pageshow', e => { if (e.persisted) { leaveAt = 0; document.body.classList.remove('leaving'); field.fill(0); } });

  /* ---------- loop ---------- */
  const img = new Image();
  img.onload = () => {
    aspect = img.naturalWidth / img.naturalHeight;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, imgTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    layout(); addEventListener('resize', layout);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const t0 = performance.now(); let prev = t0, nextScan = 6, scan = -1;
    function frame(now) {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      const t = (now - t0) / 1000;
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.intro, REDUCE ? 1 : Math.min(1, t / 1.8));

      const heal = dt * (REDUCE ? 2.2 : 0.75);
      for (let i = 0; i < field.length; i++) field[i] = field[i] > heal ? field[i] - heal : 0;

      for (let k = rings.length - 1; k >= 0; k--) {
        const age = (now - rings[k].t) / 1000;
        if (age > 0.9) { rings.splice(k, 1); continue; }
        ring(rings[k].x, rings[k].y, age * 150, 7, 0.35 * (1 - age / 0.9));
      }

      // left alone, a slow scanline erases and re-collects the portrait now and then
      if (!REDUCE && now - lastMove > 4000) {
        if (scan < 0 && t > nextScan) scan = 0;
        if (scan >= 0) {
          scan += dt * 0.55;
          const y = scan * (EH + 40) - 20;
          for (let x = 0; x < EW; x += 3) stamp(x + 1, y + Math.sin(x * 0.08 + t * 3) * 4, 7, 0.32);
          if (scan >= 1) { scan = -1; nextScan = t + 7; }
        }
      } else if (scan >= 0) { scan = -1; nextScan = t + 7; }

      if (leaveAt) {
        const l = Math.min(1, (now - leaveAt) / 550);
        for (let i = 0; i < field.length; i++) field[i] = Math.max(field[i], l);
        if (l >= 1 && leaveHref) { const h = leaveHref; leaveHref = ''; location.href = h; }
      }

      for (let i = 0; i < field.length; i++) bytes[i] = field[i] * 255;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, eraseTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, EW, EH, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, bytes);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  };
  img.src = window.PORTRAIT_SRC;
})();
