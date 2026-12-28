// pose un lieu à l'essai dans contact.json de CETTE copie : node poser-lieu.mjs "2.parCellule=40,3.parCellule=66" (vide : le lieu actuel). La partie lit alors le fichier, comme en ligne.
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../../src/logique/lieux/contact.json', import.meta.url); let t = readFileSync(f, 'utf8');
for (const c of (process.argv[2] ?? '').split(',').filter(Boolean)) {
  const [ou, v] = c.split('='), [n, champ] = ou.split('.'), r = new RegExp(`("numero": ${n}, .*?"${champ}": )-?\\d+`), avant = t; t = t.replace(r, `$1${v}`);
  if (avant === t && !new RegExp(`"numero": ${n}, .*?"${champ}": ${v}[,}\\s]`).test(t)) throw new Error('introuvable : ' + c);
}
writeFileSync(f, t); console.log('@lieu ' + JSON.stringify(JSON.parse(t).gisements.map(g => [g.numero, g.x, g.y, g.parCellule])));
