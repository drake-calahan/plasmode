// J3, lot T3-1 (décisions 230 a, b, h et 231 a) : l'ordre [Cœur] à l'écran (selection.js, ordres.js, lentilles.js, trace-ordres.js, ressenti.js et leurs textes).
//   (a) on vise tout sol qu'un passage relie au corps, d'après ce que l'écran montre ; les cellules éclairées sont celles que la règle prend (coeur.js, butDuCoeur). Le trajet entier se dessine :
//       plein dans le corps, en tirets là où il n'est pas encore. Au bout, « Ton cœur attend que ton corps avance ».
//   (b) les deux fins d'un ordre se disent, une fois : « Ton cœur est arrivé. », « Ton cœur s'arrête : plus de chemin. ».
//   (h) un toucher à côté prend la cellule éclairée la plus proche, à 24 px au plus.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t31.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { butDuCoeur } from '../src/logique/coeur.js';
import { publier } from '../src/logique/monde.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { AIMANT_COEUR, celluleDuCoeur, marquerAtteint } from '../src/interface/selection.js';
import { CASES } from '../src/interface/ordres.js';
import { coeurAttendCorps, ordreDuCoeur } from '../src/interface/vue-ecran.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { feuilleDe } from '../src/interface/hud.js';
import { phraseCoeur } from '../src/interface/textes/signes.js';
import { feuilleCoeurActe2 } from '../src/interface/textes/acte2.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { lieuDedale, scripteDedale } from '../tools/verif-dedale.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\'');
const cameraDe = (v, L = 1400, H = 966, rayon = v.W / 2 - 2) => { const c = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon }); return c; };
/** Une vue d'essai : le corps, des murs, et l'ordre du cœur au champ 60. */
const lire = o => F.creerLecteur().lire(trameEveil({ corps: CORPS, tic: 300, bilan: { S: { surplus: 20 } }, coeurs: [{ x: 52, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0] }], ...o }));
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
/** Une ligne du champ 60 : l'état, la cible, `pas` dans le corps, et le reste des `cellules` au-delà. */
function ligneTrajet(etat, cellules, pas) {
  const l = new Array(F.TJ_LARGEUR).fill(0), n = cellules.length - 1, [x, y] = cellules[n];
  l[F.TJ_ETAT] = etat; l[F.TJ_X] = x; l[F.TJ_Y] = y; l[F.TJ_PAS] = pas; l[F.TJ_AU_DELA] = n - pas;
  for (let k = 0; k < Math.min(n, F.TJ_CHEMIN); k++) {
    const dx = cellules[k + 1][0] - cellules[k][0], dy = cellules[k + 1][1] - cellules[k][1], d = F.PAS_X.findIndex((v, a) => v === dx && F.PAS_Y[a] === dy);
    l[F.TJ_PREMIER + Math.floor(k / F.PAS_PAR_ENTIER)] |= d << (3 * (k % F.PAS_PAR_ENTIER));
  }
  return l;
}
const ORDRE = segment(52, 52, 80, 52);   // 14 pas dans le corps, 14 au-delà
const envoye = (etat, de, o = {}) => { const v = lire({ coeurs: [{ x: de, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0], ...o }] }); v.trajets.set(ligneTrajet(etat, segment(de, 52, 80, 52), 66 - de), 0); return v; };
const VA = F.ETATS_TRAJET.va, ATTEND = F.ETATS_TRAJET.attend;

test('231 (a) : au Dédale, les cellules éclairées sont, une à une, celles que la règle prend ; celles du corps à part ; [Cœur] les vise toutes à la croix, et rien d\'autre', () => {
  const lieu = lieuDedale(), P = creerPartie(lieu, { graine: 1 }), A = scripteDedale({ sansDeplacer: true }), lecteur = F.creerLecteur();
  A.avant?.(P); evenements(P); let v = null;
  while (mondeDe(P).tic < 890) { avancerPartie(P, 1); A.apres?.(P, evenements(P)); const q = prendreTrame(P); if (q === null) continue; v = lecteur.lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); }
  assert.equal(v.tic, 889);
  const m = mondeDe(P), org = m.organismes[1], c = org.etat.coeurs[0].cellule, M = new Uint8Array(v.N), n = marquerAtteint(v, c, M);
  let sol = 0, viser = CASES.find(k => k.nom === 'coeur').viser;
  for (let i = 0; i < v.N; i++) {
    const oui = butDuCoeur(m, org, c, i) >= 0; assert.equal(M[i] !== 0, oui, `cellule ${i % v.W}, ${(i - i % v.W) / v.W}`); if (oui && v.proprio[i] !== F.JOUEUR) sol++;
    if (v.proprio[i] !== F.JOUEUR) assert.notEqual(M[i], 1);
    if (i % 7 === 0) { const r = viser({ vue: v, w: { x: i % v.W + 0.5, y: Math.floor(i / v.W) + 0.5 }, echelle: 8, aimant: 0, candidats: [] }); assert.equal(r.commande !== null, oui); if (oui) assert.equal(r.commande.y * v.W + r.commande.x, i); }
  }
  assert.ok(sol > 1500 && n > sol, `${sol} cellules de sol, ${n} en tout`);
});

