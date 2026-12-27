# Blogger Teması: Çalışma Rehberi

Bu dosya, www.serdar.cc blogunun temasını devralacak geliştirici veya yapay zekâ içindir. Nereden geldiğimizi, nereye varmak istediğimizi, bugün nerede olduğumuzu ve kalan işleri anlatır. Genel proje kuralları kökteki [agents.md](../agents.md) dosyasındadır.

Son güncelleme: 27 Aralık 2026

---

## 1. Kısa Özet

- Blog, Salbuta (Orthemes) temasından tamamen kendi yazdığımız bir temaya geçiyor.
- Yeni tema yazıldı ve yerel önizlemede denendi: `Serdar_Theme.xml`. **Blogger'a henüz yüklenmedi.** Canlıda hâlâ `Tailwind_Theme.xml` var.
- Sıradaki iş: yedek almak, yüklemek ve canlıda denemek (bkz. 7 ve 8. bölüm).
- Bundan sonraki her değişiklik `tema/` klasöründe yapılır. `Serdar_Theme.xml` elle düzenlenmez.

---

## 2. Neden Değiştiriyoruz?

Eski tema, Salbuta 2.4.1'in üstüne Tailwind eklenerek bugünkü görünümüne geldi. Görünüm oturdu ama altında iki ayrı sistem kaldı:

- **UIkit ve Tailwind aynı anda çalışıyordu.** Birbirini ezen kurallar yüzünden küçük bir değişiklik bile başka yeri bozabiliyordu.
- **Dış bağımlılık çoktu:** jQuery 3.6.0, UIkit 3.0.3, Orthemes "Featured Posts 1.9.5" ve "Pages Numbering 1.2".
- **Kullanılmayan kod taşınıyordu:** sağdan sola yazım, dalga desenleri, Disqus ve Facebook yorumları, reklam alanları, sayfa numaralama.
- **Sayfa ağırdı:** ana sayfada yaklaşık 407 KB JavaScript ve 1494 öğe vardı.

## 3. Ulaşmak İstediğimiz Nokta

1. **Tek ve temiz yapı.** jQuery, UIkit ve Salbuta kodu yok. Stil yalnızca Tailwind v4 ile, davranış yalnızca kendi `tema.js` dosyamızla.
2. **En az dış bağımlılık.** Kütüphane için CDN kullanılmaz.
3. **Lighthouse gözetilir.** Yeni eklenen her şeyin ağırlığı ve erişilebilirliği düşünülür.
4. **Tasarım çizgisi korunur.** Görünüm belli ve beğenilmiş durumda; bu iş bir yeniden tasarım değildir.
5. **Eski yazılar düzenlenmeden doğru görünür.** 2005'ten beri birikmiş yazılara tek tek dokunulmaz, uyumu tema sağlar.
6. **Tamamen Türkçe arayüz.**

### Tasarım çizgileri

