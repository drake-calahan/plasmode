// pose un lieu à l'essai dans contact.json de CETTE copie : node poser-lieu.mjs "2.parCellule=40,3.parCellule=66" (vide : le lieu actuel). La partie lit alors le fichier, comme en ligne.
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../../src/logique/lieux/contact.json', import.meta.url); let t = readFileSync(f, 'utf8');
for (const c of (process.argv[2] ?? '').split(',').filter(Boolean)) {
  if (c.startsWith('regle.parade=')) {   // (T2b-21, prototype) une coupe parée par la Lame rend l'Appel N tics après, au lieu de 180
    const g = new URL('../../src/logique/rivales/rivale.js', import.meta.url), q = readFileSync(g, 'utf8'), m = 'C.fin = payerCoupe(monde, org);'; if (q.split(m).length !== 2) throw new Error('regle.parade');
    writeFileSync(g, q.replace(m, `${m}\n      { const N = ${+c.split('=')[1]}, J = O[1]; for (let k = 0; k < J.etat.jetons.length; k++) { const e = J.etatJ2.jetons[k], q = J.etat.jetons[k]; if (e.cause === 2 && q.etat === 2 && q.fin > monde.tic + 170) { q.fin = e.fin = monde.tic + Math.max(1, N); break; } } }`)); console.log('@regle ' + c); continue;
  }
  const [ou, v] = c.split('='), [n, champ] = ou.split('.'), r = new RegExp(`("numero": ${n}, .*?"${champ}": )-?\\d+`), avant = t; t = t.replace(r, `$1${v}`);
  if (avant === t && !new RegExp(`"numero": ${n}, .*?"${champ}": ${v}[,}\\s]`).test(t)) throw new Error('introuvable : ' + c);
}
writeFileSync(f, t); console.log('@lieu ' + JSON.stringify(JSON.parse(t).gisements.map(g => [g.numero, g.x, g.y, g.parCellule])));
