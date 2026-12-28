# Blogger Tema Geliştirme — AI Teknik Referansı

> **Hedef:** Blogger Layouts v3 + Widget v2 | **Dil:** Türkçe, kod/API adları İngilizce  
> **Kaynak kontrolü:** 27 Aralık 2026 | **Revizyon:** 1.0  
> **Kullanım:** Codex, Claude Code, Gemini, Antigravity ve diğer kodlama ajanları için tek dosyalık bağlam.  
> **Statü:** Google'ın resmî dil standardı değil; resmî Blogger yardım belgeleri, Blogger Kit ve Blogger Code PE üzerinden derlenmiş özgün teknik kılavuz. Başvuru dizini en sonda yer alır. Blogger üzerinde yeni bir canlı tema yükleme testi yapılmamıştır.

> **Bu depoda kullanım:** Genel Blogger sözlüğüdür, bu projenin kuralları değildir. Önce [agents.md](agents.md) okunur; çeliştikleri yerde agents.md geçerlidir. Dosya uzundur (yaklaşık 3.400 satır): tamamını yükleme, `grep -n '^## '` ile bölümleri bul ya da aradığın adı `grep` ile ara. EK B ve EK D tablolardan otomatik çıkarılmıştır, bazı satırlarda sütunlar kaymıştır; kuşkulu satırda bağlantılı kaynağa bak.

## 0. AJAN TALİMATLARI — önce bu bölümü oku

1. Yeni bir tema için Layouts v3 / Widget v2 hedefle. Kullanıcının mevcut teması v1/v2 ise otomatik migrasyon yapma; önce sürümü incele.
2. Blogger bir XML tabanlı, sunucu tarafında işlenen şablon sistemidir. React, Astro, JSX ve standart HTML ile aynı şablon dili değildir. Bunları derleme aracı olarak kullanabilirsin; nihai yükleme dosyası Blogger'ın kabul edeceği XML olmalıdır.
3. Bilinmeyen `data:` yolları, `b:` etiketleri, widget tipleri, includable adları, fonksiyonlar veya REST uç noktaları uydurma.
4. Bir veri alanını kullanmadan önce **kapsamını, widget sürümünü, türünü, hangi sayfada dolu olduğunu ve boşluk durumunu** denetle.
5. Eski Google yardım örnekleri ile güncel tema arasında fark varsa sürüme göre davran. Birincil kanıt sırası: mevcut blogdan alınan güncel tema yedeği ve canlı test; resmî destek belgesi; Blogger Kit / Blogger Code PE teknik gözlemleri. Bir kaynak tek başına kesinlik garantisi vermez.
6. Kullanıcının mevcut tema XML'ini, widget ID'lerini, `b:widget-settings` yapılarını, layout düzenini, yorum entegrasyonunu, reklam ve analiz ayarlarını gerekmedikçe koru. Değişiklikleri küçük ve geri alınabilir yap.
7. XML well-formed kontrolü (ör. `xmllint --noout theme.xml`), kod incelemesi ve ayrı bir test blogunda kaydedip sayfa senaryolarını dene. XML doğrulaması Blogger semantiğini doğrulamaz.
8. `b:css` / `b:js` anahtarlarını sadece bağlı oldukları özellikler araştırıldıktan sonra değiştir. Varsayılan JS'nin kaldırılması yorumlar, iletişim formu, paylaşım, bazı widget'lar ve düzenleyici davranışlarını etkileyebilir.
9. Dış veri istekleri, API anahtarları, OAuth, JSONP, üçüncü taraf scriptleri, erişilebilirlik ve performans için aşağıdaki güvenlik kurallarını uygula.
10. Bitirirken yapılan değişiklikleri, varsayımları, gerçekten yapılan testleri ve kalan belirsizlikleri raporla. Test etmediğin şeyi doğrulanmış diye gösterme.

**Kanıt türleri:** [G] Google dokümantasyonu; [O] Blogger Kit veya Blogger Code PE'de gözlemlenen davranış; [L] legacy/eskimiş; [T] bu kılavuzun önerdiği mühendislik uygulaması; [?] kesinlik yok, deneyerek doğrula. Bir öğenin adı dizinde bulunması, her sürümde ve kapsamda geçerli olduğu anlamına gelmez.

## 1. Mimari ve sürümler

| Nesil | XML kök işareti | Widget nesli | Örnekler |
|---|---|---|---|
| Layouts 1 | Sürüm işareti bulunmayabilir | 1 | İlk Layouts temaları |
| Layouts 2 | `b:version='2'` | Genellikle 1 | Simple, Watermark, Travel, Awesome Inc., Picture Window, Ethereal |
| Dynamic Views | `b:dynamicViews='true'` | Klasik | Eski dinamik görünümler |
| Layouts 3 | `b:layoutsVersion='3'` ve `b:defaultwidgetversion='2'` | 2 | Contempo, Soho, Emporio, Notable, Essential |

[O] V3, güncel olarak belgelenen modern tema neslidir. `b:templateVersion` tema dosyasının kendi sürüm bilgisidir; Blogger platformunun dili veya API sürümü değildir. `b:responsive='true'` tek başına responsive CSS üretmez.

### 1.1 İşleme mantığı
- Blogger tema XML'ini muhafaza eder; istek geldiğinde geçerli blog, sayfa, widget ve gönderi bağlamıyla ifadeleri değerlendirir.
- Sunucunun ürettiği çıktı HTML/CSS/JS'dir. Tarayıcıda kaynak koduna bakmak şablonun orijinal XML'ini göstermez.
- `b:section` / `b:widget` sunucu tarafı düzen; `b:includable` yeniden kullanılabilen markup; `b:include` çağrı; `expr:` dinamik attribute; `data:` değer erişimi.
- Dashboard Layout değişiklikleri XML içindeki bölüm/widget yerleşimini ve yapılandırmasını etkileyebilir. Tema yedeğini kaydetme sonrası tekrar indirip diff al.

### 1.2 Kök eleman ve namespace

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns='http://www.w3.org/1999/xhtml'
      xmlns:b='http://www.google.com/2005/gml/b'
      xmlns:data='http://www.google.com/2005/gml/data'
      xmlns:expr='http://www.google.com/2005/gml/expr'
      b:layoutsVersion='3'
      b:defaultwidgetversion='2'
      b:responsive='true'
      expr:lang='data:blog.locale'
      expr:dir='data:blog.languageDirection'>
```

Bu yalnızca kök örneğidir, tek başına yüklenebilir tema değildir. `xmlns:b`, `xmlns:data`, `xmlns:expr` XML ad alanlarını tanımlar. Kök için ayrıca `b:css` (varsayılan CSS), `b:js` (varsayılan JS), `b:templateUrl`, `b:templateVersion` bilgileri vardır. `b:version`, `b:dynamicViews`, `b:render` klasik nesle aittir; modern temada taşımaya gerek yoktur.

### 1.3 XML ile HTML arasındaki kritik farklar

| Yapılacak | Yapılmayacak |
|---|---|
| `<img src='x.png' alt=''/>` | Kapatılmayan `<img>` |
| `<input name='q' type='search'/>` | Kapatılmayan void tag |
| `href='/search?q=test&amp;max-results=8'` | Çıplak `&` |
| `cond='data:i &lt; 5'` | Attribute içinde çıplak `<` |
| `&#160;` ve `&#169;` | XML DTD'de tanımlı olmayan `&nbsp;`, `&copy;` |
| `<script>... </script>` | Kendi kendine kapanan script ile HTML davranışına güvenmek |
| CSS/JS metninde gerektiğinde CDATA | Markup içinde kaçışsız `&` veya `<` |

XML'de normalde beş tanımlı karakter varlığı vardır: `amp`, `lt`, `gt`, `apos`, `quot`. CDATA içinde XML kodu çalıştırmaya kalkma: `<data:.../>` bir CDATA metninde şablon etiketi olarak işlenmez. CDATA `]]>` ile kapanır. Bir CSS/JS şablon dizgesi içine dinamik değer yerleştirirken bağlama uygun kaçış yöntemini kullan.

### 1.4 En küçük özgün başlangıç iskeleti

Aşağıdaki örnek test blogunda denenmesi gereken bir başlangıçtır; hazır prodüksiyon teması değildir. Blogger varsayılan Blog widget markup'ını oluşturabilir. Kullanıcıya özgü eski widget verilerini silmeden uyarlayın.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html b:layoutsVersion='3' b:defaultwidgetversion='2'
      b:responsive='true'
      expr:lang='data:blog.locale'
      expr:dir='data:blog.languageDirection'
      xmlns='http://www.w3.org/1999/xhtml'
      xmlns:b='http://www.google.com/2005/gml/b'
      xmlns:data='http://www.google.com/2005/gml/data'
      xmlns:expr='http://www.google.com/2005/gml/expr'>
  <head>
    <b:include data='blog' name='all-head-content'/>
    <meta content='width=device-width, initial-scale=1' name='viewport'/>
    <title><data:blog.pageTitle/></title>
    <b:skin><![CDATA[
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, sans-serif; }
      .site { max-width: 72rem; padding: 1rem; margin: auto; }
      img { max-width: 100%; height: auto; }
      a:focus-visible { outline: 2px solid currentColor; }
    ]]></b:skin>
  </head>
  <body>
    <div class='site'>
      <header>
        <b:section id='header' class='header' maxwidgets='1' showaddelement='no'>
          <b:widget id='Header1' type='Header' locked='true' version='2'/>
        </b:section>
      </header>
      <main id='maincontent'>
        <b:section id='main' class='main' maxwidgets='1' showaddelement='no'>
          <b:widget id='Blog1' type='Blog' locked='true' version='2'/>
        </b:section>
      </main>
      <aside>
        <b:section class='sidebar' id='sidebar'/>
      </aside>
      <footer>
        <b:section class='footer' id='footer'/>
      </footer>
    </div>
  </body>
</html>
```

Bu iskeletin amacı XML yerleşimi göstermek; `all-head-content` çıktısını inceleyerek viewport vb. tekrarları kaldır ve 404/yorum/SEO gibi işlevleri test et.

## 2. Bölümler, widget'lar ve yeniden kullanım

### 2.1 b:section

`<b:section id='sidebar' class='sidebar' name='Kenar çubuk' maxwidgets='5' showaddelement='yes'/>`

| Attribute | Kural |
|---|---|
| `id` | Zorunlu, eşsiz, sabit; harf/rakam en güvenli seçim. `expr:id` kullanma. |
| `class` | CSS ve tema değiştirme eşlemesi için |
| `name` | Layout editöründeki açıklayıcı ad [O] |
| `maxwidgets` | O bölümdeki widget kapasitesi |
| `showaddelement` | Gadget ekleme arayüzü; `yes/no` veya bazı sürümlerde `true/false` |
| `preferred` | Ana bölüm işareti [O] |
| `cond` | Bölümün görüntülenme koşulu [O] |
| `tag` | Render wrapper türü [O], normalde div |
| `ads` | Reklam bölümü işareti [O] |
| `growth` | Klasik Layout davranışı [L] |

İçerik doğrudan widget'lardan oluşur; normal HTML başlığı, grid container, aside veya dekorasyon bölümün dışında tutulmalı. İç içe section ve widget içinde section oluşturma. Bölüm görünürlüğü ile Layout'ta düzenlenebilirlik birbirinden farklıdır; koşullu gizleme için `cond` yaklaşımını ve Layout senaryosunu test et.

### 2.2 b:widget

```xml
<b:section id='menubar' class='header'>
  <b:widget id='LinkList1' type='LinkList' title='Menü'
            version='2' locked='false' visible='true'>
    <b:includable id='main'>
      <nav aria-label='Ana menü'>
        <ul>
          <b:loop values='data:links' var='link'>
            <li><a expr:href='data:link.target'><data:link.name/></a></li>
          </b:loop>
        </ul>
      </nav>
    </b:includable>
  </b:widget>
</b:section>
```

- `id` eşsiz, tür + sayı biçimi (ör. `Blog1`, `HTML2`) güvenlidir. ID değiştirme veri taşınmasına/yeniden oluşturmaya neden olabilir.
- `type` zorunludur. `title` düzenleyicinin başlığı; `locked` kaldırma/taşıma davranışı; `visible` aç/kapat; `version` veri ve markup sözleşmesi; `cond` istek bağlamı.
- `mobile` ve `pageType` klasik davranıştır; v3'te `data:view` koşulları ve CSS media query kullan.
- `b:widget-settings` en fazla bir kez ve `b:widget-setting name='...'` altında bulunur. Her tipin kabul ettiği ayar adı farklıdır; tahmin etme.
- `b:includable id='main'` widget'ın giriş noktasıdır. Kendi markup'ı verilmezse Blogger yerleşik tanımları kullanabilir. Varsayılanları bazı widget'larda korumak daha güvenlidir.
- Render edilen wrapper'ı CSS ile `#LinkList1`, `.widget.LinkList` gibi seçebilirsin; gerçek DOM'u kontrol et.

### 2.3 b:includable / b:include
- `id` tanımın adı, `var` çağrının verdiği verinin yerel adı. `b:include name` çağrıyı seçer, `data` bağlamı taşır, `cond` koşulu uygular.
- Yerel includable yalnızca ilgili widget/defaultmarkup kapsamında; widget dışında rastgele `b:includable` yazmak hatalıdır.
- Bir değer veya harita geçilebilir (veri ifadesi içinde `data:` kullanılır). Tanımın beklediği alanların çağrıda bulunması şarttır.
- `super.<includable adı>` bazı override'larda alttaki varsayılan markup'a başvurur; gerçekten bulunduğunu sürüm ve widget türünde kontrol et.

```xml
<b:includable id='main'>
  <b:loop values='data:posts' var='entry'>
    <b:include name='miniCard' data='entry'/>
  </b:loop>
</b:includable>
<b:includable id='miniCard' var='item'>
  <article>
    <h2><a expr:href='data:item.url'><data:item.title/></a></h2>
  </article>
</b:includable>
```

Örnek bir Blog widget'ının içine yerleştirilmelidir. Verilen `entry`, include içindeki `item` olarak kullanılır.

### 2.4 b:defaultmarkups / b:defaultmarkup

`b:defaultmarkups` birden çok varsayılan markup tanımı içerir. Her `b:defaultmarkup type='...'>` aynı widget tipindeki örneklerin ortak includable tanımlarını değiştirebilir. `Common` genel kullanılabilir bileşenler oluşturur; widget yaşam döngüsü ve varsayılan markup ile karışmasını önleyecek isimler seç. Birden fazla tip belirtmenin kurallarını ilgili referanstan kontrol et.

```xml
<b:defaultmarkups>
  <b:defaultmarkup type='Common'>
    <b:includable id='siteHomeLink'>
      <a expr:href='data:blog.homepageUrl'>Ana sayfa</a>
    </b:includable>
  </b:defaultmarkup>
</b:defaultmarkups>
```

İstediğin konumda `<b:include name='siteHomeLink'/>` çağır. Yerleşik Common adlarından örnekler: `widget-title`, `skipNavigation`, `responsiveImage`, `responsiveImageStyle`, `postMetadataJSON`, `postSnippet`, `maybeAddShareButtons`, `noContentPlaceholder`, `openGraphMetaData`, `svgIcon`. Bunları yeniden tanımlamadan önce beklentilerini incele.

## 3. XML şablon dili — etiket sözlüğü

| Etiket | Ana attribute | İşlev / kısıt |
|---|---|---|
| `b:if` | `cond` | Koşullu render; Javascript if değildir. |
| `b:elseif` / `b:else` | `cond` / yok | `b:if` içinde kendiliğinden kapanır. |
| `b:switch` | `var` | Değeri birden fazla duruma ayırır. |
| `b:case` / `b:default` | `value` / yok | Switch içinde ayraç. |
| `b:loop` | `values, var` | Liste/range tekrar; `index, reverse` isteğe bağlı. |
| `b:with` | `value, var` | Yerel, sınırlı kapsamda ifade sonucu. |
| `data:x` | — | Bir veri alanının çıkışı, `<data:x/>`. |
| `b:eval` | `expr` | Hesaplanan değer çıktısı. |
| `expr:ATTR` | ifade | Dinamik HTML attribute. |
| `b:attr` | `name; value, cond` | Üst HTML elemanına attribute üretir/değiştirir. |
| `b:class` | `name; cond` | Üst elemanın class'ına dinamik ifade ekler. |
| `b:tag` | `name; expr:name, cond` | Dinamik eleman adı, şartlı wrapper. |
| `b:message` | `name` | Yerelleştirilmiş mesaj şablonu. |
| `b:param` | `value; name` | Message içindeki parametre. |
| `b:comment` | `render` isteğe bağlı | Geliştirici notu; normalde çıktıya gelmez. |
| `b:skin` | `version` isteğe bağlı | Ana CSS / Theme Designer; tek tanım. |
| `b:template-skin` | — | Layout düzenleyici için CSS. |
| `b:template-script` | `name; async, inline, version` | Blogger'a özgü script yükleme (ileri kullanım; kaynak ve bağımlılık kontrolü). |

Klasik-only: `b:section-contents`, `b:variable` ve `macro:includable/ include/ param/ if/ else`. Yeni v3 projesinde kullanma. [Kaynak: Blogger Kit /reference/elements; Google Widget Tags.]

### 3.1 Koşullar ve switch

```xml
<b:if cond='data:view.isHomepage'>
  <h1><data:blog.title/></h1>
<b:elseif cond='data:view.isPost'/>
  <h1><data:view.title/></h1>
<b:else/>
  <h1><data:blog.pageTitle/></h1>
</b:if>

<b:switch var='data:view.type'>
  <b:case value='feed'/>
  <p>Yayın listesi</p>
  <b:case value='item'/>
  <p>İçerik</p>
  <b:default/>
  <p>Sayfa bulunamadı</p>
</b:switch>
```

İlk `b:if` açılışı kapanan `</b:if>` ile eşleşir. `b:elseif` ve `b:else` aç/kapa bloğu değildir, ayırıcıdır. `cond` zaten ifadedir, `expr:cond` ile değiştirme.

### 3.2 Döngü, indeks ve yerel değişken

```xml
<b:loop values='data:post.labels' var='label' index='idx'>
  <a expr:href='data:label.url'><data:label.name/></a>
  <b:if cond='data:idx != data:post.labels.length - 1'>, </b:if>
</b:loop>

<b:with var='displayTitle' value='data:view.title ?: data:blog.title'>
  <h2><data:displayTitle/></h2>
</b:with>
```

`data:idx` örneğinde indeks 0 tabanlıdır. Loop değişkenini dış kapsamda kullanma; `b:with` dışarıya değer atamaz. `reverse` desteklenen durumda ifadeyle listedeki sırayı ters işler. Büyük liste veya range üretirken sınırları kontrol et. Örn. `<b:loop values='2 to 4' var='n'><data:n/></b:loop>`: kapsayıcı aralık 2, 3, 4 değerlerini verir; azalan aralık da mümkündür [G].

### 3.3 Çıktı ve attribute

```xml
<h2><data:blog.title/></h2>
<p><b:eval expr='data:blog.title + " — Arşiv"'/></p>
<a expr:href='data:blog.homepageUrl'>Ana sayfa</a>
<body>
  <b:class cond='data:view.isHomepage' name='home'/>
  <b:attr cond='data:view.isPost' name='data-page-kind' value='post'/>
</body>
```

`data:` ve `b:eval` bağlam türünü koruyabilir; HTML veri (özellikle `post.body` ve HTML widget içeriği) düz metin ile aynı değildir. `expr:href` yerine `href='data:...'` sabit string üretir. `b:attr` ve `b:class` hedef elemanın doğrudan çocuğu olmalıdır. Hedef wrapper'ın gerçekten oluştuğunu çıktı DOM'unda test et.

### 3.4 Dinamik etiket ve mesaj

```xml
<b:tag expr:name='data:view.isSingleItem ? "h1" : "h2"'>
  <data:view.title/>
</b:tag>
<b:message name='messages.numberOfComments'>
  <b:param name='numComments' expr:value='data:post.numberOfComments'/>
</b:message>
<b:comment>Yalnızca tema geliştirme notu</b:comment>
```

`b:message` parametreleri bilinen mesaj sözleşmesine göre isimlendirilir; her mesaj parametre almaz. `data:messages.home` gibi basit metin anahtarları doğrudan basılabilir. `b:tag` dış HTML davranışını da etkileyeceği için semantik başlık yapısını ve erişilebilirliği koru. HTML yorumları ve CDATA yorumları genellikle tarayıcıya ulaşabilir; parola/anahtar gibi sırları tema yorumlarına yazma.

