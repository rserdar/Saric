# Blogger Teması: Çalışma Rehberi

Bu dosya, www.serdar.cc blogunun temasını geliştirecek kişi veya yapay zekâ içindir. Temanın nasıl kurulduğunu, neye bağımlı olduğunu, hangi kurallara uyulacağını ve kalan işleri anlatır. Genel proje kuralları kökteki [agents.md](../agents.md) dosyasındadır.

Son güncelleme: 28 Aralık 2026

---

## 1. Kısa Özet

- Tema sıfırdan yazılmış kendi temamızdır ve 27 Aralık 2026'dan beri canlıdadır. Eski Salbuta temasından kod kalmadı.
- jQuery, UIkit ya da başka bir JavaScript kütüphanesi yoktur (2. bölüm).
- Her değişiklik `tema/` klasöründe yapılır, sonra derlenir. `Serdar_Theme.xml` elle düzenlenmez.
- GitHub'a göndermek blogu değiştirmez; dosyayı Blogger'a kullanıcı yükler. Depodaki dosya canlıdakinden yeni olabilir.

---

## 2. Bağımlılıklar

28 Aralık 2026'da canlı sitede ağ istekleri izlenerek çıkarıldı (ana sayfa, bir yazı, arşiv).

### Temanın kendi seçtikleri

| Ne | Nereden | Kaybolursa |
|---|---|---|
| Jost ve Open Sans, 4 dosya, 124 KB | `fonts.gstatic.com` (adresler `stil.css` içinde) | Yazılar sistem yazı tipiyle görünür, site çalışır |
| Girişin iki zemini ve avatar | Blogger'daki yayımlanmamış taslak sayfa | Girişte görseller boş kalır; **taslak silinmemeli** |

Logolar, simgeler, CSS ve JavaScript tema dosyasının içindedir. Paylaşım düğmeleri yalnız bağlantıdır, tıklanmadan o sitelere istek gitmez.

### Blogger'ın kendisinden gelenler

| Ne | Ne işe yarar |
|---|---|
| `widgets.js` (53 KB) | Yorum yanıtları, iletişim formu, arşiv ağacı |
| Yorum kutusu çerçevesi ve betiği (7 KB) | Yorum yazma |
| `authorization.css` (2 KB) | Blog sahibine "Düzenle" ve "Sil" bağlantılarını gösterir |
| `/feeds/posts/summary` | Mega menü, ilgili yazılar, 404 sayfası |

### Temada olmayan, Blogger ayarından ya da yazılardan gelenler

- **AdSense yok.** Blog sahibi 28 Aralık 2026'da kapattı. Tema dosyasında hiç yoktu; Blogger hesap bağlantısı yüzünden `all-head-content` ile kendisi ekliyordu. Yeniden açılırsa sayfaya yaklaşık 270 KB JavaScript gelir.
- **Ziyaretçi sayacı yok.** Tema `google-analytics` parçasını çağırır ama canlı sayfada sayaç kodu çıkmıyor. Büyük olasılıkla Blogger ayarlarında ölçüm kimliği boş.
- **Yazılara gömülü içerik:** YouTube (28 sayfa), Twitter (3), Steam (2), Strava (2), Google Takvim (1) ve başka sitelerde duran birkaç görsel. Yalnız o sayfalarda yüklenir.
- **`/p/arsiv.html`** listesini sayfanın kendi betiği kurar. Kaynağı depodaki `arsiv.html`'dir; tema yüklemek onu değiştirmez, değişince Blogger'da Sayfalar > Arşiv'in HTML görünümüne ayrıca yapıştırılır.

### Derleme sırasında gerekenler

Bunlar yalnız `derle.mjs` çalışırken kullanılır, bloga gitmez.

| Paket | Görevi | `package.json` |
|---|---|---|
| `@tailwindcss/vite` (içindeki `node` ve `oxide`) | CSS üretir | Var |
| `@iconify-json/fa6-*` | Simgeler | Var |
| `rolldown` | JavaScript'i küçültür | Var. Vite'ın kullandığı sürümle aynı tutulur; `npm install -D rolldown` en yeniyi seçip kilit dosyasını çoğaltıyor |

