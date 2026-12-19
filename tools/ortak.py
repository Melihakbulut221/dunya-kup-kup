# Ortak yardımcılar: yer listesi, kimlikler, ağ istekleri
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
KOK = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "voxel-scale-model-research/1.0"}
TR = str.maketrans("çğıöşüÇĞİÖŞÜâîûʻ’'", "cgiosuCGIOSUaiu   ")
def slug(s):
    s = unicodedata.normalize("NFKD", s.translate(TR)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
def yerler():
    out = []; ulke = None
    for ln in open(os.path.join(KOK, "yerler.txt"), encoding="utf-8"):
        ln = ln.strip()
        if not ln or ln.startswith("#"): continue
        if re.match(r"^[A-Z]{2}\|", ln):
            kod, ad, kita = ln.split("|"); ulke = (kod, ad, kita); continue
        ad, _, sorgu = ln.partition(" = ")
        out.append(dict(id=ulke[0].lower() + "-" + slug(ad), kod=ulke[0], ulke=ulke[1], kita=ulke[2], ad=ad.strip(), sorgu=sorgu.strip()))
    return out
def getir(url, data=None, timeout=60):
    req = urllib.request.Request(url, data=data, headers=UA)
    return urllib.request.urlopen(req, timeout=timeout).read()
