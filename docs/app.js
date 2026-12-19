'use strict';
/* Dünya görüntüleyicisi: ülke listesi, veri/<id>.json dosyasından model, WebGL 2 ile çizim. */
(function () {
  const $ = (id) => document.getElementById(id);
  const canvas = $('sahne'), durum = $('durum');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!gl) { durum.textContent = 'Bu tarayıcı WebGL 2 desteklemiyor, sahne çizilemiyor.'; durum.hidden = false; return; }

  const derle = (tip, kod) => { const s = gl.createShader(tip); gl.shaderSource(s, kod); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, derle(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec3 a_pos; layout(location=1) in vec4 a_col;
uniform mat4 u_mvp; uniform float u_light; out vec3 v_col;
void main(){ v_col = a_col.rgb * u_light; gl_Position = u_mvp * vec4(a_pos, 1.0); }`));
  gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, `#version 300 es
precision mediump float; in vec3 v_col; out vec4 o; void main(){ o = vec4(v_col, 1.0); }`));
  gl.linkProgram(prog); gl.useProgram(prog);
  const uMvp = gl.getUniformLocation(prog, 'u_mvp'), uLight = gl.getUniformLocation(prog, 'u_light');
  gl.enable(gl.DEPTH_TEST);

  /* ---- Model: veriyi indir, küpleri diz, GPU'ya yükle (son 5 model bellekte kalır) ---- */
  const onbellek = new Map();
  async function kur(id) {
    if (onbellek.has(id)) { const k = onbellek.get(id); onbellek.delete(id); onbellek.set(id, k); return k; }
    let M, b;
    if (typeof ELLE !== 'undefined' && ELLE[id]) { M = ELLE[id].bilgi; b = ELLE[id].kur(); }
    else {
      const r = await fetch('veri/' + id + '.json'); if (!r.ok) throw new Error('veri yok');
      M = await r.json(); b = modelKur(M);
    }
    const v = b.v, o = olc(v);
    zeminDoldur(v, b.zemin);
    const me = meshle(v);
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const tampon = [];
    const bp = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bp); gl.bufferData(gl.ARRAY_BUFFER, me.pos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
    const bc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bc); gl.bufferData(gl.ARRAY_BUFFER, me.col, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    const bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, me.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null); tampon.push(bp, bc, bi);
    const k = { vao, tampon, count: me.idx.length, W: b.W, D: b.D, olcu: o, M };
    onbellek.set(id, k);
    while (onbellek.size > 5) {
      const [eski, e] = onbellek.entries().next().value; onbellek.delete(eski);
      gl.deleteVertexArray(e.vao); e.tampon.forEach((t) => gl.deleteBuffer(t));
    }
    return k;
  }

  /* ---- Kamera ---- */
  const FOV = 34 * Math.PI / 180;
  const kam = { t: [0, 0, 0], d: 100, yaw: 0.6, pitch: 0.36, r: 100 };
  let sahne = null, kirli = true, donuyor = !matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    if (!sahne) return;
    const cp = Math.cos(kam.pitch), e = [kam.t[0] + kam.d * Math.sin(kam.yaw) * cp, kam.t[1] + kam.d * Math.sin(kam.pitch), kam.t[2] + kam.d * Math.cos(kam.yaw) * cp];
    const z = norm([e[0] - kam.t[0], e[1] - kam.t[1], e[2] - kam.t[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    const V = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    const n = Math.max(0.5, kam.d * 0.02), f = kam.d + kam.r * 6, t = 1 / Math.tan(FOV / 2);
    const P = new Float32Array([t / (w / h), 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
    gl.uniformMatrix4fv(uMvp, false, carp(P, V));
    gl.uniform1f(uLight, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--isik')) || 1);
    gl.bindVertexArray(sahne.vao); gl.drawElements(gl.TRIANGLES, sahne.count, gl.UNSIGNED_INT, 0);
  }
  function dongu() {
    if (donuyor && sahne) { kam.yaw += 0.0022; kirli = true; }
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

  /* ---- Ülke listesi ve arama ---- */
  const sayi = (n) => n.toLocaleString('tr-TR');
  const sade = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const bayrak = (kod) => String.fromCodePoint(...[...kod].map((c) => 0x1f1a5 + c.charCodeAt(0)));
  const liste = $('liste'), dugmeler = new Map(), ulkeEl = new Map(), yapiUlke = new Map();
  let kita = null, grupEl = null, toplam = 0;
  for (const u of DIZIN) {
    if (u.kita !== kita) {
      kita = u.kita; grupEl = document.createElement('div'); grupEl.className = 'grup';
      const h = document.createElement('h2'); h.textContent = kita; grupEl.appendChild(h); liste.appendChild(grupEl);
    }
    const d = document.createElement('details'); d.className = 'ulke'; d.dataset.ad = sade(u.ad);
    const s = document.createElement('summary');
    s.innerHTML = '<span class="bayrak" aria-hidden="true"></span><span class="ad"></span><span class="boy"></span>';
    s.children[0].textContent = bayrak(u.kod); s.children[1].textContent = u.ad; s.children[2].textContent = u.y.length;
    d.appendChild(s);
    if (u.kod === 'AT') {
      const a = document.createElement('a'); a.className = 'yapi baglanti'; a.href = 'viyana/index.html';
      a.innerHTML = '<span class="ad">Viyana: elle modellenmiş 27 yapı</span><span class="boy">→</span>'; d.appendChild(a);
    }
    for (const y of u.y) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'yapi'; b.dataset.ad = sade(y.ad);
      b.innerHTML = '<span class="ad"></span><span class="boy"></span>';
      b.firstChild.textContent = y.ad; b.lastChild.textContent = (y.r === 'C' ? '~' : '') + y.h + ' m';
      b.addEventListener('click', () => { location.hash = y.id; });
      d.appendChild(b); dugmeler.set(y.id, b); yapiUlke.set(y.id, u); toplam++;
    }
    grupEl.appendChild(d); ulkeEl.set(u.kod, d);
  }
  $('sayac').textContent = DIZIN.length + ' ülke · ' + sayi(toplam) + ' yapı';
  $('ara').addEventListener('input', () => {
    const q = sade($('ara').value.trim());
    for (const d of ulkeEl.values()) {
      const ulkeUyar = !q || d.dataset.ad.includes(q); let biri = false;
      for (const b of d.querySelectorAll('button.yapi')) { const uy = ulkeUyar || b.dataset.ad.includes(q); b.hidden = !uy; biri = biri || uy; }
      d.hidden = !(ulkeUyar || biri); if (q) d.open = !d.hidden && (biri && !ulkeUyar || d.dataset.ad === q || q.length > 2);
    }
    for (const g of liste.querySelectorAll('.grup')) g.hidden = ![...g.querySelectorAll('details')].some((d) => !d.hidden);
  });

  /* ---- Bilgi kartı ---- */
  const ROZET = {
    A: { metin: 'OSM 3B modeli', tur: 'kesin' },
    B: { metin: 'Çizim + yükseklik etiketi', tur: 'kesin' },
    C: { metin: 'Yükseklik tahmin', tur: 'tahmin' },
    E: { metin: 'Elle modellendi', tur: 'kesin' },
  };
  const ond = (n) => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  function kart(M, o, u) {
    $('k-ad').textContent = M.ad;
    if (M.elle) {   // elle modellenen yapı: ölçüler ve kaynaklar modelin kendi kaydından
      $('k-gercek').textContent = M.gercek;
      $('k-model').textContent = `${o.w} × ${o.d} × ${o.h} m`; $('k-kup').textContent = sayi(o.n) + ' küp';
      $('k-rozet').textContent = ROZET.E.metin; $('k-rozet').dataset.tur = ROZET.E.tur;
      const kd = $('k-kaynak'); kd.textContent = '';
      M.kaynaklar.forEach(([etiket, url], i) => { if (i) kd.append(' · '); const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = etiket; kd.append(a); });
      $('k-tahmin').textContent = M.tahmin; $('k-tahmin-b').hidden = $('k-tahmin').hidden = !M.tahmin;
      $('k-not').textContent = bayrak(u.kod) + ' ' + u.ad + '. ' + M.aciklama;
      return;
    }
    const yk = M.yk, kay = M.kaynak === 'parca' ? `${M.n} parçalı OSM 3B modeli` : (M.kaynak === 'binalar' ? `${M.n} bina çizimi` : 'OSM taban çizimi');
    $('k-gercek').textContent = `Taban ${ond(M.w)} × ${ond(M.d)} m, en yüksek nokta ${ond(M.h)} m (${kay})`;
    $('k-model').textContent = `${o.w} × ${o.d} × ${o.h} m`; $('k-kup').textContent = sayi(o.n) + ' küp';
    const r = ROZET[M.rozet] || ROZET.C; $('k-rozet').textContent = r.metin; $('k-rozet').dataset.tur = r.tur;
    const kd = $('k-kaynak'); kd.textContent = '';
    const bag = [['OpenStreetMap: ' + M.osm, 'https://www.openstreetmap.org/' + M.osm]];
    if (M.wd) bag.push(['Wikidata: ' + M.wd, 'https://www.wikidata.org/wiki/' + M.wd]);
    bag.forEach(([etiket, url], i) => { if (i) kd.append(' · '); const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = etiket; kd.append(a); });
    const notlar = M.notlar.slice();
    if (M.p.some((q) => q.w)) notlar.push('Pencere düzeni stilize');
    $('k-tahmin').textContent = notlar.join('. ');
    $('k-tahmin-b').hidden = $('k-tahmin').hidden = !notlar.length;
    $('k-not').textContent = bayrak(u.kod) + ' ' + u.ad + (M.isim && sade(M.isim) !== sade(M.ad) ? ' · OSM adı: ' + M.isim : '') +
      '. Biçim ve yükseklikler OpenStreetMap gönüllülerinin girdiği veriden otomatik üretildi; renkler etiket yoksa varsayılandır.';
  }

  let sira = 0;
  async function sec(id) {
    const benim = ++sira, u = yapiUlke.get(id);
    for (const [k, b] of dugmeler) b.setAttribute('aria-current', k === id ? 'true' : 'false');
    const d = ulkeEl.get(u.kod); d.hidden = false; d.open = true; dugmeler.get(id).hidden = false;
    dugmeler.get(id).scrollIntoView({ block: 'nearest', inline: 'nearest' });
    durum.textContent = 'Küpler diziliyor…'; durum.hidden = false;
    await new Promise((r) => setTimeout(r, 30));
    try {
      const k = await kur(id); if (benim !== sira) return;
      const o = k.olcu; sahne = k;
      const uzun = o.h > 1.3 * Math.max(o.w, o.d);   // kule gibi yapılarda tepe kadraja sığsın
      sigdir(k.W / 2, o.h * (uzun ? 0.5 : 0.42), k.D / 2, (uzun ? 0.68 : 0.5) * Math.hypot(Math.max(o.w, k.W * 0.7), o.h, Math.max(o.d, k.D * 0.7)), uzun ? 0.2 : 0.36);
      kart(k.M, o, u); document.title = k.M.ad + ' · Dünya küp küp'; durum.hidden = true;
    } catch (e) { if (benim === sira) { durum.textContent = 'Bu yapının verisi yüklenemedi.'; console.error(e); } }
  }
  $('dondur').addEventListener('click', () => { donuyor = !donuyor; $('dondur').setAttribute('aria-pressed', donuyor); kirli = true; });
  $('dondur').setAttribute('aria-pressed', donuyor);
  $('sifirla').addEventListener('click', () => sec(gecerli()));
  $('rastgele').addEventListener('click', () => { const k = [...dugmeler.keys()]; location.hash = k[Math.floor(Math.random() * k.length)]; });
  const ilk = dugmeler.has('tr-ayasofya') ? 'tr-ayasofya' : dugmeler.keys().next().value;
  const gecerli = () => { const h = decodeURIComponent(location.hash.slice(1)); return dugmeler.has(h) ? h : ilk; };
  addEventListener('hashchange', () => sec(gecerli()));
  sec(gecerli());
  requestAnimationFrame(dongu);
})();