## 4. Blogger expression dili

### 4.1 Değerler ve erişim
- String, sayı, boolean, liste ve map değerleri bulunur. `data:blog.title`, `data:view.search.label`, `data:post.labels[0].name` nokta ve indeks ile erişim örneğidir.
- İfadeleri XML attribute içinde tek tırnakla sarıp stringlerde çift tırnak kullanmak okunabilirliği artırır.
- Liste ve map sözdizimi JavaScript ile kısmen benzer ancak aynı değildir; özellikle boş `{}`, quoted key ve üyeye erişim davranışlarını kontrol et.
- Eksik veri çoğu çıktıda boş dönebilir; her operatör veya fonksiyon eksik değeri kabul etmez. Önce koşul ile kontrol et, sonra işlevi çağır.
- Özel veri yolları için `data:`; lambda parametresi ise ilgili ifadenin yerel bağlamındadır. JavaScript `?.`, `??`, `Array.prototype.map`, nesne spread, npm fonksiyonları Blogger DSL'de varsayılmamalıdır.

### 4.2 Operatörler

| Aile | Tokenlar |
|---|---|
| Aritmetik / birleştirme | `+ - * / %` |
| Karşılaştırma | `== != &lt; &lt;= > >=`; `eq neq lt lte gt gte` |
| Mantık | `and or not` / `!`, bazı gözlemlerde `&& ||` (XML'de ampersand escape) |
| Üyelik | `in`, `contains` |
| Üçlü | `koşul ? değer1 : değer2` |
| Fallback (Elvis) | `a ?: b` |
| Lambda | `any all none count filter map first`, `where select` alias [O] |
| Liste kesme | `take skip` |

Aritmetik çıkarma operatörünün iki yanına boşluk koy; tire veri adının parçası sanılabilir. Toplama ile string birleştirme aynı tokenı kullanır, sayısal grupları parantezle. Blogger'ın precedence'ı JavaScript'ten farklı olabilir; birleşik koşulları parantezle açık yaz. Range ve fonksiyon biçimli operatör deneyleri için ilgili kaynak sayfaları.

```xml
<b:if cond='data:view.isPost and (data:post.numberOfComments > 0)'>
  <b:eval expr='data:post.numberOfComments'/>
</b:if>
<b:if cond='data:view.type in {"feed", "item"}'>...</b:if>
```

### 4.3 Lambda ve liste işlemleri [O]

Lambda şekli `liste filter (x => x.someField == "value")`. Alan yolu, lambda'nın öğe türüne uygun olmalıdır.

```xml
<b:with var='menu' value='data:widgets first (w => w.type == "LinkList")'>
  <b:if cond='data:menu'>
    <span><data:menu.title/></span>
  </b:if>
</b:with>
<b:loop var='label' values='data:post.labels take 3'>
  <span><data:label.name/></span>
</b:loop>
```

| İşlem | Dönüş |
|---|---|
| `any` / `all` / `none` | boolean |
| `count` | sayı |
| `filter` / `where` | filtrelenmiş liste |
| `map` / `select` | dönüştürülmüş liste |
| `first` | ilk eşleşen öğe veya eksik değer |
| `take` / `skip` | liste dilimi |

Boş liste / veri yok durumlarını ayrıca dene; özellikle `all` için anlam farklılaşabilir. Fonksiyon formunda `take(list,n)` ve `skip(list,n)` belgelenmiştir; `filter(...)`, `map(...)` gibi JavaScript tarzı çağrılar uydurma. İşlem zinciri ve iç içe lambdaları parantezle açıkla.

### 4.4 Yerleşik fonksiyonlar [O]

| Fonksiyon | Kullanım |
|---|---|
| `path(url,path)` | URL yolunu değiştirme |
| `params(url,map)` | Sorgu parametrelerini oluştur/değiştir |
| `appendParams(url,map)` | Mevcut sorguya parametre ekle |
| `fragment(url,name)` | Hash/anchor ayarla |
| `format(date,pattern)` | Blogger tarih türünü biçimlendir |
| `resizeImage(image,width,ratio?)` | Desteklenen görselin boyutunu ve isteğe bağlı kırpmasını ayarla |
| `sourceSet(image,widths,ratio?)` | Responsive `srcset` değeri üret |
| `snippet(text,options?)` | İçeriği metin özeti olarak kısalt |

İlgili fonksiyonlar Blogger Kit'te gözlemlenmiş, Google tarafından her biri ayrı resmî API olarak belgelenmemiştir. `format` için string yerine Blogger date değeri ver; UTC/yerel saat farkını kontrol et. `params` map alır. `resizeImage` için `isResizable` kontrolü, yoksa fallback; `snippet` için uzunluk ve link/satır sonu davranışını ayarla. Örnekler:

```xml
<b:eval expr='format(data:post.date, "dd.MM.yyyy")'/>
<b:eval expr='snippet(data:post.body, {length: 120, links: false, linebreaks: false})'/>
<a expr:href='params(data:blog.searchUrl, {q: "tema"})'>Tema ara</a>
```

### 4.5 Tip özellikleri (suffix) [O]
- String: `length`, `size`, `escaped`, `jsEscaped`, `jsonEscaped`, `cssEscaped`.
- URL: `canonical`, `https`, `http`, `raw`.
- Image: `isResizable`, `isYoutube`, `youtubeMaxResDefaultUrl`, `originalWidth`, `originalHeight`, boyutlandırılmış sonuçta `width` ve `height`.
- Date: `iso8601`, `year`, `month`, `day`, `dayOfMonth`, `dayOfWeek`, `dayOfYear`.
- Locale: `language`, `country`, `variant`, `script`, `name`, `languageDirection`, `languageAlignment`.
- List: `length`, `size`, `first`, `last`, `empty`, `notEmpty`, `isEmpty`, `any`.
- Skin: renk kanalları/alpha, background image/color, font size/family. Her suffix her veri türüne uygulanmaz.

## 5. Veri kapsamı ve sayfa bağlamı

### 5.1 Global ve yerel alanlar

| Sözlük | Kullanım |
|---|---|
| `data:blog` | Blog kimliği, URLs, ayarlar, dil, servisler, eski page fields |
| `data:view` | Geçerli istek türü, başlık, açıklama, görsel, arama/arşiv ve flag |
| `data:widgets` | Widget özeti; global, tipi/ID'si ile seçim; bütün widget iç verisini içermez |
| `data:widget` | Şu an işlenen widget'ın meta bilgisi |
| `data:this / data:top` | İçerik bağlamı, ilgili kapsam kurallarını kontrol et |
| `data:messages` | Genel yerelleştirilmiş metinler |
| `data:skin.vars` | Theme Designer değişkenleri |
| `data:template` | Tema metadata, tür ve varyant |
| `data:posts` | Blog widget'ında geçerli isteğin gönderileri; FeaturedPost/PopularPosts'ta farklı alt küme |
| `data:post` | Döngüde veya includable'da post alias; head içinde bazı alanları olabilir, her yerde tam nesne varsayma. |
| `data:title / data:content` | İlgili widget tanımına göre farklı anlam |

`data:widgets.Blog.first.posts` global özet alanları (ID, başlık, featuredImage, showInlineAds vb.) sunabilir; Blog widget'taki tam HTML body, yorumlar ve tüm yazar bilgilerini buradan bekleme. `data:widgets` listesinin boş olabileceğini unutma.

### 5.2 Sayfa türleri matrisi (v3)

| İstek | `data:view.type` | Öncelikli flag | `data:blog.pageType` (legacy) |
|---|---|---|---|
| Ana sayfa, ilk liste | feed | isHomepage ve isMultipleItems | index |
| Genel yayın listesi /search | feed | isSearch ve isMultipleItems | index |
| Etiket /search/label/... | feed | isLabelSearch, isSearch | index |
| Metin araması /search?q=... | feed | isSearch | index |
| Tarih arşivi /YYYY/MM/ | feed | isArchive | archive |
| Gönderi /YYYY/MM/slug.html | item | isPost ve isSingleItem | item |
| Statik sayfa /p/slug.html | item | isPage ve isSingleItem | static_page |
| 404 | error | isError | error_page |
| Dashboard önizleme | Bağlama göre | isPreview | Değişir |
| Layout editörü | Bağlama göre | isLayoutMode | Değişir |

`isHomepage` sayfalamanın her parçasında true değildir; tarih arşivi arama sayfasıyla aynı değildir. `isSingleItem` post ve static page'i birlikte seçer; yalnızca makale için `isPost`. `data:view.isMobile` modern temalarda güvenilir layout ayrımı değildir; responsive CSS kullan. Sayfanın query veya label içerdiğini ayırmak için `data:view.search.query` / `data:view.search.label` değerlerini kontrol et. Reserved yolların bazıları normal tema render'ından geçmeyebilir; 404 özelleştirmesi bütün Blogger sistem uçlarına uygulanmaz.

### 5.3 data:blog — pratik sözlük
- Kimlik: `blogId, title, homepageUrl, url, searchUrl, blogspotFaviconUrl, bloggerUrl`.
- Dil: `encoding, languageDirection, locale, localeUnderscoreDelimited`.
- Sayfa/legacy: `pageType, pageName, pageTitle, postId, pageId, searchLabel, searchQuery, metaDescription, postImageUrl, postImageThumbnailUrl, view`.
- Canonical URL için modern tercih `data:blog.url.canonical` veya `data:view.url.canonical`.
- İçerik ve erişim: `adultContent, isPrivate, isPrivateBlog, jumpLinkMessage, hasCustomJumpLinkMessage`.
- Feed/servis: `feedLinks, adsenseClientId, adsenseHostId, adsenseHasAds, adsenseAutoAds, analyticsAccountNumber, analytics4`.
- Paylaşım: `sharing.platforms` öğeleri `key, name, shareMessage, target`.
- Mobil/eskimiş: `isMobile, isMobileRequest, mobileClass`; G+ ve Dynamic Views kalıntılarını yeni işlevlere bağlama.

### 5.4 data:view — güncel sayfa sözlüğü
`type, title, description, url, featuredImage, postId, pageId`; `isHomepage, isMultipleItems, isSingleItem, isPost, isPage, isSearch, isLabelSearch, isArchive, isError, isPreview, isLayoutMode, isMobile`; `search.query, search.label, search.resultsMessage, search.resultsMessageHtml`; `archive.year, archive.month, archive.day, archive.rangeMessage`. Eksik olan bir flag her zaman açık false değeri olarak gelmeyebilir; güvenli koşul kullan.

### 5.5 Post veri modeli ve v1 → v2

| Amaç | Widget v1 | Widget v2 |
|---|---|---|
| Yazar | `author` (string) | `author.name` |
| Yazar URL | `authorProfileUrl` | `author.profileUrl` |
| Biyografi | `authorAboutMe` | `author.aboutMe` |
| Yazar foto | `authorPhoto` | `author.authorPhoto.image` |
| Gönderi özeti | `snippet / longSnippet` | `snippets.short / snippets.long` |
| Ana görsel | `firstImageUrl` | `featuredImage` |
| Tarih | `timestamp / timestampISO8601` | `date / date.iso8601` |
| Düzenleme tarihi | `lastUpdatedISO8601` | `lastUpdated.iso8601` |
| Yorum sayısı | `numComments` | `numberOfComments` |
| Yorum URL | `addCommentUrl` | `commentsUrl` |
| Paylaşım | `sharePostUrl` | `shareUrl` |

İki sürümde çoğunlukla `id, title, body, url, link, enclosures, thumbnailUrl, labels, hasJumpLink, isFirstPost, isDateStart, allowComments` gibi alanlar bulunur; geçerlilik için aşağıdaki indeks ve tekil veri sayfalarını kontrol et. `post.id` gibi büyük sayısal ID'leri JS'de kayıpsız string olarak muhafaza et. `post.body` HTML'dir; düz metne çevirmek için snippet kullan, JSON içinde doğru escape uygula.

### 5.6 Widget ve byline verisi

`data:widget.instanceId, sectionId, type, version`. Global `data:widgets` entry alanları `id, type, sectionId, title` ve tipe özel alanlar. Blog byline alanlarında `headerByline.items`, `footerBylines`, `allBylineItems`; öğe adı `author, timestamp, comments, labels, location, share, icons` olabilir. `data:widget` ile widget'ın dışındaki global özet aynı şekil değildir.

### 5.7 Yerelleştirme ve Theme Designer verileri
`data:messages` anahtarlarını basit etiket veya parametreli message ile kullan. Çeviri metnini hardcode etmek yerine dil desteği ver. `data:skin.vars` isimleri CSS'deki noktalı adları genellikle alt çizgiye dönüştürür: `body.text.font → body_text_font`. `data:skin.override` kullanıcı ek CSS bilgisi olarak incelenebilir. `data:template.name, localizedName, variant, variantId, isResponsive, isCustom` meta alanlarıdır; `isAlternateRendering` belirsizdir.

## 6. Tema CSS'i, Theme Designer, responsive tasarım

### 6.1 Skin / template-skin ayrımı

`b:skin` bir ana stil kaynağıdır; tek adet, body dışında, çoğunlukla head içinde. `b:template-skin` dashboard Layout görünümü için ayrı stil. Blogger'ın widget CSS'si açık ise onu tamamen yeniden tanımlamadan önce tarayıcıdaki öncelik ve kaskad sırasını incele.

```xml
<b:skin><![CDATA[
/*
<Variable name="keycolor" description="Vurgu" type="color"
          default="#2563eb" value="#2563eb"/>
<Group description="Genel">
  <Variable name="body.text.font" description="Yazı tipi" type="font"
            default="normal 400 16px Arial, sans-serif"
            value="normal 400 16px Arial, sans-serif"/>
</Group>
*/
:root { --accent: $(keycolor); }
body { font: $(body.text.font); }
a { color: var(--accent); }
]]></b:skin>
```

`Variable` tanımı CSS metni içindeki özel Blogger deklarasyonudur; kaynak Blogger Kit sayfasına göre çift tırnaklı well-formed variable/group tanımları kullan. `$(name)` tercih edilir; klasik belgelerde `$name` görülür. Runtime XML'de `data:skin.vars.body_text_font`. Theme Designer değeri ve CSS custom property iki ayrı sistemdir.

### 6.2 Değişken tipleri ve doğrulama

| Tip | Öneri |
|---|---|
| color | hex/rgb/rgba/transparent, isim gibi her CSS rengini kabul etmesi beklenmez |
| font | geçerli CSS font bileşimi: weight, size, family vb. |
| length | 0 ya da çoğunlukla px/em; rem/%/vh gibi birimlerin slider tarafından kabulünü varsayma |
| background | renk/görsel/repeat/attachment/position bileşenleri |
| string | metin tabanlı ayar; güvenli tüket |
| url | kaynak URL |
| automatic | Blogger yön bilgisi startSide/endSide |

`name, description, type, default` gerekli; `value`, `hideEditor`, `min/max` ve bazı tipe özgü `color, red/green/blue, family/size, variants` alanları desteklenebilir. `Group` açıklaması ve isteğe bağlı CSS selector alır. `keycolor, body.background, body.background.color, startSide/endSide` özel anlam taşıyabilir. Sayı slider'ı ile basit özellik anahtarı yapılabilir; string ayarlarında injection kontrolü yap.

### 6.3 Responsive ve erişilebilirlik [T]
CSS Grid/Flex, `max-width`, `clamp()`, media query, mantıksal CSS özellikleri kullan; RTL için `dir` ve `margin-inline`. Mobil drawer, dark mode, arama ve menü butonlarını klavyeyle kullanılabilir, `aria-expanded` doğru, focus görünür olacak şekilde tasarla. Semantik `header/nav/main/article/aside/footer`, form label, skip link, yeterli kontrast gerekir. Görselde anlamlı alt metin, dekorasyonda boş alt. Hareket azaltma için `prefers-reduced-motion`; kullanıcının tema seçimini güvenli localStorage ile tutabilirsin, storage yoksa fallback.

## 7. Gerçek işlevleri oluşturma kılavuzları

### 7.1 Head, SEO, sosyal kart, yapılandırılmış veri
- `all-head-content` yerleşik includable'ı Blogger zorunlu/varsayılan metadata ve bağlantılarının bir kısmını sağlar. Hangi tag'ları ürettiğini DOM'da tespit et; duplicate canonical, description, favicon, OG ve viewport istemiyoruz.
- Bir `title`; sayfa bağlamına göre blog başlığı, post/page başlığı veya arama/etiket bilgisi ile oluştur. `data:view.title`, `data:blog.pageTitle`, `data:view.description`, `data:view.url.canonical` temel alanlardır.
- Canonical adresleri `?m=1`, preview veya takip parametreleri ile karıştırma. Meta description boş ise güvenli fallback. 404'te aldatıcı indexleme yapma; Blogger'ın robots ayarlarına saygı göster.
- Open Graph: `og:title, og:description, og:url, og:type, og:image`; sosyal kart `twitter:card` ve uygun görsel. Post/page/anasayfa ayrımını ve default image'i test et.
- JSON-LD için uygun `BlogPosting`/`Article`, `WebSite` ve gerekiyorsa `BreadcrumbList`; görünen içerikle tutarlı gerçek URL, yayın tarihi, yazar ve görsel. Sırf zengin sonuç için sahte rating/author/date üretme.
- `postMetadataJSON` gibi built-in includable kullanıyorsan kendi Article schema'nı iki kez ekleme. JSON string içine dinamik değer `jsonEscaped` ile yerleştirilir; parse edilirliği ve </script> kapanışını test et.
- Google Search Console URL Inspection, Rich Results Test ve HTML head incelemesi; canonical ve robots onu etkileyen Blogger ayarlarıyla çakışmamalı.

### 7.2 Sayfa yerleşimi
Ana sayfa hero/list, post detay, statik sayfa, etiket/arama, arşiv ve 404 için ayrı koşullu bölgeler; `Blog1` ana içeriğinin bulunduğu bölüm kalıcı. `b:section cond` kullanarak seçici görünüm oluştur; kullanıcı dashboard'da gadget yönetebilmeli. Sonuçsuz arama için kullanıcıya yeni arama/giriş bağlantısı; 404 gerçek HTTP durumunu koru. CSS'de `body`'ye sayfa sınıfları eklemek daha temizdir; data:view flag'lerini `b:class` ile kullanabilirsin.

### 7.3 Kart, makale, görsel, snippet

```xml
<b:includable id='cardExample' var='post'>
  <article class='post-card'>
    <b:if cond='data:post.featuredImage'>
      <b:if cond='data:post.featuredImage.isResizable'>
        <img expr:src='resizeImage(data:post.featuredImage, 640, "16:9")'
             expr:srcset='sourceSet(data:post.featuredImage, [320, 640, 960], "16:9")'
             sizes='(max-width: 600px) 100vw, 320px'
             width='640' height='360' loading='lazy' alt=''/>
      <b:else/>
        <img expr:src='data:post.featuredImage' loading='lazy' alt=''/>
      </b:if>
    </b:if>
    <h2><a expr:href='data:post.url.canonical'><data:post.title/></a></h2>
    <p><b:eval expr='snippet(data:post.snippets.long, {length: 140, links: false, linebreaks: false})'/></p>
  </article>
</b:includable>
```

Bu widget v2 post bağlamında kullanılan özgün örnektir. Başlık linki ile aynı amaca sahip dekoratif kart görseli boş alt kullanabilir; anlamlı bağımsız görseller için uygun alt ekle. LCP/hero görselinde lazy yükleme kullanma. Kaynağı olmayan/yüklenemeyen görsel için güvenli placeholder ya da görselsiz layout. Harici URL'lere Blogger boyut parametresi körlemesine ekleme; `isResizable` ve `isYoutube` kontrolü. YouTube için video thumbnail'i ve gerçek videoyu birbirine karıştırma.

### 7.4 Post body, tarih ve etiketler
Liste sayfasında kart/özet, item sayfasında tam `<data:post.body/>`. HTML içeriği korunur; özet için `snippet`. `hasJumpLink` / `data:blog.jumpLinkMessage` ve `fragment` ile #more senaryoları. `date.iso8601` semantik `time datetime`; lokal görünür metin için blog ayarı/format. Etiketleri loop et, boş listeyi kontrol et. Statik sayfalarda yazara/tarihe dair gereksiz byline'ı bastır; kullanıcı ayarlarına göre paylaşım ve yazar profilini koru.

### 7.5 Sayfalama, ilişkili yazılar
Blog widget bağlamındaki `data:olderPageUrl` ve `data:newerPageUrl` mevcut olduğunda link oluştur; ilk/son sayfada eksik link çıkarma. Arama ve etiket filtrelerini kaybetme. Sayfa başına yayın sayısı Blogger ayarları/URL davranışına bağlıdır; gerçek sonuç sayısını varsayma. Numaralı sayfalama Blogger XML'in garantili native özelliği değildir; feed/API ile hesaplamak gerekiyorsa tarih/token tabanlı sınırlamalara ve içerik değişikliklerine dikkat et. Related posts için label eşleşmesi, mevcut post ID'sini dışlama, sınırlı sayıda kart ve boş durumda gizleme. Aynı içeriği üç ayrı ağ isteğiyle çekme.

```xml
<nav aria-label='Sayfalama'>
  <b:if cond='data:newerPageUrl'>
    <a expr:href='data:newerPageUrl'>Daha yeni</a>
  </b:if>
  <b:if cond='data:olderPageUrl'>
    <a expr:href='data:olderPageUrl'>Daha eski</a>
  </b:if>
</nav>
```

### 7.6 Yorum sistemi
`allowComments`, `allowNewComments` ve `numberOfComments` farklı anlamlardır. Post başına izin, mevcut yorum ve yeni giriş durumunu ayır. Yerleşik yorum includable'ları ve Blogger comment form iframe'i en uyumlu başlangıçtır. Threaded comment ve reply davranışı için `inReplyTo`, author ve paging bilgisi; silinmiş yorumun durumunu koru; yeni yorumlara kapalı olduğunda form gösterme. Özel thread yazarken cycle/eksik parent ve uzun listeleri kontrol et.

Yorum veri alanları: `id, inReplyTo, body, isDeleted, timestamp, timestampValue, timestampAbs, url, anchorName, author, authorUrl, authorAvatarSrc, authorAvatarImage, authorPhoto, adminClass, deleteUrl`; v2'de `authorUserType, extraIconClass` gibi ek alanlar. Post düzeyinde `showThreadedComments, commentHtml, commentPagingRequired, hasOlderLinks, hasNewerLinks, olderLinkUrl, newerLinkUrl, commentFormIframeSrc, embedCommentForm, commentsUrl`. Eski `commentSrc, commentJso, commentMsgs, commentConfig, commentSource` kalıntılarına yeni sistem bağlama.

Yorum formu için Blogger'ın oluşturduğu ID, iframe URL, gerekli script ve tokenları değiştirmeden önce gerçek tema koduna bak. Yönetici/moderatör bağlantılarını sadece platformun yetkilendirmesiyle göster; CSS gizleme güvenlik sınırı değildir. Form yükleme, oturum açma, reply, silme, kapalı yorum, pagination ve mobilde iframe yüksekliği senaryolarını test et.

### 7.7 Feed ve REST API
Yayın feed'leri ile Blogger API v3 ayrı sistemlerdir. Feed'in varsayılan içeriği blogun açık/özel olmasına ve feed ayarlarına bağlı; her zaman tam içerik gelmez.

| İstek | Amaç |
|---|---|
| `/feeds/posts/default` | Yayın akışı |
| `/feeds/posts/default/-/ETIKET` | Etiket akışı (URL encode) |
| `/feeds/comments/default` | Yorum akışı |
| `/feeds/POST_ID/comments/default` | Post yorumları |
| `/feeds/posts/default?alt=json&max-results=5` | JSON yayın listesi |
| `/sitemap.xml` | Blogger'ın site haritası |
| `/sitemap-pages.xml` | Statik sayfa haritası; blog üzerinde doğrula |

Feed parametreleri: `alt=atom/rss/json/json-in-script`, `callback`, `max-results`, 1 tabanlı `start-index`, `orderby`, `published-min/max`, `updated-min/max`, `q`, `redirect=false`. `sort` etkisi kesin doğrulanmış sayılmaz. JSON feed entry alanları API v3 `items` dizisiyle aynı değildir; `feed.entry` yoksa boş listeye geç, tarih ve GData `$t` alanlarını dikkatle parse et.

REST API: `GET https://www.googleapis.com/blogger/v3/blogs/{blogId}/posts` ve `.../posts/search?q=...`; pagination `nextPageToken`, private blog için yetkilendirme ve public istekte uygun API key. OAuth secret/refresh token gibi gizlileri frontend tema içine koyma. API v3 ile tema yükleme otomasyonu olduğunu varsayma; resmî API metodlarını kontrol et. Feed erişilemezse güvenli server-side/native fallback. Kaynak: https://developers.google.com/blogger/docs/3.0/reference

### 7.8 Widget'ları kullanıcı ayarına dönüştürme
`LinkList` menü, sosyal link, yönetilebilir bağlantı listesi; `TextList` basit seçenek/etiket listesi; `Image` logo veya banner; `HTML` duyuru ve özel içerik (güvenilir blog sahibi girdisi). Kullanıcı düzenleyebilirliği için widget ayarını bir script'e/dinamik CSS'ye sokmadan önce veri tipi ve escape kontrolü. Bir widget görünür değilse ona bağlı kod güvenli şekilde kapanmalı.

### 7.9 Layout editörü ve dashboard
`data:view.isLayoutMode` koşuluyla dashboard'a özel görünüm oluştur, `b:template-skin` kullan. Header, main, footer, yan bar ve menü bölümlerini net isimlendir. Widget gizlenince dashboard'daki yönetilebilirlik korunmalı. Tema Tasarımcısı default/value ayarları kaydetme sonrası Blogger tarafından normalize edilebilir. Layout önizlemesi gerçek frontend ile aynı DOM olmayabilir.

### 7.10 Admin araçları
Blogger'ın yönetici/yazar kontrolünde `authorization.css`, `blog-admin` ve bazı `pid` sınıf mekanizmaları gözlemlenmiştir. Bu sınıfları kullanıcı yetkisi yerine geçecek gibi kullanma; asıl işlemin sunucu tarafında doğrulanması gerekir. Eski `quickedit` ve Google+ düğmeleri güncel çözüm sayılmaz. Blog sahibi/yazar/anonim ziyaretçi olarak kontrol et.

### 7.11 Performans ve JavaScript
- İlk render için gerekli küçük CSS; grid, font, tema değişkenleri; dış dosya sayısını sınırlama. Criticaller dışında script `defer` veya uygun async, fakat aralarındaki bağımlılıkları bozma.
- Native Blogger render yeterliyse aynı veriyi tekrar fetch etme. Feed/related için caching, request cancel, hata/boş state; 3. taraf CDN ve izinleri minimize et.
- Görselde uygun `srcset/sizes` ve boyut; LCP görseline öncelik, diğerleri lazy; CLS için boyut/ratio.
- `b:css='false'` / `b:js='false'` kanıt olmadan kullanma. Kapalıyken hangi özelliklerin artık senin sorumluluğunda olduğunu dokümante et.
- Event delegation, tek başlatma, tekrar render'da çift listener engelleme, mobilde dokunma ve klavye desteği.
- Lighthouse, DevTools ağ/console, Web Vitals (LCP/INP/CLS), JS kapalı durum ve düşük hızlı mobil ağ üzerinde test. Harici JS manipülasyonuyla SEO içeriğini tamamen boş bırakma.

## 8. Widget kataloğu (tüm 28 tip)

Aşağıdaki adlar gerçek widget type isimleridir. Tam alan/ayar/includable listesi eklerde ve tip sayfalarında. [O] İşlevler widget sürümüne, blog ayarlarına ve Blogger'ın destek durumuna bağlıdır. Eski widget'ı yeni projede otomatik ekleme.

| Type | Amaç / uygulama notu |
|---|---|
| `Blog` | Ana içerik. Post listesi, detaylar, byline, paylaşım, yorumlar, pager; `Blog1` kimliğini koru. |
| `Header` | Blog başlığı, açıklama, isteğe bağlı banner. Başlık hiyerarşisini denetle. |
| `HTML` | Düzenlenebilir HTML/JavaScript içerik; güvenilir yayıncı girdisi. |
| `Text` | Zengin metin; HTML ile benzer veri yapısı. |
| `Image` | Tek görsel, açıklama ve link; mode/sizing kontrolü. |
| `Profile` | Tek yazar veya ekip, farklı veri yapıları; boş avatar fallback. |
| `PageList` | Statik sayfalar/özel link menüsü; aktif sayfa durumunu göster. |
| `LinkList` | İsim + URL listesi; navigasyon ve kullanıcı yapılandırması. |
| `Label` | Etiket listesi/bulutu ve adet; boş etiketler için fallback. |
| `BlogArchive` | Dönemlere göre arşiv, hiyerarşi ve sayılar. |
| `BlogSearch` | Arama formu, `data:blog.searchUrl` ve `q` parametresi. |
| `PopularPosts` | Seçilen dönemin popüler postları; sınırlı post alanları. |
| `FeaturedPost` | Sabitlenen veya yeni post; seçili/yok durumunu kontrol et. |
| `TextList` | Sıralı metin listesi; sayı/kelime ayarlarında dikkatli parse. |
| `BlogList` | Blogroll; son yazı, favicon ve linkler, bazı script bağımlılıkları. |
| `Feed` | RSS/Atom öğeleri; çoğu işleme tarayıcıda gerçekleşir. |
| `ContactForm` | Blog yöneticilerine ileti; yerleşik token/request/ID düzenini koru. |
| `Followers` | Takip widget'ı; script/iframe ve güncel destek durumunu test et. |
| `FollowByEmail` | [L] FeedBurner e-posta abonelik özelliği Temmuz 2021'de sonlandırıldı. Yeni temada çalışan abonelik sözü verme. |
| `Subscribe` | Feed abonelik linkleri. |
| `Attribution` | Blogger/tema görseli ve site telif atıfları; mevcut zorunlulukları koru. |
| `ReportAbuse` | Platform ihlal bildirim bağlantısı; engelleme. |
| `AdSense` | Bağlı hesap reklam alanı; gerçek hesap durumu, onay ve reklam kuralları. |
| `Stats` | Sayfa görüntüleme sayacı; JS ile sonradan veri gelebilir. |
| `Translate` | Google çeviri entegrasyonu; mevcut servis kullanılabilirliği kontrolü. |
| `Wikipedia` | Wikipedia sonuçları arama kutusu; harici servis kontrolü. |
| `BloggerButton` | Klasik Blogger logo bağlantısı. |
| `Navbar` | [L] Klasik Blogger üst çubuğu; v3'te yeni özellik olarak tercih etme. |

### 8.1 Özel widget tasarım kuralları
- **Blog:** Varsayılan `main`, post markup, comments, pager, inline ads ve bylines bağımlılıklarını tek tek incele. Başka türde `data:posts` varsa tam Blog post nesnesi kabul etme.
- **Header, Image:** Bir resmi default dosya URL'sine zorlamak yerine widget ayarlarını yansıt. Header ve ana içerik h1 çakışmasını gider.
- **PageList / LinkList / Label:** Listeyi `b:loop` ile üret; harici URL'de güvenli protocol, aria-current, mobil taşma.
- **Profile:** Ekip blogu ile tek yazar ayrımında `data:team` ve ilgili liste/objeyi kontrol et.
- **FeaturedPost / PopularPosts:** Görsel, başlık ve link verisi kullanılabilir ancak body/comments gibi alanlar bulunmayabilir. Blog post ID ile eşleme gerekiyorsa farklı yolları incele.
- **ContactForm:** Yerleşik ID pattern, token, submit URL ve success/error alanlarını koru. Custom REST endpoint veya gizli key icat etme. Spam, geçersiz e-posta, ağ hatası ve form kapalı durumlarını test et.
- **AdSense:** Kendi reklam HTML'ini rastgele eklemek yerine Blogger ayarları/bağlı hizmetle uyum. Ads yerleşimi, sayfa erişilebilirliği ve CLS kontrolü.
- **Legacy:** FollowByEmail, Navbar, G+ bağımlılıklarını v3'e sürükleme. Kaldırma öncesi kullanıcıdan onay ve yedek.

## 9. Kayıt, hatalar, limitler ve test

### 9.1 Save pipeline
1. Tema yedeğini al (orijinal XML ve widget ayarları).
2. XML parser ile well-formed kontrol. Dosya UTF-8, tek html, doğru namespace, tam kapanan tag, doğru entity.
3. Blogger semantiği: tek `b:skin`, `b:section` yalnızca widget içerir, benzersiz ID, uygun widget type/id/version, includable doğru yere, var/data eşleşmesi, tek settings bloğu.
4. Test blogunda Tema → HTML'yi düzenle veya tema geri yükle ile kaydet. Parser geçse bile Blogger expression/placement hatası oluşabilir.
5. Kaydedilen XML'i tekrar indir; otomatik yerleştirme, setting normalizasyonu ve yeni widget markup'ı için diff al.
6. Anasayfa, post, page, arşiv, label, arama, 404, Layout ve tema özelleştirici testlerini tamamla.
7. Yedekten geri dönüşü dene; yayımlama öncesi sign-off.

### 9.2 Belirti → kontrol
| Belirti | İlk kontrol |
|---|---|
| SAX / entity / line-column hatası | Kaçışsız &, <; yanlış kapanış; script/CSS CDATA; tırnaklar |
| Widget ID hatası | Widget tipiyle uyumlu sabit ID ve uniqueness |
| Kaydetti ama 500 | Yanlış scope/includable, dinamik section ID, runtime expression/fonksiyon |
| Widget görünmüyor | visible, cond, type/version, Layout içeriği; yanlış gizleme |
| Data boş | Yanlış bağlam, legacy alan, veri mevcut değil, private/feed kapalı |
| Sayfalama eksik | İlk/son sayfa, Blog widget scope; eski/newer URL guard |
| CSS özelleştirme çalışmıyor | Variable tanımı, XML/CDATA, name, type, value, `$(name)` |
| Yorum/iletişim formu bozuldu | Varsayılan script, ID, token ve includable bağımlılıkları |
| Duplicate meta/JSON-LD | all-head-content ve custom head karşılaştır |
| Mobil ekran farklı | CSS media query, body class, ?m=1; gerçek cihaz |
| Layout boş | isLayoutMode, widget koşulları, b:template-skin |
| Arama veya feed boş | query encoding, feed ayarı, ağ hatası, sonuçsuz arama |
| Görsel kırılıyor | featuredImage veri türü, isResizable, fallback, doğru URL |
| JSON/JS parse hatası | jsonEscaped/jsEscaped ve temanın ürettiği metni parse et |
| Varsayılan markup geri gelmiş | override kapsamı, doğru widget type ve includable ID |

### 9.3 Bilinen limitler ve belirsizlik
Bir `b:skin` gerekliliği, bir widget başına en fazla bir settings kapsayıcısı, eşsiz section/widget/includable kimlikleri; Blog Kit'in gözlemlerine göre title, açıklama, listeler, expression boyutu, snippet ve widget sayısında sınırlar vardır. Sınırı doğrulanmamışsa sayısal limit uydurma. Özellikle tasarımcı değişkeni, widget başlığı ve blog ayarları limitlerini güncel referansa bakarak test et. `data:blog.metaDescription` için 150, `data:view.description` için 500 karakterlik davranış Blogger Kit'te raporlanmaktadır; bunlar SEO motorunun snippet garantisi değildir. Kaynak `reference/limits` (eklerde link).

### 9.4 Yerel doğrulama örneği

```bash
xmllint --noout theme.xml
# xmllint kurulu değilse Python standart kütüphanesi ile:
python3 -c 'import xml.etree.ElementTree as ET; ET.parse("theme.xml"); print("XML syntax OK")'
git diff -- theme.xml
```

Parser sadece XML yapısını kontrol eder; Blogger expression motorunun değerlendirmesini, widget veri erişimini veya output HTML davranışını simüle etmez.

### 9.5 Kabul kriterleri / test matrisi
- [ ] XML parser geçiyor, Blogger test bloguna kaydediliyor, kaydedilen tema yeniden indirilebiliyor.
- [ ] Ana liste, ikinci/son sayfa, etiket, boş arama, dolu arama ve arşiv.
- [ ] Görselli/görselsiz post, kısa/uzun başlık, çoklu etiket, jump break.
- [ ] Statik sayfa, 404, gerçek HTTP durumları, canonical, tekil title/meta.
- [ ] Blog varsayılan/widget ayarları kaybolmadı; section/gadget taşınabiliyor.
- [ ] Açık/kapalı yorum, reply, admin ve anonim kullanıcı, long thread.
- [ ] ContactForm/şartlı widget'lar/AdSense varsa gerçek durum test edildi.
- [ ] RTL ve Türkçe, masaüstü/tablet/telefon responsive, dark mode.
- [ ] Sadece klavye, ekran okuyucu semantiği, focus, kontrast.
- [ ] JS console temiz, bozuk ağ isteği yok; JSON-LD parse ve meta doğrulama.
- [ ] Feed/API başarısızken uygun fallback; secret yok; kullanıcı verisi güvenli.
- [ ] Git diff ve rollback dosyası hazır. Test sonuçları dürüstçe kaydedildi.

## 10. AI destekli geliştirme iş akışı (Codex / Claude / Gemini / Antigravity)

```text
blogger-theme/
  AGENTS.md
  CLAUDE.md
  GEMINI.md
  docs/
    BLOGGER_AI_REFERENCE_TR.md   # bu dosya
  reference/
    original-theme.xml          # kullanıcı tarafından Blogger'dan dışa aktarılan
  src/                          # isteğe bağlı modüler CSS, JS, markup
  theme.xml                     # doğrudan yüklenebilir çıktı
  tests/
  CHANGELOG.md
```

Her ajan talimat dosyasına kısa bir yönlendirme yeterli: "İşe başlamadan docs/BLOGGER_AI_REFERENCE_TR.md dosyasının 0. bölümünü ve göreve ait bölümleri oku. Mevcut theme.xml'i ve referans tema sürümünü incele. Data path ve includable doğrulamadan üretim yapma. Git diff, XML doğrulama, gerçek Blogger test sonucu ve kalan riskleri raporla."

Derleme yapıyorsan Blogger etiketlerinin kaçıp literal metin olmasına veya minifier'ın XML'yi HTML'ye çevirmesine izin verme. Tailwind/Astro/React bileşenlerinden gelen statik çıktıyı uygun XML yapısına entegre et. React client-only widget'ı SSR içerikle karıştırma. Theme Designer variable markup'ını postcss/minifier'ın silmesini engelle. Son çıktı browser HTML değil Blogger XML. Test için sürüm numarası, tarih ve kaynak commit bilgisi kaydet.

### 10.1 Ekosistem / Blogger Kit GitHub
Bağımsız topluluk projesi: https://github.com/bloggerkit/bloggerkit. Paketler:
- `blogger-expr`: expression parser/evaluator (deneysel); gerçek Blogger renderer'ın yerine geçmez.
- `blogger-feed`: feed verisi için istemci.
- `blogger-hbs`: Handlebars tarzı tema build yaklaşımı (deneysel).
- `@blogger-hbs/plugin-lucide` ve `@blogger-hbs/plugin-simple-icons`: ikon entegrasyonu (deneysel).
- `blogger-images`: Blogger görsel URL yardımcıları.
- `blogger-layout`: yeniden kullanılabilen layout stilleri.
- `blogger-plugin`: modern frontend framework entegrasyonu.
Paket lisansları ayrı kontrol edilmeli. İhtiyaç olmayan paketleri zorunlu bağımlılık yapma. Projede deneysel araç kullanılırsa sürümü sabitle, API'yi repo içinden doğrula.

## 11. Kaynak hiyerarşisi ve canlı güncelleme

| Kaynak | Kullanım şekli |
|---|---|
| [Blogger Kit Theme XML](https://blogger.fineshop.app/docs/theme-xml) | Modern v3/v2 kapsamlı referans; Google/Observed/Deprecated ayrımı |
| [Blogger Kit llms.txt](https://blogger.fineshop.app/llms.txt) | Ajanın güncel sayfaları seçmesi için dizin |
| [Blogger Kit llms-full.txt](https://blogger.fineshop.app/llms-full.txt) | Kaynak dokümantasyonunun bütünleşik metni; ayrıntı eksikse başvur |
| [Blogger Kit GitHub](https://github.com/bloggerkit/bloggerkit) | Paket kodları, README ve lisanslar |
| [Blogger Code PE](https://bloggercode.orbiona.com/) | Fransızca bağımsız XML/referans ve sürüm bazlı veri arşivi |
| [Blogger Code PE XML kökleri](https://bloggercode.orbiona.com/2022/01/xml-html.html) | Klasik ve modern temaların kök attribute karşılaştırması |
| [Blogger Code PE XML arşivi](https://bloggercode.orbiona.com/1995/) | XML tema öğeleri ve tarihsel belgeler |
| [Blogger Code PE veri arşivi](https://bloggercode.orbiona.com/1979/) | Widget veri alanları için ek kaynak |
| [Google veri etiketleri (TR)](https://support.google.com/blogger/answer/47270?hl=tr) | Resmî temel veri alanları; klasik örnekleri ayırt et |
| [Google veri etiketleri (EN)](https://support.google.com/blogger/answer/47270?hl=en) | İngilizce özgün adlar |
| [Google Layout section/widget](https://support.google.com/blogger/answer/46888?hl=en) | Temel düzen kuralları ve eski attribute belgeleri |
| [Google widget etiketleri (EN)](https://support.google.com/blogger/answer/46995?hl=en) | Resmî include, loop/range, if/switch, expr, eval ve with sözdizimi |
| [Google CSS/Theme Designer](https://support.google.com/blogger/answer/46871?hl=en) | Resmî CSS ayar açıklamaları; modern değişken türleri için ek referans |
| [Google HTML tema düzenleme](https://support.google.com/blogger/answer/176245?hl=en) | Dashboard üzerinde düzenleme |
| [Google Blogger API v3](https://developers.google.com/blogger/docs/3.0/reference) | REST API metodları; XML template dili değildir |
| [Google Blogger API kullanım](https://developers.google.com/blogger/docs/3.0/using) | API kimlik doğrulama ve kaynaklar |

Blogger Kit kaynak dizini dokümantasyon metnini CC BY 4.0, kod örneklerini MIT olarak belirtir. Bu dosya Blogger Kit'e ve diğer kaynaklara atıflı, Türkçe özgün sentezdir; teknik identifier ve kısa şablon kalıpları korunmuştur. Diğer kaynakların telif/lisans durumları ayrı değerlendirilmelidir.

Blogger Code PE'nin ana sayfası ve seçili XML/veri arşivleri ek kontrol için kullanılmıştır; çok geniş tarihsel arşivin yüzlerce tekil veri makalesinin tamamı bu dosyada satır satır değerlendirilmemiştir. Blogger Kit'in 82 konu sayfasının erişilen içeriklerinden oluşturulan tam navigasyon ve çıkarılmış teknik semboller aşağıdadır. Kaynakta değişiklik olursa linkleri yeniden aç ve yerel kılavuzu revize et.



## EK A — 82 konu sayfasının başlık başlık navigasyonu

Bu bölüm Blogger Kit'teki her konu sayfasını ve erişilen alt başlıkları listeler. İngilizce başlıklar kaynaktaki konumu aramak için korunmuştur. Ana metin ve EK B Türkçe çalışma referansıdır; ayrıntılı davranış, sınır ve örnekler için bağlantılı kaynak sayfayı aç. Başlık dizini bir API garantisi değildir.

### A.1 Temel bilgiler (6 sayfa)

#### [Introduction](https://blogger.fineshop.app/docs/theme-xml)

- A first look
- Where to start
- New to Blogger themes
- Changing a theme you already have
- Building a theme from scratch
- Looking something up
- How the guide is organized
- Reading the guide
- How examples are written
- Where facts come from

#### [How themes work](https://blogger.fineshop.app/docs/theme-xml/basics/concepts)

- Rendering happens on Blogger’s servers
- One theme for every page
- Page types
- Sections, widgets and includables
- Widget data
- Global data
- The Layout editor
- Versions
- What Blogger adds to the page
- Editing a theme

#### [Structure of a theme](https://blogger.fineshop.app/docs/theme-xml/basics/document)

- The first two lines
- XML, not HTML
- The `<html>` element
- The head
- The body
- `<b:template-script>`
- What a theme needs

#### [Your first theme](https://blogger.fineshop.app/docs/theme-xml/basics/first-theme)

- The document
- The head
- The skin
- The header
- The posts
- The sidebar and the footer
- Page-type logic on the body
- The complete theme
- Installing it
- Back up the current theme
- Open Edit HTML
- Paste and save
- Check every kind of page
- Where to go next

#### [Saving a theme](https://blogger.fineshop.app/docs/theme-xml/basics/saving)

- What Blogger checks
- The XML declaration and the doctype
- Size
- Well-formed XML
- Entities
- The root element
- Blogger’s elements
- The skins
- Layout nesting
- Empty elements
- Required attributes
- Widget types and ids
- Section ids
- `expr:` forms of attributes
- Expressions
- Markup errors
- Theme Designer definitions
- What saving does not check
- How Blogger rewrites the theme
- Declaration and doctype
- Start tags
- Line breaks in attribute values
- Empty elements
- Sections, widgets and settings
- Widgets
- Skins
- Theme Designer tags
- Text and comments
- What stays as written

#### [Glossary](https://blogger.fineshop.app/docs/theme-xml/basics/glossary)

- The file
- Theme
- Rendering
- Edit HTML
- Saving
- Markup error
- CDATA
- Layout
- Section
- Widget
- Widget type
- Includable
- Built-in includable
- Default markup
- Layout editor
- Logic and data
- `b:` tag
- Data
- Global data
- Widget data
- Page type
- Expression
- `expr:` attribute
- Lambda
- Message
- Styles
- Skin
- Template skin
- Theme Designer
- Versions
- Layouts version
- Widget version
- Where facts come from

### A.2 Uygulama kılavuzları (11 sayfa)

#### [Head and SEO](https://blogger.fineshop.app/docs/theme-xml/guides/head-and-seo)

- A first head
- What `all-head-content` writes
- Writing the head yourself
- Title per page type
- Letting the blog owner edit the titles
- Meta description
- Canonical URL
- Robots
- Open Graph
- Twitter cards
- Structured data
- Posts
- The blog
- Breadcrumbs
- Favicon
- Widgets in the head
- Checklist

#### [Page layouts](https://blogger.fineshop.app/docs/theme-xml/guides/page-layouts)

- The page flags
- Three ways to hide a section
- A section that appears when its widget is on
- On one post or page
- On phones or computers
- Layouts per page type
- A custom homepage
- A custom 404 page
- A bare 404 for reserved paths
- Page classes

#### [Images](https://blogger.fineshop.app/docs/theme-xml/guides/images)

- Image URLs
- Parameters
- Writing parameters by hand
- `resizeImage`
- `sourceSet`
- Responsive images
- Background images
- Lazy images
- One includable for every image
- Thumbnails
- YouTube thumbnails
- Images hosted elsewhere
- Protocol-relative URLs
- Missing avatars
- Faster images

#### [Posts and pagination](https://blogger.fineshop.app/docs/theme-xml/guides/posts-and-pagination)

- Which posts a page has
- Cards
- Snippets
- Jump breaks
- Older and newer links
- No posts
- The pager for scripts
- Posts per page
- Something every few posts
- Numbered pages
- Related posts

#### [Comments](https://blogger.fineshop.app/docs/theme-xml/guides/comments)

- When a post has comments
- Threads
- Blogger’s own thread
- Who wrote it
- The comment form
- With Blogger’s scripts
- Without Blogger’s scripts
- Height messages
- Replies
- When the form is not embedded
- Paging
- Deep links
- Counts and recent comments elsewhere

#### [Feeds](https://blogger.fineshop.app/docs/theme-xml/guides/feeds)

- Feed URLs
- Parameters
- The JSON
- Reading feeds from scripts
- On the blog
- From another site
- Every post
- Only the totals
- Feeds or pages
- Sitemaps

#### [Widgets as configuration](https://blogger.fineshop.app/docs/theme-xml/guides/widgets-as-configuration)

- Which widget for which setting
- Placeholders for “not set”
- Reading one setting
- Printing settings for scripts
- TextList: an ordered list of features
- HTML: a block with a fallback
- Image: an uploaded image as a setting
- Turning features on and off
- By showing or hiding the widget
- By removing the widget
- By words in the title
- Where to put configuration widgets

#### [Layout editor](https://blogger.fineshop.app/docs/theme-xml/guides/layout-editor)

- What the editor renders
- The boxes
- Detecting the editor
- `<b:template-skin>`
- Styling the editor
- Columns
- Sections and widget boxes
- Section options as classes
- Making sections usable
- Widgets for the editor only
- Blogger’s scripts and the editor

#### [Admin controls](https://blogger.fineshop.app/docs/theme-xml/guides/admin-controls)

- What `authorization.css` holds
- Where the classes come from
- Deleting a comment
- Hiding the elements
- With `b:css='false'`
- Checking for an admin in JavaScript
- Quick edit

#### [Performance](https://blogger.fineshop.app/docs/theme-xml/guides/performance)

- What Blogger adds
- What changes with `b:css='false'`
- What changes with `b:js='false'`
- The contact form
- Inline or external
- CSS
- JavaScript
- Lazy content
- Analytics, ads and embeds
- Fewer requests

#### [Troubleshooting](https://blogger.fineshop.app/docs/theme-xml/guides/troubleshooting)

- The Layout editor shows no widgets
- `contains` fails on a value that looks like a number

### A.3 Layout, section ve widget (4 sayfa)

#### [b:section](https://blogger.fineshop.app/docs/theme-xml/layout/sections)

- How sections work
- Attributes
- `id`
- `class`
- `name`
- `showaddelement`
- `maxwidgets`
- `preferred`
- `cond`
- `tag`
- `ads`
- `growth`
- Other attributes
- Content and placement
- Rendered output
- Data around a section
- Showing a section on some pages
- Sections that render no wrapper
- In the Layout editor

#### [b:widget](https://blogger.fineshop.app/docs/theme-xml/layout/widgets)

- How widgets work
- Attributes
- `id`
- `type`
- `title`
- `locked`
- `visible`
- `version`
- `cond`
- `mobile`
- `pageType`
- Content
- `<b:widget-settings>` and `<b:widget-setting>`
- Rendered output
- Changing the element of the widget
- `data:widget`
- Several widgets of one type
- Adding, moving and removing
- Changing what a widget renders

#### [b:includable and b:include](https://blogger.fineshop.app/docs/theme-xml/layout/includables)

- How includables work
- `<b:includable>`
- `id`
- `var`
- Placement and content
- The main includable
- `<b:include>`
- `name`
- `data`
- `cond`
- Passing data
- Calling between includables
- Includables as components
- Attributes from a list
- An icon with options
- Breadcrumbs from a list of items
- Built-in includables
- Universal includables
- Common includables
- Widget includables
- `super.` includes
- Patterns

#### [b:defaultmarkups](https://blogger.fineshop.app/docs/theme-xml/layout/default-markups)

- How default markups apply
- Placement and content
- The type attribute
- A single type
- A list of types
- The Common type
- All
- Common
- Data in a Common includable
- The whole theme in Common includables
- In Blogger’s own themes
- Patterns
- One markup for every widget of a type
- A notice for unsupported widgets
- Changing the post widgets together
- Shared components

### A.4 Şablon etiketleri (8 sayfa)

#### [b:if and b:switch](https://blogger.fineshop.app/docs/theme-xml/tags/conditionals)

- `<b:if>`
- `cond`
- Placement of the separators
- Which branch renders
- `<b:switch>`
- `var`
- `value`
- Placement and matching
- Patterns
- Conditions inside CDATA
- Mistakes

#### [b:loop](https://blogger.fineshop.app/docs/theme-xml/tags/loops)

- Attributes
- `reverse`
- `values`
- `var` and `index`
- Names that hide data
- Ranges
- `A to B`
- `A..B`
- Where ranges work
- Nesting
- Patterns
- Placement and limits

#### [b:with](https://blogger.fineshop.app/docs/theme-xml/tags/variables)

- Attributes
- `var`
- `value`
- `expr:value`
- Scope
- Shadowing
- Nesting
- Patterns

#### [Data tags and b:eval](https://blogger.fineshop.app/docs/theme-xml/tags/output)

- Data tags
- `<b:eval>`
- Data tag or `<b:eval>`
- What is printed
- Escaping
- Where they can be used
- Missing data

#### [Attributes](https://blogger.fineshop.app/docs/theme-xml/tags/attributes)

- `expr:`
- On HTML elements
- `ATTR` and `expr:ATTR` together
- On Blogger tags
- Characters in expressions
- `<b:attr>`
- `name` and `value`
- `cond`
- Adding, replacing, removing
- Placement
- `<b:class>`
- Classes per page type
- The wrapper of a widget
- `<b:class>` or `<b:attr>`
- Inside logic tags

#### [b:tag](https://blogger.fineshop.app/docs/theme-xml/tags/dynamic-tags)

- Attributes
- `name`
- `cond`
- Other attributes
- Void elements
- Placement

#### [b:message and b:param](https://blogger.fineshop.app/docs/theme-xml/tags/messages)

- Attributes
- `name` of `<b:message>`
- `name` and `value` of `<b:param>`
- Named and positional parameters
- Output
- Placement

#### [b:comment](https://blogger.fineshop.app/docs/theme-xml/tags/comments)

- Attributes
- Content
- HTML comments
- Printing an HTML comment
- Comments in CSS and scripts
- The skin

### A.5 İfade dili (8 sayfa)

#### [Expressions](https://blogger.fineshop.app/docs/theme-xml/expressions)

- Where Blogger reads an expression
- Attributes that always hold one
- The `expr:` prefix
- `data` of `<b:include>` and ranges
- Writing an expression inside XML
- Quotes
- Characters XML reserves
- Spacing
- Words and characters
- The parts of an expression
- When an expression is checked
- History

#### [Values](https://blogger.fineshop.app/docs/theme-xml/expressions/values)

- Strings
- Numbers
- Booleans
- Lists
- Lists in braces
- Maps
- Keys
- Values
- Using a map
- Types

#### [Data paths](https://blogger.fineshop.app/docs/theme-xml/expressions/data-paths)

- Where the first name comes from
- How a path is written
- Members
- What a member applies to
- Indexes
- What can be indexed
- What the index can be
- Out of range
- Names given by tags
- Lambda parameters
- Dynamic paths
- Missing data

#### [Operators](https://blogger.fineshop.app/docs/theme-xml/expressions/operators)

- Every operator
- Arithmetic
- Minus signs
- Joining text
- Comparison
- Logic
- Membership
- Ternary
- Elvis
- Ranges
- Operator functions
- Precedence
- Where parentheses are needed

#### [Lambdas](https://blogger.fineshop.app/docs/theme-xml/expressions/lambdas)

- How a lambda is written
- The operators
- `any`
- `all`
- `none`
- `count`
- `filter`
- `map`
- `first`
- `take` and `skip`
- What each operator gives
- On empty and missing lists
- The parameter
- Nesting
- Chaining
- Patterns

#### [Functions](https://blogger.fineshop.app/docs/theme-xml/expressions/functions)

- Arguments
- Infix form
- `path`
- `params` and `appendParams`
- `fragment`
- `format`
- Pattern letters
- `resizeImage`
- The width
- The ratio
- The URL
- Which images
- The result
- `sourceSet`
- `snippet`
- Options
- What it does
- As a conversion to text

#### [Properties](https://blogger.fineshop.app/docs/theme-xml/expressions/properties)

- How properties are read
- Strings
- `length`
- `escaped`
- `jsEscaped`
- `jsonEscaped`
- `cssEscaped`
- Compared
- Escapes and values
- URLs
- Images
- Dates
- Locales
- Messages
- Numbers, booleans and maps
- Lists
- Widgets
- Byline items
- Skin variables

#### [Evaluation](https://blogger.fineshop.app/docs/theme-xml/expressions/evaluation)

- Two moments
- Truthiness
- Conditions inside an expression
- Equality and comparison
- `==` and `!=`
- `<`, `<=`, `>`, `>=`
- `in` and `contains`
- Conversions
- Strings read from data
- Dates
- What is written
- Missing data
- Errors
- Read errors
- Evaluation errors
- Crashes
- Not errors
- Size limit
- Order of evaluation

### A.6 Veri sözlükleri (9 sayfa)

#### [Data](https://blogger.fineshop.app/docs/theme-xml/data)

- Reading a value
- Who can read what
- Global dictionaries
- The widget being rendered
- Widget data
- Variables
- When a value is missing
- Values that are not plain strings
- Looking at the data of a page
- Where the facts come from

#### [data:blog](https://blogger.fineshop.app/docs/theme-xml/data/blog)

- Identity and addresses
- `data:blog.homepageUrl`
- `data:blog.url`
- `canonicalUrl` and `canonicalHomepageUrl`
- The current page
- `data:blog.pageType`
- `data:blog.pageName` and `data:blog.pageTitle`
- Titles
- `data:blog.metaDescription`
- `data:blog.postImageUrl`
- `data:blog.view`
- Language and encoding
- `data:blog.locale`
- Head output
- `data:blog.feedLinks`
- Privacy and settings
- Ads and analytics
- Mobile requests
- Dynamic Views
- Leftovers from Google+
- Sharing
- `data:blog.sharing.platforms`
- Undocumented keys

#### [data:view](https://blogger.fineshop.app/docs/theme-xml/data/view)

- Fields
- The flags
- `isMultipleItems` and `isSingleItem`
- `isHomepage`
- `isSearch` and `isLabelSearch`
- `isPreview` and `isLayoutMode`
- `isMobile`
- Title, description and URL
- `data:view.title`
- `data:view.description`
- `data:view.url`
- `data:view.featuredImage`
- `data:view.search`
- `data:view.archive`
- Compared with `data:blog`
- Undocumented keys

#### [Posts](https://blogger.fineshop.app/docs/theme-xml/data/post)

- Where posts come from
- Outside the Blog widget
- Versions
- Content
- `body`
- `snippets`
- Addresses and images
- `url` and `link`
- `featuredImage`
- Dates
- Author
- Labels and location
- Sharing and email
- Comment settings and URLs
- Ads
- A post as JSON
- Other fields
- FeaturedPost and PopularPosts
- Notes

#### [Comment data](https://blogger.fineshop.app/docs/theme-xml/data/comments)

- Where comments exist
- Comment fields
- `author` and `authorUrl`
- Avatars
- `isDeleted`
- Comments by the author of the post
- Links in comments
- Threads
- Writing your own thread
- Comment paging
- The comment form
- The state of the comments, the form and links
- Older comment fields
- Comment feed
- Notes

#### [Widgets](https://blogger.fineshop.app/docs/theme-xml/data/widgets)

- `data:widgets`
- Fields of every entry
- Working with the list
- By type
- By id
- Blog entries
- Post options
- FeaturedPost and PopularPosts entries
- `data:widget`
- `instanceId`
- `type` and `version`
- `data:this` and `data:top`
- `data:title`

#### [data:messages](https://blogger.fineshop.app/docs/theme-xml/data/messages)

- Printing a message
- Messages with parameters
- All keys
- Lists and navigation
- Showing, hiding and describing
- Authors and bylines
- Comments
- Sharing
- Search and subscriptions
- Widgets, previews and the dashboard
- Attribution
- Notices and dialogs
- Notes on the keys
- Texts the theme defines
- Widget messages

#### [data:skin](https://blogger.fineshop.app/docs/theme-xml/data/skin)

- Fields
- Names: from `$(a.b)` to `data:skin.vars.a_b`
- Values
- Values are not plain strings
- `transparent` as “off”
- `.image` of a background
- Variables as theme settings
- `override`
- Variables of `<b:template-skin>`
- `data:template`

#### [Page types](https://blogger.fineshop.app/docs/theme-xml/data/page-types)

- Kinds of pages
- Older pages of the homepage
- Archives
- Reserved paths
- Previews and the Layout editor
- Responses
- `data:blog.pageType`
- `data:view.type`
- Flags matrix
- Other fields by page
- What to keep in mind
- Mobile
- Choosing a test
- Sections and widgets by page

### A.7 Stiller ve tasarımcı (2 sayfa)

#### [b:skin and b:template-skin](https://blogger.fineshop.app/docs/theme-xml/styles/skin)

- How Blogger reads the content
- `<b:skin>`
- Rules
- `version`
- `<b:template-skin>`
- Rendering it only in the Layout editor
- How Blogger renders the skin
- Theme Designer CSS
- The CSS Blogger adds
- A skin of declarations only
- The Layout editor
- `<b:variable>` in classic themes
- Common mistakes

#### [Theme Designer](https://blogger.fineshop.app/docs/theme-xml/styles/theme-designer)

- Where the declarations go
- How Blogger reads the declarations
- Finding the tags
- Double quotes
- The tags must be well-formed
- Attribute values
- Groups
- Variables
- Attributes per type
- Default values
- As Blogger saves them
- `<Variable>`
- `name`
- `description`
- `type`
- `default`
- `value`
- `hideEditor`
- `min` and `max`
- `color`
- `red`, `green` and `blue`
- `family` and `size`
- `variants`
- Types
- `color`
- `font`
- `length`
- `background`
- `url`
- `string`
- `automatic`
- `<Group>`
- `selector`
- Using variables in the CSS
- Sub-properties
- Arithmetic
- In the theme: `data:skin.vars`
- Patterns
- Length sliders as switches
- Transparent as off
- String variables as settings
- Theme information
- Special names
- Variants and `keycolor`
- Common mistakes

### A.8 Widget türleri (29 sayfa)

#### [Widget types](https://blogger.fineshop.app/docs/theme-xml/widget-types)

- A first widget
- All widget types
- How the type pages are organized
- Changing a widget's markup
- In the widget
- In a default markup
- With `super.`
- Types a theme does not style

#### [Blog](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog)

- Quick example
- Placement and limits
- Attributes
- Widget settings
- Switches
- Texts
- Retired settings
- Widget data
- Version 2
- Version 1
- From other widgets
- Posts
- Hiding posts from the list
- Bylines
- Reading the switches
- Lines and regions
- Version 1
- Sharing
- Built-in share includables
- Version 1
- Pagination
- Pages of posts
- Pages of comments
- Comments
- Inline ads
- Built-in includables, version 2
- Post
- Bylines
- Comments
- Ads, feeds and the rest
- Retired
- Common includables they call
- Turning parts off
- Built-in includables, version 1
- What Blogger’s themes change

#### [Header](https://blogger.fineshop.app/docs/theme-xml/widget-types/header)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- `main`
- `title`
- `description`
- `image`
- `behindImageStyle`
- What Blogger’s themes change
- Writing your own markup
- A logo from the widget
- Things to know

#### [HTML](https://blogger.fineshop.app/docs/theme-xml/widget-types/html)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Content with a fallback
- Flags in the title
- A widget that ignores its content
- Things to know

#### [Text](https://blogger.fineshop.app/docs/theme-xml/widget-types/text)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- An option the owner can switch off
- Escaping the text
- Things to know

#### [Image](https://blogger.fineshop.app/docs/theme-xml/widget-types/image)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Favicons from an Image widget
- The title as an option
- An uploader in the Layout editor
- Several images as one block
- Things to know

#### [Profile](https://blogger.fineshop.app/docs/theme-xml/widget-types/profile)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- One author
- Team blog
- Retired
- Built-in includables
- Version 1
- What Blogger's themes change
- Things to know

#### [PageList](https://blogger.fineshop.app/docs/theme-xml/widget-types/page-list)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Version 1
- What Blogger’s themes change
- Writing your own markup
- The current item without a link
- Navigation microdata
- Things to know

#### [LinkList](https://blogger.fineshop.app/docs/theme-xml/widget-types/link-list)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Skipping unset items
- Settings for the theme
- Things to know

#### [Label](https://blogger.fineshop.app/docs/theme-xml/widget-types/label)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Version 1
- What Blogger’s themes change
- Writing your own markup
- Counts as JSON
- Hiding some labels
- Things to know

#### [BlogArchive](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-archive)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Levels
- Built-in includables
- Version 1
- Version 2
- What Blogger’s themes change
- Writing your own markup
- The whole tree as JSON
- Things to know

#### [BlogSearch](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-search)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- What Blogger’s themes change
- Writing your own markup
- A search box outside the widget
- Things to know

#### [PopularPosts](https://blogger.fineshop.app/docs/theme-xml/widget-types/popular-posts)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Version 2
- Version 1
- Built-in includables
- Version 2
- Version 1
- What Blogger’s themes change
- Writing your own markup
- Posts not already on the page
- Data for a script
- Things to know

#### [FeaturedPost](https://blogger.fineshop.app/docs/theme-xml/widget-types/featured-post)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Version 1
- Version 2
- Built-in includables
- Version 1
- Version 2
- Writing your own markup
- Change one part, keep the rest
- Hide the post on its own page
- Do not show the post twice on the homepage
- Use the widget switches in your own classes
- Things to know

#### [TextList](https://blogger.fineshop.app/docs/theme-xml/widget-types/text-list)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Items as switches
- A list of keywords for the head
- Things to know

#### [BlogList](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-list)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- The widget
- Each item
- Built-in includables
- Writing your own markup
- Load the icons yourself
- Cap the list without the script
- Thumbnails
- Things to know

#### [Feed](https://blogger.fineshop.app/docs/theme-xml/widget-types/feed)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Load the entries yourself
- Style the default output
- Things to know

#### [ContactForm](https://blogger.fineshop.app/docs/theme-xml/widget-types/contact-form)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Send the message yourself
- A contact page without a sidebar box
- Things to know

#### [Followers](https://blogger.fineshop.app/docs/theme-xml/widget-types/followers)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Styling it
- Things to know

#### [FollowByEmail](https://blogger.fineshop.app/docs/theme-xml/widget-types/follow-by-email)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Replacing it
- Things to know

#### [Subscribe](https://blogger.fineshop.app/docs/theme-xml/widget-types/subscribe)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Feed links in the head
- Without the widget
- Things to know

#### [Attribution](https://blogger.fineshop.app/docs/theme-xml/widget-types/attribution)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Styling it
- Things to know

#### [ReportAbuse](https://blogger.fineshop.app/docs/theme-xml/widget-types/report-abuse)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Restyle the default once for all widgets
- A link in the footer, without the widget
- Things to know

#### [AdSense](https://blogger.fineshop.app/docs/theme-xml/widget-types/adsense)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Load the AdSense script once
- One style for every ad unit
- Count the ads
- Things to know

#### [Stats](https://blogger.fineshop.app/docs/theme-xml/widget-types/stats)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Hand the address to your own script
- The period comes from the settings
- Things to know

#### [Translate](https://blogger.fineshop.app/docs/theme-xml/widget-types/translate)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- Load the translator on demand
- Keep parts of the page in their language
- Things to know

#### [Wikipedia](https://blogger.fineshop.app/docs/theme-xml/widget-types/wikipedia)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- A search that works without any script
- Things to know

#### [BloggerButton](https://blogger.fineshop.app/docs/theme-xml/widget-types/blogger-button)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Writing your own markup
- A text credit instead of an image
- The GIF badges
- Things to know

#### [Navbar](https://blogger.fineshop.app/docs/theme-xml/widget-types/navbar)

- Quick example
- Placement and limits
- Widget settings
- Widget data
- Built-in includables
- Styling and hiding it
- Things to know

### A.9 Referans ve limitler (5 sayfa)

#### [Elements](https://blogger.fineshop.app/docs/theme-xml/reference/elements)

- The `b:` elements
- Document and skin
- Layout
- Logic
- Output
- Classic themes only
- Where elements may go
- How attributes are read
- `ATTR` and `expr:ATTR` together
- `expr:` on an expression attribute
- Other uses of `expr:`

#### [Root attributes](https://blogger.fineshop.app/docs/theme-xml/reference/root-attributes)

- Attributes
- Namespaces
- Removing the declarations from the page
- Theme and widget versions
- `b:layoutsVersion` and `b:version`
- `b:defaultwidgetversion`
- Blogger’s files
- `b:css`
- `b:js`
- Theme information
- `b:responsive`
- `b:templateUrl` and `b:templateVersion`
- HTML attributes
- `<b:attr>` and `<b:class>` in `<html>`
- Dynamic Views
- `b:dynamicViews`
- `b:render`
- Values in Blogger’s themes

#### [Limits](https://blogger.fineshop.app/docs/theme-xml/reference/limits)

- Expressions
- Size
- Ranges
- `snippet`
- Nesting depth
- Tags
- Names and ids
- Sections and widgets
- Widgets per type
- Widgets per section
- Titles
- Data
- Text
- Lists
- Skin
- Files
- Theme file
- Limits not confirmed

#### [Classic themes](https://blogger.fineshop.app/docs/theme-xml/reference/classic-themes)

- Recognizing a classic theme
- What differs from layouts version 3
- Layouts version 1
- The macro language
- `<macro:includable>`
- `<macro:include>` and `<macro:param>`
- `<macro:if>` and `<macro:else>`
- `mexpr:`
- `<b:section-contents>`
- Rendered
- Version 1 widgets
- The mobile template
- The loading class
- The Navbar
- The rest of a classic theme
- Dynamic Views

#### [Sources](https://blogger.fineshop.app/docs/theme-xml/reference/sources)

- Status badges
- Google
- Blogger Help Center
- Blogger blogs
- Mistakes in Google’s examples
- Theme development
- Limits of this knowledge

## EK B — Teknik sembol dizini (kaynak tablolardan çıkarılmış)

Bu bölüm kaynakların tablosunda görülen teknik sembolleri kapsama göre gruplayarak listeler. Prose açıklaması veya kaynak kodu kopyası değildir. Bir alanın burada bulunması v2'de destek garantisi değildir: tip/sürüm ve koşullu bulunabilirlik kaynak tablosundan kontrol edilmelidir. Bazı eski alanlar, örnek enum değerleri ve DOM seçicileri de dahil edilmiştir: bu bölüm tek başına çağrılabilir includable/field listesi sayılmamalıdır. EK D daha katı alan tablosu seçimi yapar. `i` ve `N` gerçek indeks veya ayar numarası ile değiştirilir.

### data:blog

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/blog)

- **Identity and addresses**: `blogId`, `title`, `homepageUrl`, `url`, `searchUrl`, `blogspotFaviconUrl`, `bloggerUrl`, `hasCustomDomain`, `httpsEnabled`, `canonicalHomepageUrl`, `canonicalUrl`.
- **The current page**: `pageType`, `pageName`, `pageTitle`, `postId`, `pageId`, `searchLabel`, `searchQuery`, `metaDescription`, `postImageUrl`, `postImageThumbnailUrl`, `view`.
- **Language and encoding**: `encoding`, `languageDirection`, `locale`, `localeUnderscoreDelimited`.
- **Head output**: `feedLinks`, `ieCssRetrofitLinks`, `latencyHeadScript`, `mobileHeadScript`, `meTag`.
- **Privacy and settings**: `adultContent`, `isPrivate`, `isPrivateBlog`, `jumpLinkMessage`, `hasCustomJumpLinkMessage`, `enabledCommentProfileImages`.
- **Ads and analytics**: `adsenseClientId`, `adsenseHostId`, `adsenseHasAds`, `adsenseAutoAds`, `analyticsAccountNumber`, `analytics4`.
- **Mobile requests**: `isMobile`, `isMobileRequest`, `mobileClass`.
- **Dynamic Views**: `isDynamicViewsAvailable`, `dynamicViewsScriptSrc`, `dynamicViewsCommentsSrc`.
- **Leftovers from Google+**: `disableGComments`, `gPlusViewType`, `plusOneApiSrc`.
- **Sharing**: `sharing`, `sharing.platforms`, `sharing.platforms[i].key`, `sharing.platforms[i].name`, `sharing.platforms[i].shareMessage`, `sharing.platforms[i].target`, `sharing.disableGooglePlus`, `sharing.googlePlusBootstrap`, `sharing.googlePlusShareButtonWidth`.

### data:view

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/view)

- **Fields**: `type`, `title`, `description`, `url`, `featuredImage`, `postId`, `pageId`, `isHomepage`, `isMultipleItems`, `isSingleItem`, `isPost`, `isPage`, `isSearch`, `isLabelSearch`, `isArchive`, `isError`, `isPreview`, `isLayoutMode`, `isMobile`, `search`, `search.query`, `search.label`, `search.resultsMessage`, `search.resultsMessageHtml`, `archive`, `archive.year`, `archive.month`, `archive.day`, `archive.rangeMessage`.

### Posts

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/post)

- **Where posts come from**: `data:posts`, `data:widgets.Blog.first.posts`, `data:post`.
- **Content**: `id`, `title`, `body`, `snippet`, `longSnippet`, `snippets.short`, `snippets.long`, `hasJumpLink`, `jumpText`, `isFirstPost`, `isDateStart`.
- **Addresses and images**: `url`, `link`, `featuredImage`, `firstImageUrl`, `thumbnailUrl`, `enclosures`, `canonicalUrl`, `absoluteUrl`.
- **Dates**: `date`, `lastUpdated`, `timestamp`, `timestampISO8601`, `lastUpdatedISO8601`, `dateHeader`.
- **Author**: `author`, `author.name`, `author.profileUrl`, `author.aboutMe`, `author.authorPhoto`, `authorProfileUrl`, `authorAboutMe`, `authorPhoto`, `postAuthorClass`, `adminClass`, `editUrl`.
- **Labels and location**: `labels`, `labels[i].name`, `labels[i].url`, `labels[i].isLast`, `location`, `location.name`, `location.mapsUrl`.
- **Sharing and email**: `shareUrl`, `sharePostUrl`, `emailPostUrl`, `dummyTag`, `googlePlusShareTag`.
- **Comment settings and URLs**: `allowComments`, `allowNewComments`, `noNewCommentsText`, `numberOfComments`, `numComments`, `commentLabelFull`, `commentsUrl`, `addCommentUrl`, `commentsUrlOnclick`, `addCommentOnclick`, `embedCommentForm`, `showThreadedComments`, `comments`, `feedLinks`, `commentSource`.
- **Ads**: `includeAd`, `adNumber`.

### Comment data

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/comments)

- **Comment fields**: `id`, `inReplyTo`, `body`, `isDeleted`, `timestamp`, `timestampValue`, `timestampAbs`, `url`, `anchorName`, `cmtBodyIdPostfix`, `author`, `authorUrl`, `authorAvatarSrc`, `authorAvatarImage`, `authorPhoto`, `authorUserType`, `favicon`, `deleteUrl`, `adminClass`, `authorClass`, `extraIconClass`.
- **Threads**: `showThreadedComments`, `commentHtml`.
- **Comment paging**: `commentPagingRequired`, `commentRangeText`, `hasOlderLinks`, `hasNewerLinks`, `oldestLinkUrl`, `olderLinkUrl`, `newerLinkUrl`, `newestLinkUrl`, `oldLinkClass`, `newLinkClass`, `oldestLinkText`, `olderLinkText`, `newerLinkText`, `newestLinkText`.
- **The comment form**: `embedCommentForm`, `allowNewComments`, `noNewCommentsText`, `commentFormIframeSrc`, `appRpcRelayPath`, `cmtfpIframe`, `commentsUrl`, `commentsUrlOnclick`, `cmtIframeInitialHeight`, `messages.blogComment`, `blogCommentMessage`, `blogTeamBlogMessage`, `showCmtPopup`.
- **Older comment fields**: `commentSrc`, `commentJso`, `commentMsgs`, `commentConfig`, `commentSource`.

### Widgets

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/widgets)

- **data:widgets / Fields of every entry**: `id`, `type`, `sectionId`, `title`.
- **data:widgets / Blog entries**: `posts`, `posts[i].id`, `posts[i].title`, `posts[i].featuredImage`, `posts[i].showInlineAds`, `headerByline`, `headerByline.regionName`, `headerByline.items`, `footerBylines`, `footerBylines[i].regionName`, `footerBylines[i].items`, `allBylineItems`, `items[i].name`, `items[i].label`.
- **data:widget**: `instanceId`, `sectionId`, `type`, `version`.

### data:messages

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/messages)

- **Messages with parameters**: `authorSaid`, `authorSaidWithLink`, `byAuthor`, `byAuthorLink`, `numberOfComments`, `postedByAuthor`, `postedByAuthorLink`, `poweredByBloggerLink`, `templateImagesBy`, `templateImagesByLink`.
- **All keys / Lists and navigation**: `archive`, `blogArchive`, `featured`, `home`, `keepReading`, `labels`, `latestPosts`, `loadMorePosts`, `moreEllipsis`, `morePosts`, `newer`, `newerPosts`, `newest`, `noResultsFound`, `noTitle`, `older`, `olderPosts`, `oldest`, `popularPosts`, `popularPostsFromThisBlog`, `posts`, `readMore`, `recentPosts`, `theresNothingHere`, `youMayLikeThesePosts`.
- **All keys / Showing, hiding and describing**: `hidden`, `image`, `loading`, `photo`, `showAll`, `showLess`, `showMore`, `skipToMainContent`, `title`, `viewAll`, `visible`.
- **All keys / Authors and bylines**: `at`, `blogAuthors`, `by`, `byAuthor`, `byAuthorLink`, `myPhoto`, `on`, `postedBy`, `postedByAuthor`, `postedByAuthorLink`, `viewMyCompleteProfile`, `visitProfile`, `visitSite`.
- **All keys / Comments**: `authorSaid`, `authorSaidWithLink`, `comments`, `deleteComment`, `joinTheConversation`, `numberOfComments`, `onlyTeamMembersCanComment`, `postAComment`.
- **All keys / Sharing**: `copy`, `copyToClipboard`, `emailPost`, `linkCopiedToClipboard`, `postLink`, `share`, `shareOtherApps`, `shareToOtherApps`.
- **All keys / Search and subscriptions**: `emailAddress`, `getEmailNotifications`, `search`, `searchBlog`, `searchThisBlog`, `subscribe`, `subscribeTo`, `subscribeToThisBlog`.
- **All keys / Widgets, previews and the dashboard**: `adsGoHere`, `configurationRequired`, `dynamicViewsNotAvailable`, `edit`, `myBlogList`, `myFavoriteSites`, `reportAbuse`, `someOfMyFavoriteSites`, `widget`, `widgetNotAvailableInPreview`.
- **All keys / Attribution**: `poweredByBlogger`, `poweredByBloggerLink`, `templateImagesBy`, `templateImagesByLink`.
- **All keys / Notices and dialogs**: `euCookieNotice`, `euCookieNotice2018`, `euCookieNoticeCloseButton`, `euCookieResponsibility`, `euCookieResponsibility2018`, `gotIt`, `learnMore`, `ok`.
- **Widget messages**: `homeMsg`, `postCommentMsg`, `feedLinksMsg`, `commentPostedByMsg`, `blogTeamBlogMessage`, `shareMsg`, `emailPostMsg`, `deleteCommentMsg`, `editPostMsg`, `newerPageTitle`, `olderPageTitle`, `posts[i].oldestLinkText`, `olderLinkText`, `newerLinkText`, `newestLinkText`, `viewProfileMsg`, `loadingMsg`.

### data:skin

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/data/skin)

- **Fields**: `vars`, `override`.
- **Values**: `color`, `font`, `length`, `background`, `url`, `string`, `automatic`.
- **data:template**: `name`, `localizedName`, `variant`, `variantId`, `isResponsive`, `isCustom`, `isAlternateRendering`.

### Blog

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog)

- **Widget settings / Switches**: `showDateHeader`, `showAuthor`, `showTimestamp`, `showCommentLink`, `showLabels`, `showLocation`, `showShareButtons`, `showAuthorProfile`, `showInlineAds`, `postsPerAd`, `style.layout`.
- **Widget settings / Texts**: `authorLabel`, `timestampLabel`, `commentLabel`, `postLabelsLabel`, `postLocationLabel`.
- **Widget settings / Retired settings**: `showBacklinks`, `backlinksLabel`, `showReactions`, `reactionsLabel`, `style.unittype`, `style.bgcolor`, `style.bordercolor`, `style.linkcolor`, `style.textcolor`, `style.urlcolor`, `disableGooglePlusShare`.
- **Widget data / Version 2**: `posts`, `newerPageUrl`, `olderPageUrl`, `feedLinks`, `messages.blogComment`, `cmtIframeInitialHeight`, `adCode`, `adClientId`, `navMessage`, `numPosts`, `title`, `description`, `showCmtPopup`, `backgroundColor`, `linkColor`, `textColor`, `languageCode`.
- **Widget data / Version 1**: `olderPageTitle`, `newerPageTitle`, `authorLabel`, `timestampLabel`, `commentLabel`, `postLabelsLabel`, `postLocationLabel`, `backlinksLabel`, `showAuthor`, `showTimestamp`, `showPostLabels`, `showLocation`, `showEmailButton`, `showBlogThisButton`, `showTwitterButton`, `showFacebookButton`, `showPinterestButton`, `showMobileShare`, `mobile`, `mobileLinkUrl`, `mobileLinkMsg`, `desktopLinkUrl`, `desktopLinkMsg`, `homeMsg`, `postCommentMsg`, `blogCommentMessage`, `blogTeamBlogMessage`, `feedLinksMsg`, `commentPostedByMsg`, `shareMsg`, `shareToTwitterMsg`, `shareToFacebookMsg`, `shareToPinterestMsg`, `blogThisMsg`, `emailThisMsg`, `emailPostMsg`, `deleteCommentMsg`, `editPostMsg`, `commentLabelPlural`, `showPlusOne`, `showDummy`.
- **Built-in includables, version 2 / Post**: `main`, `postCommentsAndAd`, `post`, `postMeta`, `postMetadataJSONImage`, `postMetadataJSONPublisher`, `postTitle`, `postHeader`, `postBody`, `postBodySnippet`, `postJumpLink`, `postFooter`, `postFooterAuthorProfile`, `aboutPostAuthor`.
- **Built-in includables, version 2 / Bylines**: `headerByline`, `footerBylines`, `bylineRegion`, `bylineByName`, `postAuthor`, `postTimestamp`, `postCommentsLink`, `commentsLink`, `postLabels`, `postLocation`, `emailPostIcon`, `postShareButtons`, `sharingButtons`, `sharingButtonContent`, `sharingButtonsMenu`, `sharingButton`, `sharingPlatformIcon`, `otherSharingButton`.
- **Built-in includables, version 2 / Comments**: `commentPicker`, `threadedComments`, `threadedCommentForm`, `threadedCommentJs`, `comments`, `commentsTitle`, `commentList`, `commentItem`, `commentAuthorAvatar`, `commentDeleteIcon`, `commentForm`, `commentFormIframeSrc`, `addComments`, `manageComments`.
- **Built-in includables, version 2 / Ads, feeds and the rest**: `inlineAd`, `defaultAdUnit`, `feedLinks`, `feedLinksBody`, `postPagination`, `previousPageLink`, `nextPageLink`, `homePageLink`, `tooltipCss`.
- **Built-in includables, version 2 / Retired**: `iframeComments`, `commentsLinkIframe`, `postReactions`, `platformShare`, `blogThisShare`, `facebookShare`, `linkShare`, `googlePlusShare`.
- **Built-in includables, version 1**: `main`, `status-message`, `post`, `shareButtons`, `comment_count_picker`, `comment_picker`, `threaded_comments`, `threaded-comment-form`, `comments`, `comment-form`, `commentDeleteIcon`, `nextprev`, `feedLinks`, `feedLinksBody`, `mobile-main`, `mobile-index-post`, `mobile-post`, `mobile-nextprev`, `postQuickEdit`, `threaded_comment_js`, `iframe_comments`, `backlinks`, `backlinkDeleteIcon`.

### Header

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/header)

- **Widget settings**: `displayUrl`, `displayWidth`, `displayHeight`, `useImage`, `shrinkToFit`, `imagePlacement`, `sectionWidth`.
- **Widget data**: `title`, `description`, `useImage`, `imagePlacement`, `sourceUrl`, `image`, `width`, `height`, `widthStyleStr`, `backgroundPositionStyleStr`, `shrinkToFit`, `sectionWidth`, `mobile`, `BEHIND`, `REPLACE`, `BEFORE_DESCRIPTION`.
- **Built-in includables**: `main`, `title`, `description`, `image`, `behindImageStyle`.

### HTML

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/html)

- **Widget settings**: `content`.
- **Widget data**: `title`, `content`.
- **Built-in includables**: `main`.

### Text

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/text)

- **Widget settings**: `content`.
- **Widget data**: `title`, `content`.
- **Built-in includables**: `main`.

### Image

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/image)

- **Widget settings**: `displayUrl`, `displayWidth`, `displayHeight`, `sectionWidth`, `shrinkToFit`, `link`, `caption`.
- **Widget data**: `title`, `sourceUrl`, `width`, `height`, `caption`, `link`, `shrinkToFit`, `sectionWidth`, `sourceSet`.
- **Built-in includables**: `main`, `content`.

### Profile

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/profile)

- **Widget settings**: `showaboutme`, `showlocation`.
- **Widget data / One author**: `title`, `userUrl`, `displayname`, `location`, `aboutme`, `showlocation`, `showaboutme`, `photo`, `photo.url`, `photo.width`, `photo.height`, `photo.alt`, `authorPhoto`, `authorPhoto.image`, `authorPhoto.width`, `authorPhoto.height`, `authorPhoto.alt`, `viewProfileMsg`.
- **Widget data / Team blog**: `team`, `authors`, `authors[i].userUrl`, `authors[i].display-name`, `authors[i].authorPhoto`, `authors[i].profileLogo`.
- **Widget data / Retired**: `profileLogo`, `hasgoogleprofile`.
- **Built-in includables**: `main`, `content`, `userProfile`, `userProfileImage`, `userProfileInfo`, `userProfileData`, `userProfileLink`, `userLocation`, `userProfileText`, `viewProfileLink`, `teamProfile`, `teamProfileLink`, `profileImage`, `authorProfileImage`, `defaultProfileImage`, `userGoogleProfile`.

### PageList

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/page-list)

- **Widget settings**: `pageListJson`, `homeTitle`.
- **Widget data**: `title`, `links`, `links[i].href`, `links[i].title`, `links[i].id`, `links[i].isCurrentPage`, `mobile`, `showPlaceholder`, `hasCurrentPage`, `overflow`, `pageListClass`.
- **Built-in includables**: `main`, `content`, `pageList`, `pageLink`, `overflowablePageList`, `overflowButton`.

### LinkList

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/link-list)

- **Widget settings**: `sorting`, `shownum`, `text-N`, `link-N`.
- **Widget data**: `title`, `links`, `links[i].name`, `links[i].target`, `sorting`, `shownum`.
- **Built-in includables**: `main`, `content`.

### Label

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/label)

- **Widget settings**: `sorting`, `display`, `showType`, `selectedLabelsList`, `showFreqNumbers`.
- **Widget data**: `title`, `display`, `showFreqNumbers`, `labels`, `labels[i].name`, `labels[i].url`, `labels[i].count`, `labels[i].cssSize`.
- **Built-in includables**: `main`, `content`, `list`, `cloud`.

### BlogArchive

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-archive)

