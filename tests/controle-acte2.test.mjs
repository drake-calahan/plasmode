// J3-92, la table état × geste de l'acte II (cahier du jalon 3, partie 5 § 3.2 et § 3.3 ; décision 106 f ; lot I4) : des
// suites d'entrées rejouées par controle.js sur des trames fabriquées (tests/aides/rivale-acte2.mjs, bancRivale), une par
// case de la table du § 3.3 pour les étapes T1 à T5 du Troc, et une par ligne neuve des gestes sans étape (Retenue,
// Déplacer le cœur, vouer, Sphincter, [Passer] des lots I1 à I3 ; Accepter, Tribut, Pacte, Fusionner du lot I4).
// L'état du Troc se lit sur la feuille du contrôle (etat().feuille) : genre 'troc', etape (1 à 5), k1, montant (x), k2,
// y (envoyé), avant (le y d'avant [Refaire]), issue (null, { genre: 'troc' } ou { genre: 'refus', raison }).
// Seuil (§ 10.B, J3-92) : chaque case rend la commande, l'état ou le refus écrit de la table. Un toucher hors de la
// feuille aux étapes 1 à 4 perd la saisie et n'envoie rien ; [Refaire] garde k1, x et k2 ; une pioche ouverte à l'étape
// 2 rend la feuille à l'étape 2 à sa fermeture.
// Mutation nommée (§ 10.B) : un toucher hors de la feuille à l'étape 3 qui garde la saisie doit faire échouer l'essai
// « T1 à T3 : un toucher hors de la feuille … ».
// Cases que le cahier n'écrit pas (Choix du lot I4, au directeur, 106 f) : [Confirmer] refusé tant que le champ 45 ne
// porte pas l'aperçu de ce Troc (y inconnu) ; [Refaire] seulement après un refus ; à l'étape 2, un montant au-delà du
// trésor du cœur qui traite est refusé ; au Tribut, le nutriment et le montant se choisissent d'un même toucher (bouton
// k : k1 = ⌊k / 3⌋, x = 20, 40, 80 pour k mod 3 = 0, 1, 2) ; Pouls ou pioche aux étapes 1 à 3 et 5 gardent la feuille et
// la rendent à leur fermeture.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { bancRivale, vueRivale, CARTE_SANS_CONTACT, TOUTES } from './aides/rivale-acte2.mjs';
// (lot I4b, m2 ; forme d'avant : sans vueRivale ni cet import de vue-ecran.js)
import { coeurQuiTraite, tresorCoeur, contactAvec } from '../src/interface/vue-ecran.js';

const NOTIONS = [...TOUTES, 'cran', 'coupe', 'retenue', 'deplacerCoeur', 'citerne', 'bouche', 'sphincter'];
// l'épingle avec proposition sur le sol, en (9, 5) ; la rivale en (5..6, 1..3)
const EPINGLE = [[2, 11, 9, 5, 0, 780]];
const banc = (o = {}) => bancRivale(o.notions ?? NOTIONS, { intentions: EPINGLE, ...o });
// l'aperçu du Troc S → P (k1 0, x 20, k2 1) au champ 45 : y = 7, aucun refus prévu
const APERCU = (y = 7, raison = 0) => ({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 20, 1, y, 0, raison] } });
const TROC = { type: 'traiter', cible: 2, acte: 'troc', k1: 0, x: 20, k2: 1 };

// la feuille de Troc à l'étape e (1 à 4) : rivale, [Troc], puis k1 = 0, x = 20 (bouton 0), k2 = 1 selon l'étape
function jusqua(b, e) {
  b.toucher(5, 1);
  assert.equal(b.feuille()?.genre, 'rivale', 'la feuille de la rivale');
  assert.ok(b.bouton('troc'), '[Troc]');
  if (e >= 2) assert.ok(b.bouton('donne', 0), 'k1 = S');
  if (e >= 3) assert.ok(b.bouton('montant', 0), 'x = 20');
  if (e >= 4) assert.ok(b.bouton('demande', 1), 'k2 = P');
  assert.equal(b.feuille()?.etape, e, `étape ${e}`);
  return b;
}
const saisie = f => (f ? [f.genre, f.etape, f.k1, f.montant, f.k2] : null);

