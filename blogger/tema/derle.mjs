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
  soundcloud: 'soundcloud', telegram: 'telegram', tumblr: 'tumblr', twitch: 'twitch', vk: 'vk',
  whatsapp: 'whatsapp', wordpress: 'wordpress', 'x-twitter': 'x-twitter', youtube: 'youtube',
};
const DOLU = {
  search: 'magnifying-glass', kapat: 'xmark', asagi: 'chevron-down', sol: 'chevron-left', sag: 'chevron-right',
  ok: 'arrow-right', genislet: 'expand', daralt: 'compress', social: 'share-nodes', tag: 'tag',
  'play-circle': 'circle-play', info: 'circle-info', image: 'image', warning: 'triangle-exclamation', tv: 'tv',
  'video-camera': 'video', forward: 'share', link: 'link', 'chevron-double-right': 'angles-right',
  location: 'location-dot', 'triangle-right': 'caret-right', check: 'check', pencil: 'pencil', disqus: 'comment-dots',
  menu: 'bars', panel: 'table-cells-large', yanit: 'reply', sil: 'trash', ay: 'moon', gunes: 'sun', yukari: 'angles-up',
};
const CIZGI = { clock: 'clock', comment: 'comment', comments: 'comments', user: 'user', mail: 'envelope', copy: 'copy', happy: 'face-smile', file: 'file-lines', tags: 'folder-open' };

const simgeler = [['brands', MARKA], ['solid', DOLU], ['regular', CIZGI]].flatMap(([takim, adlar]) => {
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
