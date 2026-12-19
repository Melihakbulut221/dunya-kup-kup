'use strict';
/* Yapılar, bölüm 2: müzeler, müzik, gezinti, kahvehaneler. */

/* OpenStreetMap bina çizimleri (metre; x: cephe boyunca, z: derinlik). Sokak cephesi z = 0'a hizalandı.
   dis = dış sınır, ic = iç avlular. */
const OSMP = {
  // Kohlmarkt cephesi 18,3 m; çerçeve 18,6 × 41,2 m
  demel: { dis: [[17.6, 41.1], [1.9, 41.2], [0.0, 0.0], [18.3, 0.0], [18.6, 22.3], [17.5, 22.2]], ic: [[[6.7, 27.6], [13.4, 27.5], [13.8, 16.9], [6.9, 16.8]], [[11.3, 38.5], [11.1, 31.4], [8.4, 31.5], [8.3, 38.6]]] },
  // Dorotheergasse cephesi 35 m; çerçeve 36,0 × 29,4 m
  hawelka: { dis: [[29.6, 23.4], [33.7, 23.6], [33.9, 20.1], [31.8, 20.1], [31.8, 15.0], [33.1, 14.9], [33.6, 10.9], [32.6, 9.3], [35.3, 9.4], [36.0, 0.0], [1.1, 0.0], [0.5, 9.6], [3.2, 10.1], [3.0, 12.2], [3.7, 13.4], [0.3, 13.0], [0.0, 17.3], [6.2, 18.2], [6.1, 22.1], [3.9, 21.9], [3.7, 24.4], [12.6, 25.1], [12.5, 28.2], [28.8, 29.4]], ic: [[[14.1, 22.6], [13.9, 12.2], [22.8, 12.2], [22.6, 22.7]]] },
  // Gumpendorfer Straße cephesi 29 m + pahlı köşe; çerçeve 40,2 × 27,9 m
  sperl: { dis: [[21.0, 26.8], [21.5, 16.3], [11.4, 16.1], [11.1, 26.4], [0.0, 25.8], [0.2, 12.8], [2.5, 12.8], [2.1, 0.0], [31.3, 0.7], [31.2, 0.1], [36.6, 0.0], [38.4, 0.5], [39.9, 2.1], [39.3, 10.2], [36.0, 27.9]], ic: [] },
  // Domgasse cephesi 16,1 m; çerçeve 16,1 × 22,3 m
  mozarthaus: { dis: [[0.0, 0.0], [16.1, 0.0], [16.1, 11.4], [11.6, 11.3], [10.2, 22.3], [2.4, 21.4]], ic: [] },
  // Philharmonikerstraße cephesi 75 m; çerçeve 76,5 × 40,7 m
  sacher: { dis: [[1.1, 0.0], [15.8, 0.7], [16.1, 0.0], [24.7, 0.2], [24.8, 1.1], [33.1, 1.6], [76.5, 1.6], [75.6, 40.7], [32.2, 39.9], [0.0, 37.7]], ic: [] },
  // Herrengasse cephesi 70 m; çerçeve 97,2 × 72,8 m
  ferstel: { dis: [[22.9, 0.2], [82.7, 0.2], [83.6, 0.8], [92.6, 0.2], [93.4, 0.6], [93.2, 1.8], [97.2, 10.3], [96.1, 11.1], [91.5, 19.0], [90.6, 19.2], [80.2, 35.5], [79.5, 35.6], [75.1, 42.0], [74.3, 44.0], [43.4, 24.0], [12.7, 72.8], [0.0, 65.0], [24.3, 27.0], [13.5, 20.8], [17.2, 12.7], [22.7, 15.9], [27.0, 8.9], [19.3, 8.5]], ic: [[[31.0, 22.6], [27.9, 28.1], [31.8, 30.3], [34.8, 24.8]]] },
  // Kegelgasse cephesi 54 m (öne alındı), Löwengasse cephesi 34 m (sağ yan); çerçeve 54,1 × 44,0 m
  hundertwasser: { dis: [[2.2, 0.9], [4.4, 0.0], [7.3, 0.3], [9.0, 1.6], [16.0, 1.0], [17.5, 0.2], [36.5, 0.2], [38.9, 13.9], [34.7, 14.5], [34.0, 12.3], [30.9, 12.9], [31.2, 15.1], [16.1, 16.3], [15.8, 13.5], [13.4, 13.8], [13.9, 18.6], [15.6, 18.5], [15.9, 21.8], [14.4, 22.2], [15.7, 31.2], [16.9, 30.8], [18.2, 31.4], [20.7, 29.8], [21.8, 31.4], [41.9, 28.0], [44.0, 39.7], [23.8, 43.3], [25.2, 51.3], [8.0, 54.1], [6.7, 46.6], [5.6, 46.8], [4.2, 38.2], [5.5, 37.6], [5.1, 35.4], [3.8, 35.6], [2.6, 27.1], [4.2, 26.9], [2.1, 11.4], [0.7, 11.4], [0.0, 5.5], [1.2, 5.2], [1.2, 2.7]].map(([X, Z]) => [54.1 - Z, X]), ic: [] },
};

/* OSM çiziminden kurulan parsel yapısı: çokgen taban, cephe pencereleri, kenardan yükselen çatı.
   o.h = saçak yüksekliği, o.rh = çatı yüksekliği, o.kirp = [x0, z0, x1, z1] dışında kalan kısım çizilmez. */
function parsel(v, P, o) {
  const xs = P.dis.map((p) => p[0]), zs = P.dis.map((p) => p[1]), kp = o.kirp;
  let x0 = Math.floor(Math.min(...xs)) - 1, x1 = Math.ceil(Math.max(...xs)) + 2, z0 = Math.floor(Math.min(...zs)) - 1, z1 = Math.ceil(Math.max(...zs)) + 2;
  if (kp) { x0 = Math.max(x0, kp[0] - 1); z0 = Math.max(z0, kp[1] - 1); x1 = Math.min(x1, kp[2] + 1); z1 = Math.min(z1, kp[3] + 1); }
  const gh = o.gh ?? 5, h = o.h;
  v.poli(P.dis, 0, h, (x, y, z) => {
    if (kp && (x < kp[0] || x >= kp[2] || z < kp[1] || z >= kp[3])) return null;
    return y < gh ? (o.base ?? 0xbfb49c) : (y === h - 1 ? (o.trim ?? C.white) : o.c);
  }, P.ic);
  v.cephe(x0, gh, z0, x1, h - 1, z1, { p: o.p ?? 3, w: o.w ?? 1, base: 1, fh: o.fh ?? 4, wh: o.wh ?? 2, yuz: o.yuz });
  if (o.shop != null) v.cephe(x0, 0, z0, x1, gh, z1, { p: 4, w: 3, base: 1, fh: 99, wh: gh - 2, c: o.shop, yuz: o.shopYuz ?? 'f' });
  v.cati(x0, z0, x1, z1, 0, h, o.rh ?? 4, o.rc ?? C.slate, o.rs ?? 1);
}

/* Komşular ana yapının çevresinde KOMSU_PAY metreye kadar çizilir; daha ötesi kesilir. */
const KOMSU_PAY = 22;
function kirpKutu(P) {
  const xs = P.dis.map((p) => p[0]), zs = P.dis.map((p) => p[1]);
  return [Math.floor(Math.min(...xs)) - KOMSU_PAY, Math.floor(Math.min(...zs)) - KOMSU_PAY, Math.ceil(Math.max(...xs)) + KOMSU_PAY, Math.ceil(Math.max(...zs)) + KOMSU_PAY];
}
// Izgara ölçüsü: ana yapı + komşu payı + boşluk
function alan(P, bos = 8) {
  const k = kirpKutu(P);
  return { W: k[2] - k[0] + 2 * bos, D: k[3] - k[1] + 2 * bos, ox: bos - k[0], oz: bos - k[1] };
}
/* Bitişik komşu binalar: OSM çizimi ve yüksekliği; ana yapıdan ayırt edilsin diye soluk renkte.
   Her komşu ayrı bir ızgarada kurulur, sonra ana ızgaradaki boş hücrelere kopyalanır.
   k.h yoksa k.tah, o da yoksa kat sayısından tahmin. k.duz = düz çatı.
   k.kalan = büyük bir yerleşkenin etiketsiz kalanı: önce çizilen komşuların 1 m çevresine girmez. */
