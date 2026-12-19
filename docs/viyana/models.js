'use strict';
/* Yapılar, bölüm 1: saraylar, kiliseler, anıtsal yapılar.
   Her model metre cinsinden kurulur; ön cephe küçük z tarafındadır.
   Taban ölçüleri OpenStreetMap bina çizimlerinden, yükseklikler yayımlanmış
   kaynaklardan ya da OSM yapı parçası etiketlerinden alındı (bkz. her modelin kaynak listesi). */

const MODELLER = [];
const ekle = (m) => MODELLER.push(m);

const C = {
  win: 0x2c3a4d, glass: 0x9db6c4, white: 0xf1ede3, gold: 0xd9b23c, bronze: 0x56705f,
  copper: 0x69aa94, copperD: 0x4f8f7b, slate: 0x4f5661, tile: 0x9a4d3a,
  grass: 0x7fa860, gravel: 0xd8cdb0, pave: 0xb5b1a7, water: 0x4f8fb5,
  brick: 0x9c5a44, steel: 0x6f7780, trunk: 0x6b4a32,
};
const mod = (a, n) => ((a % n) + n) % n;
const osm = (tur, id) => ['OpenStreetMap', `https://www.openstreetmap.org/${tur}/${id}`];
// Tohumlu sözde rastgele sayı (her açılışta aynı model çıksın diye)
const rnd = (s) => { let t = s >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };

/* ---------------- Schönbrunn Sarayı ---------------- */
ekle({
  id: 'schonbrunn', guven: 'B', ad: 'Schönbrunn Sarayı', grup: 'Saraylar', h: 29,
  gercek: 'Taban 180 × 59 m (OSM; gezi kaynaklarında 175 × 55 m). Saçak 20 m, çatı sırtı 25 m, orta blok 25 m, tepe 29 m (OSM yapı parçaları)',
  kaynak: [osm('way', 8756754), ['ganz-wien.at', 'https://www.ganz-wien.at/wien/sehenswuerdigkeiten/schoenbrunn/schoenbrunn-und-seine-geschichte.html']],
  tahmin: 'Pencere düzeni, merdivenler, bahçe ve havuzlar; bağlantı yapılarının cephesi',
  not: 'Ehrenhof (tören avlusu) tarafından bakış. İki yan kanat avluya doğru 35 m uzanır; her kanadın içinde alçak bir iç avlu vardır. Kanat uçlarındaki soluk renkli alçak yapılar avluyu çeviren yan binalara giden 7 m\'lik bağlantılardır (OSM); saraydan 22 m öteleri kesildi.',
  W: 224, H: 34, D: 130, ox: 22, oz: 44, zemin: 'grass',
  yap(v) {
    const Y = 0xe8c95c, B = 0xefe6c8, Wt = 0xf5f0e1, R = 0x8a5a48;
    const wall = (x, y) => (y < 5 ? B : Y);
    v.box(-22, -1, -44, 202, 0, 35, C.gravel);
    const blok = (xa, za, xb, zb, h) => {
      v.box(xa, 0, za, xb, h, zb, wall);
      v.strips(xa, 5, za, xb, h, zb, { c: Wt, p: 6 });
      v.windows(xa, 0, za, xb, h, zb, { p: 3, m: 2, base: 1, fh: 5, wh: 3 });
    };
    blok(0, 35, 180, 59, 20); v.hip(0, 35, 180, 59, 20, R, 0.5, 5);
    for (const [xa, xb] of [[0, 55], [125, 180]]) { blok(xa, 25, xb, 36, 20); v.hip(xa, 25, xb, 45, 20, R, 0.5, 5); }
    for (const xa of [0, 140]) {
      blok(xa, 0, xa + 40, 26, 20); v.hip(xa, 0, xa + 40, 42, 20, R, 0.5, 5);
      v.clear(xa + 10, 13, 12, xa + 30, 26, 38);                 // alçak iç avlu yapıları (13 m)
      v.box(xa + 10, 12, 12, xa + 30, 13, 38, 0x9a9a92);
    }
    // Orta blok: 5 kat, 25 m, üstünde 29 m'ye çıkan çatı katı
    blok(71, 33, 108, 60, 25);
    v.box(71, 25, 33, 108, 26, 60, Wt); v.clear(72, 25, 34, 107, 26, 59);
    v.box(72, 24, 34, 107, 25, 59, 0x9a9a92);
    v.box(81, 25, 38, 99, 26, 56, Wt); v.hip(81, 38, 99, 56, 26, R, 0.34, 3);
    v.muhur();
    // Ehrenhof'a doğru uzanan iki alçak bağlantı yapısı (OSM: 7 m)
    komsular(v, kutuP(0, 0, 180, 60), OSMK.schonbrunn);
    // Ehrenhof terası ve çift kollu merdiven
    v.box(72, 0, 27, 107, 4, 33, Wt);
    for (let k = 0; k < 4; k++) { v.box(71 - k, 0, 28, 72 - k, 4 - k, 33, Wt); v.box(107 + k, 0, 28, 108 + k, 4 - k, 33, Wt); }
    v.box(87, 0, 27, 92, 3, 28, C.win);
    // Bahçe tarafı merdiveni
    v.box(80, 0, 60, 99, 5, 64, Wt);
    for (let k = 0; k < 5; k++) { v.box(79 - k, 0, 60, 80 - k, 5 - k, 63, Wt); v.box(99 + k, 0, 60, 100 + k, 5 - k, 63, Wt); }
    for (const cx of [50, 130]) { v.cyl(cx, -22, 6, 0, 1, Wt); v.cyl(cx, -22, 5, 0, 1, C.water); v.box(cx - 1, 0, -23, cx + 1, 4, -21, Wt); }
    v.box(85, -1, 64, 94, 0, 86, C.gravel);
    for (const bx of [22, 54, 98, 130]) {
      v.box(bx, -1, 68, bx + 28, 0, 82, 0x6f9e4f);
      v.box(bx + 3, -1, 71, bx + 25, 0, 79, (x, y, z) => ((x + z) % 4 < 2 ? 0xb5475a : 0xe3c04a));
    }
    for (const [x, z] of [[70, -6], [74, -8], [100, -5], [120, -20], [60, -24], [88, 12], [92, 14]]) v.person(x, z);
  },
});

