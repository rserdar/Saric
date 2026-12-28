# Blogger Teması: Çalışma Rehberi

Bu dosya, www.serdar.cc blogunun temasını devralacak geliştirici veya yapay zekâ içindir. Nereden geldiğimizi, nereye varmak istediğimizi, bugün nerede olduğumuzu ve kalan işleri anlatır. Genel proje kuralları kökteki [agents.md](../agents.md) dosyasındadır.

Son güncelleme: 28 Aralık 2026

---

## 1. Kısa Özet

- Blog, Salbuta (Orthemes) temasından tamamen kendi yazdığımız bir temaya geçti.
- Yeni tema `Serdar_Theme.xml` 27 Aralık 2026'da canlıya yüklendi; 85 yazının tamamı taranıp sağlam bulundu. Depodaki dosya canlıdakinden yeni olabilir.
- Sıradaki iş: 8. bölümdeki canlı kontrolleri tamamlamak.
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
| Kartlar | [basho-color](https://basho-color.fueko.net/) tarzı: yarı saydam cam çerçeve (26 px köşe), içinde 3:2 kapak (16 px köşe), etiket hapları, büyük başlık, kısa özet. Çerçeve geniş ve dar görünümde aynıdır |
| Aydınlık zemin | Düz krem `#faf7f3`, geçiş yok |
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
| `BLOGGER_AI_REFERENCE_TR.md` | Blogger şablon dilinin Türkçe başvuru sözlüğü (genel bilgi, proje kuralı değil) |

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

- **Pencereler** (mobil menü, arama, büyütülen görsel) tarayıcının kendi `<dialog>` öğesidir. `data-ac="kimlik"` açar, `data-kapat` kapatır.
- **Açılır menüler** `HTML1` parçasından gelir. İçindeki `<div class="mega" data-label="Etiket">` satırları, o etiketin son yazılarıyla dolar.
- **Yazı listeleri** (mega menü, ilgili yazılar, 404) Blogger'ın kendi akışından okunur: `/feeds/posts/summary?alt=json`.
- **İlgili yazılar** tek satırdır ve yana kayar (geniş ekranda 3, telefonda 1,5 kart görünür). Kaydırma CSS'tir (`scroll-snap`), okları `tema.js` içindeki `seritOklari` ekler.
- **Süzgeç ve "Diğer yayınlar"** sonraki sayfayı arka planda alıp kartlarını listeye ekler. Bağlantılar gerçektir, JavaScript çalışmasa da işler.
- **Görünüm tercihleri** `localStorage` içindedir: `theme` (`dark` / `light`) ve `gorunum` (`genis` / `dar`).
- **Yazı düzeni:** 696px yazı kartı + 40px boşluk + 320px kenar çubuğu = 1056px, yani footer'ın genişliği. Kartın iç boşluğu düşünce metne 614px kalır: 18px yazıda satıra yaklaşık 75 karakter. 1024px altında (telefon ve dikey tablet) kenar çubuğu gösterilmez: Hakkımda ve popüler yazılar footer'da, etiketler yazının altında ve ana sayfada zaten vardır.
- **Kenar çubuğunu gizle/göster:** Yazı başlığının altındaki düğme ile sağ altta, başa dönme halkasının üstünde duran yüzen düğme (`.yuzen_dugme`) `<html>`'e `kenarsiz` sınıfını ekler. Tercih okuyucunun tarayıcısındadır (`localStorage`: `kenar` = `gizli` / `acik`), bütün yazılarda geçerlidir; `bas.js` sayfa çizilmeden uygular. Yalnız 1024px ve üstünde görünür. Gizliyken yazı kenar çubuğunun yerini de kaplar (1056px); bu, kullanıcının isteğidir, daraltma. Bu görünümde iç boşluk 72px'e, yazı 20px'e çıkar ki uzayan satır okunabilsin. Yüzen düğmenin simgesi canlıdır: içindeki panel açılıp kapanır, ok gideceği yöne döner, basınca halka yayılır; hareketi azalt tercihinde bunlar durur. Yazının ortasında basılınca `okunanYer` ekrandaki kelimeyi yerinde tutar.
- **Yan panel yok:** 27 Aralık 2026'da kullanıcının isteğiyle kaldırıldı (`BlogArchive1`, `Label2`, `ContactForm1`). Arşiv menüdeki `/p/arsiv.html` sayfasında, etiketler ana sayfada ve kenar çubuğundadır; iletişim formunun yeri henüz seçilmedi. `BlogArchive` ve `ContactForm` tanımları ile stilleri, parça başka bölüme eklenirse hazır olsun diye durur.
- **Yazı kartı (`.yazi_kart`):** Ana sitedeki "Not Defteri" kartının karşılığı: bantlar, köşe çizimi, okuma süresi (dakikada 200 kelime, `tema.js`). Zemin %94 kapalıdır ve bilerek bulanıklaştırılmaz; kart çok uzun olabilir, `backdrop-filter` telefonu yorar. Defter çizgileri de okumayı zorlaştırdığı için konmadı. Aynı çerçeveyi `.yorumlar` ve listelerdeki `.kart` da kullanır; ortak kural `stil.css` içinde `.kart`ın hemen üstündedir. `.kart`ın bantları sözde öğelerle çizilir, ayrı işaretleme istemez.
- **Yazıya gömülü biçimler:** İki yana yaslama yazarın seçimidir, **ezilmez** (yalnız başlıklarda sola alınır); kelime araları açılmasın diye metin hecelenir. Satır başına en az iki `&nbsp;` ile yapılan paragraf başını `tema.js` 2em genişliğinde `.girinti` ile değiştirir; girintisiz yazılmış paragrafa girinti eklenmez. Gömülü renkler `tema.js` içinde iki görünüm için de en az 4,5 karşıtlığa getirilir (`.renkli`); kopyala-yapıştırla gelen beyaz zeminler atılır, renkli vurgular kalır. Geniş tablolar `.tablo` içinde yana kayar.
- **Kenar çubuğunun sırası:** Hakkımda (`Profile2`), Etiketler (`Label4`), Popüler Yazılar (`PopularPosts1`). Bu, kullanıcının Yerleşim'de kurduğu sıradır (27 Aralık 2026).
- **Parça başlıkları:** Turuncu tonlu rozet içinde simge, başlık ve sağa doğru sönen çizgi (`.bolum_basligi`). Simgeyi `widget-title` parçanın türüne göre seçer. Başlığı boş bırakılan popüler yazılar parçasında "Popüler Yazılar" yazar, öteki türlerde boş başlık hiç basılmaz.
- **Yorum kutusu** Blogger'ın çerçevesidir. İçi her zaman beyaz gelir; adresindeki `skin` değeri artık etkisizdir (Aralık 2026'da beş değerle denendi). Karanlık modda `stil.css` renkleri ters çevirir (`filter` + `mix-blend-mode: screen`). Profil resmini, tam üstüne çapalanan küçük bir daire (`.yorumlar_ic::after`) özgün rengine döndürür; Blogger kutunun düzenini değiştirirse dairenin yeri de değişmeli. Hesapsız yazarken üstte çıkan uyarı resmi aşağı iter; `tema.js` bunu Blogger'ın bildirdiği kutu boyundan anlar ve daireyi gizler (`resim_kaydi`). İfadeler çerçeveye doğrudan yazılamaz: panoya kopyalanır, imleç kutuda kaldığı için Ctrl+V yeter. Karanlık modda kutuya yazılan ifadeler de ters döner, yayınlanınca düzelir. Yalnız sıcak renkleri koruyan bir SVG süzgeci denendi: Chrome `filter: url(#…)` değerini başka siteden gelen çerçevede uygulamıyor, kutu bembeyaz kalıyor. Tek kesin çözüm kutuyu açık renk bırakmaktı; kullanıcı karanlık kalmasını seçti, uyarı notu da istemedi (28 Aralık 2026).
- **Footer'daki sosyal simgeler** `LinkList4` parçasından gelir. Bağlantının Blogger'daki adı simgenin adıdır (`steam`, `strava`), küçük harfle yazılmalı. Yeni bir ağ için önce `derle.mjs` listesine simge eklenir. Üzerine gelince çıkan marka rengi `stil.css` içindeki `[data-ag]` listesindedir; listede olmayan ağ turuncu olur.
- **Hayalmeyal daveti** (telif satırının üstündeki bisikletli bağlantı) `tema.xml` içindedir ve Serdar'ın arkadaşının bloğuna gider: `esersevinc.com.tr`. Gönüllü tavsiyedir, `nofollow` eklenmez.
- **Kod kutuları:** Yazıdaki her `<pre>` ile birden çok satırlı `<code>`, `tema.js` tarafından terminal görünümlü, renkli, satır numaralı ve kopyalanabilir kutuya çevrilir. Dış kütüphane yoktur; diller `DILLER`, tahmin kuralları `IPUCU` listesindedir. Dil tahmin edilir; kesin olsun istenirse yazıda `<pre><code class="language-python">` yazılır (`bash`, `docker`, `python`, `vb`, `yaml`, `js`, `ts`, `json`, `css`, `html`, `astro`, `cmd`). Kodun içindeki `<` işareti yazıda `&lt;` olmalı.
- **Giriş bölümü ana siteyle aynıdır:** `hero.html` ile üst menünün ölçüleri `src/components/Home.astro` ve `src/components/Header.astro`'dan alındı (yazı boyları, simgeler, logo, tema düğmesi, saydam menü). Oradaki değer değişirse burada da değiştir. Yalnız menü bağlantıları ve turuncu çerçeveli "Arama" düğmesi blog'a özeldir; düğmenin yazısı telefonda ve 1024-1159 piksel arasında gizlenir, simge kalır.
- **Yazı açıklaması:** Blogger yazının metnini head içinde vermiyor; 27 Aralık 2026'da canlıda denendi, yalnız başlık ve öne çıkan görsel dolu, `body`, `snippet` ve `snippets` boş. Açıklaması yazılmamış yazıda `description`'ı `tema.js` yazının ilk 160 karakterinden üretir (Google betiği çalıştırır), `og:description` ise blogun genel tanıtımıdır (paylaşım robotları betik çalıştırmaz). Paylaşımda özel metin isteniyorsa yazının "Arama açıklaması" alanı doldurulmalı.
- **Yerleşim'de eklenen parçalar:** Kullanıcı Blogger'da parça ekler ya da silerse `tema.xml` de aynı kimlikle güncellenmeli; dosyada olmayan parça, tema yüklenince silinebilir. Derlemeden önce canlıdaki `id`'lerle karşılaştır.
- **Kırıntı yolu:** Yazının üstünde "Anasayfa / ilk etiket" görünür, arama motorlarına `kirinti_verisi` (BreadcrumbList) bildirir. Etiketler Blogger'dan alfabetik gelir, ilki seçilemez.
- **Yalnızca blog sahibinin gördüğü öğeler** ("Düzenle", yorumlardaki "Sil"): `item-control blog-admin` sınıflı bir `span` içinde durur. `stil.css` hepsini gizler, Blogger'ın `authorization.css` dosyası giriş yapmış sahibi için geri açar. Güvenlik sağlamaz, adres herkesin kaynağında vardır; `.item-control` kuralını güçlendirme.

