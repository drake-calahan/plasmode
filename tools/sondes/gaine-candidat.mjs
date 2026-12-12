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
const BOUCLE = `    const org = O[id], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], g = usage[i] - absorbe[i] < use0 ? grenierT[i] + pas : 0;`;
const ARETE = 'const e = arete(monde, i, d), f = Qm0[e] < 0 ? -Qm0[e] * iQ : Qm0[e] * iQ, v = D[e] * iD, x = f > v ? f : v;';
let seuil;
if (candidat === 'iii') {
  seuil = 'D > 25 dans un tronc';
  remplacer(BOUCLE, BOUCLE.replace('const org = O[id], liste = org.liste;', 'const org = O[id], liste = org.liste, tronc = cellulesTronc(monde, org);'));
  remplacer(ARETE, 'const e = arete(monde, i, d), x = tronc.has(i) ? D[e] * iD : 0;');
  remplacer('export function tissusPassifs(monde) {', `import { lireStructures } from './structures/api.js';
const TRONCS_LUS = [];
// (copie jetable, candidat iii de la décision 77) les cellules dans l'empreinte d'un tronc visible de l'organisme
function cellulesTronc(monde, org) {
  const S = new Set(); if (!org.structEtat) return S;
  const n = lireStructures(monde, org, TRONCS_LUS);
  for (let k = 0; k < n; k++) if (TRONCS_LUS[k].type === 'tronc') for (const i of TRONCS_LUS[k].cellules) S.add(i);
  return S;
}
export function tissusPassifs(monde) {`);
} else {
  const f = candidat === 'i' ? 4 : 2;
  seuil = `D > max(25 ; Dmax/${f})`;
  remplacer(BOUCLE, `    const org = O[id], liste = org.liste;
    // (copie jetable, candidat ${candidat} de la décision 77) Dmax : la plus grande conductance des arêtes internes
    let Dmax = 0;
    for (let a = 0; a < org.n; a++) { const i = liste[a]; for (let d = 0; d < 8; d++) if (proprio[i + voisin[d]] === id) { const e = arete(monde, i, d); if (D[e] > Dmax) Dmax = D[e]; } }
    const seuilD = Dmax / ${f} > R.dGaine ? Dmax / ${f} : R.dGaine, iDs = 1 / seuilD;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], g = usage[i] - absorbe[i] < use0 ? grenierT[i] + pas : 0;`);
  remplacer(ARETE, 'const e = arete(monde, i, d), x = D[e] * iDs;');
}
writeFileSync(fichier, s);
console.log(JSON.stringify({ candidat, seuil, fichier }));