/* ---------------- Gloriette ---------------- */
ekle({
  id: 'gloriette', guven: 'A', ad: 'Gloriette (Schönbrunn)', grup: 'Saraylar', h: 26,
  gercek: 'Uzunluk 84,3 m (merdivenlerle 135,3 m), genişlik 14,6 m, yükseklik 25,95 m. Kanatlar 15 m, orta bölüm 19 m (OSM)',
  kaynak: [['de.wikipedia: Gloriette', 'https://de.wikipedia.org/wiki/Gloriette_(Wien)'], osm('way', 22893165)],
  tahmin: 'Kemer açıklıkları ve tepe heykelinin biçimi',
  not: 'Schönbrunn bahçesinin tepesindeki kemerli zafer yapısı. Orta bölüm camlı, kanatlar açık revak, iki uçta merdivenli teraslar.',
  W: 156, H: 30, D: 76, ox: 10, oz: 48, zemin: 'grass',
  yap(v) {
    const S = 0xe7ddc4, SD = 0xcfc4a8;
    v.box(25, 0, -1, 110, 1, 16, SD);
    // Uç terasları ve merdivenler (24 m, 4 m yükseklik)
    for (let k = 0; k < 4; k++) { v.box(k * 6, 0, 3, 25, k + 1, 12, SD); v.box(110, 0, 3, 135 - k * 6, k + 1, 12, SD); }
    for (const a of [25, 82]) {
      const b = a + 28;
      v.box(a, 11, 2, b, 15, 12, S);
      for (const o of [0, 7, 13, 19, 26]) for (const z of [2, 10]) v.box(a + o, 1, z, a + o + 2, 11, z + 2, S);
      for (const o of [2, 9, 15, 21]) for (const z of [2, 10]) { v.box(a + o, 10, z, a + o + 1, 11, z + 2, S); v.box(a + o + (o === 2 || o === 21 ? 4 : 3), 10, z, a + o + (o === 2 || o === 21 ? 5 : 4), 11, z + 2, S); }
      v.box(a, 15, 2, b, 16, 3, SD); v.box(a, 15, 11, b, 16, 12, SD);
      v.box(a === 25 ? a : b - 2, 16, 5, a === 25 ? a + 2 : b, 19, 9, SD);   // uçlardaki zafer nişanları
    }
    v.box(53, 1, 0, 82, 19, 15, S);
    for (const xo of [55, 64, 73]) for (const z of [0, 14])
      for (let y = 1; y < 16; y++) for (let x = xo; x < xo + 7; x++) {
        if (y === 15 && (x === xo || x === xo + 6)) continue;
        v.set(x, y, z, C.glass);
      }
    v.box(52, 19, -1, 83, 20, 16, SD);
    v.box(57, 20, 2, 78, 22, 13, S);
    v.cyl(67.5, 7.5, 1.7, 22, 24, S);
    v.box(65, 24, 7, 70, 25, 8, C.bronze); v.box(67, 24, 7, 68, 26, 8, C.bronze);
    v.box(57, 0, 16, 78, 4, 21, SD);                              // arka teras (4 m)
    v.muhur();
    v.box(40, -1, -42, 95, 0, -12, C.water);
    for (const [x, z] of [[60, -5], [70, -6], [35, -4], [100, -7]]) v.person(x, z);
  },
});

