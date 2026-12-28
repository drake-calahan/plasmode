// Sonde de la décision 194 (d) du J3 (cahier § 0.76 ; 167 entière) : ce que tes coups prennent à Azur, relu dans le monde par un autre code que celui du
// jeu. Elle joue un plan (plans-contact.mjs) à Premier contact et lit le monde juste avant et juste après chaque coupe du joueur, et chaque pas de contact :
// le S sous les cellules que chaque cœur d'Azur atteint de proche en proche (un ensemble de cases, sans src/logique/coups.js ni les étiquettes de corps). Une
// coupe prend la différence ; une mort sous ta Morsure prend ce que ce cœur aurait encore atteint si les seules cellules mordues avaient vécu. Puis elle compare
// au relevé du jeu (etatJ2.coups, champ 54 de la trame) : `ecarts` liste ce qui diffère.
//
// Critère 167-1 (--ajouter n) : n coupes ajoutées à un instant quelconque des phases de contact de chaque partie, tracées au hasard près d'Azur ; celles qui ne
// prennent rien (relues ici) doivent n'être créditées de rien.
// `--compter` : à chaque partie gagnée dont la carte nommerait une coupe, le même journal rejoué sans elle : Azur passe-t-elle encore à ta merci, et quand ?
// `--ancien <copie du dépôt d'avant>` : l'écran d'avant (son src/interface/ce-qui-a-compte.js) lit les mêmes vues, et `ancien` compte les coupes sans effet qu'il
// créditait d'une baisse dans les 10 tics.
//   node tools/sondes/coups-194.mjs [--graines 1-10] [--plans trancher,assaut] [--ajouter 0] [--ancien ../avant]
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { avancerPartie, creerPartie, journal, mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const AZUR = 2, JOUEUR = 1, MUR = 255, COUPE = 1, MORSURE = 2, PARADE = 3;
const PAS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/** Les cases d'Azur que le cœur posé sur `depart` atteint de proche en proche ; `morte(i)` : cette case n'est plus à personne. Une diagonale passe si aucun de ses deux coins n'est un mur ou à un autre. */
function reliees(monde, proprio, depart, morte = () => false) {
  const L = monde.L, qui = i => (morte(i) ? 0 : monde.mur[i] ? MUR : proprio[i]);
  if (qui(depart) !== AZUR) return new Set();
  const vues = new Set([depart]);
  for (const i of vues) {   // (un Set se parcourt avec ce qu'on lui ajoute)
    for (const [dx, dy] of PAS) {
      const j = i + dx + dy * L;
      if (qui(j) !== AZUR || (dx !== 0 && dy !== 0 && [qui(i + dx), qui(i + dy * L)].some(c => c !== 0 && c !== AZUR))) continue;
      vues.add(j);
    }
  }
  return vues;
}
/** Le S qu'il y a sous elles. */
export function atteint(monde, proprio, depart, morte = () => false) {
  let s = 0; for (const i of reliees(monde, proprio, depart, morte)) if (monde.gisement[i] > 0) for (const R of monde.reserve) s += R[i];
  return Math.ceil(s);
}
/** (T2b-23, décision 260 d) La cellule qui porte la coupe qu'Azur annonce (`porteuse`, `reliee` : lue reliée à un cœur le jour de l'annonce) la porte-t-elle encore ? */
const porte = (monde, proprio, { porteuse: i, reliee }) => i >= 0 && proprio[i] === AZUR && (reliee === 0 || monde.organismes[AZUR].etat.coeurs.some(c => c.cellule >= 0 && reliees(monde, proprio, c.cellule).has(i)));
/** Les cases des cœurs d'Azur qui comptent : les vrais ; un cœur provisoire seulement s'il n'y en a pas d'autre. */
export function coeursAzur(monde) {
  const l = monde.organismes[AZUR].etat.coeurs.filter(c => c.cellule >= 0), vrais = l.filter(c => c.provisoire !== 1);
  return (vrais.length > 0 ? vrais : l).map(c => c.cellule);
}
/** Ce qui est pris : au cœur laissé le moins nourri parmi ceux qui ont perdu, la perte la plus grande à égalité. */
function pris(avant, apres) {
  let r = { pris: 0, reste: -1 };
  avant.forEach((a, h) => { const p = a - apres[h]; if (p > 0 && (r.pris === 0 || apres[h] < r.reste || (apres[h] === r.reste && p > r.pris))) r = { pris: p, reste: apres[h] }; });
  return r;
}
// le monde d'avant le coup : ses S au sol tels qu'ils étaient (une cellule tuée sur un flocon y rend les siens)
const auSol = m => ({ L: m.L, mur: m.mur, gisement: m.gisement, reserve: m.reserve.map(R => R.slice()) });
const aMerci = monde => monde.etatJ2.mercis.some(l => l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0);

/** Pose les lectures autour des coupes et des contacts de `monde` ; `releve` reçoit { tic, genre, tuees, pris, reste }. `compte` : le relevé refait ici. */
function observerMonde(monde, releve) {
  const compte = { coupes: 0, tuees: 0, utiles: 0, dernierGenre: 0, dernierTic: -1, dernierS: 0, fortGenre: 0, fortTic: -1, fortS: 0, parades: 0, pareesTuees: 0, pareesUtiles: 0, mordues: 0 };
  const noter = (coup, tuees, r, paree = false) => {
    const genre = paree ? PARADE : coup; releve.push({ tic: monde.tic, genre: coup, paree, tuees, ...r });
    if (r.pris <= 0) return;
    if (coup === COUPE) compte.utiles++; if (paree) compte.pareesUtiles++;
    if (r.pris > compte.fortS) { compte.fortGenre = genre; compte.fortTic = monde.tic; compte.fortS = r.pris; }
    if (r.reste === 0) { compte.dernierGenre = genre; compte.dernierTic = monde.tic; compte.dernierS = r.pris; }
  };
  const couper = monde.executeurs.couper;
  monde.executeurs.couper = (m, c) => {
    if (c.org !== JOUEUR || c.cible !== AZUR || monde.organismes[AZUR].n === 0) { couper(m, c); return; }
    const P = m.proprio.slice(), avant = auSol(m), H = coeursAzur(m), libres = m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length, annonce = { ...m.organismes[AZUR].etatJ2.coupe };
    couper(m, c);
    if (m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === 0).length === libres) return;   // (refusée : aucun jeton pris)
    let tuees = 0; for (let i = 0; i < P.length; i++) if (P[i] === AZUR && m.proprio[i] !== AZUR) tuees++;
    const paree = tuees > 0 && porte(m, P, annonce) && !porte(m, m.proprio, annonce);   // (260 d) une parade : tes morts font tomber la coupe qu'elle annonçait
    compte.coupes++; compte.tuees += tuees; if (paree) { compte.parades++; compte.pareesTuees += tuees; }
    noter(COUPE, tuees, pris(H.map(h => atteint(avant, P, h)), H.map(h => atteint(m, m.proprio, h))), paree);
  };
  const pas = monde.etapes.find(e => e.nom === 'contacts'), contacts = pas.fonction;
  pas.fonction = m => {
    const P = m.proprio.slice(), avant = auSol(m), H = coeursAzur(m), cou = m.organismes[JOUEUR].couloir.slice();
    contacts(m);
    const mortes = new Set(), mordues = new Set();
    for (let i = 0; i < P.length; i++) if (P[i] !== 0 && P[i] !== MUR && m.proprio[i] === 0) mortes.add(i);
    for (const i of mortes) if (P[i] === AZUR && PAS.some(([dx, dy]) => { const j = i + dx + dy * m.L; return P[j] === JOUEUR && ((cou[j] >> AZUR) & 1) === 1; })) mordues.add(i);
    if (mordues.size > 0) {
      const V = H.filter(h => !mortes.has(h)), r = pris(V.map(h => atteint(avant, P, h, i => mortes.has(i) && !mordues.has(i))), V.map(h => atteint(avant, P, h, i => mortes.has(i))));
      compte.mordues += mordues.size; noter(MORSURE, mordues.size, r);
    }
  };
  // ses derniers S : jusqu'à ce que chacun de ses cœurs ait retrouvé de quoi manger, un pas de contact plus tard au moins, et hors de ta merci
  monde.etapes.push({ nom: 'coups-194', periode: 10, phase: 1, fonction: m => {
    if (compte.dernierTic < 0 || compte.dernierTic === m.tic || aMerci(m)) return;
    const H = coeursAzur(m);
    if (H.length > 0 && H.every(h => atteint(m, m.proprio, h) > 0)) { compte.dernierGenre = 0; compte.dernierTic = -1; compte.dernierS = 0; }
  } });
  return compte;
}