test('231 (a) : une rivale cachée ne ferme ni ne s\'éclaire ; vue, elle ferme', () => {
  const mur = []; for (let x = 40; x <= 90; x++) for (const y of [50, 54]) mur.push([x, y]); for (const y of [51, 52, 53]) mur.push([40, y], [90, y]);
  const corps = segment(50, 52, 60, 52), elle = [[70, 51], [70, 52], [70, 53]], description = { corps, etrangers: [...mur.map(([x, y]) => [x, y, F.PROPRIO_MUR]), ...elle.map(([x, y]) => [x, y, 2])] };
  for (const vue of [false, true]) {
    const v = lire(description), M = new Uint8Array(v.N); for (const [x, y] of elle) v.revele[y * v.W + x] = vue ? 1 : 0;
    marquerAtteint(v, 52 * v.W + 52, M);
    assert.deepEqual([M[52 * v.W + 65], M[52 * v.W + 70] !== 0, M[52 * v.W + 80] !== 0], [2, !vue, !vue], vue ? 'vue' : 'cachée');
  }
});

test('231 (a) : entre deux murs qui se touchent par un coin, rien ne passe : le sol derrière ne s\'éclaire pas', () => {
  const mur = []; for (let x = 40; x <= 90; x++) for (const y of [50, 54]) mur.push([x, y]); for (const y of [51, 52, 53]) mur.push([40, y], [90, y]);
  const fermer = (...m) => { const v = lire({ corps: segment(50, 52, 60, 52), etrangers: [...mur, ...m].map(([x, y]) => [x, y, F.PROPRIO_MUR]) }), M = new Uint8Array(v.N); marquerAtteint(v, 52 * v.W + 52, M); return [M[53 * v.W + 70] !== 0, M[52 * v.W + 71] !== 0, M[52 * v.W + 80] !== 0]; };
  assert.deepEqual(fermer([70, 51], [70, 52], [71, 53]), [true, false, false]); assert.deepEqual(fermer([70, 51], [70, 52]), [true, true, true], 'le coin ôté');
});

test('230 (h) : à côté des cellules éclairées, la plus proche, à 24 px au plus ; plus loin, le refus ; un mur entre le doigt et le bras ne ramène pas au bras le sol qu\'on touche', () => {
  const mur = []; for (let y = 40; y <= 64; y++) for (let x = 40; x <= 90; x++) if (!(y === 52 || (y === 55 && x >= 50 && x <= 88) || (x === 88 && y > 52 && y < 55))) mur.push([x, y, F.PROPRIO_MUR]);
  const v = lire({ corps: segment(50, 52, 60, 52), etrangers: mur }), c = 52 * v.W + 52, e = 6, ou = (x, y, a = 14) => { const i = celluleDuCoeur(v, x, y, e, a, c); return i < 0 ? null : [i % v.W, (i - i % v.W) / v.W]; };
  assert.equal(AIMANT_COEUR, 24);
  assert.deepEqual(ou(75.5, 52.5), [75, 52]); assert.deepEqual(ou(55.5, 52.5), [55, 52]);
  assert.deepEqual(ou(75.5, 49.5), [75, 52], '15 px au-dessus du couloir'); assert.deepEqual(ou(75.5, 48.1), [75, 52], '23,4 px'); assert.equal(ou(75.5, 47.9), null, '24,6 px'); assert.equal(ou(75.5, 48.1, 0), null, 'la croix vise sa cellule');
  assert.deepEqual(ou(55.5, 55.2, 20), [55, 55], 'le couloir d\'en bas, touché : le bras est derrière un mur');
});

