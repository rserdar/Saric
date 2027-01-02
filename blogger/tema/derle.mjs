// tema/ içindeki kaynaklardan Blogger'a yüklenecek tek dosyayı üretir: blogger/Serdar_Theme.xml
//   node blogger/tema/derle.mjs
// tema.xml içindeki @@AD@@ işaretlerinin yerine derlenen CSS, JS, simgeler ve parçalar girer.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minify } from 'rolldown/utils';

const klasor = dirname(fileURLToPath(import.meta.url));
const cikti = `${klasor}/../Serdar_Theme.xml`;
const oku = (ad) => readFileSync(`${klasor}/${ad}`, 'utf8').trim();

// @tailwindcss/node ve oxide, @tailwindcss/vite ile birlikte gelir
const iste = createRequire(import.meta.url);
const tailwind = createRequire(iste.resolve('@tailwindcss/vite'));
const { compile, optimize } = await import(tailwind.resolve('@tailwindcss/node'));
const { Scanner } = tailwind('@tailwindcss/oxide');

// Simge adı → Font Awesome 6 simgesi. Ad, sayfada <use href='#i-ad'/> ile kullanılır.
// Sosyal ağ adları Blogger'daki "Bağlantı listesi" adlarıyla, bir kısmı da eski yazılardaki
// data-uk-icon adlarıyla aynıdır; değiştirme.
const MARKA = {
  blogger: 'blogger-b', discord: 'discord', facebook: 'facebook-f', foursquare: 'foursquare', github: 'github',
  instagram: 'instagram', linkedin: 'linkedin-in', pinterest: 'pinterest-p', reddit: 'reddit-alien',
  soundcloud: 'soundcloud', steam: 'steam', strava: 'strava', telegram: 'telegram', tumblr: 'tumblr', twitch: 'twitch', vk: 'vk',
  whatsapp: 'whatsapp', wordpress: 'wordpress', 'x-twitter': 'x-twitter', youtube: 'youtube',
};
const DOLU = {
  hayalmeyal: 'bicycle', search: 'magnifying-glass', kapat: 'xmark', asagi: 'chevron-down', sol: 'chevron-left', sag: 'chevron-right',
  ok: 'arrow-right', genislet: 'expand', daralt: 'compress', social: 'share-nodes', tag: 'tag',
  'play-circle': 'circle-play', info: 'circle-info', image: 'image', warning: 'triangle-exclamation', tv: 'tv',
  'video-camera': 'video', forward: 'share', link: 'link', 'chevron-double-right': 'angles-right',
  location: 'location-dot', 'triangle-right': 'caret-right', check: 'check', pencil: 'pencil', disqus: 'comment-dots',
  menu: 'bars', yukari: 'angles-up',
  populer: 'fire', arsiv: 'calendar-days', rss: 'rss',
};
const CIZGI = { clock: 'clock', comment: 'comment', comments: 'comments', user: 'user', mail: 'envelope', copy: 'copy', happy: 'face-smile', file: 'file-lines' };

// Ana sitenin (src/components/Header.astro) tema düğmesindeki ay ve güneş; kenar: sağ sütunu dolu sayfa
const OZEL = `<symbol id="i-kenar" viewBox="0 0 24 24"><path fill-rule="evenodd" d="M4 3h16a3 3 0 013 3v12a3 3 0 01-3 3H4a3 3 0 01-3-3V6a3 3 0 013-3zm0 2.5a.5.5 0 00-.5.5v12a.5.5 0 00.5.5h9.5v-13z"/></symbol><symbol id="i-ay" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1111.21 3a7 7 0 109.79 9.79z"/></symbol><symbol id="i-gunes" viewBox="0 0 24 24"><path d="M12 4a1 1 0 011-1V1a1 1 0 00-2 0v2a1 1 0 011 1zm0 16a1 1 0 011 1v2a1 1 0 00-2 0v-2a1 1 0 011-1zM4 12a1 1 0 01-1 1H1a1 1 0 010-2h2a1 1 0 011 1zm18 0a1 1 0 01-1 1h-2a1 1 0 010-2h2a1 1 0 011 1zM5.636 6.05a1 1 0 010-1.414L4.222 3.222a1 1 0 10-1.414 1.414L4.222 6.05a1 1 0 001.414 0zm12.728 11.314a1 1 0 010 1.414l-1.414 1.414a1 1 0 01-1.414-1.414l1.414-1.414a1 1 0 011.414 0zM5.636 17.95a1 1 0 01-1.414 0l-1.414-1.414a1 1 0 011.414-1.414l1.414 1.414a1 1 0 010 1.414zM18.364 6.05a1 1 0 001.414 0l1.414-1.414a1 1 0 00-1.414-1.414L18.364 4.636a1 1 0 000 1.414zM12 7a5 5 0 100 10A5 5 0 0012 7z"/></symbol>`;

