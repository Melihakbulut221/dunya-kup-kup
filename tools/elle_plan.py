# Elle modellenen yapılar için OSM planını model çerçevesine çevirir (docs/elle_plan.js).
# Çerçeve saf döndürmedir (ayna yok): x ve z metre, y yukarı; görüntüleyici küçük z tarafından bakar.
import json, math, os, sys
from ortak import KOK
import donustur as d

def yukle(k):
    v = json.load(open(os.path.join(KOK, "cache", "secim.json")))[k]
    E = json.load(open(os.path.join(KOK, "cache", "ovp", k + ".json")))
    P0 = d.noktalar(v["geo"])
    la = sum(p[1] for p in P0) / len(P0); lo = sum(p[0] for p in P0) / len(P0); kx = 111320 * math.cos(math.radians(la)); ky = 110574
    M = lambda p: ((p[0] - lo) * kx, (p[1] - la) * ky)
    g = v["geo"]; polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
    ana = [[M(p) for p in poly[0][:-1]] for poly in polys]
    og = []
    for el in E:
        O, I = d.halkalar(el)
        for r in O: og.append(dict(id="%s/%s" % (el["type"], el["id"]), t=el.get("tags", {}), g=[M(p) for p in r[:-1]]))
    return v, ana, og, M

def cerceve(th, noktalar):
    c, s = math.cos(-th), math.sin(-th); R = lambda p: (p[0] * c - p[1] * s, p[0] * s + p[1] * c)
    x0 = min(R(p)[0] for p in noktalar); z0 = min(R(p)[1] for p in noktalar)
    return lambda p: (round(R(p)[0] - x0, 2), round(R(p)[1] - z0, 2))

def yon(T):   # çerçevede kuzeyin ve doğunun yönü (kontrol için)
    o = T((0, 0)); n = T((0, 100)); e = T((100, 0))
    return "kuzey=(%+.2f,%+.2f) doğu=(%+.2f,%+.2f)" % ((n[0] - o[0]) / 100, (n[1] - o[1]) / 100, (e[0] - o[0]) / 100, (e[1] - o[1]) / 100)

cikti = {}
# ---- Sidney Opera Binası: x = kuzey (liman ucu büyük x), küçük z = doğu
v, ana, og, SM = yukle("au-sidney-opera-binasi")
pod = max(ana, key=d.alan)
th, w, dd, _ = d.enKucukKutu(pod)
if w < dd: th += math.pi / 2
tum = [p for r in ana for p in r] + [p for o in og for p in o["g"]]
T = cerceve(th, tum)
if T((0, 100))[0] < T((0, 0))[0]: th += math.pi; T = cerceve(th, tum)   # kuzey +x olsun
print("sidney", yon(T), "podyum %.0f × %.0f" % (max(w, dd), min(w, dd)))
cikti["sidney"] = dict(podyum=[[T(p) for p in r] for r in ana],
                       parca=[dict(s=o["t"].get("roof:shape") or "", k=int(o["t"].get("layer") or 0), b=o["t"].get("building") or "", g=[T(p) for p in o["g"]]) for o in og if o["id"] != v["osm"]])
# çevredeki basamaklar (anıtsal merdiven) ve duvarlar: ayrı indirilen harita kesitinden
hf = os.path.join(KOK, "cache", "elle_sidney_harita.json")
if os.path.exists(hf):
    HE = json.load(open(hf))["elements"]; N = {e["id"]: (e["lon"], e["lat"]) for e in HE if e["type"] == "node"}
    Ms = SM
    bas = []
    for e in HE:
        t = e.get("tags") or {}
        if e["type"] == "way" and t.get("highway") == "steps":
            bas.append(dict(n=int(t.get("step_count") or 0), yon=t.get("incline") or "", g=[T(Ms(N[i])) for i in e["nodes"] if i in N]))
    cikti["sidney"]["basamak"] = bas
# ---- Özgürlük Heykeli: kaide karesine hizalı, heykelin baktığı güneydoğu küçük z
v, ana, og, _ = yukle("us-ozgurluk-heykeli")
kaide = next(o for o in og if o["id"] == "way/229651145")["g"]
a, b = kaide[0], kaide[1]; th = math.atan2(b[1] - a[1], b[0] - a[0])
tum = [p for r in ana for p in r] + [p for o in og for p in o["g"]]
en = None
for k in range(4):   # dört olası yönden, +z'si kuzeybatıya en yakın olanı seç
    T = cerceve(th + k * math.pi / 2, tum); o0 = T((0, 0)); nw = T((-70.7, 70.7)); sk = nw[1] - o0[1]
    if en is None or sk > en[0]: en = (sk, th + k * math.pi / 2)
