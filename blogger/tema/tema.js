// Temanın tüm davranışları. Dış kütüphane kullanmaz; <body> sonunda çalışır.
(() => {
  const kok = document.documentElement;
  const bul = (secici, kapsam = document) => kapsam.querySelector(secici);
  const hepsi = (secici, kapsam = document) => [...kapsam.querySelectorAll(secici)];
  const OZEL_ETIKETLER = ['full_title', 'no_side', 'left_side', 'right_side'];

  /** Öğe kurar: kur('a', { class: 'x', href: '#' }, çocuk, ...) */
  const kur = (ad, ozellikler = {}, ...cocuklar) => {
    const oge = document.createElement(ad);
    for (const [anahtar, deger] of Object.entries(ozellikler)) {
      if (deger !== undefined) oge.setAttribute(anahtar, deger);
    }
    oge.append(...cocuklar.filter((c) => c != null));
    return oge;
  };
  const simge = (ad) => {
    const kap = document.createElement('template');
    kap.innerHTML = `<svg class="simge" aria-hidden="true"><use href="#i-${ad}"/></svg>`;
    return kap.content.firstChild;
  };
  const kodCoz = (metin) => {
    try { return decodeURIComponent(metin); } catch { return metin; }
  };
  const etiketAdresi = (etiket) => `/search/label/${encodeURIComponent(etiket)}`;

  /* ---------- Yazı akışı ve kartlar ---------- */

  const akislar = new Map();
  const akis = (etiket, adet) => {
    const adres = `/feeds/posts/summary${etiket ? `/-/${encodeURIComponent(etiket)}` : ''}?alt=json&max-results=${adet}`;
    if (!akislar.has(adres)) {
      const istek = fetch(adres)
        .then((y) => { if (!y.ok) throw new Error(y.status); return y.json(); })
        .then(({ feed }) => (feed.entry ?? []).map((g) => ({
          kimlik: g.id.$t.split('post-').pop(),
          baslik: g.title.$t,
          adres: g.link.find((l) => l.rel === 'alternate')?.href ?? '#',
          tarih: new Date(g.published.$t).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }),
          gorsel: g.media$thumbnail?.url,
        })));
      // Hata önbellekte kalmasın, sonraki açılışta yeniden denensin
      istek.catch(() => akislar.delete(adres));
      akislar.set(adres, istek);
    }
    return akislar.get(adres);
  };

  // Akıştaki 72 piksellik görselin adresini istenen boyuta çevirir
  const boyutla = (adres, en, boy) => /ytimg\.com|img\.youtube/.test(adres)
    ? adres.replace(/\/(?:default|\w*default)\.jpg/, '/mqdefault.jpg')
    : adres.replace(/([\/=])s72(?:-[a-z0-9]+)*/, `$1w${en}-h${boy}-p-k-no-nu`);

  const kucukKart = ({ baslik, adres, tarih, gorsel }, { en = 480, boy = 320 } = {}) => kur('a', { class: 'mini_kart', href: adres },
    kur('span', { class: 'mini_gorsel' }, gorsel
      ? kur('img', { src: boyutla(gorsel, en, boy), 'data-kapak': '', alt: '', loading: 'lazy', width: en, height: boy })
      : simge('image')),
    kur('span', { class: 'mini_yazi' },
      kur('strong', {}, baslik),
      kur('small', {}, tarih)));

  /* ---------- Renk modu ---------- */

  hepsi('[data-mod]').forEach((dugme) => dugme.addEventListener('click', () => {
    const koyu = kok.classList.toggle('dark');
    localStorage.setItem('theme', koyu ? 'dark' : 'light');
    window.cubukRengi();
    hepsi('svg', dugme).forEach((s) => s.animate(
      [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }],
      { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)' },
    ));
  }));

  /* ---------- Pencereler: mobil menü, arama, görsel ---------- */

  const pencereAc = (pencere) => {
    if (pencere && !pencere.open) pencere.showModal();
  };
  document.addEventListener('click', (e) => {
    const acan = e.target.closest('[data-ac]');
    if (acan) {
      e.preventDefault();
      pencereAc(document.getElementById(acan.dataset.ac));
      return;
    }
    // Kapat düğmesi ya da pencerenin dışındaki karartı
    if (e.target.closest('[data-kapat]') || e.target.matches('dialog')) e.target.closest('dialog')?.close();
  });

  /* ---------- Üst menü ---------- */

  const menu = bul('.ana_menu > ul');
  if (menu) {
    const mobil = bul('#mobil_menu ul');
    let acik = null;
    const kapat = () => {
      acik?.classList.remove('acik');
      acik?.firstElementChild.setAttribute('aria-expanded', 'false');
      acik = null;
    };

    // Tek etiketli panel: altı küçük kart
    const listePaneli = async (panel, etiket) => {
      const yazilar = await akis(etiket, 6);
      panel.replaceChildren(
        kur('div', { class: 'mega_liste' }, ...yazilar.map((y) => kucukKart(y, { en: 144, boy: 144 }))),
        kur('a', { class: 'mega_tumu', href: etiketAdresi(etiket) }, 'Tümünü gör', simge('ok')),
      );
    };

    // Birden çok etiketli panel: solda etiketler, sağda seçili etiketin son yazıları
    const sekmePaneli = (panel, etiketler) => {
      const icerik = kur('div', { class: 'mega_icerik' });
      const dugmeler = etiketler.map((etiket) => kur('a', { href: etiketAdresi(etiket) }, simge('tag'), etiket));
      const sec = async (sira) => {
        dugmeler.forEach((d, i) => d.classList.toggle('secili', i === sira));
        const yazilar = await akis(etiketler[sira], 3).catch(() => []);
        if (dugmeler[sira].classList.contains('secili')) icerik.replaceChildren(...yazilar.map((y) => kucukKart(y)));
      };
      dugmeler.forEach((d, i) => {
        d.addEventListener('pointerenter', () => sec(i));
        d.addEventListener('focus', () => sec(i));
      });
      panel.replaceChildren(kur('div', { class: 'mega_sekmeler' }, ...dugmeler), icerik);
      return sec(0);
    };

    for (const madde of menu.children) {
      const baglanti = madde.firstElementChild;
      const ad = baglanti.textContent.trim();
      const etiketler = hepsi('.mega', madde).map((m) => kodCoz(m.dataset.label));
      const altListe = bul(':scope > ul', madde);

      if (!etiketler.length && !altListe) {
        mobil?.append(kur('li', {}, baglanti.cloneNode(true)));
        continue;
      }

      // Mobil menü: tek etiket doğrudan etiket sayfasına gider, ötekiler açılır liste olur
      if (etiketler.length === 1) {
        mobil?.append(kur('li', {}, kur('a', { href: etiketAdresi(etiketler[0]) }, ad)));
      } else {
        const alt = altListe?.cloneNode(true)
          ?? kur('ul', {}, ...etiketler.map((e) => kur('li', {}, kur('a', { href: etiketAdresi(e) }, e))));
        mobil?.append(kur('li', {}, kur('details', { name: 'mobil' }, kur('summary', {}, ad, simge('asagi')), alt)));
      }

      const dugme = kur('button', { type: 'button', 'aria-expanded': 'false' }, ad, simge('asagi'));
      baglanti.replaceWith(dugme);
      let panel = altListe;
      if (etiketler.length) {
        hepsi('.mega', madde).forEach((m) => m.remove());
        panel = kur('div', {}, kur('div', { class: 'bekle' }));
        madde.append(panel);
      }
      panel.className = etiketler.length ? 'mega_panel' : 'alt_menu';

      let dolu = !etiketler.length;
      dugme.addEventListener('click', () => {
        const buydu = acik === madde;
        kapat();
        if (buydu) return;
        acik = madde;
        madde.classList.add('acik');
        dugme.setAttribute('aria-expanded', 'true');
        if (dolu) return;
        dolu = true;
        const is = etiketler.length === 1 ? listePaneli(panel, etiketler[0]) : sekmePaneli(panel, etiketler);
        is.catch(() => { dolu = false; panel.textContent = 'Yazılar yüklenemedi, birazdan yeniden dene.'; });
      });
    }
    document.addEventListener('click', (e) => { if (acik && !acik.contains(e.target)) kapat(); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !acik) return;
      acik.firstElementChild.focus();
      kapat();
    });
  }

  /* ---------- Kaydırma: yapışkan üst menü ve ilerleme halkası ---------- */

  const ustMenu = bul('#ust_menu');
  const halka = bul('#ilerleme');
  let bekliyor = false;
  const kaydirma = () => {
    bekliyor = false;
    const oran = Math.min(scrollY / Math.max(kok.scrollHeight - innerHeight, 1), 1);
    ustMenu?.classList.toggle('yapisik', scrollY >= 100);
    halka?.classList.toggle('gorunur', scrollY >= 100);
    halka?.style.setProperty('--oran', oran.toFixed(4));
  };
  addEventListener('scroll', () => {
    if (bekliyor) return;
    bekliyor = true;
    requestAnimationFrame(kaydirma);
  }, { passive: true });
  requestAnimationFrame(kaydirma);
  bul('#ilerleme button')?.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Hero: yazılıp silinen meslekler ---------- */

  const yazan = bul('.typer');
  if (yazan) {
    const kelimeler = yazan.dataset.words.split(',').map((k) => [...k]);
    const renkler = yazan.dataset.colors.split(',');
    const imlec = bul('.cursor');
    if (imlec) imlec.textContent = '_';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      yazan.textContent = kelimeler[0].join('');
    } else {
      let kelime = 0, harf = 0, yon = 1;
      const adim = () => {
        // Hero ekranda değilken boşuna çalışmasın
        if (document.hidden || scrollY > innerHeight) return setTimeout(adim, 800);
        yazan.style.color = renkler[kelime % renkler.length];
        yazan.textContent = kelimeler[kelime].slice(0, harf).join('');
        let bekle = 100;
        if (yon > 0 && harf === kelimeler[kelime].length) { yon = -1; bekle = 800; }
        else if (yon < 0 && harf === 0) { yon = 1; kelime = (kelime + 1) % kelimeler.length; }
        else harf += yon;
        return setTimeout(adim, bekle);
      };
      adim();
    }
  }

  /* ---------- Yazı listesi: süzgeç, görünüm, diğer yayınlar ---------- */

  const liste = bul('#yazi_listesi');
  if (liste) {
    const sayfalar = new Map();
    const sayfaAl = (adres) => {
      if (!sayfalar.has(adres)) {
        const istek = fetch(adres).then((y) => { if (!y.ok) throw new Error(y.status); return y.text(); }).then((html) => {
          const belge = new DOMParser().parseFromString(html, 'text/html');
          return { kartlar: hepsi('#yazi_listesi > *', belge), sonraki: bul('#diger_yazilar', belge)?.getAttribute('href') };
        });
        istek.catch(() => sayfalar.delete(adres));
        sayfalar.set(adres, istek);
      }
      return sayfalar.get(adres);
    };
    const kopya = (dugumler) => dugumler.map((d) => document.importNode(d, true));

    let sayfalayici = bul('#sayfalayici');
    const sonrakiYaz = (adres) => {
      let dugme = bul('#diger_yazilar');
      if (!dugme && adres) {
        dugme = kur('a', { id: 'diger_yazilar', class: 'dugme' }, 'Diğer yayınlar');
        sayfalayici ??= liste.parentElement.appendChild(kur('div', { id: 'sayfalayici', class: 'sayfalayici' }));
        sayfalayici.append(dugme);
      }
      if (!dugme) return;
      dugme.hidden = !adres;
      if (adres) dugme.href = adres;
    };

    document.addEventListener('click', async (e) => {
      const dugme = e.target.closest('#diger_yazilar');
      if (!dugme || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (dugme.ariaBusy === 'true') return;
      dugme.ariaBusy = 'true';
      try {
        const { kartlar, sonraki } = await sayfaAl(dugme.href);
        const varOlan = new Set(hepsi('[data-id]', liste).map((k) => k.dataset.id));
        liste.append(...kopya(kartlar.filter((k) => !varOlan.has(k.dataset.id))));
        sonrakiYaz(sonraki);
      } catch {
        location.href = dugme.href;
      }
      dugme.ariaBusy = 'false';
    });

    // Ana sayfadaki etiketler gerçek bağlantıdır; burada sayfadan ayrılmadan listeyi değiştirir
    const suzgec = bul('.suzgec');
    const ilk = { kartlar: [...liste.children], sonraki: bul('#diger_yazilar')?.getAttribute('href') };
    let sonSecim = 0;
    suzgec?.addEventListener('click', async (e) => {
      const dugme = e.target.closest('a');
      if (!dugme || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const secim = ++sonSecim;
      hepsi('a', suzgec).forEach((d) => {
        if (d === dugme) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
      liste.ariaBusy = 'true';
      try {
        const { kartlar, sonraki } = dugme.hasAttribute('data-tumu') ? ilk : await sayfaAl(dugme.href);
        if (secim !== sonSecim) return;
        liste.replaceChildren(...kopya(kartlar));
        sonrakiYaz(sonraki);
      } catch {
        location.href = dugme.href;
      }
      liste.ariaBusy = 'false';
    });
  }

  const gorunumDugmeleri = hepsi('[data-gorunum]');
  const gorunumYaz = () => gorunumDugmeleri.forEach((d) => {
    d.setAttribute('aria-pressed', String((d.dataset.gorunum === 'dar') === kok.classList.contains('dar')));
  });
  gorunumDugmeleri.forEach((d) => d.addEventListener('click', () => {
    kok.classList.toggle('dar', d.dataset.gorunum === 'dar');
    localStorage.setItem('gorunum', d.dataset.gorunum);
    gorunumYaz();
  }));
  gorunumYaz();

  // Yazı sayfasında kenar çubuğunu gizle/göster; tercih bütün yazılarda geçerlidir, düzeni stil.css kurar
  hepsi('.kenar_dugmesi').forEach((d) => d.addEventListener('click', () => {
    const yer = okunanYer();
    const once = yer?.getBoundingClientRect().top;
    localStorage.setItem('kenar', kok.classList.toggle('kenarsiz') ? 'gizli' : 'acik');
    if (yer) scrollBy({ top: yer.getBoundingClientRect().top - once, behavior: 'instant' });
    if (d.matches('.yuzen_dugme') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      d.animate([{ opacity: 0.8, scale: 1 }, { opacity: 0, scale: 1.7 }], { duration: 600, easing: 'ease-out', pseudoElement: '::after' });
    }
  }));
  // Yazının ortasındayken satırlar yeniden dizilir; ekranın üst kısmındaki kelime yerinde kalsın diye onu bulur
  function okunanYer() {
    const govde = bul('.yazi_govde')?.getBoundingClientRect();
    if (!govde || govde.top > 0) return null;
    const nokta = [govde.left + govde.width / 2, innerHeight * 0.3];
    const imlec = document.caretPositionFromPoint?.(...nokta);
    const aralik = imlec ? document.createRange() : document.caretRangeFromPoint?.(...nokta);
    if (imlec) aralik.setStart(imlec.offsetNode, imlec.offset);
    if (aralik?.startContainer.nodeType !== Node.TEXT_NODE) return document.elementFromPoint(...nokta);
    // Boş aralığın yeri ölçülemeyebilir, bir harf kaplasın
    const bas = Math.max(Math.min(aralik.startOffset, aralik.startContainer.length - 1), 0);
    aralik.setStart(aralik.startContainer, bas);
    aralik.setEnd(aralik.startContainer, Math.min(bas + 1, aralik.startContainer.length));
    return aralik;
  }

  /* ---------- Paylaş ---------- */

  const PAYLAS = [
    ['facebook', 'Facebook', '#3b5998', (a) => `https://www.facebook.com/sharer/sharer.php?u=${a}`],
    ['x-twitter', 'X', '#0f1419', (a, b) => `https://twitter.com/intent/tweet?text=${b}&url=${a}`],
    ['whatsapp', 'WhatsApp', '#1da851', (a, b) => `https://wa.me/?text=${b}%20${a}`],
    ['telegram', 'Telegram', '#0088cc', (a, b) => `https://t.me/share/url?url=${a}&text=${b}`],
    ['pinterest', 'Pinterest', '#e60023', (a, b, g) => `https://pinterest.com/pin/create/button/?url=${a}&description=${b}&media=${g}`],
    ['reddit', 'Reddit', '#ff4500', (a, b) => `https://www.reddit.com/submit?url=${a}&title=${b}`],
    ['linkedin', 'LinkedIn', '#0077b5', (a) => `https://www.linkedin.com/sharing/share-offsite/?url=${a}`],
    ['tumblr', 'Tumblr', '#35465c', (a, b) => `https://www.tumblr.com/share/link?url=${a}&name=${b}`],
    ['mail', 'E-posta', '#555555', (a, b) => `mailto:?subject=${b}&body=${a}`],
  ];
  const paylasDugmeleri = ({ adres, baslik, gorsel = '' }) => {
    const kopyala = kur('button', { type: 'button', title: 'Bağlantıyı kopyala', 'aria-label': 'Bağlantıyı kopyala' }, simge('copy'));
    kopyala.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(adres);
        bildir('Bağlantı kopyalandı');
      } catch {
        prompt('Bağlantı:', adres);
      }
    });
    return [...PAYLAS.map(([ad, etiket, renk, kalip]) => kur('a', {
      href: kalip(...[adres, baslik, gorsel].map(encodeURIComponent)),
      target: '_blank', rel: 'noopener', title: `Paylaş: ${etiket}`, 'aria-label': `Paylaş: ${etiket}`, style: `--renk:${renk}`,
    }, simge(ad))), kopyala];
  };
  const bildir = (metin) => {
    const kutu = kur('div', { class: 'bildirim', role: 'status' }, metin);
    document.body.append(kutu);
    setTimeout(() => kutu.remove(), 2200);
  };

  hepsi('.yazi_paylas').forEach((kutu) => kutu.append(...paylasDugmeleri(kutu.dataset)));

  // Kartlarda düğmeler özetin yerine açılır; ilk tıklamada kurulur
  document.addEventListener('click', (e) => {
    const dugme = e.target.closest('.kart_paylas');
    if (!dugme) return;
    const ozet = bul('.kart_ozet', dugme.closest('article'));
    if (!bul('.paylas_dugmeleri', ozet)) {
      ozet.append(kur('div', { class: 'paylas_dugmeleri' }, ...paylasDugmeleri(dugme.dataset)));
    }
    dugme.setAttribute('aria-expanded', String(ozet.classList.toggle('paylas_acik')));
  });

  /* ---------- Yazı sayfası ---------- */

  const yazi = bul('.yazi');
  const icerik = bul('.yazi_icerik');

  // İlgili yazılar: ortak etiketi en çok olandan başlar
  /** Yana kayan şeride önceki/sonraki okları ekler; kart sayısı sığıyorsa oklar gizlenir */
  const seritOklari = (serit, yer) => {
    const ok = (ad, etiket, yon) => {
      const dugme = kur('button', { type: 'button', title: etiket, 'aria-label': etiket }, simge(ad));
      dugme.addEventListener('click', () => serit.scrollBy({
        left: yon * serit.clientWidth,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      }));
      return dugme;
    };
    const geri = ok('sol', 'Önceki yazılar', -1);
    const ileri = ok('sag', 'Sonraki yazılar', 1);
    const oklar = kur('div', { class: 'serit_oklari' }, geri, ileri);
    const guncelle = () => {
      const son = serit.scrollWidth - serit.clientWidth;
      oklar.hidden = son < 8;
      geri.disabled = serit.scrollLeft < 8;
      ileri.disabled = serit.scrollLeft > son - 8;
    };
    yer.append(oklar);
    serit.addEventListener('scroll', guncelle, { passive: true });
    new ResizeObserver(guncelle).observe(serit);
  };

  const ilgili = bul('.ilgili');
  if (ilgili) {
    const kur_ = async () => {
      const etiketler = hepsi('.yazi_etiketleri a').map((a) => a.dataset.etiket).filter((e) => !OZEL_ETIKETLER.includes(e)).slice(0, 4);
      const akisler = await Promise.all(etiketler.map((e) => akis(e, 8).catch(() => [])));
      const puan = new Map();
      akisler.flat().forEach((y) => {
        if (y.kimlik === yazi.dataset.id) return;
        const onceki = puan.get(y.kimlik);
        puan.set(y.kimlik, { y, n: (onceki?.n ?? 0) + 1 });
      });
      const secilen = [...puan.values()].sort((a, b) => b.n - a.n).slice(0, 6);
      if (!secilen.length) return ilgili.remove();
      const serit = bul('.kart_seridi', ilgili);
      serit.replaceChildren(...secilen.map(({ y }) => kucukKart(y, { en: 600, boy: 400 })));
      seritOklari(serit, bul('.ilgili_ust', ilgili));
      return undefined;
    };
    yaklasinca(ilgili, kur_);
  }

  // Önceki/sonraki yazının başlığı: sayfanın yalnızca <title> etiketine kadarı okunur
  const baslikOku = async (adres) => {
    const kesici = new AbortController();
    const yanit = await fetch(adres, { signal: kesici.signal });
    const okuyucu = yanit.body.pipeThrough(new TextDecoderStream()).getReader();
    let metin = '';
    for (;;) {
      const { value, done } = await okuyucu.read();
      metin += value ?? '';
      const baslik = metin.match(/<title>([\s\S]*?)<\/title>/);
      if (baslik || done) {
        kesici.abort();
        return new DOMParser().parseFromString(baslik?.[1] ?? '', 'text/html').body.textContent.trim();
      }
    }
  };
  hepsi('.komsu a').forEach((a) => yaklasinca(a, async () => {
    const baslik = await baslikOku(a.href).catch(() => '');
    if (baslik) bul('span', a).textContent = baslik;
  }));

  function yaklasinca(oge, is) {
    const gozcu = new IntersectionObserver(([kayit]) => {
      if (!kayit.isIntersecting) return;
      gozcu.disconnect();
      is();
    }, { rootMargin: '600px' });
    gozcu.observe(oge);
  }

  // Görsele bağlı görseller sayfadan ayrılmadan büyür
  if (icerik) {
    const pencere = bul('#gorsel_penceresi');
    icerik.addEventListener('click', (e) => {
      const baglanti = e.target.closest('a');
      const img = baglanti && bul('img', baglanti);
      if (!img || e.ctrlKey || e.metaKey) return;
      const gorselMi = /\.(jpe?g|png|gif|webp|bmp)$/i.test(kodCoz(baglanti.pathname)) || /googleusercontent\.com|bp\.blogspot\.com/.test(baglanti.host);
      if (!gorselMi) return;
      e.preventDefault();
      const buyuk = bul('img', pencere);
      // /s1600-h/ biçimindeki eski adresler görsel değil sayfa döndürür
      buyuk.src = window.hafifGorsel(baglanti.href.replace(/\/s(\d+)-h\//, '/s$1/'));
      buyuk.alt = img.alt;
      pencereAc(pencere);
    });
  }

  /* ---------- Yazı kartı: okuma süresi ve gömülü renkler ---------- */

  if (icerik) {
    const sure = bul('.okuma_suresi');
    const kelime = icerik.textContent.trim().split(/\s+/).length;
    if (sure && kelime > 60) {
      sure.textContent = `${Math.max(1, Math.round(kelime / 200))} dk okuma`;
      sure.hidden = false;
    }

    hepsi('table', icerik).forEach((tablo) => {
      if (tablo.matches('.tr-caption-container, [style*="float"]') || tablo.parentElement.closest('table')) return;
      const kap = kur('div', { class: 'tablo' });
      tablo.replaceWith(kap);
      kap.append(tablo);
    });
    hepsi('h1, h2, h3, h4', icerik).forEach((baslik) => {
      if (!baslik.textContent.trim() && !baslik.firstElementChild?.matches('a, img')) baslik.classList.add('bos_baslik');
    });

    // Paragraf başları düzenleyicide birkaç bölünmez boşlukla yapılmış. İki yana yaslanınca her paragrafta
    // başka genişliğe esnedikleri için yerlerine sabit genişlikte bir girinti konur.
    const satirSonu = 'br, p, div, li, blockquote, h1, h2, h3, h4, ul, ol, table, tr, td, th, hr, img, iframe, pre';
    const gezgin = document.createTreeWalker(icerik, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    const girintiler = [];
    let bosluklar = [];
    let blok = icerik;
    while (gezgin.nextNode()) {
      const dugum = gezgin.currentNode;
      // Önceki bloktan çıkıldıysa (kapanan </p> gibi) yeni bir satır başlar
      const yeniBlok = dugum.parentElement.closest('p, div, li, blockquote, h1, h2, h3, h4, td, th, pre');
      if (dugum.nodeType === Node.ELEMENT_NODE ? dugum.matches(satirSonu) : yeniBlok !== blok) bosluklar = [];
      blok = yeniBlok;
      if (dugum.nodeType === Node.ELEMENT_NODE || !bosluklar) continue;
      bosluklar.push(dugum);
      if (!dugum.data.trim()) continue;
      const bas = bosluklar.map((parca) => parca.data.match(/^\s*/)[0]).join('');
      if (bas.split('\u00a0').length > 2 && !dugum.parentElement.closest('pre, code, table')) girintiler.push(bosluklar);
      bosluklar = null;
    }
    girintiler.forEach((parcalar) => {
      if (/center|right|end/.test(getComputedStyle(parcalar[0].parentElement).textAlign)) return;
      parcalar.forEach((parca) => { parca.data = parca.data.trimStart(); });
      parcalar[0].before(kur('span', { class: 'girinti' }));
    });

    // Eski yazılarda renkler metnin içine yazılmış; biri açık, öteki koyu zeminde okunmuyor.
    // Rengin tonu korunur, zeminle karşıtlığı 4,5 olana dek açılır ya da koyulaştırılır.
    const deneme = icerik.parentElement.appendChild(kur('i', { hidden: '' }));
    const coz = (renk) => {
      deneme.style.color = '';
      deneme.style.color = renk;
      const [r, g, b, a = 1] = getComputedStyle(deneme).color.match(/[\d.]+/g).map(Number);
      return deneme.style.color && a > 0.5 ? [r, g, b] : null;
    };
    const isik = (renk) => {
      const [r, g, b] = renk.map((k) => (k / 255 <= 0.04045 ? k / 255 / 12.92 : ((k / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const karsitlik = (a, b) => {
      const [x, y] = [isik(a), isik(b)].sort((m, n) => n - m);
      return (x + 0.05) / (y + 0.05);
    };
    const gri = (renk) => Math.max(...renk) - Math.min(...renk) < 24;
    const okunur = (renk, zemin) => {
      if (karsitlik(renk, zemin) >= 4.5) return `rgb(${renk})`;
      const hedef = isik(zemin) > 0.18 ? 0 : 255;
      if (gri(renk)) return hedef ? '#dedde8' : '#2a2932';
      let sonuc = renk;
      for (let oran = 0.1; oran <= 1 && karsitlik(sonuc, zemin) < 4.5; oran += 0.1) {
        sonuc = renk.map((k) => Math.round(k + (hedef - k) * oran));
      }
      return `rgb(${sonuc})`;
    };
    const ACIK = [255, 253, 248];
    const KOYU = [58, 60, 70];
    const zeminler = new Map();
    hepsi('[style*="color"], [style*="background"], [color]', icerik).forEach((oge) => {
      const arka = oge.style.backgroundColor && coz(oge.style.backgroundColor);
      // Kopyalanan metinle gelen beyaz zemin atılır, renkli vurgular kalır
      if (arka && gri(arka) && isik(arka) > 0.8) oge.style.background = 'none';
      else if (arka) zeminler.set(oge, arka);
      let ust = oge;
      while (ust !== icerik && !zeminler.has(ust)) ust = ust.parentElement;
      const zemin = zeminler.get(ust);
      const yazili = oge.style.color || oge.getAttribute('color');
      let renk = yazili && coz(yazili);
      if (!renk && zeminler.has(oge)) renk = isik(zemin) > 0.18 ? [29, 31, 39] : [255, 255, 255];
      if (!renk) return;
      oge.classList.add('renkli');
      oge.style.setProperty('--renk-acik', okunur(renk, zemin ?? ACIK));
      oge.style.setProperty('--renk-koyu', okunur(renk, zemin ?? KOYU));
      if (zeminler.has(oge)) ['--baslik', '--vurgu'].forEach((ad) => oge.style.setProperty(ad, okunur(renk, zemin)));
    });
    deneme.remove();
  }

  /* ---------- Kod kutuları ----------
     Yazıdaki <pre> (ve birden çok satırlı <code>) terminal görünümlü, renkli ve satır numaralı kutuya dönüşür.
     Dil <code class="language-python"> sınıfından okunur, yazılmamışsa koddan tahmin edilir. */
  if (icerik) {
    const TIRNAK = /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/;
    const DIYEZ = /(?:^|[ \t])#.*/;
    const SAYI = /\b\d[\w.]*/;
    const ISLEV = /[A-Za-z_]\w*(?=\()/;
    const KABUK = {
      yorum: DIYEZ,
      metin: /"(?:\\[^]|[^"\\])*"|'[^']*'/,
      tur: /\$\{[^}]*\}|\$\w+|https?:\/\/[^\s"']+/,
      anahtar: /\b(?:sudo|if|then|elif|else|fi|for|in|while|do|done|case|esac|function|return|export)\b(?![-.\/])/,
      islev: /^[ \t]*[A-Za-z][\w.-]*(?=\s|$)/,
      oznitelik: /[ \t]--?[A-Za-z][\w-]*/,
      sayi: SAYI,
    };
    // Dil → [görünen ad, sınıf → kalıp]. Aynı yerde birden çok kalıp uyarsa üstteki kazanır.
    const DILLER = {
      bash: ['Bash', KABUK],
      docker: ['Dockerfile', { etiket: /^(?:FROM|RUN|CMD|COPY|ADD|WORKDIR|ENV|ARG|EXPOSE|ENTRYPOINT|VOLUME|USER|LABEL|HEALTHCHECK|SHELL)\b/, ...KABUK }],
      python: ['Python', {
        yorum: /#.*/,
        metin: /[rbf]*(?:"""[^]*?"""|'''[^]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/,
        oznitelik: /@[\w.]+/,
        anahtar: /\b(?:from|import|as|def|class|return|if|elif|else|for|while|in|not|and|or|is|try|except|finally|raise|with|lambda|pass|break|continue|yield|async|await|global|del|assert|None|True|False)\b/,
        islev: ISLEV, sayi: SAYI,
      }],
      vb: ['VBA', {
        yorum: /'.*|\bRem .*/,
        metin: /"[^"\n]*"/,
        anahtar: /\b(?:Dim|Set|As|Sub|Function|Private|Public|End|If|Then|Else|ElseIf|For|Each|In|To|Next|With|Do|Loop|While|Until|Wend|Select|Case|Exit|On|Error|GoTo|Resume|New|Const|Option|Explicit|Call|ByVal|ByRef|Optional|And|Or|Not|Is|Nothing|True|False|Null)\b/,
        tur: /\b(?:String|Integer|Long|Single|Double|Boolean|Date|Variant|Object|Byte|Currency|wd[A-Z]\w*|mso[A-Z]\w*|vb[A-Z]\w*)\b/,
        islev: ISLEV, sayi: SAYI,
      }],
      yaml: ['YAML', {
        yorum: DIYEZ,
        oznitelik: /^[ \t-]*[\w.\/-]+(?=:(?:\s|$))/,
        metin: TIRNAK,
        tur: /\{\{.*?\}\}|\{%.*?%\}|!\w+/,
        anahtar: /\b(?:true|false|null|yes|no|on|off)\b/,
        sayi: SAYI,
      }],
      js: ['JavaScript', {
        yorum: /\/\/.*|\/\*[^]*?\*\//,
        metin: /`(?:\\[^]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/,
        anahtar: /\b(?:import|export|from|default|const|let|var|function|return|if|else|for|of|in|while|do|switch|case|break|continue|new|class|extends|this|super|try|catch|finally|throw|async|await|typeof|instanceof|interface|type|enum|true|false|null|undefined)\b/,
        oznitelik: /[A-Za-z_$][\w$]*(?=\??:\s)/,
        tur: /\b(?:string|number|boolean|unknown|any|void|[A-Z]\w*)\b/,
        islev: ISLEV, sayi: SAYI,
      }],
      css: ['CSS', {
        yorum: /\/\*[^]*?\*\//,
        metin: TIRNAK,
        anahtar: /@[\w-]+|!important/,
        etiket: /[^\s{};@][^{};@\n]*(?=\{)/,
        oznitelik: /[\w-]+(?=\s*:)/,
        islev: /[\w-]+(?=\()/,
        sayi: /#[\da-f]{3,8}\b|-?\b\d[\w.]*%?/,
      }],
      html: ['HTML', {
        yorum: /<!-{2}[^]*?-->/,
        etiket: /<[!\/]?[A-Za-z][\w:.-]*|\/?>/,
        oznitelik: /[\w:@.-]+(?==["'{])/,
        metin: /=(?:"[^"]*"|'[^']*'|\{[^}]*\})/,
      }],
      duz: ['Metin', { metin: /"[^"\n]*"/, tur: /https?:\/\/[^\s"']+/ }],
    };
    const TAKMA = {
      sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', cmd: 'bash', powershell: 'bash', dockerfile: 'docker', py: 'python', vba: 'vb', vbnet: 'vb', yml: 'yaml',
      javascript: 'js', ts: 'js', typescript: 'js', jsx: 'js', tsx: 'js', json: 'js', xml: 'html', svg: 'html', astro: 'html', vue: 'html', markup: 'html',
      text: 'duz', txt: 'duz', plaintext: 'duz',
    };
    const AD = { json: 'JSON', ts: 'TypeScript', typescript: 'TypeScript', jsx: 'JSX', tsx: 'TSX', xml: 'XML', svg: 'SVG', astro: 'Astro', vue: 'Vue', cmd: 'Komut satırı', powershell: 'PowerShell' };
    // Sıra önemli: ilk uyan kazanır
    const IPUCU = [
      ['html', /^\s*(?:<[!A-Za-z]|---\n[^]*\n---\s*<)/],
      ['docker', /^FROM \S+/m],
      ['vb', /^\s*(?:Dim|Set|Next|With|(?:Private |Public )?(?:Sub|Function)|End (?:Sub|If|With)|If .* Then)\b|:=|^\s*\.[A-Z]\w+.* = | = (?:True|False|Nothing)$| & "/m],
      ['python', /^(?:from \S+ import |import [\w., ]+$|\s*(?:def|class) \w+.*:$)/m],
      ['json', /^\s*[{[]\s*(?:["{[\]}]|$)/],
      ['js', /^\s*(?:const|let|var|import|export|function|async)\b|=>|\b(?:console|document|window)\./m],
      ['css', /^[^\n{}=;]+\{\s*(?:$|[\w-]+\s*:)/m],
      ['bash', /^\s*(?:\$ |#!|(?:sudo|docker|curl|wget|apt|apt-get|cd|ls|mkdir|chmod|chown|nano|sed|git|npm|npx|node|pip|python3?|systemctl|echo|cat|ssh)\s)/m],
      ['yaml', /^[\w-]+:(?:\s|$)/m],
      ['cmd', /^\s*"?(?:[A-Z]:\\|%\w+%|shell:)/],
    ];

    /** Metni [sınıf, parça] çiftlerine böler */
    const parcala = (metin, dil) => {
      if (dil === 'html') {
        // Astro'nun baş kısmı ile script ve style içleri kendi dilinde renklenir
        const ic = metin.match(/^([^]*?)(?:(^---\n)([^]*?)(^---$)|(<(script|style)\b[^>]*>)([^]*?)(<\/\6>))([^]*)$/m);
        if (ic) {
          const [, once, cizgi, bas, cizgi2, ac, ad, govde, kapa, sonra] = ic;
          return [
            ...parcala(once, 'html'),
            ...(cizgi ? [['yorum', cizgi], ...parcala(bas, 'js'), ['yorum', cizgi2]] : [...boya(ac, 'html'), ...parcala(govde, ad === 'style' ? 'css' : 'js'), ...boya(kapa, 'html')]),
            ...parcala(sonra, 'html'),
          ];
        }
      }
      return boya(metin, dil);
    };
    const kaliplar = {};
    const boya = (metin, dil) => {
      const kalip = kaliplar[dil] ??= new RegExp(Object.entries(DILLER[dil][1]).map(([ad, k]) => `(?<${ad}>${k.source})`).join('|'), dil === 'vb' ? 'gim' : 'gm');
      const cikti = [];
      let son = 0;
      for (const e of metin.matchAll(kalip)) {
        if (e.index > son) cikti.push(['', metin.slice(son, e.index)]);
        cikti.push([Object.keys(e.groups).find((ad) => e.groups[ad] !== undefined), e[0]]);
        son = e.index + e[0].length;
      }
      cikti.push(['', metin.slice(son)]);
      return cikti;
    };

    const kodKutusu = (oge) => {
      // Düzenleyici satırları <br> ile, girintiyi bölünmez boşlukla yazabiliyor
      const kopya = oge.cloneNode(true);
      if (oge.tagName !== 'PRE') kopya.innerHTML = kopya.innerHTML.replace(/\s*\n\s*/g, ' ');
      hepsi('br', kopya).forEach((br) => br.replaceWith('\n'));
      const metin = kopya.textContent.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/^(?:[ \t]*\n)+/, '').trimEnd();
      if (!metin) return;

      const siniflar = `${oge.className} ${bul('code', oge)?.className ?? ''}`;
      const yazilan = siniflar.match(/\blang(?:uage)?-([\w-]+)/)?.[1].toLowerCase();
      const tahmin = IPUCU.find(([, kalip]) => kalip.test(metin))?.[0] ?? 'duz';
      // Eski yazılarda YAML ve komutlar bash ya da dockerfile diye işaretlenmiş; bu üçünün arasında koda güvenilir
      const ad = !yazilan || (/^(?:bash|docker|dockerfile)$/.test(yazilan) && /^(?:bash|docker|yaml)$/.test(tahmin)) ? tahmin : yazilan;
      const dil = DILLER[ad] ? ad : TAKMA[ad] ?? 'duz';
      const gorunen = AD[ad] ?? (dil === 'duz' && ad === yazilan && !TAKMA[ad] ? yazilan : DILLER[dil][0]);

      const satirlar = [kur('span', { class: 'satir' })];
      for (const [sinif, parca] of parcala(metin, dil)) {
        parca.split('\n').forEach((s, i) => {
          if (i) satirlar.push(kur('span', { class: 'satir' }));
          if (s) satirlar.at(-1).append(sinif ? kur('span', { class: `k_${sinif}` }, s) : s);
        });
      }

      const dugme = kur('button', { type: 'button', class: 'kod_kopyala', title: 'Kodu kopyala', 'aria-label': 'Kodu kopyala' }, simge('copy'));
      const kutu = kur('div', { class: satirlar.length > 1 ? 'kod_kutusu' : 'kod_kutusu tek_satir' },
        kur('div', { class: 'kod_ust' }, kur('span', { class: 'kod_noktalar', 'aria-hidden': 'true' }), kur('span', { class: 'kod_dili' }, gorunen), dugme),
        // Uzun satırlar yana kayar; klavyeyle de kaydırılabilsin diye odaklanabilir
        kur('pre', { tabindex: '0', role: 'region', 'aria-label': `Kod: ${gorunen}` }, kur('code', {}, ...satirlar)));
      oge.replaceWith(kutu);

      let sayac;
      dugme.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(metin);
          bildir('Kod kopyalandı');
          dugme.replaceChildren(simge('check'));
          clearTimeout(sayac);
          sayac = setTimeout(() => dugme.replaceChildren(simge('copy')), 2000);
        } catch {
          bildir('Kod kopyalanamadı');
        }
      });
    };
    hepsi('pre', icerik).forEach(kodKutusu);
    hepsi('code', icerik).filter((k) => !k.closest('pre') && bul('br', k)).forEach(kodKutusu);
  }

  /* ---------- Yorum kutusunun boyu ----------
     Blogger kutunun boyunu mesajla bildirir. Hesapsız yazanlara üstte bir uyarı çıkar ve profil resmi aşağı kayar;
     stil.css'teki resim dairesi o sırada gizlenmeli. Çerçevenin içi okunamadığı için uyarı boydan anlaşılır:
     eşik, iki halin 240-950 piksel genişlikte ölçülen boylarının arasından geçer. Yazı uzadıkça boy 24'er
     piksel büyür; bir anda 40'tan fazla büyüme uyarının geldiğini gösterir. */
  const yorumlar = bul('.yorumlar_ic');
  if (yorumlar) {
    let onceki = 0;
    let resimYerinde = true;
    addEventListener('message', ({ origin, data }) => {
      const boy = origin === 'https://www.blogger.com' && Number(/^set-comment-editor-height (\d+)px/.exec(data)?.[1]);
      const kutu = boy && bul('#comment-editor');
      if (!kutu) return;
      const esik = 175 + 36000 / (kutu.clientWidth - 16);
      resimYerinde = boy < esik || (resimYerinde && boy - onceki < 40);
      onceki = boy;
      yorumlar.classList.toggle('resim_kaydi', !resimYerinde);
      // Açık kutuya bir satırlık pay: metin kırılınca içeride kaydırma çubuğu çıkıyordu
      kutu.style.height = boy > 100 ? `${boy + 16}px` : '';
    });
  }

  /* ---------- Yorumlar: ifadeler ----------
     Yorum kutusu Blogger'ın kendi çerçevesinde olduğu için ifade doğrudan yazılamaz; panoya kopyalanır.
     Düğme odağı almaz: imleç yorum kutusunda kalır, yapıştırınca ifade doğru yere girer. */
  const ifadeler = bul('.ifadeler');
  if (ifadeler) {
    const IFADELER = '😀😁😂🤣😃😄😅😆😉😊😋😎😍😘😗😙😚☺🙂🤗🤩🤔🤨😐😑😶🙄😏😣😥😮🤐😯😪😫😴😌😛😜😝🤤😒😓😔😕🙃🤑😲☹🙁😖😞😟😤😢😭😦😧😨😩🤯😬😰😱😳🤪😵😡😠🤬😷🤒🤕🤢🤮🤧😇🤠🤡🤥🤫🤭🧐🤓😈👿💩😺😸😹😻😼😽🙀😿😾🤲🙌👏🤝👍👎👊✊🤛🤜🤞✌🤟🤘👌👈👉👆👇☝✋🤚🖐🖖👋🤙💪🙏✔❌';
    const izgara = bul('.ifade_izgarasi', ifadeler);
    ifadeler.addEventListener('toggle', () => {
      if (izgara.childElementCount) return;
      izgara.append(...[...IFADELER].map((i) => kur('button', { type: 'button', 'aria-label': `${i} ifadesini kopyala` }, i)));
    });
    izgara.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    izgara.addEventListener('click', async (e) => {
      const dugme = e.target.closest('button');
      if (!dugme) return;
      try {
        await navigator.clipboard.writeText(dugme.textContent);
        bildir(`${dugme.textContent} kopyalandı${matchMedia('(pointer: fine)').matches ? ', şimdi Ctrl+V' : ', şimdi yapıştır'}`);
      } catch {
        bildir('İfade kopyalanamadı');
      }
    });
  }

  // 404 sayfası: son yazılar
  const onerilen = bul('.hata .kart_seridi');
  if (onerilen) akis('', 6).then((y) => onerilen.replaceChildren(...y.map((x) => kucukKart(x, { en: 600, boy: 400 })))).catch(() => {});

  /* ---------- Arama açıklaması ----------
     Blogger'da açıklaması yazılmamış yazıda meta description hiç gelmez; yazının başından üretilir. */
  if (icerik && !bul('meta[name="description"]')) {
    const kopya = icerik.cloneNode(true);
    hepsi('script, style, pre, iframe, .kod_kutusu', kopya).forEach((o) => o.remove());
    const metin = kopya.textContent.replace(/\s+/g, ' ').trim();
    const ozet = metin.length > 160 ? `${metin.slice(0, 159).replace(/\s\S*$/, '')}…` : metin;
    if (ozet) document.head.append(kur('meta', { name: 'description', content: ozet }));
  }

  /* ---------- Eski yazılarla uyum ----------
     2018-2025 arası yazılarda UIkit işaretlemesi var. Kütüphane kalktı; bu yazılar
     düzenlenmeden doğru görünsün diye simgeler, uyarı kutuları ve sekmeler burada karşılanır. */
  if (icerik) {
    hepsi('[data-uk-icon], [uk-icon]', icerik).forEach((oge) => {
      const deger = oge.getAttribute('data-uk-icon') ?? oge.getAttribute('uk-icon');
      const ad = (deger.match(/icon:\s*([\w-]+)/)?.[1] ?? deger).trim();
      const oran = parseFloat(deger.match(/ratio:\s*([\d.]+)/)?.[1] ?? 1);
      if (!document.getElementById(`i-${ad}`)) return;
      const s = simge(ad);
      s.style.fontSize = `${oran * 20}px`;
      oge.prepend(s);
    });
    hepsi('.uk-alert-close', icerik).forEach((d) => d.addEventListener('click', (e) => {
      e.preventDefault();
      d.closest('[data-uk-alert], .uk-alert')?.remove();
    }));
    hepsi('[data-uk-tab], .uk-tab', icerik).forEach((sekmeler) => {
      const kutu = sekmeler.parentElement.querySelector('.uk-switcher') ?? sekmeler.parentElement.parentElement.querySelector('.uk-switcher');
      if (!kutu) return;
      const maddeler = [...sekmeler.children];
      const sec = (sira) => [maddeler, [...kutu.children]].forEach((dizi) => dizi.forEach((o, i) => o.classList.toggle('uk-active', i === sira)));
      maddeler.forEach((m, i) => m.addEventListener('click', (e) => { e.preventDefault(); sec(i); }));
      sec(Math.max(maddeler.findIndex((m) => m.classList.contains('uk-active')), 0));
    });
  }
})();