### Yazıya verilen özel etiketler

| Etiket | Etkisi |
|---|---|
| `full_title`, `no_side`, `left_side`, `right_side` | Eski temadan kalma, artık etkileri yok |

Bütün yazılar ve sabit sayfalar aynı düzendedir: geniş başlık, solda metin, sağda kenar çubuğu. Etiketleri yazılardan silmek gerekmez; dördü de ziyaretçiye hiçbir listede gösterilmez.

### Eski yazılarla uyum

Eski yazılardaki `uk-button`, `uk-alert`, `uk-tab`, `uk-align-*` ve `data-uk-icon` kalıplarının karşılığı `stil.css` ("Eski yazılardaki UIkit sınıflarının karşılıkları") ve `tema.js` ("Eski yazılarla uyum") içindedir. Bunlar UIkit artığı değildir, silinirse eski yazılar bozulur.

---

## 6. Değiştirirken Uyulacak Kurallar

1. **`Serdar_Theme.xml` elle düzenlenmez.** Kaynağı değiştir, derle, ikisini birlikte commit'le.
2. **Widget kimlikleri değişmez** (`Blog1`, `HTML1`, `Label1` vb.). Blogger içeriği bu kimliklere bağlar; kimliği temadan silinen parçanın içeriği de gidebilir.
3. **Blogger betiklerinin aradığı adlara dokunma:**
   - Yorumlar: `comments`, `comment-holder`, `comment-editor`, `comment-editor-src`, `comment-*`
   - Arşiv: `*_ArchiveList`, `hierarchy`, `toggle`, `zippy`, `posts`
   - İletişim formu: `*_contact-form-*` kimlikleri ve `contact-form-*` sınıfları
