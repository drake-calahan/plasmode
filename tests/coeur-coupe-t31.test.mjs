// J3, lot T3-1 (jugement 3 de la décision 230) : un cœur qui attend au bout de son morceau, coupé du reste de ton corps, ne verra jamais ce corps avancer jusqu'à lui. L'écran disait « Ton cœur attend
// que ton corps avance » ; deux parties de Premier contact y ont perdu leur cœur, au bout de 18 et de 35 pouls. Il dit « Ton cœur est coupé de ton corps », et quoi faire : [Relier] et ses deux touchers, ou,
// là où aucun passage ne se relie, toucher l'autre part (un Appel la recoud). Partout où l'attente se disait : la ligne du bas, l'étiquette de sa flèche, sa feuille, sa phrase à la souris.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t31.mjs (K).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner } from '../src/interface/camera.js';
import { scene } from '../src/interface/lentilles.js';
import { coeurAttendCorps, coeurCoupe } from '../src/interface/vue-ecran.js';
import { apercuRelier } from '../src/interface/relier.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { disposition, feuilleDe, modeleHud } from '../src/interface/hud.js';
import { phraseCoeur } from '../src/interface/textes/signes.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lireLieu } from './aides/s1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('\u2019', '\'');
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const { va: VA, attend: ATTEND } = F.ETATS_TRAJET;
/** Une vue : `corps`, `murs`, et ton cœur à (66, 52), au bout de son morceau, envoyé à (80, 52). */
function vue(corps, { murs = [], etat = ATTEND, tic = 300, x = 80 } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps, etrangers: murs.map(([x, y]) => [x, y, F.PROPRIO_MUR]), tic, bilan: { S: { surplus: 20 } }, coeurs: [{ x: 66, y: 52, tresor: [10, 0, 0], plafond: [60, 0, 0] }] }));
  if (etat !== 0) { v.trajets[F.TJ_ETAT] = etat; v.trajets[F.TJ_X] = x; v.trajets[F.TJ_Y] = 52; v.trajets[F.TJ_AU_DELA] = x - 66; } return v;
}
const SIEN = segment(58, 52, 66, 52), LOIN = goutte(44, 52), ENTIER = [...LOIN, ...segment(44, 52, 57, 52), ...SIEN];   // son morceau, neuf cellules ; l'autre, quarante, son bord à (47, 52)
const COUPE = [...LOIN, ...SIEN], BAVARD = 'Ton cœur est coupé de ton corps', RELIER = `${BAVARD}. [Relier] : touche les deux bords du trou.`, TOUCHER = `${BAVARD}. Touche l'autre part pour la recoudre.`;
const etiquette = (v, L, H) => net(scene(v, { lentille: 0 }, cameraDe(v, L, H)).fleche.texte), fiche = v => net([feuilleDe(v, { genre: 'coeur', rang: 0 }, { notions: ['deplacerCoeur', 'relier'] }).pourquoi].flat()[0]);

test('jugement 3 : coupé de son corps, ton cœur le dit, avec [Relier] et ses deux touchers ; relié, il attend que ton corps avance', () => {
  const v = vue(COUPE), w = vue(ENTIER); assert.deepEqual([coeurAttendCorps(v, 0), coeurCoupe(v, 0), coeurCoupe(w, 0)], [true, 1, 0]);
  assert.equal(etiquette(v), BAVARD); assert.equal(etiquette(v, 390, 844), BAVARD); assert.equal(etiquette(v, 320, 640), 'Ton cœur est coupé'); assert.equal(fiche(v), RELIER);
  assert.equal(etiquette(w), 'Ton cœur attend que ton corps avance'); assert.equal(fiche(w), 'Ton cœur attend que ton corps avance.');
  assert.equal(net(phraseCoeur({ ordre: 14, attend: true, coupe: 1 })), RELIER); assert.equal(net(phraseCoeur({ ordre: 14, attend: true, coupe: 2 })), TOUCHER); assert.equal(net(phraseCoeur({ ordre: 14, attend: true })), 'Ton cœur attend que ton corps avance.');
  for (const t of [RELIER, TOUCHER, 'Ton cœur est coupé']) { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); }
});

test('jugement 3 : le geste est vrai : les deux bords du trou, [Relier] les joint ; un trou de plus de vingt cellules, ou un mur, et l\'écran ne nomme plus [Relier]', () => {
  const v = vue(COUPE); assert.equal(apercuRelier(v, [58, 52], [47, 52]).refus, null, 'ce que la phrase promet');
  const large = n => vue([...goutte(57 - n - 4, 52), ...SIEN]);   // (la goutte de quarante va trois ou quatre cellules plus loin que son centre)
  for (let n = 14; n <= 26; n++) { const u = large(n), P = u.proprio; let b = 57; while (P[52 * u.W + b] !== F.JOUEUR) b--; const r = apercuRelier(u, [58, 52], [b, 52]); assert.equal(coeurCoupe(u, 0), r.refus === null ? 1 : 2, `${57 - b} cellules`); }
  const mur = segment(52, 1, 52, 102), m = vue(COUPE, { murs: mur }); assert.notEqual(apercuRelier(m, [58, 52], [47, 52]).refus, null); assert.equal(coeurCoupe(m, 0), 2); assert.equal(fiche(m), TOUCHER);
  const couloir = [...segment(46, 50, 68, 50), ...segment(46, 54, 68, 54)], coins = (...q) => { const c = vue([...segment(38, 52, 48, 52), ...SIEN], { murs: [...couloir, ...q] }); assert.equal(coeurCoupe(c, 0), apercuRelier(c, [58, 52], [48, 52]).refus === null ? 1 : 2); return coeurCoupe(c, 0); };
  assert.deepEqual([coins([52, 51], [52, 52]), coins([52, 51], [52, 52], [53, 53])], [1, 2], 'deux murs qui se touchent par un coin ferment le trou');
  for (const nom of ['contact', 'lampe', 'dedale']) { const l = lireLieu(nom); assert.ok([...l.notions, ...l.aides].includes('deplacerCoeur') && [...l.notions, ...l.aides].includes('relier') && l.ordres.includes('relier'), `${nom} : là où un cœur s'envoie, [Relier] est à la barre`); }
});