const simgeler = OZEL + [['brands', MARKA], ['solid', DOLU], ['regular', CIZGI]].flatMap(([takim, adlar]) => {
  const set = iste(`@iconify-json/fa6-${takim}/icons.json`);
  return Object.entries(adlar).map(([ad, kaynak]) => {
    const s = set.icons[kaynak];
    if (!s) throw new Error(`Simge yok: fa6-${takim}:${kaynak}`);
    return `<symbol id="i-${ad}" viewBox="0 0 ${s.width ?? set.width ?? 512} ${s.height ?? set.height ?? 512}">${s.body}</symbol>`;
  });
}).join('');

const logo = (ad) => `data:image/webp;base64,${readFileSync(`${klasor}/parcalar/${ad}.webp`).toString('base64')}`;
const iskelet = oku('tema.xml');
const hero = oku('parcalar/hero.html');
const js = oku('tema.js');

const siniflar = new Scanner({}).scanFiles([iskelet, hero, js].map((content) => ({ content, extension: 'html' })));
const derleyici = await compile(oku('stil.css'), { base: klasor, onDependency() {} });
const css = optimize(derleyici.build(siniflar), { minify: true }).code.trim();
const kucuk = async (kod) => {
  const { code, errors } = await minify('tema.js', kod);
  if (errors?.length) throw new Error(errors.map((h) => h.message).join(' / '));
  // Küçültücü dış işlevi açabiliyor; değişkenler sayfaya sızmasın diye blok içinde tutulur
  return `{${code.trim()}}`;
};

const parcalar = {
  CSS: css,
  JS: await kucuk(js),
  BAS_JS: await kucuk(oku('bas.js')),
  SIMGELER: simgeler,
  HERO: hero,
  // Tarayıcı ön yüklemede de avatarın ekrana uygun sürümünü seçsin.
  AVATAR_SET: hero.match(/<img[^>]*alt='Serdar Yavuz'[^>]*srcset='([^']+)'/)[1],
  AVATAR_BOY: hero.match(/<img[^>]*alt='Serdar Yavuz'[^>]*sizes='([^']+)'/)[1],
  LOGO_ACIK: logo('logo-acik'),
  LOGO_KOYU: logo('logo-koyu'),
};
for (const ad of ['CSS', 'JS', 'BAS_JS']) {
  if (/\]\]>|<\/(script|style)/i.test(parcalar[ad])) throw new Error(`${ad} içinde ]]> ya da kapanış etiketi var`);
}

const tema = iskelet.replace(/@@([A-Z_]+)@@/g, (_, ad) => {
  if (!(ad in parcalar)) throw new Error(`Bilinmeyen parça: ${ad}`);
  return parcalar[ad];
});
writeFileSync(cikti, `${tema}\n`);

const kb = (metin) => `${(Buffer.byteLength(metin) / 1024).toFixed(0)} KB`;
console.log(`Serdar_Theme.xml ${kb(tema)} (CSS ${kb(css)}, JS ${kb(parcalar.JS + parcalar.BAS_JS)}, simgeler ${kb(simgeler)}, hero ${kb(hero)})`);