---

## 3. İlkeler ve Tasarım

1. **Tek ve temiz yapı.** Stil yalnızca Tailwind v4 ile, davranış yalnızca kendi `tema.js` dosyamızla.
2. **En az dış bağımlılık.** Kütüphane için CDN kullanılmaz.
3. **Lighthouse gözetilir.** Yeni eklenen her şeyin ağırlığı ve erişilebilirliği düşünülür.
4. **Tasarım çizgisi korunur.** Görünüm belli ve beğenilmiş durumda.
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
| `arsiv.html` | Arşiv sayfasının içeriği; derlemeye girmez, sayfaya elle yapıştırılır |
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
- **Kenar çubuğunu gizle/göster:** Yazı başlığının altındaki "Okuma ayarları" panelindeki anahtar ile sağ altta, başa dönme halkasının üstünde duran yüzen düğme (`.yuzen_dugme`) `<html>`'e `kenarsiz` sınıfını ekler. Tercih okuyucunun tarayıcısındadır (`localStorage`: `kenar` = `gizli` / `acik`), bütün yazılarda geçerlidir; `bas.js` sayfa çizilmeden uygular. Yalnız 1024px ve üstünde görünür. Gizliyken yazı kenar çubuğunun yerini de kaplar (1056px); bu, kullanıcının isteğidir, daraltma. Bu görünümde iç boşluk 72px'e, yazı 20px'e çıkar ki uzayan satır okunabilsin. Yüzen düğmenin simgesi canlıdır: içindeki panel açılıp kapanır, ok gideceği yöne döner, basınca halka yayılır; hareketi azalt tercihinde bunlar durur. Yazının ortasında basılınca `okunanYer` ekrandaki kelimeyi yerinde tutar.
- **Yazı başlığının düğmeleri:** Tarihin yanında yalnız iki düğme durur: "Paylaş" ve "Okuma ayarları". Paneller `tema.js` içindeki `PANELLER`'de kurulur, `data-panel` açar (`.acilir_panel`). Yeni bir okuma ayarı başlığa değil bu panele eklenir.
- **Yazı boyutu:** Üç boy; tercih `localStorage` `boy` (`kucuk` / `buyuk`), `bas.js` çizimden önce uygular, CSS'te `--olcek` çarpanıdır. Yazının içinde elle px/pt verilmiş metin büyümez (4 yazı).
- **Odak modu:** `<html>`'e `odak` sınıfı ekler; menü, kenar çubuğu ve paylaşım gizlenir. Saklanmaz, Esc ile çıkılır.
- **Sağ alttaki yüzen düğme:** Başa dönme halkasının üstünde tek düğme durur: 1024px ve üstünde kenar çubuğu, daha dar ekranda ve odak modunda "Aa".
- **Kaldığın yerden devam:** Yalnız 600 kelime ve üstü yazılarda, %8 ile %95 arasında kalındıysa. Yer `localStorage` `okunan` içinde metindeki harf sırasıyla durur (en çok 20 yazı), yazı boyutu değişse de doğru yere gider.
- **Görsel galerisi:** Yazıdaki büyüyen görseller `#gorsel_penceresi` içinde gezilir: düğmeler, ok tuşları, telefonda kaydırma. Alt yazı Blogger'ın görsel yazısından (`.tr-caption`) gelir. Tek görselli yazıda ok ve sayaç çıkmaz.
- **Yan panel yok:** 27 Aralık 2026'da kullanıcının isteğiyle kaldırıldı (`BlogArchive1`, `Label2`, `ContactForm1`). Arşiv menüdeki `/p/arsiv.html` sayfasında, etiketler ana sayfada ve kenar çubuğundadır; iletişim formu (`ContactForm1`) footer'ın üçüncü sütununda, resmin (`Image2`) üstündedir; yerini kullanıcı Yerleşim'de seçti (28 Aralık 2026). `BlogArchive` tanımı ile stilleri, parça başka bölüme eklenirse hazır olsun diye durur.
- **Yazı kartı (`.yazi_kart`):** Ana sitedeki "Not Defteri" kartının karşılığı: bantlar, köşe çizimi, okuma süresi (dakikada 200 kelime, `tema.js`). Zemin %94 kapalıdır ve bilerek bulanıklaştırılmaz; kart çok uzun olabilir, `backdrop-filter` telefonu yorar. Defter çizgileri de okumayı zorlaştırdığı için konmadı. Aynı çerçeveyi `.yorumlar` ve listelerdeki `.kart` da kullanır; ortak kural `stil.css` içinde `.kart`ın hemen üstündedir. `.kart`ın bantları sözde öğelerle çizilir, ayrı işaretleme istemez.
- **Yazıya gömülü biçimler:** İki yana yaslama yazarın seçimidir, **ezilmez** (yalnız başlıklarda sola alınır); kelime araları açılmasın diye metin hecelenir. Satır başına en az iki `&nbsp;` ile yapılan paragraf başını `tema.js` 2em genişliğinde `.girinti` ile değiştirir; girintisiz yazılmış paragrafa girinti eklenmez. Gömülü renkler `tema.js` içinde iki görünüm için de en az 4,5 karşıtlığa getirilir (`.renkli`); kopyala-yapıştırla gelen beyaz zeminler atılır, renkli vurgular kalır. Geniş tablolar `.tablo` içinde yana kayar.
- **Arama kuralı:** Canlı arama (`tema.js`) ile arşiv (`arsiv.html`) aynı kuralla arar: her kelime başlık, etiket ya da özette geçmeli, sıra önemsizdir. Kural iki dosyada ayrı yazılıdır, birini değiştirirsen ötekini de değiştir. İkisi `sessionStorage` içindeki `arama-v1` dizinini paylaşır.
- **Arşiv seçimleri** adreste durur (`?yil=`, `?etiket=`, `?ara=`, `?sira=`). Alanlardaki `autocomplete="off"` kaldırılmamalı; yoksa geri dönünce tarayıcı kutuyu kendisi doldurur, liste süzülmez. Yıl grafiğinin çubukları yıl süzgecidir.
- **İçindekiler:** En az 400 kelime ve 3 başlık olan yazıda metnin üstüne konur. Kopyası kenar çubuğunun son parçasıdır (`.kenar_icindekiler`); çubuğun sonu ekranda sabit kaldığı için okunan bölümü hep gösterir. Yazı çubuktan belirgin uzun değilse kopya gizlenir.
- **Kenar çubuğunun sırası:** Hakkımda (`Profile2`), Etiketler (`Label4`), Popüler Yazılar (`PopularPosts1`). Bu, kullanıcının Yerleşim'de kurduğu sıradır (27 Aralık 2026).
- **Parça başlıkları:** Turuncu tonlu rozet içinde simge, başlık ve sağa doğru sönen çizgi (`.bolum_basligi`). Simgeyi `widget-title` parçanın türüne göre seçer. Başlığı boş bırakılan popüler yazılar parçasında "Popüler Yazılar" yazar, öteki türlerde boş başlık hiç basılmaz.
- **Yorum kutusu** Blogger'ın çerçevesidir. İçi her zaman beyaz gelir; adresindeki `skin` değeri artık etkisizdir (Aralık 2026'da beş değerle denendi). Karanlık modda `stil.css` renkleri ters çevirir (`filter` + `mix-blend-mode: screen`). Profil resmini, tam üstüne çapalanan küçük bir daire (`.yorumlar_ic::after`) özgün rengine döndürür; Blogger kutunun düzenini değiştirirse dairenin yeri de değişmeli. Hesapsız yazarken üstte çıkan uyarı resmi aşağı iter; `tema.js` bunu Blogger'ın bildirdiği kutu boyundan anlar ve daireyi gizler (`resim_kaydi`). İfadeler çerçeveye doğrudan yazılamaz: panoya kopyalanır, imleç kutuda kaldığı için Ctrl+V yeter. Karanlık modda kutuya yazılan ifadeler de ters döner, yayınlanınca düzelir. Yalnız sıcak renkleri koruyan bir SVG süzgeci denendi: Chrome `filter: url(#…)` değerini başka siteden gelen çerçevede uygulamıyor, kutu bembeyaz kalıyor. Tek kesin çözüm kutuyu açık renk bırakmaktı; kullanıcı karanlık kalmasını seçti, uyarı notu da istemedi (28 Aralık 2026).
- **Footer'daki sosyal simgeler** `LinkList4` parçasından gelir. Bağlantının Blogger'daki adı simgenin adıdır (`steam`, `strava`), küçük harfle yazılmalı. Yeni bir ağ için önce `derle.mjs` listesine simge eklenir. Üzerine gelince çıkan marka rengi `stil.css` içindeki `[data-ag]` listesindedir; listede olmayan ağ turuncu olur.
- **Hayalmeyal daveti** (telif satırının üstündeki bisikletli bağlantı) `tema.xml` içindedir ve Serdar'ın arkadaşının bloğuna gider: `esersevinc.com.tr`. Gönüllü tavsiyedir, `nofollow` eklenmez.
- **Kod kutuları:** Yazıdaki her `<pre>` ile birden çok satırlı `<code>`, `tema.js` tarafından terminal görünümlü, renkli, satır numaralı ve kopyalanabilir kutuya çevrilir. Dış kütüphane yoktur; diller `DILLER`, tahmin kuralları `IPUCU` listesindedir. Dil tahmin edilir; kesin olsun istenirse yazıda `<pre><code class="language-python">` yazılır (`bash`, `docker`, `python`, `vb`, `yaml`, `js`, `ts`, `json`, `css`, `html`, `astro`, `cmd`). Kodun içindeki `<` işareti yazıda `&lt;` olmalı.
- **Giriş bölümü ana siteyle aynıdır:** `hero.html` ile üst menünün ölçüleri `src/components/Home.astro` ve `src/components/Header.astro`'dan alındı (yazı boyları, simgeler, logo, tema düğmesi, saydam menü). Oradaki değer değişirse burada da değiştir. Yalnız menü bağlantıları ve turuncu çerçeveli "Arama" düğmesi blog'a özeldir; düğmenin yazısı telefonda ve 1024-1159 piksel arasında gizlenir, simge kalır.
- **Yazı açıklaması:** Blogger yazının metnini head içinde vermiyor; 27 Aralık 2026'da canlıda denendi, yalnız başlık ve öne çıkan görsel dolu, `body`, `snippet` ve `snippets` boş. Açıklaması yazılmamış yazıda `description`'ı `tema.js` yazının ilk 160 karakterinden üretir (Google betiği çalıştırır), `og:description` ise blogun genel tanıtımıdır (paylaşım robotları betik çalıştırmaz). Paylaşımda özel metin isteniyorsa yazının "Arama açıklaması" alanı doldurulmalı.
- **Yıllar önce bu ay:** Ana sayfada listenin altında, içinde bulunulan ayın eski yazılarından en çok 8'i (önce her yıldan bir yazı). Bölümü `tema.js` kurar (`.gecmis`), ziyaretçi listenin sonuna yaklaşınca yüklenir; o ay yazı yoksa hiç çıkmaz. Kartlar zeminini ve bantlarını listedeki `.kart` sınıfından alır, genişlikleri listenin sütunlarıyla aynıdır; az yazı varsa ortalanır.
- **Ortak yazı dizini:** `tema.js` içindeki `dizinAl`, canlı arama ile "Yıllar önce bu ay"a veri verir; `arsiv.html` aynı `arama-v1` kaydını okur. Alan eklenir ya da çıkarılırsa iki dosya birlikte değişmeli.
- **Eski yazı notu (`.eski_yazi`):** Yayın tarihi en az 3 yıl eski ve teknik etiketli yazıda metnin üstünde çıkar. Etiketler `tema.js` başındaki `ESKIYEN` ve `ESKIMEYEN` listelerindedir; ikinci listeden bir etiket notu kapatır. Yayın tarihi esas alınır, çünkü güncelleme tarihi küçük düzeltmelerle de değişiyor.
- **Yorum daveti (`.yorum_daveti`):** En az 3 yıllık olup eski yazı notu almayan yazılarda, Yorumlar başlığının altında çıkar. Yorumu olan ve olmayan yazıda metni farklıdır; yorumu kapalı yazıda çıkmaz.
- **RSS ile takip et:** Footer'da sosyal simgelerin altındaki düğme; paneli `PANELLER.takip` kurar. Düzen ekranında gizlidir.
- **Rastgele yazı:** `arsiv.html` içindeki düğme, listede o an görünen yazılardan seçer.
- **Düzen (Yerleşim) ekranının görünümü:** Bölüm adları `b:section`'ın `name` değerinden, renkler ve açıklamalar `tema.xml` içindeki `b:template-skin`'den gelir; ziyaretçi bunları görmez. Bölüm `id`'leri değişmez, Blogger parçaları onlarla eşler. Girişin süsleri (`#home`) o ekranda gizlidir.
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

