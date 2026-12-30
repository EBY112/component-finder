# Komponent Tanıyıcı

Telefona ve bilgisayara kurulabilen, internetsiz çalışan elektronik parça tanıma uygulaması.

- **Bant oku:** Fotoğraftaki direncin üzerine çizgi çek, renk bantlarını okusun.
- **Yazı oku:** Entegre/transistör üzerindeki yazıyı okur, yerleşik parça veritabanında arar.
- **Model:** Kendi eğittiğin YOLOv8/v11 `.onnx` modeliyle parçaları kutular (hızlı veya dilimli tarama), dirençlerin bandını ve entegrelerin yazısını otomatik okur.
- **Renk kodu:** 4/5/6 bantlı direnç ve bobin renk kodu, dokunarak.
- **SMD kodu:** Tuş takımıyla SMD direnç ve kondansatör kodu çözme.

## GitHub Pages'e yükleme

1. GitHub'da **New repository** → isim ver (ör. `komponent`) → **Public** seç → **Create repository**.
2. Açılan sayfada **uploading an existing file** bağlantısına tıkla.
3. Bu klasördeki **her şeyi** (dosyalar ve `ocr`, `ort` klasörleri) sürükleyip bırak → **Commit changes**.
4. Depoda **Settings → Pages** → *Source*: **Deploy from a branch**, *Branch*: **main**, klasör **/(root)** → **Save**.
5. 1–2 dakika sonra adres hazır olur: `https://KULLANICI-ADIN.github.io/komponent/`

## Telefona kurma

- **Android (Chrome):** Adresi aç → üstteki **Uygulamayı yükle** düğmesine veya menüdeki **Uygulamayı yükle**'ye dokun.
- **iPhone (Safari):** Adresi aç → **Paylaş** → **Ana Ekrana Ekle**.

İlk açılışta yazı okuma ve model motoru (~22 MB) arka planda indirilir. Sonrasında uygulama internetsiz çalışır.

## APK almak istersen

Uygulama GitHub Pages'te yayındayken adresi <https://www.pwabuilder.com> sitesine yapıştır → **Package for stores** → **Android**. Sana kurulabilir bir APK dosyası üretir.

## Kendi modelini uygulamaya gömmek

Modeli telefonda **Model → Model seç** ile seçebilirsin, telefonda saklanır. Herkes için uygulamayla birlikte gelmesini istersen:

1. Depoda `models` klasörü oluştur.
2. `.onnx` dosyanı **`model.bin`** adıyla, sınıf listeni **`classes.json`** adıyla bu klasöre yükle.

`classes.json` örneği:

```json
[
  {"id":0,"name":"resistor_tht","label":"Direnç","route":"bands"},
  {"id":1,"name":"resistor_smd","label":"SMD direnç","route":"ocr_smd"},
  {"id":2,"name":"capacitor_smd","label":"SMD kondansatör","route":"none"},
  {"id":3,"name":"ic","label":"Entegre","route":"ocr_part"},
  {"id":4,"name":"electrolytic","label":"Elektrolitik kond.","route":"ocr_part"}
]
```

Modeli `yolo export model=best.pt format=onnx imgsz=640 opset=12 simplify=True` ile dışa aktar.

## Güncelleme

Dosyaları değiştirip tekrar yüklediğinde, `sw.js` içindeki `komponent-v1` sürüm adını `komponent-v2` gibi artır. Böylece telefonlardaki eski önbellek yenilenir.

## Kullanılan açık kaynak kütüphaneler

- Tesseract.js (Apache-2.0) — yazı tanıma. `ocr/worker.min.js` içinde, dil verisi doğrudan verildiğinde dil adının doğru okunması için küçük bir düzeltme yapıldı.
- ONNX Runtime Web (MIT) — model çalıştırma.

## Veri kaynağı

Direnç bulma ve bant okuma modelleri, üretilmiş sahnelerin yanında şu veri setindeki fotoğraflarla eğitildi (kırpılıp yeniden etiketlendi):
[Resistor detection combined with ceramic caps](https://universe.roboflow.com/491-resistor-classification/resistor_detection_combined_with_ceramic_caps), 491-resistor-classification, Roboflow Universe, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
