// Sonde de la tâche S1-2a2 (sprint S1 ; décisions 158 e et 159 c du J3 ; rapport docs/v2/s1/lot-s1-2a2.md ; sa fumée :
// tests/sondes-s1.test.mjs) : à Premier contact, déplacer un cœur qu'Azur presse le dégage-t-il ? La ligne du sort, là où Tenir et Déplacer
// le cœur sont ouverts, disait « Tranche ce qui le presse, ou éloigne-le » (hud.js) ; une ligne ne promet que ce que la règle fait, et cette
// mesure a retiré ces mots : un cœur pressé n'a pas de quoi payer un pas, le plus souvent. Tâche S1-2a3 (décision 164 g) : affamé, là où sa marche
// de faim est ouverte, le cœur du joueur va où on lui dit gratuitement, au rythme de cette marche (un pas par pouls) ; la même mise en scène dit si un
// cœur pressé et affamé se dégage (rapport docs/v2/s1/lot-s1-2a3.md) : 58 fois sur 77, pour 8 sur 10. Ses corrections (décision 165 e) : affamé et
// pressé, le pas gratuit va d'un par seconde. Critère 165-2 : au moins 8 cœurs affamés sur 10 dégagés en 6 s (`partAffames`, copie « deplacer »).
//
//   nice -n 19 node tools/sondes/coeur-presse-s1.mjs [--graines 1-10] [--joueurs scripte,attendre,attendre3,vivres,trancher,assaut] [--duree n]
//     [--expose] [--sortie f.jsonl]
//
// Les joueurs jouent le lieu : son Scripté (jouerScripte), ou les plans de plans-contact.mjs, à l'écran. Azur ne presse presque jamais le cœur
// d'un joueur qui le laisse chez lui : --expose met en scène un joueur imprudent, qui mène son cœur au front. Chaque seconde, tant qu'il n'est
// pas pressé, il l'envoie vers la cellule de son corps la plus proche d'Azur ; la sonde lui rend le prix de ces pas-là, son trésor reste celui
// de la partie (depuis 164 g, elle tait aussi sa faim au tic de ce pas : le cœur va au front d'un pas par seconde, comme à S1-2a2). La sonde garde l'état de la partie à deux sortes d'instants, sans rien y changer :
//   siege   : le premier pas de contact où une rivale presse un cœur du joueur (evaluerMercis, traiter.js), après REPIT tics au moins sans pression ;
//   annonce : une rivale annonce le sort de ce cœur à sa merci (l'alerte de l'écran : un pouls avant l'effet).
// De chaque état repartent des copies, où plus personne d'autre que les rivales ne donne d'ordre, pendant SUITE tics :
//   rien : aucun ordre ;
//   deplacer : deplacerCoeur, au prix de la règle (2 S par pas, un pas par seconde ; affamé, 0 S, un pas par pouls, un par seconde tant qu'il est pressé : `gratuit`), vers la cellule de
//     son corps la plus loin des cellules des rivales parmi celles que son trésor paie, à six pas au plus (gratuit : à six pas au plus ; à égalité, la
//     plus proche du cœur) ; sans rien de payable, aucun ordre (`pas` 0) ;
//   riche : le même ordre, le trésor porté à RICHE S dans la copie : ce que ferait la règle si le prix ne comptait pas.
// Une ligne par instant et par copie : tresor, faim (en pouls, à l'instant), gratuit, pas (demandés), faits, leve (le tic, compté de l'instant, du premier pas de contact sans
// pression, ou null), degage (levé en DELAI tics au plus, le cœur vivant), perdu (le tic où ce cœur meurt, ou est dévoré), represse (pressé de
// nouveau avant la fin). Résumé par moment et par copie : instants, payables, degages, part, perdus ; et, parmi ceux où le cœur est affamé
// (`gratuit`), affames, degagesAffames, partAffames.
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { avancerPartie, evenements, instantanePartie, mondeDe, restaurerPartie, soumettreJoueur } from '../../src/jeu/partie.js';
import { distanceDansCorps, pasGratuit, PRIX_PAS_COEUR } from '../../src/logique/coeur.js';
import { GENRES_INTENTION } from '../../src/logique/trame-format.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';
import { joueurDePlan, PLANS } from './plans-contact.mjs';

/** Le délai d'un dégagement et la suite jouée, en tics ; le trésor de la copie « riche » ; l'écart entre deux sièges. */
export const DELAI = 60, SUITE = 120, RICHE = 40, REPIT = 60, COPIES = Object.freeze(['rien', 'deplacer', 'riche']);

// la ligne de merci (ou de compte) d'une rivale sur le cœur `h` du joueur, ou undefined
const presse = (M, h) => M.etatJ2.mercis.find(l => l.org === 1 && l.coeur === h && l.attaquant > 1);
const annonce = M => M.organismes.some((o, q) => q > 1 && o && o.etatJ2.telegraphes.some(t => t.genre === GENRES_INTENTION.sort && t.cible === 1));