- **Widget settings**: `showStyle`, `frequency`, `chronological`, `showPosts`, `showWeekEnd`, `yearPattern`, `monthPattern`, `weekPattern`, `dayPattern`.
- **Widget data**: `title`, `style`, `data`, `data[i].name`, `data[i].url`, `data[i].post-count`, `data[i].expclass`, `data[i].toggleId`, `data[i].data`, `data[i].data[j].data`, `toggleopen`, `name`, `url`, `post-count`, `expclass`, `toggleId`.
- **Widget data / Levels**: `HIERARCHY`, `FLAT`, `MENU`.
- **Built-in includables**: `main`, `content`, `flat`, `hierarchy`, `interval`, `posts`, `menu`, `toggle`.

### BlogSearch

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-search)

- **Widget data**: `title`, `data:blog.searchUrl`, `data:view.isSearch`, `data:view.search.query`, `data:view.isPreview`, `data:messages.search`, `data:messages.searchThisBlog`.
- **Built-in includables**: `main`, `content`, `searchForm`, `searchSubmit`.

### PopularPosts

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/popular-posts)

- **Widget settings**: `numItemsToShow`, `timeRange`, `showSnippets`, `showThumbnails`.
- **Widget data / Version 2**: `title`, `postDisplay`, `postDisplay.showTitle`, `postDisplay.showSnippet`, `postDisplay.showFeaturedImage`, `postDisplay.showDate`, `postDisplay.showAuthor`, `posts`, `id`, `body`, `snippets.short`, `snippets.long`, `featuredImage`, `url`, `shareUrl`, `emailPostUrl`, `commentsUrlOnclick`, `commentsUrl`, `numberOfComments`, `allowComments`, `hasJumpLink`, `date`, `lastUpdated`, `labels[i].name`, `labels[i].url`, `author.name`, `author.profileUrl`, `author.authorPhoto.image`, `absoluteUrl`, `commentSource`.
- **Widget data / Version 1**: `title`, `showThumbnails`, `showSnippets`, `thumbnailSize`, `posts`, `posts[i].id`, `posts[i].href`, `posts[i].title`, `posts[i].snippet`, `posts[i].thumbnail`, `posts[i].featuredImage`.
- **Built-in includables / Version 2**: `main`, `snippetedPosts`, `snippetedPostContent`, `snippetedPostTitle`, `snippetedPostByline`, `snippetedPostThumbnail`, `headerByline`, `footerBylines`, `bylineByName`, `bylineRegion`, `postAuthor`, `postTimestamp`, `postLabels`, `postLocation`, `postCommentsLink`, `commentsLink`, `postJumpLink`, `emailPostIcon`, `postShareButtons`, `sharingButtons`, `sharingButtonsMenu`, `sharingButton`, `sharingButtonContent`, `sharingPlatformIcon`, `otherSharingButton`, `blogThisShare`, `commentsLinkIframe`, `facebookShare`, `googlePlusShare`, `linkShare`, `platformShare`, `postReactions`.