/* ---------------- Hofburg, Neue Burg ---------------- */
ekle({
  id: 'hofburg', guven: 'B', ad: 'Hofburg (Neue Burg)', grup: 'Saraylar', h: 42,
  gercek: 'Taban 168,5 × 73,6 m (OSM). Kanat 35 m, orta blok 42 m, ön balkon (Altan) 15 m (OSM yapı parçaları). Yayımlanmış ölçü bulunamadı. Komşular: Festsaaltrakt 31 m, Ring tarafındaki kanat 35,5 m (OSM)',
  kaynak: [osm('relation', 3898177)],
  tahmin: 'Kavisin tam eğrisi (OSM çiziminden okundu), cephe ayrıntıları; iki uçtaki bloğun komşu kanatla birleştiği yer',
  not: 'Heldenplatz\'a bakan içbükey kanat. Arkada düz bir blok, arada iç avlular, ortada 42 m\'lik giriş bloğu ve balkon. Önünde Prens Eugen atlı heykeli. Soluk renkli yapılar Hofburg\'un bitişik kanatlarıdır: solda Festsaaltrakt (31 m), sağda Ring tarafındaki kanat (35,5 m; OSM); 22 m öteleri kesildi.',
  W: 216, H: 48, D: 116, ox: 108, oz: 34, zemin: 'pave',
  yap(v) {
    const S = 0xd9cfb6, B = 0xb8ad94, SD = 0xc0b59b, RF = 0x7d8a86, Wt = 0xefe8d6, HW = 84;
    const on = (d) => (d >= 67 ? 0 : Math.max(0, 33 - (85 - Math.sqrt(85 * 85 - d * d))));   // ön cephe eğrisi
    for (let x = -HW; x < HW; x++) for (let z = 0; z < 74; z++) {
      const d = Math.abs(x + 0.5), zf = on(d);
      const orta = d < 10 && z >= 30;
      if (z + 0.5 < zf && !orta) continue;
      const dolu = z >= 50 || z < zf + 16 || d >= 67 || (d >= 40 && d < 52) || orta;
      if (!dolu) continue;
      const h = orta ? 42 : 35, cephe = d < 67 ? z < zf + 1.4 : z < 1, arka = z === 73, yan = d > HW - 1;
      const s = Math.floor(x * 1.03);
      for (let y = 0; y < h; y++) {
        let c = y < 10 ? B : S;
        if (cephe && !orta) {
          if (y > 0 && y < 7 && mod(s, 5) < 3) c = C.win;
          else if (y >= 12 && y < 27) c = mod(s, 3) === 0 ? Wt : C.win;
          else if (y >= 29 && y < 31 && mod(s, 3) === 1) c = C.win;
        } else if ((arka || yan) && mod(arka ? x : z, 3) === 0 && ((y >= 2 && y < 5) || (y >= 12 && y < 16) || (y >= 19 && y < 23) || (y >= 27 && y < 30))) c = C.win;
        else if (y === h - 1) c = RF;
        v.set(x, y, z, c);
      }
      if (cephe && !orta && mod(s, 6) === 0) { v.set(x, h, z, SD); v.set(x, h + 1, z, SD); }
    }
    // Orta blok cephesi ve Altan (balkonlu giriş, 15 m)
    v.windows(-10, 16, 30, 10, 40, 74, { p: 4, w: 2, m: 2, base: 1, fh: 30, wh: 18, sides: 'f' });
    v.box(-10, 0, 13, 10, 15, 30, (x, y) => (y < 10 ? B : S));
    v.arches(-9, 9, 0, 9, 13, 15, 6, 4, C.win);
    v.box(-10, 15, 13, 10, 16, 30, SD); v.clear(-9, 15, 14, 9, 16, 30);
    v.muhur();
    // Hofburg'un bitişik kanatları (OSM yapı parçaları)
    komsular(v, kutuP(-84, 0, 84, 74), OSMK.hofburg);
    // Prens Eugen anıtı
    v.box(-2, 0, -14, 2, 6, -4, Wt);
    v.box(-1, 6, -12, 1, 9, -6, C.bronze); v.box(-1, 9, -12, 1, 11, -11, C.bronze); v.box(-1, 9, -10, 1, 12, -8, C.bronze);
    v.box(-84, -1, -30, -16, 0, -2, C.grass); v.box(16, -1, -30, 84, 0, -2, C.grass);
    for (const [x, z] of [[-6, -20], [8, -18], [24, 6], [-34, 8], [14, 10]]) v.person(x, z);
  },
});

