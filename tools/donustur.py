# 4. adım: OSM çizimi + 3B parça etiketlerinden model verisi üret (site/veri/<id>.json ve dizin.js)
import json, math, os, re, sys
from ortak import *
from sec import noktalar

CIKTI = os.path.join(KOK, "..", "docs", "veri")

# ---------- ölçü ve renk okuma
def metre(s):
    if s is None: return None
    s = str(s).strip().lower().replace(",", ".")
    m = re.match(r"^(-?\d+(\.\d+)?)\s*(m|meter|metre|meters|metres)?\.?$", s)
    if m: return float(m.group(1))
    m = re.match(r"^(\d+(\.\d+)?)\s*(ft|feet|foot|')\s*((\d+(\.\d+)?)\s*(in|\"|''))?$", s)
    if m: return float(m.group(1)) * 0.3048 + (float(m.group(5)) * 0.0254 if m.group(5) else 0)
    return None
def sayi(s):
    try: return float(str(s).replace(",", ".").split(";")[0])
    except Exception: return None
RENK = dict(white=0xf0ede6, black=0x2e2e30, grey=0x9a9a98, gray=0x9a9a98, darkgrey=0x6a6b6d, darkgray=0x6a6b6d, lightgrey=0xc9c9c6, lightgray=0xc9c9c6,
            dimgray=0x6b6b6b, dimgrey=0x6b6b6b, silver=0xc0c4c8, red=0xb5483a, darkred=0x8a2f28, maroon=0x7a2e2a, brown=0x8a6248, saddlebrown=0x8b5a2b, sienna=0xa0522d,
            peru=0xcd853f, yellow=0xe2c66a, lightyellow=0xf3ecc4, gold=0xd9b23c, goldenrod=0xd0a030, orange=0xd98c3f, green=0x5f8f5a, darkgreen=0x35603a,
            lightgreen=0x9cc79a, olive=0x7b7a3f, blue=0x4f7fb5, darkblue=0x2f4a7a, lightblue=0xa9c6dc, navy=0x26365a, steelblue=0x5f86a8, teal=0x3f8a86,
            turquoise=0x55b8b0, cyan=0x66c0cc, beige=0xe3d6b8, tan=0xcdb38a, ivory=0xf2eedd, cream=0xf0e8cf, khaki=0xcdbf8a, wheat=0xe6d3a8, linen=0xefe6d8,
            pink=0xe2b0b0, purple=0x7a5a8a, violet=0x9a7ab0, salmon=0xe09a80, coral=0xe0805f, copper=0x5fa08a, bronze=0x8c6a3f, sandstone=0xd6c193,
            snow=0xf4f2ee, gainsboro=0xd8d8d6, whitesmoke=0xeeeeec, bisque=0xf0d9b8, burlywood=0xd6b480, firebrick=0xa8372e, crimson=0xb82a3a, chocolate=0xb8672f,
            darkslategray=0x3a4a4c, darkslategrey=0x3a4a4c, slategray=0x6f7f8c, slategrey=0x6f7f8c, lightslategray=0x7f8c98, antiquewhite=0xf0e4cf, floralwhite=0xf4f0e4)
MALZ = dict(stone=0xcfc4ad, sandstone=0xd6c193, limestone=0xddd3bc, marble=0xeeeae0, granite=0xa7a39c, brick=0xa9654b, bricks=0xa9654b, concrete=0xbdb9b0,
            glass=0x7fa6bf, mirror=0x8fb0c4, metal=0x9aa3ab, steel=0x8f989f, wood=0x9b7550, timber_framing=0xe6dccb, plaster=0xe6dccb, stucco=0xe6dccb,
            cement_block=0xbdb9b0, adobe=0xc9a377, mud=0xb9946a, clay=0xb98a62, masonry=0xcfc4ad, reinforced_concrete=0xbdb9b0, copper=0x5fa08a, gold=0xd9b23c,
            roof_tiles=0xb5573f, tile=0xb5573f, tiles=0xb5573f, slate=0x5d646b, thatch=0xb39a62, tar_paper=0x55585c, eternit=0x8c8f92, zinc=0x9ba6ad,
            lead=0x8b989c, aluminium=0xb5bcc2, titanium=0xbfc6cc, grass=0x7fa860, gravel=0xa9a59b, asphalt=0x5a5c5f, ceramic=0xc8b79a, sheet=0x9aa3ab, shingle=0x7a6a5a)
def renk(s):
    if not s: return None
    s = str(s).strip().lower().replace(" ", "").replace("_", "").split(";")[0]
    m = re.match(r"^#?([0-9a-f]{6})$", s)
    if m: return int(m.group(1), 16)
    m = re.match(r"^#?([0-9a-f]{3})$", s)
    if m: return int("".join(ch * 2 for ch in m.group(1)), 16)
    return RENK.get(s)