function komsular(v, P, K) {
  const kp = kirpKutu(P), renk = [0xd3cfc5, 0xc8c5bc, 0xd9d5cb, 0xcdc9bf], cati = [0x6f747a, 0x8b6558, 0x777c82];
  const taban = v.W * v.D, dolu = new Uint8Array(taban);
  K.forEach((k, i) => {
    const tepe = Math.round(k.h ?? k.tah ?? (k.kat ?? 5) * 4 + 6);
    const rh = k.duz ? 0 : (tepe < 10 ? 2 : 4), sacak = tepe - rh, alcak = sacak <= 6;
    // komşunun kendi kutusu kadar küçük bir ızgara (koordinatlar ana ızgarayla aynı)
    const xs = k.dis.map((p) => p[0]), zs = k.dis.map((p) => p[1]);
    const bx0 = Math.max(Math.floor(Math.min(...xs)), kp[0]) - 2, bx1 = Math.min(Math.ceil(Math.max(...xs)), kp[2]) + 3;
    const bz0 = Math.max(Math.floor(Math.min(...zs)), kp[1]) - 2, bz1 = Math.min(Math.ceil(Math.max(...zs)), kp[3]) + 3;
    if (bx1 <= bx0 || bz1 <= bz0) return;
    const t = new Vox(bx1 - bx0, v.H - 1, bz1 - bz0, -bx0, -bz0);
    parsel(t, k, { h: sacak, gh: alcak ? sacak : 5, fh: 4, c: renk[i % 4], base: 0xb7b3a8, trim: 0xe2ded4, rc: cati[i % 3], rh, yuz: 'f', kirp: kp, shop: alcak ? C.win : null });
    const yeni = [];
    for (let y = 0; y < t.H; y++) for (let z = 0; z < t.D; z++) for (let x = 0; x < t.W; x++) {
      const c = t.a[(y * t.D + z) * t.W + x]; if (!c) continue;
      const X = x + bx0 + v.ox, Z = z + bz0 + v.oz; if (X < 0 || Z < 0 || X >= v.W || Z >= v.D) continue;
      const j = (y * v.D + Z) * v.W + X; if (v.a[j]) continue;
      if (k.kalan) {
        let yakin = false;
        for (let dx = -1; dx <= 1 && !yakin; dx++) for (let dz = -1; dz <= 1; dz++) {
          const xx = X + dx, zz = Z + dz;
          if (xx >= 0 && zz >= 0 && xx < v.W && zz < v.D && dolu[zz * v.W + xx]) { yakin = true; break; }
        }
        if (yakin) continue;
      }
      v.a[j] = c; yeni.push(Z * v.W + X);
    }
    for (const st of yeni) dolu[st] = 1;
  });
}
// Köşeleri verilen kutu (OSM parsel çizimi olmayan modellerde komşu payı için)
function kutuP(x0, z0, x1, z1) { return { dis: [[x0, z0], [x1, z1]] }; }
// [x0, z0, x1, z1] kutusunda ayrı bir ızgarada kur, sonra üstüne yaz (cephe ve çatı komşu hücrelere bulaşmasın)
function ayri(v, k, kur) {
  const t = new Vox(k[2] - k[0], v.H - 1, k[3] - k[1], -k[0], -k[1]); kur(t);
  for (let y = 0; y < t.H; y++) for (let z = 0; z < t.D; z++) for (let x = 0; x < t.W; x++) {
    const c = t.a[(y * t.D + z) * t.W + x]; if (!c) continue;
    const X = x + k[0] + v.ox, Z = z + k[1] + v.oz;
    if (X >= 0 && Z >= 0 && X < v.W && Z < v.D) v.a[(y * v.D + Z) * v.W + X] = c;
  }
}
// Yalnızca boş zemine insan / ağaç koy
function kisi(v, x, z, ...a) { if (!v.has(x, 0, z) && !v.has(x, 1, z)) v.person(x, z, ...a); }
function agac(v, x, z, h) { let bos = true; for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) if (v.has(x + dx, 1, z + dz)) bos = false; if (bos) v.tree(x, z, h); }

/* ---------------- Sanat Tarihi ve Doğa Tarihi müzeleri (ikiz yapılar) ---------------- */
function muze(v, o) {
  const S = o.s, B = o.b, DM = 0x55655f, RF = 0x8c8f88;
  const wall = (x, y) => (y < 7 ? B : S);
  // Gövde 172 × 60 m (30 m), köşe pavyonları öne ve arkaya 5 m, orta çıkma öne 10 m taşar
  v.box(0, 0, 10, 172, 29, 70, wall); v.box(1, 29, 11, 171, 30, 69, RF);
  for (const xa of [0, 157]) { v.box(xa, 0, 5, xa + 15, 30, 75, wall); v.box(xa + 1, 30, 6, xa + 14, 31, 74, RF); }
  v.box(71, 0, 0, 101, 31, 72, wall); v.box(72, 31, 1, 100, 32, 71, RF);
  v.clear(22, 0, 28, 70, 33, 52); v.clear(102, 0, 28, 150, 33, 52);     // iki iç avlu, 48 × 24 m
  v.windows(0, 0, 10, 172, 29, 70, { p: 4, w: 2, m: 3, base: 2, fh: 30, wh: 3 });
  v.windows(0, 7, 10, 172, 29, 70, { p: 4, w: 2, m: 3, base: 2, fh: 10, wh: 6 });
  for (const xa of [0, 157]) v.windows(xa, 7, 5, xa + 15, 30, 75, { p: 4, w: 2, m: 2, base: 2, fh: 10, wh: 6 });
  v.windows(71, 7, 0, 101, 31, 72, { p: 4, w: 2, m: 2, base: 3, fh: 11, wh: 7, sides: 'fb' });
  v.arches(76, 97, 0, 7, 0, 1, 7, 5, C.win);
  // Kasnak (çap 18 m), ana kubbe 54 m, fener 60 m, çevresinde dört küçük kubbe 43 m
  v.cyl(86, 18, 9, 32, 42, S);
  for (let k = 0; k < 8; k++) {
    const t = k * Math.PI / 4, x = Math.floor(86 + 8.4 * Math.cos(t)), z = Math.floor(18 + 8.4 * Math.sin(t));
    for (let y = 35; y < 41; y++) v.paint(x, y, z, C.win);
  }
  v.dome(86, 42, 18, 9.5, 12, 9.5, DM);
  v.cyl(86, 18, 2.2, 53, 57, S); v.dome(86, 57, 18, 2.5, 2, 2.5, DM);
  v.box(85, 59, 17, 87, 59 + o.heykel, 19, o.heykelRenk);
  for (const [cx, cz] of [[74, 7], [98, 7], [74, 29], [98, 29]]) { v.cyl(cx, cz, 3.4, 32, 39, S); v.dome(cx, 39, cz, 3.7, 4, 3.7, DM); }
  v.muhur();
  for (let k = 0; k < 3; k++) v.box(74 - k, 0, -3 - k, 98 + k, 1, 0, B);
  for (const [x, z] of [[80, -8], [88, -10], [60, -6], [110, -7]]) v.person(x, z);
}
ekle({
  id: 'khm', guven: 'A', ad: 'Kunsthistorisches Museum', grup: 'Müzeler', h: 60,
  gercek: 'Taban 172 × 74,5 m, gövde 30 m (OSM); kubbe 60 m. Kasnak çapı 18 m, küçük kubbeler 43 m (OSM yapı parçaları)',
  kaynak: [['en.wikipedia: Kunsthistorisches Museum', 'https://en.wikipedia.org/wiki/Kunsthistorisches_Museum'], osm('relation', 20165)],
  tahmin: 'Kubbe ile tepedeki heykelin payı, pencere düzeni, orta çıkmanın arka yüzü',
  not: 'Sanat Tarihi Müzesi. Karşısındaki Doğa Tarihi Müzesi\'nin ikizi; kubbenin tepesinde Pallas Athena. İki iç avlusu vardır.',
  W: 192, H: 64, D: 100, ox: 10, oz: 16, zemin: 'grass',
  yap(v) { muze(v, { s: 0xcfc1a1, b: 0xb5a888, heykel: 1, heykelRenk: C.bronze }); },
});
ekle({
  id: 'nhm', guven: 'A', ad: 'Naturhistorisches Museum', grup: 'Müzeler', h: 65,
  gercek: 'Yaklaşık 170 × 70 m (OSM: 172,8 × 72,4 m); avlular 50 × 25 m; orta bölüm saçağı 32 m; kubbe 60 m, 5 m\'yi aşan Helios heykeliyle 65 m',
  kaynak: [['de.wikipedia: Naturhistorisches Museum Wien', 'https://de.wikipedia.org/wiki/Naturhistorisches_Museum_Wien'], osm('relation', 11187)],
  tahmin: 'Pencere düzeni; ikizi olan Sanat Tarihi Müzesi\'yle aynı gövde kullanıldı',
  not: 'Doğa Tarihi Müzesi. Kubbenin tepesinde güneş tanrısı Helios; Willendorf Venüsü içeride.',
  W: 192, H: 68, D: 100, ox: 10, oz: 16, zemin: 'grass',
  yap(v) { muze(v, { s: 0xd3c6a8, b: 0xb9ad8f, heykel: 6, heykelRenk: C.gold }); },
});

