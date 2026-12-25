// tailwind.css dosyasını derleyip Tailwind_Theme.xml içindeki işaretli bloğa gömer.
// Temada yeni bir Tailwind sınıfı kullanınca ya da tailwind.css değişince çalıştır:
//   node blogger/css-derle.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const klasor = dirname(fileURLToPath(import.meta.url));
// @tailwindcss/node ve oxide, @tailwindcss/vite ile birlikte gelir
const iste = createRequire(createRequire(import.meta.url).resolve('@tailwindcss/vite'));
const { compile, optimize } = await import(iste.resolve('@tailwindcss/node'));
const { Scanner } = iste('@tailwindcss/oxide');

const temaYolu = `${klasor}/Tailwind_Theme.xml`;
const BASLA = '<b:comment>TAILWIND BASLA: elle düzenleme, css-derle.mjs üretir</b:comment>';
const BITIR = '<b:comment>TAILWIND BITIR</b:comment>';

const tema = readFileSync(temaYolu, 'utf8');
const bas = tema.indexOf(BASLA);
const son = tema.indexOf(BITIR);
if (bas < 0 || son < bas) throw new Error('Temada TAILWIND işaretleri bulunamadı');

// Gömülü görseller ve önceki derleme çıktısı taramaya girmez
const taranacak = (tema.slice(0, bas) + tema.slice(son))
  .replace(/data:image[^"']+/g, '')
  .replace(/ESKI-CSS-BASLA[\s\S]*?ESKI-CSS-BITIR/, '')
  // Gömülü Salbuta betikleri sınıf adına benzeyen parçalar içerir
  .replace(/<script id='salbuta-kod'[\s\S]*?<\/script>/, '')
  .replace(/\/\/ Theme Script by[\s\S]*?<\/script>/, '');
const siniflar = new Scanner({}).scanFiles([{ content: taranacak, extension: 'html' }]);

const derleyici = await compile(readFileSync(`${klasor}/tailwind.css`, 'utf8'), {
  base: klasor,
  onDependency() {},
});
const css = optimize(derleyici.build(siniflar), { minify: true }).code.trim();
if (css.includes(']]>')) throw new Error('CSS içinde ]]> var, CDATA bozulur');

const blok = `${BASLA}\n      <style>/*<![CDATA[*/${css}/*]]>*/</style>\n      `;
writeFileSync(temaYolu, tema.slice(0, bas) + blok + tema.slice(son));
console.log(`Tamam: ${(css.length / 1024).toFixed(0)} KB CSS temaya gömüldü`);