4. **Şablon ifadelerinde bilinen kalıpları kullan.** Blogger bazı hataları yüklerken bile bildirmez; o parçayı hiç basmaz ve kaynağa `gadget'ı oluşturulamadı` notu düşer. Önce `tema.xml` içinde benzeri var mı bak. 27 Aralık 2026'da `full_title` etiketli 27 yazı boş çıktı; `b:with` + `b:class` içeren bölüm kaldırılınca düzeldi. Kesin sebep bilinmiyor: Blogger Kit bu kalıbın geçerli olduğunu yazıyor. Benzer bir bölüm eklersen canlıda dene.
5. **`b:comment`'i `b:includable` içine yaz**, `b:defaultmarkup`'ın doğrudan altına koyma. Orada kabul edildiği denenmedi.
6. **Kütüphane ekleme.** Önce tarayıcının kendi özelliğiyle çöz.
7. **Kart işaretlemesindeki yardımcı sınıflar `stil.css` kurallarını ezer** (katman sırası). Daraltılmış görünümdeki `!important`'lar bu yüzdendir.
8. **Özetin sonundaki kapanış etiketleri** (`&lt;/b&gt;&lt;/i&gt;...`) kalır. Blogger özeti keserken etiketi açık bırakabiliyor, sonraki kartlar iç içe geçiyor.
9. **Astro koduna (`src/`) dokunma**, açıkça istenmedikçe.
10. Kod yorumları ve commit mesajları Türkçedir.

