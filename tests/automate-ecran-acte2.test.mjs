// J3-100, la chaîne de l'automate à l'écran à l'acte II, part du lot I2 (cahier du jalon 3, partie 5 § 5.3 et § 10.D ;
// décision 92 h, lot I2b). L'automate à l'écran (src/interface/automates/ecran.js) joue chaque commande de l'acte II par
// les gestes de l'écran passés à controle.js, jamais par une commande directe :
// - NOTIONS_COMMANDES gagne les commandes de l'acte II (§ 5.3) : retenue → 'retenue', vouer → 'citerne', fermer et
//   ouvrir → 'sphincter', deplacerCoeur → 'deplacerCoeur', accepter → 'troc', ambition → 'ambition', exprimer →
//   'exprimer' ;
// - une politique passée (`decider`) se joue par gestes avec l'option `parGestes` (comme les politiques des lieux du J2) ;
// - la Retenue : toucher la source du gisement (sa feuille), puis le bouton du cran ([Cueillir], [Récolter], [Piller]) ;
// - Déplacer le cœur : toucher le cœur (sa feuille), [Déplacer le cœur], toucher la cible, [Confirmer] si le fantôme est
//   celui voulu (même type, même cœur ; la cible bruitée de ± 12 px peut tomber sur une voisine du corps) ; un toucher
//   hors du corps (refus « hors du corps ») est refait, 3 fois au plus.
// Les gestes des autres commandes de l'acte II (vouer, fermer, ouvrir, Troc, Accepter, Tribut, Pacte, Fusionner,
// ambition, exprimer) viennent avec leurs écrans (lots I3 et I4).
//
// Montage : aucun lieu de l'acte II n'est livré (lots L). La chaîne se joue sur le couloir des essais de sortie
// (tests/aides/couloir-sortie.mjs), graine 1, avec la politique écran de l'objectif sortie des aides
// (tests/aides/politique-couloir.mjs, sur observer() seul), par tools/verifier-ecran.mjs (partieEcranActe2), le moteur de
// `npm run verifier-ecran`. Seuils mesurés ici (§ 10.D) : chaque commande soumise vient d'une suite de gestes passée par
// controle.js ; deplacerCoeur paraît ; aucun refus « notion fermée ». « La partie de la graine 1 se gagne » est mesuré par
// `npm run verifier-ecran` et dit au rapport du lot, non promis ici : la politique est celle des aides, pas celle d'un lieu.
// Corrections après la contre-épreuve (m7) : la politique lit observer() avec l'état complet de l'écran, comme le contrôle
// le connaît — le fantôme en attente, les notions et aides du lieu, le nutriment choisi au bandeau (§ 5.1).
// Mutations qui doivent faire échouer ces essais : NOTIONS_COMMANDES sans deplacerCoeur (la décision est filtrée) ; la
// commande soumise directement (sans controle) ; observer() appelé sans le fantôme ou sans le nutriment choisi.
// (Forme d'avant, contre-épreuve m1, N1 : la liste nommait aussi « le [Confirmer] du cœur sans contrôle du fantôme ».
// Cette mutation survit, 0 sur 4, et ne peut pas être prise : l'automate n'arrive à [Confirmer] qu'après avoir vérifié
// la feuille du cœur voulu (genre coeur, même rang) et touché [Déplacer le cœur] sur elle ; le contrôle lance alors le
// fantôme de ce cœur-là, seul possible. Le contrôle du fantôme (même type, même cœur) est une garde, que rien ici ne
// peut mettre en défaut ; l'en-tête ne la promet plus.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerAutomateEcran, notionDe, NOTIONS_COMMANDES } from '../src/interface/automates/ecran.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import * as F from '../src/logique/trame-format.js';
import { partieEcranActe2 } from '../tools/verifier-ecran.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';
import { creerPolitiqueCouloir } from './aides/politique-couloir.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const CARTE = [
  '############',
  '#1111......#',
  '#1111......#',
  '#11........#',
  '#..........#',
  '#..........#',
  '#..........#',
  '############',
];
const W = 12, H = 8;
const GISEMENTS = [{ numero: 0, x: 8, y: 2, reste: 104.25, rayon: 2 }, { numero: 1, x: 4, y: 5, reste: 33.3, rayon: 2 }];
const RETENUE = [[1, 4, 80.5, 79.6, -1, 3.94], [2, -1, 33.3, -1, 17, 6.46]];