## 7. Yükleme ve Ölçümler

### Yükleme adımları

1. Blogger'da **Tema → Yedekle** ile canlı temayı indir. Bu adım atlanmaz.
2. Mümkünse önce boş bir deneme blogunda dene.
3. **Tema → HTML'yi düzenle** ekranında her şeyi silip `Serdar_Theme.xml` içeriğini yapıştır ve kaydet.
4. Blogger parça silineceğini söylerse listeye bak. Liste boş olmalı; bir ad varsa vazgeç, önce `tema.xml` içine aynı kimlikle ekle.
5. 8. bölümdeki canlı kontrolleri yap.
6. Sorun çıkarsa 1. adımdaki yedeği geri yükle.

### Ölçümler

Masaüstü (1440 px), temiz tarayıcı, canlı site, sayfa sonuna kadar kaydırılarak. Boyutlar sıkıştırılmıştır. Lighthouse puanı değildir. Eski sütunu 26 Aralık 2026'da ölçüldü ve ölçüm koşulları aynı olmayabilir.

| JavaScript | Eski tema | Şimdi (28 Aralık 2026) |
|---|---|---|
| Ana sayfa | 407 KB | 53 KB, tamamı Blogger (AdSense kapanınca 271 KB düştü) |
| Yazı | 413 KB | 61 KB; 59 KB'ı Blogger, 2 KB'ı yazıya gömülü Strava (AdSense kapanınca 271 KB düştü) |