/* ---------------- Belvedere ---------------- */
ekle({
  id: 'belvedere', guven: 'B', ad: 'Belvedere (Üst Saray)', grup: 'Saraylar', h: 25,
  gercek: 'Taban 122 × 35 m (OSM; bir sanat tarihi yayınında 115 m). Orta ve iç kanatlar 25 m, dış kanatlar 16 m, köşe pavyonları 19 m (OSM yapı parçaları)',
  kaynak: [osm('way', 5887599)],
  tahmin: 'Çatı biçimleri, pencere düzeni, havuzun ölçüsü',
  not: 'Kademeli bakır yeşili çatılar, dört köşede kubbeli pavyon, önde alçak giriş salonu ve yansıma havuzu.',
  W: 146, H: 30, D: 110, ox: 12, oz: 66, zemin: 'grass',
  yap(v) {
    const Wt = 0xefeadc, G = 0x74b19c;
    v.box(-12, -1, -66, 134, 0, 0, C.gravel);
    v.box(16, -1, -60, 106, 0, -16, C.water);
    const blk = (xa, xb, za, zb, tepe, cap) => {
      const h = tepe - cap;
      v.box(xa, 0, za, xb, h, zb, Wt); v.hip(xa, za, xb, zb, h, G, 1, cap);
      v.windows(xa, 0, za, xb, h, zb, { p: 3, m: 1, base: 1, fh: 5, wh: 3 });
    };
    blk(11, 28, 6, 27, 16, 4); blk(94, 111, 6, 27, 16, 4);
    blk(28, 53, 6, 28, 25, 5); blk(69, 94, 6, 28, 25, 5);
    blk(50, 72, 17, 35, 25, 5);
    // Ön giriş salonu (19 m)
    v.box(53, 0, 0, 69, 15, 17, Wt); v.gable(53, 0, 69, 17, 15, 'z', G, 0.5, 4, Wt);
    v.arches(55, 68, 0, 8, 0, 1, 4, 3, C.win);
    v.windows(53, 9, 0, 69, 15, 17, { p: 3, m: 2, base: 1, fh: 9, wh: 4 });
    for (const cx of [5.5, 116.5]) for (const cz of [5, 28]) {
      v.ell(cx, cz, 5.5, 5, 0, 14, Wt);
      for (const y of [2, 3, 4, 8, 9, 10]) for (const dx of [-1, 0]) { v.paint(Math.floor(cx) + dx, y, cz - 5, C.win); v.paint(Math.floor(cx) + dx, y, cz + 4, C.win); }
      v.dome(cx, 14, cz, 5.8, 5, 5.3, G); v.box(Math.floor(cx), 19, cz, Math.floor(cx) + 1, 20, cz + 1, C.gold);
    }
    v.muhur();
    for (const x of [4, 118]) for (let z = -54; z < -12; z += 10) v.tree(x, z, 7);
    for (const [x, z] of [[56, -5], [62, -6], [78, -8], [36, -6]]) v.person(x, z);
  },
});