test('J3-91/J3-92 (Troc) : rivale, [Troc], k1, x, k2, [Confirmer] — 6 touchers ; le fantôme part à k2, la commande porte le y du champ 45', () => {
  const b = jusqua(banc(), 3);
  assert.deepEqual(saisie(b.feuille()), ['troc', 3, 0, 20, undefined]);
  assert.equal(b.ctl.etat().fantome, null, 'aucun fantôme avant k2');
  assert.ok(b.bouton('demande', 1));
  assert.deepEqual(b.ctl.etat().fantome, TROC, 'le fantôme du Troc, sans y');
  assert.deepEqual(b.lances, [TROC]);
  assert.equal(b.feuille().etape, 4);
  // T4 : [Confirmer] attend l'aperçu de ce Troc au champ 45
  // (correction avant le code : le toucher refusé n'est pas compté dans les 6 ; forme d'avant : « b.bouton('confirmer') »,
  // qui le comptait)
  assert.equal(b.ctl.bouton('confirmer'), false, '[Confirmer] refusé sans aperçu (y inconnu)');
  b.trame(APERCU(7));
  assert.ok(b.bouton('confirmer'), '[Confirmer]');
  assert.deepEqual(b.soumis, [{ ...TROC, y: 7 }], 'la commande avec y');
  assert.ok(b.touchers() <= 6, `${b.touchers()} touchers`);
  assert.equal(b.touchers(), 6);
  assert.deepEqual([b.feuille().genre, b.feuille().etape, b.feuille().y], ['troc', 5, 7], 'T5 : envoyé');
  assert.equal(b.ctl.etat().fantome, null);
});

test('J3-92 (T4) : [Confirmer] grisé quand le champ 45 prévoit un refus (22 « Troc refusé » à y = 0, 23 « pas de contact »)', () => {
  for (const raison of [22, 23]) {
    const b = jusqua(banc(), 4);
    b.trame(APERCU(0, raison));
    assert.equal(b.bouton('confirmer'), false, `refus prévu ${raison}`);
    assert.deepEqual(b.soumis, []);
    assert.deepEqual(b.ctl.etat().fantome, TROC, 'le fantôme reste en attente');
  }
  // un aperçu d'un autre Troc (k2 différent) n'est pas celui-ci
  const b = jusqua(banc(), 4);
  b.trame({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 20, 0, 9, 0, 0] } });
  assert.equal(b.bouton('confirmer'), false, 'aperçu d\'un autre Troc');
});

test('J3-92 (T1 à T3) : un toucher hors de la feuille (sol, corps, épingle) la ferme et perd la saisie, sans rien envoyer', () => {
  for (const e of [1, 2, 3]) for (const [x, y, ou] of [[9, 7 - 1, 'sol'], [2, 2, 'corps'], [9, 5, 'épingle']]) {
    const b = jusqua(banc(), e);
    b.toucher(x, y);
    assert.notEqual(b.feuille()?.genre, 'troc', `étape ${e}, ${ou} : la feuille de Troc est fermée`);
    assert.deepEqual(b.soumis, [], `étape ${e}, ${ou} : rien envoyé`);
    // la saisie est perdue : rouvrir la rivale et [Troc] repart de l'étape 1, sans k1 ni x
    if (b.feuille()) b.toucher(9, 6);
    b.toucher(5, 1); b.bouton('troc');
    assert.deepEqual(saisie(b.feuille()), ['troc', 1, undefined, undefined, undefined], `étape ${e}, ${ou} : saisie perdue`);
  }
});

test('J3-92 (T4) : un toucher hors de la feuille ou un glisser annule le fantôme, ferme la feuille, perd la saisie', () => {
  const b = jusqua(banc(), 4);
  b.toucher(9, 6);
  assert.equal(b.ctl.etat().fantome, null); assert.equal(b.feuille(), null);
  assert.equal(b.annules.length, 1, 'le fantôme annulé');
  assert.deepEqual(b.soumis, []);
  const g = jusqua(banc(), 4);
  g.glisser([2, 2], [9, 6]);
  assert.equal(g.ctl.etat().fantome, null); assert.equal(g.feuille(), null);
  assert.ok(g.soumis.every(c => c.type !== 'traiter'), 'aucun Troc envoyé');
  // T1 à T3 : le glisser ferme la feuille et pose l'Appel, jamais un Troc. Refondu (décision 155 b, D1) ; ancienne forme :
  //   assert.deepEqual(h.soumis, [], 'le glisser qui ferme ne pose pas d\'Appel');
  const h = jusqua(banc(), 2);
  h.glisser([2, 2], [9, 6]);
  assert.notEqual(h.feuille()?.genre, 'troc');
  assert.deepEqual(h.soumis.map(c => c.type), ['appeler'], 'le glisser qui ferme pose son Appel');
});