/** La cible de la fuite : { x, y, pas } parmi les cellules que `pasMax` pas atteignent, ou null. */
export function fuite(M, h, pasMax) {
  const org = M.organismes[1], c = org.etat.coeurs[h].cellule, L = M.L, siennes = [];
  for (let q = 2; q < M.organismes.length; q++) { const o = M.organismes[q]; for (let a = 0; a < (o?.n ?? 0); a++) siennes.push(o.liste[a]); }
  const loin = i => { let m = Infinity; for (const j of siennes) { const d = Math.hypot(i % L - j % L, Math.floor(i / L) - Math.floor(j / L)); if (d < m) m = d; } return m; };
  let r = null, m = loin(c);
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a], pas = i === c ? 0 : distanceDansCorps(M, org, c, i);
    if (pas < 1 || pas > pasMax) continue;
    const d = loin(i); if (d > m || (d === m && r !== null && pas < r.pas)) { m = d; r = { x: i % L, y: Math.floor(i / L), pas }; }
  }
  return r;
}

// (--expose) la cellule de son corps la plus proche d'une rivale, la moins loin du cœur à égalité ; −1 : aucune rivale, ou le cœur y est
function front(M, h) {
  const org = M.organismes[1], c = org.etat.coeurs[h].cellule, L = M.L, siennes = [];
  for (let q = 2; q < M.organismes.length; q++) { const o = M.organismes[q]; for (let a = 0; a < (o?.n ?? 0); a++) siennes.push(o.liste[a]); }
  let r = -1, m = Infinity, dm = Infinity;
  for (let a = 0; a < org.n && siennes.length > 0; a++) {
    const i = org.liste[a]; let d = Infinity;
    for (const j of siennes) { const e = Math.max(Math.abs(i % L - j % L), Math.abs(Math.floor(i / L) - Math.floor(j / L))); if (e < d) d = e; }
    if (d > m) continue;
    const p = i === c ? 0 : distanceDansCorps(M, org, c, i);
    if (p >= 0 && (d < m || p < dm)) { m = d; dm = p; r = i; }
  }
  return r === c ? -1 : r;
}

/** Une copie de la partie sauvée, jouée SUITE tics (voir l'en-tête). */
export function jouerCopie(source, sauvegarde, h, copie) {
  const P = restaurerPartie(source, sauvegarde), M = mondeDe(P), org = M.organismes[1], H = org.etat.coeurs[h], t0 = M.tic;
  if (copie === 'riche') H.tresor[0] = Math.max(RICHE, H.tresor[0]);
  const gratuit = pasGratuit(M, org, H), r = { copie, tresor: Math.round(H.tresor[0]), faim: H.faim, gratuit, pas: 0, faits: 0, leve: null, degage: false, perdu: null, represse: false };
  const f = copie === 'rien' ? null : fuite(M, h, gratuit ? DELAI / 10 : Math.min(DELAI / 10, Math.floor(H.tresor[0] / PRIX_PAS_COEUR)));
  if (f !== null) { r.pas = f.pas; soumettreJoueur(P, { type: 'deplacerCoeur', coeur: h, x: f.x, y: f.y }); }
  evenements(P);
  for (let t = 0; t < SUITE && r.perdu === null; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const age = M.tic - t0;
    for (const e of evenements(P)) {
      if (e.type === 'coeurDeplace' && e.org === 1 && e.coeur === h && e.cause === 'commande') r.faits++;
      if (e.type === 'devore' && e.org === 1) r.perdu = age;   // (la merci finit aussi par le sort : ce n'est pas un dégagement)
    }
    if (r.perdu === null && !org.etat.coeurs.includes(H)) r.perdu = age;
    if (r.perdu !== null) break;
    if (M.tic % 10 !== 2) continue;   // (le tic ≡ 1 vient d'être joué : le pas de contact)
    const la = presse(M, h) !== undefined;
    if (!la && r.leve === null) r.leve = age; else if (la && r.leve !== null) r.represse = true;
  }
  r.degage = r.leve !== null && r.leve <= DELAI && (r.perdu === null || r.perdu > DELAI + 1);   // (le sort tombe 60 tics après l'annonce)
  return r;
}