/* ---------------- Stephansdom ---------------- */
ekle({
  id: 'stephansdom', guven: 'A', ad: 'Stephansdom', grup: 'Kiliseler ve anıtsal yapılar', h: 136,
  gercek: 'Dış uzunluk 108,7 m, kulelerle genişlik 72 m; güney kulesi 136,44 m, kuzey kulesi 68,3 m, batı kuleleri 66,3 ve 65,3 m; çatı duvar üstünden 37,85 m yükselir, sırt yaklaşık 60 m, koro çatısı 25,3 m',
  kaynak: [['stephansdom.at: Dom in Zahlen', 'https://stephansdom.at/geschichte/der-dom-in-zahlen/'], osm('way', 212496461)],
  tahmin: 'Payanda ve pencere sayısı, kule kademelerinin ayrıntısı',
  not: 'Batı cephesinden bakış. Sağda güney kulesi, solda yarım kalan kuzey kulesi, çatıda zikzak sırlı kiremit.',
  W: 104, H: 140, D: 136, ox: 30, oz: 14, zemin: 'pave',
  yap(v) {
    const S = 0xaaa18d, SD = 0x8f8775, SL = 0xc4bba6, T = [0xd9c34b, 0x2f6e4c, 0xf1ebd9, 0x2b2b30];
    const tile = (x, y, z) => T[Math.floor((y - 22 + Math.abs(mod(z, 12) - 6)) / 3) % 4];
    const tile2 = (x, y, z) => T[(Math.floor((y - 22 + Math.abs(mod(z, 8) - 4)) / 2) + 1) % 4];
    // Gövde: nef 37 m genişlik, duvar tacı 22 m
    v.box(0, 0, 13, 37, 22, 96, S);
    v.box(4, 0, 96, 33, 22, 101, S); v.box(11, 0, 101, 26, 22, 109, S);
    v.hip(4, 92, 33, 101, 22, tile2, 1.4, 20); v.hip(11, 99, 26, 109, 22, tile2, 1.4, 11);
    v.gable(0, 68, 37, 96, 22, 'z', tile2, 1.4, 26, S);
    v.gable(0, 13, 37, 68, 22, 'z', tile, 2.05, 38, S);
    // Batı cephesi: köşe şapelleri, iki Heidenturm, dev kapı, büyük pencere
    v.box(-3, 0, 0, 40, 22, 13, S);
    v.gable(-3, 0, 40, 13, 22, 'x', SD, 2.6, 18, S);
    v.box(13, 22, 0, 24, 36, 8, S);
    for (const [xa, tepe] of [[5, 66], [24, 65]]) { v.box(xa, 22, 0, xa + 8, tepe - 19, 8, S); v.cone(xa + 4, 4, 4.2, tepe - 19, tepe, SD); }
    v.box(16, 0, 0, 21, 7, 1, C.win); v.box(16, 12, 0, 21, 26, 1, C.win);
    // Güney kulesi (sağ): 46 m taban, 61 ve 76 m kademeler, 136 m tepe
    v.box(37, 0, 50, 51, 46, 64, S);
    for (const [px, pz] of [[49, 48], [49, 63], [-17, 48], [-17, 63]]) v.box(px, 0, pz, px + 5, 36, pz + 3, SD);
    v.box(38, 46, 51, 51, 61, 64, S);
    v.cone(44.5, 57.5, 6.4, 61, 76, S, 5);
    v.cone(44.5, 57.5, 5, 76, 92, SD, 4);
    v.cone(44.5, 57.5, 4, 92, 135, SD, 0.5);
    v.box(44, 135, 57, 45, 136, 58, C.gold);
    for (const [px, pz] of [[37, 50], [50, 50], [37, 63], [50, 63]]) v.box(px, 46, pz, px + 1, 58, pz + 1, SD);
    for (let k = 0; k < 8; k++) {
      const t = k * Math.PI / 4 + Math.PI / 8, px = Math.floor(44.5 + 6 * Math.cos(t)), pz = Math.floor(57.5 + 6 * Math.sin(t));
      v.box(px, 61, pz, px + 1, 70, pz + 1, SL);
    }
    v.box(43, 18, 50, 46, 40, 51, C.win); v.box(43, 18, 63, 46, 40, 64, C.win); v.box(50, 18, 56, 51, 40, 59, C.win);
    // Kuzey kulesi (sol): 53 m gövde, bakır başlıkla 68 m
    v.box(-14, 0, 50, 0, 53, 64, S);
    v.box(-12, 53, 52, -3, 63, 61, S);
    v.dome(-7.5, 63, 56.5, 4.6, 5, 4.6, C.copper); v.box(-8, 68, 56, -7, 69, 57, C.gold);
    v.box(-9, 18, 50, -6, 40, 51, C.win); v.box(-14, 18, 56, -13, 40, 59, C.win);
    // Payandalar, gotik pencereler, güney cephesi kalkanları
    for (const z of [16, 24, 32, 40, 70, 78, 86]) {
      v.box(-2, 0, z, 0, 19, z + 2, SD); v.box(-1, 19, z, 0, 24, z + 1, SD);
      v.box(37, 0, z, 39, 19, z + 2, SD); v.box(37, 19, z, 38, 24, z + 1, SD);
      v.box(0, 6, z + 4, 1, 19, z + 6, C.win); v.box(36, 6, z + 4, 37, 19, z + 6, C.win);
      if (z < 48) for (let t = 0; t < 4; t++) {
        v.box(35, 22 + t * 2, z + 2 + t, 37, 24 + t * 2, z + 9 - t, SL);
        v.box(0, 22 + t * 2, z + 2 + t, 2, 24 + t * 2, z + 9 - t, SL);
      }
    }
    v.muhur();
    for (const [x, z] of [[14, -5], [20, -7], [28, -4], [50, 20], [56, 36], [-10, -3]]) v.person(x, z);
  },
});