### FeaturedPost

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/featured-post)

- **Widget settings**: `useMostRecentPost`, `postId`, `showPostTitle`, `showSnippet`, `showFirstImage`.
- **Widget data / Version 1**: `title`, `showPostTitle`, `showSnippet`, `showFirstImage`, `postTitle`, `postUrl`, `postSummary`, `postSummaryLong`, `postFirstImage`, `postNumComments`, `sharePostUrl`.
- **Widget data / Version 2**: `title`, `postDisplay.showTitle`, `postDisplay.showSnippet`, `postDisplay.showFeaturedImage`, `postDisplay.showDate`, `postDisplay.showAuthor`, `posts`.
- **Built-in includables / Version 1**: `main`, `content`.

### TextList

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/text-list)

- **Widget settings**: `item-N`, `shownum`, `sorting`.
- **Widget data**: `title`, `items`, `shownum`, `sorting`.
- **Built-in includables**: `main`, `content`.

### BlogList

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-list)

- **Widget settings**: `sortType`, `numItemsToShow`, `showIcon`, `showItemTitle`, `showItemSnippet`, `showItemThumbnail`, `showTimePeriodSinceLastUpdate`.
- **Widget data / The widget**: `title`, `showIcon`, `showItemTitle`, `showItemSnippet`, `showItemThumbnail`, `showTimePeriodSinceLastUpdate`, `sortType`, `numItemsToShow`, `totalItems`, `showNText`, `showAllText`, `items`, `linkColor`, `textColor`.
- **Widget data / Each item**: `blogTitle`, `blogUrl`, `blogIconUrl`, `itemTitle`, `itemUrl`, `itemSnippet`, `itemThumbnail`, `itemThumbnail.url`, `itemThumbnail.width`, `itemThumbnail.height`, `timePeriodSinceLastUpdate`, `displayStyle`.
- **Built-in includables**: `main`, `content`, `div.blog-list-container`, `ID_container`, `ul`, `ID_blogs`, `div.blog-icon`, `div.item-content`, `div.item-time`, `div.show-option`.

