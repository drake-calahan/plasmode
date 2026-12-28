// PLASMODE v2 — lot T3-3, 3 (décision 242 c) : quand l'écran propose [× 4], reste-t-il assez de calme pour que cela serve, et que rompt-il ? (docs/v2/s1/lot-t3-3.md)
//
//   nice -n 19 node tools/sondes/calme-t33.mjs <lieu> <a-b> [--duree n]     lieu : detour, contact, lampe, carmin, dedale
//   node tools/sondes/calme-t33.mjs --resume <relevé.jsonl>
//
// Un joueur qui ne lit que l'écran joue le lieu livré : « la route » au Dédale, le plan `vivres` à Premier contact, la politique d'écran ailleurs. À chaque trame, ce que l'écran dit (le carnet et ses annonces, les bulles,
// les propositions) et le calme (src/interface/calme.js), lus comme la page les lit, à × 1. Une ligne par partie : lieu, graine, tic (sa durée), `suites` : [le tic où [× 4] se propose, les tics de calme qui restent, ce qui
// les rompt]. Le résumé : la part du temps passée au calme, les suites, leur durée médiane, et ce qui les rompt.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { creerCalme } from '../../src/interface/calme.js';
import { avecAnnonces, creerCarnetActe1, creerCarnetActe2 } from '../../src/interface/carnet.js';
import { avecAttente, ligneDuBas } from '../../src/interface/ligne-bas.js';
import { creerPropositions } from '../../src/interface/propositions.js';
import { creerRencontres } from '../../src/interface/rencontres.js';
import { creerRessenti, direRessenti } from '../../src/interface/ressenti.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { creerLaRoute } from '../automates/la-route.mjs';
import { creerPolitiqueEcran } from '../../src/interface/automates/politiques-ecran.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { REGLAGES } from '../../src/logique/parametres.js';
import { lieuDedale } from '../verif-dedale.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const REPOS = Object.freeze({ feuille: null, question: null, loupe: null, ruban: null, lecture: null, pause: false, fantome: null, pioche: null, arme: null, lame: false });
export const LIEUX = Object.freeze(['detour', 'contact', 'lampe', 'carmin', 'dedale']);

/** Ce que dit l'écran et le calme, trame par trame ; `suites` rempli par `voir(vue)`. */
export function suivreCalme(nom, lieu) {
  const notions = [...(lieu.notions ?? []), ...(lieu.aides ?? [])], acte2 = nom === 'carmin' || nom === 'dedale', C = creerCalme(), suites = [];
  const carnet = avecAttente(avecAnnonces((acte2 ? creerCarnetActe2 : creerCarnetActe1)({ lieu: nom }))), ressenti = creerRessenti(), rencontres = creerRencontres({ vues: 0, lieu: nom, notions }), propositions = creerPropositions({ notions });
  const ctx = { etat: REPOS, rencontre: false, carte: false, echelle: 24 }; let ouverte = null, tic = 0;
  return { suites, fin() { if (ouverte !== null) { suites.push([ouverte, tic - ouverte, 'fin']); ouverte = null; } return tic; },
    voir(vue) {
      const t = vue.tic / 10; tic = vue.tic; carnet.trame(vue, t, REPOS); direRessenti(ressenti, vue, carnet, t); carnet.avancer(t);
      rencontres.trame(vue, t, REPOS, ressenti.modele.arrets); ctx.rencontre = rencontres.montree(); propositions.trame(vue, t, ctx); propositions.avancer(t, ctx); rencontres.avancer(t, propositions.proposition() !== null);
      const bulle = propositions.proposition() ?? rencontres.bulle(), ligne = ligneDuBas(carnet, bulle, t), dit = bulle?.id ?? ligne?.id ?? null, calme = C.trame(vue, dit !== null, false, ressenti.modele.arrets.length);
      if (calme && ouverte === null) ouverte = vue.tic; else if (!calme && ouverte !== null) { suites.push([ouverte, vue.tic - ouverte, C.cause() === 'dit' ? `dit ${dit}` : C.cause()]); ouverte = null; }
    } };
}

export function jouer(nom, graine, { duree = null } = {}) {
  const lieu = nom === 'dedale' ? lieuDedale() : lireLieu(nom), S = suivreCalme(nom, lieu); let etat = null;
  if (nom === 'dedale') { const r = creerLaRoute({ regard: 60, garde: REGLAGES.garde[0], auBout: true }); etat = partieEcranActe2({ source: lieu, graine, duree, decider: (o, s) => r(o, s), suivreTrame: S.voir }).issue.etat; }
  else if (nom === 'carmin') { const p = creerPolitiqueEcran('carmin'); etat = partieEcranActe2({ source: lieu, graine, duree, decider: (o, s) => p.decider(o, s), suivreTrame: S.voir }).issue.etat; }
  else etat = partieEcranJ2(nom, graine, { duree, voir: S.voir, ...(nom === 'contact' ? { decider: joueurDePlan('vivres') } : {}) }).issue.etat;
  return { lieu: nom, graine, etat, tic: S.fin(), suites: S.suites };
}
export function resumer(L) {
  const R = {}, med = l => { const t = [...l].sort((a, b) => a - b); return t.length ? t[t.length >> 1] : null; };
  for (const l of L) { const r = (R[l.lieu] ??= { parties: 0, tics: 0, calme: 0, durees: [], rompt: {} }); r.parties++; r.tics += l.tic; for (const [, d, c] of l.suites) { r.calme += d; r.durees.push(d); r.rompt[c] = (r.rompt[c] ?? 0) + 1; } }
  for (const r of Object.values(R)) { const d = r.durees; r.part = Math.round(100 * r.calme / r.tics) / 100; r.parPartie = Math.round(10 * d.length / r.parties) / 10; r.mediane = med(d); r.courtes = d.filter(x => x < 100).length; r.suites = d.length; delete r.durees; r.rompt = Object.fromEntries(Object.entries(r.rompt).sort((a, b) => b[1] - a[1])); }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--resume' && process.argv[3]) { console.log(JSON.stringify(resumer(readFileSync(process.argv[3], 'utf8').trim().split('\n').map(l => JSON.parse(l))), null, 1)); process.exit(0); }
  const A = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(A[1] ?? ''), k = A.indexOf('--duree'), duree = k < 0 ? null : Number(A[k + 1]);
  if (!LIEUX.includes(A[0]) || g === null || !(duree === null || duree > 0)) { console.error('usage : node tools/sondes/calme-t33.mjs <detour|contact|lampe|carmin|dedale> <a-b> [--duree n] | --resume <relevé.jsonl>'); process.exit(2); }
  for (let q = Number(g[1]); q <= Number(g[2]); q++) console.log(JSON.stringify(jouer(A[0], q, { duree })));
}
