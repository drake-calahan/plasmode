// Sonde de la décision 163, lot A (docs/v2/s1/lot-163a.md, « Au directeur », 1) : une fois visées juste, les Morsures que le joueur neuf
// voulait agissent-elles ? Chaque glisser raté de viser-163.mjs est rejoué deux fois du même instant : sans ordre, et avec la Morsure
// que l'écran donne maintenant (`mord`) ; puis DUREE tics. Une Morsure ne mord que là où le corps
// touche la rivale, et n'attire pas le corps (décision 154 o).
//   node tools/sondes/morsure-loin-163.mjs [--duree 150]
// Une ligne par ordre : { nom, cible, posee (son épingle est là au tic suivant), pres (le corps à `pres` cellules de la cible), touche
// (paires de cellules voisines, la sienne et celle d'Azur), pareilles (les deux parties finissent au même monde, cellule par cellule) }.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { avancerPartie, soumettreJoueur, mondeDe } from '../../src/jeu/partie.js';
import { creerSeance } from '../../src/jeu/page.js';
import { TYPE_MORSURE } from '../../src/logique/intention.js';
import { rendreAzur } from '../../tests/aides/rejeu-neuf.mjs';
import { RATES, azurDe, jouerSaPartie, ordresAvant } from './viser-163.mjs';

const lieu = nom => JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe'].map(n => [n, lieu(n)]));
// la partie du joueur neuf au tic de l'écran où il donne l'ordre raté
function partieA(r) {
  const P = creerSeance({ lieux: LIEUX, lieu: 'contact', graine: r.graine }).partie();
  jouerSaPartie(P, r.tic, ordresAvant(r.graine, r.tic), { avancerPartie, soumettreJoueur, mondeDe, rendreAzur }, azurDe(r.graine));
  return P;
}
/** L'ordre raté `r` (RATES, un glisser) rejoué `duree` tics avec et sans la Morsure que l'écran donne maintenant. */
export function rejouer(r, duree = 150) {
  const sans = partieA(r), avec = partieA(r), m = mondeDe(sans), W = m.L, p = m.proprio, [x, y] = r.mord, loin = i => Math.hypot(i % W - x, Math.floor(i / W) - y);
  if (p[y * W + x] !== 2) throw new Error(`${r.nom} : (${x}, ${y}) n'est pas à Azur`);
  let pres = Infinity, touche = 0;
  for (let i = 0; i < p.length; i++) if (p[i] === 1) { pres = Math.min(pres, loin(i)); for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (p[i + d] === 2) touche++; }
  soumettreJoueur(avec, { type: 'mordre', cible: 2, x, y }); avancerPartie(avec, 1); avancerPartie(sans, 1);
  const posee = mondeDe(avec).organismes[1].etat.intentions.some(e => e.type === TYPE_MORSURE && e.x === x && e.y === y);
  avancerPartie(avec, duree - 1); avancerPartie(sans, duree - 1);
  const a = mondeDe(avec).proprio, b = mondeDe(sans).proprio;
  return { nom: r.nom, cible: [x, y], posee, pres: +pres.toFixed(1), touche, pareilles: a.every((v, i) => v === b[i]) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const k = process.argv.indexOf('--duree'), duree = k < 0 ? 150 : Number(process.argv[k + 1]);
  if (!(Number.isInteger(duree) && duree > 0)) { console.error('morsure-loin-163 : --duree attend un nombre de tics'); process.exit(2); }
  for (const r of RATES) if (r.de) console.log(JSON.stringify(rejouer(r, duree)));
}