Temanın kendi JavaScript'i (küçültülmüş 23 KB) sayfanın içindedir, tabloya girmez. Tema dosyası 511 KB'tan 236 KB'a indi.

---

## 8. Yapılacaklar

### Yüklemeden sonra canlıda denenecekler

İşaretliler 28 Aralık 2026'da canlıda otomatik denendi ya da kullanıcı tarafından yapıldı:

- [x] Blogger temayı hatasız kabul ediyor
- [x] Blogger'ın **Yerleşim** ekranı açılıyor ve bölümler görünüyor
- [ ] Yorum gönderilebiliyor, yanıt verilebiliyor
- [ ] İletişim formundan mesaj gidiyor
- [x] Süzgeç, "Diğer yayınlar" ve etiket sayfaları çalışıyor
- [x] Arama, arşiv ve 404 sayfaları doğru
- [ ] Yazının ortasında sağ alttaki düğme basılınca okunan yer kaymıyor (gizleyip gösterdiği denendi, kayma ölçülmedi)
- [ ] Kapaklı ve kapaksız birer yazı ile (kenar çubuğu açıkken ve gizliyken) sabit sayfa doğru görünüyor
- [ ] Sabit sayfalar (Hakkımda, Arşiv vb.) doğru görünüyor
- [ ] Telefon ve masaüstünde, aydınlık ve karanlık modda genel tur
- [ ] Arama açıklaması yazılmış bir yazıda `description` ve `og:description` o metni gösteriyor (`og:` etiketlerinin tekil olduğu denendi); hazır etiketlerin yerine `tema.xml` içindeki `openGraphMetaData` geçiyor
- [x] Yazıdaki `application/ld+json` geçerli ve yayıncı "Blogger" değil (`yazi_verisi`)
- [ ] Etiketsiz yazıda `BreadcrumbList` geçerli (etiketli yazı ve sabit sayfada denendi)
- [ ] "Düzenle" ve yorumlardaki "Sil" giriş yapmış blog sahibine görünüyor (ziyaretçiye görünmediği denendi)
- [ ] Ziyaretçi sayacı isteniyorsa Blogger ayarlarına ölçüm kimliği gir; şu an sayaç yok