def koyu(c, k):
    return (int(((c >> 16) & 255) * k) << 16) | (int(((c >> 8) & 255) * k) << 8) | int((c & 255) * k)

# ---------- geometri
def dik(P, a, b):
    vx, vy = b[0] - a[0], b[1] - a[1]; L = vx * vx + vy * vy or 1e-12
    t = max(0, min(1, ((P[0] - a[0]) * vx + (P[1] - a[1]) * vy) / L))
    return math.hypot(P[0] - a[0] - t * vx, P[1] - a[1] - t * vy)
def icinde(p, r):
    x, y = p; c = False; n = len(r); j = n - 1
    for i in range(n):
        xi, yi = r[i]; xj, yj = r[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi: c = not c
        j = i
    return c
def alan(r): return abs(sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r)))) / 2
def merkez(r): return (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r))
def dp(a, eps):
    if len(a) < 3: return a
    (x1, y1), (x2, y2) = a[0], a[-1]; dm = 0; im = 0; den = math.hypot(x2 - x1, y2 - y1) or 1e-9
    for i in range(1, len(a) - 1):
        x, y = a[i]; d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / den
        if d > dm: dm = d; im = i
    return dp(a[:im + 1], eps)[:-1] + dp(a[im:], eps) if dm > eps else [a[0], a[-1]]
def sade(r, eps):
    r = r[:-1] if len(r) > 1 and r[0] == r[-1] else r
    if len(r) < 6: return r
    n = len(r); j0 = max(range(n), key=lambda j: (r[j][0] - r[0][0]) ** 2 + (r[j][1] - r[0][1]) ** 2)
    a = dp(r[:j0 + 1], eps); b = dp(r[j0:] + [r[0]], eps); o = a[:-1] + b[:-1]
    return o if len(o) >= 3 else r
def zarf(P):
    P = sorted(set(P))
    if len(P) < 3: return P
    cr = lambda o, a, b: (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); lo = []; up = []
    for p in P:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(P):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]
def enKucukKutu(P):
    """En küçük alanlı çevreleyen dikdörtgen: (açı, genişlik, derinlik, merkez)"""
    H = zarf(P)
    if len(H) < 3: return 0.0, 1.0, 1.0, merkez(P)
    best = None
    for i in range(len(H)):
        a, b = H[i], H[(i + 1) % len(H)]; th = math.atan2(b[1] - a[1], b[0] - a[0]); c, s = math.cos(-th), math.sin(-th)
        xs = [p[0] * c - p[1] * s for p in H]; ys = [p[0] * s + p[1] * c for p in H]; w, h = max(xs) - min(xs), max(ys) - min(ys)
        if best is None or w * h < best[0]:
            cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
            best = (w * h, th, w, h, (cx * math.cos(th) - cy * math.sin(th), cx * math.sin(th) + cy * math.cos(th)))
    return best[1], best[2], best[3], best[4]
def icYaricap(dis, ic):
    xs = [p[0] for p in dis]; zs = [p[1] for p in dis]; w = max(xs) - min(xs); d = max(zs) - min(zs)
    adim = max(0.5, math.sqrt(w * d / 900.0)); best = 0.0; R = [dis] + ic
    x = min(xs) + adim / 2
    while x < max(xs):
        z = min(zs) + adim / 2
        while z < max(zs):
            if icinde((x, z), dis) and not any(icinde((x, z), q) for q in ic):
                m = min(dik((x, z), r[i - 1], r[i]) for r in R for i in range(len(r)))
                if m > best: best = m
            z += adim
        x += adim
    return best + adim / 2
def dik_birles(segs):
    segs = [s[:] for s in segs if len(s) > 1]; out = []
    while segs:
        r = segs.pop(0); ch = True
        while r[0] != r[-1] and ch:
            ch = False
            for i, s in enumerate(segs):
                if s[0] == r[-1]: r += s[1:]; segs.pop(i); ch = True; break
                if s[-1] == r[-1]: r += s[-2::-1]; segs.pop(i); ch = True; break
                if s[-1] == r[0]: r = s[:-1] + r; segs.pop(i); ch = True; break
                if s[0] == r[0]: r = s[::-1][:-1] + r; segs.pop(i); ch = True; break
        if len(r) > 3 and r[0] == r[-1]: out.append(r)
    return out
def halkalar(el):
    if el["type"] == "way":
        g = [(p["lon"], p["lat"]) for p in el.get("geometry", []) if p]
        return ([g] if len(g) > 3 and g[0] == g[-1] else []), []
    O = [[(p["lon"], p["lat"]) for p in m["geometry"] if p] for m in el.get("members", []) if m["type"] == "way" and m.get("geometry") and m.get("role") != "inner"]
    I = [[(p["lon"], p["lat"]) for p in m["geometry"] if p] for m in el.get("members", []) if m["type"] == "way" and m.get("geometry") and m.get("role") == "inner"]
    return dik_birles(O), dik_birles(I)