test('jugement 3 : il ne l\'est pas : son morceau est le plus gros, l\'autre n\'est qu\'une miette, les deux se touchent, ou il a encore un pas à faire', () => {
  assert.equal(coeurCoupe(vue([...goutte(62, 52), ...SIEN, ...segment(40, 52, 47, 52)]), 0), 0, 'un bras coupé, et le corps avec lui : « Bras coupé » le dit');
  assert.equal(coeurCoupe(vue([[66, 52], [65, 52], ...segment(40, 52, 43, 52)]), 0), 0, 'quatre cellules ne font pas un corps (190 e)'); assert.equal(coeurCoupe(vue([[66, 52], [65, 52], ...segment(40, 52, 44, 52)]), 0), 1);
  const colle = vue([...goutte(54, 52), ...SIEN]); assert.equal(coeurCoupe(colle, 0), 0);
  const cote = vue(ENTIER); cote.veines.fill(0, (52 * cote.W + 57) * F.VE_LARGEUR + F.VE_D, (52 * cote.W + 57) * F.VE_LARGEUR + F.VE_D + 4); assert.equal(coeurCoupe(cote, 0), 0, 'sans veine de l\'une à l\'autre, mais côte à côte : elles se referment seules');
  assert.equal(coeurCoupe(vue(COUPE, { etat: VA }), 0), 0); assert.equal(coeurCoupe(vue(COUPE, { etat: 0 }), 0), 0); assert.equal(coeurCoupe(vue(COUPE), 1), 0, 'pas de cœur à ce rang');
});

test('jugement 3 : la feuille ouverte se relit d\'une trame à l\'autre (modeleHud, `sortie`) : en route, il attend, il est coupé, ce trou est trop grand, et retour ; sans [Cœur] aussi, chaque fois ce que dit la feuille neuve', () => {
  const mur = segment(52, 1, 52, 102), T = [[ENTIER, { etat: VA }], [ENTIER, {}], [COUPE, {}], [COUPE, { murs: mur }], [ENTIER, {}], [COUPE, {}], [ENTIER, { etat: 0 }]], dits = [];
  const d = disposition(1400, 966, { j2: true }), feuille = { genre: 'coeur', rang: 0 }, camera = cameraDe(vue(ENTIER)); let sortie;
  for (const notions of [null, [], ['deplacerCoeur', 'relier']]) for (const [k, [corps, o]] of T.entries()) {
    const v = vue(corps, { tic: 300 + k, ...o }), ligne = m => net([m.feuille.pourquoi].flat().join(' | ')); sortie = modeleHud({ vue: v, etat: { feuille }, camera, disposition: d, notions }, sortie);
    assert.equal(ligne(sortie), ligne(modeleHud({ vue: v, etat: { feuille }, camera, disposition: d, notions })), `image ${k}`); dits.push(ligne(sortie).split(' | ')[0]);
  }
  const ATTENTE = 'Ton cœur attend que ton corps avance.', six = ['Ton cœur va où tu l\'envoies : 14 pas.', ATTENTE, RELIER, TOUCHER, ATTENTE, RELIER]; assert.deepEqual(dits.filter((_, k) => k % 7 !== 6), [...six, ...six, ...six]);
});

test('jugement 3 : la ligne du bas le dit une fois par ordre, quand il est coupé depuis deux secondes ; l\'attente qu\'il a dite avant ne le tait pas, et rien ne se redit', () => {
  const r = creerRessenti(), dites = v => { r.trame(v); return r.annonces().filter(a => /^coeur\./.test(a.cle)).map(a => net(a.texte)); };
  assert.deepEqual(dites(vue(ENTIER, { tic: 300 })), ['Ton cœur attend que ton corps avance.']);
  const lu = []; for (let tic = 301; tic <= 330; tic++) lu.push(...dites(vue(COUPE, { tic })).map(t => [tic, t])); assert.deepEqual(lu, [[321, RELIER]]);
  assert.deepEqual(dites(vue(ENTIER, { tic: 331 })), []); for (let tic = 332; tic <= 370; tic++) assert.deepEqual(dites(vue(COUPE, { tic })), [], 'le même ordre');
  // un autre ordre, coupé depuis longtemps : dit aussitôt, sans l'attente d'abord ; recousu avant deux secondes, c'est l'attente qui se dit
  assert.deepEqual(dites(vue(COUPE, { tic: 371, x: 81 })), [RELIER]); assert.deepEqual(dites(vue(ENTIER, { tic: 372, x: 81 })), []);
  const bref = []; for (let tic = 401; tic <= 430; tic++) bref.push(...dites(vue(tic < 411 ? COUPE : ENTIER, { tic, x: 82 })).map(t => [tic, t])); assert.deepEqual(bref, [[411, 'Ton cœur attend que ton corps avance.']]);
});