### Feed

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/feed)

- **Widget settings**: `feedUrl`, `numItemsShow`, `showItemDate`, `showItemAuthor`, `openLinksInNewWindow`.
- **Widget data**: `title`, `feedUrl`, `loadingMsg`, `numItemsShow`, `showItemDate`, `showItemAuthor`, `openLinksInNewWindow`.
- **Built-in includables**: `main`, `content`.

### ContactForm

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/contact-form)

- **Widget data**: `title`, `contactFormNameMsg`, `contactFormEmailMsg`, `contactFormMessageMsg`, `contactFormSendMsg`, `contactFormMessageSendingMsg`, `contactFormMessageSentMsg`, `contactFormMessageNotSentMsg`, `contactFormInvalidEmailMsg`, `contactFormEmptyMessageMsg`, `submitUrl`, `contactFormToken`.
- **Built-in includables**: `main`, `content`, `p`.

### Followers

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/followers)

- **Widget settings**: `useTemplateDefaultStyles`, `borderColorTransparent`, `contentHeadlineColor`, `contentTextColor`, `contentSecondaryTextColor`, `contentLinkColor`, `contentSecondaryLinkColor`, `endcapTextColor`, `endcapLinkColor`.
- **Widget data**: `title`, `codeSnippet`.
- **Built-in includables**: `main`.