test('J3-92 (T5) : l\'issue au tic suivant — l\'événement troc, ou le refus 21 « y changé » et [Refaire] qui revient à T4 avec k1, x, k2 gardés', () => {
  const ok = jusqua(banc(), 4);
  ok.trame(APERCU(7)); ok.bouton('confirmer');
  assert.equal(ok.feuille().issue, null, 'envoyé, sans issue');
  assert.equal(ok.bouton('refaire'), false, '[Refaire] seulement après un refus');
  ok.trame({ tic: 601, en_plus: { evenements: [{ type: 'troc', a1: 2, a2: 0 + 4 * 1 + 16 * 20, a3: 4 * 7 + 1 }] } });
  assert.deepEqual(ok.feuille().issue, { genre: 'troc' });
  // une trame plus tard sans événement garde l'issue
  ok.trame({ tic: 602 });
  assert.deepEqual(ok.feuille().issue, { genre: 'troc' });
  const b = jusqua(banc(), 4);
  b.trame(APERCU(7)); b.bouton('confirmer');
  b.trame({ tic: 601, en_plus: { evenements: [{ type: 'refus', a1: F.COMMANDES.traiter, a2: 21, a3: 0 }] } });
  assert.deepEqual(b.feuille().issue, { genre: 'refus', raison: 21 });
  const avant = b.touchers();
  assert.ok(b.bouton('refaire'), '[Refaire]');
  assert.deepEqual(saisie(b.feuille()), ['troc', 4, 0, 20, 1], 'k1, x, k2 gardés');
  assert.equal(b.feuille().avant, 7, 'le y d\'avant');
  assert.deepEqual(b.ctl.etat().fantome, TROC, 'le fantôme relancé');
  b.trame({ tic: 602, ...APERCU(5) });
  assert.ok(b.bouton('confirmer'));
  assert.equal(b.touchers() - avant, 2, '[Refaire] en ajoute 2');
  assert.deepEqual(b.soumis.at(-1), { ...TROC, y: 5 }, 'le nouveau y');
  // T5 : un toucher hors de la feuille la ferme (la commande est partie)
  b.toucher(9, 6);
  assert.equal(b.feuille(), null);
});

test('J3-92 ([‹]) : revient d\'une étape aux étapes 2 à 4 (T4 : annule le fantôme) ; rien aux étapes 1 et 5', () => {
  const b = jusqua(banc(), 4);
  assert.ok(b.bouton('retour'));
  assert.deepEqual(saisie(b.feuille()), ['troc', 3, 0, 20, undefined], 'T4 → T3');
  assert.equal(b.ctl.etat().fantome, null); assert.equal(b.annules.length, 1);
  assert.ok(b.bouton('retour'));
  assert.deepEqual(saisie(b.feuille()), ['troc', 2, 0, undefined, undefined], 'T3 → T2');
  assert.ok(b.bouton('retour'));
  assert.deepEqual(saisie(b.feuille()), ['troc', 1, undefined, undefined, undefined], 'T2 → T1');
  assert.equal(b.bouton('retour'), false, 'T1 : rien');
  const c = jusqua(banc(), 4);
  c.trame(APERCU(7)); c.bouton('confirmer');
  assert.equal(c.bouton('retour'), false, 'T5 : rien');
  assert.equal(c.feuille().etape, 5);
});