TAPINAK = {"cathedral", "church", "mosque", "temple", "chapel", "shrine", "synagogue", "monastery", "basilica", "religious"}
PENCERELI = {"yes", "apartments", "office", "commercial", "hotel", "government", "civic", "public", "palace", "university", "school", "museum", "train_station",
             "retail", "residential", "college", "hospital", "house", "dormitory", "parliament"}
def varsayilanRenk(t):
    if t.get("man_made") in ("tower", "communications_tower", "chimney") or t.get("tower:type"): return 0xb9b6ae
    if t.get("religion") == "muslim": return 0xe4dccb
    if t.get("religion") == "christian": return 0xd2c6ad
    if t.get("religion") in ("buddhist", "hindu", "taoist", "shinto"): return 0xdbc79c
    if t.get("historic") in ("castle", "fort", "fortress", "city_gate", "ruins", "archaeological_site") or t.get("building") in ("castle", "ruins", "pyramid"): return 0xc3b69c
    return 0xdcd4c2
def varsayilanYukseklik(t):
    b = t.get("building", "");
    if t.get("man_made") in ("tower", "communications_tower") or b == "tower": return 30
    if b in ("cathedral", "basilica"): return 22
    if b in TAPINAK or t.get("amenity") == "place_of_worship": return 15
    if t.get("historic") in ("monument", "memorial") or b == "monument": return 10
    if t.get("historic") in ("castle", "fort", "fortress") or b in ("castle", "fort"): return 10
    return 12