### FollowByEmail

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/follow-by-email)

- **Widget data**: `title`, `feedPath`, `data:messages.emailAddress`, `data:messages.getEmailNotifications`.
- **Built-in includables**: `main`, `content`, `form`, `input.follow-by-email-address`, `input.follow-by-email-submit`.

### Subscribe

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/subscribe)

- **Widget data**: `title`, `feeds`, `widgetId`, `atomFeedTxt`, `feedIconImg`, `arrowDropdownImg`, `imagePathBase`, `isPublic`, `type`, `url`, `encodedUrl`.
- **Built-in includables**: `main`, `content`, `feeds`.

### Attribution

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/attribution)

- **Widget settings**: `copyright`.
- **Widget data**: `attribution`, `copyright`, `bloggerUrl`, `imageAuthor`, `imageAuthor.name`, `imageAuthor.url`, `messages.poweredByBlogger`, `messages.templateImagesBy`, `messages.templateImagesByLink`.
- **Built-in includables**: `main`, `div.blogger`, `div.image-attribution`, `div.copyright`.

### ReportAbuse

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/report-abuse)

- **Built-in includables**: `main`.

### AdSense

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/adsense)

- **Widget settings**: `style.layout`, `style.unittype`, `style.bgcolor`, `style.bordercolor`, `style.linkcolor`, `style.textcolor`, `style.urlcolor`.
- **Widget data**: `adCode`, `adClientId`, `data:blog.adsenseClientId`, `data:blog.adsenseHostId`, `data:blog.adsenseHasAds`, `data:blog.adsenseAutoAds`, `data:blog.analyticsAccountNumber`, `data:blog.analytics4`.
- **Built-in includables**: `main`, `defaultAdUnit`, `ins.adsbygoogle`, `data-ad-client`, `data-ad-host`, `style`, `data-analytics-uacct`, `script`.

### Stats

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/stats)

- **Widget settings**: `timeRange`, `showSparkline`, `sparklineStyle`, `showGraphicalCounter`, `showAnimatedCounter`.
- **Widget data**: `title`, `showSparkline`, `showGraphicalCounter`, `showAnimatedCounter`, `statsUrl`.
- **Built-in includables**: `main`, `content`, `div`, `script`, `span`.

### Translate

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/translate)

- **Widget settings**: `displayMode`.
- **Widget data**: `title`, `layout`, `pageLanguage`.
- **Built-in includables**: `main`, `content`.

### Wikipedia

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/wikipedia)

- **Widget data**: `title`, `searchResultsMsg`, `noResultsFoundMsg`, `enterTextMsg`, `moreMsg`, `fetchingErrorMsg`.
- **Built-in includables**: `main`, `content`, `form.wikipedia-search-form`, `input.wikipedia-search-input`, `div.wikipedia-search-results-header`, `div.wikipedia-search-results`, `div`, `nobr`.

### BloggerButton

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/blogger-button)

- **Widget settings**: `button`.
- **Widget data**: `fullButton`, `source`, `srcset`.
- **Built-in includables**: `main`.

### Navbar

[Alanların ve sürümlerin kaynak tablosu](https://blogger.fineshop.app/docs/theme-xml/widget-types/navbar)

- **Built-in includables**: `main`.

## EK C — Kaynak güncelliği ve kapsam notu

- Kaynakta bir simge `Deprecated` olarak işaretlenmişse yeni tema için kullanma. `Observed` bir Blogger Kit gözlemidir, Google garantisi değildir. `Google` işareti resmî kaynakla ilişkilendirilmiş bilgiyi ifade eder.
- Bu derleme her sayfanın alt başlığını indeksler ve pratik geliştirme sentezi sağlar; 15.700 satırlık asıl dokümantasyonun eksiksiz bir kopyası değildir. Tüm tokenların anlamı, sürüm matrisi ve sınır/edge case ayrıntıları için ilgili linke başvur.
- Blogger Code PE'nin seçili XML/veri arşivleri kontrol edildi; tüm tarihsel tekil makaleler kapsanmamıştır. Kullanıcıdan alınmış orijinal tema XML'i ve çalışan test blogu olmadığından Blogger üzerinde canlı yükleme testi gerçekleştirilmedi.
- Başvuru kaynakları: Blogger Kit (https://blogger.fineshop.app/docs/theme-xml), Google Blogger Help (https://support.google.com/blogger/), Blogger Code PE (https://bloggercode.orbiona.com/), Google Developers Blogger API (https://developers.google.com/blogger/docs/3.0/reference).


## EK D — Makine tarafından okunabilir alan / tip / sürüm dizini

Bu kompakt tablo yalnızca kaynakların açıkça alan tablosu olarak sunduğu satırlardan seçilmiş teknik adları, kaynak tiplerini, widget sürüm sütunlarını ve kanıt statüsünü taşır. `—`: kaynak satırında bu bilgi seçilemedi veya belirtilmedi. `V1/V2` widget neslidir (Layouts sürümü değildir). `✓/—` veya `Yes/No` kaynakta o sürüm için gösterilip gösterilmediği anlamındadır; çalışma zamanında değer dolu garantisi vermez. Legacy ve koşullu öğeler için kaynak açıklamasını kesinlikle oku. Başlıklar İngilizce bırakılmıştır ki ajan kaynak sayfada doğrudan bulabilsin.

### data:blog

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/data/blog)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `blogId` | string | — | Observed |
| field | `title` | string | — | Google |
| field | `homepageUrl` | URL | — | Google |
| field | `url` | URL | — | Google |
| field | `searchUrl` | URL | — | Observed |
| field | `blogspotFaviconUrl` | URL | — | Observed |
| field | `bloggerUrl` | URL | — | Observed |
| field | `hasCustomDomain` | boolean | — | Observed |
| field | `httpsEnabled` | boolean | — | Observed |
| field | `canonicalHomepageUrl` | URL | — | Deprecated |
| field | `canonicalUrl` | URL | — | Deprecated |
| field | `pageType` | string | — | Google |
| field | `pageName` | string | — | Observed |
| field | `pageTitle` | string | — | Google |
| field | `postId` | string | — | Observed |
| field | `pageId` | string | — | Observed |
| field | `searchLabel` | string | — | Observed |
| field | `searchQuery` | string | — | Observed |
| field | `metaDescription` | string | — | Observed |
| field | `postImageUrl` | string | — | Observed |
| field | `postImageThumbnailUrl` | string | — | Observed |
| field | `view` | string | — | Observed |
| field | `encoding` | string | — | Google |
| field | `languageDirection` | string | — | Google |
| field | `locale` | locale | — | Observed |
| field | `localeUnderscoreDelimited` | string | — | Observed |
| field | `feedLinks` | HTML | — | Google |
| field | `ieCssRetrofitLinks` | HTML | — | Observed |
| field | `latencyHeadScript` | HTML | — | Observed |
| field | `mobileHeadScript` | HTML | — | Deprecated |
| field | `meTag` | HTML | — | Deprecated |
| field | `adultContent` | boolean | — | Observed |
| field | `isPrivate` | boolean | — | Observed |
| field | `isPrivateBlog` | boolean | — | Observed |
| field | `jumpLinkMessage` | string | — | Observed |
| field | `hasCustomJumpLinkMessage` | boolean | — | Observed |
| field | `enabledCommentProfileImages` | boolean | — | Observed |
| field | `adsenseClientId` | string | — | Observed |
| field | `adsenseHostId` | string | — | Observed |
| field | `adsenseHasAds` | boolean | — | Observed |
| field | `adsenseAutoAds` | boolean | — | Observed |
| field | `analyticsAccountNumber` | string | — | Google |
| field | `analytics4` | boolean | — | Observed |
| field | `isMobile` | boolean | — | Google |
| field | `isMobileRequest` | boolean | — | Observed |
| field | `mobileClass` | string | — | Google |
| field | `isDynamicViewsAvailable` | boolean | — | Observed |
| field | `dynamicViewsScriptSrc` | string | — | Observed |
| field | `dynamicViewsCommentsSrc` | string | — | Observed |
| field | `disableGComments` | boolean | — | Observed |
| field | `gPlusViewType` | string | — | Deprecated |
| field | `plusOneApiSrc` | string | — | Deprecated |
| field | `sharing` | map | — | Observed |
| field | `sharing.platforms` | list | — | Observed |
| field | `sharing.platforms[i].key` | string | — | Observed |
| field | `sharing.platforms[i].name` | string | — | Observed |
| field | `sharing.platforms[i].shareMessage` | string | — | Observed |
| field | `sharing.platforms[i].target` | string | — | Observed |
| field | `sharing.disableGooglePlus` | boolean | — | Observed |
| field | `sharing.googlePlusBootstrap` | HTML | — | Deprecated |
| field | `sharing.googlePlusShareButtonWidth` | number | — | Deprecated |

### data:view

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/data/view)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `type` | string | — | Observed |
| field | `title` | string | — | Observed |
| field | `description` | string | — | Observed |
| field | `url` | URL | — | Observed |
| field | `featuredImage` | image | — | Observed |
| field | `postId` | number | — | Observed |
| field | `pageId` | number | — | Observed |
| field | `isHomepage` | boolean | — | Observed |
| field | `isMultipleItems` | boolean | — | Observed |
| field | `isSingleItem` | boolean | — | Observed |
| field | `isPost` | boolean | — | Observed |
| field | `isPage` | boolean | — | Observed |
| field | `isSearch` | boolean | — | Observed |
| field | `isLabelSearch` | boolean | — | Observed |
| field | `isArchive` | boolean | — | Observed |
| field | `isError` | boolean | — | Observed |
| field | `isPreview` | boolean | — | Observed |
| field | `isLayoutMode` | boolean | — | Observed |
| field | `isMobile` | boolean | — | Observed |
| field | `search` | map | — | Observed |
| field | `search.query` | string | — | Observed |
| field | `search.label` | string | — | Observed |
| field | `search.resultsMessage` | string | — | Observed |
| field | `search.resultsMessageHtml` | HTML | — | Observed |
| field | `archive` | map | — | Observed |
| field | `archive.year` | number | — | Observed |
| field | `archive.month` | number | — | Observed |
| field | `archive.day` | number | — | Observed |
| field | `archive.rangeMessage` | string | — | Observed |

