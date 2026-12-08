// PLASMODE v2 — mesure de J2-02 a, la percée (cahier du jalon 2, § 2.3, J2-02 a ; repli « Contact » du § 2.4 : r0 puis kC
// par pas de 10 %). Scène contact, Morsure du corps 1 dès le tic 0 (morsure [1, morsure2]), b = 0,15, 1 200 tics par
// graine. **Choix** de définition du cahier : x0 est le plus petit x du corps 2 au tic du premier contact (une cellule du
// corps 1 voisine d'une cellule du corps 2) ; la percée est le premier tic où une cellule du corps 1 a x ≥ x0 + 5. La durée
// se compte en pouls (60 tics) du premier contact à la percée ; une graine sans percée en 1 200 tics est comptée à part.
// Seuil du cahier : moyenne dans [5 ; 15] pouls à parois égales ; avec --paroi2 1.5, au moins 1,5 fois celle des parois
// égales. Mesure sans temps (aucun verdict de temps).
//
//   node tools/percee.mjs [--paroi2 1] [--morsure2 0] [--r0 1] [--kC 0.1] [--graines 1-20] [--tics 1200] [--json]
//
// --r0, --kC : les valeurs du repli (REGLAGE_CONTACT de contact.js), celles du cahier par défaut.

import { avancer } from '../src/logique/monde.js';
import { sceneContact } from '../src/logique/scenes.js';
import { REGLAGE_CONTACT, CONTACT } from '../src/logique/contact.js';

function lireArgs(argv) {
  const a = { paroi2: 1, morsure2: 0, r0: CONTACT.r0, kC: CONTACT.kC, force: REGLAGE_CONTACT.force, souche2: 2, graines: '1-20', tics: 1200, json: false };
  for (let k = 0; k < argv.length; k++) {
    const n = argv[k];
    if (n === '--json') { a.json = true; continue; }
    const v = argv[++k];
    if (n === '--paroi2') a.paroi2 = +v; else if (n === '--morsure2') a.morsure2 = +v; else if (n === '--r0') a.r0 = +v;
    else if (n === '--kC') a.kC = +v; else if (n === '--force') a.force = +v; else if (n === '--souche2') a.souche2 = +v; else if (n === '--graines') a.graines = v; else if (n === '--tics') a.tics = +v;
    else throw new RangeError(`percee.mjs : option inconnue ${n}`);
  }
  return a;
}

function graines(texte) {
  if (texte.includes('-')) { const [g0, g1] = texte.split('-').map(Number); const r = []; for (let g = g0; g <= g1; g++) r.push(g); return r; }
  return texte.split(',').map(Number);
}

/** Une partie : { graine, t0, x0, tp, pouls (ou null), mortes1, mortes2 }. */
export function mesurerPercee(graine, { paroi2 = 1, morsure2 = 0, souche2 = 2, tics = 1200 } = {}) {
  const { monde, orgs } = sceneContact({ graine, paroi: [1, paroi2], morsure: [1, morsure2], souche2, bruitLongueur: 0.15 });
  const L = monde.L, [a, b] = orgs;
  const xMin = org => { let v = Infinity; for (let s = 0; s < org.n; s++) v = Math.min(v, org.liste[s] % L); return v; };
  const xMax = org => { let v = -1; for (let s = 0; s < org.n; s++) v = Math.max(v, org.liste[s] % L); return v; };
  const touche = () => {
    for (let s = 0; s < a.n; s++) { const i = a.liste[s]; for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === b.id) return true; }
    return false;
  };
  let t0 = -1, x0 = 0, tp = -1;
  while (monde.tic < tics) {
    avancer(monde); monde.evenements.length = 0;
    if (t0 < 0 && touche()) { t0 = monde.tic; x0 = xMin(b); }
    if (t0 >= 0 && xMax(a) >= x0 + 5) { tp = monde.tic; break; }
  }
  return { graine, t0, x0, tp, pouls: tp >= 0 ? (tp - t0) / 60 : null, mortes1: a.etatJ2.contact.mortes, mortes2: b.etatJ2.contact.mortes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = lireArgs(process.argv.slice(2));
  REGLAGE_CONTACT.r0 = args.r0; REGLAGE_CONTACT.kC = args.kC; REGLAGE_CONTACT.force = args.force;
  const res = graines(args.graines).map(g => mesurerPercee(g, args));
  if (args.json) for (const r of res) console.log(JSON.stringify(r));
  const p = res.filter(r => r.pouls !== null), moy = p.length ? p.reduce((s, r) => s + r.pouls, 0) / p.length : null;
  console.log(JSON.stringify({ paroi2: args.paroi2, morsure2: args.morsure2, souche2: args.souche2, force: args.force, r0: args.r0, kC: args.kC, parties: res.length, percees: p.length,
    moyennePouls: moy === null ? null : Math.round(moy * 100) / 100, sansContact: res.filter(r => r.t0 < 0).length }));
}
