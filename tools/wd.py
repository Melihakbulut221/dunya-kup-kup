# Wikidata'dan yükseklik (P2048) çek: cache/wd.json  { "Q…": metre }
import json, os, sys, time, glob
from ortak import *
BIRIM = {"Q11573": 1.0, "Q3710": 0.3048, "Q174728": 0.01, "Q828224": 1000.0, "Q218593": 0.0254, "Q482798": 0.9144}
def main():
    S = json.load(open(os.path.join(KOK, "cache/secim.json")))
    f = os.path.join(KOK, "cache/wd.json"); W = json.load(open(f)) if os.path.exists(f) else {}
    ids = set()
    for k, v in S.items():
        q = (v.get("etiket") or {}).get("wikidata")
        if q: ids.add(q)
        o = os.path.join(KOK, "cache/ovp", k + ".json")
        if os.path.exists(o) and "osm" in v:
            t, i = v["osm"].split("/")
            for el in json.load(open(o)):
                if el["type"] == t and str(el["id"]) == i and el.get("tags", {}).get("wikidata"): ids.add(el["tags"]["wikidata"])
    ids = sorted(q for q in ids if q.startswith("Q") and q not in W)
    print(len(ids), "kimlik sorulacak")
    for a in range(0, len(ids), 50):
        g = ids[a:a + 50]
        r = json.loads(getir("https://www.wikidata.org/w/api.php?action=wbgetentities&props=claims&format=json&ids=" + "|".join(g), None, 60))
        for q in g:
            h = None
            for c in r.get("entities", {}).get(q, {}).get("claims", {}).get("P2048", []):
                try:
                    dv = c["mainsnak"]["datavalue"]["value"]; u = dv["unit"].rsplit("/", 1)[-1]
                    if u in BIRIM and c.get("rank") != "deprecated":
                        x = abs(float(dv["amount"])) * BIRIM[u]
                        if 1 < x < 1000 and (h is None or c.get("rank") == "preferred"): h = round(x, 1)
                except Exception: pass
            W[q] = h
        json.dump(W, open(f, "w")); time.sleep(1)
    print("yüksekliği olan:", sum(1 for x in W.values() if x), "/", len(W))
if __name__ == "__main__": main()
