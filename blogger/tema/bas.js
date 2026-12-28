// <head> içinde, sayfa çizilmeden önce çalışır: renk modu, liste görünümü, kenar çubuğu ve görsel hafifletme.
(() => {
  const kok = document.documentElement;
  const kayitli = localStorage.getItem('theme');
  kok.classList.toggle('dark', kayitli ? kayitli === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  // Tarayıcı çubuğu sayfanın üst zeminiyle aynı renkte olur; mod değişince tema.js yeniden çağırır
  window.cubukRengi = () => document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', kok.classList.contains('dark') ? '#2b2d33' : '#faf7f3');
  window.cubukRengi();
  kok.classList.toggle('dar', localStorage.getItem('gorunum') === 'dar');
  kok.classList.toggle('kenarsiz', localStorage.getItem('kenar') === 'gizli');

  // Google'daki görselin adresine -rw-v1 ekler: aynı boyutta, saydamlığı koruyan sıkıştırılmış WebP
  window.hafifGorsel = (adres) => /googleusercontent\.com|bp\.blogspot\.com/.test(adres)
    ? adres.replace(/([\/=][sw]\d+(?:-(?!rw)[a-z0-9]+)*)(?=\/[^\/]*$|$)/, '$1-rw-v1')
    : adres;

  const hafiflet = (img) => {
    const asil = img.getAttribute('src');
    if (!asil) return;
    const hafif = window.hafifGorsel(asil);
    if (hafif !== asil) {
      const boylar = img.getAttribute('srcset');
      // WebP gelmezse özgün görsele dön
      img.addEventListener('error', () => {
        img.removeAttribute('srcset');
        img.src = asil;
      }, { once: true });
      if (boylar) img.srcset = boylar.split(/,\s+/).map((boy) => {
        const [adres, en] = boy.trim().split(/\s+/);
        return `${window.hafifGorsel(adres)} ${en}`;
      }).join(', ');
      img.src = hafif;
    }
    // Sayfa başındaki görsel, adresi değiştikten sonra beklemeden yüklenir
    if (img.dataset.kapak === 'on') img.loading = 'eager';
  };

  // Yazıdaki ilk görsel dışındakiler ekrana yaklaşınca yüklenir; açıklaması olmayan, yazının başlığını alır
  let yaziGorseli = 0;
  const yaziIci = (img) => {
    if (yaziGorseli++ > 0) img.loading = 'lazy';
    img.decoding = 'async';
    if (!img.alt) img.alt = document.querySelector('.yazi_basligi')?.textContent.trim() ?? '';
    hafiflet(img);
  };
  const cerceve = (iframe) => {
    if (iframe.loading === 'lazy') return;
    iframe.loading = 'lazy';
    if (iframe.src) iframe.src = iframe.src;
  };

  const isler = [
    ['img[data-kapak]', hafiflet],
    ['.yazi_icerik img', yaziIci],
    ['.yazi_icerik iframe', cerceve],
  ];
  // Hem sayfa ayrıştırılırken hem de sonradan eklenen kartlarda çalışır
  const islendi = new WeakSet();
  const isle = (oge, is) => {
    if (islendi.has(oge)) return;
    islendi.add(oge);
    is(oge);
  };
  new MutationObserver((kayitlar) => {
    for (const { addedNodes } of kayitlar) {
      for (const dugum of addedNodes) {
        if (dugum.nodeType !== 1) continue;
        for (const [secici, is] of isler) {
          if (dugum.matches(secici)) isle(dugum, is);
          else if (dugum.firstElementChild) dugum.querySelectorAll(secici).forEach((oge) => isle(oge, is));
        }
      }
    }
  }).observe(kok, { childList: true, subtree: true });
})();
