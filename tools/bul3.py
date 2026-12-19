# 1d. adım: elle yazılmış alternatif sorgular (ek_sorgu.txt: "id = sorgu | sorgu2 ...") → cache/nom3
import json, os, sys, time, urllib.parse
from ortak import *
Y = {y["id"]: y for y in yerler()}; os.makedirs(os.path.join(KOK, "cache/nom3"), exist_ok=True)
CC = {"PS": "ps,il", "XK": "xk,rs"}; n = 0
for satir in open(os.path.join(KOK, "ek_sorgu.txt"), encoding="utf-8"):
    if "=" not in satir or satir.startswith("#"): continue
    k, q = [x.strip() for x in satir.split("=", 1)]
    if k not in Y: print("bilinmeyen id:", k); continue
    f = os.path.join(KOK, "cache/nom3", k + ".json"); izf = f + ".q"
    if os.path.exists(f) and os.path.exists(izf) and open(izf).read() == q: continue
    R = []
    for s in [x.strip() for x in q.split("|")]:
        p = urllib.parse.urlencode({"format": "jsonv2", "q": s, "limit": 8, "polygon_geojson": 1, "extratags": 1, "addressdetails": 1, "accept-language": "en",
                                    "countrycodes": CC.get(Y[k]["kod"], Y[k]["kod"].lower())})
        for dene in range(4):
            try: r = json.loads(getir("https://nominatim.openstreetmap.org/search?" + p)); break
            except Exception: r = None; time.sleep(5 * (dene + 1))
        time.sleep(1.15); R += r or []
    json.dump(R, open(f, "w")); open(izf, "w").write(q); n += 1
    print("%-40s %d sonuç  %s" % (k[:40], len(R), "; ".join("%s/%s %s" % (r["osm_type"][0], r["category"], (r.get("name") or "")[:22]) for r in R[:3]))); sys.stdout.flush()
print("bitti", n)