// le banc : une trame fabriquée à une fin de pouls, le contrôle (soumettre et le fantôme comptés), l'automate qui joue par
// gestes la politique `decider`
function banc({ notions = ['appel', 'retenue', 'deplacerCoeur'], decider, graine = 1, bruit = 12, carte = CARTE } = {}) {
  const camera = creerCamera({ largeur: W, hauteur: H });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const soumis = [], lances = [];
  const controle = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
  const automate = creerAutomateEcran({ controle, camera, graine, bruit, notions, decider, parGestes: true });
  const vue = creerLecteur().lire(fabriquerTrame({ carte, tic: 659, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: RETENUE } }));
  controle.trame(vue);
  return { camera, controle, automate, soumis, lances, vue, jouer() { automate.trame(vue); return this; } };
}
const une = d => (o, sortie) => { sortie.length = 0; sortie.push({ ...d }); return 1; };

test('J3-100 (I2) : NOTIONS_COMMANDES gagne les commandes de l\'acte II (§ 5.3), et garde celles du J2', () => {
  assert.deepEqual(['retenue', 'vouer', 'fermer', 'ouvrir', 'deplacerCoeur', 'accepter', 'ambition', 'exprimer'].map(notionDe),
    ['retenue', 'citerne', 'sphincter', 'sphincter', 'deplacerCoeur', 'troc', 'ambition', 'exprimer']);
  assert.deepEqual(['appeler', 'remplacer', 'rappeler', 'couper', 'regler', 'rendre', 'pousser', 'mordre', 'traiter'].map(notionDe),
    ['appel', 'appel', 'appel', 'coupe', 'cran', 'rendre', 'poussee', 'morsure', 'traiter']);
  assert.ok(Object.isFrozen(NOTIONS_COMMANDES));
});

test('J3-100 (I2) : la Retenue décidée se joue par gestes — la source touchée, puis le bouton du cran ; la commande champ par champ', () => {
  for (const [gisement, cran, bouton] of [[0, 0, 'cueillir'], [0, 2, 'piller'], [1, 1, 'recolter']]) {
    const b = banc({ decider: une({ type: 'retenue', gisement, cran }) }).jouer();
    assert.deepEqual(b.soumis, [{ type: 'retenue', gisement, cran }], `gisement ${gisement}, cran ${cran}`);
    assert.deepEqual(b.automate.bilan().jouees, { retenue: 1 });
    const g = b.automate.gestes();
    assert.ok(g.some(x => x.genre === 'toucher'), 'un toucher sur la source');
    assert.ok(g.some(x => x.genre === 'bouton' && x.nom === bouton), `[${bouton}] touché`);
  }
  // sans la notion retenue, la décision n'est pas jouée
  const sans = banc({ notions: ['appel', 'deplacerCoeur'], decider: une({ type: 'retenue', gisement: 0, cran: 1 }) }).jouer();
  assert.deepEqual([sans.soumis, sans.automate.decisions()], [[], []]);
});

