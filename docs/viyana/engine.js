'use strict';
/* Voxel ızgarası: 1 küp = 1 metre.
   Model koordinatları: x sağa, y yukarı, z derinliğe (ön cephe küçük z).
   y = -1 zemin katmanıdır; yapı y = 0'dan başlar. */

class Vox {
  constructor(W, H, D, ox = 0, oz = 0) {
    this.W = W; this.H = H + 1; this.D = D; this.ox = ox; this.oz = oz;
    this.a = new Uint32Array(W * this.H * D);
  }
  _i(x, y, z) {
    x += this.ox; y += 1; z += this.oz;
    if (x < 0 || y < 0 || z < 0 || x >= this.W || y >= this.H || z >= this.D) return -1;
    return (y * this.D + z) * this.W + x;
  }
  set(x, y, z, c) {
    const i = this._i(Math.floor(x), Math.floor(y), Math.floor(z));
    if (i >= 0) this.a[i] = c + 1;
  }
  has(x, y, z) { const i = this._i(x, y, z); return i >= 0 && this.a[i] !== 0; }
  del(x, y, z) { const i = this._i(x, y, z); if (i >= 0) this.a[i] = 0; }
  paint(x, y, z, c) { const i = this._i(x, y, z); if (i >= 0 && this.a[i] !== 0) this.a[i] = c + 1; }
  _put(x, y, z, c) {
    const k = typeof c === 'function' ? c(x, y, z) : c;
    if (k != null) this.set(x, y, z, k);
  }
  // Yarı açık kutu: [x0,x1) × [y0,y1) × [z0,z1)
  box(x0, y0, z0, x1, y1, z1, c) {
    for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) this._put(x, y, z, c);
  }
  clear(x0, y0, z0, x1, y1, z1) {
    for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) this.del(x, y, z);
  }
  // Eliptik silindir, merkez (cx,cz) gerçek sayı olabilir
  ell(cx, cz, rx, rz, y0, y1, c) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
        const dx = (x + 0.5 - cx) / rx, dz = (z + 0.5 - cz) / rz;
        if (dx * dx + dz * dz <= 1) for (let y = y0; y < y1; y++) this._put(x, y, z, c);
      }
  }
  cyl(cx, cz, r, y0, y1, c) { this.ell(cx, cz, r, r, y0, y1, c); }
  // Yarıçapı y0'da r0'dan y1'de r1'e inen koni
  cone(cx, cz, r0, y0, y1, c, r1 = 0) {
    for (let y = y0; y < y1; y++) {
      const r = r0 + (r1 - r0) * (y - y0) / (y1 - y0);
      if (r < 0.75) this._put(Math.floor(cx), y, Math.floor(cz), c);
      else this.ell(cx, cz, r, r, y, y + 1, c);
    }
  }
  // Üst yarım elipsoit
  dome(cx, y0, cz, rx, ry, rz, c) {
    for (let y = y0; y < y0 + ry; y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - y0) / ry, dz = (z + 0.5 - cz) / rz;
          if (dx * dx + dy * dy + dz * dz <= 1) this._put(x, y, z, c);
        }
  }
  // Kırma çatı: kenardan içeri doğru yükselir
  hip(x0, z0, x1, z1, y0, c, slope = 1, maxH = 99) {
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      const d = Math.min(x - x0, x1 - 1 - x, z - z0, z1 - 1 - z) + 1;
      const h = Math.min(maxH, Math.ceil(d * slope));
      for (let y = y0; y < y0 + h; y++) this._put(x, y, z, c);
    }
  }
  // Beşik çatı: axis = mahyanın uzandığı eksen ('x' veya 'z'); endC = kalkan duvar rengi
  gable(x0, z0, x1, z1, y0, axis, c, slope = 1, maxH = 99, endC = null) {
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      const d = (axis === 'x' ? Math.min(z - z0, z1 - 1 - z) : Math.min(x - x0, x1 - 1 - x)) + 1;
      const end = axis === 'x' ? (x === x0 || x === x1 - 1) : (z === z0 || z === z1 - 1);
      const h = Math.min(maxH, Math.ceil(d * slope));
      for (let y = y0; y < y0 + h; y++) this._put(x, y, z, end && endC != null ? endC : c);
    }
  }
  // Kutunun dört dış yüzüne pencere sıraları boyar (yalnızca var olan küpleri)
  windows(x0, y0, z0, x1, y1, z1, o = {}) {
    const c = o.c ?? 0x2c3a4d, p = o.p ?? 3, w = o.w ?? 1, m = o.m ?? 2;
    const base = o.base ?? 1, fh = o.fh ?? 4, wh = o.wh ?? 2, sides = o.sides ?? 'fblr';
    const lx = x1 - x0, lz = z1 - z0;
    for (let fy = y0 + base; fy + wh <= y1; fy += fh)
      for (let y = fy; y < fy + wh; y++) {
        for (let i = m; i + w <= lx - 1; i += p) for (let k = 0; k < w; k++) {
          if (sides.includes('f')) this.paint(x0 + i + k, y, z0, c);
          if (sides.includes('b')) this.paint(x0 + i + k, y, z1 - 1, c);
        }
        for (let i = m; i + w <= lz - 1; i += p) for (let k = 0; k < w; k++) {
          if (sides.includes('l')) this.paint(x0, y, z0 + i + k, c);
          if (sides.includes('r')) this.paint(x1 - 1, y, z0 + i + k, c);
        }
      }
  }
  // Dört yüzde düşey şeritler (pilaster)
  strips(x0, y0, z0, x1, y1, z1, o = {}) {
    const c = o.c ?? 0xf3eedf, p = o.p ?? 6, m = o.m ?? 0, sides = o.sides ?? 'fblr';
    for (let y = y0; y < y1; y++) {
      for (let i = m; i < x1 - x0; i += p) {
        if (sides.includes('f')) this.paint(x0 + i, y, z0, c);
        if (sides.includes('b')) this.paint(x0 + i, y, z1 - 1, c);
      }
      for (let i = m; i < z1 - z0; i += p) {
        if (sides.includes('l')) this.paint(x0, y, z0 + i, c);
        if (sides.includes('r')) this.paint(x1 - 1, y, z0 + i, c);
      }
    }
  }
  // x boyunca kemer dizisi: c null ise oyar, renk ise doldurur
  arches(x0, x1, y0, h, z0, z1, p, w, c) {
    for (let x = x0; x + w <= x1; x += p)
      for (let y = y0; y < y0 + h; y++) for (let xx = x; xx < x + w; xx++) {
        if (w >= 3 && y === y0 + h - 1 && (xx === x || xx === x + w - 1)) continue;
        for (let z = z0; z < z1; z++) { if (c == null) this.del(xx, y, z); else this.set(xx, y, z, c); }
      }
  }
  // Çokgen taban (OSM bina çiziminden): pts = [[x,z],...]; delik = iç avlu halkaları
  poli(pts, y0, y1, c, delik = []) {
    const ic = (P, x, z) => {
      let k = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const [xi, zi] = P[i], [xj, zj] = P[j];
        if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) k = !k;
      }
      return k;
    };
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) for (let z = Math.floor(z0); z <= Math.ceil(z1); z++) {
      if (!ic(pts, x + 0.5, z + 0.5) || delik.some((d) => ic(d, x + 0.5, z + 0.5))) continue;
      for (let y = y0; y < y1; y++) this._put(x, y, z, c);
    }
  }
  // Kutu içindeki yapının dış yüzeyine pencere boyar (biçimi ne olursa olsun).
  // yuz: hangi yöne bakan yüzeyler ('f' ön, 'b' arka, 'l' sol, 'r' sağ)
  cephe(x0, y0, z0, x1, y1, z1, o = {}) {
    const c = o.c ?? 0x2c3a4d, p = o.p ?? 3, base = o.base ?? 1, fh = o.fh ?? 4, wh = o.wh ?? 2, w = o.w ?? 1, yuz = o.yuz ?? 'fblr';
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      if (!this.has(x, y0, z)) continue;
      const zy = (yuz.includes('f') && !this.has(x, y0, z - 1)) || (yuz.includes('b') && !this.has(x, y0, z + 1));
      const xy = (yuz.includes('l') && !this.has(x - 1, y0, z)) || (yuz.includes('r') && !this.has(x + 1, y0, z));
      if (!zy && !xy) continue;
      const k = zy ? x : z;
      if ((((k % p) + p) % p) >= w) continue;
      for (let fy = y0 + base; fy + wh <= y1; fy += fh) for (let y = fy; y < fy + wh; y++) this.paint(x, y, z, c);
    }
  }
  // Biçimi ne olursa olsun yapının üstüne kenardan içeri yükselen çatı (yb katındaki tabana göre)
  cati(x0, z0, x1, z1, yb, y0, rh, c, slope = 1) {
    const R = Math.ceil(rh / slope);
    for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) {
      if (!this.has(x, yb, z)) continue;
      let d = R + 1;
      for (let dx = -R; dx <= R && d > 1; dx++) for (let dz = -R; dz <= R; dz++)
        if (!this.has(x + dx, yb, z + dz)) d = Math.min(d, Math.max(Math.abs(dx), Math.abs(dz)));
      const h = Math.min(rh, Math.ceil(d * slope));
      for (let y = y0; y < y0 + h; y++) this._put(x, y, z, c);
    }
  }
  // Yapının kendisi bitti: ölçü kutusunu şimdi al (sonradan eklenen ağaç, insan, çeşme ölçüye girmez)
  muhur() { this.kutu = olc(this); }
  line(x0, y0, z0, x1, y1, z1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), Math.round(z0 + (z1 - z0) * t), c);
    }
  }
  // Ölçek için insan: 2 küp ≈ 1,8 m
  person(x, z, c = 0x34506e, y0 = 0) { this.set(x, y0, z, c); this.set(x, y0 + 1, z, 0xe0b090); }
  tree(x, z, h = 7, y0 = 0) {
    const t = Math.max(2, Math.floor(h * 0.4)), r = h * 0.3 + 0.9, cy = y0 + t + r * 0.7;
    this.box(x, y0, z, x + 1, y0 + t, z + 1, 0x6b4a32);
    for (let yy = Math.floor(cy - r); yy <= cy + r; yy++)
      for (let xx = Math.floor(x - r); xx <= x + r + 1; xx++)
        for (let zz = Math.floor(z - r); zz <= z + r + 1; zz++) {
          const dx = xx - x, dy = (yy + 0.5 - cy) * 1.15, dz = zz - z;
          if (dx * dx + dy * dy + dz * dz <= r * r && yy >= y0 + t - 1)
            this.set(xx, yy, zz, ((xx * 7 + yy * 13 + zz * 5) & 3) === 0 ? 0x3f7538 : 0x4f8a45);
        }
  }
}