/* ---------------- Karlskirche ---------------- */
ekle({
  id: 'karlskirche', guven: 'A', ad: 'Karlskirche', grup: 'Kiliseler ve anıtsal yapılar', h: 72,
  gercek: 'Kubbe 72 m; taban 67 × 63,5 m (OSM); kabartmalı sütunların gövdesi 33 m\'den uzun, fenerle birlikte 51 m; yan pavyonlar 35 m, gövde 22 m (OSM yapı parçaları)',
  kaynak: [['Wien Geschichte Wiki: Karlskirche', 'https://www.geschichtewiki.wien.gv.at/Karlskirche'], osm('way', 8097149)],
  tahmin: 'Kubbe ovalinin iki ekseni (kaynaklarda tek değer: 25 m iç çap), cephe ayrıntıları, havuz',
  not: 'Oval kubbe, tapınak girişi, Trajan sütununu örnek alan iki kabartmalı sütun ve yan çan pavyonları.',
  W: 87, H: 76, D: 112, ox: 10, oz: 42, zemin: 'pave',
  yap(v) {
    const Wt = 0xece6d5, SD = 0xd3ccb8, G = 0x66a892, GD = 0x4f8f7a, RF = 0x8b9a93;
    v.ell(33.5, -22, 24, 12, -1, 0, C.water);
    // Gövde, ön bağlantı bloğu, arka kuleler
    v.box(15, 0, 16, 51, 22, 63, Wt); v.hip(15, 16, 51, 63, 22, RF, 0.3, 3);
    v.box(0, 0, 10, 67, 22, 16, Wt); v.box(1, 21, 11, 66, 22, 15, RF);
    for (const xa of [15, 41]) { v.box(xa, 22, 52, xa + 10, 25, 63, Wt); v.box(xa + 1, 24, 53, xa + 9, 25, 62, RF); }
    v.box(30, 22, 54, 36, 28, 63, Wt);
    v.windows(15, 0, 16, 51, 22, 63, { p: 6, w: 2, m: 4, base: 7, fh: 20, wh: 8, sides: 'lrb' });
    // Yan pavyonlar (35 m)
    for (const x0 of [0, 55]) {
      v.box(x0, 0, 8, x0 + 12, 22, 17, Wt);
      v.arches(x0 + 4, x0 + 9, 0, 11, 8, 17, 5, 4, null);
      v.box(x0 + 2, 22, 9, x0 + 10, 31, 16, Wt);
      v.box(x0 + 5, 24, 9, x0 + 7, 29, 10, C.win);
      v.dome(x0 + 6, 31, 12.5, 4.4, 3, 3.9, G); v.box(x0 + 6, 34, 12, x0 + 7, 35, 13, C.gold);
    }
    // Kabartmalı sütunlar: 8 m kaide, 33 m gövde, fenerle 51 m
    for (const cx of [15.5, 51.5]) {
      v.box(cx - 2.5, 0, 5, cx + 2.5, 8, 9, SD);
      v.cyl(cx, 7, 2.1, 8, 41, (x, y, z) => (mod(Math.floor((Math.atan2(z + 0.5 - 7, x + 0.5 - cx) / (2 * Math.PI) + 0.5) * 6 + y / 2), 2) ? Wt : SD));
      v.cyl(cx, 7, 2.9, 41, 42, SD); v.cyl(cx, 7, 1.3, 42, 48, Wt);
      v.dome(cx, 48, 7, 1.6, 2, 1.6, G); v.box(Math.floor(cx), 50, 7, Math.floor(cx) + 1, 51, 8, C.gold);
    }
    // Tapınak girişi (19 m)
    v.box(24, 0, -3, 46, 1, 10, SD); v.box(25, 1, -2, 45, 2, 10, SD);
    for (const x of [25, 28, 32, 37, 41, 44]) v.box(x, 2, 0, x + 1, 13, 1, Wt);
    v.box(25, 13, 0, 45, 15, 10, Wt);
    v.gable(25, 0, 45, 10, 15, 'z', RF, 0.4, 4, Wt);
    v.box(33, 2, 9, 37, 11, 10, C.win);
    // Kasnak (35 m), oval kubbe (55 m), fener ve haç (72 m)
    v.ell(33, 33, 15, 16.5, 22, 35, Wt);
    for (let k = 0; k < 12; k++) {
      const t = k * Math.PI / 6 + Math.PI / 12, x = Math.floor(33 + 14.4 * Math.cos(t)), z = Math.floor(33 + 15.9 * Math.sin(t));
      for (let y = 25; y < 33; y++) v.paint(x, y, z, C.win);
    }
    v.dome(33, 35, 33, 15.5, 20, 17, (x, y, z) => {
      const t = Math.atan2((z + 0.5 - 33) / 17, (x + 0.5 - 33) / 15.5) / (Math.PI / 4);
      return Math.abs(t - Math.round(t)) < 0.09 ? GD : G;
    });
    v.cyl(33, 33, 2.8, 54, 64, Wt);
    for (let y = 57; y < 62; y++) { v.paint(32, y, 30, C.win); v.paint(33, y, 30, C.win); v.paint(32, y, 35, C.win); v.paint(33, y, 35, C.win); }
    v.dome(33, 64, 33, 3.1, 5, 3.1, G); v.box(33, 69, 33, 34, 72, 34, C.gold);
    v.muhur();
    for (const [x, z] of [[30, -6], [38, -5], [12, -8], [56, -7]]) v.person(x, z);
  },
});