T = cerceve(en[1], tum)
print("özgürlük", yon(T))
cikti["ozgurluk"] = dict(kale=[[T(p) for p in r] for r in ana],
                         parca=[dict(id=o["id"], h=d.metre(o["t"].get("height")), a=d.metre(o["t"].get("min_height")) or 0, ad=o["t"].get("name") or "", b=o["t"].get("building") or "", g=[T(p) for p in o["g"]]) for o in og])
# ---- Eyfel Kulesi: taban karesine hizalı, merkez (0,0); parçalar yükseklik etiketleriyle
v, ana, og, _ = yukle("fr-eyfel-kulesi")
kare = next(o for o in og if o["id"] == v["osm"])["g"]
th, w, dd, mc = d.enKucukKutu(kare)
c, s_ = math.cos(-th), math.sin(-th)
T = lambda p: (round((p[0] - mc[0]) * c - (p[1] - mc[1]) * s_, 2), round((p[0] - mc[0]) * s_ + (p[1] - mc[1]) * c, 2))
print("eyfel taban %.1f × %.1f" % (w, dd), "kuzey=(%+.2f,%+.2f)" % tuple((T((mc[0], mc[1] + 100))[i]) / 100 for i in (0, 1)))
cikti["eyfel"] = dict(parca=[dict(id=o["id"], ad=o["t"].get("name") or "", a=d.metre(o["t"].get("min_height")) or 0, h=d.metre(o["t"].get("height")), s=o["t"].get("roof:shape") or "", g=[T(p) for p in o["g"]])
                             for o in og if o["t"].get("building:part") or o["id"] == v["osm"]])
# ---- Kurtarıcı İsa: şapel (kaide) çizimine hizalı; heykelin baktığı yön (seyir terasının olduğu yan) küçük z
cf = os.path.join(KOK, "cache", "elle_cristo_harita.json")
if os.path.exists(cf):
    CE = json.load(open(cf))["elements"]; N = {e["id"]: (e["lon"], e["lat"]) for e in CE if e["type"] == "node"}
    la, lo = -22.9519173, -43.2104585; kx = 111320 * math.cos(math.radians(la)); ky = 110574   # OSM'deki heykel noktası (node/4919986733)
    M = lambda p: ((p[0] - lo) * kx, (p[1] - la) * ky)
    yol = {e["id"]: e for e in CE if e["type"] == "way"}
    hal = lambda i: [M(N[n]) for n in yol[i]["nodes"][:-1]]
    sapel = hal(105667349); teras = hal(141708228)
    th, w, dd, mc = d.enKucukKutu(sapel); tm = d.merkez(teras); en = None
    for k in range(4):   # küçük z terasın ağırlık merkezine baksın
        a = th + k * math.pi / 2; c, s_ = math.cos(-a), math.sin(-a)
        Tk = lambda p, c=c, s_=s_: (round((p[0] - mc[0]) * c - (p[1] - mc[1]) * s_, 2), round((p[0] - mc[0]) * s_ + (p[1] - mc[1]) * c, 2))
        if en is None or Tk(tm)[1] < en[0]: en = (Tk(tm)[1], Tk, a)
    T = en[1]
    print("cristo şapel %.1f × %.1f" % (w, dd), "ön yön (pusula) %.0f°" % ((math.degrees(math.atan2(*[-(T((100, 0))[1]) / 100, -(T((0, 100))[1]) / 100])) + 360) % 360), "heykel noktası", T((0, 0)))
    bas = [dict(g=[T(M(N[n])) for n in e["nodes"]], yon=(e.get("tags") or {}).get("incline") or "") for e in CE if e["type"] == "way" and (e.get("tags") or {}).get("highway") == "steps"]
    yap = [dict(h=d.metre(e["tags"].get("height")), ele=d.metre(e["tags"].get("ele")), ad=e["tags"].get("name") or "", g=[T(M(N[n])) for n in e["nodes"][:-1]]) for e in CE if e["type"] == "way" and (e.get("tags") or {}).get("building")]
    cikti["cristo"] = dict(sapel=[T(p) for p in sapel], teras=[T(p) for p in teras], nokta=T((0, 0)), basamak=bas, yapi=yap)
hedef = sys.argv[1] if len(sys.argv) > 1 else os.path.join(KOK, "..", "docs", "elle_plan.js")
open(hedef, "w", encoding="utf-8").write("// OpenStreetMap çizimlerinden üretildi (tools/elle_plan.py). © OpenStreetMap katkıcıları, ODbL.\nconst ELLE_PLAN = " + json.dumps(cikti, separators=(",", ":")) + ";\n")
print(hedef, os.path.getsize(hedef), "bayt")