/** Un hasard à part, hors de celui du jeu. */
const hasard = graine => { let a = (graine * 7919 + 17) | 0; return () => { a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) + 0x297a2d39 | 0; return ((a ^ (a >>> 13)) >>> 0) / 4294967296; }; };

/**
 * Joue `plan` à `graine`. `ajouter` : des coupes de plus, au hasard, à un tic sur `ajouter` en moyenne où les deux corps se touchent (0 : aucune). Rend
 * { issue, coupes, morsures, compte, jeu, ecarts } : `ecarts`, chaque tic où le relevé du jeu diffère de celui-ci.
 */
export function mesurerCoups(plan, graine, { fin = null, ajouter = 0, suivre = null, voir = null } = {}) {
  const releve = [], ecarts = [], alea = hasard(graine); let compte = null, vu = null;
  const p = partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), voir, suivre: P => {
    const m = mondeDe(P);
    if (vu === null) { vu = m; compte = observerMonde(m, releve); return; }
    const jeu = m.organismes[AZUR].etatJ2.coups ?? null;
    if (jeu !== null && ecarts.length < 20) for (const k in compte) if (jeu[k] !== compte[k]) { ecarts.push({ tic: m.tic - 1, colonne: k, jeu: jeu[k], ici: compte[k] }); break; }
    if (ajouter > 0 && alea() * ajouter < 1) coupeAuHasard(P, m, alea);
    suivre?.(P, m, releve, compte);
  } });
  if (vu !== null && vu.organismes[AZUR].etatJ2.coups === undefined) ecarts.push({ tic: -1, colonne: 'absent' });
  return { plan, graine, issue: p.issue, coupes: releve.filter(r => r.genre === COUPE), morsures: releve.filter(r => r.genre === MORSURE), compte, jeu: { ...vu?.organismes[AZUR].etatJ2.coups }, ecarts };
}
// une coupe de quatre cases au hasard autour d'une cellule d'Azur que le joueur touche ; un jeton du joueur se libère pour elle
function coupeAuHasard(P, m, alea) {
  const A = m.organismes[AZUR], J = m.organismes[JOUEUR], L = m.L, bord = [];
  for (let a = 0; a < A.n; a++) { const i = A.liste[a]; if (m.voisin.some(d => m.proprio[i + d] === JOUEUR)) bord.push(i); }
  if (bord.length === 0) return;
  const c = bord[Math.floor(alea() * bord.length)], x = c % L + Math.floor(alea() * 5) - 2, y = Math.floor(c / L) + Math.floor(alea() * 5) - 2, [dx, dy] = PAS[Math.floor(alea() * 8)];
  if (!J.etat.jetons.some(j => j.etat === 0)) return;
  soumettreJoueur(P, { type: 'couper', x0: x - 2 * dx, y0: y - 2 * dy, x1: x + 2 * dx, y1: y + 2 * dy, cible: AZUR });
}

