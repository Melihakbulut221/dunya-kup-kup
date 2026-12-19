# Dünya küp küp

197 ülkenin önemli yapılarının voxel modelleri: **1 küp = 1 metre**.
Site: `docs/` klasörü (GitHub Pages).

Modeller elle çizilmedi. Her yapının taban çizimi, 3B parçaları (`building:part`), yükseklik ve çatı etiketleri
OpenStreetMap'ten alınır; tarayıcı küpleri bu veriden dizer. Yükseklik etiketi olmayan yerde Wikidata (P2048),
o da yoksa kat sayısı ya da tür varsayımı kullanılır ve kartta belirtilir.

| Rozet | Anlamı |
|---|---|
| OSM 3B modeli | Yapı OSM'de parça parça, yükseklikleriyle çizilmiş |
| Çizim + yükseklik etiketi | Tek gövde; yüksekliği OSM ya da Wikidata'dan |
| Yükseklik tahmin | En az bir yükseklik kat sayısından ya da varsayımdan |

Dört yapı elle modellendi (`docs/elle.js`): Sidney Opera Binası, Özgürlük Heykeli, Eyfel Kulesi ve Kurtarıcı İsa Heykeli. Planları `tools/elle_plan.py` ile
OpenStreetMap çizimlerinden çıkarılır (`docs/elle_plan.js`); yükseklikler yayımlanmış ölçülerden, tahmin edilenler kartta yazılıdır.

Avusturya altındaki Viyana seti (`docs/viyana/`) ayrı: 27 yapı elle modellendi.

## Sınırlar

- Arazi eğimi, heykel ayrıntısı ve süsleme yok.
- OSM gönüllü verisidir; yanlış ya da eksik olabilir. Model, OSM'de ne varsa onu gösterir.
- Bazı yapılar OSM'de bina olarak çizilmediği için listede yok.
- Pencere düzeni stilize; renkler etiket yoksa varsayılan.

## Yeniden üretmek

`tools/` içindeki betikler sırayla çalışır (Python 3, ek paket gerekmez):

1. `bul.py`, `bul2.py`, `bul3.py`: `yerler.txt` ve `ek_sorgu.txt` içindeki yapıları Nominatim'de arar
2. `wdara.py`: bulunamayanların konumunu Wikidata'dan alır
3. `sec.py`: en uygun OSM nesnesini seçer (`duzelt.json`: elle düzeltmeler)
4. `parca.py`: bina ve 3B parça verisini OSM API'sinden indirir
5. `wd.py`: Wikidata yüksekliklerini alır
6. `donustur.py`: `docs/veri/*.json` ve `docs/veri/dizin.js` dosyalarını üretir

## Veri ve lisans

Model verisi (`docs/veri/`) OpenStreetMap'ten türetilmiştir:
© OpenStreetMap katkıcıları, [ODbL 1.0](https://www.openstreetmap.org/copyright).
Yükseklik yedeği: Wikidata (CC0).
