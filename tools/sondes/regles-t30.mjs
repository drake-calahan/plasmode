// PLASMODE v2 — lot T3-0 (b), décision 229 b du J3, bornée au Dédale par la décision 230 (docs/v2/s1/lot-t3-0.md ; sa fumée : tests/sondes-t30.test.mjs) : les règles de Premier contact qui
// ne jouent pas au Dédale, une par une, puis toutes. Les données changent ici, en mémoire : jamais dans les fichiers du jeu.
//
//   nice -n 19 node tools/sondes/regles-t30.mjs <a-b> [--regles base,service,…] [--joueurs scripte,route,expert,ecran] [--duree n]
//
// Une ligne par partie :
//   etat, cause, tic, avancement   l'issue du lieu, sa cause, son tic, et ce qui était fait de la sortie ;
//   nees, seules, odeur     les cellules nées ; celles qu'aucun ordre n'attirait (la pointe mère n'était pas dirigée) ; parmi elles, celles nées hors d'un flocon ;
//   pas                     les pas du cœur de départ, par cause : commande, faim, refuge, morceau ;
//   faim, faimPayable       les fins de pouls où il a faim (3 pouls) ; parmi elles, celles où son trésor porte 2 S ou plus ;
//   ordres                  les ordres du cœur, comptés à leur fin : arrives, perdus (la cible est sortie du corps ou en est coupée : rien ne le dit), et cours (encore là à la fin) ;
//   refus, sansPhrase       les commandes refusées ; celles pour qui l'écran n'a pas de phrase à lui (« Refus : … ») ;
//   appels, immobiles       les Appels posés ; ceux qui ont passé une minute sans approcher de leur cible ; immobileS, les secondes d'après cette minute, en tout.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, etatPartie, evenements, mondeDe } from '../../src/jeu/partie.js';
import { creerExpert } from '../../src/jeu/automates/expert.js';
import { coeurDeDepart } from '../../src/logique/coeur.js';
import { creerDistances, PAS } from '../../src/logique/distances.js';
import { goal } from '../../src/logique/lieux/objectifs.js';
import { texteRefus } from '../../src/interface/textes/ressenti.js';
import { COMMANDES } from '../../src/logique/commandes.js';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { lieuDedale, scripteDedale } from '../verif-dedale.mjs';
import { partieEcranActe2, POLITIQUES_ECRAN_ACTE2 } from '../verifier-ecran.mjs';

const service = d => { d.service = 'relatif'; }, notion = n => d => { d.notions.push(n); };
const usure = d => { service(d); d.usure = 300; }, appelDroit = d => { service(d); d.appelDroit = 1; }, curiosite = d => { d.curiositeDepart = 0; };
const priorite = d => { service(d); notion('priorite')(d); }, tenir = d => { d.aides.push('tenir'); d.ordres.splice(2, 0, 'tenir'); }, tresor = d => { d.tresorMinJoueur = 5; };
/** Les règles : ce qu'elles changent aux données du lieu. `usure`, `appelDroit` et « d'abord » ne valent que sous le service relatif : elles le portent. */
export const REGLES = Object.freeze({
  base: () => {}, service, usure, appelDroit, curiosite,
  fermee: d => { d.notions = d.notions.filter(n => n !== 'curiosite'); },   // Premier contact : sans la notion, le corps ne pousse seul que sur un flocon
  tresor, priorite, tenir,
  toutes: d => { usure(d); appelDroit(d); curiosite(d); tresor(d); priorite(d); tenir(d); },
});
/** Les joueurs : le Scripté du lieu, le même par une Route, l'Expert, et la politique à l'écran, par gestes. */
export const JOUEURS = Object.freeze(['scripte', 'route', 'expert', 'ecran']);
/** Une minute sans approcher : l'Appel est immobile. */
export const MINUTE = 600;

