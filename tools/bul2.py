# 1b. adım: bulunamayan ya da yalnızca nokta bulunan yapılar için ikinci arama: yalnızca ad + ülke kısıtı
import json, os, sys, time, urllib.parse
from ortak import *
S = json.load(open(os.path.join(KOK, "cache/secim.json"))); os.makedirs(os.path.join(KOK, "cache/nom2"), exist_ok=True)
CC = {"PS": "ps,il", "XK": "xk,rs"}
hedef = [v for v in S.values() if "yok" in v or not v.get("poly") or max(v.get("w", 0), v.get("d", 0)) > 760]
print(len(hedef), "yapı yeniden aranacak"); sys.stdout.flush(); n = 0
for y in hedef:
    f = os.path.join(KOK, "cache/nom2", y["id"] + ".json")
    if os.path.exists(f): continue
    ad = y["sorgu"].split(",")[0].strip(); R = []
    for q in dict.fromkeys([ad, y["sorgu"]]):
        p = urllib.parse.urlencode({"format": "jsonv2", "q": q, "limit": 8, "polygon_geojson": 1, "extratags": 1, "addressdetails": 1, "accept-language": "en",
                                    "countrycodes": CC.get(y["kod"], y["kod"].lower())})
        for dene in range(4):
            try: r = json.loads(getir("https://nominatim.openstreetmap.org/search?" + p)); break
            except Exception: r = None; time.sleep(5 * (dene + 1))
        time.sleep(1.15)
        if r: R = r; break
    json.dump(R, open(f, "w")); n += 1
    if n % 20 == 0: print(n, "bitti, son:", y["id"]); sys.stdout.flush()
print("bitti", n)