/* Boş zemin hücrelerini 10 m'lik damalı renkle doldurur. */
function zeminDoldur(v, tur) {
  const A = tur === 'grass' ? 0x7fa860 : 0xb5b1a7, B = tur === 'grass' ? 0x77a059 : 0xaba79d;
  for (let z = 0; z < v.D; z++) for (let x = 0; x < v.W; x++) {
    const i = z * v.W + x;
    if (v.a[i] !== 0) continue;
    const t = (Math.floor((x - v.ox) / 10) + Math.floor((z - v.oz) / 10)) & 1;
    v.a[i] = (t ? A : B) + 1;
  }
}

/* Yapının (zemin hariç) sınır kutusu ve küp sayısı. */
function olc(v) {
  let x0 = 1e9, x1 = -1, y1 = 0, z0 = 1e9, z1 = -1, n = 0;
  const { W, H, D, a } = v;
  for (let y = 1; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (a[(y * D + z) * W + x] === 0) continue;
    n++;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (z < z0) z0 = z; if (z > z1) z1 = z;
    if (y > y1) y1 = y;
  }
  if (v.kutu) return { w: v.kutu.w, d: v.kutu.d, h: v.kutu.h, n: v.kutu.n };
  return { w: x1 - x0 + 1, d: z1 - z0 + 1, h: y1, n };
}

