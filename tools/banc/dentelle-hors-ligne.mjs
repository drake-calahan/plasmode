// La même mesure que dentelle-moi.mjs (fonction __moi copiée telle quelle du fichier), sur des images décodées hors ligne.
// usage : node hors-ligne.mjs fichier.WxH.rgba ...   (cellPx = (8 · min(w, h)/716)², la cellule de la v2 à cette définition)
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('./dentelle-moi.mjs', import.meta.url), 'utf8');
const a = src.indexOf('const ANALYSE = `') + 'const ANALYSE = `'.length, b = src.indexOf('};`;', a) + 2;
globalThis.window = globalThis;
(0, eval)(src.slice(a, b));
const res = {};
for (const f of process.argv.slice(2)) {
  const m = f.match(/\.(\d+)x(\d+)\.rgba$/); const w = +m[1], h = +m[2];
  const px = new Uint8Array(readFileSync(f));
  const z = Math.min(w, h) / 716, cellPx = (8 * z) ** 2;
  res[f.split('/').pop().replace(/\.\d+x\d+\.rgba$/, '')] = window.__moi(px, w, h, null, cellPx, [4, 9], [10, 32, 0]);
}
console.log(JSON.stringify(res));