/* ---------------- Rathaus ---------------- */
ekle({
  id: 'rathaus', guven: 'A', ad: 'Rathaus (Belediye Sarayı)', grup: 'Kiliseler ve anıtsal yapılar', h: 103,
  gercek: 'Taban 152 × 127 m; ana kule 98 m, Rathausmann ile 103,3 m; dört yan kule 65 m; köşe kulesi çatıları 44 m, giriş üstü çatılar 53 m. Kanatlar 37 m, tören salonu bloğu 46 m (OSM)',
  kaynak: [['wien.gv.at: Rathaus in Zahlen', 'https://www.wien.gv.at/verwaltung/rathaus/zahlen.html'], osm('relation', 11101)],
  tahmin: 'Ana kulenin ara kademeleri (OSM parçalarından), pencere düzeni',
  not: 'Neogotik cephe, beş kule, yedi iç avlu. Önünde Rathauspark.',
  W: 176, H: 106, D: 176, ox: 10, oz: 24, zemin: 'pave',
  yap(v) {
    const S = 0xcdc6b5, SD = 0xb3ac9a, R = 0x505862, zf = 10, zb = 137;
    const wing = (xa, za, xb, zb2, ax) => { v.box(xa, 0, za, xb, 27, zb2, S); v.gable(xa, za, xb, zb2, 27, ax, R, 1, 10, S); };
    wing(2, zf, 154, zf + 22, 'x'); wing(2, zb - 25, 154, zb, 'x'); wing(2, zf, 22, zb, 'z'); wing(134, zf, 154, zb, 'z');
    wing(40, zf, 60, zb, 'z'); wing(96, zf, 116, zb, 'z');
    for (const [xa, xb] of [[22, 40], [116, 134]]) { wing(xa, 52, xb, 67, 'x'); wing(xa, 82, xb, 92, 'x'); }
    wing(60, 112, 96, 137, 'x');
    v.windows(2, 0, zf, 154, 27, zb, { p: 3, m: 2, base: 2, fh: 6, wh: 3 });
    // Köşe pavyonları (çatı 44 m) ve yan cephe çıkmaları
    for (const xa of [0, 141]) for (const za of [zf - 2, zb - 13]) {
      v.box(xa, 0, za, xa + 15, 30, za + 15, S); v.hip(xa, za, xa + 15, za + 15, 30, R, 1.8, 14);
      v.windows(xa, 0, za, xa + 15, 30, za + 15, { p: 3, m: 2, base: 2, fh: 6, wh: 3 });
    }
    for (const xa of [0, 146]) { v.box(xa, 0, 55, xa + 10, 30, 92, S); v.hip(xa, 55, xa + 10, 92, 30, R, 2.4, 12); v.windows(xa, 0, 55, xa + 10, 30, 92, { p: 3, m: 2, base: 2, fh: 6, wh: 3 }); }
    // Tören salonu bloğu (46 m) ve arka orta çıkma
    v.box(40, 0, zf, 116, 36, zf + 22, S); v.gable(40, zf, 116, zf + 22, 36, 'x', R, 1, 10, S);
    v.arches(42, 115, 0, 8, zf, zf + 1, 6, 4, C.win);
    v.windows(40, 13, zf, 116, 34, zf + 22, { p: 4, w: 2, m: 3, base: 2, fh: 30, wh: 14, sides: 'f' });
    v.box(60, 0, 137, 96, 33, 142, S); v.gable(60, 130, 96, 142, 33, 'x', R, 1.6, 10, S);
    // Ana kule: 9 m genişlik, 64 ve 74 m kademeler, 98 m tepe
    v.box(74, 0, 0, 83, 64, zf, S);
    v.arches(76, 82, 0, 10, 0, 1, 6, 5, C.win);
    v.box(77, 16, 0, 80, 44, 1, C.win);
    v.box(76, 50, 0, 81, 55, 1, 0xf4efdf); v.box(77, 51, 0, 80, 54, 1, C.gold);
    v.box(73, 63, -1, 84, 64, 10, SD);
    v.box(75, 64, 1, 83, 74, 9, S);
    v.box(77, 66, 1, 81, 72, 2, C.win); v.box(77, 66, 8, 81, 72, 9, C.win);
    v.box(75, 66, 3, 76, 72, 7, C.win); v.box(82, 66, 3, 83, 72, 7, C.win);
    for (const [px, pz] of [[74, 0], [83, 0], [74, 9], [83, 9]]) v.box(px, 64, pz, px + 1, 73, pz + 1, SD);
    v.cyl(79, 5, 3.2, 74, 86, S);
    for (let y = 76; y < 84; y++) { v.paint(78, y, 2, C.win); v.paint(79, y, 2, C.win); v.paint(78, y, 7, C.win); v.paint(79, y, 7, C.win); }
    v.cone(79, 5, 3.4, 86, 98, R, 0.5);
    v.box(79, 98, 5, 80, 103, 6, C.steel);
    // Dört yan kule (65 m)
    for (const cx of [39, 57, 97, 115]) {
      v.box(cx, 0, zf - 1, cx + 4, 53, zf + 3, S);
      v.box(cx + 1, 36, zf - 1, cx + 3, 46, zf, C.win);
      v.cone(cx + 2, zf + 1, 2.4, 53, 65, R, 0.4);
    }
    v.muhur();
    // Rathauspark
    v.box(-10, -1, -24, 62, 0, 0, C.grass); v.box(96, -1, -24, 166, 0, 0, C.grass);
    for (const [x, z] of [[0, -16], [14, -8], [28, -18], [44, -8], [112, -8], [126, -18], [140, -8], [154, -16]]) v.tree(x, z, 9);
    for (const [x, z] of [[70, -12], [78, -14], [86, -10], [66, -18], [92, -16]]) v.person(x, z);
  },
});