test('J3-100 (I2) : Déplacer le cœur décidé se joue en quatre touchers — le cœur, [Déplacer le cœur], la cible, [Confirmer]', () => {
  for (const [x, y] of [[3, 2], [2, 3], [4, 1]]) {
    const b = banc({ decider: une({ type: 'deplacerCoeur', coeur: 0, x, y }) }).jouer();
    const attendu = { type: 'deplacerCoeur', coeur: 0, x, y };
    assert.deepEqual(b.lances, [attendu], `(${x}, ${y}) : le fantôme lancé par le contrôle`);
    assert.deepEqual(b.soumis, [attendu], `(${x}, ${y}) : la commande confirmée`);
    assert.deepEqual(b.automate.bilan().jouees, { deplacerCoeur: 1 });
    const g = b.automate.gestes().filter(e => e.genre !== 'touche');
    assert.deepEqual(g.map(e => e.genre === 'bouton' ? e.nom : e.genre), ['toucher', 'deplacerCoeur', 'toucher', 'confirmer'], 'les quatre touchers');
    assert.equal(b.controle.etat().fantome, null);
  }
  // sans la notion, rien ; une cible où aucun passage ne mène (décision fausse) : le refus écrit, 3 essais, rien de soumis
  // (refondu au lot T3-1, décision 230 a : le sol nu (8, 5) est une cible maintenant. Forme d'avant : (8, 5) sans mur autour)
  const sans = banc({ notions: ['appel', 'retenue'], decider: une({ type: 'deplacerCoeur', coeur: 0, x: 3, y: 2 }) }).jouer();
  assert.deepEqual([sans.soumis, sans.lances, sans.automate.decisions()], [[], [], []]);
  const hors = banc({ carte: CARTE.map((l, y) => y === 0 || y === H - 1 ? l : `${l.slice(0, 6)}#${l.slice(7)}`), decider: une({ type: 'deplacerCoeur', coeur: 0, x: 9, y: 5 }) }).jouer();
  assert.deepEqual([hors.soumis, hors.lances], [[], []]);
  assert.equal(hors.automate.bilan().manques.length, 1, 'la décision manquée au bilan');
  assert.equal(hors.automate.gestes().filter(e => e.genre === 'bouton' && e.nom === 'deplacerCoeur').length, 3, '3 essais');
});

test('J3-100 (I2, couloir, graine 1) : la chaîne — chaque commande soumise vient de gestes passés par controle.js, deplacerCoeur paraît, aucun refus « notion fermée »', () => {
  const r = partieEcranActe2({ source: lieuCouloir(), graine: 1, decider: creerPolitiqueCouloir(), duree: 1500 });
  assert.equal(r.refus.notion, 0, `refus « notion fermée » : ${r.refus.notion}`);
  assert.ok((r.soumises.deplacerCoeur ?? 0) >= 1, `soumises ${JSON.stringify(r.soumises)}`);
  assert.ok(r.pasCoeur >= 1, `pas du cœur commandés : ${r.pasCoeur}`);
  // l'automate n'a pas de soumettre : tout passe par le contrôle ; chaque commande jouée par gestes en a soumis une, et
  // le contrôle n'a rien soumis que l'automate n'ait joué
  assert.equal(r.directes, 0, 'aucune commande directe');
  for (const [type, n] of Object.entries(r.soumises)) assert.equal(n, r.jouees[type] ?? 0, `${type} : ${n} soumises, ${r.jouees[type] ?? 0} jouées`);
  for (const [type, n] of Object.entries(r.jouees)) assert.equal(r.soumises[type] ?? 0, n, `${type} : ${n} jouées`);
});

// Lot L2, tâche 4 (partie 4 § 8.1 ; J3-100) : Le dédale est livré, et sa politique écran (creerPolitiqueEcran('dedale') :
// le Scripté du lieu, nourri de la vue rebâtie d'observer() seul) se joue par gestes sur la graine 1, par le moteur de
// `npm run verifier-ecran` avec ses défauts (lieuLivre, POLITIQUES_ECRAN_ACTE2). Seuils : la partie se gagne (mesuré au
// lot : tic 5 770) ; chaque commande soumise vient de gestes ; deplacerCoeur paraît ; aucun refus « notion fermée ».
// Mutations : la politique écran du Dédale ôtée de POLITIQUES_ECRAN_ACTE2 ; la ligne de livraison ôtée du registre.
test('J3-100 (L2-4, Le dédale, graine 1) : livré, joué par sa politique écran à gestes — gagné, deplacerCoeur paraît, aucune commande directe ni refus « notion fermée »', async () => {
  const { verifierLieux, POLITIQUES_ECRAN_ACTE2 } = await import('../tools/verifier-ecran.mjs');
  assert.equal(typeof POLITIQUES_ECRAN_ACTE2.dedale, 'function', 'la politique écran du Dédale');
  const v = verifierLieux({ lieux: ['dedale'] });
  assert.deepEqual(v.lignes.map(l => [l.lieu, l.livre, l.politique]), [['dedale', true, true]]);
  assert.deepEqual(v.manquements.filter(m => m.startsWith('dedale')), []);
  const r = v.parties[0];
  assert.equal(r.gagne, true, JSON.stringify(r.issue));
  assert.ok((r.soumises.deplacerCoeur ?? 0) >= 1, JSON.stringify(r.soumises));
  assert.ok(r.pasCoeur >= 1);
  assert.equal(r.refus.notion, 0);
  assert.equal(r.directes, 0);
  for (const t of new Set([...Object.keys(r.soumises), ...Object.keys(r.jouees)])) assert.equal(r.soumises[t] ?? 0, r.jouees[t] ?? 0, t);
});