/* ---------------- Albertina ---------------- */
ekle({
  id: 'albertina', guven: 'C', ad: 'Albertina', grup: 'Müzeler', h: 29,
  gercek: 'Saray gövdesi 126 × 43 m çerçevede düzensiz bir dörtgen, yükseklik 29 m, 3 kat (OSM); burç sokaktan yaklaşık 10 m yüksek (OSM etiketi 8 m); Soravia Wing 53 m uzunluk, en çok 12 m genişlik, 15 m yükseklikte. Komşular: arkada Augustinerkloster 31 m, önde Palmenhaus 11 m (OSM)',
  kaynak: [osm('way', 293340844), ['OSM: Augustinerbastei', 'https://www.openstreetmap.org/relation/8075617'], ['wernersobek.com: Soravia Wing', 'https://wernersobek.com/projects/soravia-wing'], ['de.wikipedia: Albertina', 'https://de.wikipedia.org/wiki/Albertina_(Wien)']],
  tahmin: 'Burç yüksekliği (10 m alındı), rampanın eğim yönü, pencere düzeni, çatı biçimi, heykelin ölçüsü. Hofburg\'un yükseklik etiketi olmayan bitişik bölümü 26 m alındı. Danubius çeşmesi çizilmedi',
  not: 'Eski sur burcunun üstünde durur. Önde Burggarten\'a bakan uzun cephe; sağ uçta Albertinaplatz\'a uzanan titanyum saçak Soravia Wing ile Arşidük Albrecht atlı heykeli, arkada burca çıkan rampa. Soluk renkli yapılar Hofburg\'un bitişik bölümleridir; saraydan 22 m öteleri kesildi.',
  W: 200, H: 36, D: 108, ox: 32, oz: 34, zemin: 'pave',
  yap(v) {
    const Bs = 0xb9b3a6, BsD = 0xa7a195, Wt = 0xeee9db, R = 0x7e8a8f, Ti = 0xbfc6cc;
    const P = OSMY.albertina, tas = (x, y) => (y % 3 === 2 ? BsD : Bs);
    // burç: sarayın altındaki kaide ile öne ve uca taşan sur parçaları
    v.poli(P.dis, 0, 10, tas);
    for (const b of OSMY.albertina_burc) v.poli(b.dis, 0, 10, tas, b.ic);
    // burca çıkan rampa (OSM: eğik çatılı 8 m'lik parça); basamaklar sola doğru yükselir
    v.poli(OSMY.albertina_rampa.dis, 0, 10, (x, y) => (y < Math.round((131 - x) / 24 * 10) ? Bs : null));
    // saray: kaidenin üstünde, saçak 26 m, çatı 29 m
    v.poli(P.dis, 10, 26, (x, y) => (y === 25 ? C.white : Wt));
    v.cephe(-2, 10, -3, 128, 25, 43, { p: 3, base: 2, fh: 5, wh: 3 });
    v.cati(-2, -3, 128, 43, 12, 26, 3, R, 0.5);
    v.muhur();
    // Soravia Wing: 15 m'de titanyum levha (OSM çizimi)
    v.poli(OSMY.albertina_kanat.dis, 14, 15, Ti);
    v.box(128, 10, 8, 129, 14, 9, C.steel); v.box(138, 10, 16, 139, 14, 17, C.steel);
    // Albrecht atlı heykeli (OSM kaidesi)
    v.poli(OSMY.albertina_heykel.dis, 10, 13, Wt);
    v.box(138, 13, -1, 142, 16, 3, C.bronze); v.box(139, 16, 0, 141, 19, 2, C.bronze);
    komsular(v, P, OSMK.albertina);
    for (const [x, z, y] of [[122, 6, 10], [132, 14, 10], [148, 10, 10]]) v.person(x, z, 0x34506e, y);
    for (const [x, z] of [[40, -6], [58, -8], [158, 22], [150, 36], [164, 4]]) kisi(v, x, z);
  },
});

/* ---------------- MuseumsQuartier ---------------- */
ekle({
  id: 'mq', guven: 'C', ad: 'MuseumsQuartier', grup: 'Müzeler', h: 31,
  gercek: 'Barok ön cephe 355 m; tüm yerleşke 397 × 151 m çerçevede düzensiz bir dörtgen, altı iç avlu, 18 m (OSM). Ön kanadın orta bölümü 21 m, orta pavyon 42 × 25 m ve 28 m (OSM). Leopold Müzesi 40 × 46 × 24 m; mumok 29 × 51 m, 25 m, tonoz tepesi 31 m; Halle E+G ve Kunsthalle 18 m (OSM). Arkaya bitişik 14 komşu ev (OSM)',
  kaynak: [['wien.info: MuseumsQuartier', 'https://www.wien.info/de/kunst-kultur/museen-ausstellungen/top-museen/mq/museumsquartier-wien-867820'], ['de.wikipedia: Leopold Museum', 'https://de.wikipedia.org/wiki/Leopold_Museum'], osm('relation', 1937535), ['OSM: mumok', 'https://www.openstreetmap.org/way/8097556']],
  tahmin: 'Saçak ve çatı payları, çatı biçimleri, pencere düzeni, avludaki oturaklar. Komşu evlerin yüksekliği kat sayısından tahmin (OSM\'de yükseklik etiketi yok)',
  not: 'Eski saray ahırları. Avluda solda beyaz küp Leopold Müzesi, sağda koyu bazalt mumok, ortada binicilik salonu (Halle E+G), arkasında Kunsthalle. Soluk renkli evler yerleşkenin arkasına bitişik komşulardır; yerleşkeden 22 m öteleri kesildi.',
  ...alan(OSMY.mq), H: 38, zemin: 'pave', kam: { pitch: 0.62 },
  yap(v) {
    const Wt = 0xede6d4, R = 0x9a5442, LW = 0xf2efe8, MU = 0x4a4d52, BR = 0xa5553f, P = OSMY.mq;
    // yerleşkenin çevre kanatları: saçak 14 m, çatı 18 m
    v.poli(P.dis, 0, 14, (x, y) => (y === 13 ? C.white : Wt), P.ic);
    v.cephe(-1, 0, -5, 399, 13, 149, { p: 3, base: 1, fh: 5, wh: 3 });
    v.cati(-1, -5, 399, 149, 0, 14, 4, R, 0.8);
    // ön kanadın orta bölümü 21 m, orta pavyon 28 m
    v.poli(OSMY.mq_on.dis, 14, 17, Wt); v.cati(170, -5, 260, 24, 16, 17, 4, R, 0.8);
    v.poli(OSMY.mq_pav.dis, 14, 22, (x, y) => (y === 21 ? C.white : Wt));
    v.cephe(192, 14, -5, 238, 21, 24, { p: 3, w: 2, base: 1, fh: 6, wh: 4 });
    v.cati(192, -5, 238, 24, 21, 22, 6, R, 1);
    v.cephe(212, 0, -5, 219, 8, 2, { p: 1, base: 0, fh: 99, wh: 7, yuz: 'f' });
    // Leopold Müzesi: 24 m beyaz küp
    ayri(v, [108, 39, 159, 96], (t) => { t.poli(OSMY.mq_leopold.dis, 0, 24, LW); t.cephe(110, 0, 41, 157, 22, 94, { p: 12, w: 4, base: 5, fh: 9, wh: 5 }); });
    // mumok: duvar 25 m, tonoz tepesi 31 m
    ayri(v, [266, 31, 320, 97], (t) => { t.poli(OSMY.mq_mumok.dis, 0, 25, MU); t.cati(268, 33, 318, 95, 0, 25, 6, MU, 0.5); t.cephe(268, 0, 33, 318, 12, 95, { p: 17, w: 5, base: 1, fh: 99, wh: 8, yuz: 'f' }); });
    // kış binicilik salonu (Halle E+G) ve Kunsthalle: 18 m
    ayri(v, [167, 64, 265, 101], (t) => { t.poli(OSMY.mq_halle.dis, 0, 12, Wt); t.cephe(169, 0, 66, 263, 12, 99, { p: 5, w: 2, base: 3, fh: 99, wh: 6 }); t.cati(169, 66, 263, 99, 0, 12, 6, R, 0.5); });
    ayri(v, [174, 93, 258, 122], (t) => { t.poli(OSMY.mq_kunsthalle.dis, 0, 14, BR); t.cati(176, 95, 256, 120, 0, 14, 4, BR, 0.4); });
    v.muhur();
    komsular(v, P, OSMK.mq);
    // avlu: renkli Enzi oturakları, ağaçlar, insanlar
    const enzi = [0xc8102e, 0x2f6fb0, 0xe3b93c, 0x7ab648, 0xd9589a];
    for (let i = 0; i < 14; i++) { const x = 170 + (i % 7) * 5 + (i > 6 ? 46 : 0), z = 36 + (i % 3) * 4; if (!v.has(x, 0, z) && !v.has(x + 2, 0, z + 1)) v.box(x, 0, z, x + 3, 1, z + 2, enzi[i % 5]); }
    for (const [x, z] of [[164, 30], [164, 58], [266, 30], [266, 58], [100, -14], [150, -14], [280, -14], [330, -14]]) agac(v, x, z, 8);
    for (const [x, z] of [[214, -12], [220, -14], [200, 30], [230, 44], [246, 34], [186, 52], [160, 40]]) kisi(v, x, z);
  },
});

