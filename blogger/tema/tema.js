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
    hepsi('svg', dugme).forEach((s) => s.animate(
      [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }],
      { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)' },
    ));
  }));

  /* ---------- Pencereler: yan panel, mobil menü, arama, görsel ---------- */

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
      bul('.kart_seridi', ilgili).replaceChildren(...secilen.map(({ y }) => kucukKart(y, { en: 600, boy: 400 })));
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

  /* ---------- Yorumlar: ifadeler ----------
     Yorum kutusu Blogger'ın kendi çerçevesinde olduğu için ifade doğrudan yazılamaz; panoya kopyalanır. */
  const ifadeler = bul('.ifadeler');
  if (ifadeler) {
    const IFADELER = '😀😁😂🤣😃😄😅😆😉😊😋😎😍😘😗😙😚☺🙂🤗🤩🤔🤨😐😑😶🙄😏😣😥😮🤐😯😪😫😴😌😛😜😝🤤😒😓😔😕🙃🤑😲☹🙁😖😞😟😤😢😭😦😧😨😩🤯😬😰😱😳🤪😵😡😠🤬😷🤒🤕🤢🤮🤧😇🤠🤡🤥🤫🤭🧐🤓😈👿💩😺😸😹😻😼😽🙀😿😾🤲🙌👏🤝👍👎👊✊🤛🤜🤞✌🤟🤘👌👈👉👆👇☝✋🤚🖐🖖👋🤙💪🙏✔❌';
    const izgara = bul('.ifade_izgarasi', ifadeler);
    ifadeler.addEventListener('toggle', () => {
      if (izgara.childElementCount) return;
      izgara.append(...[...IFADELER].map((i) => kur('button', { type: 'button', 'aria-label': `${i} ifadesini kopyala` }, i)));
    });
    izgara.addEventListener('click', async (e) => {
      const dugme = e.target.closest('button');
      if (!dugme) return;
      try {
        await navigator.clipboard.writeText(dugme.textContent);
        bildir(`${dugme.textContent} kopyalandı`);
      } catch {
        bildir('İfade kopyalanamadı');
      }
    });
  }

  // 404 sayfası: son yazılar
  const onerilen = bul('.hata .kart_seridi');
  if (onerilen) akis('', 6).then((y) => onerilen.replaceChildren(...y.map((x) => kucukKart(x, { en: 600, boy: 400 })))).catch(() => {});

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