### Posts

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/data/post)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `id` | number | 1, 2 | — |
| field | `title` | string | 1, 2 | — |
| field | `body` | HTML | 1, 2 | — |
| field | `snippet` | string | 1 | observed |
| field | `longSnippet` | string | 1 | observed |
| field | `snippets.short` | string | 2 | observed |
| field | `snippets.long` | string | 2 | observed |
| field | `hasJumpLink` | boolean | 1, 2 | observed |
| field | `jumpText` | string | 1 | observed |
| field | `isFirstPost` | boolean | 1, 2 | observed |
| field | `isDateStart` | boolean | 1, 2 | observed |
| field | `url` | URL | 1, 2 | — |
| field | `link` | string | 1, 2 | observed |
| field | `featuredImage` | image | 2 | observed |
| field | `firstImageUrl` | string | 1 | observed |
| field | `thumbnailUrl` | string | 1, 2 | observed |
| field | `enclosures` | list | 1, 2 | observed |
| field | `canonicalUrl` | URL | 1 | deprecated |
| field | `absoluteUrl` | URL | 1, 2 | deprecated |
| field | `date` | date | 1, 2 | observed |
| field | `lastUpdated` | date | 2 | observed |
| field | `timestamp` | string | 1 | — |
| field | `timestampISO8601` | string | 1 | observed |
| field | `lastUpdatedISO8601` | string | 1 | observed |
| field | `dateHeader` | string | 1 | — |
| field | `author` | string in 1, map in 2 | 1, 2 | — |
| field | `author.name` | string | 2 | observed |
| field | `author.profileUrl` | string | 2 | observed |
| field | `author.aboutMe` | string | 2 | observed |
| field | `author.authorPhoto` | map | 2 | observed |
| field | `authorProfileUrl` | string | 1 | observed |
| field | `authorAboutMe` | string | 1 | observed |
| field | `authorPhoto` | map | 1 | observed |
| field | `postAuthorClass` | string | 2 | observed |
| field | `adminClass` | string | 1, 2 | deprecated |
| field | `editUrl` | string | 1 | deprecated |
| field | `labels` | list | 1, 2 | — |
| field | `labels[i].name` | string | 1, 2 | — |
| field | `labels[i].url` | URL | 1, 2 | — |
| field | `labels[i].isLast` | boolean | 1 | — |
| field | `location` | map | 1, 2 | observed |
| field | `location.name` | string | 1, 2 | observed |
| field | `location.mapsUrl` | string | 1, 2 | observed |
| field | `shareUrl` | string | 2 | observed |
| field | `sharePostUrl` | string | 1 | observed |
| field | `emailPostUrl` | string | 1, 2 | — |
| field | `allowComments` | boolean | 1, 2 | — |
| field | `allowNewComments` | boolean | 1, 2 | observed |
| field | `noNewCommentsText` | string | 1, 2 | observed |
| field | `numberOfComments` | number | 2 | observed |
| field | `numComments` | number | 1 | — |
| field | `commentLabelFull` | string | 1 | observed |
| field | `commentsUrl` | URL | 2 | observed |
| field | `addCommentUrl` | URL | 1 | — |
| field | `commentsUrlOnclick` | string | 2 | observed |
| field | `addCommentOnclick` | string | 1 | observed |
| field | `embedCommentForm` | boolean | 1, 2 | observed |
| field | `showThreadedComments` | boolean | 1, 2 | — |
| field | `comments` | list | 1, 2 | — |
| field | `feedLinks` | list | 1, 2 | — |
| field | `commentSource` | number | 1, 2 | deprecated |
| field | `includeAd` | boolean | 1, 2 | observed |
| field | `adNumber` | number | 2 | observed |

### Comment data

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/data/comments)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `id` | string | 1, 2 | Google |
| field | `inReplyTo` | string | 1, 2 | Google |
| field | `body` | HTML | 1, 2 | Google |
| field | `isDeleted` | boolean | 1, 2 | Google |
| field | `timestamp` | string | 1, 2 | Google |
| field | `timestampValue` | number | 1, 2 | Observed |
| field | `timestampAbs` | number | 1, 2 | Observed |
| field | `url` | string | 1, 2 | Observed |
| field | `anchorName` | string | 1, 2 | Observed |
| field | `cmtBodyIdPostfix` | string | 1, 2 | Observed |
| field | `author` | string | 1, 2 | Google |
| field | `authorUrl` | string | 1, 2 | Google |
| field | `authorAvatarSrc` | string | 1, 2 | Observed |
| field | `authorAvatarImage` | HTML | 1, 2 | Observed |
| field | `authorPhoto` | map | 1, 2 | Observed |
| field | `authorUserType` | string | 2 | Observed |
| field | `favicon` | string | 1 | Observed |
| field | `deleteUrl` | string | 1, 2 | Deprecated |
| field | `adminClass` | string | 1, 2 | Deprecated |
| field | `authorClass` | string | 1 | Deprecated |
| field | `extraIconClass` | string | 2 | Deprecated |
| field | `showThreadedComments` | boolean | — | Google |
| field | `commentHtml` | HTML | — | Google |
| field | `commentPagingRequired` | boolean | 1, 2 | — |
| field | `commentRangeText` | string | 1, 2 | — |
| field | `hasOlderLinks` | boolean | 1, 2 | — |
| field | `hasNewerLinks` | boolean | 1, 2 | — |
| field | `embedCommentForm` | boolean | 1, 2 | Observed |
| field | `allowNewComments` | boolean | 1, 2 | Observed |
| field | `noNewCommentsText` | string | 1, 2 | Observed |
| field | `commentFormIframeSrc` | string | 1, 2 | Observed |
| field | `appRpcRelayPath` | string | 1, 2 | Observed |
| field | `cmtfpIframe` | HTML | 1, 2 | Observed |
| field | `cmtIframeInitialHeight` | string | 1, 2 | Observed |
| field | `messages.blogComment` | string | 2 | Observed |
| field | `blogCommentMessage` | string | 1 | Observed |
| field | `blogTeamBlogMessage` | string | 1 | Observed |
| field | `showCmtPopup` | boolean | 1, 2 | Observed |
| field | `commentSrc` | string | — | Google |
| field | `commentSource` | number | — | Google |

### Widgets

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/data/widgets)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `id` | string | — | Observed |
| field | `type` | string | — | Observed |
| field | `sectionId` | string | — | Observed |
| field | `title` | string | — | Observed |
| field | `posts` | list | — | Observed |
| field | `posts[i].id` | number | — | Observed |
| field | `posts[i].title` | string | — | Observed |
| field | `posts[i].featuredImage` | image | — | Observed |
| field | `posts[i].showInlineAds` | boolean | — | Observed |
| field | `headerByline` | map | — | Observed |
| field | `headerByline.regionName` | string | — | Observed |
| field | `headerByline.items` | list | — | Observed |
| field | `footerBylines` | list | — | Observed |
| field | `footerBylines[i].regionName` | string | — | Observed |
| field | `footerBylines[i].items` | list | — | Observed |
| field | `allBylineItems` | list | — | Observed |
| field | `items[i].name` | string | — | Observed |
| field | `items[i].label` | string | — | Observed |
| field | `instanceId` | string | — | Google |
| field | `version` | number | — | Observed |

### data:skin

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/data/skin)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `vars` | map | — | Observed |
| field | `override` | string | — | Observed |
| field | `name` | string | — | — |
| field | `localizedName` | string | — | — |
| field | `variant` | string | — | — |
| field | `variantId` | string | — | — |
| field | `isResponsive` | boolean | — | — |
| field | `isCustom` | boolean | — | — |
| field | `isAlternateRendering` | boolean | — | — |

### Blog

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `showDateHeader` | — | — | Observed |
| setting | `showAuthor` | — | — | Observed |
| setting | `showTimestamp` | — | — | Observed |
| setting | `showCommentLink` | — | — | Observed |
| setting | `showLabels` | — | — | Observed |
| setting | `showLocation` | — | — | Observed |
| setting | `showShareButtons` | — | — | Observed |
| setting | `showAuthorProfile` | — | — | Observed |
| setting | `showInlineAds` | — | — | Observed |
| setting | `postsPerAd` | — | — | Observed |
| setting | `style.layout` | — | — | Observed |
| setting | `authorLabel` | — | — | Observed |
| setting | `timestampLabel` | — | — | Observed |
| setting | `commentLabel` | — | — | Observed |
| setting | `postLabelsLabel` | — | — | Observed |
| setting | `postLocationLabel` | — | — | Observed |
| setting | `disableGooglePlusShare` | — | — | Observed, Deprecated |
| data | `posts` | list | 2 | Google |
| data | `newerPageUrl` | URL | 2 | Google |
| data | `olderPageUrl` | URL | 2 | Google |
| data | `feedLinks` | list | 2 | Google |
| data | `messages.blogComment` | string | 2 | Observed |
| data | `cmtIframeInitialHeight` | string | 2 | Observed |
| data | `adCode` | string | 2 | Observed |
| data | `adClientId` | string | 2 | Observed |
| data | `navMessage` | string | 2 | Observed |
| data | `numPosts` | number | 2 | Observed |
| data | `title` | string | 2 | Observed |
| data | `description` | string | 2 | Observed |
| data | `showCmtPopup` | boolean | 2 | Observed |
| data | `backlinksLabel` | — | 1 | Google, Deprecated |
| data | `showMobileShare` | — | 1 | Observed |
| data | `mobile` | — | 1 | Observed |
| data | `homeMsg` | — | 1 | Observed |
| data | `postCommentMsg` | — | 1 | Observed |
| data | `blogCommentMessage` | — | 1 | Observed |
| data | `blogTeamBlogMessage` | — | 1 | Observed |
| data | `feedLinksMsg` | — | 1 | Observed |
| data | `commentPostedByMsg` | — | 1 | Observed |
| data | `shareMsg` | — | 1 | Observed |
| data | `emailPostMsg` | — | 1 | Observed |
| data | `deleteCommentMsg` | — | 1 | Observed |
| data | `editPostMsg` | — | 1 | Deprecated |
| data | `commentLabelPlural` | — | 1 | Deprecated |
| includable | `main` | — | 2 | Observed |
| includable | `postCommentsAndAd` | — | 2 | Observed |
| includable | `post` | — | 2 | Observed |
| includable | `postMeta` | — | 2 | Observed |
| includable | `postMetadataJSONImage` | — | 2 | Observed |
| includable | `postMetadataJSONPublisher` | — | 2 | Observed |
| includable | `postTitle` | — | 2 | Observed |
| includable | `postHeader` | — | 2 | Observed |
| includable | `postBody` | — | 2 | Observed |
| includable | `postBodySnippet` | — | 2 | Observed |
| includable | `postJumpLink` | — | 2 | Observed |
| includable | `postFooter` | — | 2 | Observed |
| includable | `postFooterAuthorProfile` | — | 2 | Observed |
| includable | `aboutPostAuthor` | — | 2 | Observed |
| includable | `headerByline` | — | 2 | Observed |
| includable | `footerBylines` | — | 2 | Observed |
| includable | `bylineRegion` | — | 2 | Observed |
| includable | `bylineByName` | — | 2 | Observed |
| includable | `postAuthor` | — | 2 | Observed |
| includable | `postTimestamp` | — | 2 | Observed |
| includable | `postCommentsLink` | — | 2 | Observed |
| includable | `commentsLink` | — | 2 | Observed |
| includable | `postLabels` | — | 2 | Observed |
| includable | `postLocation` | — | 2 | Observed |
| includable | `emailPostIcon` | — | 2 | Observed |
| includable | `postShareButtons` | — | 2 | Observed |
| includable | `commentPicker` | — | 2 | Observed |
| includable | `threadedComments` | — | 2 | Observed |
| includable | `threadedCommentForm` | — | 2 | Observed |
| includable | `threadedCommentJs` | — | 2 | Observed |
| includable | `comments` | — | 2 | Observed |
| includable | `commentsTitle` | — | 2 | Observed |
| includable | `commentList` | — | 2 | Observed |
| includable | `commentItem` | — | 2 | Observed |
| includable | `commentAuthorAvatar` | — | 2 | Observed |
| includable | `commentDeleteIcon` | — | 2 | Observed, Deprecated |
| includable | `commentForm` | — | 2 | Observed |
| includable | `commentFormIframeSrc` | — | 2 | Observed |
| includable | `addComments` | — | 2 | Observed |
| includable | `manageComments` | — | 2 | Observed |
| includable | `inlineAd` | — | 2 | Observed |
| includable | `defaultAdUnit` | — | 2 | Observed |
| includable | `feedLinks` | — | 2 | Observed |
| includable | `feedLinksBody` | — | 2 | Observed |
| includable | `tooltipCss` | — | 2 | Observed |
| includable | `iframeComments` | — | 2 | Google |
| includable | `commentsLinkIframe` | — | 2 | Google |
| includable | `postReactions` | — | 2 | — |
| includable | `main` | — | 1 | — |
| includable | `status-message` | — | 1 | — |
| includable | `post` | — | 1 | — |
| includable | `shareButtons` | — | 1 | — |
| includable | `comment_count_picker` | — | 1 | — |
| includable | `comment_picker` | — | 1 | — |
| includable | `threaded_comments` | — | 1 | — |
| includable | `threaded-comment-form` | — | 1 | — |
| includable | `comments` | — | 1 | — |
| includable | `comment-form` | — | 1 | — |
| includable | `commentDeleteIcon` | — | 1 | — |
| includable | `nextprev` | — | 1 | — |
| includable | `feedLinks` | — | 1 | — |
| includable | `feedLinksBody` | — | 1 | — |
| includable | `mobile-main` | — | 1 | — |
| includable | `mobile-index-post` | — | 1 | — |
| includable | `mobile-post` | — | 1 | — |
| includable | `mobile-nextprev` | — | 1 | — |
| includable | `postQuickEdit` | — | 1 | Deprecated |
| includable | `threaded_comment_js` | — | 1 | Deprecated |
| includable | `iframe_comments` | — | 1 | Deprecated |

### Header

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/header)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `displayUrl` | — | — | Observed |
| setting | `displayWidth` | — | — | Observed |
| setting | `displayHeight` | — | — | Observed |
| setting | `useImage` | — | — | Observed |
| setting | `shrinkToFit` | — | — | Observed |
| setting | `imagePlacement` | — | — | Observed |
| setting | `sectionWidth` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `description` | string | ✓ / ✓ | Google |
| field | `useImage` | boolean | ✓ / ✓ | Observed |
| field | `imagePlacement` | string | ✓ / ✓ | Observed |
| field | `sourceUrl` | string | ✓ / ✓ | Observed |
| field | `image` | — | / ✓ / image | Observed |
| field | `width` | string (V1), number (V2) | ✓ / ✓ | Observed |
| field | `height` | string (V1), number (V2) | ✓ / ✓ | Observed |
| field | `widthStyleStr` | — | ✓ / / string | Observed |
| field | `backgroundPositionStyleStr` | string | ✓ / ✓ | Observed |
| field | `shrinkToFit` | boolean | ✓ / ✓ | Observed |
| field | `sectionWidth` | number | ✓ / ✓ | Observed |
| field | `mobile` | — | ✓ / / boolean | Observed |
| field | `imagePlacement` | — | Option in the Layout editor / What Blogger’s markup prints | — |
| field | `BEHIND` | — | Behind title and description / The title and the description, with the banner as their CSS background | — |
| field | `REPLACE` | — | Instead of title and description / The banner as an `img`, linked to the homepage | — |
| field | `BEFORE_DESCRIPTION` | — | Have description placed after the image / The banner as an `img`, then the description | — |
| includable | `main` | — | ✓ / ✓, `var='this'` | Observed |
| includable | `title` | — | ✓ / ✓ | Observed |
| includable | `description` | — | ✓ / ✓ | Observed |
| includable | `image` | — | / ✓ / The banner as a responsive image, linked to the homepage | Observed |
| includable | `behindImageStyle` | — | / ✓ / A `<style>` that sets the banner as the background of `.header-widget` | Observed |

### HTML

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/html)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `content` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `content` | string | ✓ / ✓ | Google |
| includable | `main` | — | ✓ / ✓ | Observed |

### Text

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/text)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `content` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `content` | string | ✓ / ✓ | Google |
| includable | `main` | — | ✓ / ✓ | Observed |

### Image

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/image)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `displayUrl` | — | — | Observed |
| setting | `displayWidth` | — | — | Observed |
| setting | `displayHeight` | — | — | Observed |
| setting | `sectionWidth` | — | — | Observed |
| setting | `shrinkToFit` | — | — | Observed |
| setting | `link` | — | — | Observed |
| setting | `caption` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `sourceUrl` | string | ✓ / ✓ | Google |
| field | `width` | number | ✓ / ✓ | Google |
| field | `height` | number | ✓ / ✓ | Google |
| field | `caption` | string | ✓ / ✓ | Google |
| field | `link` | string | ✓ / ✓ | Observed |
| field | `shrinkToFit` | boolean | ✓ / ✓ | Observed |
| field | `sectionWidth` | number | ✓ / ✓ | Observed |
| field | `sourceSet` | — | / ✓ / string | Observed |
| includable | `main` | — | ✓ / ✓ | Observed |
| includable | `content` | — | / ✓ / The image, its link and the caption | Observed |

