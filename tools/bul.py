# 1. adım: her yapıyı Nominatim'de ara, ham sonucu önbelleğe yaz (saniyede en çok 1 istek)
import json, os, sys, time, urllib.parse
from ortak import *
Y = yerler(); print(len(Y), "yapı,", len({y["kod"] for y in Y}), "ülke"); sys.stdout.flush()
ids = [y["id"] for y in Y]; assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
n = 0
for y in Y:
    f = os.path.join(KOK, "cache/nom", y["id"] + ".json")
    if os.path.exists(f): continue
    q = urllib.parse.urlencode({"format": "jsonv2", "q": y["sorgu"], "limit": 6, "polygon_geojson": 1, "extratags": 1, "addressdetails": 1, "namedetails": 0, "accept-language": "en"})
    for dene in range(4):
        try:
            r = json.loads(getir("https://nominatim.openstreetmap.org/search?" + q)); break
        except Exception as e:
            r = None; time.sleep(5 * (dene + 1))
    if r is None: print("HATA", y["id"]); sys.stdout.flush(); continue
    json.dump(r, open(f, "w")); n += 1
    if n % 25 == 0: print(n, "istek bitti, son:", y["id"]); sys.stdout.flush()
    time.sleep(1.15)
print("bitti", n)