| Konu | Karar |
|---|---|
| Ana renk | Turuncu `#f75023` |
| Yazı tipleri | Başlık ve menüde Jost, metinde Open Sans |
| Kartlar | [basho-color](https://basho-color.fueko.net/) tarzı: 3:2 kapak, 26 px köşe, etiket hapları, büyük başlık, kısa özet |
| Aydınlık zemin | `#faf7f3` tonundan açık maviye geçiş |
| Karanlık zemin | Hafif pütürlü, kumlu doku |
| Karanlık footer | Gri geçiş, sosyal düğmelerin üstündeki ayırıcı çizgiden başlar; footer kısa tutulur |
| Üst menü | Sabit; kaydırınca yarı saydam ve bulanık, logo küçülür |

### Verilmiş kararlar

Bunlar blog sahibinin kararlarıdır, yeniden tartışmaya açılmaz:

- Yorumlardaki **İfadeler** düğmesi kalır.
- Telefonda etiket süzgeci yana kayan düğmelerdir.
- Reklam alanları ve `LinkList1` kaldırıldı. Üstteki gizli `BlogSearch100` da gitti; aramayı kendi penceremiz yapar.

---

## 4. Dosyalar

| Dosya | Görevi |
|---|---|
| `tema/tema.xml` | Blogger iskeleti: head, bileşen tanımları, sayfa yapısı |
| `tema/stil.css` | Bütün stiller (Tailwind v4 kaynağı) |
| `tema/tema.js` | Bütün davranışlar; `<body>` sonunda çalışır |
| `tema/bas.js` | `<head>` içinde, sayfa çizilmeden çalışır: renk modu, liste görünümü, görsel hafifletme |
| `tema/parcalar/` | Ana sayfanın giriş bölümü (`hero.html`) ve iki logo |
| `tema/derle.mjs` | Yukarıdakileri tek dosyada birleştirir |
| `Serdar_Theme.xml` | **Üretilen dosya.** Blogger'a yüklenecek olan budur |
| `Tailwind_Theme.xml`, `tailwind.css`, `css-derle.mjs` | Şu an canlıdaki eski tema. Geçiş bitene kadar geri dönüş için durur, geliştirilmez |
| `theme_dark_v2.4.1.xml`, `theme_light_v2.4.1.xml` | Özgün Salbuta dosyaları, yalnızca referans |
| `takip-dugmeleri.html` | Footer'daki Steam, Hayalmeyal ve Strava düğmeleri. Temada değil, Blogger'daki `HTML7` parçasının içindedir |
| `yuklenecek-gorseller/` | Dış adreslerden kurtulmak için Blogger'a yüklenebilecek görseller |

### Derleme

Depo kökünden:

```bash
npm install                      # yalnızca ilk seferde
node blogger/tema/derle.mjs      # blogger/Serdar_Theme.xml dosyasını üretir
python3 -c "import xml.dom.minidom as m; m.parse('blogger/Serdar_Theme.xml'); print('XML geçerli')"
```

`tema.xml` içindeki `@@CSS@@`, `@@JS@@`, `@@BAS_JS@@`, `@@SIMGELER@@`, `@@HERO@@`, `@@LOGO_ACIK@@` ve `@@LOGO_KOYU@@` işaretlerinin yerine derlenmiş parçalar girer. Simgeler `derle.mjs` başındaki listelerden seçilir ve sayfada `<use href='#i-ad'/>` ile kullanılır.

---

## 5. Yeni Yapı Nasıl Çalışıyor?

- **Pencereler** (yan panel, mobil menü, arama, büyütülen görsel) tarayıcının kendi `<dialog>` öğesidir. `data-ac="kimlik"` açar, `data-kapat` kapatır.
- **Açılır menüler** `HTML1` parçasından gelir. İçindeki `<div class="mega" data-label="Etiket">` satırları, o etiketin son yazılarıyla dolar.
- **Yazı listeleri** (mega menü, ilgili yazılar, 404) Blogger'ın kendi akışından okunur: `/feeds/posts/summary?alt=json`.
- **Süzgeç ve "Diğer yayınlar"** sonraki sayfayı arka planda alıp kartlarını listeye ekler. Bağlantılar gerçektir, JavaScript çalışmasa da işler.
- **Görünüm tercihleri** `localStorage` içindedir: `theme` (`dark` / `light`) ve `gorunum` (`genis` / `dar`).
- **Yorum kutusu** Blogger'ın çerçevesidir. Rengini adresindeki `skin` değeri belirler: karanlıkta `notable`, aydınlıkta `contempo`.

### Yazıya verilen özel etiketler

| Etiket | Etkisi |
|---|---|
| `full_title` | Başlık, kapak görselinin üstünde tam genişliğe yayılır |
| `no_side` | Kenar çubuğu gizlenir |
| `left_side`, `right_side` | Eski temadan kalma; şu an etkisi yok |

Bu dört etiket ziyaretçiye hiçbir listede gösterilmez.

### Eski yazılarla uyum

Eski yazılardaki `uk-button`, `uk-alert`, `uk-tab`, `uk-align-*` ve `data-uk-icon` kalıplarının karşılığı `stil.css` ("Eski yazılardaki UIkit sınıflarının karşılıkları") ve `tema.js` ("Eski yazılarla uyum") içindedir. Bunlar UIkit artığı değildir, silinirse eski yazılar bozulur.

---

## 6. Değiştirirken Uyulacak Kurallar

1. **`Serdar_Theme.xml` elle düzenlenmez.** Kaynağı değiştir, derle, ikisini birlikte commit'le.
2. **Widget kimlikleri değişmez** (`Blog1`, `HTML1`, `Label1`, `BlogArchive1` vb.). Blogger içeriği bu kimliklere bağlar; kimliği temadan silinen parçanın içeriği de gidebilir.
3. **Blogger betiklerinin aradığı adlara dokunma:**
   - Yorumlar: `comments`, `comment-holder`, `comment-editor`, `comment-editor-src`, `comment-*`
   - Arşiv: `*_ArchiveList`, `hierarchy`, `toggle`, `zippy`, `posts`
   - İletişim formu: `*_contact-form-*` kimlikleri ve `contact-form-*` sınıfları
4. **Şablon ifadelerinde bilinen kalıpları kullan.** Blogger hatalı ifadeyi ancak yüklerken bildirir. Önce iki tema dosyasında benzeri var mı bak.
5. **`b:comment`'i `b:includable` içine yaz**, `b:defaultmarkup`'ın doğrudan altına koyma. Orada kabul edildiği denenmedi.
6. **Kütüphane ekleme.** Önce tarayıcının kendi özelliğiyle çöz.
7. **Kart işaretlemesindeki yardımcı sınıflar `stil.css` kurallarını ezer** (katman sırası). Daraltılmış görünümdeki `!important`'lar bu yüzdendir.
8. **Özetin sonundaki kapanış etiketleri** (`&lt;/b&gt;&lt;/i&gt;...`) kalır. Blogger özeti keserken etiketi açık bırakabiliyor, sonraki kartlar iç içe geçiyor.
9. **Astro koduna (`src/`) dokunma**, açıkça istenmedikçe.
10. Kod yorumları ve commit mesajları Türkçedir.

---

## 7. Geçiş Süreci

| Aşama | Durum |
|---|---|
| Eski temada görünümü oturtmak | Tamamlandı, canlıda |
| UIkit ve Salbuta'dan arınmış temayı yazmak | Tamamlandı |
| Yerel önizlemede denemek | Tamamlandı |
| Blogger'a yüklemek | **Sırada** |
| Canlıda doğrulamak | Bekliyor |
| Eski dosyaları temizlemek | Bekliyor |

### Yükleme adımları

1. Blogger'da **Tema → Yedekle** ile canlı temayı indir. Bu adım atlanmaz.
2. Mümkünse önce boş bir deneme blogunda dene.
3. **Tema → HTML'yi düzenle** ekranında her şeyi silip `Serdar_Theme.xml` içeriğini yapıştır ve kaydet.
4. Blogger parça silineceğini söylerse listeye bak. Yalnızca `LinkList1` ve `BlogSearch100` olmalı; başka bir ad varsa vazgeç.
5. 8. bölümdeki canlı kontrolleri yap.
6. Sorun çıkarsa 1. adımdaki yedeği geri yükle.

### Ölçümler

Masaüstü (1440 px), temiz tarayıcı, 26 Aralık 2026. Eski değerler canlı siteden, yeniler yerel önizlemedendir. Lighthouse puanı değildir.

| | Ana sayfa: eski | Ana sayfa: yeni | Yazı: eski | Yazı: yeni |
|---|---|---|---|---|
| İstek | 31 | 16 | 39 | 19 |
| JavaScript | 407 KB | 52 KB | 413 KB | 58 KB |
| Öğe sayısı | 1494 | 748 | 1820 | 830 |
| Ana iş parçacığının takıldığı süre | 171 ms | 0 | 174 ms | 0 |

Tema dosyası 511 KB'tan 202 KB'a indi. Kalan JavaScript'in çoğunu Blogger kendisi ekler.

---

## 8. Yapılacaklar

### Yüklemeden sonra canlıda denenecekler

Yerel önizleme Blogger'ı taklit eder, birebir aynısı değildir. Şunlar henüz gerçek ortamda denenmedi:

- [ ] Blogger temayı hatasız kabul ediyor
- [ ] Blogger'ın **Yerleşim** ekranı açılıyor ve bölümler görünüyor
- [ ] Yorum gönderilebiliyor, yanıt verilebiliyor
- [ ] İletişim formundan mesaj gidiyor
- [ ] Süzgeç, "Diğer yayınlar" ve etiket sayfaları çalışıyor
- [ ] Arama, arşiv ve 404 sayfaları doğru
- [ ] Yan paneldeki arşiv ağacı açılıp kapanıyor
- [ ] `full_title`, `no_side` ve etiketsiz birer yazı doğru görünüyor
- [ ] Sabit sayfalar (Hakkımda, Arşiv vb.) doğru görünüyor
- [ ] Telefon ve masaüstünde, aydınlık ve karanlık modda genel tur
- [ ] Ziyaretçi sayacı (Google Analytics) veri almaya devam ediyor

### Sonraki iyileştirmeler

- [ ] Canlıda Lighthouse çalıştır, çıkan bulguları gider
- [ ] Görsel bağımlılığını bitir. Ana sayfanın zeminleri (`/img/slider/1.jpg`, `2.jpg`) ve avatar serdaryavuz.com'dan geliyor. Avatarın `/_astro/...` adresi Astro sitesi yeniden derlenince değişebilir, o zaman görsel kaybolur. Çözüm: `yuklenecek-gorseller/` içindekileri Blogger'a yükleyip adresleri `tema/parcalar/hero.html` ve `tema/stil.css` içinde değiştirmek
- [ ] Kalıcı bir yerel önizleme aracı ekle. İlk denemeler, şablonu gerçek yazı verileriyle HTML'e çeviren geçici bir betikle yapıldı; betik depoda değil
- [ ] Yeni tema canlıda sorunsuz çalıştıktan sonra eski dosyaları kaldır: `Tailwind_Theme.xml`, `tailwind.css`, `css-derle.mjs`, `theme_*_v2.4.1.xml`

### İş ne zaman bitmiş sayılır?

Yeni tema canlıda, yukarıdaki kontrollerin tamamı işaretli, dış görsel bağımlılığı giderilmiş ve eski tema dosyaları depodan kaldırılmış olduğunda.
