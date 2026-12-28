// PLASMODE v2 — lot T3-3, 2 (décision 245 b) : la carte de fin du Dédale dit-elle vrai, et son geste fait-il gagner ? (docs/v2/s1/lot-t3-3.md)
//
//   nice -n 19 node tools/sondes/fin-t33.mjs <a-b> [--joueurs route,tard,...] [--garde forte|faible|puis] [--duree n]
//   node tools/sondes/fin-t33.mjs --resume <relevé.jsonl>
//
// « La route » (tools/automates/la-route.mjs), et la même qui se trompe d'une façon, jouent le lieu livré ; l'écran est relu à chaque trame, et la carte de fin écrite comme la page l'écrit. Une ligne par partie :
// joueur, garde, graine, etat, cause, tic ; `lignes`, ce que dit la carte ; `manque` (cequiManque) et `allures` (deuxAllures) ; et `vrai`, lu dans la partie : ordre (le tic du premier ordre reçu, − 1), sans, attend
// (secondes sans ordre, et à attendre son corps), pas (tous ceux du premier cœur ; changer de morceau n'en est pas un), avant et apres (de part et d'autre du tic où la carte voit l'allure changer, par pouls), reste (à la fin, à pied), garde (le tic où elle est devenue Forte), faim (les secondes à la fin sans aucun flocon tenu, d'après la règle ; `tue`, ce que la carte en dit : cequiTue).
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { mondeDe } from '../../src/jeu/partie.js';
import { coeurAttend, coeurDeDepart } from '../../src/logique/coeur.js';
import { REGLAGES } from '../../src/logique/parametres.js';
import { floconsTenus } from './relier-s1.mjs';
import { longueursSortie } from '../../src/logique/lieux/objectifs-acte2.js';
import { creerSortie } from '../../src/interface/reperes.js';
import { gardeForte } from '../../src/interface/hud.js';
import { cequiManque, cequiTue, creerCompteDedale, deuxAllures } from '../../src/interface/compte-dedale.js';
import { carteFinLieuModele } from '../../src/interface/ecran-j2.js';
import { rangLieu } from '../../src/interface/textes/campagne.js';
import { creerLaRoute } from '../automates/la-route.mjs';
import { lieuDedale } from '../verif-dedale.mjs';
import { partieEcranActe2 } from '../verifier-ecran.mjs';

const SUR = o => ({ ...o, coeur: o.coeur === null ? null : { ...o.coeur, ordre: 1 } }), SANS_APPEL = o => ({ ...o, jetons: { ...o.jetons, libres: 0 } });
/** Les joueurs : `voit(o)`, ce que « la route » croit voir : son cœur déjà parti (elle ne l'envoie pas), aucun Appel libre (elle ne pose pas de Route, ou pas avant un tic), ou son ordre jamais reçu (elle ne l'envoie plus que dans son corps). */
const GARDES = Object.freeze({ forte: { garde: REGLAGES.garde[0] }, faible: { garde: REGLAGES.garde[2] }, puis: { garde: REGLAGES.garde[0], auBout: true } });   // `puis` : Forte une fois son bras à la sortie
export const JOUEURS = Object.freeze({
  route: {}, attendre: { voit: SUR }, tard: { voit: o => (o.tic < 4800 ? SUR(o) : o) }, sansRoute: { voit: SANS_APPEL }, ...Object.fromEntries([1200, 1800, 2400, 3000, 4200].map(t => [`route${t}`, { voit: o => (o.tic < t ? SANS_APPEL(o) : o) }])),
  corps: { regard: 120, voit: o => ({ ...o, coeur: o.coeur === null ? null : { ...o.coeur, ordre: 0 } }) },
});

