// PLASMODE v2 — la sonde du lot L3, tâche 4 du J3 (lot-l3-4.md : Carmin, politique écran ; partie 4 § 8.1, J3-81, J3-90,
// J3-100), versée au dépôt par les décisions 78 (f) et 86 (j). Carmin n'est pas livré (lot-l3-3.md) : `npm run
// verifier-ecran` ne le joue pas ; la sonde le pose livré, comme les essais de l'outil. Pour chaque graine :
//   - écran : la politique écran de Carmin (POLITIQUES_ECRAN_ACTE2.carmin, creerPolitiqueEcran('carmin')) jouée par
//     gestes, par le moteur de `npm run verifier-ecran` (verifierLieux, lieu posé livré, partieEcranActe2) ; la partie, ses
//     commandes soumises et jouées, ses décisions manquées par type, et ses manquements (seuilsPartie) ;
//   - ombre : le Scripté de Carmin joué (jouerScripte, la fin du lieu + 10 tics) ; à chaque trame lue, la politique écran
//     décide aussi, sur observer(vue, { j2: true }) seul ; les tics où ses commandes diffèrent de celles du Scripté sont
//     comptés (`ecarts`). `--options` : les options du Scripté et de la politique (JSON ; défaut : aucune).
//
// Usage : nice -n 19 node tools/sondes/carmin-ecran-l34.mjs [--graines a-b] [--duree t] [--options json] [--json]
//   (graines 1-10 par défaut ; la durée du lieu par défaut). Une ligne par graine, puis { resume } : graines, gagnées
//   (écran), refus « notion fermée », commandes directes, manquées par type, écarts de l'ombre, issues du Scripté. Les
//   temps sont mesurés sous charge.
import { fileURLToPath } from 'node:url';
import { observer } from '../../src/interface/observer.js';
import { creerPolitiqueEcran } from '../../src/interface/automates/politiques-ecran.js';
import { jouerScripte } from '../automates/scriptes.mjs';
import { verifierLieux } from '../verifier-ecran.mjs';
import { lireLieuActe2 } from '../arene-acte2.mjs';

/** La partie à l'écran de la graine `graine` (politique écran de Carmin, par gestes ; Carmin posé livré). */
export function partieEcran(graine, duree = null, options = {}) {
  const t0 = Date.now();
  const v = verifierLieux({ lieux: ['carmin'], livre: () => true, graine, duree,
    politiques: { carmin: () => { const p = creerPolitiqueEcran('carmin', options); return (o, sortie) => p.decider(o, sortie); } } });
  const r = v.parties[0];
  return { gagne: r.gagne, ticGagne: r.ticGagne ?? null, issue: r.issue, avancement: r.avancement, soumises: r.soumises, jouees: r.jouees,
    manques: r.manques, manquesTypes: r.manquesTypes, refus: r.refus, directes: r.directes, manquements: v.manquements.filter(m => m.startsWith('carmin')),
    ms: Date.now() - t0 };
}

/** L'ombre : les décisions de la politique écran sur observer() seul, comparées à celles du Scripté, tic par tic. */
export function ombre(graine, duree = null, options = {}) {
  const t0 = Date.now(), pe = creerPolitiqueEcran('carmin', options), sortie = [], vues = new Map();
  const d = duree ?? (lireLieuActe2('carmin').fin ?? 7200) + 10;
  const r = jouerScripte('carmin', { graine, duree: d, options: { ...options, envelopper: (vue, tic) => {
    const n = pe.decider(observer(vue, { j2: true }), sortie);
    if (n > 0) vues.set(tic, JSON.stringify(sortie.slice(0, n)));
    return vue;
  } } });
  const vrai = new Map(r.scripte.decisions.map(x => [x.tic, JSON.stringify(x.commandes)]));
  const ecarts = [...new Set([...vrai.keys(), ...vues.keys()])].filter(t => vrai.get(t) !== vues.get(t)).sort((a, b) => a - b);
  return { issue: r.issue.etat, cause: r.issue.cause ?? null, tic: r.issue.tic ?? null, decisions: vrai.size, ombre: vues.size, ecarts: ecarts.length,
    premierEcart: ecarts.length ? ecarts[0] : null, ms: Date.now() - t0 };
}

function principal(args) {
  const o = { a: 1, b: 10, duree: null, options: {}, json: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i];
    if (x === '--json') o.json = true;
    else if (x === '--graines' && /^\d+-\d+$/.test(args[i + 1] ?? '')) { [o.a, o.b] = args[++i].split('-').map(Number); }
    else if (x === '--duree' && /^\d+$/.test(args[i + 1] ?? '')) o.duree = Number(args[++i]);
    else if (x === '--options' && args[i + 1] !== undefined) { try { o.options = JSON.parse(args[++i]); } catch { return null; } }
    else return null;
  }
  if (o.a < 1 || o.b < o.a || (o.duree !== null && o.duree < 1) || o.options === null || typeof o.options !== 'object') return null;
  const lignes = [];
  for (let g = o.a; g <= o.b; g++) {
    const l = { graine: g, ecran: partieEcran(g, o.duree, o.options), ombre: ombre(g, o.duree, o.options) };
    lignes.push(l);
    if (o.json) console.log(JSON.stringify(l));
    else console.log(`graine ${g} : écran ${l.ecran.gagne ? `gagnée au tic ${l.ecran.ticGagne}` : `${l.ecran.issue.etat} (${l.ecran.issue.cause}, tic ${l.ecran.issue.tic}, avancement ${l.ecran.avancement})`} ; soumises ${JSON.stringify(l.ecran.soumises)} ; jouées ${JSON.stringify(l.ecran.jouees)} ; manquées ${JSON.stringify(l.ecran.manquesTypes)} ; refus ${JSON.stringify(l.ecran.refus)} ; directes ${l.ecran.directes} ; ${l.ecran.ms} ms — ombre ${l.ombre.decisions} décisions, ${l.ombre.ecarts} écart(s), Scripté ${l.ombre.issue} (${l.ombre.cause}, tic ${l.ombre.tic}) ; ${l.ombre.ms} ms (sous charge)`);
  }
  const manquesTypes = {};
  for (const l of lignes) for (const [t, n] of Object.entries(l.ecran.manquesTypes)) manquesTypes[t] = (manquesTypes[t] ?? 0) + n;
  const resume = { graines: lignes.length, options: o.options, gagnees: lignes.filter(l => l.ecran.gagne).length,
    refusNotion: lignes.reduce((s, l) => s + l.ecran.refus.notion, 0), directes: lignes.reduce((s, l) => s + l.ecran.directes, 0), manquesTypes,
    retenue: lignes.map(l => l.ecran.soumises.retenue ?? 0), seuilsTenus: lignes.filter(l => l.ecran.manquements.length === 0).length,
    ecartsOmbre: lignes.reduce((s, l) => s + l.ombre.ecarts, 0), decisionsOmbre: lignes.map(l => l.ombre.decisions),
    issuesScripte: lignes.map(l => l.ombre.issue), ms: lignes.reduce((s, l) => s + l.ecran.ms + l.ombre.ms, 0) };
  console.log(o.json ? JSON.stringify({ resume }) : `résumé : ${JSON.stringify(resume)}`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const c = principal(process.argv.slice(2));
  if (c === null) { console.error('usage : node tools/sondes/carmin-ecran-l34.mjs [--graines a-b] [--duree t] [--options json] [--json]'); process.exitCode = 2; } else process.exitCode = c;
}
