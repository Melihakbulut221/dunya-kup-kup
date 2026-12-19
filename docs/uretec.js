'use strict';
/* OSM çizimi ve 3B parça etiketlerinden voxel model.
   Her prizma: g = taban çokgeni, i = iç boşluklar, a = alt yükseklik, h = üst yükseklik,
   s = çatı biçimi, r = çatı yüksekliği, c = duvar rengi, k = çatı rengi, w = pencere, ax = sırt ekseni. */
function ton(c, x, y, z) {
  const hs = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
  const k = 0.955 + (hs % 9) * 0.01;
  return (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k);
}
function catiYuk(q, t, x, z) {
  const r = q.r, s = q.s;
  if (q.ax) {
    const cx = q.ax[0], cz = q.ax[1], ux = q.ax[2], uz = q.ax[3], hw = q.ax[4];
    if (s === 'skillion') return r * Math.max(0, Math.min(1, 0.5 - 0.5 * ((x - cx) * ux + (z - cz) * uz) / hw));
    const off = Math.min(1, Math.abs((z - cz) * ux - (x - cx) * uz) / hw);
    return s === 'round' ? r * Math.sqrt(1 - off * off) : r * (1 - off);
  }
  if (s === 'dome' || s === 'round') return r * Math.sqrt(1 - (1 - t) * (1 - t));
  if (s === 'onion') { const u = Math.min(1, t * 1.5); return r * (0.55 * Math.sqrt(1 - (1 - u) * (1 - u)) + 0.45 * t * t * t); }
  return r * t;
}
function prizma(v, q) {
  const halka = [q.g].concat(q.i || []);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const p of q.g) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
  const kenar = [];
  for (const h of halka) for (let i = 0, j = h.length - 1; i < h.length; j = i++) kenar.push(h[j][0], h[j][1], h[i][0], h[i][1]);
  const yA = Math.round(q.a || 0), yU = Math.max(yA + 1, Math.round(q.h));
  const rh = q.s ? Math.min(Math.max(1, Math.round(q.r)), yU - yA) : 0, yD = yU - rh;
  const uzakGerek = !!q.w || (rh > 0 && !q.ax);
  const hx = [], hz = [], hd = [], hy = [];
  for (let z = Math.floor(z0); z <= Math.ceil(z1); z++) {
    const zc = z + 0.5, kes = [];
    for (let e = 0; e < kenar.length; e += 4) {
      const ax = kenar[e], az = kenar[e + 1], bx = kenar[e + 2], bz = kenar[e + 3];
      if ((az > zc) !== (bz > zc)) kes.push(ax + (bx - ax) * (zc - az) / (bz - az));
    }
    kes.sort((a, b) => a - b);
    for (let s = 0; s + 1 < kes.length; s += 2) {
      for (let x = Math.ceil(kes[s] - 0.5); x + 0.5 < kes[s + 1]; x++) {
        let d = 0, yat = 1;
        if (uzakGerek) {
          const px = x + 0.5; let en = 1e18;
          for (let e = 0; e < kenar.length; e += 4) {
            const ax = kenar[e], az = kenar[e + 1], vx = kenar[e + 2] - ax, vz = kenar[e + 3] - az;
            const L = vx * vx + vz * vz || 1e-12, t = Math.max(0, Math.min(1, ((px - ax) * vx + (zc - az) * vz) / L));
            const dx = px - ax - t * vx, dz = zc - az - t * vz, dd = dx * dx + dz * dz;
            if (dd < en) { en = dd; yat = Math.abs(vx) >= Math.abs(vz) ? 1 : 0; }
          }
          d = Math.sqrt(en);
        }
        hx.push(x); hz.push(z); hd.push(d); hy.push(yat);
      }
    }
  }
  if (!hx.length) {   // bir küpten ince parça (anten, haç, bayrak direği): ağırlık merkezine tek sütun
    let cx = 0, cz = 0; for (const p of q.g) { cx += p[0]; cz += p[1]; }
    hx.push(Math.floor(cx / q.g.length)); hz.push(Math.floor(cz / q.g.length)); hd.push(0.5); hy.push(1);
  }
  let D = 0; for (const d of hd) if (d > D) D = d;
  D = Math.max(D, 0.5);
  for (let n = 0; n < hx.length; n++) {
    const x = hx[n], z = hz[n], d = hd[n];
    for (let y = yA; y < yD; y++) {
      let c = q.c;
      if (q.w && d < 1.05 && y > yA && y < yD - 1 && ((y - yA) % 4 === 1 || (y - yA) % 4 === 2) && (((hy[n] ? x : z) % 3) + 3) % 3 === 1) c = 0x2c3a4d;
      v.set(x, y, z, c === 0x2c3a4d ? c : ton(c, x, y, z));
    }
    if (rh > 0) {
      const ry = Math.min(rh, Math.max(q.ax ? 0 : 1, Math.round(catiYuk(q, Math.min(1, d / D), x + 0.5, z + 0.5))));
      for (let y = yD; y < yD + ry; y++) v.set(x, y, z, ton(q.k, x, y, z));
    }
  }
}
function modelKur(M) {
  let pay = Math.max(8, Math.min(24, Math.round(Math.max(M.w, M.d) * 0.12)));
  if ((M.w + 2 * pay) * (M.d + 2 * pay) * (M.h + 3) > 25e6) pay = 6;   // çok büyük modelde belleği korumak için dar zemin
  const W = Math.ceil(M.w) + 2 * pay, D = Math.ceil(M.d) + 2 * pay, H = Math.ceil(M.h) + 3;
  const v = new Vox(W, H, D, pay, pay);
  for (const q of M.p) prizma(v, q);
  v.muhur();
  // ölçek için önde üç insan
  [0.32, 0.5, 0.71].forEach((f, i) => { const x = Math.round(M.w * f), z = -3 - (i % 2); if (!v.has(x, 0, z)) v.person(x, z, [0x34506e, 0x8a3b3b, 0x3f6b4a][i]); });
  return { v, W, H, D, zemin: M.zemin };
}