test('J3-92 (T2) : un montant au-delà du trésor du cœur qui traite est refusé ; un nutriment hors jeu aussi (T1, T3)', () => {
  const b = jusqua(banc(), 2);   // trésor S du cœur : 40
  assert.equal(b.bouton('montant', 2), false, '80 > 40');
  assert.equal(b.feuille().etape, 2);
  assert.ok(b.bouton('montant', 1), '40 ≤ 40');
  assert.equal(b.bouton('demande', 0), false, 'k2 = k1 refusé');
  assert.equal(b.bouton('demande', 2), false, 'M hors jeu (K = 2)');
  const c = jusqua(banc(), 1);
  assert.equal(c.bouton('donne', 2), false, 'M hors jeu');
  assert.ok(c.bouton('donne', 1), 'P (trésor 12)');
  assert.equal(c.bouton('montant', 0), false, '20 > 12');
});

test('J3-92 (contact perdu) : aux étapes 1 à 3 la feuille écrit « pas de contact » et ses boutons sont refusés ; à T5 l\'issue s\'affiche', () => {
  for (const e of [1, 2, 3]) {
    const b = jusqua(banc(), e);
    b.trame({ carte: CARTE_SANS_CONTACT });
    assert.equal(b.feuille()?.genre, 'troc', `étape ${e} : la feuille reste`);
    const nom = e === 1 ? 'donne' : e === 2 ? 'montant' : 'demande', k = e === 3 ? 1 : 0;
    assert.equal(b.bouton(nom, k), false, `étape ${e} : [${nom}] refusé`);
    assert.equal(b.feuille().etape, e);
  }
});

test('J3-92 (Pouls, Lentille, Temps, Lame) : T1 à T3 Pouls garde la feuille et la rend ; T4 Pouls et Lentille ne font rien ; Lame ferme et arme', () => {
  const b = jusqua(banc(), 2);
  assert.ok(b.bouton('pouls'));
  assert.equal(b.feuille()?.genre, 'pouls', 'le panneau Pouls');
  assert.ok(b.bouton('pouls'));
  assert.deepEqual(saisie(b.feuille()), ['troc', 2, 0, undefined, undefined], 'la feuille rendue à l\'étape 2');
  assert.ok(b.bouton('pause')); assert.ok(b.bouton('pause'));
  assert.deepEqual(saisie(b.feuille()), ['troc', 2, 0, undefined, undefined], 'Temps : feuille gardée');
  assert.ok(b.bouton('plus'));
  assert.equal(b.feuille()?.etape, 2, '+ : feuille gardée');
  const q = jusqua(banc(), 4);
  assert.equal(q.bouton('pouls'), false, 'T4 : Pouls ne fait rien');
  assert.equal(q.bouton('lentille'), false, 'T4 : Lentille ne fait rien');
  assert.equal(q.bouton('pause'), false, 'T4 : Temps ne fait rien');
  assert.deepEqual(q.ctl.etat().fantome, TROC, 'le fantôme gardé');
  assert.ok(q.bouton('plus'), 'T4 : + change de palier');
  assert.deepEqual(q.ctl.etat().fantome, TROC, 'fantôme gardé au palier');
  const l = jusqua(banc(), 3);
  assert.ok(l.bouton('lame'));
  assert.equal(l.ctl.etat().lame, true, 'la Lame armée');
  assert.notEqual(l.feuille()?.genre, 'troc', 'la feuille fermée');
  const m = jusqua(banc(), 4);
  assert.ok(m.bouton('lame'));
  assert.equal(m.ctl.etat().fantome, null, 'T4 : la Lame annule le fantôme');
});

// la pioche ouverte au champ 30 (trois cartes)
const PIOCHE = etat => ({ j2: { pioche: [[etat, 3, 0, 3, 0, -1, -1, 1, -1, -1, 3, 0, 0, 0, 0, 0, 0, -1, -1, -1]] } });

test('J3-92 (pioche) : ouverte à l\'étape 2, elle prend le dessus ; à sa fermeture la feuille rouvre à l\'étape 2, choix gardés ; à T4 elle attend', () => {
  const b = jusqua(banc(), 2);
  b.trame(PIOCHE(F.PI_OUVERTE));
  assert.ok(b.ctl.etat().pioche, 'la pioche ouverte');
  assert.equal(b.feuille(), null, 'la feuille sous la pioche');
  b.trame(PIOCHE(F.PI_FERMEE));
  assert.equal(b.ctl.etat().pioche, null);
  assert.deepEqual(saisie(b.feuille()), ['troc', 2, 0, undefined, undefined], 'la feuille à l\'étape 2');
  const q = jusqua(banc(), 4);
  q.trame(PIOCHE(F.PI_OUVERTE));
  assert.equal(q.ctl.etat().pioche, null, 'T4 : la pioche attend');
  assert.deepEqual(q.ctl.etat().fantome, TROC);
  q.trame({ ...PIOCHE(F.PI_OUVERTE), ...APERCU(7) });
  assert.ok(q.bouton('confirmer'), 'T4 : [Confirmer] avec la pioche en attente');
  q.trame(PIOCHE(F.PI_OUVERTE));
  assert.ok(q.ctl.etat().pioche, 'T5 : la pioche prend le dessus');
});