/** Le compteur d'une partie `P` : `voir(evenements)` après chaque tic, `rendre()` à la fin. */
export function compter(P) {
  const m = mondeDe(P), calc = creerDistances(m.L, m.H), murs = Uint8Array.from(m.mur, v => (v !== 0 ? 1 : 0)), cible = new Int32Array(1), suivis = new Map();
  const r = { nees: 0, seules: 0, odeur: 0, pas: { commande: 0, faim: 0, refuge: 0, morceau: 0 }, faim: 0, faimPayable: 0, pouls: 0, ordres: { arrives: 0, perdus: 0, cours: 0 }, refus: 0, sansPhrase: 0, appels: 0, immobiles: 0, immobileS: 0 };
  let ordre = null;
  const proche = (org, de) => { let d = Infinity; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (m.tDelie[i] < 0 && de[i] < d) d = de[i]; } return d; };
  function voir(ev) {
    const org = m.organismes[1]; if (!org) return;
    for (const e of ev) {
      if (e.type === 'coeurDeplace' && e.org === 1 && e.coeur === 0) r.pas[e.cause]++;
      else if (e.type === 'refus' && e.org === 1) { r.refus++; if (texteRefus(COMMANDES[e.commande] ?? 7, e.code).startsWith('Refus')) r.sansPhrase++; }
    }
    // (une cellule née à ce tic : sa mère est derrière elle, et la pointe disait si une épingle l'attirait)
    for (let a = 0; a < org.n; a++) {
      const j = org.liste[a]; if (m.ne[j] !== m.tic - 1) continue;
      r.nees++; if (m.dirige[j - m.voisin[m.dir[j]]] === 0) { r.seules++; if (m.gisement[j] === 0) r.odeur++; }
    }
    const H = coeurDeDepart(org), D = H?.deplacement;
    // (l'ordre du tic d'avant n'est plus : arrivé si le cœur est sur sa cible ; un ordre neuf qui le remplace ne compte pas pour une fin)
    if (ordre !== null && (!D || D.actif === 0)) { if (H && H.cellule === ordre) r.ordres.arrives++; else r.ordres.perdus++; }
    ordre = D && D.actif !== 0 ? D.y * m.L + D.x : null;
    if (m.tic % 60 === 0) { r.pouls++; if (H && H.faim >= 3) { r.faim++; if (H.tresor[0] >= 2) r.faimPayable++; } }
    if (m.tic % 10 !== 0) return;
    for (const e of org.etat.intentions) {
      if (e.type !== 1 && e.type !== 2) continue;
      const c = e.y * m.L + e.x; let s = suivis.get(e.n);
      if (s === undefined) { s = { c: -1, d: Infinity, t: m.tic, long: false }; suivis.set(e.n, s); r.appels++; }
      if (s.c !== c) { cible[0] = c; calc.calculer(murs, cible, 1); s.de = Int32Array.from(calc.de); s.c = c; s.d = Infinity; }
      const d = proche(org, s.de);
      if (d < s.d) { s.d = d; s.t = m.tic; } else if (m.tic - s.t >= MINUTE) { if (!s.long) { s.long = true; r.immobiles++; } r.immobileS++; }
    }
    for (const n of suivis.keys()) if (!org.etat.intentions.some(e => e.n === n)) suivis.delete(n);
  }
  return { voir, rendre() { if (ordre !== null) r.ordres.cours++; return r; } };
}

/** Le lieu sous la règle `regle`. */
export function lieuDe(regle) { const d = structuredClone(lieuDedale()); d.aides ??= []; sansF(d); REGLES[regle](d); return d; }
/** (Lot T3-1) Les données du lieu, sans ce que la décision 230 f y a mis depuis : la base de ces mesures reste celle d'avant. */
export function sansF(d) { delete d.service; delete d.usure; delete d.usureMorsure; delete d.appelDroit; d.curiositeDepart = 1; for (const c of ['notions', 'aides', 'ordres']) d[c] = (d[c] ?? []).filter(n => n !== 'priorite' && n !== 'tenir'); }