/* ---------------- Parlamento ---------------- */
ekle({
  id: 'parlamento', guven: 'A', ad: 'Parlamento', grup: 'Kiliseler ve anıtsal yapılar', h: 33,
  gercek: 'Rampa dahil 151,68 × 132,72 m; en yüksek nokta 33 m (Nike arabasının kanat ucu); giriş sütunları 11,5 m. Bina 154 × 111 m, meclis blokları 23 m, bağlantı kanatları 18 m (OSM)',
  kaynak: [['parlament.gv.at basın bilgisi', 'https://www.parlament.gv.at/dokument/unterlagen/Presseinformation-OeParl2023.pdf'], ['Wien Geschichte Wiki: Parlament', 'https://www.geschichtewiki.wien.gv.at/Parlament'], osm('relation', 54286)],
  tahmin: 'Rampanın biçimi, Athena çeşmesinin toplam yüksekliği, pencere düzeni',
  not: 'Yunan tapınağı biçiminde giriş ve rampa. Yüksek bloklar iki meclis salonudur; ön ve arka kanatlar daha alçaktır. Önünde Pallas Athena çeşmesi.',
  W: 176, H: 40, D: 160, ox: 10, oz: 40, zemin: 'pave',
  yap(v) {
    const Wt = 0xebe7da, B = 0xcfcabb, RF = 0x93a69d;
    const blk = (xa, za, xb, zb, h, win = true) => {
      v.box(xa, 0, za, xb, h, zb, (x, y) => (y < 6 ? B : Wt));
      v.box(xa + 1, h - 1, za + 1, xb - 1, h, zb - 1, RF);
      if (win) v.windows(xa, 0, za, xb, h - 1, zb, { p: 3, m: 2, base: 2, fh: 6, wh: 3 });
    };
    // Ön ve arka kanatlar (18 m) ve bağlantılar
    blk(5, 6, 149, 26, 18); blk(5, 86, 149, 106, 18);
    for (const xa of [5, 139]) { blk(xa, 1, xa + 10, 7, 18); blk(xa, 105, xa + 10, 110, 18); }
    for (const [xa, xb] of [[8, 18], [36, 50], [104, 118], [136, 146]]) { blk(xa, 26, xb, 32, 18, false); blk(xa, 76, xb, 86, 18, false); }
    blk(44, 32, 63, 76, 18); blk(91, 32, 110, 76, 18);
    // Meclis blokları (23 m), köşelerinde 25 m'lik kuleler ve bronz arabalar (33 m)
    for (const xa of [0, 110]) {
      blk(xa, 32, xa + 44, 76, 23);
      v.box(xa + 12, 23, 40, xa + 32, 25, 68, Wt); v.box(xa + 13, 25, 41, xa + 31, 26, 67, C.glass);
      for (const tx of [xa, xa + 36]) for (const tz of [32, 70]) {
        v.box(tx, 23, tz, tx + 8, 25, tz + 6, Wt);
        v.box(tx + 2, 25, tz + 1, tx + 6, 29, tz + 4, C.bronze); v.box(tx + 3, 29, tz + 2, tx + 5, 33, tz + 3, C.bronze);
      }
    }
    // Orta eksen: sütunlu salon ve tapınak girişi (alınlık 23 m)
    blk(63, 10, 91, 111, 20, false);
    v.gable(63, 0, 91, 111, 20, 'z', RF, 0.22, 3, Wt);
    v.box(69, 21, 30, 85, 23, 90, C.glass);
    v.box(63, 0, 0, 91, 6, 10, B);
    for (let i = 0; i < 8; i++) { const x = 63 + Math.round(i * 26 / 7); v.box(x, 6, 0, x + 2, 18, 2, Wt); }
    v.box(63, 18, 0, 91, 20, 10, Wt);
    v.box(76, 23, 0, 78, 25, 1, C.gold);
    v.box(74, 6, 9, 80, 16, 10, C.win);
    // Rampa (bina önünde 21,7 m)
    v.box(58, 0, -10, 96, 6, 0, B);
    for (let i = 0; i < 36; i++) { const h = Math.ceil((i + 1) / 6); v.box(22 + i, 0, -9, 23 + i, h, -1, B); v.box(131 - i, 0, -9, 132 - i, h, -1, B); }
    v.box(40, 0, -22, 114, 1, -21, B); v.box(40, 0, -22, 41, 1, -9, B); v.box(113, 0, -22, 114, 1, -9, B);
    v.muhur();
    // Pallas Athena çeşmesi
    v.cyl(77, -16, 5, 0, 1, B); v.cyl(77, -16, 4, 0, 1, C.water);
    v.cyl(77, -16, 1.6, 0, 6, Wt); v.box(76, 6, -17, 78, 11, -15, Wt); v.box(76, 11, -17, 78, 12, -15, C.gold); v.box(78, 7, -16, 79, 13, -15, C.gold);
    for (const x of [48, 105]) { v.box(x, 0, -26, x + 1, 20, -25, C.steel); v.box(x + 1, 14, -26, x + 4, 20, -25, (xx, y) => (y % 6 < 2 || y % 6 > 3 ? 0xc8102e : 0xf4f4f4)); }
    for (const [x, z] of [[66, -26], [84, -28], [77, -32], [50, -30], [102, -28]]) v.person(x, z);
  },
});