/* ---------------- Devlet Operası ---------------- */
ekle({
  id: 'staatsoper', guven: 'A', ad: 'Viyana Devlet Operası', grup: 'Müzik ve sahne', h: 41,
  gercek: 'Uzunluk 121 m, genişlik 97,5 m; loca saçağı 19 m. Ana gövde 37 m genişlikte ve tonoz çatısıyla 41 m, iki enine kanat 26 m, yan bloklar 17 ile 22 m (OSM yapı parçaları)',
  kaynak: [['Wiener Oper yapı incelemesi (PDF)', 'http://home.snafu.de/uha/archlab/WienerOper.pdf'], osm('way', 8097595)],
  tahmin: 'Pencere ve kemer sayısı, tonozun eğrisi, loca üstündeki heykeller',
  not: 'Ring bulvarına bakan kemerli loca, arkasında tonoz çatılı uzun ana gövde, iki enine kanat ve aralarında yan avlular.',
  W: 122, H: 46, D: 150, ox: 12, oz: 16, zemin: 'pave',
  yap(v) {
    const S = 0xd8caa6, B = 0xc2b48f, G = 0x6aa390, IN = 0x8f6f4c;
    const wall = (x, y) => (y < 8 ? B : S);
    const blk = (xa, za, xb, zb, tepe, cap, sl = 1) => {
      v.box(xa, 0, za, xb, tepe - cap, zb, wall); v.hip(xa, za, xb, zb, tepe - cap, G, sl, cap);
      v.windows(xa, 0, za, xb, tepe - cap, zb, { p: 4, w: 2, m: 2, base: 2, fh: 7, wh: 4 });
    };
    blk(0, 55, 98, 70, 26, 4); blk(0, 97, 98, 115, 26, 4);          // enine kanatlar
    blk(20, 10, 30, 55, 17, 2); blk(67, 10, 77, 55, 17, 2);          // fuaye yanları
    blk(24, 70, 30, 97, 22, 1); blk(67, 70, 74, 97, 22, 1);          // ana gövdeye bitişik bloklar
    blk(6, 70, 14, 97, 20, 4); blk(83, 70, 92, 97, 20, 4);           // yan avluları kapatan bloklar
    // Ana gövde: 37 m genişlik, duvar 28 m, tonoz 41 m
    v.box(30, 0, 16, 67, 28, 120, wall);
    for (let x = 30; x < 67; x++) { const t = (x + 0.5 - 48.5) / 18.5; v.box(x, 28, 16, x + 1, 28 + Math.max(1, Math.round(13 * Math.sqrt(1 - t * t))), 120, G); }
    v.windows(30, 0, 16, 67, 27, 120, { p: 4, w: 2, m: 2, base: 2, fh: 7, wh: 4, sides: 'blr' });
    // Ön loca: 19 m
    v.box(30, 0, 0, 67, 19, 16, wall);
    v.box(32, 9, 2, 65, 17, 3, IN);
    v.arches(32, 66, 0, 7, 0, 1, 7, 5, C.win);
    v.arches(32, 66, 9, 8, 0, 2, 7, 5, null);
    v.muhur();
    for (const [x, z] of [[40, -6], [48, -8], [56, -5], [20, -7], [80, -6]]) v.person(x, z);
  },
});

/* ---------------- Musikverein ---------------- */
ekle({
  id: 'musikverein', guven: 'B', ad: 'Musikverein', grup: 'Müzik ve sahne', h: 29,
  gercek: 'Taban 61,4 × 53,5 m; yan kanatlar 21 m, orta salon bloğu 22 m genişlikte ve alınlığıyla 28,5 m (OSM yapı parçaları). İçerideki Altın Salon 48,9 × 19,1 × 17,75 m',
  kaynak: [osm('way', 25577405), ['musikverein.at: Großer Saal', 'https://musikverein.at/en/vermietung/grosser-saal/']],
  tahmin: 'Pencere düzeni, alınlık süsleri',
  not: 'Yeni Yıl Konseri\'nin evi. Kiremit kırmızısı ve krem cephe, ortada öne taşan alınlıklı yüksek salon bloğu.',
  W: 82, H: 34, D: 76, ox: 10, oz: 12, zemin: 'pave',
  yap(v) {
    const T = 0xcf7f55, Cr = 0xeadfc4, R = 0x7c8c86;
    const wall = (top) => (x, y) => (y < 6 || y >= top - 2 ? Cr : T);
    for (const xa of [0, 41]) {
      v.box(xa, 0, 5, xa + 20, 21, 53, wall(21)); v.box(xa + 1, 20, 6, xa + 19, 21, 52, R);
      v.windows(xa, 0, 5, xa + 20, 19, 53, { p: 4, w: 2, m: 2, base: 1, fh: 6, wh: 4 });
    }
    v.box(20, 0, 0, 41, 25, 53, wall(25)); v.gable(20, 0, 41, 53, 25, 'z', R, 0.3, 3, Cr);
    v.arches(22, 40, 0, 5, 0, 1, 6, 4, C.win);
    v.windows(20, 8, 0, 41, 23, 53, { p: 6, w: 3, m: 3, base: 1, fh: 30, wh: 11, sides: 'f' });
    v.windows(20, 21, 0, 41, 24, 53, { p: 5, w: 2, m: 4, base: 0, fh: 30, wh: 2, sides: 'lr' });
    v.box(30, 28, 0, 31, 29, 1, C.gold);
    v.muhur();
    for (const [x, z] of [[28, -5], [34, -6], [10, -4], [52, -5]]) v.person(x, z);
  },
});

/* ---------------- Viyana ev tipi: sokak sıraları için ---------------- */
function ev(v, x0, z0, w, d, kat, o) {
  const fh = o.fh || 4, gh = o.gh || 5, h = gh + kat * fh + 1;
  v.box(x0, 0, z0, x0 + w, h, z0 + d, (x, y) => (y < gh ? (o.base ?? 0xbfb49c) : (y === h - 1 ? (o.trim ?? C.white) : o.c)));
  v.windows(x0, gh, z0, x0 + w, h - 1, z0 + d, { p: 3, m: 1, base: 1, fh, wh: 2, sides: o.sides || 'fblr' });
  if (o.shop != null) v.windows(x0, 0, z0, x0 + w, gh, z0 + d, { p: 4, w: 3, m: 1, base: 1, fh: 9, wh: 3, c: o.shop, sides: o.shopSides || 'f' });
  if (o.awn != null) { if (o.back) v.box(x0 + 1, gh - 1, z0 + d, x0 + w - 1, gh, z0 + d + 1, o.awn); else v.box(x0 + 1, gh - 1, z0 - 1, x0 + w - 1, gh, z0, o.awn); }
  if (o.roof === 'hip') v.hip(x0, z0, x0 + w, z0 + d, h, o.rc ?? C.slate, 1, o.rh || 5);
  else v.gable(x0, z0, x0 + w, z0 + d, h, 'x', o.rc ?? C.tile, 1, o.rh || 5, o.c);
  return h;
}

ekle({
  id: 'mozarthaus', guven: 'B', ad: 'Mozarthaus', grup: 'Müzik ve sahne', h: 25,
  gercek: 'Domgasse cephesi 16,1 m, derinlik 22,3 m, taban 270 m², yükseklik 24,5 m (OSM); beş katlı. Komşular: solda Zum grünen Nußbaum 17 m, sağda Zum König von Ungarn 20 m (OSM)',
  kaynak: [osm('way', 169186435), ['de.wikipedia: Mozarthaus Vienna', 'https://de.wikipedia.org/wiki/Mozarthaus_Vienna']],
  tahmin: 'Kat yükseklikleri, pencere düzeni, çatı biçimleri; komşuların cephe ayrıntıları',
  not: 'Mozart\'ın 1784-1787 arasında oturduğu ev (Domgasse 5). Soluk renkli iki bina bitişik komşularıdır; ölçü ve küp sayısı yalnızca Mozarthaus\'u sayar.',
  ...alan(OSMP.mozarthaus), H: 30, zemin: 'pave',
  yap(v) {
    parsel(v, OSMP.mozarthaus, { h: 21, gh: 4, fh: 4, c: 0xead9c2, base: 0xd0c2a8, rc: C.tile, rh: 4, yuz: 'fb' });
    v.box(7, 0, 0, 10, 3, 1, 0x5a3b28); v.box(2, 4, -1, 5, 7, 0, 0xb3261e);
    v.muhur();
    komsular(v, OSMP.mozarthaus, OSMK.mozarthaus);
    for (const [x, z] of [[4, -4], [9, -5], [14, -3]]) v.person(x, z);
  },
});