### Profile

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/profile)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `showaboutme` | — | — | observed |
| setting | `showlocation` | — | — | observed |
| field | `title` | string | ✓ / ✓ | observed |
| field | `userUrl` | string | ✓ / ✓ | — |
| field | `displayname` | string | ✓ / ✓ | — |
| field | `location` | string | ✓ / ✓ | — |
| field | `aboutme` | string | ✓ / ✓ | — |
| field | `showlocation` | boolean | ✓ / ✓ | observed |
| field | `showaboutme` | boolean | ✓ / ✓ | observed |
| field | `photo` | object | ✓ / — | — |
| field | `photo.url` | string | ✓ / — | — |
| field | `photo.width` | number | ✓ / — | — |
| field | `photo.height` | number | ✓ / — | — |
| field | `photo.alt` | string | ✓ / — | observed |
| field | `authorPhoto` | object | — / ✓ | observed |
| field | `authorPhoto.image` | image | — / ✓ | observed |
| field | `authorPhoto.alt` | string | — / ✓ | observed |
| field | `viewProfileMsg` | string | ✓ / ✓ | — |
| field | `team` | boolean | ✓ / ✓ | — |
| field | `authors` | list | ✓ / ✓ | — |
| field | `authors[i].userUrl` | string | ✓ / ✓ | observed |
| field | `authors[i].display-name` | string | ✓ / ✓ | observed |
| field | `authors[i].authorPhoto` | object | — / ✓ | observed |
| field | `authors[i].profileLogo` | string | ✓ / ✓ | deprecated |
| field | `profileLogo` | — | — | deprecated |
| field | `hasgoogleprofile` | — | — | deprecated |
| includable | `main` | — | ✓ / ✓, `var='this'` | observed |
| includable | `content` | — | — / ✓ | observed |
| includable | `userProfile` | — | — / ✓ | observed |
| includable | `userProfileImage` | — | — / ✓ | observed |
| includable | `userProfileInfo` | — | — / ✓ | observed |
| includable | `userProfileData` | — | — / ✓ | observed |
| includable | `userProfileLink` | — | — / ✓ | observed |
| includable | `userLocation` | — | — / ✓ | observed |
| includable | `userProfileText` | — | — / ✓ | observed |
| includable | `viewProfileLink` | — | — / ✓ | observed |
| includable | `teamProfile` | — | — / ✓ | observed |
| includable | `teamProfileLink` | — | — / ✓ | observed |
| includable | `profileImage` | — | — / ✓ | observed |
| includable | `authorProfileImage` | — | — / ✓ | observed |
| includable | `defaultProfileImage` | — | — / ✓ | observed |
| includable | `userGoogleProfile` | — | — / ✓ | deprecated |

### PageList

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/page-list)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `pageListJson` | — | — | Observed |
| setting | `homeTitle` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `links` | list | ✓ / ✓ | Google |
| field | `links[i].href` | URL or string | ✓ / ✓ | Google |
| field | `links[i].title` | string | ✓ / ✓ | Google |
| field | `links[i].id` | string | ✓ / ✓ | Observed |
| field | `links[i].isCurrentPage` | boolean | ✓ / ✓ | Observed |
| field | `mobile` | — | ✓ / / boolean | Observed |
| field | `showPlaceholder` | boolean | ✓ / not confirmed | Observed |
| field | `hasCurrentPage` | boolean | ✓ / not confirmed | Observed |
| includable | `main` | — | ✓ / ✓ | Observed |
| includable | `content` | — | / ✓ / `div.widget-content` with `pageList` | Observed |
| includable | `pageList` | — | / ✓ / A `ul`, with the class `pageListClass` when it is set, and `pageLink` for each item | Observed |
| includable | `pageLink` | — | / ✓ / An `li`, with the class `overflowable-item` when `overflow` is set and `selected` for the current page, around `a[href]` | Observed |
| includable | `overflowablePageList` | — | / ✓ / `div.overflowable-container > div.overflowable-contents > div.container` around `pageList` with the two names set, then a hidden `div.overflow-button` with `overflowButton` | Observed |
| includable | `overflowButton` | — | / ✓ / The content of the overflow button, the `verticalMoreIcon` icon | Observed |

### LinkList

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/link-list)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `sorting` | — | — | Observed |
| setting | `shownum` | — | — | Observed |
| setting | `text-N` | — | — | Observed |
| setting | `link-N` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `links` | list | ✓ / ✓ | Google |
| field | `links[i].name` | string | ✓ / ✓ | Google |
| field | `links[i].target` | string | ✓ / ✓ | Google |
| field | `sorting` | string | ✓ / ✓ | Observed |
| field | `shownum` | number or empty | ✓ / ✓ | Observed |
| includable | `main` | — | ✓ / ✓ | Observed |
| includable | `content` | — | / ✓ / `div.widget-content > ul`, with `li > a[href=target]` and the name for each link | Observed |

### Label

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/label)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `sorting` | — | — | Observed |
| setting | `display` | — | — | Observed |
| setting | `showType` | — | — | Observed |
| setting | `selectedLabelsList` | — | — | Observed |
| setting | `showFreqNumbers` | — | — | Observed |
| field | `title` | string | ✓ / ✓ | Observed |
| field | `display` | string | ✓ / ✓ | Observed |
| field | `showFreqNumbers` | boolean | ✓ / ✓ | Observed |
| field | `labels` | list | ✓ / ✓ | Google |
| field | `labels[i].name` | string | ✓ / ✓ | Google |
| field | `labels[i].url` | string | ✓ / ✓ | Google |
| field | `labels[i].count` | number | ✓ / ✓ | Google |
| field | `labels[i].cssSize` | number | ✓ / ✓ | Observed |
| includable | `main` | — | ✓ / ✓, `var='this'` | Observed |
| includable | `content` | — | / ✓ / `div.widget-content` with the class `list-label-widget-content` or `cloud-label-widget-content`, then `list` or `cloud` | Observed |
| includable | `list` | — | / ✓ / A `ul` with one `li > a.label-name` per label, and `span.label-count` inside the link when counts are on | Observed |
| includable | `cloud` | — | / ✓ / One `span.label-size.label-size-N` per label, holding `a.label-name` and the count | Observed |

### BlogArchive

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-archive)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `showStyle` | — | — | Observed |
| setting | `frequency` | — | — | Observed |
| setting | `chronological` | — | — | Observed |
| setting | `showPosts` | — | — | Observed |
| setting | `showWeekEnd` | — | — | Observed |
| setting | `yearPattern` | — | — | Observed |
| setting | `monthPattern` | — | — | Observed |
| setting | `weekPattern` | — | — | Observed |
| setting | `dayPattern` | — | — | Observed |
| field | `title` | string | — | Observed |
| field | `style` | string | — | Google |
| field | `data` | list | — | Google |
| field | `data[i].name` | string | — | Google |
| field | `data[i].url` | URL | — | Google |
| field | `data[i].post-count` | number | — | Google |
| field | `data[i].expclass` | string | — | Observed |
| field | `data[i].toggleId` | string | — | Observed |
| field | `data[i].data` | list | — | Observed |
| field | `data[i].data[j].data` | list | — | Observed |
| field | `toggleopen` | string | — | Observed |
| includable | `main` | — | ✓ / ✓, `var='this'` | Observed |
| includable | `content` | — | / ✓ / `div.widget-content > #ArchiveList > #BlogArchive1_ArchiveList`, with `hierarchy` for `HIERARCHY` and `flat` for the two other styles | Observed |
| includable | `flat` | — | ✓, `var='data'` / ✓ | Observed |
| includable | `hierarchy` | — | / ✓ / Includes `interval` with `data` | Observed |
| includable | `interval` | — | ✓, `var='intervalData'` / ✓, `var='intervals'` | Observed |
| includable | `posts` | — | ✓, `var='posts'` / ✓, `var='posts'` | Observed |
| includable | `menu` | — | ✓, `var='data'` / / `select#BlogArchive1_ArchiveMenu`, a first option with the title, then one `option` per period with its URL as `value` | Observed |
| includable | `toggle` | — | ✓, `var='interval'` / / `a.toggle > span.zippy`, with ▼ for an open period and ► (◄ in right-to-left blogs) for a closed one | Observed |

### BlogSearch

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-search)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `title` | string | ✓ / ✓ | Observed |
| data | `data:blog.searchUrl` | — | — | — |
| data | `data:view.isPreview` | — | — | — |
| data | `data:messages.search` | — | — | — |
| data | `data:messages.searchThisBlog` | — | — | — |
| includable | `main` | — | ✓ / ✓ | Observed |
| includable | `content` | — | / ✓ / `div.widget-content` with `role='search'`, around `searchForm` | Observed |
| includable | `searchForm` | — | / ✓ / The form: `urlParamsAsFormInput`, `div.search-input` with the `q` field, then `searchSubmit` | Observed |
| includable | `searchSubmit` | — | / ✓ / `input.search-action` of type `submit`, with the value `data:messages.search.escaped` | Observed |

### PopularPosts

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/popular-posts)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `numItemsToShow` | — | — | Observed |
| setting | `timeRange` | — | — | Observed |
| setting | `showSnippets` | — | — | Observed |
| setting | `showThumbnails` | — | — | Observed |
| field | `title` | string | 2 | Google |
| field | `postDisplay` | object | 2 | Observed |
| field | `postDisplay.showTitle` | boolean | 2 | Observed |
| field | `postDisplay.showSnippet` | boolean | 2 | Observed |
| field | `postDisplay.showFeaturedImage` | boolean | 2 | Observed |
| field | `postDisplay.showDate` | boolean | 2 | Observed |
| field | `postDisplay.showAuthor` | boolean | 2 | Observed |
| field | `posts` | list | 2 | Observed |
| field | `id` | number | 2 | Observed |
| field | `featuredImage` | image | 2 | Observed |
| field | `url` | URL | 2 | Observed |
| field | `commentsUrl` | URL | 2 | Observed |
| field | `numberOfComments` | number | 2 | Observed |
| field | `absoluteUrl` | URL. Replaced by `url` in 2015 | 2 | Deprecated |
| field | `commentSource` | number. Always `0` since Google+ closed in 2019 | 2 | Deprecated |
| field | `title` | string | 1 | Observed |
| field | `showThumbnails` | boolean | 1 | Observed |
| field | `showSnippets` | boolean | 1 | Observed |
| field | `thumbnailSize` | number | 1 | Observed |
| field | `posts` | list | 1 | Observed |
| field | `posts[i].id` | string | 1 | Observed |
| field | `posts[i].href` | URL | 1 | Observed |
| field | `posts[i].title` | string | 1 | Observed |
| field | `posts[i].snippet` | string | 1 | Observed |
| field | `posts[i].thumbnail` | string | 1 | Observed |
| field | `posts[i].featuredImage` | image | 1 | Observed |
| includable | `snippetedPosts` | — | 2 | Observed |
| includable | `snippetedPostContent` | — | 2 | Observed |
| includable | `snippetedPostTitle` | — | 2 | Observed |
| includable | `snippetedPostByline` | — | 2 | Observed |
| includable | `snippetedPostThumbnail` | — | 2 | Observed |

### FeaturedPost

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/featured-post)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `useMostRecentPost` | — | — | Observed |
| setting | `postId` | — | — | Observed |
| setting | `showPostTitle` | — | — | Observed |
| setting | `showSnippet` | — | — | Observed |
| setting | `showFirstImage` | — | — | Observed |
| field | `title` | string | 1 | Observed |
| field | `showPostTitle` | boolean | 1 | Observed |
| field | `showSnippet` | boolean | 1 | Observed |
| field | `showFirstImage` | boolean | 1 | Observed |
| field | `postTitle` | string | 1 | Observed |
| field | `postUrl` | URL | 1 | Observed |
| field | `postSummary` | string | 1 | Observed |
| field | `postSummaryLong` | string | 1 | Observed |
| field | `postFirstImage` | string | 1 | Observed |
| field | `postNumComments` | number | 1 | Observed |
| field | `sharePostUrl` | string | 1 | Observed |
| field | `title` | string | 2 | Google |
| field | `postDisplay.showTitle` | boolean | 2 | Observed |
| field | `postDisplay.showSnippet` | boolean | 2 | Observed |
| field | `postDisplay.showFeaturedImage` | boolean | 2 | Observed |
| field | `posts` | list | 2 | Observed |
| includable | `main` | — | 1 | Observed |
| includable | `content` | — | 1 | Observed |

### TextList

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/text-list)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `item-N` | — | — | Observed |
| setting | `shownum` | — | — | Observed |
| setting | `sorting` | — | — | Observed |
| field | `title` | string | — | Observed |
| field | `items` | list of strings | — | Google |
| field | `shownum` | number or empty | — | Observed |
| field | `sorting` | string | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |

### BlogList

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/blog-list)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `sortType` | — | — | observed |
| setting | `numItemsToShow` | — | — | observed |
| setting | `showIcon` | — | — | observed |
| setting | `showItemTitle` | — | — | observed |
| setting | `showItemSnippet` | — | — | observed |
| setting | `showItemThumbnail` | — | — | observed |
| setting | `showTimePeriodSinceLastUpdate` | — | — | observed |
| field | `title` | string | — | observed |
| field | `sortType` | string | — | observed |
| field | `numItemsToShow` | number | — | observed |
| field | `totalItems` | number | — | observed |
| field | `showNText` | string | — | observed |
| field | `showAllText` | string | — | observed |
| field | `items` | list | — | observed |
| field | `blogTitle` | string | — | observed |
| field | `blogUrl` | string | — | observed |
| field | `blogIconUrl` | string | — | observed |
| field | `itemTitle` | string | — | observed |
| field | `itemUrl` | string | — | observed |
| field | `itemSnippet` | string | — | observed |
| field | `itemThumbnail` | object | — | observed |
| field | `itemThumbnail.url` | string | — | observed |
| field | `timePeriodSinceLastUpdate` | string | — | observed |
| field | `displayStyle` | string | — | observed |
| includable | `main` | — | Yes / Yes | observed |
| includable | `content` | — | No / Yes | observed |
| includable | `div.blog-icon` | — | The icon, written as `data-lateloadsrc` instead of `src` / — | — |
| includable | `div.item-content` | — | The thumbnail (`div.item-thumbnail`), the post title (`span.item-title`) and the excerpt (`span.item-snippet`), the excerpt preceded by " - " when the title is shown / — | — |
| includable | `div.item-time` | — | `timePeriodSinceLastUpdate` / — | — |
| includable | `div.show-option` | — | Two links, `ID_show-n` (hidden at first) and `ID_show-all`, written only when `numItemsToShow` is not `0` and `totalItems` is larger / — | — |

### Feed

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/feed)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `feedUrl` | — | — | Observed |
| setting | `numItemsShow` | — | — | Observed |
| setting | `showItemDate` | — | — | Observed |
| setting | `showItemAuthor` | — | — | Observed |
| setting | `openLinksInNewWindow` | — | — | Observed |
| field | `title` | string | — | Observed |
| field | `feedUrl` | string | — | Google |
| field | `loadingMsg` | string | — | Observed |
| field | `numItemsShow` | number | — | Observed |
| field | `showItemDate` | boolean | — | Observed |
| field | `showItemAuthor` | boolean | — | Observed |
| field | `openLinksInNewWindow` | boolean | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |

### ContactForm

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/contact-form)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `title` | — | — | Observed |
| field | `contactFormNameMsg` | — | — | Observed |
| field | `contactFormEmailMsg` | — | — | Observed |
| field | `contactFormMessageMsg` | — | — | Observed |
| field | `contactFormSendMsg` | — | — | Observed |
| field | `contactFormMessageSendingMsg` | — | — | Observed |
| field | `contactFormMessageSentMsg` | — | — | Observed |
| field | `contactFormMessageNotSentMsg` | — | — | Observed |
| field | `contactFormInvalidEmailMsg` | — | — | Observed |
| field | `contactFormEmptyMessageMsg` | — | — | Observed |
| field | `submitUrl` | — | — | Observed |
| field | `contactFormToken` | — | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |
| includable | `p` | — | `contact-form-error-message` / `ID_contact-form-error-message` | — |
| includable | `p` | — | `contact-form-success-message` / `ID_contact-form-success-message` | — |

### Followers

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/followers)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `useTemplateDefaultStyles` | — | — | Observed |
| setting | `borderColorTransparent` | — | — | Observed |
| setting | `contentHeadlineColor` | — | — | Observed |
| setting | `contentTextColor` | — | — | Observed |
| setting | `contentSecondaryTextColor` | — | — | Observed |
| setting | `contentLinkColor` | — | — | Observed |
| setting | `contentSecondaryLinkColor` | — | — | Observed |
| setting | `endcapTextColor` | — | — | Observed |
| setting | `endcapLinkColor` | — | — | Observed |
| field | `title` | string | — | Observed |
| field | `codeSnippet` | string | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |

### FollowByEmail

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/follow-by-email)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `title` | string | — | Observed |
| field | `feedPath` | string | — | Observed |
| includable | `main` | — | — | Observed |
| includable | `content` | — | — | Observed |

### Subscribe

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/subscribe)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `title` | string | Yes / Yes | Observed |
| field | `feeds` | list | Yes / Yes | Observed |
| field | `widgetId` | string | Yes / Yes | Observed |
| field | `atomFeedTxt` | string | Yes / Yes | Observed |
| field | `feedIconImg` | string | Yes / Yes | Observed |
| field | `arrowDropdownImg` | string | Yes / Yes | Observed |
| field | `imagePathBase` | string | Yes / Yes | Observed |
| field | `isPublic` | boolean | Yes / No | Observed |
| field | `type` | string | — | Observed |
| field | `title` | string | — | Observed |
| field | `url` | string | — | Observed |
| field | `encodedUrl` | string | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |
| includable | `feeds` | — | No / Yes, `var='feeds'` | Observed |

### Attribution

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/attribution)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `copyright` | — | — | Observed |
| field | `attribution` | string | Yes / No | Observed |
| field | `copyright` | string | No / Yes | Observed |
| field | `bloggerUrl` | string | No / Yes | Observed |
| field | `imageAuthor` | object | No / Yes | Observed |
| field | `imageAuthor.name` | string | No / Yes | Observed |
| field | `imageAuthor.url` | string | No / Yes | Observed |
| includable | `main` | — | Yes / Yes, `var='this'` | Observed |

### ReportAbuse

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/report-abuse)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| includable | `main` | — | Yes / Yes | Observed |

### AdSense

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/adsense)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `style.layout` | — | — | Observed |
| setting | `style.unittype` | — | — | Deprecated |
| field | `adCode` | string | Yes / Yes | Observed |
| field | `adClientId` | string | No / Yes | Observed |
| field | `data:blog.adsenseClientId` | — | — | — |
| field | `data:blog.adsenseHostId` | — | — | — |
| field | `data:blog.adsenseHasAds` | — | — | — |
| field | `data:blog.adsenseAutoAds` | — | — | — |
| field | `data:blog.analyticsAccountNumber` | — | — | Google |
| field | `data:blog.analytics4` | — | — | Google |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `defaultAdUnit` | — | No / Yes | Observed |

### Stats

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/stats)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `timeRange` | — | — | Observed |
| setting | `showSparkline` | — | — | Observed |
| setting | `sparklineStyle` | — | — | Observed |
| setting | `showGraphicalCounter` | — | — | Observed |
| setting | `showAnimatedCounter` | — | — | Observed |
| field | `title` | string | — | Google |
| field | `showSparkline` | boolean | — | Observed |
| field | `showGraphicalCounter` | boolean | — | Observed |
| field | `showAnimatedCounter` | boolean | — | Observed |
| field | `statsUrl` | string | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |

### Translate

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/translate)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `displayMode` | — | — | Observed |
| field | `title` | string | — | Observed |
| field | `layout` | string | — | Observed |
| field | `pageLanguage` | string | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |

### Wikipedia

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/wikipedia)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| field | `title` | string | — | Observed |
| field | `searchResultsMsg` | string | — | Observed |
| field | `noResultsFoundMsg` | string | — | Observed |
| field | `enterTextMsg` | string | — | Observed |
| field | `moreMsg` | string | — | Observed |
| field | `fetchingErrorMsg` | string | — | Observed |
| includable | `main` | — | Yes / Yes | Observed |
| includable | `content` | — | No / Yes | Observed |

### BloggerButton

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/blogger-button)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| setting | `button` | — | — | Observed |
| field | `fullButton` | string | Yes / No | Google |
| field | `source` | string | No / Yes | Observed |
| field | `srcset` | string | No / Yes | Observed |
| includable | `main` | — | Yes / Yes | Observed |

### Navbar

[Kaynak](https://blogger.fineshop.app/docs/theme-xml/widget-types/navbar)

| Kategori | Identifier | Tür | Sürüm | Kaynak statüsü |
|---|---|---|---|---|
| includable | `main` | — | Yes / Yes | Observed |