test('230 (a) : le trajet entier se dessine : plein dans le corps, en tirets au-delà ; ses pas se comptent jusqu\'au bout, sans « ou plus »', () => {
  const v = envoye(VA, 52), c = cameraDe(v), f = scene(v, { lentille: 0 }, c).fleche;
  assert.equal(ordreDuCoeur(v, 0), 28); assert.equal(coeurAttendCorps(v, 0), false);
  assert.deepEqual([f.trait, f.pas, f.plein, net(f.texte)], [true, 28, 14, 'Ton cœur va où tu l\'envoies : 28 pas']);
  ORDRE.forEach(([x, y], k) => { const p = versEcran(c, x + 0.5, y + 0.5); assert.ok(Math.hypot(f.px[k] - p.x, f.py[k] - p.y) <= 0.75, `pas ${k}`); });
  // un trajet de 150 pas (le Dédale) se compte en entier, et l'étiquette reste près du cœur
  const long = lire({}); long.trajets.set(ligneTrajet(VA, [...segment(52, 52, 66, 52), ...segment(67, 52, 100, 52), ...segment(100, 53, 100, 100), ...segment(99, 100, 46, 100)], 14), 0);
  const g = scene(long, { lentille: 0 }, cameraDe(long, 1400, 966, 20)).fleche, p = versEcran(cameraDe(long, 1400, 966, 20), 52.5, 52.5);
  assert.equal(g.pas, 150); assert.equal(net(g.texte), 'Ton cœur va où tu l\'envoies : 150 pas'); assert.ok(Math.abs(g.y - p.y) < 120, `à ${g.y - p.y} px du cœur`);
});

