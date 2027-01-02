// <head> içinde, sayfa çizilmeden önce çalışır: renk modu, liste görünümü, kenar çubuğu ve görsel hafifletme.
(() => {
  const kok = document.documentElement;
  const tercih = (ad) => {
    try { return localStorage.getItem(ad); } catch { return null; }
  };
  const kayitli = tercih('theme');
  kok.classList.toggle('dark', kayitli ? kayitli === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  // Tarayıcı çubuğu sayfanın üst zeminiyle aynı renkte olur; mod değişince tema.js yeniden çağırır
  window.cubukRengi = () => document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', kok.classList.contains('dark') ? '#2b2d33' : '#faf7f3');
  window.cubukRengi();
  kok.classList.toggle('dar', tercih('gorunum') === 'dar');
  kok.classList.toggle('kenarsiz', tercih('kenar') === 'gizli');
  if (tercih('boy')) kok.dataset.boy = tercih('boy');

  // Google'daki görselin adresine -rw-v1 ekler: aynı boyutta, saydamlığı koruyan sıkıştırılmış WebP
  window.hafifGorsel = (adres) => /googleusercontent\.com|bp\.blogspot\.com/.test(adres)
    ? adres.replace(/([\/=][sw]\d+(?:-(?!rw)[a-z0-9]+)*)(?=\/[^\/]*$|$)/, '$1-rw-v1')
    : adres;

  const hafifBoylar = (boylar) => boylar.split(/,\s+/).map((boy) => {
    const [adres, en] = boy.trim().split(/\s+/);
    return `${window.hafifGorsel(adres)} ${en}`;
  }).join(', ');

  // Kapak ve ön yükleme aynı WebP adreslerini kullanmalı.
  const kapak = document.querySelector('meta[data-kapak-set]');
  if (kapak && 'imageSrcset' in HTMLLinkElement.prototype) {
    const bag = document.createElement('link');
    bag.rel = 'preload';
    bag.as = 'image';
    bag.fetchPriority = 'high';
    bag.imageSizes = kapak.dataset.kapakBoy;
    bag.imageSrcset = hafifBoylar(kapak.dataset.kapakSet);
    document.head.append(bag);
  }

  const hafiflet = (img) => {
    const asil = img.getAttribute('src');
    if (!asil) return;
    const hafif = window.hafifGorsel(asil).replace(
      /^(https:\/\/blogger\.googleusercontent\.com\/[^?#]+\/w\d+-h\d+-rw)(\/[^/]+\.png)$/i, '$1-v1$2');
    if (hafif !== asil) {
      const boylar = img.getAttribute('srcset');
      // WebP gelmezse özgün görsele dön
      img.addEventListener('error', () => {
        img.removeAttribute('srcset');
        img.src = asil;
      }, { once: true });
      if (boylar) img.srcset = hafifBoylar(boylar);
      img.src = hafif;
    }
    // Sayfa başındaki görsel, adresi değiştikten sonra beklemeden yüklenir
    if (img.dataset.kapak === 'on') img.loading = 'eager';
  };

  // Yazıdaki ilk görsel dışındakiler ekrana yaklaşınca yüklenir; açıklaması olmayan, yazının başlığını alır
  let yaziGorseli = 0;
  const yaziIci = (img) => {
    const ilk = yaziGorseli++ === 0;
    if (!ilk) img.loading = 'lazy';
    // Kapak yüklenirken ilk içerik görseli aynı önceliğe yükselmesin.
    else if (kapak && !img.hasAttribute('fetchpriority')) img.fetchPriority = 'low';
    img.decoding = 'async';
    if (!img.hasAttribute('alt')) img.alt = document.querySelector('.yazi_basligi')?.textContent.trim() ?? '';
    // İlk resmi tarayıcı HTML'den önceden isteyebilir. Mevcut WebP'yi tekrar indirme.
    if (ilk && /-rw\//.test(img.src)) return;
    hafiflet(img);
  };
  const cerceve = (iframe) => {
    // Oynatıcıyı kullanıcı istediğinde yükle. Özgün izinleri ve başlangıç zamanını koru.
    let adres;
    try { adres = new URL(iframe.src); } catch { return; }
    const video = adres.pathname.match(/^\/embed\/([\w-]{11})\/?$/);
    if (video && /^https?:$/.test(adres.protocol) &&
        /^(www\.)?youtube(-nocookie)?\.com$/.test(adres.hostname) && !iframe.hasAttribute('srcdoc')) {
      const dugme = document.createElement('button');
      dugme.type = 'button';
      dugme.className = 'video_baslat';
      dugme.setAttribute('aria-label', 'Videoyu oynat' + (iframe.title ? ': ' + iframe.title : ''));
      const resim = document.createElement('img');
      resim.alt = '';
      resim.loading = 'lazy';
      resim.src = 'https://i.ytimg.com/vi/' + video[1] + '/hqdefault.jpg';
      resim.onerror = () => resim.remove();
      islendi.add(resim);
      dugme.append(resim);
      dugme.onclick = () => {
        adres.searchParams.set('autoplay', '1');
        iframe.loading = 'eager';
        iframe.title ||= 'YouTube videosu';
        iframe.src = adres.href;
        dugme.replaceWith(iframe);
        iframe.focus();
      };
      iframe.replaceWith(dugme);
      return;
    }
    if (iframe.loading === 'lazy') return;
    iframe.loading = 'lazy';
    if (iframe.src) iframe.src = iframe.src;
  };

  // Eklenen alt ağacı tek geçişte tara. Salt metin ve simgeler için sorgu yapma.
  const hedef = 'img[data-kapak], .yazi_icerik img, .yazi_icerik iframe';
  const islendi = new WeakSet();
  const isle = (oge) => {
    if (islendi.has(oge)) return;
    islendi.add(oge);
    if (oge.tagName === 'IFRAME') cerceve(oge);
    else if (oge.hasAttribute('data-kapak')) hafiflet(oge);
    else yaziIci(oge);
  };
  const gozcu = new MutationObserver((kayitlar) => {
    // Aynı bildirimde üst öğeyle birlikte taranan dalları tekrar sorgulama.
    const taranan = new Set();
    for (const { addedNodes } of kayitlar) {
      for (const dugum of addedNodes) {
        if (dugum.nodeType !== 1 || !dugum.isConnected) continue;
        if (taranan.has(dugum.parentElement)) {
          if (dugum.firstElementChild) taranan.add(dugum);
          continue;
        }
        if (dugum.tagName === 'IMG' || dugum.tagName === 'IFRAME') {
          if (dugum.matches(hedef)) isle(dugum);
        } else if (dugum.firstElementChild && !dugum.matches('svg, .kod_kutusu')) {
          taranan.add(dugum);
          dugum.querySelectorAll(hedef).forEach(isle);
        }
      }
    }
  });
  const izle = (alan) => gozcu.observe(alan, { childList: true, subtree: true });
  izle(kok);
  // İlk yüklemede widget kapakları da işlenir. Sonra yalnız dinamik medya alanlarını izle.
  document.addEventListener('DOMContentLoaded', () => {
    gozcu.disconnect();
    document.querySelectorAll('#yazi_listesi, .yazi_icerik').forEach(izle);
  }, { once: true });
})();