test('J3-91/J3-92 (Accepter) : l\'épingle, [Accepter], [Confirmer] — 3 touchers ; un toucher hors de la feuille annule', () => {
  const b = banc();
  b.toucher(9, 5);
  assert.deepEqual([b.feuille()?.genre, b.feuille()?.org], ['epingleRivale', 2]);
  assert.ok(b.bouton('accepter'));
  assert.deepEqual(b.ctl.etat().fantome, { type: 'accepter', rivale: 2 });
  b.trame({ j3: { apercuActe: [F.COMMANDES.accepter, 2, 0, 12, 1, 40, 0, 0] } });
  assert.ok(b.bouton('confirmer'));
  assert.deepEqual(b.soumis, [{ type: 'accepter', rivale: 2 }]);
  assert.equal(b.touchers(), 3);
  const c = banc();
  c.toucher(9, 5); c.bouton('accepter'); c.toucher(2, 2);
  assert.equal(c.ctl.etat().fantome, null); assert.deepEqual(c.soumis, []);
  // hors de la fenêtre, ou sans la notion troc : refusé
  const d = banc({ tic: 780 });
  d.toucher(9, 5);
  assert.equal(d.bouton('accepter'), false, 'fenêtre fermée');
  const e = banc({ notions: ['appel', 'morsure'] });
  e.toucher(9, 5);
  assert.equal(e.bouton('accepter'), false, 'sans la notion troc');
});

test('J3-91/J3-92 (Tribut, Pacte, Fusionner) : rivale, l\'acte (Tribut : le montant), [Confirmer] — 4, 3 et 3 touchers ; refus prévu : [Confirmer] grisé', () => {
  const t = banc();
  t.toucher(5, 1);
  assert.ok(t.bouton('tribut'));
  assert.equal(t.feuille()?.genre, 'tribut');
  assert.ok(t.bouton('tributMontant', 1), 'S, 40');
  const attendu = { type: 'traiter', cible: 2, acte: 'tribut', k1: 0, x: 40 };
  assert.deepEqual(t.ctl.etat().fantome, attendu);
  t.trame({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 40, 0, 0, 0, 0] } });
  assert.ok(t.bouton('confirmer'));
  assert.deepEqual(t.soumis, [attendu]); assert.equal(t.touchers(), 4);
  const u = banc(); u.toucher(5, 1); u.bouton('tribut');
  assert.ok(u.bouton('tributMontant', 3), 'P, 20');
  assert.deepEqual(u.ctl.etat().fantome, { ...attendu, k1: 1, x: 20 });
  assert.equal(banc().bouton('tributMontant', 0), false, 'sans feuille de Tribut');
  for (const acte of ['pacte', 'fusionner']) {
    const b = banc();
    b.toucher(5, 1);
    assert.ok(b.bouton(acte), `[${acte}]`);
    const c = { type: 'traiter', cible: 2, acte };
    assert.deepEqual(b.ctl.etat().fantome, c);
    b.trame({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 0, 0, 0, 0, acte === 'pacte' ? 28 : 26] } });
    // (correction avant le code : le toucher refusé n'est pas compté dans les 3 ; forme d'avant : « b.bouton('confirmer') »)
    assert.equal(b.ctl.bouton('confirmer'), false, `${acte} : refus prévu, [Confirmer] grisé`);
    b.trame({ j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 0, 0, 0, 0, 0] } });
    assert.ok(b.bouton('confirmer'));
    assert.deepEqual(b.soumis, [c]); assert.equal(b.touchers(), 3);
    const n = banc({ notions: ['appel', 'morsure'] });
    n.toucher(5, 1);
    assert.equal(n.bouton(acte), false, `${acte} : sans sa notion`);
  }
});