/* Görünen yüzeylerden üçgen ağı üretir; köşe gölgesi (AO) renge işlenir.
   Çıkışta z çevrilir: ön cephe büyük z'ye bakar. */
function meshle(v) {
  const { W, H, D, a } = v;
  const g = (x, y, z) => (y < 0 ? 1 : (x < 0 || x >= W || z < 0 || z >= D || y >= H) ? 0 : a[(y * D + z) * W + x]);
  const DIRS = [
    { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], s: 0.80 },
    { n: [-1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], s: 0.66 },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1], s: 1.00 },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], s: 0.45 },
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], s: 0.58 },
    { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0], s: 0.88 },
  ];
  let faces = 0;
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    if (a[(y * D + z) * W + x] === 0) continue;
    for (let d = 0; d < 6; d++) { const n = DIRS[d].n; if (!g(x + n[0], y + n[1], z + n[2])) faces++; }
  }
  const pos = new Int16Array(faces * 12), col = new Uint8Array(faces * 16), idx = new Uint32Array(faces * 6);
  const AO = [0.56, 0.72, 0.86, 1.0], CO = [[0, 0], [1, 0], [1, 1], [0, 1]], ao = [0, 0, 0, 0];
  let f = 0;
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const cv = a[(y * D + z) * W + x];
    if (cv === 0) continue;
    const c = cv - 1;
    let hsh = (x * 73856093) ^ (y * 19349663) ^ (z * 83492791); hsh = (hsh ^ (hsh >>> 13)) & 255;
    const jit = 0.955 + hsh / 255 * 0.09;
    const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
    for (let d = 0; d < 6; d++) {
      const { n, u, v: w, s } = DIRS[d];
      const qx = x + n[0], qy = y + n[1], qz = z + n[2];
      if (g(qx, qy, qz)) continue;
      const bx = x + (n[0] > 0 ? 1 : 0), by = y + (n[1] > 0 ? 1 : 0), bz = z + (n[2] > 0 ? 1 : 0);
      for (let k = 0; k < 4; k++) {
        const ca = CO[k][0], cb = CO[k][1], sa = ca ? 1 : -1, sb = cb ? 1 : -1;
        const s1 = g(qx + sa * u[0], qy + sa * u[1], qz + sa * u[2]) ? 1 : 0;
        const s2 = g(qx + sb * w[0], qy + sb * w[1], qz + sb * w[2]) ? 1 : 0;
        const s3 = g(qx + sa * u[0] + sb * w[0], qy + sa * u[1] + sb * w[1], qz + sa * u[2] + sb * w[2]) ? 1 : 0;
        ao[k] = (s1 && s2) ? 0 : 3 - s1 - s2 - s3;
        const o = (f * 4 + k) * 3;
        pos[o] = bx + ca * u[0] + cb * w[0];
        pos[o + 1] = by + ca * u[1] + cb * w[1] - 1;
        pos[o + 2] = D - (bz + ca * u[2] + cb * w[2]);
        const m = s * AO[ao[k]] * jit, q = (f * 4 + k) * 4;
        col[q] = Math.min(255, r * m); col[q + 1] = Math.min(255, gg * m); col[q + 2] = Math.min(255, b * m); col[q + 3] = 255;
      }
      const i0 = f * 4, j = f * 6;
      if (ao[0] + ao[2] >= ao[1] + ao[3]) { idx[j] = i0; idx[j + 1] = i0 + 1; idx[j + 2] = i0 + 2; idx[j + 3] = i0; idx[j + 4] = i0 + 2; idx[j + 5] = i0 + 3; }
      else { idx[j] = i0 + 1; idx[j + 1] = i0 + 2; idx[j + 2] = i0 + 3; idx[j + 3] = i0 + 1; idx[j + 4] = i0 + 3; idx[j + 5] = i0; }
      f++;
    }
  }
  return { pos, col, idx, faces };
}