### Site taraması (28 Aralık 2026)

85 yazı ve 7 sabit sayfa tarandı: hepsi açılıyor, `canonical` ve yapılandırılmış veri doğru, robots.txt, site haritası, ads.txt ve 404 sorunsuz. Bulunan eksikler:

- [x] RSS adresi (`/feeds/posts/default`) bir kumar sitesine yönleniyordu; blog sahibi yönlendirmeyi kaldırdı, 28 Aralık 2026'da doğrulandı
- [ ] El değiştirmiş siteye giden bağlantılar: `resimmotoru.com` (2009/06, "6 yıllık efsane"), `komikaze.net` (2005/10, "e-kart")
- [ ] Kırık iç bağlantı: 2016/12 "bilindik hikâye" yazısından `/2010/02/bulutlarin-uzerinde.html`
- [ ] 7 sayfada toplam 23 kırık görsel ya da çerçeve (Ramses serisi, Tekken, Acer Aspire, Buz Devri 3, 6 yıllık efsane, bisiklet, Steam indirimleri)
- [ ] 86 sayfada arama açıklaması yok; `tema.js` tarayıcıda üretiyor
- [x] Görselsiz sayfalar için temaya varsayılan `og:image` eklendi (`https://www.serdaryavuz.com/img/paylasim.jpg`, ana sitenin dosyası; silinmemeli). Tema Blogger'a yeniden yüklenince geçerli olur