/* ---------------- Prater: Wiener Riesenrad ---------------- */
ekle({
  id: 'riesenrad', guven: 'A', ad: 'Prater: Riesenrad', grup: 'Gezinti ve eğlence', h: 65,
  gercek: 'En yüksek nokta 64,75 m; kabin askı eksenlerinden çap 60,96 m, dış çember 55,78 m, iç çember 49,68 m; aks 10,78 m; 15 kabin (5,4 × 2,45 × 2,65 m)',
  kaynak: [['wienerriesenrad.com: teknik veriler', 'https://wienerriesenrad.com/de/technische-daten/'], ['de.wikipedia: Wiener Riesenrad', 'https://de.wikipedia.org/wiki/Wiener_Riesenrad'], osm('way', 97979331)],
  tahmin: 'Ayakların açıklığı, tel sayısı (gerçekte 120), giriş binası',
  not: '1897\'den kalma dev dönme dolap. Kırmızı kabinler çemberin dışındaki askı noktalarından sarkar.',
  W: 96, H: 68, D: 46, ox: 48, oz: 22, zemin: 'pave',
  yap(v) {
    const St = 0x6f7780, Rd = 0xb3261e, cy = 34.27, Ro = 27.89, Ri = 24.84, Rg = 30.48;
    const P = (r, t) => [Math.round(r * Math.cos(t)), Math.floor(cy + r * Math.sin(t))];
    for (const z of [1, 6]) for (let a = 0; a < 1440; a++) {
      const t = a * Math.PI / 720;
      v.set(...P(Ro, t), z, St); if (a % 2 === 0) v.set(...P(Ri, t), z, St);
    }
    for (let k = 0; k < 30; k++) {
      const t = k * Math.PI / 15, [x, y] = P(Ro, t);
      v.line(0, 34, k % 2 ? 2 : 5, x, y, k % 2 ? 1 : 6, St);
      v.line(x, y, 1, x, y, 6, St);
    }
    for (let z = -2; z < 9; z++) for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (x * x + y * y <= 5 && (z < 0 || z > 6 || x * x + y * y <= 2)) v.set(x, 34 + y, z, 0x4b535c);
    // Ayaklar
    for (const z of [-2, 8]) for (const sx of [-1, 1]) {
      v.line(0, 34, z, sx * 20, 0, z, St); v.line(sx, 34, z, sx * 21, 0, z, St);
      v.line(sx * 8, 21, z, sx * 14, 10, z, St);
    }
    for (const z of [-2, 8]) { v.line(-8, 21, z, 8, 21, z, St); v.line(-14, 10, z, 14, 10, z, St); }
    for (const sx of [-1, 1]) { v.line(sx * 14, 10, -2, sx * 14, 10, 8, St); v.line(sx * 20, 0, -2, sx * 20, 0, 8, St); }
    // 15 kabin: askı ekseni çemberin 2,6 m dışında
    for (let k = 0; k < 15; k++) {
      const t = k * 2 * Math.PI / 15 + Math.PI / 2, [xr, yr] = P(Ro, t), [x, y] = P(Rg, t);
      for (const z of [1, 6]) v.line(xr, yr, z, x, y, z, St);
      v.line(x, y, 1, x, y, 6, St);
      v.box(x - 2, Math.max(0, y - 3), 3, x + 3, y, 5, (xx, yy) => (yy === y - 2 && mod(xx - x, 2) === 0 ? 0xf0e8d2 : Rd));
    }
    v.muhur();
    v.box(-22, 0, -14, 22, 5, -6, 0xe3d8bd); v.gable(-22, -14, 22, -6, 5, 'x', Rd, 0.7, 3, 0xe3d8bd);
    v.windows(-22, 0, -14, 22, 5, -6, { p: 4, w: 2, m: 2, base: 1, fh: 9, wh: 3, sides: 'f' });
    v.box(-12, -1, -4, 12, 0, 12, 0x8f8a80);
    for (const [x, z] of [[-6, -17], [0, -18], [8, -16], [26, -4], [-28, 2], [30, 6]]) v.person(x, z);
  },
});

/* ---------------- Naschmarkt ---------------- */
ekle({
  id: 'naschmarkt', guven: 'C', yaklasik: true, ad: 'Naschmarkt', grup: 'Gezinti ve eğlence', h: 7,
  gercek: 'Pazar alanı 2,315 hektar, üç sıra pavyon; OSM çiziminde 578 m uzunluk, ortalama 36 m genişlik. Burada 130 m\'lik bir kesit, gerçek genişlikte',
  kaynak: [['Wien Geschichte Wiki: Naschmarkt', 'https://www.geschichtewiki.wien.gv.at/Naschmarkt'], osm('way', 29320733)],
  tahmin: 'Pavyonların boyu, eni ve yüksekliği; tezgâhlar',
  not: 'Yeşil çatılı pavyon sıraları, aralarında dar geçitler, önlerde meyve sebze tezgâhları.',
  W: 142, H: 12, D: 56, ox: 6, oz: 8, zemin: 'pave', kam: { pitch: 0.7 },
  yap(v) {
    const r = rnd(11), W1 = 0xe9e2cc, G = 0x2f5d48, ur = [0xc8352b, 0xe38a2c, 0xe8c63a, 0x6fa843, 0x8e3f7a, 0xd9d2b0];
    for (const z0 of [0, 14, 28]) for (let x = 0; x + 10 <= 130; x += 12) {
      v.box(x, 0, z0, x + 10, 4, z0 + 7, W1);
      v.gable(x - 1, z0 - 1, x + 11, z0 + 8, 4, 'x', G, 0.6, 3, G);
      v.windows(x, 0, z0, x + 10, 4, z0 + 7, { p: 3, w: 2, m: 1, base: 1, fh: 9, wh: 2, sides: 'fb' });
      const tente = ur[Math.floor(r() * 5)];
      v.box(x, 3, z0 - 2, x + 10, 4, z0 - 1, (xx) => (xx % 2 ? tente : 0xf2eee2));
      for (let xx = x + 1; xx < x + 9; xx++) if (r() < 0.8) v.set(xx, 0, z0 - 2, ur[Math.floor(r() * 6)]);
    }
    v.muhur();
    for (let i = 0; i < 26; i++) v.person(Math.floor(r() * 128), [-4, 10, 11, 24, 25, 38][Math.floor(r() * 6)], [0x34506e, 0x7a3b3b, 0x3f6b4f, 0x555555][i % 4]);
  },
});

/* ---------------- Hundertwasserhaus ---------------- */
ekle({
  id: 'hundertwasserhaus', guven: 'C', yaklasik: true, ad: 'Hundertwasserhaus', grup: 'Gezinti ve eğlence', h: 32,
  gercek: 'Kegelgasse cephesi 54 m, Löwengasse cephesi 34 m; taban çerçevesi 54 × 44 m, en çok 7 kat (OSM). Yapılı alan 1092 m², 50 daire. Bitişik iki komşu: Kegelgasse yanında 6 katlı, Löwengasse yanında 5 katlı ev (OSM)',
  kaynak: [osm('way', 134545546), ['de.wikipedia: Hundertwasserhaus', 'https://de.wikipedia.org/wiki/Hundertwasserhaus_(Wien)']],
  tahmin: 'Yükseklikler ve kademelerin yeri (yayımlanmış ölçü bulunamadı), renk yamaları, pencereler, soğan kubbeler, çatı ağaçları. Komşuların yüksekliği kat sayısından tahmin (OSM\'de yükseklik etiketi yok)',
  not: 'Renkli yamalı cephe, düzensiz pencereler, ağaçlı çatı terasları ve altın soğan kubbeler. Taban çizimi gerçek; önde Kegelgasse, sağda Löwengasse. Soluk renkli iki bina bitişik komşularıdır.',
  ...alan(OSMP.hundertwasser), H: 36, zemin: 'pave',
  yap(v) {
    const r = rnd(5), P = [0xf0ece0, 0x3f6fb0, 0xe3b93c, 0xb8473a, 0xc98a3c, 0xa9a9a4, 0xd99a9a, 0xf0ece0];
    const bolge = (x, z) => (z < 17 ? Math.min(5, Math.floor(x / 9)) : (x >= 38 ? (z < 28 ? 6 : 7) : (x >= 11 ? 8 : 9)));
    const HZ = [13, 16, 22, 19, 22, 25, 22, 19, 16, 13];
    const renk = []; for (let i = 0; i < 100; i++) renk.push(P[Math.floor(r() * P.length)]);
    v.poli(OSMP.hundertwasser.dis, 0, 26, (x, y, z) => {
      const b = bolge(x, z), h = HZ[b];
      if (y >= h) return null;
      if (y === h - 1) return 0x6f9e4f;
      if (y < 4) return 0xe9e4d6;
      return (y - 4) % 3 === 0 && (x + z + (y >> 1)) % 7 < 3 ? 0x57524b : renk[b * 8 + Math.floor((y - 4) / 3)];
    });
    for (let x = -1; x < 56; x++) for (let z = -1; z < 46; z++) {
      if (!v.has(x, 5, z) || (v.has(x - 1, 5, z) && v.has(x + 1, 5, z) && v.has(x, 5, z - 1) && v.has(x, 5, z + 1))) continue;
      const h = HZ[bolge(x, z)];
      for (let y = 5; y + 3 <= h; y += 3) if (r() < 0.3) { v.paint(x, y, z, C.win); v.paint(x, y + 1, z, C.win); }
    }
    for (const [x, z] of [[4, 8], [22, 8], [32, 6], [47, 30], [18, 34], [5, 18]]) v.tree(x, z, 5, HZ[bolge(x, z)]);
    for (const [cx, cz] of [[49, 5], [45, 11]]) { v.cyl(cx, cz, 2, 25, 27, 0xf0ece0); v.dome(cx, 27, cz, 2.6, 3, 2.6, C.gold); v.box(cx, 30, cz, cx + 1, 32, cz + 1, C.gold); }
    v.muhur();
    komsular(v, OSMP.hundertwasser, OSMK.hundertwasser);
    v.cyl(26, -8, 3, 0, 1, 0xa9a9a4); v.cyl(26, -8, 2, 0, 1, C.water);
    for (const x of [6, 40]) v.tree(x, -9, 7);
    for (const [x, z] of [[16, -5], [28, -4], [36, -6], [60, 12]]) v.person(x, z);
  },
});

