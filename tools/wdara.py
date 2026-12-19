# 1c. adım: hâlâ bulunamayanları Wikidata'da ara: konum (P625), ülke (P17), yükseklik (P2048) → cache/wdyer.json
import json, os, sys, time, urllib.parse
from ortak import *
WD = "https://www.wikidata.org/w/api.php?format=json&"
_getir = getir
def getir(url, data=None, timeout=60):
    for dene in range(6):
        try: return _getir(url, data, timeout)
        except Exception as ex:
            if "429" not in str(ex) or dene == 5: raise
            time.sleep(20 * (dene + 1))
def main():
    S = json.load(open(os.path.join(KOK, "cache/secim.json")))
    f = os.path.join(KOK, "cache/wdyer.json"); W = json.load(open(f)) if os.path.exists(f) else {}
    cf = os.path.join(KOK, "cache/wdulke.json")
    if not os.path.exists(cf):
        q = "SELECT ?c ?iso WHERE { ?c wdt:P297 ?iso }"
        r = json.loads(getir("https://query.wikidata.org/sparql?format=json&query=" + urllib.parse.quote(q), None, 60))
        json.dump({b["c"]["value"].rsplit("/", 1)[-1]: b["iso"]["value"] for b in r["results"]["bindings"]}, open(cf, "w"))
    ULKE = json.load(open(cf)); ULKE["Q1246"] = "XK"; ULKE["Q219060"] = "PS"; ULKE["Q865"] = "TW"; ULKE["Q237"] = "VA"
    hedef = [v for v in S.values() if "yok" in v and not v["yok"].startswith("atlandı") and v["id"] not in W]
    print(len(hedef), "yapı Wikidata'da aranacak"); sys.stdout.flush()
    for y in hedef:
        ad = y["sorgu"].split(",")[0].strip(); sonuc = None
        try:
            r = json.loads(getir(WD + urllib.parse.urlencode({"action": "query", "list": "search", "srsearch": ad, "srnamespace": 0, "srlimit": 5}), None, 60))
            ids = [h["title"] for h in r["query"]["search"]]; time.sleep(2.5)
            if ids:
                e = json.loads(getir(WD + "action=wbgetentities&props=claims|labels&languages=en&ids=" + "|".join(ids), None, 60))["entities"]; time.sleep(2.5)
                for q in ids:
                    c = e.get(q, {}).get("claims", {})
                    def deger(p):
                        try: return c[p][0]["mainsnak"]["datavalue"]["value"]
                        except Exception: return None
                    koor = deger("P625"); ulk = [ULKE.get(x["mainsnak"]["datavalue"]["value"]["id"]) for x in c.get("P17", []) if x["mainsnak"].get("datavalue")]
                    kabul = {"PS": {"PS", "IL"}, "XK": {"XK", "RS"}}.get(y["kod"], {y["kod"]})
                    if not koor or koor.get("globe", "").rsplit("/", 1)[-1] != "Q2" or not (set(ulk) & kabul): continue
                    h = deger("P2048"); yuk = None
                    if h and h["unit"].endswith("Q11573"): yuk = abs(float(h["amount"]))
                    sonuc = dict(q=q, lat=koor["latitude"], lon=koor["longitude"], h=yuk, ad=e[q].get("labels", {}).get("en", {}).get("value", ""),
                                 rel=deger("P402"), way=deger("P10689")); break
        except Exception as ex: print("   hata", y["id"], str(ex)[:60]); continue
        W[y["id"]] = sonuc; json.dump(W, open(f, "w"))
        print("  %-38s %s" % (y["id"][:38], (sonuc["q"] + " " + sonuc["ad"]) if sonuc else "-")); sys.stdout.flush()
    print("bulunan:", sum(1 for x in W.values() if x), "/", len(W))
if __name__ == "__main__": main()