def kur(v, E, wd):
    """v: seçim kaydı, E: Overpass öğeleri → model sözlüğü ya da (None, neden)"""
    ana_t, ana_i = v["osm"].split("/")
    P0 = noktalar(v["geo"]) if v.get("geo") else [[v["lon"], v["lat"]]]
    la = sum(p[1] for p in P0) / len(P0); lo = sum(p[0] for p in P0) / len(P0); kx = 111320 * math.cos(math.radians(la)); ky = 110574
    M = lambda p: ((p[0] - lo) * kx, (p[1] - la) * ky)
    ogeler = []
    for el in E:
        t = el.get("tags", {})
        if el["type"] == "relation" and t.get("type") == "building": continue   # S3DB kapsayıcı ilişkisi: parçalar zaten ayrı ayrı geliyor
        O, I = halkalar(el)
        if not O: continue
        O = [[M(p) for p in r[:-1]] for r in O]; I = [[M(p) for p in r[:-1]] for r in I]
        ogeler.append(dict(id=el["type"] + "/" + str(el["id"]), t=t, O=[r for r in O if len(r) >= 3], I=[r for r in I if len(r) >= 3],
                           parca=t.get("building:part", "no") != "no", bina=t.get("building", "no") != "no"))
    ogeler = [o for o in ogeler if o["O"]]
    ana = next((o for o in ogeler if o["id"] == v["osm"]), None)
    notlar = []
    # ana çokgen
    if v.get("geo"):
        g = v["geo"]; polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        anaHalka = [[M(p) for p in poly[0][:-1]] for poly in polys]
    else:
        nokta = M((v["lon"], v["lat"])); aday = []; hq = (v.get("etiket") or {}).get("wikidata")
        for o in ogeler:
            if not (o["bina"] or o["parca"]): continue
            ic_ = any(icinde(nokta, r) for r in o["O"]); uz = min(dik(nokta, r[i - 1], r[i]) for r in o["O"] for i in range(len(r)))
            es = bool(hq) and o["t"].get("wikidata") == hq
            aday.append((0 if es else 1, 0 if ic_ else uz, 0 if o["bina"] else 1, -max(alan(r) for r in o["O"]), o))
        aday = [a for a in aday if a[0] == 0 or a[1] < (4 if v.get("wdyer") else 10)]
        if not aday: return None, "nokta çevresinde bina yok"
        aday.sort(key=lambda a: a[:4]); ana = aday[0][4]; dogrulandi = aday[0][0] == 0
        if not ana["bina"]:   # parçanın içinde olduğu binayı bul
            c = merkez(ana["O"][0]); ust = [o for o in ogeler if o["bina"] and any(icinde(c, r) for r in o["O"])]
            if ust: ana = ust[0]
        anaHalka = ana["O"]
        if v.get("wdyer") and not dogrulandi:
            _, bw0, bd0, _ = enKucukKutu(max(ana["O"], key=alan))
            if max(bw0, bd0) < 10 and not metre(ana["t"].get("height")): return None, "Wikidata noktasındaki bina çok küçük, eşleşme doğrulanamadı"
        if v.get("wdyer"): notlar.append("Konum Wikidata'dan alındı; " + ("binanın Wikidata etiketi eşleşiyor" if dogrulandi else "o noktadaki bina seçildi, eşleşme doğrulanmadı"))
        elif not dogrulandi: notlar.append("OSM'de yapı bir nokta olarak işaretli; o noktadaki bina alındı")
    anaT = dict(v.get("etiket") or {}); anaT.update(ana["t"] if ana else {}); anaT0 = anaT
    def uzak(p): return min(dik(p, r[i - 1], r[i]) for r in anaHalka for i in range(len(r)))
    def anaIcinde(o):
        c = merkez(max(o["O"], key=alan))
        return any(icinde(c, r) for r in anaHalka) or uzak(c) < 3
    def degiyor(o): return sum(1 for p in max(o["O"], key=alan) if uzak(p) < 1.0) >= 2
    hq = anaT0.get("wikidata")
    # ana çizime bitişik olup aynı yapıya ait olduğu belli alt binalar (building:part=no ya da aynı Wikidata kimliği)
    ekBina = [o for o in ogeler if o["bina"] and not o["parca"] and not anaIcinde(o) and degiyor(o)
              and (o["t"].get("building:part") == "no" or (hq and o["t"].get("wikidata") == hq))]
    def ekIcinde(o):
        c = merkez(max(o["O"], key=alan)); return any(icinde(c, r) for e in ekBina for r in e["O"])
    disBina = [o for o in ogeler if o["bina"] and not o["parca"] and not anaIcinde(o) and o not in ekBina and o is not ana]
    def baskasinin(o):
        c = merkez(max(o["O"], key=alan)); return any(icinde(c, r) for e in disBina for r in e["O"]) and not any(icinde(c, r) for r in anaHalka)
    anaAlan = sum(alan(r) for r in anaHalka); anaC = merkez(max(anaHalka, key=alan))
    kapsayici = [o for o in ogeler if o["bina"] and not o["parca"] and o is not ana and max(alan(r) for r in o["O"]) > 2.5 * anaAlan and any(icinde(anaC, r) for r in o["O"])]
    disBina += kapsayici
    ic = [o for o in ogeler if o not in kapsayici and ((ana is not None and o is ana) or o in ekBina or (anaIcinde(o) and not (o["parca"] and baskasinin(o))) or (o["parca"] and ekIcinde(o)))]
    anaYuk0 = metre(anaT.get("height")) or metre(anaT.get("building:height")); anaKat = sayi(anaT.get("building:levels")); KAT = 3.2
    if anaYuk0 and anaKat and anaKat >= 3 and 2.4 <= anaYuk0 / anaKat <= 6: KAT = anaYuk0 / anaKat   # binanın kendi kat yüksekliği
    parcalar = [o for o in ic if o["parca"]]
    binalar = [o for o in ic if o["bina"] and not o["parca"]]
    if parcalar:
        pc = [merkez(max(o["O"], key=alan)) for o in parcalar]
        bos = [b for b in binalar if not any(any(icinde(c, r) for r in b["O"]) for c in pc)]
        govdeler = []; havada = []
        for b in binalar:   # parçalar binanın tabanını örtmüyorsa (eksik 3B çizim) binanın kendisini de gövde olarak ekle
            if b in bos: continue
            if (metre(b["t"].get("min_height")) or 0) > 0.5 or sayi(b["t"].get("building:min_level")): havada.append(b); continue   # havada duran çatı/köprü yapısı: olduğu gibi çizilir
            icp = [o for o, c in zip(parcalar, pc) if any(icinde(c, r) for r in b["O"])]
            zemin = [o for o in icp if (metre(o["t"].get("min_height")) or 0) < 3 and not sayi(o["t"].get("building:min_level"))]
            R0 = max(b["O"], key=alan); xs = [p[0] for p in R0]; zs = [p[1] for p in R0]
            ad = max(0.7, math.sqrt((max(xs) - min(xs)) * (max(zs) - min(zs)) / 500.0)); ic_n = ort = ortTum = 0; x = min(xs) + ad / 2
            while x < max(xs):
                z = min(zs) + ad / 2
                while z < max(zs):
                    if icinde((x, z), R0) and not any(icinde((x, z), q) for q in b["I"]):
                        ic_n += 1; ort += any(icinde((x, z), r) for o in zemin for r in o["O"]); ortTum += any(icinde((x, z), r) for o in icp for r in o["O"])
                    z += ad
                x += ad
            t = b["t"]; Hb = metre(t.get("height")) or metre(t.get("building:height")); kat = sayi(t.get("building:levels"))
            # gövde yalnızca binanın kendi yükseklik/kat etiketi varsa ya da parçalar tabanın çok azını örtüyorsa eklenir (sütunlu, kemerli açık yapılar korunur)
            # gövde yalnızca parçalar tabanın çok azını örtüyorsa (eksik çizim) ya da bina açıkça "building:part=no" alt binasıysa eklenir;
            # parçaları üstten tabanı örten yapılar (kemer, sütunlu tapınak, ayaklı kule) açık bırakılır
            ustMin0 = [o for o in icp if (metre(o["t"].get("min_height")) or 0) >= 3]
            kuleMi = t.get("man_made") in ("tower", "communications_tower", "mast") or t.get("building") in ("tower", "transmitter", "communications_tower") or t.get("tower:type")
            if ic_n and ort / ic_n < 0.75 and ((t.get("building:part") == "no" and b is not ana) or (ortTum / ic_n < 0.4 and not kuleMi) or (ort / ic_n < 0.12 and ustMin0)):   # son koşul: üst parçaların altında hiç taşıyıcı çizilmemiş
                ustMin = [metre(o["t"].get("min_height")) for o in icp if (metre(o["t"].get("min_height")) or 0) >= 3]
                tepe = [metre(o["t"].get("height")) for o in icp]
                bilinen = [x for x in tepe if x is not None]
                if ustMin and Hb: hg, sg = min(min(ustMin), Hb), "etiket"   # üst parçaların başladığı yüksekliğe kadar gövde
                elif Hb and bilinen and len(bilinen) == len(tepe) and (max(bilinen) > Hb + 0.5 or max(bilinen) < Hb - 0.5): hg, sg = Hb, "etiket"   # etiket gövdenin kendi yüksekliği
                elif kat: hg, sg = kat * KAT, "kat"
                elif ustMin: hg, sg = min(ustMin), "etiket"
                elif Hb: hg, sg = 0.6 * Hb, "varsayim"
                else: hg, sg = varsayilanYukseklik(t) * 0.8, "varsayim"
                govdeler.append(dict(b, govde=(hg, sg)))
        if govdeler: notlar.append("OSM'deki 3B parçalar tabanın tamamını örtmüyor; eksik kalan yer bina çizimiyle dolduruldu")
        secilen = parcalar + bos + havada + govdeler; kaynak = "parca"
    elif ana is not None and ana["bina"]:
        secilen = [ana]; kaynak = "bina"
    elif binalar:
        secilen = binalar; kaynak = "binalar"
    else:
        secilen = [dict(id=v["osm"], t=anaT, O=anaHalka, I=[], parca=False, bina=False)]; kaynak = "cizim"
    anaYuk = metre(anaT.get("height")) or metre(anaT.get("building:height"))
    wdYuk = wd.get(anaT.get("wikidata") or "", None)
    # ---------- prizmalar (dünya koordinatında)
    priz = []; yk = dict(etiket=0, kat=0, wikidata=0, varsayim=0)
    tekli = len(secilen) == 1
    for o in secilen:
        t = o["t"]; h = metre(t.get("height")) or metre(t.get("building:height")); a = metre(t.get("min_height"))
        if a is None:
            ml = sayi(t.get("building:min_level")); a = ml * KAT if ml else 0.0
        rh = metre(t.get("roof:height")); kat = sayi(t.get("building:levels")); src = "etiket"
        if o.get("govde"): h, src = o["govde"]; a = 0.0; rh = 0.0; t = dict(t, **{"roof:shape": "flat"})
        elif tekli and h and wdYuk and h > 1.6 * wdYuk and h > 30:
            notlar.append("OSM yükseklik etiketi (%.0f m) Wikidata ile (%.0f m) çelişiyor; Wikidata değeri alındı" % (h, wdYuk)); h = wdYuk; src = "wikidata"
        if tekli and h and not o.get("govde") and src == "etiket":
            R0 = max(o["O"], key=alan); _, bw, bd, _ = enKucukKutu(R0); kule = t.get("man_made") in ("tower", "communications_tower", "chimney", "obelisk", "mast") or t.get("tower:type") \
                or t.get("building") in ("tower", "minaret", "bell_tower", "chimney", "obelisk", "campanile") or anaT.get("man_made") in ("tower", "obelisk")
            if h > 4.5 * max(bw, bd) and not kule and not (wdYuk and h < 1.6 * wdYuk):
                notlar.append("OSM yükseklik etiketi (%.0f m) %.0f m'lik tabana göre tutarsız göründüğü için kullanılmadı" % (h, max(bw, bd))); h = None
        if h is None:
            if tekli and anaYuk and not any("tutarsız" in n for n in notlar): h = anaYuk
            elif tekli and wdYuk: h = wdYuk; src = "wikidata"
            elif kat: h = kat * KAT + (rh or (sayi(t.get("roof:levels")) or 0) * 3.0); src = "kat"   # kat sayısı zeminden sayılır (min_level dahil)
            elif o["parca"] and anaYuk: h = anaYuk; src = "etiket"
            else: h = a + (varsayilanYukseklik(anaT if tekli else t) if tekli else 8); src = "varsayim"
        if tekli and src == "kat" and (kat or 0) <= 2 and not o.get("govde"):
            _, bw1, bd1, _ = enKucukKutu(max(o["O"], key=alan)); vy = varsayilanYukseklik(anaT)
            if max(bw1, bd1) > 30 and h < vy:
                notlar.append("Kat sayısı etiketi (%d kat) anıtsal yapı için düşük kaldığından tür varsayımı kullanıldı" % kat); h = a + vy; src = "varsayim"
        if h <= a + 0.2: continue
        sek = (t.get("roof:shape") or "flat").lower()
        duvar = renk(t.get("building:colour")) or renk(t.get("colour")) or MALZ.get((t.get("building:material") or "").lower()) or renk(anaT.get("building:colour")) or MALZ.get((anaT.get("building:material") or "").lower()) or varsayilanRenk(anaT)
        cati = renk(t.get("roof:colour")) or MALZ.get((t.get("roof:material") or "").lower())
        if cati is None: cati = 0x8b989c if sek in ("dome", "onion") else (koyu(duvar, 0.86) if sek == "flat" else (renk(anaT.get("roof:colour")) or 0x9a5a48))
        btur = (t.get("building") or anaT.get("building") or "").lower()
        pencere = bool((kat or (sayi(anaT.get("building:levels")) if tekli else None) or 0) >= 2 and (h - a) >= 6 and btur in PENCERELI
                       and anaT.get("amenity") != "place_of_worship" and sek in ("flat", "gabled", "hipped", "mansard", "half-hipped", "gambrel"))
        for r in o["O"]:
            if alan(r) < 0.4: continue
            icler = [q for q in o["I"] if icinde(merkez(q), r)]
            priz.append(dict(dis=r, ic=icler, a=a, h=h, sek=sek, rh=rh, c=duvar, k=cati, w=pencere, yon=t.get("roof:direction"), ori=t.get("roof:orientation"), src=src))
            yk[src] += 1
    if not priz: return None, "çizilecek prizma yok"
    if not any(q["a"] < 3 for q in priz): return None, "OSM'de yalnızca havada duran üst bölüm çizilmiş"
    if v.get("_dz", {}).get("ayak"):   # elle işaretli: zemindeki ayak tabanlarından ilk kata basamaklı eğik ayak (tahmin)
        ust = [q for q in priz if q["a"] >= 3]
        if ust:
            y1 = min(q["a"] for q in ust); kat1 = max([q for q in ust if q["a"] < y1 + 1], key=lambda q: alan(q["dis"]))
            C = merkez(kat1["dis"]); yarim = max(max(abs(p[0] - C[0]), abs(p[1] - C[1])) for p in kat1["dis"]) * 0.72; ek = []
            for q in list(priz):
                if q["a"] < 3 and q["h"] < y1 and alan(q["dis"]) > 100:
                    c0 = merkez(q["dis"]); u = max(1e-6, math.hypot(c0[0] - C[0], c0[1] - C[1])); pr = math.sqrt(alan(q["dis"])) / 2
                    hedef = max(0.0, min(u, yarim * math.sqrt(2) - pr)); dx = (C[0] - c0[0]) / u * (u - hedef); dz = (C[1] - c0[1]) / u * (u - hedef)
                    y0 = q["h"]; N = 12
                    for i in range(N):
                        f = (i + 0.5) / N
                        ek.append(dict(q, dis=[(p[0] + dx * f, p[1] + dz * f) for p in q["dis"]], ic=[], a=y0 + (y1 - y0) * i / N, h=y0 + (y1 - y0) * (i + 1) / N, sek="flat", rh=0.0, w=False, src="varsayim"))
            priz += ek
            if ek: notlar.append("%.0f m'nin altındaki ayaklar OSM'de çizilmemiş; ayak tabanlarından ilk kata uzanan eğik ayaklar tahminle eklendi" % y1)
    # ---------- model çerçevesi: uzun kenar x boyunca, sol alt köşe (0,0)
    tum = [p for q in priz for p in q["dis"]]
    th, w, d, _ = enKucukKutu(tum)
    if w < d: th += math.pi / 2
    c, s = math.cos(-th), math.sin(-th); R = lambda p: (p[0] * c - p[1] * s, p[0] * s + p[1] * c)
    tum2 = [R(p) for p in tum]; x0 = min(p[0] for p in tum2); z0 = min(p[1] for p in tum2)
    T = lambda p: (R(p)[0] - x0, R(p)[1] - z0)
    W = max(p[0] for p in tum2) - x0; D = max(p[1] for p in tum2) - z0; H = max(q["h"] for q in priz)
    if max(W, D) > 760: return None, "çok büyük: %.0f × %.0f m" % (W, D)
    if kaynak == "cizim" and max(W, D) > 120: return None, "yalnızca alan çizimi var, içinde bina yok (%.0f × %.0f m)" % (W, D)
    P = []
    for q in priz:
        dis = [T(p) for p in q["dis"]]; icl = [[T(p) for p in r] for r in q["ic"]]
        eps = 0.15 if alan(dis) < 400 else 0.3
        dis = sade(dis, eps); icl = [sade(r, eps) for r in icl]
        sek = q["sek"]; rh = q["rh"]; yuk = q["h"] - q["a"]
        if sek == "flat" or sek == "none": sek = "flat"; rh = 0.0
        else:
            if rh is None:
                ir = icYaricap(dis, icl)
                rh = {"dome": ir, "onion": 1.6 * ir, "pyramidal": ir, "cone": ir, "round": 0.5 * ir}.get(sek, 0.6 * ir)
                rh = min(rh, yuk * (0.6 if sek in ("gabled", "hipped", "mansard", "half-hipped", "gambrel", "skillion", "round") else 1.0))
            rh = max(0.0, min(rh, yuk))
        e = dict(g=[[round(x, 1), round(z, 1)] for x, z in dis], h=round(q["h"], 1), c=q["c"], k=q["k"])
        if icl: e["i"] = [[[round(x, 1), round(z, 1)] for x, z in r] for r in icl]
        if q["a"] > 0.05: e["a"] = round(q["a"], 1)
        if sek != "flat" and rh > 0.3:
            e["s"] = sek; e["r"] = round(rh, 1)
            if sek in ("gabled", "round", "skillion", "half-hipped", "gambrel", "saltbox"):
                t2, w2, d2, mc = enKucukKutu(dis)
                ux, uz = math.cos(t2), math.sin(t2); hw = d2 / 2
                if w2 < d2: ux, uz = -uz, ux; hw = w2 / 2
                if q["ori"] == "across": ux, uz = -uz, ux; hw = max(w2, d2) / 2
                if sek == "skillion":
                    yon = q["yon"]; brg = sayi(yon)
                    if brg is None and yon: brg = {"N": 0, "NNE": 22.5, "NE": 45, "ENE": 67.5, "E": 90, "ESE": 112.5, "SE": 135, "SSE": 157.5, "S": 180, "SSW": 202.5, "SW": 225, "WSW": 247.5, "W": 270, "WNW": 292.5, "NW": 315, "NNW": 337.5}.get(str(yon).upper())
                    if brg is not None:
                        vx, vz = math.sin(math.radians(brg)), math.cos(math.radians(brg)); ux, uz = vx * c - vz * s, vx * s + vz * c
                    else: ux, uz = -uz, ux
                    pr = [(p[0] - mc[0]) * ux + (p[1] - mc[1]) * uz for p in dis]; hw = max(1e-3, (max(pr) - min(pr)) / 2)
                e["ax"] = [round(mc[0], 1), round(mc[1], 1), round(ux, 3), round(uz, 3), round(max(hw, 0.5), 1)]
        if q["w"]: e["w"] = 1
        e["_al"] = alan(dis); P.append(e)
    P.sort(key=lambda e: (e.get("a", 0), -e["_al"]))
    for e in P: del e["_al"]
    hucre = (W + 30) * (D + 30) * (H + 3)
    if hucre > 60e6: return None, "ızgara çok büyük: %.0f × %.0f × %.0f m" % (W, D, H)
    tahmin = yk["kat"] + yk["varsayim"]
    if kaynak == "cizim" and tahmin: return None, "OSM'de bina çizimi ve yükseklik yok, yalnızca alan sınırı var"
    if kaynak == "parca" and tahmin == 0 and not v.get("_dz", {}).get("ayak"): rozet = "A"
    elif tahmin == 0: rozet = "B"
    else: rozet = "C"
    if kaynak == "parca" and tahmin: notlar.append("%d parçadan %d tanesinin yüksekliği etiketsiz; kat sayısından ya da varsayımla alındı" % (len(P), tahmin))
    if kaynak != "parca":
        s0 = priz[0]["src"]
        if kaynak == "cizim": notlar.append("OSM'de yalnızca taban sınırı ve yükseklik var; gövde biçimi bilinmediği için blok olarak gösterildi")
        elif kaynak == "bina": notlar.append("OSM'de 3B parça yok: taban çizimi tek gövde olarak yükseltildi")
        else: notlar.append("OSM'de 3B parça yok: alandaki %d bina ayrı ayrı yükseltildi" % len(P))
        if s0 == "wikidata": notlar.append("Yükseklik Wikidata'dan (%.0f m); en yüksek nokta olabilir, gövde boyunca uygulandı" % H)
        elif s0 == "kat": notlar.append("Yükseklik kat sayısından hesaplandı (kat başına 3,2 m)")
        elif s0 == "varsayim": notlar.append("Yükseklik verisi yok: %.0f m varsayıldı" % H)
    zemin = "grass" if (anaT.get("historic") in ("castle", "fort", "archaeological_site", "ruins", "monument", "memorial") or anaT.get("leisure") == "park") else "pave"
    return dict(id=v["id"], ad=v["ad"], ulke=v["ulke"], kod=v["kod"], kita=v["kita"], osm=(ana["id"] if ana else v["osm"]), wd=anaT.get("wikidata"),
                isim=v.get("isim") or anaT.get("name") or "", w=round(W, 1), d=round(D, 1), h=round(H, 1), kaynak=kaynak, rozet=rozet, yk=yk, nokta=(not v.get("geo")),
                notlar=notlar, zemin=zemin, n=len(P), p=P), None