/**
 * Critère 167-1 : des coupes au hasard dans la mêlée ; parmi celles qui ne prennent rien (relues ici), combien la règle crédite-t-elle (un coup daté de leur tic, une
 * coupe utile de plus) ? Et combien l'écran d'avant en créditait-il (`ancien`, son module), chaque coupe jugée à part ?
 */
export function crediter(plan, graine, { ajouter = 60, ancien = null, fin = null } = {}) {
  const s = ancien?.creerSuiviCompte(), juges = []; let vues = 0, utiles = 0, attente = null;
  const r = mesurerCoups(plan, graine, { fin, ajouter, voir: v => {
    if (s === undefined) return;
    ancien.suivreCompte(v, s);
    if (attente === null) return;
    if (s.baisse > 0 && s.quand >= attente.tic) attente.ancien = true;
    if (v.tic >= attente.tic + 10) attente = null;
  }, suivre: (P, m, releve) => {
    for (; vues < releve.length; vues++) {
      const c = releve[vues], J = m.organismes[AZUR].etatJ2.coups ?? null; if (c.genre !== COUPE) continue;
      const j = { tic: c.tic, pris: c.pris, tuees: c.tuees, jeu: J !== null && (J.utiles > utiles || (J.dernierTic === c.tic && J.dernierGenre === COUPE) || (J.fortTic === c.tic && J.fortGenre === COUPE)), ancien: false };
      if (J !== null) utiles = J.utiles;
      juges.push(j); attente = j; if (s !== undefined) { s.baisse = 0; s.quand = -1; }
    }
  } });
  const sans = juges.filter(j => j.pris === 0);
  return { plan, graine, tic: r.issue.tic, coupes: juges.length, sansEffet: sans.length, crediteesJeu: sans.filter(j => j.jeu).length, crediteesAncien: sans.filter(j => j.ancien).length, utilesTues: juges.filter(j => j.pris > 0 && !j.jeu).length, ecarts: r.ecarts };
}

