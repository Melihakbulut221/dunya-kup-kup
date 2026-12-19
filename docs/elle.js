'use strict';
/* Elle modellenen yapılar. Plan (taban çizimleri) OpenStreetMap'ten gelir (elle_plan.js);
   yükseklikler ve biçim aşağıda elle verilir. Her kayıt: bilgi (kart metni) + kur() → { v, W, H, D, zemin }. */
const ELLE = {};
(function () {
  const alanP = (g) => { let s = 0; for (let i = 0, j = g.length - 1; i < g.length; j = i++) s += g[j][0] * g[i][1] - g[i][0] * g[j][1]; return Math.abs(s) / 2; };
  const icinde = (P, x, z) => {
    let k = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const xi = P[i][0], zi = P[i][1], xj = P[j][0], zj = P[j][1];
      if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) k = !k;
    }
    return k;
  };
  const parcaUzak = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
    const t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l)) : 0;
    return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
  };
  const kenarUzak = (P, x, z) => { let m = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) m = Math.min(m, parcaUzak(x, z, P[j], P[i])); return m; };
  const kutu = (P) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); } return [Math.floor(x0), Math.ceil(x1), Math.floor(z0), Math.ceil(z1)]; };
  const hucreler = (P, f) => { const [x0, x1, z0, z1] = kutu(P); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (icinde(P, x + 0.5, z + 0.5)) f(x, z); };
  const cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const ic3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /* Üç noktadan geçen R yarıçaplı kürenin alttaki merkezi (noktalar [x, y, z], y yukarı). */
  function kureMerkez(A, B, C, R) {
    const ab = cik(B, A), ac = cik(C, A), n = cap(ab, ac), n2 = ic3(n, n);
    const u = cap(n, ab), w = cap(ac, n), kab = ic3(ab, ab), kac = ic3(ac, ac);
    const O = [A[0] + (u[0] * kac + w[0] * kab) / (2 * n2), A[1] + (u[1] * kac + w[1] * kab) / (2 * n2), A[2] + (u[2] * kac + w[2] * kab) / (2 * n2)];
    const rc2 = ic3(cik(O, A), cik(O, A)), k = Math.sqrt(Math.max(0, R * R - rc2)) / Math.sqrt(n2) * (n[1] > 0 ? -1 : 1);
    return [O[0] + n[0] * k, O[1] + n[1] * k, O[2] + n[2] * k];
  }

  /* ================= Sidney Opera Binası =================
     Çerçeve: x kuzeye (liman ucu büyük x), küçük z doğu. Zemin (y = 0) ön avlu / gezinti yolu düzeyi. */
  const SID = {
    R: 75.2,            // bütün kabukların kesildiği kürenin yarıçapı (yayımlanmış)
    kaydir: 17,         // anıtsal merdiven podyumun güney kenarından 17 m öne çıkar (OSM basamak yolu)
    zeminDeniz: 3.6,    // ön avlu ve gezinti yolu: deniz düzeyinden +3,60 m (Koruma Yönetim Planı, Tablo 5.1)
    podyum: 9,          // podyum düzeyi +12,80 m → zeminden 9,2 m
    ayak: 0,            // kabuklar podyum düzeyinden başlar
    // Tepe yükseklikleri deniz düzeyinden (m); sıra güneyden kuzeye: 1 (güneye bakan), 2, 3, 4.
    // Yalnızca en yüksek kabuk (Konser Salonu 2: 67 m) yayımlanmış; ötekiler ve bütün arka uç yükseklikleri oran tahmini.
    tepe: { konser: [51, 67, 57, 46], opera: [43, 56, 48, 39], lokanta: [34, 26] },
    arka: { konser: [28, 28, 33, 28], opera: [25, 25, 29, 25], lokanta: [17, 17] },
  };
  function sidneyKabuklar() {
    const S = ELLE_PLAN.sidney, K = SID.kaydir, G = SID.zeminDeniz;
    const P = S.parca.map((q) => ({ s: q.s, k: q.k, b: q.b, g: q.g.map((p) => [p[0] + K, p[1]]) }));
    P.forEach((q) => { q.alan = alanP(q.g); q.cx = q.g.reduce((t, p) => t + p[0], 0) / q.g.length; q.cz = q.g.reduce((t, p) => t + p[1], 0) / q.g.length; });
    const salon = (q) => (q.cx < 55 + K && q.cz > 70 ? 'lokanta' : (q.cz < 52 ? 'opera' : 'konser'));
    const ana = [];
    for (const ad of ['konser', 'opera', 'lokanta']) {
      // eksen: sırt şeritlerinin köşelerinden geçen doğru z = a·x + b
      const ser = P.filter((q) => q.s === 'circular' && salon(q) === ad); let n = 0, sx = 0, sz = 0, sxx = 0, sxz = 0;
      for (const q of ser) for (const p of q.g) { n++; sx += p[0]; sz += p[1]; sxx += p[0] * p[0]; sxz += p[0] * p[1]; }
      const a = (n * sxz - sx * sz) / (n * sxx - sx * sx), b = (sz - a * sx) / n, L = Math.hypot(1, a), ux = 1 / L, uz = a / L;
      const st = (p) => [(p[0]) * ux + (p[1] - b) * uz, -(p[0]) * uz + (p[1] - b) * ux];   // [eksen boyunca, eksene dik]
      const yuvar = P.filter((q) => q.s === 'round' && salon(q) === ad).sort((p, q) => q.alan - p.alan).slice(0, ad === 'lokanta' ? 4 : 8);
      yuvar.forEach((q) => { q.ana = true; });
      const sirali = yuvar.slice().sort((p, q) => st([p.cx, p.cz])[0] - st([q.cx, q.cz])[0]);
      const geri = (sv, tv) => [sv * ux - tv * uz, b + sv * uz + tv * ux];   // eksen koordinatından plana
      for (let no = 0; no * 2 < sirali.length; no++) {
        const cift = sirali.slice(no * 2, no * 2 + 2), guney = no === 0, olcum = [];
        for (const q of cift) {
          const V = q.g.map((p) => ({ s: st(p)[0], t: st(p)[1] }));
          const sirt = V.filter((v) => Math.abs(v.t) < 2.3), tm = Math.max(...V.map((v) => Math.abs(v.t))), ay = V.filter((v) => Math.abs(v.t) > tm - 1.2);
          const s0 = Math.min(...sirt.map((v) => v.s)), s1 = Math.max(...sirt.map((v) => v.s));
          olcum.push({ tepe: guney ? s0 : s1, arka: guney ? s1 : s0, as: ay.reduce((t, v) => t + v.s, 0) / ay.length, at: tm, yan: Math.sign(V.reduce((t, v) => t + v.t, 0)) });
        }
        // iki yarım kabuk eksene göre simetrik sayılır: ölçüler çiftin ortalaması
        const ort = (k) => olcum.reduce((t, o) => t + o[k], 0) / olcum.length, sT = ort('tepe'), sA = ort('arka'), sF = ort('as'), tF = ort('at');
        const yT = SID.tepe[ad][no] - G, yA = SID.arka[ad][no] - G, yF = SID.podyum + SID.ayak;
        cift.forEach((q, i) => {
          const pt = geri(sT, 0), pa = geri(sA, 0), pf = geri(sF, tF * olcum[i].yan);
          const A = [pt[0], yT, pt[1]], B = [pf[0], yF, pf[1]], C = [pa[0], yA, pa[1]], M = kureMerkez(A, B, C, SID.R);
          ana.push({ q, ad, no, guney, tepe: A, ayak: B, arka: C, M, yuk: (x, z) => { const d2 = SID.R * SID.R - (x - M[0]) * (x - M[0]) - (z - M[2]) * (z - M[2]); return M[1] + Math.sqrt(Math.max(0, d2)); } });
        });
      }
    }
    return { P, ana };
  }
  function kurSidney() {
    const S = ELLE_PLAN.sidney, K = SID.kaydir, PT = SID.podyum;
    const { P, ana } = sidneyKabuklar();
    const pod = S.podyum[0].map((p) => [p[0] + K, p[1]]);
    const pay = 14, GW = 187, GD = 121, tepeMax = Math.max(...ana.map((a) => a.tepe[1]));
    const W = GW + 2 * pay, D = GD + 2 * pay, H = Math.ceil(tepeMax) + 3;
    const v = new Vox(W, H, D, pay, pay);
    const TAS = 0xbf9f8b, TAS2 = 0xb39380, KARO = 0xf1eee4, KARO2 = 0xe4dfd0, CAM = 0x4b4640, DOGRAMA = 0x7d6548;
    // ---- podyum ve anıtsal merdiven
    hucreler(pod, (x, z) => { for (let y = 0; y < PT; y++) v.set(x, y, z, ton(y === PT - 1 ? 0xcdb3a1 : (y % 3 === 2 ? TAS2 : TAS), x, y, z)); });
    for (let x = 0; x < K; x++) { const h = Math.max(1, Math.round(PT * (x + 1) / K)); for (let z = 20; z < 106; z++) for (let y = 0; y < h; y++) v.set(x, y, z, ton(y === h - 1 ? 0xcdb3a1 : TAS, x, y, z)); }
    // ---- kabuk yükseklik haritası
    const Hm = new Float32Array(GW * GD), Tur = new Uint8Array(GW * GD);   // Tur: 1 ana kabuk, 2 yan kabuk, 3 cam
    const koy = (x, z, h, t) => { if (x < 0 || z < 0 || x >= GW || z >= GD) return; const i = z * GW + x; if (h > Hm[i]) { Hm[i] = h; Tur[i] = t; } };
    for (const a of ana) hucreler(a.q.g, (x, z) => koy(x, z, a.yuk(x + 0.5, z + 0.5), 1));
    // yan kabuklar: köşe yükseklikleri komşu ana kabuktan, aradaki yüzey düzlem
    for (const q of P) {
      if (q.ana || (q.s !== 'round' && q.s !== 'spherical')) continue;
      const hs = q.g.map((p) => { let m = PT + SID.ayak; for (const a of ana) if (icinde(a.q.g, p[0], p[1]) || kenarUzak(a.q.g, p[0], p[1]) < 1.6) m = Math.max(m, a.yuk(p[0], p[1])); return m; });
      // en küçük kareler düzlemi y = ax + bz + c
      let n = q.g.length, sx = 0, sz = 0, sy = 0, sxx = 0, szz = 0, sxz = 0, sxy = 0, szy = 0;
      q.g.forEach((p, i) => { sx += p[0]; sz += p[1]; sy += hs[i]; sxx += p[0] * p[0]; szz += p[1] * p[1]; sxz += p[0] * p[1]; sxy += p[0] * hs[i]; szy += p[1] * hs[i]; });
      const mx = sx / n, mz = sz / n, my = sy / n, cxx = sxx - n * mx * mx, czz = szz - n * mz * mz, cxz = sxz - n * mx * mz, cxy = sxy - n * mx * my, czy = szy - n * mz * my;
      const det = cxx * czz - cxz * cxz, pa = det ? (cxy * czz - czy * cxz) / det : 0, pb = det ? (czy * cxx - cxy * cxz) / det : 0, ust = Math.max(...hs);
      hucreler(q.g, (x, z) => koy(x, z, Math.max(PT + 1, Math.min(ust, my + pa * (x + 0.5 - mx) + pb * (z + 0.5 - mz))), 2));
    }
    // sırt boyunca iki yarım kabuk arasında kalan 1-2 hücrelik aralıkları kapat
    for (let tur = 0; tur < 4; tur++) {
      const ek = [];
      for (let z = 2; z < GD - 2; z++) for (let x = 2; x < GW - 2; x++) {
        if (Tur[z * GW + x]) continue;
        for (const [ax, az, bx, bz] of [[-1, 0, 1, 0], [0, -1, 0, 1], [-1, 0, 2, 0], [-2, 0, 1, 0], [0, -1, 0, 2], [0, -2, 0, 1]]) {
          const i = (z + az) * GW + x + ax, j = (z + bz) * GW + x + bx;
          if (Tur[i] && Tur[j]) { ek.push([z * GW + x, Math.max(Hm[i], Hm[j])]); break; }
        }
      }
      for (const [i, h] of ek) { Hm[i] = h; Tur[i] = 1; }
    }
    // cam duvarlar: kabuk ağzından dışa taşan cam tabanı (OSM çizimi); yükseklik kabuk kenarından dışa doğru alçalır (tahmin)
    const camlar = [];
    for (const q of P) {
      if (q.s !== '' || q.b !== '') continue;
      hucreler(q.g, (x, z) => {
        if (x < 0 || z < 0 || x >= GW || z >= GD || Tur[z * GW + x] || !icinde(pod, x + 0.5, z + 0.5)) return;
        let en = 1e9, hs = 0;
        for (let dz = -16; dz <= 16; dz++) for (let dx = -16; dx <= 16; dx++) {
          const xx = x + dx, zz = z + dz; if (xx < 0 || zz < 0 || xx >= GW || zz >= GD || Tur[zz * GW + xx] !== 1) continue;
          const d = Math.hypot(dx, dz); if (d < en) { en = d; hs = Hm[zz * GW + xx]; }
        }
        if (en < 1e9) camlar.push([z * GW + x, PT + Math.max(3, (hs - PT) * 0.8 - en * 2.2)]);
      });
    }
    for (const [i, h] of camlar) { Hm[i] = h; Tur[i] = 3; }
    // ---- küpler: üstte iki sıra karo, açık kenarların altı cam
    const ortulu = (x, z) => x >= 0 && z >= 0 && x < GW && z < GD && (Tur[z * GW + x] === 1 || Tur[z * GW + x] === 2);
    for (let z = 0; z < GD; z++) for (let x = 0; x < GW; x++) {
      const t = Tur[z * GW + x]; if (!t) continue;
      const h = Math.round(Hm[z * GW + x]);
      const acik = !ortulu(x - 1, z) || !ortulu(x + 1, z) || !ortulu(x, z - 1) || !ortulu(x, z + 1);
      for (let y = PT; y < h; y++) {
        let c;
        if (t === 3) c = (z % 4 === 0) ? DOGRAMA : ton(CAM, x, y, z);
        else if (y >= h - 2 || !acik) c = ton(y >= h - 1 && acik ? KARO2 : KARO, x, y, z);
        else c = ((!ortulu(x - 1, z) || !ortulu(x + 1, z) ? z : x) % 4 === 0) ? DOGRAMA : ton(CAM, x, y, z);
        v.set(x, y, z, c);
      }
    }
    v.muhur();
    [[6, 40], [9, 63], [4, 81]].forEach(([x, z], i) => v.person(x - 4, z, [0x34506e, 0x8a3b3b, 0x3f6b4a][i]));
    return { v, W, H, D, zemin: 'pave' };
  }
  ELLE['au-sidney-opera-binasi'] = {
    kur: kurSidney, SID, sidneyKabuklar,
    bilgi: {
      elle: true, ad: 'Sidney Opera Binası',
      gercek: 'Uzunluk 183 m, en geniş yeri 120 m. En yüksek kabuk deniz düzeyinden 67 m (ön avludan 63,4 m). Podyum +12,80 m, ön avlu +3,60 m. Kabuk küresi yarıçapı 75,2 m',
      kaynaklar: [['Koruma Yönetim Planı', 'https://www.sydneyoperahouse.com/sites/default/files/collaborodam_assets/soh-cmp-interactive-1.pdf'],
        ['Lewis (Royal Society of NSW)', 'https://royalsoc.org.au/wp-content/uploads/2024/09/106_12_lewis.pdf'],
        ['Küresel çözüm', 'https://www.sydneyoperahouse.com/our-story/the-spherical-solution'],
        ['Wikipedia', 'https://en.wikipedia.org/wiki/Sydney_Opera_House'],
        ['OSM relation/9596872', 'https://www.openstreetmap.org/relation/9596872']],
      tahmin: 'Yalnızca en yüksek kabuğun yüksekliği yayımlanmış; öteki kabukların tepe ve arka uç yükseklikleri oran tahmini. Cam duvarlar, yan kabuklar, podyum cephesi ve merdiven basitleştirildi',
      aciklama: 'Kabuk, podyum ve cam duvar planı OpenStreetMap\'ten; her yarım kabuk 75,2 m yarıçaplı bir küre yüzeyi. Açılış bakışı kuzeydoğudan, limandan.',
    },
  };

  /* ================= Özgürlük Heykeli =================
     Çerçeve: kaide karesine hizalı; heykel küçük z'ye (güneydoğuya) bakar, meşaleli sağ kol küçük x tarafında. */
  const OZG = {
    kale: 10,        // Fort Wood yıldızının üstü (OSM etiketi)
    teras: [14, 20], // iki teras kademesinin üstü; ikincisi yayımlanmış temel yüksekliği (19,81 m)
    kaide: 47,       // kaide üstü, zeminden (yayımlanmış 46,94 m)
    bas: 34,         // topuktan baş üstüne (yayımlanmış 33,86 m)
    mesale: 46,      // kaide üstünden meşale ucuna (yayımlanmış 46,05 m)
  };
  function kurOzgurluk() {
    const L = ELLE_PLAN.ozgurluk, KX = 22;
    const kay = (g) => g.map((p) => [p[0] - KX, p[1]]);
    const pay = 14, GW = 97, GD = 101, W = GW + 2 * pay, D = GD + 2 * pay, H = OZG.kaide + OZG.mesale + 3;
    const v = new Vox(W, H, D, pay, pay);
    const TAS = 0xc1ba9d, TAS2 = 0xb3ac90, DOSEME = 0xbeba9f, GRANIT = 0xcbc3ad, GRANIT2 = 0xb9b19a, GOLGE = 0x4a463e;
    const BAKIR = 0x6fae9c, BAKIR2 = 0x5e9a89, BAKIR3 = 0x83bfad, ALTIN = 0xe0b030, ALTIN2 = 0xf3cf55;
    const par = (id) => L.parca.find((q) => q.id === id);
    // ---- Fort Wood: 11 köşeli yıldız
    for (const r of L.kale) hucreler(kay(r), (x, z) => { for (let y = 0; y < OZG.kale; y++) v.set(x, y, z, ton(y === OZG.kale - 1 ? DOSEME : (y % 4 === 3 ? TAS2 : TAS), x, y, z)); });
    // ---- teraslar ve merdiven kütleleri (OSM parçaları, yükseklik etiketleriyle)
    const t1 = kay(par('way/229651147').g), t2 = kay(par('way/229651143').g);
    hucreler(t1, (x, z) => { for (let y = OZG.kale; y < OZG.teras[0]; y++) v.set(x, y, z, ton(y === OZG.teras[0] - 1 ? DOSEME : TAS, x, y, z)); });
    hucreler(t2, (x, z) => { for (let y = OZG.teras[0]; y < OZG.teras[1]; y++) v.set(x, y, z, ton(y === OZG.teras[1] - 1 ? DOSEME : TAS, x, y, z)); });
    for (const q of L.parca) {
      if (!q.id.startsWith('relation/') || !q.h) continue;
      const ust = Math.round(q.h + (q.h > 14 ? 2 : 0));   // üst kademe, ikinci terasın yayımlanmış yüksekliğine göre 2 m kaydırıldı
      hucreler(kay(q.g), (x, z) => { for (let y = OZG.kale; y < ust; y++) if (!v.has(x, y, z)) v.set(x, y, z, ton(y === ust - 1 ? GRANIT : TAS2, x, y, z)); });
    }
    // ---- kaide: merkez OSM'deki kaide karesinden; kademeler yayımlanmış taban (18,9 m) ve tepe (12 m) genişliğine göre
    const kg = kay(par('way/229651145').g), cx = kg.reduce((t, p) => t + p[0], 0) / kg.length, cz = kg.reduce((t, p) => t + p[1], 0) / kg.length;
    const kare = (yar, y0, y1, c) => v.box(Math.round(cx - yar), y0, Math.round(cz - yar), Math.round(cx + yar), y1, Math.round(cz + yar), c);
    const Y0 = OZG.teras[1], YK = OZG.kaide;
    const kademe = [[Y0, Y0 + 6, 9.45, 9.0], [Y0 + 6, Y0 + 10, 8.0, 7.6], [Y0 + 10, Y0 + 20, 7.2, 6.6], [Y0 + 20, YK - 2, 6.3, 6.0]];
    for (const [a, b, r0, r1] of kademe) for (let y = a; y < b; y++) { const r = r0 + (r1 - r0) * (y - a) / (b - a); kare(r, y, y + 1, (x, yy, z) => ton((yy - a) % 3 === 2 ? GRANIT2 : GRANIT, x, yy, z)); }
    kare(8.2, YK - 2, YK - 1, (x, y, z) => ton(GRANIT2, x, y, z)); kare(8.2, YK - 1, YK, (x, y, z) => ton(GRANIT, x, y, z));   // balkon
    // kalkan frizi ve sütunlu loca (stilize)
    for (let k = -6; k <= 6; k += 2) for (const yon of [0, 1, 2, 3]) {
      const yz = Y0 + 8, r = 8.0 - 0.1;
      const [px, pz] = yon === 0 ? [cx + k, cz - r] : yon === 1 ? [cx + k, cz + r - 1] : yon === 2 ? [cx - r, cz + k] : [cx + r - 1, cz + k];
      v.paint(Math.floor(px), yz, Math.floor(pz), GRANIT2);
    }
    for (let y = Y0 + 12; y < Y0 + 18; y++) for (let k = -4; k <= 4; k++) {
      if (k % 2 === 0 && y < Y0 + 17) continue;   // sütunlar
      const r = 7.2 + (6.6 - 7.2) * (y - Y0 - 10) / 10;
      for (const [px, pz] of [[cx + k, cz - r], [cx + k, cz + r - 1], [cx - r, cz + k], [cx + r - 1, cz + k]]) v.paint(Math.floor(px), y, Math.floor(pz), GOLGE);
    }
    // ---- heykel: yatay elips dilimleri (h: kaide üstünden yükseklik)
    const yesil = (x, y, z) => { const a = Math.atan2(z + 0.5 - cz, x + 0.5 - cx), k = Math.floor((a * 9 + y * 0.35 + 40)) % 4; return ton(k === 0 ? BAKIR2 : (k === 2 ? BAKIR3 : BAKIR), x, y, z); };
    const dilim = [[0, 5.4, 5.6], [1, 5.2, 5.4], [4, 5.0, 5.1], [10, 4.7, 4.6], [16, 4.5, 4.0], [21, 4.3, 3.6], [25, 4.5, 3.3], [27, 3.4, 2.6]];
    for (let h = 0; h < 27; h++) {
      let i = 0; while (i + 1 < dilim.length - 1 && dilim[i + 1][0] <= h) i++;
      const a = dilim[i], b = dilim[i + 1], t = Math.min(1, (h - a[0]) / (b[0] - a[0]));
      v.ell(cx, cz + (h < 6 ? 0.4 : 0), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, YK + h, YK + h + 1, yesil);
    }
    v.ell(cx, cz, 1.6, 1.6, YK + 27, YK + 29, yesil);                                   // boyun
    [[29, 1.6, 1.8], [30, 2.0, 2.2], [31, 2.0, 2.2], [32, 2.0, 2.2], [33, 1.8, 2.0]].forEach(([h, rx, rz]) => v.ell(cx, cz + 0.2, rx, rz, YK + h, YK + h + 1, yesil));   // baş: üstü 34 m
    v.ell(cx, cz + 2.4, 1.2, 1.2, YK + 30, YK + 32, yesil);                              // topuz
    v.ell(cx, cz, 2.6, 2.7, YK + 32, YK + 33, (x, y, z) => ton(BAKIR3, x, y, z));        // taç çemberi
    for (const a of [-78, -52, -26, 0, 26, 52, 78]) {                                    // 7 ışın, yelpaze biçiminde
      const r = a * Math.PI / 180, sx = Math.sin(r), sy = Math.cos(r), zi = Math.floor(cz - 1);
      v.line(Math.floor(cx + 2.6 * sx), YK + 32 + Math.round(1.6 * sy), zi, Math.floor(cx + 5.4 * sx), YK + 32 + Math.round(5.0 * sy), zi, BAKIR3);
    }
    // sağ kol (küçük x), meşale
    for (let i = 0; i <= 26; i++) { const t = i / 26, r = 1.75 - 0.6 * t; v.ell(cx - 3.7 - 1.7 * t, cz - 0.3 - 0.5 * t, r, r, YK + 25 + Math.round(12.5 * t), YK + 26 + Math.round(12.5 * t), yesil); }
    const mx = Math.floor(cx - 5.4) + 0.5, mz = Math.floor(cz - 0.8) + 0.5;   // hücre ortasına oturt: tek küplük alev ucu kaybolmasın
    v.ell(mx, mz, 1.35, 1.35, YK + 37, YK + 39, yesil);                                  // el
    v.ell(mx, mz, 0.8, 0.8, YK + 39, YK + 41, (x, y, z) => ton(BAKIR2, x, y, z));        // meşale sapı
    v.ell(mx, mz, 2.3, 2.3, YK + 41, YK + 42, (x, y, z) => ton(BAKIR3, x, y, z));        // meşale balkonu
    [[42, 1.5], [43, 1.5], [44, 1.1], [45, 0.6]].forEach(([h, r]) => v.ell(mx, mz, r, r, YK + h, YK + h + 1, (x, y, z) => ((x + y + z) % 3 === 0 ? ALTIN2 : ALTIN)));   // altın kaplı alev, ucu 46 m
    // sol kol ve tablet
    v.ell(cx + 4.1, cz - 1.4, 1.7, 2.6, YK + 17, YK + 22, yesil);
    for (let h = 18; h < 25; h++) { const zt = Math.round(cz - 4.4 + (h - 18) * 0.18); v.box(Math.round(cx + 2), YK + h, zt, Math.round(cx + 6), YK + h + 1, zt + 1, (x, y, z) => ton(BAKIR3, x, y, z)); }
    v.muhur();
    [[30, -3], [48, -4], [66, -3]].forEach(([x, z], i) => v.person(x, z, [0x34506e, 0x8a3b3b, 0x3f6b4a][i]));
    return { v, W, H, D, zemin: 'grass' };
  }
  ELLE['us-ozgurluk-heykeli'] = {
    kur: kurOzgurluk, OZG,
    bilgi: {
      elle: true, ad: 'Özgürlük Heykeli',
      gercek: 'Zeminden meşale ucuna 92,99 m; kaide üstü 46,94 m. Heykel topuktan baş üstüne 33,86 m. Sağ kol 12,80 m, bel 10,67 m, tablet 7,19 × 4,14 m. Kaide tabanda 18,9 m, tepede 12 m kare',
      kaynaklar: [['NPS: Statue Statistics', 'https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm'],
        ['NPS El Kitabı 11', 'https://npshistory.com/handbooks/historical/11/hh11k1.htm'],
        ['NPS: Fort Wood', 'https://www.nps.gov/places/000/fort-wood.htm'],
        ['Wikipedia', 'https://en.wikipedia.org/wiki/Statue_of_Liberty'],
        ['OSM way/32965412', 'https://www.openstreetmap.org/way/32965412']],
      tahmin: 'Heykelin gövdesi, başı, taç ışınları ve meşalesi 1 metrelik küplerle stilize. Kaidenin ara kademeleri, friz ve loca tahmin. Fort Wood duvar yüksekliği (10 m) OSM etiketinden. Yüzün güneydoğuya baktığı varsayıldı',
      aciklama: 'Fort Wood yıldızı, teraslar ve merdivenler OpenStreetMap çizimlerinden; kaide ve heykel yayımlanmış ölçülere göre elle kuruldu.',
    },
  };
  /* ================= Eyfel Kulesi =================
     Çerçeve: taban karesine hizalı, merkez (0,0); kule dört yönde simetrik.
     Kafes: her ayağın dört köşe kirişi, yüzlerinde çapraz bağlar ve yatay kuşaklar (1 küp kalınlığında). */
  const EYF = {
    h: 330,                                                               // anten ucu (2022'den beri)
    dis: [[0, 62.45], [57.63, 30.5], [115.73, 17.5], [276.13, 6.5]],         // gövdenin dış yarı genişliği (yükseklik, m)
    bosluk: [[0, 37.12], [57.63, 15], [115.73, 7], [170, 0]],                // iki ayak arasındaki açıklığın yarısı
    kat: [57, 115, 276],                                                  // kat döşemeleri (57,63 / 115,73 / 276,13 m)
    katYari: [35, 20, 9],                                                 // kat platformlarının yarı genişliği
    kemer: { tepe: 39, R: 37 },                                           // süs kemeri: tepe yüksekliği ve yarıçap
    kiris: [50, 110],                                                     // kat altı kafes kirişlerinin altı
  };
  const araLog = (N, y) => { for (let i = 1; i < N.length; i++) if (y <= N[i][0] || i === N.length - 1) { const t = (y - N[i - 1][0]) / (N[i][0] - N[i - 1][0]); return N[i - 1][1] * Math.pow(N[i][1] / N[i - 1][1], t); } };
  const araDog = (N, y) => { for (let i = 1; i < N.length; i++) if (y <= N[i][0] || i === N.length - 1) { const t = Math.min(1, (y - N[i - 1][0]) / (N[i][0] - N[i - 1][0])); return N[i - 1][1] + (N[i][1] - N[i - 1][1]) * t; } };
  function kurEyfel() {
    const pay = 12, Y = 62 + pay, W = 2 * Y, D = 2 * Y, H = EYF.h + 1;
    const v = new Vox(W, H, D, Y, Y);
    const DEMIR = [0x7a6741, 0x86734a, 0x937f54], DOSEME = 0x5b4f40, TAS = 0xcfc6b0, CAM = 0x3a3f42, KOSK = 0x7c4a3c, ANTEN = 0x9b9a94;
    const renk = (y) => DEMIR[y < 58 ? 0 : y < 116 ? 1 : 2];
    const hc = (s, u) => (s > 0 ? u : -u - 1);
    /* Sekiz katlı simetri: (u, w) yarı düzlem koordinatları, dört çeyrek ve köşegen yansıması. */
    const koy = (u, y, w, c) => {
      for (const sx of [1, -1]) for (const sz of [1, -1]) {
        const a = hc(sx, u), b = hc(sz, w), k = c == null ? renk(y) : c;
        v.set(a, y, b, ton(k, a, y, b)); v.set(hc(sx, w), y, hc(sz, u), ton(k, b, y, a));
      }
    };
    const dis = (y) => Math.round(araLog(EYF.dis, y + 0.5)) - 1;              // dış köşe kirişinin hücresi
    const ic = (y) => { const g = araDog(EYF.bosluk, y + 0.5); return g > 0.5 ? Math.round(g) : 0; };
    // ---- çapraz bağ panelleri: panel yüksekliği ayak genişliğinin 0,6 katı
    const panel = [];
    for (let y = 4; y < 272;) { const p = Math.max(6, Math.min(14, Math.round((dis(y) - ic(y)) * 0.6))); panel.push([y, Math.min(272, y + p)]); y += p; }
    // ---- ayaklar ve gövde
    for (let y = 0; y < 273; y++) {
      const ib = dis(y), ia = ic(y), tek = ia === 0;
      if (y < 4) {   // taş ayak blokları (her köşe kirişinin altında)
        for (const cu of [ia, ib]) for (const cw of [ia, ib]) if (cu <= cw)
          for (let u = Math.max(35, cu - 3); u <= Math.min(61, cu + 3); u++) for (let w = Math.max(35, cw - 3); w <= Math.min(61, cw + 3); w++) koy(u, y, w, TAS);
      }
      koy(ib, y, ib); koy(ia, y, ib); if (!tek) koy(ia, y, ia);
      const pn = panel.find((q) => y >= q[0] && y < q[1]);
      if (!pn) continue;
      const yuz = (u) => { koy(u, y, ib); if (!tek) koy(u, y, ia); };
      if (y === pn[0]) for (let u = ia; u <= ib; u++) yuz(u);
      const t0 = (y - pn[0]) / (pn[1] - pn[0]), t1 = (y + 1 - pn[0]) / (pn[1] - pn[0]);
      const a0 = Math.round(ia + t0 * (ib - ia)), a1 = Math.max(a0, Math.round(ia + t1 * (ib - ia)));
      for (let u = a0; u <= Math.min(ib, a1); u++) { yuz(u); yuz(ia + ib - u); }
    }
    // ---- süs kemerleri (dört yüzde), kemerle kiriş arasındaki dikmeler
    const K = EYF.kemer, ky = K.tepe - K.R;
    for (let y = 4; y < EYF.kiris[0]; y++) {
      const ib = dis(y), ia = ic(y);
      for (let u = 0; u < ia; u++) {
        const d = Math.hypot(u + 0.5, y + 0.5 - ky);
        if (d < K.R && d >= K.R - 2) koy(u, y, ib);
        else if (d >= K.R && u % 6 === 3 && y > K.tepe - 12) koy(u, y, ib);
      }
    }
    // ---- kat altı kafes kirişleri
    const kafes = (y0, y1) => { for (let y = y0; y < y1; y++) { const ib = dis(y), dy = y - y0; for (let u = 0; u <= ib; u++) if (y === y0 || y === y1 - 1 || (u + dy) % 6 === 0 || ((u - dy) % 6 + 6) % 6 === 0) koy(u, y, ib); } };
    kafes(EYF.kiris[0], EYF.kat[0]); kafes(EYF.kiris[1], EYF.kat[1]);
    // ---- 1. kat: ortası boş döşeme, korkuluk, köşkler (OSM çizimleri)
    const k1 = EYF.kat[0], r1 = EYF.katYari[0];
    for (let u = 0; u < r1; u++) for (let w = u; w < r1; w++) if (w >= 14) koy(u, k1, w, DOSEME);
    for (let u = 0; u < r1; u++) { koy(u, k1 + 1, r1 - 1); koy(u, k1 - 1, r1 - 1); }
    for (const q of ELLE_PLAN.eyfel.parca) if (q.h === 64 && q.ad) hucreler(q.g, (x, z) => { for (let y = k1 + 1; y < 64; y++) v.set(x, y, z, ton(y === 63 ? DOSEME : ((x + z) % 3 === 0 ? KOSK : CAM), x, y, z)); });
    // ---- 2. kat: iki düzey
    const k2 = EYF.kat[1], r2 = EYF.katYari[1];
    for (let u = 0; u < r2; u++) for (let w = u; w < r2; w++) { koy(u, k2, w, DOSEME); if (w < r2 - 2) koy(u, k2 + 4, w, DOSEME); }
    for (let u = 0; u < r2; u++) { koy(u, k2 + 1, r2 - 1); if (u % 3 === 0 && u < r2 - 2) for (let y = k2 + 1; y < k2 + 4; y++) koy(u, y, r2 - 3); }
    // ---- 3. kat, çan kulesi ve anten direği
    const k3 = EYF.kat[2], r3 = EYF.katYari[2];
    for (let y = 273; y < k3; y++) { const r = dis(y) + 1 + (y - 272); for (let u = 0; u <= r; u++) koy(u, y, r); }
    const dolu = (r, y, c) => { for (let u = 0; u < r; u++) for (let w = u; w < r; w++) koy(u, y, w, c); };
    dolu(r3, k3, DOSEME);
    for (let y = k3 + 1; y < k3 + 4; y++) for (let u = 0; u < r3; u++) koy(u, y, r3 - 1, u % 2 ? CAM : null);
    dolu(r3, k3 + 4, DOSEME);
    for (let y = k3 + 5; y < k3 + 8; y++) for (let u = 0; u < r3; u += 2) koy(u, y, r3 - 1);
    dolu(r3, k3 + 8, DOSEME);
    for (let y = k3 + 9; y < k3 + 14; y++) { for (let u = 0; u < 4; u++) koy(u, y, 3, u % 2 ? CAM : null); }
    dolu(4, k3 + 14, DOSEME);
    for (let y = k3 + 15; y < 296; y++) { const r = Math.max(1, 3 - Math.floor((y - k3 - 15) / 2)); koy(r, y, r); koy(0, y, r); }
    for (let y = 296; y < 300; y++) dolu(1, y);
    for (let y = 300; y < EYF.h; y++) { dolu(y < 312 ? 2 : 1, y, y < 312 && y % 3 === 0 ? 0x86857f : ANTEN); }
    for (const [x, z] of [[-20, -30], [-17, -31], [4, -22], [25, -40], [-28, 10], [30, -6], [0, 0], [3, 2], [-52, -58]]) v.person(x, z);
    return { v, W, H, D, zemin: 'pave' };
  }
  ELLE['fr-eyfel-kulesi'] = {
    kur: kurEyfel, EYF,
    bilgi: {
      elle: true, ad: 'Eyfel Kulesi',
      gercek: 'Yükseklik 330 m (antenle). Taban dıştan dışa 124,90 m, ayaklar arası açıklık 74,24 m, her ayak 25 m. Katlar 57,63 / 115,73 / 276,13 m; kat platformları 70,69 / 40,96 / 18,65 m. Kemerler 39 m yüksek, 74 m çaplı',
      kaynaklar: [['toureiffel.paris: Chiffres clés', 'https://www.toureiffel.paris/fr/le-monument/chiffres-cle'],
        ['Wikipédia: Tour Eiffel', 'https://fr.wikipedia.org/wiki/Tour_Eiffel'],
        ['toureiffel.paris: boya', 'https://www.toureiffel.paris/en/the-monument/painting-eiffel-tower'],
        ['OSM way/5013364', 'https://www.openstreetmap.org/way/5013364']],
      tahmin: 'Gövdenin kat aralarındaki genişliği OSM parçalarından, eğrisi ara değer. Ayakların kalınlığı ve 170 m\'de birleşmesi tahmin. Kafes sadeleştirildi: gerçekte çok daha sık. Tepe köşkü ve anten stilize; asansörler, merdivenler ve zemindeki gişeler çizilmedi',
      aciklama: 'Her ayak dört köşe kirişi, çapraz bağlar ve yatay kuşaklarla, 1 küp kalınlığında kafes olarak kuruldu. 1. kat köşkleri OpenStreetMap çizimlerinden.',
    },
  };
  /* ================= Kurtarıcı İsa Heykeli =================
     Çerçeve: kaide (şapel) çizimine hizalı, merkez (0,0); heykel küçük z'ye (doğuya, seyir terasına) bakar. */
  const CRI = {
    kaide: 8,        // kaide yüksekliği (yayımlanmış)
    heykel: 30,      // heykel yüksekliği (yayımlanmış)
    acik: 28,        // kol açıklığı (yayımlanmış)
    bas: 4,          // baş 3,75 m (yayımlanmış)
    el: 3,           // el 3,2 m (yayımlanmış)
    omuz: 25,        // omuz üstü, heykel tabanından (tahmin)
  };
  function kurCristo() {
    const L = ELLE_PLAN.cristo, pay = 8;
    const [tx0, tx1, tz0, tz1] = kutu(L.teras);
    const ox = Math.max(-tx0, CRI.acik / 2) + pay, oz = -tz0 + pay, W = ox + Math.max(tx1, CRI.acik / 2) + pay, D = oz + tz1 + pay, H = CRI.kaide + CRI.heykel + 1;
    const v = new Vox(W, H, D, ox, oz);
    const TAS = 0xc9ccc0, TAS2 = 0xb9bdb0, TAS3 = 0xd6d9cd, MERMER = 0x3b3c40, MERMER2 = 0x2e2f33, DOSEME = 0xbdb6a6, KORKULUK = 0x9d9788;
    // ---- seyir terası: zemin katmanında döşeme, kenarında 1 m korkuluk (OSM yaya alanı)
    hucreler(L.teras, (x, z) => { v.set(x, -1, z, ton(DOSEME, x, 0, z)); if (kenarUzak(L.teras, x + 0.5, z + 0.5) < 0.75) v.set(x, 0, z, ton(KORKULUK, x, 0, z)); });
    // ---- kaide: OSM'deki şapel çizimi (köşeleri pahlı kare), siyah mermer
    const K = CRI.kaide;
    hucreler(L.sapel, (x, z) => { for (let y = 0; y < K; y++) v.set(x, y, z, ton(y === 0 || y === K - 1 ? MERMER2 : MERMER, x, y, z)); });
    for (let y = 1; y < 4; y++) for (const x of [-1, 0]) v.set(x, y, kutu(L.sapel)[2], 0x6a4e36);   // şapel kapısı (stilize)
    // ---- gövde: eliptik dilimler; s = heykel tabanından yükseklik
    const tas = (x, y, z) => ton((x & 1) && y < K + 20 ? TAS2 : TAS, x, y, z);
    const dilim = (s0, s1, rx, rz, cz = 0) => v.ell(0, cz, rx, rz, K + s0, K + s1, tas);
    dilim(0, 2, 3.6, 3.1); dilim(2, 7, 3.4, 2.9); dilim(7, 12, 3.2, 2.8); dilim(12, 18, 3.0, 2.7);
    dilim(18, 21, 3.2, 2.8); dilim(21, 23, 3.6, 2.8); dilim(23, CRI.omuz, 4.1, 2.6);
    dilim(CRI.omuz, CRI.omuz + 1, 1.2, 1.2, -0.2);                        // boyun
    const b0 = CRI.heykel - CRI.bas;
    dilim(b0, b0 + 1, 1.5, 1.6, -0.5); dilim(b0 + 1, b0 + 3, 1.7, 1.9, -0.5); dilim(b0 + 3, b0 + 4, 1.3, 1.5, -0.3);   // baş, hafifçe öne eğik
    // ---- kollar: omuz düzeyinde yatay; gövdeye yakın yerde sarkan yen
    const ust = K + CRI.omuz, yar = CRI.acik / 2;
    for (let u = 3; u < yar; u++) {
      const el = u >= yar - CRI.el;
      const alt = el ? 1 : u < 5 ? 6 : u < 7 ? 5 : u < 10 ? 4 : 3;      // kolun (yenin) kalınlığı
      const der = u < 9 ? 2 : 1;                                                                // yarı derinlik
      for (const sx of [1, -1]) { const x = sx > 0 ? u : -u - 1; for (let y = ust - (el ? 2 : 1) - alt + 1; y <= ust - (el ? 2 : 1); y++) for (let z = -der; z < der; z++) v.set(x, y, z, ton(el ? TAS3 : TAS, x, y, z)); }
    }
    for (const [x, z] of [[-1, -12], [1, -14], [3, -20], [-2, -28], [2, -30], [0, -44], [-6, 5], [7, 6], [-8, -4]]) v.person(x, z);
    return { v, W, H, D, zemin: 'grass' };
  }
  ELLE['br-kurtarici-isa-heykeli'] = {
    kur: kurCristo, CRI,
    bilgi: {
      elle: true, ad: 'Kurtarıcı İsa Heykeli',
      gercek: 'Heykel 30 m, kaide 8 m, toplam 38 m. Kol açıklığı 28 m. Baş 3,75 m, eller 3,2 m. Doğuya, Guanabara Körfezi\'ne bakar. Betonarme, sabuntaşı kaplama; kaide siyah mermer',
      kaynaklar: [['Wikipedia: Christ the Redeemer', 'https://en.wikipedia.org/wiki/Christ_the_Redeemer_(statue)'],
        ['São Paulo Meclisi haberi', 'https://www.al.sp.gov.br/noticia/?id=310849'],
        ['Wikipédia: Cristo Redentor', 'https://pt.wikipedia.org/wiki/Cristo_Redentor'],
        ['OSM way/105667349', 'https://www.openstreetmap.org/way/105667349']],
      tahmin: 'Gövdenin genişliği, kol kalınlığı, omuz yüksekliği ve yenlerin biçimi tahmin; yüz ayrıntısı yok. Kaide planı OSM\'deki şapel çiziminden (OSM\'de "doğrulanmalı" notu var). Teras düz çizildi: merdivenler, yürüyen merdivenler ve dağ yok',
      aciklama: 'Kaide ve seyir terası OpenStreetMap çizimlerinden; heykel yayımlanmış ölçülere göre 1 metrelik küplerle elle kuruldu.',
    },
  };
})();
