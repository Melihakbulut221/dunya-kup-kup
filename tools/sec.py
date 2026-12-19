# 2. adım: Nominatim sonuçlarından en uygun OSM nesnesini seç; elle düzeltmeler duzelt.json'dan
import json, math, os, sys
from ortak import *
IYI = {"building", "tourism", "historic", "amenity", "man_made", "leisure", "railway", "office", "shop", "craft"}
KOTU = {"boundary", "highway", "landuse", "place", "waterway", "natural"}
def noktalar(g):
    t = g.get("type")
    if t == "Point": return [g["coordinates"]]
    if t == "LineString": return g["coordinates"]
    if t == "Polygon": return [p for r in g["coordinates"] for p in r]
    if t == "MultiPolygon": return [p for poly in g["coordinates"] for r in poly for p in r]
    if t == "MultiLineString": return [p for r in g["coordinates"] for p in r]
    return []
def boyut(g):
    P = noktalar(g)
    if not P: return 0, 0
    la = sum(p[1] for p in P) / len(P); kx = 111320 * math.cos(math.radians(la))
    return (max(p[0] for p in P) - min(p[0] for p in P)) * kx, (max(p[1] for p in P) - min(p[1] for p in P)) * 110574
def puan(y, r, i):
    kabul = {"ps": {"ps", "il"}}.get(y["kod"].lower(), {y["kod"].lower()})
    cc = (r.get("address") or {}).get("country_code"); g = r.get("geojson") or {}
    poly = g.get("type") in ("Polygon", "MultiPolygon"); w, d = boyut(g)
    s = -3 * i
    if cc in kabul: s += 100
    if poly: s += 40
    if r.get("category") in IYI: s += 6
    if r.get("category") in KOTU: s -= 30
    if poly and max(w, d) > 800: s -= 35
    if poly and max(w, d) < 4: s -= 15
    return s
KOTU_NOKTA_KAT = {"highway", "shop", "railway", "public_transport", "boundary", "place", "landuse", "natural", "waterway", "emergency", "information"}
KOTU_NOKTA_TUR = {"apartment", "guest_house", "hostel", "bicycle_rental", "bus_stop", "board", "information", "gift", "parking", "restaurant", "cafe", "company",
                  "fast_food", "bar", "pub", "atm", "bank", "taxi", "bicycle_parking", "toilets", "guidepost", "map"}
def uygun(y, r):
    kabul = {"ps": {"ps", "il"}, "xk": {"xk", "rs"}}.get(y["kod"].lower(), {y["kod"].lower()})
    if (r.get("address") or {}).get("country_code") not in kabul: return False
    g = r.get("geojson") or {}
    if g.get("type") in ("Polygon", "MultiPolygon"):
        w, d = boyut(g); return r.get("category") not in ("boundary", "place", "landuse", "natural", "highway", "waterway", "water") and 7 <= max(w, d) <= 760
    return r.get("category") not in KOTU_NOKTA_KAT and r.get("type") not in KOTU_NOKTA_TUR
def main():
    Y = yerler(); D = {}
    df = os.path.join(KOK, "duzelt.json"); duzelt = json.load(open(df)) if os.path.exists(df) else {}
    wf = os.path.join(KOK, "cache/wdyer.json"); WY = json.load(open(wf)) if os.path.exists(wf) else {}
    eksik = 0
    for y in Y:
        R = []; var = False
        for kl in ("nom", "nom2", "nom3"):
            f = os.path.join(KOK, "cache", kl, y["id"] + ".json")
            if os.path.exists(f): var = True; R += json.load(open(f))
        if not var: eksik += 1; continue
        if y["id"] in duzelt and duzelt[y["id"]].get("atla"): D[y["id"]] = dict(y, yok="atlandı: " + duzelt[y["id"]]["atla"]); continue
        gor = set(); R = [r for r in R if not ((r["osm_type"], r["osm_id"]) in gor or gor.add((r["osm_type"], r["osm_id"])))]
        zorla = (duzelt.get(y["id"]) or {}).get("osm")
        f3 = os.path.join(KOK, "cache/nom3", y["id"] + ".json")
        if (duzelt.get(y["id"]) or {}).get("nomyok"): R = []
        elif zorla: R = [r for r in R if r["osm_type"] + "/" + str(r["osm_id"]) == zorla]
        else:
            R3 = [r for r in (json.load(open(f3)) if os.path.exists(f3) else []) if uygun(y, r)]
            R = R3 if R3 else ([] if os.path.exists(f3) else [r for r in R if uygun(y, r)])   # elle yazılmış sorgu varsa yalnız onun sonucu
        if R:
            r = max(enumerate(R), key=lambda ir: puan(y, ir[1], min(ir[0], 5)))[1]
            g = r.get("geojson") or {}; w, d = boyut(g)
            D[y["id"]] = dict(y, osm=r["osm_type"] + "/" + str(r["osm_id"]), kat=r.get("category"), tur=r.get("type"), isim=r.get("name") or "",
                              gorunen=r.get("display_name", "")[:110], lat=float(r["lat"]), lon=float(r["lon"]), w=round(w), d=round(d),
                              poly=g.get("type") in ("Polygon", "MultiPolygon"), ulkeTamam=True,
                              etiket=r.get("extratags") or {}, geo=g if g.get("type") in ("Polygon", "MultiPolygon") else None)
        elif WY.get(y["id"]):
            w = WY[y["id"]]
            D[y["id"]] = dict(y, osm="node/0", kat="wikidata", tur=w["q"], isim=w.get("ad") or "", gorunen="Wikidata " + w["q"] + " " + (w.get("ad") or ""), lat=w["lat"], lon=w["lon"],
                              w=0, d=0, poly=False, ulkeTamam=True, etiket={"wikidata": w["q"]}, geo=None, wdyer=True)
        else: D[y["id"]] = dict(y, yok="bulunamadı")
    json.dump(D, open(os.path.join(KOK, "cache/secim.json"), "w"))
    yok = sum(1 for v in D.values() if "yok" in v); nok = sum(1 for v in D.values() if "yok" not in v and not v["poly"])
    print(len(D), "seçildi,", eksik, "henüz aranmadı | çokgen:", len(D) - yok - nok, "nokta:", nok, "yok:", yok)
    for k, v in D.items():
        if "yok" in v:
            if "-q" not in sys.argv: print("  YOK   %-34s %s" % (k, v["yok"]))
            continue
        bay = ("" if v["poly"] else " NOKTA")
        if "-v" in sys.argv or (bay and "-q" not in sys.argv): print("  %-36s %-22s %-10s/%-14s %4dx%-4d h=%-6s%s | %s" % (k[:36], v["osm"], (v["kat"] or "")[:10], (v["tur"] or "")[:14], v["w"], v["d"], v["etiket"].get("height", "-"), bay, v["gorunen"][:60]))
if __name__ == "__main__": main()