/* ---------------- Graben ve Veba Sütunu ---------------- */
ekle({
  id: 'graben', guven: 'C', yaklasik: true, ad: 'Graben ve Veba Sütunu', grup: 'Gezinti ve eğlence', h: 30,
  gercek: 'Cadde 200 m uzunlukta (OSM eksen çizgisi 192 m); Veba Sütunu (Pestsäule) 21 m. Çevredeki evler 5-6 katlı, 28-30 m (OSM)',
  kaynak: [['de.wikipedia: Graben', 'https://de.wikipedia.org/wiki/Graben_(Wien)'], ['de.wikipedia: Wiener Pestsäule', 'https://de.wikipedia.org/wiki/Wiener_Pestsäule'], osm('way', 30322134), ['OSM: Pestsäule', 'https://www.openstreetmap.org/way/107803504']],
  tahmin: 'Caddenin genişliği (30 m alındı), evlerin tek tek cephe genişliği, derinliği ve renkleri, çeşmeler',
  not: 'Kärntner Strasse ile birlikte merkezin alışveriş aksı. Ortada barok Veba Sütunu, iki yanında küçük çeşmeler. Evler temsilidir.',
  W: 212, H: 34, D: 84, ox: 6, oz: 6, zemin: 'pave', kam: { pitch: 0.8 },
  yap(v) {
    const r = rnd(3), renk = [0xe6dcc4, 0xd9cdb0, 0xe9d7b6, 0xd4d9d2, 0xe2c9b3, 0xdcd3bd, 0xcfc5ad];
    for (const [z0, back] of [[0, true], [50, false]]) {
      let x = 0, i = 0;
      while (x < 200) {
        let w = 14 + Math.floor(r() * 4) * 3; if (200 - x - w < 12) w = 200 - x;
        ev(v, x, z0, w, 20, 5, { c: renk[(i + (back ? 3 : 0)) % 7], rc: r() < 0.5 ? C.slate : C.tile, rh: r() < 0.5 ? 3 : 4, shop: C.win, shopSides: back ? 'b' : 'f', awn: [0x8a1f2b, 0x2f4a3a, 0x1f2f4a, 0xe0d8c0][i % 4], back });
        x += w; i++;
      }
    }
    // Veba Sütunu: 21 m
    v.cyl(100, 35, 5, 0, 1, 0xcfc8b8); v.cyl(100, 35, 4, 1, 2, 0xcfc8b8);
    v.cyl(100, 35, 3, 2, 8, 0xe5dfd0);
    v.cone(100, 35, 2.8, 8, 18, (x, y, z) => ((x * 3 + y * 5 + z * 7) % 6 === 0 ? C.gold : 0xeeeae0), 1);
    v.box(99, 18, 34, 101, 20, 36, C.gold); v.box(99, 20, 35, 101, 21, 36, C.gold);
    v.muhur();
    for (const cx of [50, 150]) { v.cyl(cx, 35, 3, 0, 1, 0xcfc8b8); v.cyl(cx, 35, 2, 0, 1, C.water); v.box(cx - 1, 0, 34, cx + 1, 4, 36, 0xe5dfd0); v.box(cx - 1, 4, 34, cx + 1, 6, 36, C.bronze); }
    for (let i = 0; i < 50; i++) v.person(2 + Math.floor(r() * 196), 23 + Math.floor(r() * 24), [0x34506e, 0x7a3b3b, 0x3f6b4f, 0x555555, 0xb08a3c][i % 5]);
  },
});

/* ---------------- Tuna Kulesi ---------------- */
ekle({
  id: 'donauturm', guven: 'A', ad: 'Tuna Kulesi (Donauturm)', grup: 'Gezinti ve eğlence', h: 252,
  gercek: 'Yükseklik 252 m; beton gövde 181,95 m, çelik direk 68,05 m. Gövde çapı zeminde 12 m, 145 m\'de 6,2 m. Teraslar 150 ve 155 m, kafe 161,2 m, restoran 169,4 m; kule başının en geniş yeri yarıçap 9,3 m (158,9 m\'de). 31 m çapındaki temel yer altındadır',
  kaynak: [['donauturm.at basın metni (PDF)', 'https://www.donauturm.at/public/assets/Uploads/Elements/Presse/Presseinformationen/2026-DON-Basispressetext.pdf'], ['de.wikipedia: Donauturm', 'https://de.wikipedia.org/wiki/Donauturm'], osm('way', 46965660)],
  tahmin: 'Kule başının kat kat profili, teras halkalarının yarıçapı, direğin kalınlığı; taban yapısının yüksekliği (OSM\'de etiket yok, 5 m alındı). Gövde ile direğin toplamı 250 m eder; 252 m\'lik toplamla aradaki 2 m direğe eklendi',
  not: 'Viyana\'nın en yüksek yapısı. Yukarı doğru incelen beton gövde, iki açık teras, dönen kafe ve restoran, tepede kırmızı beyaz çelik direk. Dibindeki soluk renkli alçak yapı giriş ve restoran binasıdır (OSM çizimi).',
  W: 106, H: 254, D: 98, ox: 46, oz: 44, zemin: 'grass',
  yap(v) {
    const Cc = 0xcac6bc, CcD = 0xb4b0a6, Gl = 0x3a4a5c, Rd = 0xc23b2e, Wt = 0xf2f2ee;
    for (let y = 0; y < 182; y++) v.cyl(0, 0, y < 145 ? 6 - 2.9 * y / 145 : 3.1, y, y + 1, y % 12 === 11 ? CcD : Cc);
    const ring = (y0, y1, r, c) => v.cyl(0, 0, r, y0, y1, c);
    ring(149, 150, 7.5, CcD);
    for (let a = 0; a < 360; a += 5) { const t = a * Math.PI / 180; v.set(Math.floor(7.2 * Math.cos(t)), 150, Math.floor(7.2 * Math.sin(t)), 0x6f7780); }
    ring(154, 155, 8, CcD);
    ring(156, 158, 8.5, Cc); ring(158, 160, 9.3, Cc); ring(160, 163, 9, Gl); ring(163, 164, 9.3, Cc);
    ring(164, 168, 8, CcD); ring(168, 171, 9, Gl); ring(171, 173, 9.3, Cc);
    ring(173, 177, 7, Cc); ring(177, 182, 4.5, CcD);
    for (let y = 182; y < 252; y++) {
      const c = Math.floor((y - 182) / 10) % 2 ? Wt : Rd;
      if (y < 206) v.cyl(0, 0, 2.2, y, y + 1, c); else if (y < 232) v.cyl(0, 0, 1.2, y, y + 1, c); else v.set(0, y, 0, c);
    }
    v.muhur();
    // kulenin dibindeki giriş ve restoran yapısı (OSM çizimi; kuzey arkada)
    komsular(v, kutuP(-12, -12, 30, 22), OSMK.donauturm);
    v.box(-36, -1, -36, 36, 0, -30, C.pave); v.box(-4, -1, -30, 4, 0, 0, C.pave);
    for (const [x, z] of [[-30, -10], [-34, -24], [30, -16], [38, -28], [-20, -34], [14, -36], [-40, 4]]) agac(v, x, z, 9);
    for (const [x, z] of [[-2, -33], [4, -34], [10, -32], [18, -8]]) v.person(x, z);
  },
});