test('230 (a) : au bout de son corps, il attend, et tout l\'écran le dit : sa flèche, sa feuille, sa phrase ; repu ou affamé', () => {
  const DIT = 'Ton cœur attend que ton corps avance';
  for (const o of [{}, { faim: 5, tresor: [0, 0, 0] }, { repu: 1 }]) {
    const v = envoye(ATTEND, 66, o); v.echeances.set([4, 240, -1, 66, 52, 5], 0);
    assert.equal(coeurAttendCorps(v, 0), true); assert.equal(ordreDuCoeur(v, 0), 14);
    const f = scene(v, { lentille: 0 }, cameraDe(v)).fleche; assert.deepEqual([f.trait, f.pas, f.plein, net(f.texte)], [true, 14, 0, DIT]);
    const g = scene(v, { lentille: 0 }, cameraDe(v, 390, 844)).fleche; assert.equal(net(g.texte), 'Ton cœur attend ton corps');
    assert.match(net([feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur'] }).pourquoi].flat().join('\n')), new RegExp(`${DIT}\\.`));
    const r = creerRessenti(); r.trame(v); assert.deepEqual(r.modele.coeurs, [], 'aucun mot de sa faim par-dessus');
  }
  assert.equal(net(phraseCoeur({ ordre: 14, attend: true })), `${DIT}.`); assert.equal(net(phraseCoeur({ ordre: 14 })), 'Ton cœur va où tu l\'envoies : 14 pas.');
});

test('230 (b) : les fins d\'un ordre s\'annoncent une fois chacune ; l\'attente aussi, une fois par ordre ; celles d\'une rivale jamais', () => {
  const E = F.EVENEMENTS, dites = (v, r) => { r.trame(v); return r.annonces().filter(a => /^coeur\./.test(a.cle)).map(a => net(a.texte)); };
  const avec = (tic, etat, ev = []) => { const v = etat === 0 ? lire({ tic, evenements: ev.map(([type, a1, a2, a3]) => ({ type, a1, a2, a3 })) }) : envoye(etat, etat === ATTEND ? 66 : 60); v.tic = tic; return v; };
  const r = creerRessenti();
  assert.deepEqual(dites(avec(300, VA), r), []); assert.deepEqual(dites(avec(301, ATTEND), r), ['Ton cœur attend que ton corps avance.']); assert.deepEqual(dites(avec(302, ATTEND), r), []);
  assert.deepEqual(dites(avec(303, VA), r), []); assert.deepEqual(dites(avec(304, ATTEND), r), [], 'le bras avance pas à pas : une fois par ordre');
  assert.deepEqual(dites(avec(305, 0, [[E.coeurArrive, 0, 0, 5000]]), r), ['Ton cœur est arrivé.']);
  assert.deepEqual(dites(avec(306, 0, [[E.coeurArrete, 0, 0, 5000]]), r), ['Ton cœur s\'arrête : plus de chemin.']);
  assert.deepEqual(dites(avec(307, ATTEND), r), ['Ton cœur attend que ton corps avance.'], 'un autre ordre');
  // la trame ne porte que les fins de tes ordres, même si la règle en publiait d'autres
  const P = creerPartie(lieuDedale(), { graine: 1 }), lecteur = F.creerLecteur(); avancerPartie(P, 1); for (let q = prendreTrame(P); q; q = prendreTrame(P)) rendreTrame(P, q.buffer);
  for (const org of [1, 2]) publier(mondeDe(P), 'coeurArrive', { org, coeur: 0, cellule: 5000 + org }); avancerPartie(P, 1);
  const V = lecteur.lire(prendreTrame(P).buffer).evenements, fins = []; for (let k = 0; k < V.length; k += F.EV_LARGEUR) if (V[k + F.EV_TYPE] === E.coeurArrive) fins.push(V[k + F.EV_A3]); assert.deepEqual(fins, [5001]);
});

test('230 (a, c) : l\'aperçu dit le trajet entier : ce qu\'il paie, ce qui est gratuit, et ce que ton corps doit encore pousser', () => {
  const dit = o => net(feuilleCoeurActe2({ tresor: 60, plafond: 60, repu: false, faim: 0, surplus: 0, apercu: { restants: 0, refus: false, coeur: 0, auDela: 0, payes: 0, ...o } }).pourquoi.at(-1)).replace('Déplacement : ', '');
  assert.equal(dit({ pas: 25, payes: 25, duree: 250, cout: 50000 }), '25 pas · 50 S, tu en as 60 · 25 s');
  assert.equal(dit({ pas: 25, duree: 1500, cout: 0 }), '25 pas · gratuit · environ 2 min 30');
  assert.equal(dit({ pas: 25, payes: 12, duree: 900, cout: 24000 }), '25 pas · 24 S pour 12, les 13 autres gratuits et lents · environ 1 min 30', 'les deux moitiés');
  assert.equal(dit({ pas: 25, payes: 24, duree: 300, cout: 48000 }), '25 pas · 48 S pour 24, l\'autre gratuit et lent · 30 s');
  assert.equal(dit({ pas: 25, auDela: 37, payes: 25, duree: 250, cout: 50000 }), '25 pas · 50 S, tu en as 60 · 25 s, puis il attend que ton corps avance : encore 37 pas');
  assert.equal(dit({ pas: 0, auDela: 37, duree: 1, cout: 0 }), 'il attend ici que ton corps avance : encore 37 pas');
  assert.equal(dit({ pas: 0, duree: 1, cout: 0 }), 'il y est déjà');
  assert.equal(dit({ pas: 25, duree: -1, cout: 50000 }), '25 pas · ce bras se retire avant : il attendra au bout');
  for (const o of [{ pas: 25, payes: 12, duree: 900, cout: 24000 }, { pas: 25, auDela: 37, payes: 25, duree: 250, cout: 50000 }, { pas: 0, auDela: 37, duree: 1, cout: 0 }, { pas: 0, duree: 1, cout: 0 }, { pas: 25, duree: -1, cout: 0 }]) { const t = dit(o), m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('230 (a) : l\'aperçu trace le trajet avant [Confirmer] : plein dans le corps, en tirets au-delà, de la place du cœur à la cible ; la fiche en lit les pas au champ 60', () => {
  const v = lire({}), c = cameraDe(v), cible = 52 * v.W + 80, etat = { lentille: 0, feuille: { genre: 'coeur', rang: 0, x: 80, y: 52 }, fantome: { type: 'deplacerCoeur', coeur: 0, x: 80, y: 52 } };
  v.apercuActe.set([F.COMMANDES.deplacerCoeur, cible, 14, 0, 1, 140, 28000, 0], 0);
  const l = ligneTrajet(VA, ORDRE, 14); l[F.TJ_COURUS] = 14; v.trajets.set(l, F.TJ_APERCU * F.TJ_LARGEUR);
  const o = scene(v, etat, c).ordres, trouve = g => o.chemins.find(k => k.genre === g), plein = trouve('coeur'), loin = trouve('coeurLoin'), p = ([x, y]) => versEcran(c, x + 0.5, y + 0.5);
  assert.deepEqual([plein?.n, loin?.n], [15, 15]);
  for (const [k, q, a] of [[plein, 0, ORDRE[0]], [plein, 14, ORDRE[14]], [loin, 0, ORDRE[14]], [loin, 14, ORDRE[28]]]) assert.ok(Math.hypot(k.xs[q] - p(a).x, k.ys[q] - p(a).y) < 1);
  const f = net([feuilleDe(v, etat.feuille, { notions: ['deplacerCoeur'] }).pourquoi].flat().join('\n')); assert.match(f, /14 pas · 28 S, tu en as 10 · 14 s, puis il attend que ton corps avance : encore 14 pas/);
  v.trajets.fill(0); v.apercuActe.fill(0); assert.equal(scene(v, etat, c).ordres.chemins.length, 0, 'sans aperçu, plus de trait');
});

test('T3-1 : les phrases neuves passent le lexique, sans tiret long', () => {
  for (const t of ['Ton cœur attend que ton corps avance.', 'Ton cœur attend ton corps', 'Ton cœur est arrivé.', 'Ton cœur s\'arrête : plus de chemin.', 'Ton cœur ne peut pas aller là : aucun passage n\'y mène.', 'Touche où mener le cœur, même plus loin que ton corps.', 'Cœur : touche où l\'envoyer, même plus loin que ton corps']) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});
