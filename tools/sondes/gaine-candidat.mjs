// PLASMODE v2 — copie jetable d'un candidat de la gaine (décision 77 du cahier du J3 ; tâche C1d, lot-c1.md § 13).
// Réécrit src/logique/tissu.js d'une copie du dépôt (git worktree add --detach <copie>), jamais du dépôt lui-même, pour
// mesurer les gaines réelles d'un candidat avec la sonde (tools/sondes/gaine.mjs <copie> …). Essai de fumée :
// tests/outils-diagnostic.test.mjs.
//
// Usage : node tools/sondes/gaine-candidat.mjs <copie> <i|ii|iii>
//   i   : q = D / max(25 ; Dmax/4) sur les arêtes vers les voisines de l'organisme (Dmax : la plus grande conductance des
//         arêtes internes de l'organisme au passage), sans |Qm| ;
//   ii  : q = D / max(25 ; Dmax/2), sans |Qm| ;
//   iii : q = D / 25 si la cellule est dans l'empreinte d'une structure tronc visible de son organisme (lireStructures ;
//         aucune si l'organisme n'a pas de structures), 0 sinon ; sans |Qm|.
// Le reste de la règle est inchangé (entrée à q > 1, qualité des voisines, priorités, retour à q ≤ 1). Codes : 0, la
// copie est réécrite (une ligne JSON) ; 1, le texte attendu n'est pas trouvé une fois (copie déjà réécrite, ou tissu.js
// changé depuis) ; 2, usage, ou la copie est le dépôt de l'outil.
// Un seul texte de départ est reconnu (champ base de la ligne rendue) : « 80 », la règle de la décision 80 (tâche C1e :
// le candidat (i), adopté ; Dmax lu par organisme dans tissu.js même) ; (i) réécrit la règle adoptée sous la forme de la
// copie (même seuil), (ii) et (iii) remplacent le seuil. La branche « c1b » (la règle de C1b, |Qm[S]| > 0,1 ou D > 25 :
// copies de e918a6e et d'avant, où les tableaux de lot-c1.md § 13 et § 14 se rejouaient) est retirée par la décision 84
// (b) du cahier du J3 (m4 de contre-c1e) : une telle copie est refusée (code 1) ; ces tableaux se rejouent avec l'outil
// de d78e196 (git show d78e196:tools/sondes/gaine-candidat.mjs ; errata du § 14.2 de lot-c1.md).
import { readFileSync, writeFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [copie, candidat] = process.argv.slice(2);
const usage = m => { console.error(`${m}\nusage : node tools/sondes/gaine-candidat.mjs <copie> <i|ii|iii>`); process.exit(2); };
if (!copie || !['i', 'ii', 'iii'].includes(candidat)) usage('arguments');
const depot = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
let racine;
try { racine = realpathSync(copie); } catch { usage(`copie introuvable : ${copie}`); }
if (racine === depot) usage('refusé : la copie est le dépôt de l\'outil (une copie jetable seulement)');

const fichier = join(racine, 'src/logique/tissu.js');
let s = readFileSync(fichier, 'utf8');
const remplacer = (ancien, neuf) => {
  const n = s.split(ancien).length - 1;
  if (n !== 1) { console.error(`texte attendu trouvé ${n} fois dans ${fichier} : ${ancien.split('\n')[0].trim()}`); process.exit(1); }
  s = s.replace(ancien, () => neuf);
};
// base « 80 » (décision 80, tissu.js de la tâche C1e) : qG porte le plus fort D de la cellule, puis il est divisé par le seuil
const SEUIL80 = '    const rel = dmax / R.diviseurGaine, iD = 1 / (rel > R.dGaine ? rel : R.dGaine);';
const ECHELLE80 = '    for (let a = 0; a < org.n; a++) qG[liste[a]] *= iD;';
const TRONCS = `import { lireStructures } from './structures/api.js';
const TRONCS_LUS = [];
// (copie jetable, candidat iii de la décision 77) les cellules dans l'empreinte d'un tronc visible de l'organisme
function cellulesTronc(monde, org) {
  const S = new Set(); if (!org.structEtat) return S;
  const n = lireStructures(monde, org, TRONCS_LUS);
  for (let k = 0; k < n; k++) if (TRONCS_LUS[k].type === 'tronc') for (const i of TRONCS_LUS[k].cellules) S.add(i);
  return S;
}
export function tissusPassifs(monde) {`;
const base = '80';
let seuil;
if (!s.includes(SEUIL80)) { console.error(`texte attendu trouvé 0 fois dans ${fichier} : la règle de la décision 80 (une copie à la règle de C1b n'est plus réécrite : décision 84 b)`); process.exit(1); }
if (candidat === 'iii') {
  seuil = 'D > 25 dans un tronc';
  remplacer(SEUIL80, '    const iD = 1 / R.dGaine, tronc = cellulesTronc(monde, org);   // (copie jetable, candidat iii de la décision 77)');
  remplacer(ECHELLE80, '    for (let a = 0; a < org.n; a++) { const i = liste[a]; qG[i] = tronc.has(i) ? qG[i] * iD : 0; }');
  remplacer('export function tissusPassifs(monde) {', TRONCS);
} else {
  const f = candidat === 'i' ? 4 : 2;
  seuil = `D > max(25 ; Dmax/${f})`;
  remplacer(SEUIL80, `    // (copie jetable, candidat ${candidat} de la décision 77) Dmax : la plus grande conductance des arêtes internes
    const Dmax = dmax, seuilD = Dmax / ${f} > R.dGaine ? Dmax / ${f} : R.dGaine, iD = 1 / seuilD;`);
}
writeFileSync(fichier, s);
console.log(JSON.stringify({ candidat, seuil, base, fichier }));