// ---------------------------------------------------------------- les lignes des gestes sans étape (106 f, lots I1 à I3)
// gisement 0 à colonie en (7, 6) ; site mûr (Citerne, Bouche) en (9, 2) ; Sphincter actif ouvert en (9, 4) ; le cœur en (1, 2)
const SITES = [
  [2, 1, 9, 2, 10, 0, 1, 0, 1, 4, 0, 930, 610, 0, -1, 0],
  [6, 3, 9, 4, 10, 2, 3, 1000, 2, 0, 0, 810, 0, 0, -1, 0],
];
const SANS_ETAPE = { en_plus: { gisements: [{ numero: 0, x: 7, y: 6, reste: 104.25, rayon: 1 }] }, j3: { retenue: [[1, 4, 80.5, 79.6, -1, 3.94]], sitesOrgane: SITES }, intentions: [] };

test('J3-92 (Retenue, I1) : bouton de la feuille → la commande, sans fantôme, la feuille gardée ; un toucher hors d\'elle la ferme', () => {
  const b = banc(SANS_ETAPE);
  b.toucher(7, 6);
  assert.equal(b.feuille()?.genre, 'gisement');
  assert.ok(b.bouton('piller'));
  assert.deepEqual(b.soumis, [{ type: 'retenue', gisement: 0, cran: 2 }]);
  assert.equal(b.ctl.etat().fantome, null);
  assert.equal(b.feuille()?.genre, 'gisement', 'la feuille reste');
  b.toucher(3, 6);
  assert.equal(b.feuille(), null);
});

test('J3-92 (Déplacer le cœur, I2) : la cible lance le fantôme ; un toucher hors de la feuille l\'annule, rien n\'est envoyé', () => {
  const b = banc(SANS_ETAPE);
  b.toucher(1, 2);
  assert.equal(b.feuille()?.genre, 'coeur');
  assert.ok(b.bouton('deplacerCoeur'));
  b.toucher(3, 3);
  assert.deepEqual(b.ctl.etat().fantome, { type: 'deplacerCoeur', coeur: 0, x: 3, y: 3 });
  b.toucher(9, 6);
  assert.equal(b.ctl.etat().fantome, null); assert.equal(b.annules.length, 1); assert.deepEqual(b.soumis, []);
});

test('J3-92 (vouer et Sphincter, I3) : la carte ou [Fermer] lance le fantôme, [Confirmer] l\'envoie ; un toucher hors de la feuille l\'annule', () => {
  for (const [x, y, nom, k, attendu] of [[9, 2, 'vouer', 0, { type: 'vouer', site: 0, carte: 'citerne' }], [9, 4, 'fermerSphincter', undefined, { type: 'fermer', site: 1 }]]) {
    const b = banc(SANS_ETAPE);
    b.toucher(x, y);
    assert.ok(b.bouton(nom, k), nom);
    assert.deepEqual(b.ctl.etat().fantome, attendu);
    assert.ok(b.bouton('confirmer'));
    assert.deepEqual(b.soumis, [attendu]);
    const c = banc(SANS_ETAPE);
    c.toucher(x, y); c.bouton(nom, k); c.toucher(3, 6);
    assert.equal(c.ctl.etat().fantome, null, `${nom} : annulé`); assert.deepEqual(c.soumis, []);
  }
});

test('J3-92 ([Passer], I3) : la pioche passable prend le dessus ; [Passer] envoie, un toucher ne fait rien', () => {
  const b = banc({ ...SANS_ETAPE, ...PIOCHE(F.PI_PASSABLE) });
  assert.ok(b.ctl.etat().pioche);
  b.toucher(2, 2);
  assert.deepEqual(b.soumis, [], 'le toucher ne fait rien');
  assert.ok(b.bouton('passer'));
  assert.deepEqual(b.soumis, [{ type: 'pioche', passer: true }]);
  const o = banc({ ...SANS_ETAPE, ...PIOCHE(F.PI_OUVERTE) });
  assert.equal(o.bouton('passer'), false, 'la pioche ouverte non passable');
});