/** Une partie du joueur `joueur` : sa ligne. */
export function jouer(graine, joueur, { garde = null, duree = null } = {}) {
  const lieu = lieuDedale(), S = creerSortie(lieu.objectif.zone), C = creerCompteDedale(), J = JOUEURS[joueur], route = creerLaRoute({ regard: J.regard ?? 60, ...(garde === null ? {} : GARDES[garde]) }), tics = [];
  const vrai = { ordre: -1, sans: 0, attend: 0, pas: 0, avant: null, apres: null, reste: null, garde: -1, faim: 0 }; let P = null, pic = 0, coeurs = 0, mange = 0;
  const p = partieEcranActe2({ source: lieu, graine, duree, decider: (o, sortie) => route(J.voit ? J.voit(o) : o, sortie),
    suivre(Q, ev) {
      P = Q; const m = mondeDe(Q), o = m.organismes[1], H = o ? coeurDeDepart(o) : null; for (const e of ev) if (e.type === 'coeurDeplace' && e.org === 1 && (e.coeur ?? 0) === 0 && e.cause !== 'morceau') tics.push(m.tic);
      if (o) { pic = Math.max(pic, o.n); coeurs = o.etat.coeurs.length; if (vrai.garde < 0 && Math.abs(o.P.phiCoeur[0] - REGLAGES.garde[0]) < 1e-9) vrai.garde = m.tic; }
      if (H && m.tic % 10 === 0 && floconsTenus(m, o).length > 0) mange = m.tic;
      if (H) { if (H.deplacement.actif === 0) vrai.sans += 0.1; else { if (vrai.ordre < 0) vrai.ordre = m.tic; if (coeurAttend(m, o, H)) vrai.attend += 0.1; } }
    },
    suivreTrame(vue) { C.trame(vue, S.lire(vue), gardeForte(vue)); } });
  const m = mondeDe(P), o = m.organismes[1], H = o ? coeurDeDepart(o) : null, etat = p.gagne ? 'gagne' : p.issue.etat, cause = p.gagne ? 'objectif' : p.issue.cause, tic = p.ticGagne ?? p.issue.tic, d = deuxAllures(C);
  vrai.pas = tics.length; if (H) { const q = longueursSortie(m, lieu.objectif.zone)[H.cellule]; vrai.reste = Number.isFinite(q) ? q : -1; }
  if (d !== null && d.a >= 0) { const n = tics.filter(t => t <= d.a).length; vrai.avant = arrondi(60 * n / (d.a - C.compte.ordre)); vrai.apres = arrondi(60 * (tics.length - n) / (tic - d.a)); }
  vrai.faim = arrondi((tic - mange) / 10); vrai.sans = arrondi(vrai.sans); vrai.attend = arrondi(vrai.attend);
  const { lignes } = carteFinLieuModele({ rang: rangLieu('dedale'), cause, tic, pic, coeurs, dedale: C });
  return { joueur, garde, graine, etat, cause, tic, lignes: lignes.slice(3).map(l => l.replaceAll('\u00a0', ' ')), manque: etat === 'gagne' ? null : cequiManque(C.compte), tue: cause === 'plusDeCoeur' ? cequiTue(C.compte) : null, allures: d, compte: { ...C.compte }, vrai };
}
const arrondi = x => Math.round(x * 100) / 100;

/** Par joueur et par garde : parties, gagnées, ce qui a manqué ; et ce que la carte dit, contre la partie : l'avance, l'ordre, les secondes, les pas et les deux allures à 10 % près ou un dixième de pas par pouls. */
export function resumer(L) {
  const R = {}, pres = (a, b, e) => Math.abs(a - b) <= e;
  for (const l of L) {
    const r = (R[`${l.joueur}${l.garde ? ` ${l.garde}` : ''}`] ??= { parties: 0, gagnees: 0, manques: {}, tues: {}, dits: 0, faux: [] }); r.parties++; r.gagnees += l.etat === 'gagne'; if (l.manque !== null) r.manques[l.manque] = (r.manques[l.manque] ?? 0) + 1; if (l.tue !== null) r.tues[l.tue || 'pas su'] = (r.tues[l.tue || 'pas su'] ?? 0) + 1;
    const c = l.compte, v = l.vrai, d = l.allures, F = []; r.dits++;
    if (!pres(c.tic, l.tic, 2)) F.push('tic'); if (!pres(c.ordre, v.ordre, 3)) F.push('ordre'); if (!pres(c.sans / 10, v.sans, 3)) F.push('sans'); if (!pres(c.attend / 10 + c.coupe / 10, v.attend, 10)) F.push('attend'); if (!pres(c.total, v.pas, 2)) F.push('pas');
    if (l.tue === 'faim' && !pres((c.tic - c.faimDe) / 10, v.faim, 12)) F.push('faim');
    if (d !== null && d.a >= 0) { if (!pres(d.avant, v.avant, 0.1 + 0.1 * v.avant)) F.push('avant'); if (!pres(d.apres, v.apres, 0.1 + 0.1 * v.apres)) F.push('apres'); if (d.par === 'garde' && !pres(d.quand, v.garde, 60)) F.push('garde'); }
    if (F.length > 0) r.faux.push([l.graine, ...F]);
  }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--resume' && process.argv[3]) { console.log(JSON.stringify(resumer(readFileSync(process.argv[3], 'utf8').trim().split('\n').map(l => JSON.parse(l))), null, 1)); process.exit(0); }
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), joueurs = (opt('--joueurs') ?? 'route').split(','), garde = opt('--garde');
  if (g === null || joueurs.some(x => !Object.hasOwn(JOUEURS, x)) || !(garde === null || Object.hasOwn(GARDES, garde))) { console.error('usage : node tools/sondes/fin-t33.mjs <a-b> [--joueurs route,attendre,tard,sansRoute,route1200,...,corps] [--garde forte|faible|puis] [--duree n] | --resume <relevé.jsonl>'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const j of joueurs) console.log(JSON.stringify(jouer(k, j, { garde, duree: opt('--duree') === null ? null : Number(opt('--duree')) })));
}