/** Une partie du Dédale : sa ligne. */
export function jouer(joueur, regle, graine, { duree = null } = {}) {
  const lieu = lieuDe(regle), t0 = Date.now(); let compte = null, etat, cause, tic, avancement;
  if (joueur === 'ecran') {
    const p = partieEcranActe2({ source: lieu, graine, decider: POLITIQUES_ECRAN_ACTE2.dedale({ graine, lieu: 'dedale' }), duree, suivre: (P, ev) => { compte ??= compter(P); compte.voir(ev); } });
    etat = p.gagne ? 'gagne' : p.issue.etat; cause = p.issue.cause; tic = p.ticGagne ?? p.issue.tic; avancement = p.avancement;
  } else {
    const A = joueur === 'expert' ? creerExpert(1, { horizon: 10 }) : scripteDedale(joueur === 'route' ? { route: true } : {}), P = creerPartie(lieu, { graine }), m = mondeDe(P);
    compte = compter(P); evenements(P); if (A.avant) A.avant(P);
    for (let t = 0; t < (duree ?? lieu.fin + 10); t++) {
      if (avancerPartie(P, 1) === 0) break;
      const ev = evenements(P); compte.voir(ev); if (A.apres) A.apres(P, ev);
      prendrePiochePassable(P); if (etatPartie(P).etat !== 'enCours') break;
    }
    etat = etatPartie(P).etat; cause = etatPartie(P).cause ?? null; tic = m.etat.lieu.issue.tic ?? null; avancement = goal(m, 1).avancement;
  }
  return { joueur, regle, graine, etat, cause, tic, avancement: Math.round(1000 * (avancement ?? 0)) / 1000, ...compte.rendre(), ms: Date.now() - t0 };
}

const mediane = v => { const s = v.filter(x => x !== null).sort((a, b) => a - b); return s.length === 0 ? null : s[s.length >> 1]; };
/** Le p d'un signe : `plus` et `moins` paires qui changent. */
export function pSigne(plus, moins) { const n = plus + moins; if (n === 0) return 1; let c = 1, s = 0; const k = Math.min(plus, moins); for (let i = 0; i <= k; i++) { s += c; c = c * (n - i) / (i + 1); } return Math.min(1, 2 * s / 2 ** n); }
/** Les résumés, un par joueur et par règle, contre la base du même joueur, par graines communes. */
export function resumer(L) {
  const R = [];
  for (const j of JOUEURS) for (const g of Object.keys(REGLES)) {
    const l = L.filter(x => x.joueur === j && x.regle === g); if (l.length === 0) continue;
    const base = new Map(L.filter(x => x.joueur === j && x.regle === 'base').map(x => [x.graine, x])), P = l.filter(x => base.has(x.graine)), somme = f => l.reduce((s, x) => s + f(x), 0), moyen = f => Math.round(10 * somme(f) / l.length) / 10;
    const plus = P.filter(x => x.etat === 'gagne' && base.get(x.graine).etat !== 'gagne').length, moins = P.filter(x => x.etat !== 'gagne' && base.get(x.graine).etat === 'gagne').length;
    R.push({ joueur: j, regle: g, parties: l.length, gagnees: l.filter(x => x.etat === 'gagne').length, plus, moins, p: Math.round(1000 * pSigne(plus, moins)) / 1000, tic: mediane(l.filter(x => x.etat === 'gagne').map(x => x.tic)), avancement: mediane(l.map(x => x.avancement)),
      nees: moyen(x => x.nees), seules: moyen(x => x.seules), odeur: moyen(x => x.odeur), pasCommande: moyen(x => x.pas.commande), pasSeul: moyen(x => x.pas.faim + x.pas.refuge + x.pas.morceau), faim: Math.round(100 * somme(x => x.faim) / somme(x => x.pouls)), faimPayable: Math.round(100 * somme(x => x.faimPayable) / Math.max(1, somme(x => x.faim))),
      arrives: moyen(x => x.ordres.arrives), perdus: moyen(x => x.ordres.perdus), refus: moyen(x => x.refus), sansPhrase: somme(x => x.sansPhrase), appels: moyen(x => x.appels), immobiles: moyen(x => x.immobiles), immobileS: moyen(x => x.immobileS) });
  }
  return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), duree = opt('--duree');
  const regles = opt('--regles')?.split(',') ?? Object.keys(REGLES), joueurs = opt('--joueurs')?.split(',') ?? JOUEURS;
  if (g === null || regles.some(r => !Object.hasOwn(REGLES, r)) || joueurs.some(j => !JOUEURS.includes(j))) { console.error(`usage : node tools/sondes/regles-t30.mjs <a-b> [--regles ${Object.keys(REGLES).join(',')}] [--joueurs ${JOUEURS.join(',')}] [--duree n]`); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const j of joueurs) for (const r of regles) console.log(JSON.stringify(jouer(j, r, k, { duree: duree === null ? null : Number(duree) })));
}
