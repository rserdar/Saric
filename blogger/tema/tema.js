// Temanın tüm davranışları. Dış kütüphane kullanmaz; <body> sonunda çalışır.
(() => {
  const kaydet = (ad, deger) => {
    // Depolama kapalıysa tercih yalnız bu sayfada uygulanır.
    try { localStorage.setItem(ad, deger); } catch {}
  };
  const kok = document.documentElement;
  const bul = (secici, kapsam = document) => kapsam.querySelector(secici);
  const hepsi = (secici, kapsam = document) => [...kapsam.querySelectorAll(secici)];
  const OZEL_ETIKETLER = ['full_title', 'no_side', 'left_side', 'right_side'];
  // "Yıllar önce yazıldı" notu: ilk listeden etiketi olan, ikinciden olmayan yazıda çıkar
  const ESKIYEN = ['Teknoloji', 'Android', 'Bilgisayar', 'Programlar', 'KodDefteri', 'Smart Home', 'internet'];
  const ESKIMEYEN = ['Günlük', 'Eglence', 'Haberler', 'Kisisel'];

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

  // Süre sınırı yanıt gövdesi okunurken de geçerli.
  const getir = async (adres, oku) => {
    const kesici = new AbortController();
    const sure = setTimeout(() => kesici.abort(), 12000);
    try {
      const yanit = await fetch(adres, { signal: kesici.signal });
      if (!yanit.ok) throw new Error(yanit.status);
      return await oku(yanit);
    } finally {
      clearTimeout(sure);
      kesici.abort();
    }
  };

  const akislar = new Map();
  const akis = (etiket, adet) => {
    const adres = `/feeds/posts/summary${etiket ? `/-/${encodeURIComponent(etiket)}` : ''}?alt=json&max-results=${adet}`;
    if (!akislar.has(adres)) {
      const istek = getir(adres, (y) => y.json())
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
    kaydet('theme', koyu ? 'dark' : 'light');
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

  /* ---------- Bütün yazıların dizini ----------
     Arama önerileri, "Yıllar önce bu ay" ve arşiv sayfası (arsiv.html) aynı kaydı paylaşır; alanları birlikte değiştir. */

  const sade = (s) => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı', 'i');
  const anahtar = 'arama-v1';
  const dizinAl = async () => {
    try {
      const kayit = JSON.parse(sessionStorage.getItem(anahtar));
      if (Date.now() - kayit?.zaman < 900000 && Array.isArray(kayit.veri) &&
          kayit.veri.every((g) => g.yayin && Array.isArray(g.etiketler))) return kayit.veri;
    } catch {}
    const veri = [];
    const gorulen = new Set();
    for (let ilk = 1; ; ) {
      const { feed } = await getir('/feeds/posts/summary?alt=json&max-results=100&start-index=' + ilk, (y) => y.json());
      const sayfa = feed.entry ?? [];
      const once = veri.length;
      for (const g of sayfa) {
        const adres = g.link.find((l) => l.rel === 'alternate')?.href;
        if (!adres || gorulen.has(adres)) continue;
        gorulen.add(adres);
        const etiketler = (g.category ?? []).map((k) => k.term);
        veri.push({
          adres, baslik: g.title.$t, yayin: g.published.$t, etiketler, tarih: new Date(g.published.$t).toLocaleDateString('tr-TR'),
          gorsel: g.media$thumbnail?.url, ad: sade(g.title.$t),
          etiket: sade(etiketler.join(' ')),
          ozet: sade(g.summary?.$t ?? ''),
        });
      }
      ilk += sayfa.length;
      if (once === veri.length || ilk > Number(feed.openSearch$totalResults?.$t ?? sayfa.length)) break;
    }
    try { sessionStorage.setItem(anahtar, JSON.stringify({ zaman: Date.now(), veri })); } catch {}
    return veri;
  };

  /* ---------- Arama penceresinde yazı önerileri ---------- */

  const arama = bul('#arama');
  if (arama) {
    const alan = bul('input[name="q"]', arama);
    const durum = kur('p', { role: 'status' });
    const liste = kur('div', { class: 'oneriler' });
    const panel = kur('div', { class: 'arama_paneli', hidden: '' }, durum, liste);
    arama.append(panel);
    let dizin, istek;
    const goster = () => {
      const sorgu = sade(alan.value.trim());
      liste.replaceChildren();
      panel.hidden = sorgu.length < 2;
      if (panel.hidden) { durum.textContent = ''; return; }
      if (!dizin) {
        durum.textContent = 'Öneriler yükleniyor…';
        if (!istek) istek = dizinAl().then((veri) => {
          dizin = veri;
          if (arama.open) goster();
        }).catch(() => {
          istek = null;
          durum.textContent = 'Öneriler yüklenemedi. Aramak için Enter’a basın.';
        });
        return;
      }
      // Her kelime başlık, etiket ya da özette geçmeli; sıraları önemsiz. Arşiv sayfası (arsiv.html) da aynı kuralla arar.
      const kelimeler = sorgu.split(/\s+/);
      const sonuc = dizin.map((g) => {
        const puanlar = kelimeler.map((k) => (g.ad.includes(k) ? 3 : g.etiket.includes(k) ? 2 : g.ozet.includes(k) ? 1 : 0));
        const toplam = puanlar.reduce((a, b) => a + b, 0) / kelimeler.length;
        return { g, puan: puanlar.includes(0) ? 0 : toplam + (g.ad.startsWith(sorgu) ? 2 : g.ad.includes(sorgu) ? 1 : 0) };
      }).filter((s) => s.puan).sort((a, b) => b.puan - a.puan).slice(0, 5);
      durum.textContent = sonuc.length ? sonuc.length + ' yazı önerisi' : 'Öneri bulunamadı.';
      for (const { g } of sonuc) {
        if (new URL(g.adres, location.href).origin !== location.origin) continue;
        const kart = kucukKart(g, { en: 96, boy: 96 });
        // Başlıkta geçen kelimeleri işaretle; üst üste binenler tek parça olur
        const aralar = kelimeler.map((k) => [g.ad.indexOf(k), k.length]).filter(([bas]) => bas >= 0).sort((a, b) => a[0] - b[0]);
        const parcalar = [];
        let yer = 0;
        for (const [bas, boy] of aralar) {
          const ilk = Math.max(bas, yer);
          if (bas + boy <= ilk) continue;
          parcalar.push(g.baslik.slice(yer, ilk), kur('mark', {}, g.baslik.slice(ilk, bas + boy)));
          yer = bas + boy;
        }
        if (parcalar.length) bul('strong', kart).replaceChildren(...parcalar, g.baslik.slice(yer));
        liste.append(kart);
      }
      liste.append(kur('a', { class: 'tum_sonuclar', href: '/search?q=' + encodeURIComponent(alan.value.trim()) },
        sonuc.length ? 'Tüm sonuçları görüntüle' : 'Blogun tamamında ara', simge('sag')));
    };
    alan.addEventListener('input', goster);
    alan.addEventListener('focus', () => { if (panel.hidden) goster(); });
    arama.addEventListener('close', () => { panel.hidden = true; });
    arama.addEventListener('keydown', (e) => {
      if (panel.hidden || e.isComposing || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
      const ogeler = [alan, ...hepsi('a', liste)];
      const i = ogeler.indexOf(e.target);
      if (i < 0 || ogeler.length === 1) return;
      e.preventDefault();
      ogeler[(i + (e.key === 'ArrowDown' ? 1 : -1) + ogeler.length) % ogeler.length].focus();
    });
  }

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
        const yazilar = await akis(etiketler[sira], 3).catch(() => null);
        if (!dugmeler[sira].classList.contains('secili')) return;
        if (yazilar?.length) icerik.replaceChildren(...yazilar.map((y) => kucukKart(y)));
        else icerik.textContent = yazilar ? 'Bu etikette yazı yok.' : 'Yazılar yüklenemedi. Yeniden denemek için etiketi tekrar seç.';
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

  const azHareket = matchMedia('(prefers-reduced-motion: reduce)');
  const ustMenu = bul('#ust_menu');
  const halka = bul('#ilerleme');
  let bekliyor = false;
  const kaydirma = () => {
    bekliyor = false;
    const oran = Math.min(Math.max(0, scrollY) / Math.max(kok.scrollHeight - innerHeight, 1), 1);
    ustMenu?.classList.toggle('yapisik', scrollY >= 100);
    halka?.classList.toggle('gorunur', scrollY >= 100);
    halka?.style.setProperty('--oran', oran.toFixed(4));
  };
  const kaydirmaPlanla = () => {
    if (bekliyor) return;
    bekliyor = true;
    requestAnimationFrame(kaydirma);
  };
  addEventListener('scroll', kaydirmaPlanla, { passive: true });
  addEventListener('resize', kaydirmaPlanla);
  // Yeni kartlar ve geç yüklenen görseller kaydırma mesafesini değiştirir.
  new ResizeObserver(kaydirmaPlanla).observe(document.body, { box: 'border-box' });
  kaydirmaPlanla();
  bul('#ilerleme button')?.addEventListener('click', () => scrollTo({ top: 0 }));

  /* ---------- Hero: yazılıp silinen meslekler ---------- */

  const yazan = bul('.typer');
  if (yazan) {
    const kelimeler = yazan.dataset.words.split(',').map((k) => [...k]);
    const renkler = yazan.dataset.colors.split(',');
    const imlec = bul('.cursor');
    let kelime = 0, harf = 0, yon = 1;
    let ekranda = false, zamanlayici;
    const adim = () => {
      yazan.style.color = renkler[kelime % renkler.length];
      yazan.textContent = kelimeler[kelime].slice(0, harf).join('');
      let bekle = 100;
      if (yon > 0 && harf === kelimeler[kelime].length) { yon = -1; bekle = 800; }
      else if (yon < 0 && harf === 0) { yon = 1; kelime = (kelime + 1) % kelimeler.length; }
      else harf += yon;
      zamanlayici = setTimeout(adim, bekle);
    };
    const oynat = () => {
      clearTimeout(zamanlayici);
      if (imlec) imlec.textContent = azHareket.matches ? '' : '_';
      if (azHareket.matches) {
        yazan.style.color = renkler[0];
        yazan.textContent = kelimeler[0].join('');
        kelime = harf = 0;
        yon = 1;
      } else if (ekranda && !document.hidden) adim();
    };
    // Metin silindiğinde de konumu izleyebilmek için kapsayıcıyı gözle.
    new IntersectionObserver((kayitlar) => {
      ekranda = kayitlar.at(-1).isIntersecting;
      oynat();
    }).observe(yazan.parentElement);
    document.addEventListener('visibilitychange', oynat);
    azHareket.addEventListener('change', oynat);
  }

  /* ---------- Yazı listesi: süzgeç, görünüm, diğer yayınlar ---------- */

  const liste = bul('#yazi_listesi');
  if (liste) {
    const sayfalar = new Map();
    const sayfaAl = (adres) => {
      if (!sayfalar.has(adres)) {
        const istek = getir(adres, (y) => y.text()).then((html) => {
          const belge = new DOMParser().parseFromString(html, 'text/html');
          const alan = bul('#yazi_listesi', belge);
          const kartlar = alan ? [...alan.children] : [];
          const bos = alan?.previousElementSibling?.matches('.bos_liste');
          if (!alan || (!kartlar.length && !bos) || kartlar.some((k) => !k.matches('article.kart[data-id]'))) {
            throw new Error('Yazı listesi bulunamadı');
          }
          return { kartlar, sonraki: bul('#diger_yazilar', belge)?.getAttribute('href') };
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

    // Yalnız son seçimin yanıtı listeyi, sayfalayıcıyı veya hata mesajını değiştirebilir.
    const suzgec = bul('.suzgec');
    const ilk = { kartlar: [...liste.children], sonraki: bul('#diger_yazilar')?.getAttribute('href') };
    let secili = suzgec?.querySelector('[aria-current]');
    let sonSecim = 0;
    const hata = () => bildir('Yazılar yüklenemedi. Lütfen tekrar dene.');
    const isaretle = (secim) => {
      hepsi('a', suzgec).forEach((d) => {
        if (d === secim) d.setAttribute('aria-current', 'true');
        else d.removeAttribute('aria-current');
      });
    };

    document.addEventListener('click', async (e) => {
      const dugme = e.target.closest('#diger_yazilar');
      if (!dugme || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (dugme.ariaBusy === 'true' || liste.ariaBusy === 'true') return;
      const secim = sonSecim;
      dugme.ariaBusy = 'true';
      try {
        const { kartlar, sonraki } = await sayfaAl(dugme.href);
        if (secim !== sonSecim) return;
        const varOlan = new Set(hepsi('[data-id]', liste).map((k) => k.dataset.id));
        liste.append(...kopya(kartlar.filter((k) => !varOlan.has(k.dataset.id))));
        sonrakiYaz(sonraki);
      } catch {
        if (secim === sonSecim) hata();
      } finally {
        if (secim === sonSecim) dugme.ariaBusy = 'false';
      }
    });

    suzgec?.addEventListener('click', async (e) => {
      const dugme = e.target.closest('a');
      if (!dugme || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const secim = ++sonSecim;
      const devam = bul('#diger_yazilar');
      if (devam) devam.ariaBusy = 'false';
      isaretle(dugme);
      liste.ariaBusy = 'true';
      try {
        const tumu = dugme.hasAttribute('data-tumu');
        const { kartlar, sonraki } = tumu ? ilk : await sayfaAl(dugme.href);
        if (secim !== sonSecim) return;
        // İlk kartları paylaşım düğmelerinin olay dinleyicileriyle birlikte geri koy.
        liste.replaceChildren(...(tumu ? kartlar : kopya(kartlar)));
        if (!kartlar.length) liste.append(kur('p', { class: 'bos_liste col-span-full', role: 'status' }, 'Eşleşen yazı bulunamadı.'));
        sonrakiYaz(sonraki);
        secili = dugme;
      } catch {
        if (secim !== sonSecim) return;
        isaretle(secili);
        hata();
      } finally {
        if (secim === sonSecim) liste.ariaBusy = 'false';
      }
    });
  }

  const gorunumDugmeleri = hepsi('[data-gorunum]');
  const gorunumYaz = () => gorunumDugmeleri.forEach((d) => {
    d.setAttribute('aria-pressed', String((d.dataset.gorunum === 'dar') === kok.classList.contains('dar')));
  });
  gorunumDugmeleri.forEach((d) => d.addEventListener('click', () => {
    kok.classList.toggle('dar', d.dataset.gorunum === 'dar');
    kaydet('gorunum', d.dataset.gorunum);
    gorunumYaz();
  }));
  gorunumYaz();

  /* ---------- Paylaş ve okuma ayarları panelleri ----------
     data-panel taşıyan düğme açar. Panel, başlığın maskesi onu kesmesin diye <body> sonuna eklenir. */
  const PANELLER = {
    paylas: (dugme) => kur('div', { class: 'acilir_panel paylas_dugmeleri', role: 'dialog', 'aria-label': 'Paylaş' },
      ...paylasDugmeleri(dugme.dataset)),
    okuma: () => {
      const boy = (ad, etiket) => kur('button', { type: 'button', 'data-boy': ad, 'aria-label': `${etiket} yazı`, title: etiket }, 'A');
      const anahtar = (sinif, ad) => kur('button', { type: 'button', role: 'switch', class: `anahtar ${sinif}` }, ad);
      const panel = kur('div', { class: 'acilir_panel okuma_paneli', role: 'dialog', 'aria-label': 'Okuma ayarları' },
        kur('div', { class: 'boylar', role: 'group', 'aria-label': 'Yazı boyutu' },
          kur('span', {}, 'Yazı boyutu'), boy('kucuk', 'Küçük'), boy('normal', 'Normal'), boy('buyuk', 'Büyük')),
        anahtar('odak_dugmesi', 'Odak modu'),
        anahtar('kenar_dugmesi', 'Kenar çubuğu'));
      hepsi('[data-boy]', panel).forEach((d) => d.addEventListener('click', () => {
        yeriKoru(() => { kok.dataset.boy = d.dataset.boy; });
        kaydet('boy', d.dataset.boy);
        okumaYaz();
      }));
      bul('.odak_dugmesi', panel).addEventListener('click', () => odakla(!kok.classList.contains('odak')));
      bul('.kenar_dugmesi', panel).addEventListener('click', kenarDegistir);
      return panel;
    },
    takip: () => {
      const akisAdresi = `${location.origin}/feeds/posts/default?alt=rss`;
      const kopyala = kur('button', { type: 'button', class: 'hap' }, simge('copy'), 'Adresi kopyala');
      kopyala.addEventListener('click', () => kopyalaVeBildir(akisAdresi, 'RSS adresi kopyalandı'));
      return kur('div', { class: 'acilir_panel takip_paneli', role: 'dialog', 'aria-label': 'RSS ile takip et' },
        kur('p', {}, 'Yeni yazılar RSS okuyucuna kendiliğinden düşer. Bloga e-posta adresi vermen gerekmez.'),
        kur('div', { class: 'takip_yollari' },
          kur('a', {
            class: 'hap', target: '_blank', rel: 'noopener',
            href: `https://feedly.com/i/subscription/feed%2F${encodeURIComponent(akisAdresi)}`,
          }, simge('rss'), 'Feedly’de aç'),
          kopyala));
    },
  };
  const paneller = new Map();
  let acikPanel = null;
  const panelYerlestir = () => {
    if (!acikPanel) return;
    const { panel, dugme } = acikPanel;
    const d = dugme.getBoundingClientRect();
    // Düğme kaydırılıp ekrandan çıktıysa ya da gizlendiyse panel boşta kalmasın
    if (!d.width || d.bottom < 0 || d.top > innerHeight) { panelKapat(); return; }
    const altta = d.bottom + 10 + panel.offsetHeight < innerHeight;
    panel.style.top = `${altta ? d.bottom + 10 : Math.max(d.top - panel.offsetHeight - 10, 10)}px`;
    panel.style.left = `${Math.max(Math.min(d.left + d.width / 2 - panel.offsetWidth / 2, kok.clientWidth - panel.offsetWidth - 12), 12)}px`;
  };
  function panelKapat(odakGeri) {
    if (!acikPanel) return;
    const { panel, dugme } = acikPanel;
    acikPanel = null;
    panel.hidden = true;
    dugme.setAttribute('aria-expanded', 'false');
    if (odakGeri) dugme.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const dugme = e.target.closest('button[data-panel]');
    if (!dugme) {
      if (!acikPanel?.panel.contains(e.target)) panelKapat();
      return;
    }
    const ayni = acikPanel?.dugme === dugme;
    panelKapat();
    if (ayni) return;
    const ad = dugme.dataset.panel;
    if (!paneller.has(ad)) {
      paneller.set(ad, PANELLER[ad](dugme));
      document.body.append(paneller.get(ad));
    }
    const panel = paneller.get(ad);
    panel.hidden = false;
    acikPanel = { panel, dugme };
    dugme.setAttribute('aria-expanded', 'true');
    okumaYaz();
    panelYerlestir();
    bul('button, a', panel).focus({ preventScroll: true });
  });
  document.addEventListener('focusin', (e) => {
    if (acikPanel && !acikPanel.panel.contains(e.target) && e.target !== acikPanel.dugme) panelKapat();
  });
  addEventListener('scroll', panelYerlestir, { passive: true });
  addEventListener('resize', panelYerlestir);
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || bul('dialog[open]')) return;
    if (acikPanel) panelKapat(true);
    else if (kok.classList.contains('odak')) odakla(false);
  });

  // Panel düğmeleri o anki seçimi gösterir
  function okumaYaz() {
    const secili = kok.dataset.boy ?? 'normal';
    hepsi('.boylar [data-boy]').forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.boy === secili)));
    bul('.anahtar.odak_dugmesi')?.setAttribute('aria-checked', String(kok.classList.contains('odak')));
    bul('.anahtar.kenar_dugmesi')?.setAttribute('aria-checked', String(!kok.classList.contains('kenarsiz')));
  }
  // Odak modu kaydedilmez: sonraki sayfa menüsüz açılırsa okuyucu yolunu bulamaz
  function odakla(ac) {
    yeriKoru(() => kok.classList.toggle('odak', ac));
    okumaYaz();
    panelYerlestir();
    if (ac) bildir(matchMedia('(pointer: fine)').matches ? 'Odak modu açık. Çıkmak için Esc' : 'Odak modu açık. Çıkmak için Aa düğmesi');
  }
  // Satırlar yeniden dizilirken okunan kelime ekranda aynı yerde kalır
  function yeriKoru(is) {
    const yer = okunanYer();
    const once = yer?.getBoundingClientRect().top;
    is();
    if (yer) scrollBy({ top: yer.getBoundingClientRect().top - once, behavior: 'instant' });
  }
  // Kenar çubuğu tercihi bütün yazılarda geçerlidir, düzeni stil.css kurar
  function kenarDegistir() {
    yeriKoru(() => kaydet('kenar', kok.classList.toggle('kenarsiz') ? 'gizli' : 'acik'));
    okumaYaz();
  }
  hepsi('.yuzen_dugme.kenar_dugmesi').forEach((d) => d.addEventListener('click', () => {
    kenarDegistir();
    if (!azHareket.matches) {
      d.animate([{ opacity: 0.8, scale: 1 }, { opacity: 0, scale: 1.7 }], { duration: 600, easing: 'ease-out', pseudoElement: '::after' });
    }
  }));
  // Yazının ortasındayken satırlar yeniden dizilir; ekranın üst kısmındaki kelime yerinde kalsın diye onu bulur
  function okunanYer() {
    const govde = bul('.yazi_govde')?.getBoundingClientRect();
    if (!govde || govde.top > 0) return null;
    const nokta = [govde.left + govde.width / 2, innerHeight * 0.3];
    // Açık panel bu noktanın üstünde durabilir; ölçüm altındaki yazıyı görsün
    if (acikPanel) acikPanel.panel.style.pointerEvents = 'none';
    try { return noktadakiYer(nokta); } finally { if (acikPanel) acikPanel.panel.style.pointerEvents = ''; }
  }
  function noktadakiYer(nokta) {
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
    kopyala.addEventListener('click', () => kopyalaVeBildir(adres, 'Bağlantı kopyalandı'));
    return [...PAYLAS.map(([ad, etiket, renk, kalip]) => kur('a', {
      href: kalip(...[adres, baslik, gorsel].map(encodeURIComponent)),
      target: '_blank', rel: 'noopener', title: `Paylaş: ${etiket}`, 'aria-label': `Paylaş: ${etiket}`, style: `--renk:${renk}`,
    }, simge(ad))), kopyala];
  };
  const kopyalaVeBildir = async (adres, mesaj) => {
    try {
      await navigator.clipboard.writeText(adres);
      bildir(mesaj);
    } catch {
      prompt('Bağlantı:', adres);
    }
  };
  const bildir = (metin) => {
    const kutu = kur('div', { class: 'bildirim', role: 'status' }, metin);
    document.body.append(kutu);
    setTimeout(() => kutu.remove(), 2200);
  };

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
        behavior: azHareket.matches ? 'auto' : 'smooth',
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

  // Yıllar önce bu ay: ana sayfada listenin altına, içinde bulunulan ayın eski yazıları
  const anaListe = document.body.classList.contains('anasayfa') && bul('#yazi_listesi');
  if (anaListe) yaklasinca(bul('#sayfalayici') ?? anaListe, async () => {
    const simdi = new Date();
    const yilFarki = (g) => simdi.getFullYear() - Number(g.yayin.slice(0, 4));
    const ay = String(simdi.getMonth() + 1).padStart(2, '0');
    const uyan = (await dizinAl().catch(() => [])).filter((g) => g.yayin.slice(5, 7) === ay && yilFarki(g) > 0);
    // Önce her yıldan bir yazı, yer kalırsa aynı yılın ötekileri
    const sayac = new Map();
    const secilen = uyan.map((g) => {
      const sira = sayac.get(yilFarki(g)) ?? 0;
      sayac.set(yilFarki(g), sira + 1);
      return { g, sira };
    }).sort((a, b) => a.sira - b.sira).slice(0, 8).map(({ g }) => g).sort((a, b) => b.yayin.localeCompare(a.yayin));
    if (!secilen.length) return;
    // Kartlar üstteki listeyle aynı zemini ve bantları .kart sınıfından alır
    const serit = kur('div', { class: 'kart_seridi' }, ...secilen.map((g) => {
      const kart = kucukKart({ ...g, tarih: '' }, { en: 600, boy: 400 });
      kart.classList.add('kart');
      bul('.mini_yazi', kart).prepend(kur('span', { class: 'hap' }, `${yilFarki(g)} yıl önce`));
      bul('small', kart).append(simge('clock'), g.tarih);
      return kart;
    }));
    const bolum = kur('section', { class: 'ilgili gecmis' },
      kur('h2', { class: 'bolum_basligi' }, simge('arsiv'), kur('span', {}, 'Yıllar önce bu ay')), serit);
    bul('#icerik main').append(bolum);
    seritOklari(serit, bolum);
  });

  // Önceki/sonraki yazının başlığı: sayfanın yalnızca <title> etiketine kadarı okunur
  const baslikOku = (adres) => getir(adres, async (yanit) => {
    const okuyucu = yanit.body.pipeThrough(new TextDecoderStream()).getReader();
    let metin = '';
    for (;;) {
      const { value, done } = await okuyucu.read();
      metin += value ?? '';
      const baslik = metin.match(/<title>([\s\S]*?)<\/title>/);
      if (baslik || done || metin.length > 65536) {
        return new DOMParser().parseFromString(baslik?.[1] ?? '', 'text/html').body.textContent.trim();
      }
    }
  });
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

  /* ---------- Görsel galerisi ----------
     Görsele bağlı görseller sayfadan ayrılmadan büyür; düğme, ok tuşu ya da parmakla ötekilere geçilir. */
  const gorselMi = (a) => /\.(jpe?g|png|gif|webp|bmp)$/i.test(kodCoz(a.pathname)) || /googleusercontent\.com|bp\.blogspot\.com/.test(a.host);
  if (icerik) {
    const pencere = bul('#gorsel_penceresi');
    const buyuk = bul('img', pencere);
    let galeri = [];
    let sira = 0;
    // /s1600-h/ biçimindeki eski adresler görsel değil sayfa döndürür
    const asilAdres = (a) => a.href.replace(/\/s(\d+)-h\//, '/s$1/');
    const gorselGoster = (yeni) => {
      sira = (yeni + galeri.length) % galeri.length;
      const a = galeri[sira];
      buyuk.classList.add('bekliyor');
      buyuk.dataset.asil = asilAdres(a);
      buyuk.src = window.hafifGorsel(asilAdres(a));
      buyuk.alt = bul('img', a).alt;
      bul('.gorsel_yazisi', pencere).textContent = bul('.tr-caption', a.closest('.tr-caption-container') ?? kur('i'))?.textContent.trim() ?? '';
      bul('.gorsel_sirasi', pencere).textContent = galeri.length > 1 ? `${sira + 1} / ${galeri.length}` : '';
      // Komşular hazır dursun ki geçişte beklenmesin
      if (galeri.length > 1) [1, -1].forEach((yon) => {
        new Image().src = window.hafifGorsel(asilAdres(galeri[(sira + yon + galeri.length) % galeri.length]));
      });
    };
    buyuk.addEventListener('load', () => buyuk.classList.remove('bekliyor'));
    buyuk.addEventListener('error', () => {
      const { asil } = buyuk.dataset;
      if (asil && buyuk.src !== asil) buyuk.src = asil;
      else buyuk.classList.remove('bekliyor');
    });
    const gec = (yon) => { if (galeri.length > 1) gorselGoster(sira + yon); };
    hepsi('[data-yon]', pencere).forEach((d) => d.addEventListener('click', () => gec(Number(d.dataset.yon))));
    pencere.addEventListener('keydown', (e) => {
      const yon = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!yon) return;
      e.preventDefault();
      gec(yon);
    });
    let dokunus = null;
    pencere.addEventListener('touchstart', (e) => {
      // İki parmak ya da yakınlaştırılmış ekran gezinme değildir
      dokunus = e.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05 ? e.touches[0] : null;
    }, { passive: true });
    pencere.addEventListener('touchend', (e) => {
      if (!dokunus) return;
      const x = e.changedTouches[0].clientX - dokunus.clientX;
      const y = e.changedTouches[0].clientY - dokunus.clientY;
      dokunus = null;
      if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) gec(x < 0 ? 1 : -1);
    }, { passive: true });
    icerik.addEventListener('click', (e) => {
      const baglanti = e.target.closest('a');
      const img = baglanti && bul('img', baglanti);
      if (!img || e.ctrlKey || e.metaKey || !gorselMi(baglanti)) return;
      e.preventDefault();
      // Aynı görsele giden ikinci bağlantı galeride bir kez yer alır
      const adresler = new Set();
      galeri = hepsi('a[href]', icerik).filter((a) => bul('img', a) && gorselMi(a) &&
        (a === baglanti || a.href !== baglanti.href) && !adresler.has(a.href) && adresler.add(a.href));
      pencere.classList.toggle('tek', galeri.length < 2);
      gorselGoster(galeri.indexOf(baglanti));
      pencereAc(pencere);
    });
  }

  /* ---------- Kenar çubuğundaki İçindekiler ----------
     Son parça olduğu için çubuk sonuna gelince ekranda kalır ve okunan bölümü gösterir. */
  function kenarIcindekiler(liste, bolumler) {
    const cubuk = bul('.kenar_ic');
    const kart = bul('.yazi_kart');
    if (!cubuk?.childElementCount || !kart) return;
    const kopya = liste.cloneNode(true);
    const nav = kur('nav', { 'aria-label': 'Okunan bölüm' }, kopya);
    const parca = kur('div', { class: 'widget kenar_icindekiler', hidden: '' },
      kur('h2', { class: 'bolum_basligi' }, simge('file'), kur('span', {}, 'İçindekiler')), nav);
    cubuk.append(parca);
    const baglantilar = hepsi('a', kopya);
    let secili;
    let planli = false;
    const guncelle = () => {
      planli = false;
      if (!cubuk.offsetHeight) return;
      // Yazı çubuktan belirgin uzun değilse liste ekrana hiç sabitlenmez, yalnız sayfayı uzatır
      const oteki = parca.previousElementSibling.getBoundingClientRect().bottom - cubuk.getBoundingClientRect().top;
      parca.hidden = kart.offsetHeight < oteki + innerHeight;
      if (parca.hidden) return;
      const sira = bolumler.findLastIndex((b) => b.getBoundingClientRect().top <= innerHeight * 0.3);
      const yeni = baglantilar[sira];
      if (yeni === secili) return;
      secili?.removeAttribute('aria-current');
      yeni?.setAttribute('aria-current', 'true');
      secili = yeni;
      // Uzun listede okunan satır görünür kalsın; sayfanın kendisi kaymaz
      if (yeni) nav.scrollTop += yeni.getBoundingClientRect().top - nav.getBoundingClientRect().top - nav.clientHeight / 2;
    };
    const planla = () => {
      if (planli) return;
      planli = true;
      requestAnimationFrame(guncelle);
    };
    addEventListener('scroll', planla, { passive: true });
    addEventListener('resize', planla);
    // Geç yüklenen görseller ve açılan kenar çubuğu boyu değiştirir
    const gozcu = new ResizeObserver(planla);
    gozcu.observe(kart);
    gozcu.observe(cubuk);
  }

  /* ---------- Yazı kartı: okuma süresi ve gömülü renkler ---------- */

  if (icerik) {
    const sure = bul('.okuma_suresi');
    const kelime = icerik.textContent.trim().split(/\s+/).length;
    if (sure && kelime > 60) {
      sure.textContent = `${Math.max(1, Math.round(kelime / 200))} dk okuma`;
      sure.hidden = false;
    }

    // Eskiyen bilgi notu: yalnız teknik yazılarda; günlük ve anı türündekiler eskimez
    const etiketleri = hepsi('.yazi_etiketleri a[data-etiket]').map((a) => a.dataset.etiket);
    const yayin = new Date(bul('.yazi_tarihi time')?.dateTime ?? NaN);
    const bugun = new Date();
    const yas = bugun.getFullYear() - yayin.getFullYear()
      - (bugun < new Date(bugun.getFullYear(), yayin.getMonth(), yayin.getDate()) ? 1 : 0);
    if (yas >= 3 && etiketleri.some((e) => ESKIYEN.includes(e)) && !etiketleri.some((e) => ESKIMEYEN.includes(e))) {
      icerik.before(kur('p', { class: 'eski_yazi', role: 'note' }, simge('clock'),
        kur('span', {}, `Bu yazı ${yas} yıl önce yazıldı. Anlatılan program, ayar ve fiyatlar değişmiş olabilir.`)));
    } else if (yas >= 3 && !bul('.yorum_kapali')) {
      // Öteki eski yazılarda uyarı yerine yorum daveti; yorumu kapalı yazıda çıkmaz
      const davet = Number(bul('.yorumlar')?.dataset.numComments)
        ? 'ama sohbet hâlâ açık. Eklemek istediğin bir şey varsa yorumlara yaz.'
        : 'ama yorumlara hâlâ açık. Eklemek istediğin bir şey varsa ilk yorumu sen yaz.';
      bul('.yorumlar_ic')?.before(kur('p', { class: 'yorum_daveti' }, simge('clock'),
        kur('span', {}, `Bu yazı ${yas} yıl önce yazıldı ${davet}`)));
    }

    hepsi('table', icerik).forEach((tablo) => {
      if (tablo.matches('.tr-caption-container, [style*="float"]') || tablo.parentElement.closest('table')) return;
      const kap = kur('div', { class: 'tablo' });
      tablo.replaceWith(kap);
      kap.append(tablo);
    });
    const tumBasliklar = hepsi('h1, h2, h3, h4, h5, h6', icerik);
    tumBasliklar.forEach((baslik) => {
      if (baslik.matches('h5, h6')) return;
      if (!baslik.textContent.trim() && !baslik.firstElementChild?.matches('a, img')) baslik.classList.add('bos_baslik');
    });

    // Düzenleyici bazen aynı görsele yalnız satır sonu içeren ikinci bir bağlantı bırakıyor.
    const gorselAdresleri = new Set(hepsi('a[href] img', icerik).map((img) => img.closest('a[href]').href));
    hepsi('a[imageanchor][href]:not([aria-label], [aria-labelledby], [title], [role])', icerik).forEach((a) => {
      if (gorselAdresleri.has(a.href) && !a.textContent.trim() && !bul(':not(br)', a)) a.removeAttribute('href');
    });

    // H4 ile başlayıp H3 ile devam eden eski yazılarda iki başlık da H1'in altında yer alır.
    // Özgün etiketleri ve yazarın belirttiği erişilebilirlik düzeylerini koru.
    const basliklar = tumBasliklar.filter((b) => !b.matches('.bos_baslik, [hidden]'));
    if (!basliklar.some((b) => b.matches('h1, [aria-level], [role]'))) {
      const duzeyler = [];
      for (const b of basliklar) {
        const duzey = Number(b.tagName[1]);
        while (duzeyler.length && duzeyler.at(-1) >= duzey) duzeyler.pop();
        duzeyler.push(duzey);
        const seviye = duzeyler.length + 1;
        if (duzey !== seviye) b.setAttribute('aria-level', seviye);
      }
    }

    // Yalnız yazılarda göster. Liste gövdenin dışında kalır, özete ve okuma süresine girmez.
    if (kelime >= 400 && bul('.yazi_etiketleri')) {
      const bolumler = basliklar.filter((b) =>
        !b.closest('h1, pre, code, table, nav, .uk-switcher, [hidden], [aria-hidden="true"]') &&
        b.textContent.trim() && b.checkVisibility?.({ visibilityProperty: true }) !== false);
      if (bolumler.length >= 3) {
        const liste = kur('ul');
        const kutu = kur('details', { class: 'icindekiler' },
          kur('summary', {}, 'İçindekiler', kur('span', {}, bolumler.length + ' bölüm')),
          kur('nav', { 'aria-label': 'İçindekiler' }, liste));
        kutu.open = matchMedia('(min-width: 1024px)').matches;

        // H4 ile başlayan eski yazılarda da ilk başlık kök düzeyindedir.
        const ustler = [];
        for (const b of bolumler) {
          const ad = b.textContent.trim().replace(/\s+/g, ' ');
          if (!b.id) {
            const temel = 'bolum-' + (ad.toLocaleLowerCase('tr-TR').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'baslik');
            let id = temel, sira = 2;
            while (document.getElementById(id)) id = temel + '-' + sira++;
            b.id = id;
          }
          const seviye = Number(b.getAttribute('aria-level') || b.tagName[1]);
          while (ustler.length && ustler.at(-1).seviye >= seviye) ustler.pop();
          const ust = ustler.at(-1);
          if (ust && !ust.alt) {
            ust.alt = kur('ul');
            ust.madde.append(ust.alt);
          }
          const madde = kur('li', {}, kur('a', { href: '#' + encodeURIComponent(b.id) }, ad));
          (ust?.alt ?? liste).append(madde);
          ustler.push({ seviye, madde });
        }
        icerik.before(kutu);
        kenarIcindekiler(liste, bolumler);
      }
    }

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
    // Her girintiden sonra tarayıcıya stilleri yeniden hesaplatmamak için önce hizaları oku.
    const soldakiler = girintiler.filter(([ilk]) =>
      !/center|right|end/.test(getComputedStyle(ilk.parentElement).textAlign));
    soldakiler.forEach((parcalar) => {
      parcalar.forEach((parca) => { parca.data = parca.data.trimStart(); });
      parcalar[0].before(kur('span', { class: 'girinti' }));
    });

    // Eski yazılarda renkler metnin içine yazılmış; biri açık, öteki koyu zeminde okunmuyor.
    // Rengin tonu korunur, zeminle karşıtlığı 4,5 olana dek açılır ya da koyulaştırılır.
    const deneme = icerik.parentElement.appendChild(kur('i', { hidden: '' }));
    // Yalnız sabit renkler önbelleğe alınır.
    const renkler = new Map();
    const coz = (renk) => {
      if (renkler.has(renk)) return renkler.get(renk);
      deneme.style.color = '';
      deneme.style.color = renk;
      const [r, g, b, a = 1] = getComputedStyle(deneme).color.match(/[\d.]+/g).map(Number);
      const sonuc = deneme.style.color && a > 0.5 ? [r, g, b] : null;
      if (/^(#|rgba?\()/i.test(renk)) renkler.set(renk, sonuc);
      return sonuc;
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
    const kontrastAyarla = (renk, zemin) => {
      if (karsitlik(renk, zemin) >= 4.5) return `rgb(${renk})`;
      const hedef = isik(zemin) > 0.18 ? 0 : 255;
      if (gri(renk)) return hedef ? '#dedde8' : '#2a2932';
      let sonuc = renk;
      for (let oran = 0.1; oran <= 1 && karsitlik(sonuc, zemin) < 4.5; oran += 0.1) {
        sonuc = renk.map((k) => Math.round(k + (hedef - k) * oran));
      }
      return `rgb(${sonuc})`;
    };
    const tonlar = new Map();
    const okunur = (renk, zemin) => {
      const anahtar = `${renk}:${zemin}`;
      if (!tonlar.has(anahtar)) tonlar.set(anahtar, kontrastAyarla(renk, zemin));
      return tonlar.get(anahtar);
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
  const kodBloklari = icerik ? hepsi('pre, code', icerik).filter((oge) =>
    oge.tagName === 'PRE' || (!oge.closest('pre') && bul('br', oge))) : [];
  if (kodBloklari.length) {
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
      const kopya = oge.tagName === 'PRE' && !bul('br', oge) ? oge : oge.cloneNode(true);
      if (oge.tagName !== 'PRE') kopya.innerHTML = kopya.innerHTML.replace(/\s*\n\s*/g, ' ');
      if (kopya !== oge) hepsi('br', kopya).forEach((br) => br.replaceWith('\n'));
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
    kodBloklari.forEach(kodKutusu);
  }

  /* ---------- Yorum kutusunun boyu ----------
     Blogger kutunun boyunu mesajla bildirir. Hesapsız yazanlara üstte bir uyarı çıkar ve profil resmi aşağı kayar;
     stil.css'teki resim dairesi o sırada gizlenmeli. Çerçevenin içi okunamadığı için uyarı boydan anlaşılır:
     eşik, iki halin 240-950 piksel genişlikte ölçülen boylarının arasından geçer. Yazı uzadıkça boy 24'er
     piksel büyür; bir anda 40'tan fazla büyüme uyarının geldiğini gösterir. */
  const yorumlar = bul('.yorumlar_ic');
  if (yorumlar) {
    bul('#comment-editor-src', yorumlar)?.setAttribute('aria-label', 'Yorum formunu aç');
    // Blogger yanıtları bir div içine, Yanıtla bağlantısını onun yanına koyar.
    // Listeyi doğrudan yorumları saran öğede tanımla, düğümleri taşıma.
    hepsi('#comment-holder ol.thread-chrome > div:has(> li.comment)', yorumlar).forEach((liste) => {
      liste.parentElement.setAttribute('role', 'presentation');
      liste.setAttribute('role', 'list');
    });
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
    // Kod ve gömülü içerik dallarını atla, ilk 160 karakter yeterli.
    const gezgin = document.createTreeWalker(icerik, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (oge) => {
      if (oge.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      return oge.matches('script, style, pre, iframe, .kod_kutusu') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    });
    let metin = '';
    while (metin.trimEnd().length <= 160 && gezgin.nextNode()) {
      metin = (metin + gezgin.currentNode.data).replace(/\s+/g, ' ').trimStart();
    }
    metin = metin.trimEnd();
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

  /* ---------- Kaldığın yerden devam et ----------
     Görseller geç yüklenince piksel kayar; bunun yerine okunan harfin yazıdaki sırası saklanır.
     Yalnız uzun yazılarda çalışır, sayfa kendiliğinden atlamaz. */
  if (icerik && bul('.yazi_etiketleri') && icerik.textContent.trim().split(/\s+/).length >= 600) {
    const kimlik = yazi.dataset.id;
    const toplam = icerik.textContent.length;
    const yerler = () => {
      try { return JSON.parse(localStorage.getItem('okunan')) ?? {}; } catch { return {}; }
    };
    const yaz = (harf) => {
      const { [kimlik]: _, ...oteki } = yerler();
      // En son okunan 20 yazı yeter
      const liste = Object.entries(oteki).sort((a, b) => b[1].zaman - a[1].zaman).slice(0, 19);
      if (harf) liste.push([kimlik, { harf, zaman: Date.now() }]);
      kaydet('okunan', JSON.stringify(Object.fromEntries(liste)));
    };
    const okunanHarf = () => {
      if (icerik.getBoundingClientRect().bottom < innerHeight) return toplam;
      const yer = okunanYer();
      const dugum = yer instanceof Range ? yer.startContainer : yer;
      if (!dugum || dugum === icerik || !icerik.contains(dugum)) return null;
      const aralik = document.createRange();
      aralik.setStart(icerik, 0);
      if (yer instanceof Range) aralik.setEnd(yer.startContainer, yer.startOffset);
      else aralik.setEndBefore(yer);
      return aralik.toString().length;
    };
    const harfeGit = (harf) => {
      const gezgin = document.createTreeWalker(icerik, NodeFilter.SHOW_TEXT);
      let kalan = harf;
      while (gezgin.nextNode()) {
        const dugum = gezgin.currentNode;
        if (kalan < dugum.length) {
          const aralik = document.createRange();
          aralik.setStart(dugum, kalan);
          aralik.setEnd(dugum, kalan + 1);
          // Boşluk karakterinin yeri ölçülemeyebilir
          const kutu = aralik.getClientRects()[0] ?? dugum.parentElement.getBoundingClientRect();
          scrollBy({ top: kutu.top - innerHeight * 0.3, behavior: 'instant' });
          return;
        }
        kalan -= dugum.length;
      }
    };

    let teklif = null;
    let bekleyen;
    const sakla = () => {
      clearTimeout(bekleyen);
      // Teklif dururken eski yerin üstüne yazılmaz
      if (teklif || scrollY < 100) return;
      const harf = okunanHarf();
      if (harf === null) return;
      if (harf > toplam * 0.95) yaz(0);
      else if (harf > toplam * 0.08) yaz(harf);
    };
    const teklifKapat = () => { teklif?.remove(); teklif = null; };
    addEventListener('scroll', () => {
      if (teklif && scrollY > innerHeight * 2) teklifKapat();
      clearTimeout(bekleyen);
      bekleyen = setTimeout(sakla, 500);
    }, { passive: true });
    addEventListener('pagehide', sakla);

    const eski = yerler()[kimlik]?.harf;
    // Tarayıcı geri dönüşte ve yenilemede yeri kendisi bulur; ona zaman tanı
    if (eski > 0 && eski < toplam && !location.hash) setTimeout(() => {
      if (scrollY > 300) return;
      const devam = kur('button', { type: 'button' }, 'Kaldığın yerden devam et', kur('small', {}, `%${Math.round(eski / toplam * 100)}`));
      const kapat = kur('button', { type: 'button', 'aria-label': 'Kapat' }, simge('kapat'));
      devam.addEventListener('click', () => { teklifKapat(); harfeGit(eski); });
      kapat.addEventListener('click', () => { teklifKapat(); yaz(0); });
      teklif = kur('div', { class: 'devam_et', role: 'region', 'aria-label': 'Okumaya devam et' }, devam, kapat);
      document.body.append(teklif);
    }, 900);
  }
})();