def main():
    os.makedirs(CIKTI, exist_ok=True)
    S = json.load(open(os.path.join(KOK, "cache/secim.json")))
    wdf = os.path.join(KOK, "cache/wd.json"); wd = json.load(open(wdf)) if os.path.exists(wdf) else {}
    sadece = [a for a in sys.argv[1:] if not a.startswith("-")]
    dzf = os.path.join(KOK, "duzelt.json"); DZ = json.load(open(dzf)) if os.path.exists(dzf) else {}
    dizin = {}; ist = dict(A=0, B=0, C=0, E=0); sorun = []
    for k, v in S.items():
        if sadece and k not in sadece: continue
        el = DZ.get(k, {}).get("elle")
        if el:   # elle modellenen yapı (docs/elle.js): veri dosyası üretilmez, dizine yüksekliğiyle girer
            ist["E"] += 1
            dizin.setdefault(v["kod"], dict(kod=v["kod"], ad=v["ulke"], kita=v["kita"], y=[]))["y"].append(dict(id=k, ad=v["ad"], h=el["h"], r="E")); continue
        if "yok" in v: sorun.append((k, v["yok"])); continue
        f = os.path.join(KOK, "cache/ovp", k + ".json")
        if not os.path.exists(f): sorun.append((k, "parça verisi çekilmedi" + (" (çok büyük alan %d × %d m)" % (v["w"], v["d"]) if max(v["w"], v["d"]) > 900 else ""))); continue
        v["_dz"] = DZ.get(k, {})
        try: m, neden = kur(v, json.load(open(f)), wd)
        except Exception as ex: m, neden = None, "hata: " + repr(ex)[:80]
        if m is None: sorun.append((k, neden)); continue
        json.dump(m, open(os.path.join(CIKTI, k + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
        ist[m["rozet"]] += 1
        dizin.setdefault(v["kod"], dict(kod=v["kod"], ad=v["ulke"], kita=v["kita"], y=[]))["y"].append(dict(id=k, ad=v["ad"], h=round(m["h"]), r=m["rozet"]))
        if "-v" in sys.argv: print("%-34s %-7s %s %3d prizma  %5.0f × %-5.0f × %-5.0f %s" % (k[:34], m["kaynak"], m["rozet"], m["n"], m["w"], m["d"], m["h"], "; ".join(m["notlar"])[:70]))
    if not sadece:
        uretilen = {y["id"] for u in dizin.values() for y in u["y"] if y["r"] != "E"}
        for f in os.listdir(CIKTI):   # artık üretilmeyen eski dosyaları sil
            if f.endswith(".json") and f[:-5] not in uretilen: os.remove(os.path.join(CIKTI, f))
        sira = ["Avrupa", "Asya", "Afrika", "Kuzey Amerika", "Güney Amerika", "Okyanusya"]
        L = sorted(dizin.values(), key=lambda u: (sira.index(u["kita"]), slug(u["ad"])))
        open(os.path.join(CIKTI, "dizin.js"), "w", encoding="utf-8").write("const DIZIN = " + json.dumps(L, ensure_ascii=False, separators=(",", ":")) + ";\n")
        json.dump(sorun, open(os.path.join(KOK, "cache/sorun.json"), "w"), ensure_ascii=False, indent=0)
        ulkeler = {v["kod"] for v in S.values()}; eksikUlke = sorted(ulkeler - set(dizin))
        print("model:", sum(ist.values()), ist, "| ülke:", len(dizin), "/", len(ulkeler), "| sorunlu:", len(sorun), "| modelsiz ülke:", eksikUlke)
    for k, n in sorun:
        if "-s" in sys.argv or sadece: print("  SORUN %-36s %s" % (k, n))
if __name__ == "__main__": main()