// ---------------------------------------------------------------- lot I4b (corrections après contre-i4.md, m1 à m3)
// Trois gardes du contrôle du Troc que la contre-épreuve a mutées sans faire échouer d'essai (X4, X8, X10) ; chacun de
// ces essais est vu échouer sous sa mutation (lot-i4.md, « Corrections après contre-épreuve »).

// m1 (mutation X4 : ticEnvoi non posé à l'envoi) : en pause, la trame du même tic est republiée (le fantôme la republie)
// avec le refus 21 d'un envoi précédent ; ce n'est pas l'issue du Troc qu'on vient d'envoyer, lue au tic qui suit l'envoi
test('J3-92 (T5, lot I4b, m1) : un refus de la trame du tic de l\'envoi, republiée en pause, n\'est pas l\'issue du Troc envoyé', () => {
  const b = jusqua(banc(), 4);
  b.trame(APERCU(7));
  assert.ok(b.bouton('confirmer'));
  assert.equal(b.feuille().ticEnvoi, 600, 'envoyé au tic 600');
  // la trame du tic 600, republiée avec le refus 21 d'un Troc d'avant
  b.trame({ ...APERCU(7), tic: 600, en_plus: { evenements: [{ type: 'refus', a1: F.COMMANDES.traiter, a2: 21, a3: 0 }] } });
  assert.equal(b.feuille().issue, null, 'le refus du tic de l\'envoi n\'est pas l\'issue');
  assert.equal(b.feuille().etape, 5);
  // au tic suivant, le même refus est l'issue
  b.trame({ tic: 601, en_plus: { evenements: [{ type: 'refus', a1: F.COMMANDES.traiter, a2: 21, a3: 0 }] } });
  assert.deepEqual(b.feuille().issue, { genre: 'refus', raison: 21 });
});

// m2 (mutation X8 : coeurQuiTraite ne saute plus le cœur provisoire) : un cœur provisoire plus proche du contact ne
// traite pas ; le trésor lu à l'étape 2 est celui du cœur non provisoire
test('J3-92 (T2, lot I4b, m2) : le cœur qui traite saute le cœur provisoire, même plus proche du contact', () => {
  // le cœur provisoire en (4, 2), à une case du contact (4, 1) – (5, 1), 80 S ; le cœur non provisoire en (1, 2), 10 S
  const coeurs = [{ x: 4, y: 2, tresor: [80, 12, 0], plafond: [120, 60, 0], provisoire: true }, { x: 1, y: 2, tresor: [10, 12, 0], plafond: [120, 60, 0] }];
  const b = banc({ coeurs }), vue = vueRivale({ coeurs, intentions: EPINGLE });
  assert.ok(contactAvec(vue, 2) >= 0, 'au contact');
  assert.equal(coeurQuiTraite(vue, 2), 1, 'le cœur de rang 1 (non provisoire)');
  assert.equal(tresorCoeur(vue, coeurQuiTraite(vue, 2), 0), 10);
  jusqua(b, 2);
  assert.equal(b.bouton('montant', 0), false, '20 S > 10 S du cœur qui traite (le provisoire en a 80)');
  assert.equal(b.feuille().etape, 2);
});

// m3 (mutation X10 : l'issue lit un refus sans regarder a3) : à T5, le refus 32 d'une rivale (a3 = son organisme) ne clôt
// pas le Troc du joueur ; celui du joueur (a3 = 1) le clôt
test('J3-92 (T5, lot I4b, m3) : le refus 32 d\'une rivale (a3 = 2) ne clôt pas le Troc ; celui du joueur (a3 = 1) le clôt', () => {
  const b = jusqua(banc(), 4);
  b.trame(APERCU(7)); b.bouton('confirmer');
  b.trame({ tic: 601, en_plus: { evenements: [{ type: 'refus', a1: F.COMMANDES.traiter, a2: 32, a3: 2 }] } });
  assert.equal(b.feuille().issue, null, 'refus 32 de la rivale : pas l\'issue');
  b.trame({ tic: 602, en_plus: { evenements: [{ type: 'refus', a1: F.COMMANDES.traiter, a2: 32, a3: F.JOUEUR }] } });
  assert.deepEqual(b.feuille().issue, { genre: 'refus', raison: 32 }, 'refus 32 du joueur : l\'issue');
});
