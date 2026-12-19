'use strict';
/* Görüntüleyici: WebGL 2 ile çizim, yörünge kamerası, yapı listesi. */
(function () {
  const $ = (id) => document.getElementById(id);
  const canvas = $('sahne'), durum = $('durum');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) { durum.textContent = 'Bu tarayıcı WebGL 2 desteklemiyor, sahne çizilemiyor.'; durum.hidden = false; return; }

  const derle = (tip, kod) => { const s = gl.createShader(tip); gl.shaderSource(s, kod); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, derle(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec3 a_pos; layout(location=1) in vec4 a_col;
uniform mat4 u_mvp; uniform vec3 u_off; uniform float u_light; out vec3 v_col;
void main(){ v_col = a_col.rgb * u_light; gl_Position = u_mvp * vec4(a_pos + u_off, 1.0); }`));
  gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, `#version 300 es
precision mediump float; in vec3 v_col; out vec4 o; void main(){ o = vec4(v_col, 1.0); }`));
  gl.linkProgram(prog); gl.useProgram(prog);
  const uMvp = gl.getUniformLocation(prog, 'u_mvp'), uOff = gl.getUniformLocation(prog, 'u_off'), uLight = gl.getUniformLocation(prog, 'u_light');
  gl.enable(gl.DEPTH_TEST);

  /* ---- Modelleri kur ve GPU'ya yükle ---- */
  const onbellek = new Map();
  function kur(m) {
    if (onbellek.has(m.id)) return onbellek.get(m.id);
    const v = new Vox(m.W, m.H, m.D, m.ox || 0, m.oz || 0);
    m.yap(v);
    const o = olc(v);
    zeminDoldur(v, m.zemin);
    const me = meshle(v);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, me.pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
    const bc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bc); gl.bufferData(gl.ARRAY_BUFFER, me.col, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    const bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, me.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const k = { vao, count: me.idx.length, W: m.W, D: m.D, olcu: o };
    onbellek.set(m.id, k);
    return k;
  }

  /* ---- Kamera ---- */
  const FOV = 34 * Math.PI / 180;
  const kam = { t: [0, 0, 0], d: 100, yaw: 0.6, pitch: 0.36, r: 100 };
  let ogeler = [], kirli = true, donuyor = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sinirla = () => { kam.pitch = Math.max(0.03, Math.min(1.5, kam.pitch)); kam.d = Math.max(kam.r * 0.08, Math.min(kam.r * 12, kam.d)); };
  function sigdir(cx, cy, cz, r, pitch) {
    kam.t = [cx, cy, cz]; kam.r = r; kam.yaw = 0.6; kam.pitch = pitch ?? 0.36;
    const asp = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    kam.d = r / Math.sin(FOV / 2) * (asp < 1 ? 1 / asp : 1) * 0.92;
    kirli = true;
  }

  const carp = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  function ciz() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cp = Math.cos(kam.pitch), e = [kam.t[0] + kam.d * Math.sin(kam.yaw) * cp, kam.t[1] + kam.d * Math.sin(kam.pitch), kam.t[2] + kam.d * Math.cos(kam.yaw) * cp];
    const z = norm([e[0] - kam.t[0], e[1] - kam.t[1], e[2] - kam.t[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    const V = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    const n = Math.max(0.5, kam.d * 0.02), f = kam.d + kam.r * 6, t = 1 / Math.tan(FOV / 2);
    const P = new Float32Array([t / (w / h), 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
    gl.uniformMatrix4fv(uMvp, false, carp(P, V));
    gl.uniform1f(uLight, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--isik')) || 1);
    for (const o of ogeler) { gl.uniform3f(uOff, o.off[0], 0, o.off[1]); gl.bindVertexArray(o.k.vao); gl.drawElements(gl.TRIANGLES, o.k.count, gl.UNSIGNED_INT, 0); }
  }
  function dongu() {
    if (donuyor && ogeler.length) { kam.yaw += 0.0022; kirli = true; }
    if (kirli) { kirli = false; ciz(); }
    requestAnimationFrame(dongu);
  }

  /* ---- Fare, dokunma, klavye ---- */
  const isaret = new Map(); let sonAra = 0;
  canvas.addEventListener('pointerdown', (ev) => { canvas.setPointerCapture(ev.pointerId); isaret.set(ev.pointerId, [ev.clientX, ev.clientY]); sonAra = 0; });
  const birak = (ev) => { isaret.delete(ev.pointerId); sonAra = 0; };
  canvas.addEventListener('pointerup', birak); canvas.addEventListener('pointercancel', birak);
  function kaydir(dx, dy) {
    const k = kam.d * 0.0016, sy = Math.sin(kam.yaw), cy = Math.cos(kam.yaw), sp = Math.sin(kam.pitch), cp = Math.cos(kam.pitch);
    kam.t[0] += -cy * dx * k - sy * sp * dy * k; kam.t[1] += cp * dy * k; kam.t[2] += sy * dx * k - cy * sp * dy * k;
  }
  canvas.addEventListener('pointermove', (ev) => {
    const p = isaret.get(ev.pointerId); if (!p) return;
    const dx = ev.clientX - p[0], dy = ev.clientY - p[1]; isaret.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (isaret.size === 1) {
      if (ev.shiftKey || ev.buttons === 2) kaydir(dx, dy);
      else { kam.yaw -= dx * 0.006; kam.pitch += dy * 0.006; }
    } else if (isaret.size === 2) {
      const [a, b] = [...isaret.values()], ara = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (sonAra) kam.d *= sonAra / ara;
      sonAra = ara; kaydir(dx / 2, dy / 2);
    }
    sinirla(); kirli = true;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
  canvas.addEventListener('wheel', (ev) => { ev.preventDefault(); kam.d *= Math.exp(ev.deltaY * 0.0012); sinirla(); kirli = true; }, { passive: false });
  canvas.addEventListener('keydown', (ev) => {
    const k = ev.key; let ok = true;
    if (k === 'ArrowLeft') kam.yaw -= 0.1; else if (k === 'ArrowRight') kam.yaw += 0.1;
    else if (k === 'ArrowUp') kam.pitch += 0.06; else if (k === 'ArrowDown') kam.pitch -= 0.06;
    else if (k === '+' || k === '=') kam.d *= 0.88; else if (k === '-') kam.d *= 1.14; else ok = false;
    if (ok) { ev.preventDefault(); sinirla(); kirli = true; }
  });
  new ResizeObserver(() => { kirli = true; }).observe(canvas);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { kirli = true; });
  new MutationObserver(() => { kirli = true; }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* ---- Liste ve bilgi kartı ---- */
  const sayi = (n) => n.toLocaleString('tr-TR');
  const liste = $('liste'), dugmeler = new Map();
  function dugme(id, ad, sag, grupEl) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'yapi'; b.dataset.id = id;
    b.innerHTML = '<span class="ad"></span><span class="boy"></span>';
    b.firstChild.textContent = ad; b.lastChild.textContent = sag;
    b.addEventListener('click', () => { location.hash = id; });
    grupEl.appendChild(b); dugmeler.set(id, b);
  }
  const ust = document.createElement('div'); ust.className = 'grup';
  dugme('hepsi', 'Hepsi yan yana', 'aynı ölçek', ust); liste.appendChild(ust);
  const gruplar = new Map();
  for (const m of MODELLER) {
    if (!gruplar.has(m.grup)) {
      const g = document.createElement('div'); g.className = 'grup';
      const h = document.createElement('h2'); h.textContent = m.grup; g.appendChild(h);
      gruplar.set(m.grup, g); liste.appendChild(g);
    }
    dugme(m.id, m.ad, (m.yaklasik ? '~' : '') + m.h + ' m', gruplar.get(m.grup));
  }

  const ROZET = {
    A: { metin: 'Yayımlanmış ölçü + harita', tur: 'kesin' },
    B: { metin: 'Harita ölçüleri (OSM)', tur: 'kesin' },
    C: { metin: 'Bir bölümü tahmin', tur: 'tahmin' },
  };
  function kart(ad, gercek, model, kup, not, rozet, kaynak, tahmin) {
    $('k-ad').textContent = ad; $('k-gercek').textContent = gercek; $('k-model').textContent = model;
    $('k-kup').textContent = kup; $('k-not').textContent = not;
    $('k-rozet').textContent = rozet.metin; $('k-rozet').dataset.tur = rozet.tur;
    const kd = $('k-kaynak'); kd.textContent = '';
    (kaynak || []).forEach(([etiket, url], i) => {
      if (i) kd.append(' · ');
      const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = etiket; kd.append(a);
    });
    $('k-kaynak-b').hidden = kd.hidden = !(kaynak && kaynak.length);
    $('k-tahmin').textContent = tahmin || '';
    $('k-tahmin-b').hidden = $('k-tahmin').hidden = !tahmin;
  }

  let sira = 0;
  function sec(id) {
    const benim = ++sira;
    for (const [k, b] of dugmeler) b.setAttribute('aria-current', k === id ? 'true' : 'false');
    dugmeler.get(id)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    durum.textContent = 'Küpler diziliyor…'; durum.hidden = false;
    if (id === 'hepsi') return hepsi(benim);
    const m = MODELLER.find((q) => q.id === id);
    setTimeout(() => {
      if (benim !== sira) return;
      const k = kur(m), o = k.olcu;
      ogeler = [{ k, off: [0, 0] }];
      sigdir(m.W / 2, o.h * 0.42, m.D / 2, 0.5 * Math.hypot(Math.max(o.w, m.W * 0.7), o.h, Math.max(o.d, m.D * 0.7)), m.kam?.pitch);
      kart(m.ad, m.gercek, `${o.w} × ${o.d} × ${o.h} m`, sayi(o.n) + ' küp', m.not, ROZET[m.guven] || ROZET.C, m.kaynak, m.tahmin);
      durum.hidden = true;
    }, 30);
  }
  function hepsi(benim) {
    let i = 0; const kurulan = [];
    const adim = () => {
      if (benim !== sira) return;
      if (i < MODELLER.length) {
        durum.textContent = `Küpler diziliyor… ${i + 1} / ${MODELLER.length}`;
        kurulan.push([MODELLER[i], kur(MODELLER[i])]); i++;
        return setTimeout(adim, 0);
      }
      // Raf yerleşimi: sıralar öne doğru dizilir
      let x = 0, z = 0, sd = 0, maxX = 0, toplam = 0, tepe = 0; ogeler = [];
      for (const [m, k] of kurulan) {
        if (x > 0 && x + m.W > 640) { x = 0; z -= sd + 24; sd = 0; }
        ogeler.push({ k, off: [x, z - m.D] });
        x += m.W + 24; sd = Math.max(sd, m.D); maxX = Math.max(maxX, x); toplam += k.olcu.n; tepe = Math.max(tepe, k.olcu.h);
      }
      const derin = -z + sd;
      sigdir(maxX / 2, 30, -derin / 2, 0.5 * Math.hypot(maxX, derin) * 0.95, 0.5);
      kart('Hepsi yan yana', `${MODELLER.length} yapı aynı ölçekte`, `en yüksek ${tepe} m`, sayi(toplam) + ' küp',
        'Tuna Kulesi ile bir kahvehanenin gerçek boy farkı burada görünür. Zemindeki her kare 10 metredir.', { metin: '1 küp = 1 m', tur: 'kesin' });
      durum.hidden = true;
    };
    setTimeout(adim, 30);
  }

  $('dondur').addEventListener('click', () => { donuyor = !donuyor; $('dondur').setAttribute('aria-pressed', donuyor); kirli = true; });
  $('dondur').setAttribute('aria-pressed', donuyor);
  $('sifirla').addEventListener('click', () => sec(gecerli()));
  const gecerli = () => { const h = location.hash.slice(1); return dugmeler.has(h) ? h : 'stephansdom'; };
  addEventListener('hashchange', () => sec(gecerli()));
  sec(gecerli());
  requestAnimationFrame(dongu);
})();