/* ---------------- Kahlenberg ---------------- */
ekle({
  id: 'kahlenberg', guven: 'C', ad: 'Kahlenberg', grup: 'Gezinti ve eğlence', h: 165,
  gercek: 'Verici: 165 m\'lik halatla gerili boru direk, 26 ve 70 m\'de platform. Stefaniewarte 22 m, dikdörtgen planlı, tabanı 9,3 × 7,7 m (OSM). St. Josef kilisesinin tabanı 33 × 17 m (OSM)',
  kaynak: [['de.wikipedia: Sender Kahlenberg', 'https://de.wikipedia.org/wiki/Sender_Kahlenberg'], ['de.wikipedia: Stephaniewarte', 'https://de.wikipedia.org/wiki/Stephaniewarte'], ['OSM: verici', 'https://www.openstreetmap.org/way/326108184'], ['OSM: St. Josef', 'https://www.openstreetmap.org/way/26531578']],
  tahmin: 'Yapıların birbirine göre yeri, kilisenin yüksekliği ve kulesi, direğin çapı ve rengi, gergi halatlarının sayısı ve bağlantı yerleri, teras lokantası',
  not: 'Tepenin düzlüğü: St. Josef kilisesi, tuğla seyir kulesi Stefaniewarte ve verici direği. Şehir manzarası öndeki terastan.',
  W: 170, H: 168, D: 134, ox: 14, oz: 14, zemin: 'grass', kam: { pitch: 0.3 },
  yap(v) {
    const Yw = 0xeadb9c, R = 0x9a4d3a, Rd = 0xc23b2e, Wt = 0xf2f2ee, Hl = 0x7b838c;
    v.box(-14, -1, -14, 156, 0, 6, C.pave);
    for (let x = -12; x < 154; x += 2) v.set(x, 0, -12, 0x6f7780);
    // St. Josef: 33 × 17 m
    v.box(4, 0, 14, 21, 12, 35, Yw); v.gable(4, 14, 21, 35, 12, 'z', R, 0.9, 8, Yw);
    v.box(8, 0, 35, 17, 10, 47, Yw); v.gable(8, 35, 17, 47, 10, 'z', R, 0.9, 5, Yw);
    v.windows(4, 0, 14, 21, 12, 35, { p: 6, w: 2, m: 3, base: 4, fh: 20, wh: 5, sides: 'lr' });
    v.box(11, 0, 14, 14, 5, 15, C.win); v.box(11, 12, 14, 14, 16, 15, C.win);
    v.box(10, 20, 15, 15, 24, 20, Yw); v.dome(12.5, 24, 17.5, 2.8, 3, 2.8, C.copper); v.box(12, 27, 17, 13, 29, 18, C.gold);
    // Stefaniewarte: 9 × 8 m, 22 m
    v.box(46, 0, 36, 55, 19, 44, (x, y) => (y % 5 === 4 ? 0x86493a : C.brick));
    v.box(45, 19, 35, 56, 20, 45, 0xd9d2c0); v.box(48, 20, 38, 53, 22, 42, C.brick);
    // Verici direği: 165 m, halatla gerili boru direk
    const cx = 96, cz = 60;
    for (let y = 0; y < 165; y++) {
      const c = Math.floor(y / 15) % 2 ? Wt : Rd;
      if (y < 150) v.box(cx, y, cz, cx + 2, y + 1, cz + 2, c); else v.set(cx, y, cz, c);
    }
    for (const y of [26, 70]) v.box(cx - 2, y, cz - 2, cx + 4, y + 1, cz + 4, 0x6f7780);
    for (let k = 0; k < 3; k++) {
      const t = Math.PI / 2 + k * 2 * Math.PI / 3, ax = Math.round(cx + 1 + 46 * Math.cos(t)), az = Math.round(cz + 1 + 46 * Math.sin(t));
      for (const y of [50, 100, 145]) v.line(cx + 1, y, cz + 1, ax, 0, az, Hl);
      v.box(ax - 1, 0, az - 1, ax + 2, 1, az + 2, 0x8f8a80);
    }
    v.muhur();
    // Teras lokantası
    v.box(52, 0, 6, 88, 7, 20, 0xe6e2d8); v.windows(52, 0, 6, 88, 7, 20, { p: 3, w: 2, m: 1, base: 1, fh: 9, wh: 4, sides: 'f' });
    for (const [x, z] of [[-6, 30], [-2, 54], [30, 70], [36, 24], [70, 90], [140, 60], [28, 44], [124, 96], [150, 20]]) v.tree(x, z, 9);
    for (const [x, z] of [[10, -8], [16, -9], [30, -7], [60, -9], [44, 2]]) v.person(x, z);
  },
});

/* ---------------- Grinzing ---------------- */
ekle({
  id: 'grinzing', guven: 'C', yaklasik: true, ad: 'Grinzing', grup: 'Gezinti ve eğlence', h: 37,
  gercek: 'Köy kilisesinin tabanı 25,7 × 15,9 m (OSM). Kilisenin yüksekliği ve Heuriger evleri için yayımlanmış ölçü bulunamadı',
  kaynak: [['OSM: Grinzinger Pfarrkirche', 'https://www.openstreetmap.org/way/100961598']],
  tahmin: 'Kilisenin yüksekliği ve kulesi, evlerin tamamı (temsili bir sokak), bağ sıraları',
  not: 'Alçak, dik çatılı Heuriger evleri, soğan başlıklı köy kilisesi ve arkada bağ sıraları. Belirli bir sokağın kopyası değil, köyün tipik görünüşü.',
  W: 116, H: 40, D: 84, ox: 6, oz: 8, zemin: 'grass', kam: { pitch: 0.55 },
  yap(v) {
    const r = rnd(9), duvar = [0xf0e6b8, 0xf3efe2, 0xe9cf9a, 0xdfe6cf, 0xf0d9c0];
    v.box(-6, -1, 14, 110, 0, 22, C.pave);
    let x = 0, i = 0;
    while (x < 96) {
      const w = 12 + Math.floor(r() * 3) * 3, kat = r() < 0.5 ? 1 : 2, h = 1 + kat * 3;
      v.box(x, 0, 0, x + w, h, 12, duvar[i % 5]); v.gable(x, 0, x + w, 12, h, 'x', i % 3 ? C.tile : 0x7d4a38, 1, 6, duvar[i % 5]);
      v.windows(x, 0, 0, x + w, h, 12, { p: 3, m: 1, base: 1, fh: 3, wh: 1, sides: 'b', c: 0x3b5a3a });
      v.box(x + 2, 0, 12, x + 4, 3, 13, 0x5a3b28);
      v.box(x + 5, 3, 12, x + 6, 5, 13, 0x3f7538);        // çam dalı: Heuriger açık işareti
      x += w + (r() < 0.3 ? 3 : 0); i++;
    }
    // Köy kilisesi: 26 × 16 m
    v.box(62, 0, 28, 74, 12, 50, 0xf3efe2); v.gable(62, 28, 74, 50, 12, 'z', C.tile, 1.3, 10, 0xf3efe2);
    v.box(74, 0, 38, 78, 8, 48, 0xf3efe2); v.box(74, 8, 38, 78, 9, 48, C.tile);
    v.windows(62, 0, 28, 74, 12, 50, { p: 6, w: 2, m: 3, base: 4, fh: 20, wh: 5, sides: 'l' });
    v.box(65, 0, 24, 71, 24, 30, 0xf3efe2); v.box(67, 0, 24, 69, 4, 25, C.win); v.box(67, 16, 24, 69, 20, 25, C.win);
    v.dome(68, 24, 27, 3.4, 5, 3.4, C.copper); v.cone(68, 27, 1.4, 29, 35, C.copper, 0.5); v.box(68, 35, 27, 69, 37, 28, C.gold);
    v.muhur();
    // Lokanta bahçeleri ve bağ
    for (const [bx, bz] of [[6, 26], [22, 30], [38, 26]]) { v.box(bx, 0, bz, bx + 10, 1, bz + 2, 0x8a6a48); v.box(bx, 0, bz + 4, bx + 10, 1, bz + 6, 0x8a6a48); }
    v.box(-6, -1, 56, 110, 0, 76, 0x9a8259);
    for (let z = 58; z < 76; z += 3) v.box(-4, 0, z, 108, 2, z + 1, (xx, y, zz) => ((xx + zz) % 7 === 0 ? null : (y ? 0x4f8a45 : 0x5f7a3f)));
    for (const [tx, tz] of [[4, 40], [30, 44], [50, 34], [88, 40], [98, 28]]) v.tree(tx, tz, 8);
    for (const [px, pz] of [[10, 18], [24, 17], [40, 19], [56, 16], [70, 18], [12, 28], [28, 32]]) v.person(px, pz);
  },
});

