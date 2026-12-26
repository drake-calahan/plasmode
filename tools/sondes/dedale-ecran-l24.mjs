// PLASMODE v2 — la sonde du lot L2, tâche 4 du J3 (lot-l2-4.md : Le dédale, politique écran ; partie 4 § 8.1, J3-81,
// J3-100), versée au dépôt par les décisions 78 (f) et 86 (j). Pour chaque graine :
//   - écran : la politique écran du Dédale (POLITIQUES_ECRAN_ACTE2.dedale, creerPolitiqueEcran('dedale')) jouée par
//     gestes, par le moteur de `npm run verifier-ecran` (verifierLieux, lieu livré, partieEcranActe2) ; la partie et ses
//     manquements (seuilsPartie) ;
//   - ombre : le Scripté du Dédale joué (jouerScripte) ; à chaque trame lue, la politique écran décide aussi, sur
//     observer(vue, { j2: true }) seul ; les tics où ses commandes diffèrent de celles du Scripté sont comptés (`ecarts`).
//
// Usage : nice -n 19 node tools/sondes/dedale-ecran-l24.mjs [--graines a-b] [--duree t] [--json]
//   (graines 1-10 par défaut ; la durée du lieu par défaut). Une ligne par graine, puis { resume } : graines, gagnées
//   (écran), tics de victoire, médiane, refus « notion fermée », commandes directes, écarts de l'ombre, deplacerCoeur
//   soumis. Les temps sont mesurés sous charge.
import { fileURLToPath } from 'node:url';
import { observer } from '../../src/interface/observer.js';
import { creerPolitiqueEcran } from '../../src/interface/automates/politiques-ecran.js';
import { jouerScripte } from '../automates/scriptes.mjs';
import { verifierLieux } from '../verifier-ecran.mjs';

const mediane = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

/** La partie à l'écran de la graine `graine` (politique écran du Dédale, par gestes). */
export function partieEcran(graine, duree = null) {
  const t0 = Date.now(), v = verifierLieux({ lieux: ['dedale'], graine, duree }), r = v.parties[0];
  return { gagne: r.gagne, ticGagne: r.ticGagne ?? null, soumises: r.soumises, jouees: r.jouees, manques: r.manques, pasCoeur: r.pasCoeur,
    refus: r.refus, directes: r.directes, manquements: v.manquements.filter(m => m.startsWith('dedale')), ms: Date.now() - t0 };
}

/** L'ombre : les décisions de la politique écran sur observer() seul, comparées à celles du Scripté, tic par tic. */
export function ombre(graine, duree = null) {
  const t0 = Date.now(), pe = creerPolitiqueEcran('dedale'), sortie = [], vues = new Map();
  const r = jouerScripte('dedale', { graine, ...(duree === null ? {} : { duree }), options: { envelopper: (vue, tic) => {
    const n = pe.decider(observer(vue, { j2: true }), sortie);
    if (n > 0) vues.set(tic, JSON.stringify(sortie.slice(0, n)));
    return vue;
  } } });
  const vrai = new Map(r.scripte.decisions.map(d => [d.tic, JSON.stringify(d.commandes)]));
  let ecarts = 0;
  for (const t of new Set([...vrai.keys(), ...vues.keys()])) if (vrai.get(t) !== vues.get(t)) ecarts++;
  return { issue: r.issue.etat, ticGagne: r.ticGagne ?? null, decisions: vrai.size, ombre: vues.size, ecarts, ms: Date.now() - t0 };
}

function principal(args) {
  const o = { a: 1, b: 10, duree: null, json: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i];
    if (x === '--json') o.json = true;
    else if (x === '--graines' && /^\d+-\d+$/.test(args[i + 1] ?? '')) { [o.a, o.b] = args[++i].split('-').map(Number); }
    else if (x === '--duree' && /^\d+$/.test(args[i + 1] ?? '')) o.duree = Number(args[++i]);
    else return null;
  }
  if (o.a < 1 || o.b < o.a || (o.duree !== null && o.duree < 1)) return null;
  const lignes = [];
  for (let g = o.a; g <= o.b; g++) {
    const l = { graine: g, ecran: partieEcran(g, o.duree), ombre: ombre(g, o.duree) };
    lignes.push(l);
    if (o.json) console.log(JSON.stringify(l));
    else console.log(`graine ${g} : écran ${l.ecran.gagne ? `gagnée au tic ${l.ecran.ticGagne}` : 'non gagnée'} ; soumises ${JSON.stringify(l.ecran.soumises)} ; manquées ${l.ecran.manques} ; refus ${JSON.stringify(l.ecran.refus)} ; directes ${l.ecran.directes} ; ${l.ecran.ms} ms — ombre ${l.ombre.decisions} décisions, ${l.ombre.ecarts} écart(s), Scripté ${l.ombre.issue} ${l.ombre.ticGagne ?? ''} ; ${l.ombre.ms} ms (sous charge)`);
  }
  const tics = lignes.filter(l => l.ecran.gagne).map(l => l.ecran.ticGagne);
  const resume = { graines: lignes.length, gagnees: tics.length, ticsGagne: lignes.map(l => l.ecran.ticGagne), medianeTic: mediane(tics),
    refusNotion: lignes.reduce((s, l) => s + l.ecran.refus.notion, 0), directes: lignes.reduce((s, l) => s + l.ecran.directes, 0),
    ecartsOmbre: lignes.reduce((s, l) => s + l.ombre.ecarts, 0), deplacerCoeur: lignes.map(l => l.ecran.soumises.deplacerCoeur ?? 0),
    ticsScripte: lignes.map(l => l.ombre.ticGagne), ms: lignes.reduce((s, l) => s + l.ecran.ms + l.ombre.ms, 0) };
  console.log(o.json ? JSON.stringify({ resume }) : `résumé : ${JSON.stringify(resume)}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const c = principal(process.argv.slice(2));
  if (c === null) { console.error('usage : node tools/sondes/dedale-ecran-l24.mjs [--graines a-b] [--duree t] [--json]'); process.exitCode = 2; } else process.exitCode = c;
}