// Lot L2-5, après contre-épreuve (D1 de contre-l2-5.md ; décision 118 b) : la graine 9, jouée par gestes (bruit 12, graine
// du bruit 9), était perdue (fin datée, avancement 0,384) : au tic 4 119, le corps du cœur se coupe du front, et le
// Scripté, qui lisait l'avance de tout le corps, n'Appelait plus rien ; le cœur oscillait entre Déplacer le cœur et la
// faim (pas du cœur : commande 74, faim 25). Avec le raccord (politique-dedale (17)), elle est gagnée. Mutation : le raccord
// ôté de politique-dedale.js.
test('J3-100 (L2-5, Le dédale, graine 9, décision 118 b) : la partie par gestes de la graine 9 est gagnée — le corps du cœur coupé du front se raccorde ; aucune commande directe ni refus « notion fermée »', async () => {
  const { verifierLieux } = await import('../tools/verifier-ecran.mjs');
  const v = verifierLieux({ lieux: ['dedale'], graine: 9 });
  const r = v.parties[0];
  assert.equal(r.gagne, true, JSON.stringify({ issue: r.issue, pasCoeur: r.pasCoeur, soumises: r.soumises }));
  assert.deepEqual(v.manquements.filter(m => m.startsWith('dedale')), []);
  assert.equal(r.refus.notion, 0);
  assert.equal(r.directes, 0);
});

test('J3-100 (m7) : la politique lit observer() avec l\'état complet de l\'écran — le nutriment choisi au bandeau, le fantôme en attente', () => {
  const vus = [];
  const decider = (o, sortie) => { vus.push(o); sortie.length = 0; return 0; };
  const b = banc({ decider });
  // le nutriment choisi : P (toucher sa puce), puis une fin de pouls
  assert.ok(b.controle.bouton('nutriment', 1), 'la puce de P passe l\'addition du bandeau à P');
  b.jouer();
  assert.equal(vus.length, 1);
  assert.equal(vus[0].acte2.bandeau.nutriment, 1, 'le bandeau observé est celui de P');
  // le fantôme en attente : la feuille du cœur, [Déplacer le cœur], la cible ; la trame porte l'aperçu (champ 45)
  let t = 5000;
  const p = (phase, x, y) => { const q = versEcran(b.camera, x + 0.5, y + 0.5); b.controle.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 }); };
  const toucher = (x, y) => { p('bas', x, y); t += 50; b.controle.image(t, 0.05); p('haut', x, y); t += 50; b.controle.image(t, 0.05); };
  toucher(1, 1);
  assert.equal(b.controle.etat().feuille?.genre, 'coeur', 'la feuille du cœur');
  assert.ok(b.controle.bouton('deplacerCoeur'));
  toucher(3, 2);
  assert.ok(b.controle.etat().fantome, 'le fantôme en attente');
  const AA = [F.COMMANDES.deplacerCoeur, 2 * W + 3, 2, -1, 0, 0, 4000, 0];
  const vue = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 719, revele: true, gisements: GISEMENTS, coeurs: [{ x: 1, y: 1, tresor: [40, 12, 0], plafond: [120, 60, 0] }], jetons: { libres: 2 }, j3: { retenue: RETENUE, apercuActe: AA } }));
  b.controle.trame(vue);
  b.automate.trame(vue);
  assert.equal(vus.length, 2);
  assert.deepEqual(vus[1].acte2.fantome, { code: F.COMMANDES.deplacerCoeur, cible: 2 * W + 3, pas: 2, restants: -1, cout: 4000, raison: 0 }, 'le fantôme observé (champ 45)');
});