### Sonraki iyileştirmeler

- [x] AdSense kapatıldı
- [ ] Yazı tiplerini Google yerine kendi adresimizden sunmayı değerlendir
- [ ] Canlıda Lighthouse çalıştır, çıkan bulguları gider
- [x] Görsel bağımlılığı bitti: girişin iki zemini ve avatar artık Blogger'dan geliyor (`tema/stil.css`, `tema/parcalar/hero.html`). Görseller Blogger'da yayımlanmamış bir taslak sayfada durur; **taslak ve içindeki görseller silinmemeli**. Adreste `-rw-v1` kalmalı: onsuz avatar 520 pikselde 94 KB yerine 586 KB iner. Görsel değişecekse yenisi yüklenip adresi buralarda değiştirilir
- [ ] `b:js='false'` ile Blogger'ın kendi betiğini (`widgets.js`, sıkıştırılmış 53 KB) kaldırmayı değerlendir. Yorum kutusu, yorum yanıtları ve iletişim formu bu betiğe bağlıdır, önce karşılıkları yazılmalı; arşiv ağacı ve reklamlar ayrıca denenmeli
- [ ] Kalıcı bir yerel önizleme aracı ekle. İlk denemeler, şablonu gerçek yazı verileriyle HTML'e çeviren geçici bir betikle yapıldı; betik depoda değil
- [x] Eski dosyalar kaldırıldı (28 Aralık 2026): önceki Tailwind teması, özgün Salbuta dosyaları, takip düğmeleri ve yüklenmiş görseller. Gerekirse `33ebeda` commit'inden geri alınır, ör. `git checkout 33ebeda -- blogger/Tailwind_Theme.xml`

### İş ne zaman bitmiş sayılır?

Yeni tema canlıda, yukarıdaki kontrollerin tamamı işaretli olduğunda.
