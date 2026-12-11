// Lot P0, décision 6 : J2-38 (Scripté, graines 1 à 10, quatre lieux de l'acte I) et empreintes des parties, sur la copie
// du dépôt donnée en argument. Pour chaque partie : tic de victoire, issue, et toutes les 60 tics l'empreinte complète
// (empreinteMonde) et l'empreinte sans les paramètres des organismes (org.P remplacé par {} le temps du calcul).
// Usage : node tools/plafond-empreintes.mjs <racine> > sortie.jsonl
//         node tools/plafond-empreintes.mjs --comparer <avant.jsonl> <apres.jsonl>   (parties gagnées, tics, empreintes égales)
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
if (process.argv[2] === '--comparer') {
  const lire = f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const a = lire(process.argv[3]), b = lire(process.argv[4]);
  let gagnees = 0, ticsEgaux = 0, sansEgales = 0, points = 0, completesEgales = 0;
  a.forEach((x, i) => {
    const y = b[i];
    if (x.issue === 'gagne' && y.issue === 'gagne') gagnees++;
    if (x.ticGagne === y.ticGagne) ticsEgaux++;
    if (JSON.stringify(x.sans) === JSON.stringify(y.sans) && x.finSans === y.finSans) sansEgales++;
    points += x.complete.length;
    x.complete.forEach((c, k) => { if (c === y.complete[k]) completesEgales++; });
  });
  console.log(JSON.stringify({ parties: a.length, gagneesDesDeuxCotes: gagnees, ticsEgaux, empreintesSansPEgales: sansEgales, points, pointsEmpreinteCompleteEgale: completesEgales }));
  process.exit(0);
}
const racine = process.argv[2];
const imp = p => import(pathToFileURL(`${racine}/${p}`).href);
const { jouerScripte, SCRIPTES } = await imp('tools/automates/scriptes.mjs');
const { empreinteMonde } = await imp('src/logique/monde.js');
const { mondeDe } = await imp('src/jeu/partie.js');
const sansP = monde => {
  const gardes = monde.organismes.map(o => o && o.P);
  for (let id = 1; id < monde.organismes.length; id++) monde.organismes[id].P = {};
  try { return empreinteMonde(monde); } finally { for (let id = 1; id < monde.organismes.length; id++) monde.organismes[id].P = gardes[id]; }
};
for (const nom of SCRIPTES) for (let graine = 1; graine <= 10; graine++) {
  const complete = [], sans = [];
  const r = jouerScripte(nom, { graine, suivre: (P, ev, t) => { if (t % 60 === 59) { const m = mondeDe(P); complete.push(empreinteMonde(m)); sans.push(sansP(m)); } } });
  const m = r.monde;
  console.log(JSON.stringify({ lieu: nom, graine, ticGagne: r.ticGagne, issue: r.issue.etat, ticFin: m.tic, complete, sans, finComplete: empreinteMonde(m), finSans: sansP(m) }));
}
