# 3. adım: her yapının çevresindeki bina ve 3B parça verisini OSM harita API'sinden çek
# (Overpass sunucuları dolu olduğu için api.openstreetmap.org/api/0.6/map kullanılıyor; çıktı Overpass "out geom" biçimine çevrilir)
import json, math, os, sys, time, urllib.error
from ortak import *
from sec import noktalar
API = "https://api.openstreetmap.org/api/0.6/"
def kutu(v, pay=15):
    P = noktalar(v["geo"]) if v.get("geo") else [[v["lon"], v["lat"]]]
    if not v.get("geo"): pay = 90 if v.get("wdyer") else 45
    la = sum(p[1] for p in P) / len(P); dy = pay / 110574; dx = pay / (111320 * math.cos(math.radians(la)))
    return (min(p[1] for p in P) - dy, min(p[0] for p in P) - dx, max(p[1] for p in P) + dy, max(p[0] for p in P) + dx)
def harita(s, w, n, e, derin=0):
    try:
        return json.loads(getir(API + "map.json?bbox=%.6f,%.6f,%.6f,%.6f" % (w, s, e, n), None, 90))["elements"]
    except urllib.error.HTTPError as ex:
        if ex.code in (400, 413) and derin < 3:   # çok fazla düğüm: dörde böl
            ms, mw = (s + n) / 2, (w + e) / 2; out = {}
            for b in ((s, w, ms, mw), (s, mw, ms, e), (ms, w, n, mw), (ms, mw, n, e)):
                time.sleep(1)
                for el in harita(*b, derin=derin + 1): out[(el["type"], el["id"])] = el
            return list(out.values())
        raise
def cevir(E, ana=None):
    N = {el["id"]: el for el in E if el["type"] == "node"}; W = {el["id"]: el for el in E if el["type"] == "way"}; out = []
    def geo(w): return [{"lat": N[i]["lat"], "lon": N[i]["lon"]} for i in w.get("nodes", []) if i in N]
    def ilgili(el):
        t = el.get("tags", {})
        return t.get("building", "no") != "no" or t.get("building:part", "no") != "no" or (ana and (el["type"], str(el["id"])) == ana)
    for el in E:
        if el["type"] == "way" and ilgili(el):
            g = geo(el)
            if len(g) == len(el.get("nodes", [])) and len(g) > 1: out.append(dict(type="way", id=el["id"], tags=el.get("tags", {}), geometry=g))
        elif el["type"] == "relation" and ilgili(el):
            M = []
            for m in el.get("members", []):
                if m["type"] == "way" and m["ref"] in W:
                    g = geo(W[m["ref"]])
                    if len(g) > 1: M.append(dict(type="way", ref=m["ref"], role=m.get("role", ""), geometry=g))
            if M: out.append(dict(type="relation", id=el["id"], tags=el.get("tags", {}), members=M))
    return out
def main():
    D = json.load(open(os.path.join(KOK, "cache/secim.json")))
    os.makedirs(os.path.join(KOK, "cache/ovp"), exist_ok=True)
    hedef = [k for k, v in D.items() if "yok" not in v and max(v["w"], v["d"]) <= 900 and not os.path.exists(os.path.join(KOK, "cache/ovp", k + ".json"))]
    print(len(hedef), "yapı çekilecek"); sys.stdout.flush()
    for n_, k in enumerate(hedef):
        v = D[k]; t, i = v["osm"].split("/")
        for dene in range(4):
            try:
                E = harita(*kutu(v)); out = cevir(E, (t, i))
                if t == "relation":   # ana ilişkinin tüm üyeleri kutuda olmayabilir: tamamını ayrıca al
                    time.sleep(1)
                    tam = cevir(json.loads(getir(API + "relation/%s/full.json" % i, None, 90))["elements"], (t, i))
                    tam = [el for el in tam if el["type"] == "relation" and str(el["id"]) == i]
                    out = [el for el in out if not (el["type"] == "relation" and str(el["id"]) == i)] + tam
                json.dump(out, open(os.path.join(KOK, "cache/ovp", k + ".json"), "w"))
                izf = os.path.join(KOK, "cache/ovp_iz.json"); I = json.load(open(izf)) if os.path.exists(izf) else {}
                I[k] = v.get("osm", "") + "@%.5f,%.5f" % (v.get("lat", 0), v.get("lon", 0)); json.dump(I, open(izf, "w")); break
            except Exception as ex:
                print("   yeniden dene:", k, str(ex)[:70]); sys.stdout.flush(); time.sleep(5 + 10 * dene)
        else: print("HATA", k)
        if (n_ + 1) % 20 == 0: print("%d/%d  son: %s (%d öğe)" % (n_ + 1, len(hedef), k, len(out))); sys.stdout.flush()
        time.sleep(1.1)
    print("bitti")
if __name__ == "__main__": main()