const enMerci = m => (m.organismes[AZUR]?.n > 0 && aMerci(m));
/** Rejoue le journal de `P` sans l'ordre de couper du tic `tic` ; rend le premier tic où Azur passe à ta merci, son état à ta victoire d'alors, ou null jusqu'à `fin`. */
export function rejouerSans(P, graine, tic, fin) {
  const ordres = journal(P), garde = ordres.filter(o => !(o.tic === tic && o.commande.type === 'couper')), Q = creerPartie(lireLieu('contact'), { graine, journal: garde }), m = mondeDe(Q);
  if (garde.length === ordres.length) throw new Error(`coups-194 : aucune coupe au tic ${tic}`);
  while (m.tic < fin && avancerPartie(Q, 1) === 1) if (enMerci(m)) return m.tic - 1;
  return null;
}
/**
 * La coupe que la carte nomme a-t-elle compté ? Une partie gagnée après une merci : le même journal, sans cette coupe-là, met-il encore Azur à ta merci, et quand ?
 * Rend { plan, graine, tic, nommee: 'dernier' | 'fort' | null, coup, avec, sans }.
 */
export function compter(plan, graine) {
  let P = null, avec = null;
  const r = mesurerCoups(plan, graine, { suivre: (p, m) => { P = p; if (avec === null && enMerci(m)) avec = m.tic - 1; } }), c = r.jeu, dernier = c.dernierTic >= 0;
  const genre = dernier ? c.dernierGenre : c.fortGenre, tic = dernier ? c.dernierTic : c.fortTic, nommee = r.issue.etat !== 'gagne' || genre !== COUPE ? null : dernier ? 'dernier' : 'fort';
  return { plan, graine, etat: r.issue.etat, tic: r.issue.tic, nommee, coup: tic, pris: dernier ? c.dernierS : c.fortS, avec, sans: nommee === null ? null : rejouerSans(P, graine, tic, r.issue.tic) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-10').split('-').map(Number), ajouter = Number(lire('ajouter', '0')), ou = lire('ancien', '');
  const ancien = ou === '' ? null : await import(pathToFileURL(resolve(ou, 'src/interface/ce-qui-a-compte.js')).href);
  if (process.argv.includes('--compter')) { for (const plan of lire('plans', 'trancher,assaut').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(compter(plan, g))); process.exit(0); }
  if (ajouter > 0) { for (const plan of lire('plans', 'vivres,assaut').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(crediter(plan, g, { ajouter, ancien }))); process.exit(0); }
  for (const plan of lire('plans', 'trancher,assaut').split(',')) for (let g = a; g <= b; g++) {
    const r = mesurerCoups(plan, g, { ajouter }), sans = r.coupes.filter(c => c.pris === 0);
    console.log(JSON.stringify({ plan, graine: g, etat: r.issue.etat, cause: r.issue.cause, tic: r.issue.tic, coupes: r.coupes.length, sansEffet: sans.length, morsures: r.morsures.length,
      morsuresUtiles: r.morsures.filter(c => c.pris > 0).length, ecarts: r.ecarts, jeu: r.jeu, releve: r.coupes.concat(r.morsures.filter(c => c.pris > 0)) }));
  }
}