### Başvuru kaynağı

Bir etiketten, özellikten ya da `data:` adından emin değilsen tahmin etme. Önce depodaki [BLOGGER_AI_REFERENCE_TR.md](BLOGGER_AI_REFERENCE_TR.md) içinde ara (3.400 satır; tamamını okuma):

| Aradığın | Bölüm |
|---|---|
| `b:` etiketleri, `expr:` | 2 ve 3 |
| İşleçler, lambda, `resizeImage`, `snippet` gibi işlevler | 4 |
| `data:` alanları, sayfa türleri | 5; tür ve sürüm için EK D |
| Yorum, sayfalama, SEO, akış | 7 |
| Belirtiye göre hata arama | 9.2 |

O dosyanın genel önerileri şu bilinçli tercihlerimizi değiştirmez:

- **Kapak görselinde `loading='lazy'` durur.** `bas.js` onu hemen `eager` yapar; kaldırılırsa görsel iki kez iner.
- **`postMeta` / `postMetadataJSON` ve ek `og:` etiketi eklenmez.** Karşılıkları `yazi_verisi` ve `openGraphMetaData`; eklenirse bilgi çiftlenir.
- **`b:css='false'` kalır, Tema Tasarımcısı değişkeni (`<Variable>`) kullanılmaz.** `b:skin` yalnızca Blogger istediği için vardır, stiller `stil.css` içindedir.
- **10. bölümdeki klasör düzeni uygulanmaz.** Düzenimiz 4. bölümdedir.