/** Les instants d'une partie de `joueur` à la graine `graine`, et leurs copies. */
export function mesurerPresse(joueur, graine, { duree = null, expose = false } = {}) {
  const source = lireLieu('contact'), fin = duree ?? source.fin + 60, lignes = [];
  let dernier = -Infinity, annoncee = false, pret = -1, tue = null;   // pret : la cellule du cœur quand la sonde lui a avancé un pas, ou −1 ; tue : sa faim et sa cible, tues
  // (164 g) le tic du pas avancé (≡ 9) se joue sans sa faim : affamé, ce pas-là attendrait le tic de sa marche ; elle lui est rendue aussitôt, avant toute
  // trame, comptée d'un pouls de plus si ce tic en finit un et l'a trouvé affamé, finie s'il l'a trouvé nourri
  const taire = (M, H) => {
    if (tue !== null) { H.faim = M.tic % M.organismes[1].P.periodePouls !== 0 ? tue.faim : H.faim > 0 ? tue.faim + 1 : 0; H.cible = H.faim < 3 ? -1 : tue.cible; tue = null; }
    if (pret >= 0 && M.tic % 10 === 9) { tue = { faim: H.faim, cible: H.cible }; H.faim = 0; }
  };
  const mener = (P, M, pressee) => {
    const H = M.organismes[1].etat.coeurs[0]; if (H === undefined) return;
    taire(M, H);
    if (pret >= 0 && (M.tic % 10 === 5 || pressee)) { if (H.cellule === pret) H.tresor[0] = Math.max(0, H.tresor[0] - PRIX_PAS_COEUR); pret = -1; }   // (le pas n'a pas été fait : l'avance est reprise)
    if (pressee) { H.deplacement.actif = 0; return; }
    const i = M.tic % 10 === 5 ? front(M, 0) : -1;
    if (i >= 0) { pret = H.cellule; H.tresor[0] += PRIX_PAS_COEUR; soumettreJoueur(P, { type: 'deplacerCoeur', coeur: 0, x: i % M.L, y: Math.floor(i / M.L) }); }
  };
  const suivre = P => {
    const M = mondeDe(P); if (!M.organismes[1]) return;
    const l = M.etatJ2.mercis.find(q => q.org === 1 && q.attaquant > 1 && M.organismes[1].etat.coeurs[q.coeur] !== undefined), a = annonce(M), moments = [];
    if (l !== undefined) { if (M.tic - dernier > REPIT) moments.push('siege'); dernier = M.tic; }
    if (a && !annoncee && l !== undefined) moments.push('annonce');
    annoncee = a;
    if (expose) mener(P, M, l !== undefined);
    if (moments.length === 0) return;
    const s = instantanePartie(P), tic = M.tic, compte = l.compte, h = l.coeur;
    for (const moment of moments) for (const copie of COPIES) lignes.push({ joueur, graine, expose, moment, tic, compte, ...jouerCopie(source, s, h, copie) });
  };
  if (joueur === 'scripte') jouerScripte('contact', { graine, source, duree: fin, suivre });
  else { const j = joueurDePlan(joueur); partieEcranJ2('contact', graine, { source, duree: fin, suivre, decider: (o, sortie) => j(o, sortie) }); }
  return lignes;
}

/** Le résumé, par moment et par copie. */
export function resumer(lignes) {
  const R = [];
  for (const moment of ['siege', 'annonce']) for (const copie of COPIES) {
    const L = lignes.filter(l => l.moment === moment && l.copie === copie), d = L.filter(l => l.degage).length, p = L.filter(l => l.pas > 0), f = L.filter(l => l.gratuit), df = f.filter(l => l.degage).length;
    if (L.length > 0) R.push({ resume: true, moment, copie, instants: L.length, parties: new Set(L.map(l => `${l.joueur} ${l.graine}`)).size, payables: p.length, degages: d, part: +(d / L.length).toFixed(3),
      degagesPayables: p.filter(l => l.degage).length, perdus: L.filter(l => l.perdu !== null).length, affames: f.length, degagesAffames: df, partAffames: f.length > 0 ? +(df / f.length).toFixed(3) : null });
  }
  return R;
}

function principal(args) {
  const val = (n, d = null) => { const k = args.indexOf(n); return k >= 0 ? args[k + 1] : d; }, [a, b] = val('--graines', '1-10').split('-').map(Number), sortie = val('--sortie');
  const joueurs = val('--joueurs', 'scripte,attendre3,assaut').split(','), expose = args.includes('--expose'), duree = val('--duree') === null ? null : Number(val('--duree')), L = [];
  if (!joueurs.every(j => j === 'scripte' || Object.hasOwn(PLANS, j))) throw new RangeError(`coeur-presse-s1 : --joueurs scripte, ${Object.keys(PLANS).join(', ')}`);
  if (!(Number.isInteger(a) && Number.isInteger(b) && a >= 1 && b >= a)) throw new RangeError('coeur-presse-s1 : --graines a-b');
  const dire = l => { if (sortie !== null) appendFileSync(sortie, JSON.stringify(l) + '\n'); console.log(JSON.stringify(l)); };
  for (const j of joueurs) for (let g = a; g <= b; g++) for (const l of mesurerPresse(j, g, { duree, expose })) { L.push(l); dire(l); }
  for (const r of resumer(L)) dire(r);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try { process.exitCode = principal(process.argv.slice(2)); } catch (e) { if (!(e instanceof RangeError)) throw e; console.error(e.message); process.exitCode = 2; }
}
