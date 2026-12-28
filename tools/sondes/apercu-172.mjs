// Décision 172 (c), point 1, critère 172-2 et budget du fantôme : les treize coupes du cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md),
// graines 21 et 22, rejouées ordre par ordre. Pour chacune : ce que l'aperçu dit « à toi » et « à Azur », ce que la coupe tue vraiment (un pouls
// joué par la règle avec elle, un autre sans elle, rivales comprises), et ce que l'aperçu coûte à la page.
//
//   nice -n 19 node tools/sondes/apercu-172.mjs [--budget 8] [--fois 5]
//
// Coût : le lancement (ms), puis les images qu'il faut à `budget` ms chacune, la plus longue et le calcul total ; médiane de `fois` aperçus.
// Le premier aperçu d'une partie crée sa jumelle : il est compté à part (« premier »).
import { loadavg } from 'node:os';
import { avancer, soumettre } from '../../src/logique/monde.js';
import { copierDans, creerJumelle } from '../../src/jeu/partie.js';
import { annulerFantome, avancerFantome, lancerFantome, resultatFantome } from '../../src/jeu/fantome.js';
import { rejouerNeuf } from '../../tests/aides/rejeu-neuf.mjs';

const opt = (nom, defaut) => { const a = process.argv.indexOf('--' + nom); return a >= 0 ? Number(process.argv[a + 1]) : defaut; };
const BUDGET = opt('budget', 8), FOIS = opt('fois', 5), mediane = l => [...l].sort((a, b) => a - b)[l.length >> 1], r1 = x => Math.round(10 * x) / 10;

function chrono(P, c) {
  const t0 = performance.now(), F = lancerFantome(P, c, { mode: 'complet' }), lancer = performance.now() - t0;
  let images = 0, max = 0, total = 0, fini = false;
  while (!fini) { const t = performance.now(); fini = avancerFantome(F, BUDGET).fini; const d = performance.now() - t; images++; total += d; if (d > max) max = d; }
  const morts = resultatFantome(F).morts; annulerFantome(F);
  return { lancer, images, max, total, morts };
}
function pouls(P, J, c) {
  copierDans(J, P); if (c !== null) soumettre(J.monde, { ...c, org: 1 });
  for (let t = 0; t < 60; t++) { avancer(J.monde); J.monde.evenements.length = 0; }
  return J.monde.proprio;
}

const couts = [], S = { apercu: 0, mesure: 0, avec: 0, sans: 0, ecart: 0 };
console.log(`charge ${loadavg()[0].toFixed(1)}, budget ${BUDGET} ms par image`);
for (const graine of [21, 22]) {
  let A = null, B = null;
  rejouerNeuf(graine, { joueur: 'e', fin: graine === 21 ? 3932 : 2922, avant(c, m, P) {
    if (c.type !== 'couper') return;
    let premier = '';
    if (A === null) { const x = chrono(P, c); premier = ` ; premier : lancement ${r1(x.lancer)}, plus longue image ${r1(x.max)}`; A = creerJumelle(P); B = creerJumelle(P); }
    const l = Array.from({ length: FOIS }, () => chrono(P, c)), de = Uint8Array.from(m.proprio), avec = pouls(P, A, c), sans = pouls(P, B, null);
    const n = org => { let a = 0, s = 0, d = 0; for (let i = 0; i < de.length; i++) if (de[i] === org) { const x = avec[i] !== org, y = sans[i] !== org; a += x; s += y; d += x && !y; } return [a, s, d]; };
    const [a1, s1, d1] = n(1), [, , d2] = n(2), toi = l[0].morts.filter(i => de[i] === 1).length, azur = l[0].morts.filter(i => de[i] === 2).length;
    const cout = { lancer: mediane(l.map(x => x.lancer)), images: mediane(l.map(x => x.images)), max: mediane(l.map(x => x.max)), total: mediane(l.map(x => x.total)) };
    couts.push(cout); S.apercu += toi; S.mesure += d1; S.avec += a1; S.sans += s1; S.ecart = Math.max(S.ecart, Math.abs(toi - d1));
    console.log(`graine ${graine}, tic ${m.tic - 1} : à toi ${toi} dit, ${d1} tuées par la coupe (${a1} mortes avec, ${s1} sans) ; à Azur ${azur} dit, ${d2} tuées ; lancement ${r1(cout.lancer)} ms, ${cout.images} images, la plus longue ${r1(cout.max)} ms, calcul ${r1(cout.total)} ms${premier}`);
  } });
}
console.log(`172-2 : à toi, ${S.apercu} dites pour ${S.mesure} tuées par les coupes, écart au plus ${S.ecart} (mortes avec : ${S.avec} ; sans : ${S.sans})`);
console.log(`coût médian : lancement ${r1(mediane(couts.map(c => c.lancer)))} ms, ${mediane(couts.map(c => c.images))} images, la plus longue ${r1(mediane(couts.map(c => c.max)))} ms, calcul ${r1(mediane(couts.map(c => c.total)))} ms ; pire image ${r1(Math.max(...couts.map(c => c.max)))} ms`);