/* ---------------- Kahvehaneler ---------------- */
ekle({
  id: 'cafe-central', guven: 'B', ad: 'Café Central (Palais Ferstel)', grup: 'Kahvehaneler', h: 22,
  gercek: 'Palais Ferstel: Herrengasse cephesi 70 m, Strauchgasse cephesi 40 m, taban 2950 m² (çerçeve 97 × 73 m), yükseklik 21,5 m, 3 kat (OSM). Yayımlanmış ölçü bulunamadı',
  kaynak: [osm('relation', 153359)],
  tahmin: 'Kat yükseklikleri, pencere ve kemer düzeni, çatı biçimleri; komşuların cephe ayrıntıları',
  not: 'Freud ve Troçki\'nin uğrak yeri. Kahvehane sağ öndeki pahlı köşededir (Herrengasse ile Strauchgasse). Soluk renkli komşular: solda Palais Harrach (15,5 m), arkada Palais Hardegg (24,5 m); ana yapıdan 22 m öteleri kesildi.',
  ...alan(OSMP.ferstel), H: 30, zemin: 'pave',
  yap(v) {
    parsel(v, OSMP.ferstel, { h: 19, gh: 6, fh: 6, wh: 4, p: 4, w: 2, c: 0xcdbf9f, base: 0xb3a686, rc: C.slate, rh: 3, rs: 0.5 });
    v.cephe(20, 0, -1, 99, 6, 46, { p: 5, w: 3, base: 1, fh: 99, wh: 4, yuz: 'fr' });
    v.muhur();
    komsular(v, OSMP.ferstel, OSMK.ferstel);
    v.box(80, 5, -1, 93, 6, 0, 0x2f4a3a);
    for (const [x, z] of [[84, -4], [90, -5], [100, 6], [50, -4]]) v.person(x, z);
  },
});
ekle({
  id: 'sacher', guven: 'B', ad: 'Café Sacher (Hotel Sacher)', grup: 'Kahvehaneler', h: 34,
  gercek: 'Otel bir yapı adasının tamamını kaplar: Philharmonikerstraße cephesi 75 m, derinlik 39 m, taban 2906 m²; üç yapı, dört iç avlu, 5 ile 7 kat, yükseklik 33,5 m (OSM). Wien Geschichte Wiki\'deki 26 m sırt yüksekliği, 2005\'te başlayan çatı katı eklemesinden önceki yapıya aittir',
  kaynak: [osm('way', 628990501), ['OSM: otel yapıları', 'https://www.openstreetmap.org/relation/1541459'], ['Wien Geschichte Wiki: Hotel Sacher', 'https://www.geschichtewiki.wien.gv.at/Hotel_Sacher'], ['vienna.at: çatı eklemesi', 'https://www.vienna.at/facelift-fuer-das-hotel-sacher-abgeschlossen/3173946']],
  tahmin: 'Saçak yüksekliği (24 m alındı), eklenen çatı katlarının biçimi, pencere düzeni, tenteler',
  not: 'Orijinal Sachertorte\'nin adresi. Devlet Operası\'nın hemen arkasındaki yapı adası; dört yanı sokak olduğu için bitişik komşusu yoktur. Bordo tenteli zemin kat, üstte sonradan eklenen metal kaplı çatı katları.',
  W: 98, H: 38, D: 62, ox: 10, oz: 10, zemin: 'pave',
  yap(v) {
    const duvar = (x, y) => (y < 5 ? 0xd2c4a0 : (y === 23 ? C.white : 0xe6d9b8));
    for (const k of OSMK.sacher) v.poli(k.dis, 0, 24, duvar, k.ic);
    v.cephe(-1, 5, -1, 79, 23, 43, { p: 3, base: 1, fh: 4, wh: 2 });
    v.cephe(-1, 0, -1, 79, 5, 43, { p: 4, w: 3, base: 1, fh: 99, wh: 3, yuz: 'fl' });
    v.cati(-1, -1, 79, 43, 0, 24, 10, 0x8d949a, 2);
    v.muhur();
    v.box(34, 4, 0, 76, 5, 1, 0x8a1f2b); v.box(2, 4, -1, 15, 5, 0, 0x8a1f2b);
    v.box(50, 0, -2, 52, 5, 1, 0x8a1f2b); v.box(49, 5, -3, 53, 6, 1, 0x8a1f2b);
    for (const [x, z] of [[44, -5], [52, -6], [60, -4], [-4, 12]]) v.person(x, z);
  },
});
ekle({
  id: 'demel', guven: 'A', ad: 'Demel', grup: 'Kahvehaneler', h: 28,
  gercek: 'Kohlmarkt 14: cephe 18,3 m, derinlik 41,2 m, iki ışık avlusu, yükseklik 28 m (OSM). Taban alanı 685 m², dört katlı',
  kaynak: [['Wien Geschichte Wiki: Kohlmarkt 14', 'https://www.geschichtewiki.wien.gv.at/Kohlmarkt_14'], osm('relation', 1535350)],
  tahmin: 'Kat yükseklikleri, pencere düzeni, vitrin, çatı biçimleri; komşuların cephe ayrıntıları',
  not: 'Eski saray pastanesi. Siyah ve altın vitrinli dar cephe; parsel sokaktan içeri 41 m uzanır. Soluk renkli üç bina bitişik komşularıdır (OSM: hepsi 29,5 m); arkadaki Hochhaus Herrengasse\'nin 22 m ötesi kesildi.',
  ...alan(OSMP.demel), H: 34, zemin: 'pave',
  yap(v) {
    parsel(v, OSMP.demel, { h: 24, gh: 4, fh: 5, wh: 3, c: 0xeee6cf, base: 0x1f1f22, rc: C.slate, rh: 4, yuz: 'f' });
    v.box(1, 1, 0, 18, 3, 1, (x) => (x % 5 === 0 ? 0x1f1f22 : 0x39424d));
    v.muhur();
    komsular(v, OSMP.demel, OSMK.demel);
    v.box(0, 3, -1, 18, 4, 0, 0x1f1f22); v.box(4, 3, -1, 14, 4, 0, C.gold);
    for (const [x, z] of [[6, -4], [10, -5], [14, -3], [-6, -4]]) v.person(x, z);
  },
});
ekle({
  id: 'hawelka', guven: 'B', ad: 'Café Hawelka', grup: 'Kahvehaneler', h: 29,
  gercek: 'Kahvehanenin bulunduğu yapı (Dorotheergasse 6): cephe 35 m, derinlik 29 m, taban 849 m², bir iç avlu, 5 kat, yükseklik 29 m (OSM). Yayımlanmış ölçü bulunamadı',
  kaynak: [osm('relation', 1541446)],
  tahmin: 'Kat yükseklikleri, pencere düzeni, dükkân cephesi, çatı biçimleri; komşuların cephe ayrıntıları',
  not: 'Savaş sonrası sanatçı kahvehanesi. Koyu ahşap dükkân cephesi zemin katın küçük bir bölümüdür. Soluk renkli altı bina bitişik komşularıdır (OSM: 22,5 ile 29,5 m arası); ana yapıdan 22 m öteleri kesildi.',
  ...alan(OSMP.hawelka), H: 34, zemin: 'pave',
  yap(v) {
    parsel(v, OSMP.hawelka, { h: 25, gh: 5, fh: 5, wh: 3, c: 0xd9c9a8, base: 0xc9bb9c, rc: C.tile, rh: 4, yuz: 'f' });
    v.box(13, 0, 0, 25, 4, 1, 0x4a3626); v.box(14, 1, 0, 18, 4, 1, C.win); v.box(20, 1, 0, 24, 4, 1, C.win); v.box(18, 0, 0, 20, 4, 1, 0x2b1f16);
    v.muhur();
    komsular(v, OSMP.hawelka, OSMK.hawelka);
    v.box(14, 4, -1, 24, 5, 0, 0xe6dcc0);
    for (const [x, z] of [[15, -3], [20, -4], [30, -3]]) v.person(x, z);
  },
});
ekle({
  id: 'sperl', guven: 'C', yaklasik: true, ad: 'Café Sperl', grup: 'Kahvehaneler', h: 24,
  gercek: 'Gumpendorfer Straße 11: cephe 29 m ve pahlı köşe, çerçeve 40 × 28 m, taban 886 m², 4 kat ve çatı katı (OSM; ilçe müzesi belgesi de dört kat ve çatı katı der). Yükseklik için kaynak bulunamadı',
  kaynak: [osm('way', 123365346), ['Bezirksmuseum: Gumpendorfer Straße 11 (PDF)', 'https://bezirksmuseum.at/wp-content/uploads/2024/05/gumpendorfer_strasse_11.pdf']],
  tahmin: 'Yükseklik (kat sayısından: saçak 20 m, çatı 4 m), pencere ve kemer düzeni. Komşuların yüksekliği de kat sayısından tahmin (OSM\'de yükseklik etiketi yok)',
  not: '1880\'den kalma köşe kahvehanesi. Sağ öndeki pahlı köşe Lehárgasse\'ye döner. Soluk renkli komşular: solda 5 katlı ev, arkada Semperdepot (4 kat); ana yapıdan 22 m öteleri kesildi.',
  ...alan(OSMP.sperl), H: 32, zemin: 'pave',
  yap(v) {
    parsel(v, OSMP.sperl, { h: 20, gh: 5, fh: 5, wh: 3, c: 0xdccfb0, base: 0xc4b693, rc: C.slate, rh: 4, yuz: 'fr' });
    v.cephe(0, 0, -1, 42, 5, 30, { p: 5, w: 3, base: 1, fh: 99, wh: 3, yuz: 'fr' });
    v.muhur();
    komsular(v, OSMP.sperl, OSMK.sperl);
    v.box(6, 4, -1, 30, 5, 0, 0x4a3626);
    for (const [x, z] of [[10, -4], [18, -5], [44, 12], [26, -3]]) v.person(x, z);
  },
});