Orada yoksa ya da kuşkuluysa asıl kaynağa, [Blogger Kit](https://blogger.fineshop.app/docs/theme-xml) belgelerine bak. Google'ın resmî belgesi değildir; hangi bilginin resmî (`official`), hangisinin denenerek bulunduğu (`observed`) her satırda yazar.

- [Kaydetme ve işaretleme hataları](https://blogger.fineshop.app/docs/theme-xml/basics/saving)
- [`b:attr` ve `b:class`](https://blogger.fineshop.app/docs/theme-xml/tags/attributes)
- [Yorumlar](https://blogger.fineshop.app/docs/theme-xml/guides/comments)
- [Hız, `b:css` ve `b:js`](https://blogger.fineshop.app/docs/theme-xml/guides/performance)

Hata ayıklama: sayfa kaynağında `Failed to render gadget` ya da `gadget'ı oluşturulamadı` ara. Widget içindeki hata yalnızca o parçayı, widget dışındaki hata bütün sayfayı (500) düşürür.

---

## 7. Geçiş Süreci

| Aşama | Durum |
|---|---|
| Eski temada görünümü oturtmak | Tamamlandı, canlıda |
| UIkit ve Salbuta'dan arınmış temayı yazmak | Tamamlandı |
| Yerel önizlemede denemek | Tamamlandı |
| Blogger'a yüklemek | Tamamlandı (27 Aralık 2026) |
| Canlıda doğrulamak | **Sürüyor**: 85 yazı tarandı, 8. bölümdeki kontroller kaldı |
| Eski dosyaları temizlemek | Tamamlandı (28 Aralık 2026) |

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

- [x] Blogger temayı hatasız kabul ediyor
- [ ] Blogger'ın **Yerleşim** ekranı açılıyor ve bölümler görünüyor
- [ ] Yorum gönderilebiliyor, yanıt verilebiliyor
- [ ] İletişim formundan mesaj gidiyor
- [ ] Süzgeç, "Diğer yayınlar" ve etiket sayfaları çalışıyor
- [ ] Arama, arşiv ve 404 sayfaları doğru
- [ ] Yazının ortasında sağ alttaki düğme kenar çubuğunu gizleyip gösteriyor, okunan yer kaymıyor
- [ ] Kapaklı ve kapaksız birer yazı ile (kenar çubuğu açıkken ve gizliyken) sabit sayfa doğru görünüyor
- [ ] Sabit sayfalar (Hakkımda, Arşiv vb.) doğru görünüyor
- [ ] Telefon ve masaüstünde, aydınlık ve karanlık modda genel tur
- [ ] Yazı kaynağında `description` ve `og:description` yazının özetini, `og:image` tek görseli gösteriyor; hazır etiketlerin yerine `tema.xml` içindeki `openGraphMetaData` geçiyor
- [ ] Yazıdaki `application/ld+json` geçerli ve yayıncı "Blogger" değil (`yazi_verisi`)
- [ ] Yazıdaki `BreadcrumbList` geçerli; etiketsiz yazı ve sabit sayfada da
- [ ] "Düzenle" düğmesi giriş yapmış blog sahibine görünüyor, ziyaretçiye görünmüyor; yorumlardaki "Sil" de öyle
- [ ] Ziyaretçi sayacı (Google Analytics) veri almaya devam ediyor

### Sonraki iyileştirmeler

- [ ] Canlıda Lighthouse çalıştır, çıkan bulguları gider
- [x] Görsel bağımlılığı bitti: girişin iki zemini ve avatar artık Blogger'dan geliyor (`tema/stil.css`, `tema/parcalar/hero.html`). Görseller Blogger'da yayımlanmamış bir taslak sayfada durur; **taslak ve içindeki görseller silinmemeli**. Adreste `-rw-v1` kalmalı: onsuz avatar 520 pikselde 94 KB yerine 586 KB iner. Görsel değişecekse yenisi yüklenip adresi buralarda değiştirilir
- [ ] `b:js='false'` ile Blogger'ın kendi betiğini (`widgets.js`, sıkıştırılmış 53 KB) kaldırmayı değerlendir. Yorum kutusu, yorum yanıtları ve iletişim formu bu betiğe bağlıdır, önce karşılıkları yazılmalı; arşiv ağacı ve reklamlar ayrıca denenmeli
- [ ] Kalıcı bir yerel önizleme aracı ekle. İlk denemeler, şablonu gerçek yazı verileriyle HTML'e çeviren geçici bir betikle yapıldı; betik depoda değil
- [x] Eski dosyalar kaldırıldı (28 Aralık 2026): önceki Tailwind teması, özgün Salbuta dosyaları, takip düğmeleri ve yüklenmiş görseller. Gerekirse `33ebeda` commit'inden geri alınır, ör. `git checkout 33ebeda -- blogger/Tailwind_Theme.xml`

### İş ne zaman bitmiş sayılır?

Yeni tema canlıda, yukarıdaki kontrollerin tamamı işaretli olduğunda.
