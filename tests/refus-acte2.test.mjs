// J3-95, refus lisibles, raisons 29 à 31 (cahier du jalon 3, partie 5 § 10.B ; lot I3 ; I4 porte 21 à 28, 32 et les
// annonces) : chaque refus affiche son texte écrit dans textes/ (TEXTES_REFUS d'acte2.js), en 14 px au moins, au plus
// tard à l'image qui suit le tic du refus.
//   - 31 « site pas mûr » vient d'une partie : la scène du Phage (scène 'phage'), un germe fabriqué (fabriquerSite), la
//     commande vouer sur lui, un tic joué ; la trame publiée passe au contrôle, puis au modèle du HUD et à la page ;
//   - 29 « greffe exclue » et 30 « carte non acquise » viennent de trames fabriquées (événement refus, a1 la commande,
//     a2 la raison, a3 l'organisme : 1, le joueur — décision 106 d, lot I3b) : aucune partie de l'acte II n'ouvre encore
//     de pioche à greffes (lot E3). Écart dit au rapport.
// L'annonce reste DUREE_REFUS tics (le contrôle la garde), puis se retire.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { fabriquerSite, poserScore, majSitesOrgane, ETATS_SITE } from '../src/logique/organes/sites-organe.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerControle, DUREE_REFUS } from '../src/interface/controle.js';
import { modeleHud, disposition, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { TEXTES_REFUS, annonceRefus } from '../src/interface/textes/acte2.js';
import { creerDocument } from './aides/dom.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const NOTIONS = ['appel', 'vouer', 'citerne', 'sphincter', 'soin'];
const CARTE = ['##########', '#111.....#', '#111.....#', '#........#', '#........#', '##########'];
function cherche(e, role) { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = cherche(c, role); if (r) return r; } return null; }

// le contrôle, le HUD et la page de l'écran du J2 ; `voir(vue)` : la trame lue, l'image qui suit peinte ; rend la ligne
function page(L, H) {
  const camera = creerCamera({ largeur: 10, hauteur: 6 });
  redimensionner(camera, L, H); poserBoite(camera, { cx: 5, cy: 3, rayon: 4 });
  const ctl = creerControle({ camera, notions: NOTIONS, soumettre: () => {} });
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } });
  hud.disposer(L, H); const d = ecran.disposer(L, H);
  return {
    ctl,
    voir(vue) {
      ctl.trame(vue);
      const m = modeleHud({ vue, etat: ctl.etat(), camera, disposition: d, notions: NOTIONS });
      ecran.image(m, null, null, {}, {});
      return { m, ligne: cherche(hud.racine, 'refus') };
    },
  };
}
const trameRefus = (tic, evenements) => creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic, revele: true, coeurs: [{ x: 2, y: 2, tresor: [10, 0, 0] }], evenements }));

// (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `ligne.textContent` tel quel) ce qu'une ligne écrit, l'espace insécable lue comme une espace
const ecrit = e => e.textContent.replaceAll('\u00a0', ' ');
test('J3-95 (31) : vouer un germe dans une partie — « site pas mûr » écrit en 14 px au moins à l\'image qui suit le tic', () => {
  const P = PARTIE.creerPartie({ scene: 'phage', sphincter: true }, { graine: 1 });
  const monde = PARTIE.mondeDe(P), org = monde.organismes[1], L = monde.L;
  const g = fabriquerSite(monde, org, { type: F.TYPES_STRUCTURE.pont, cellules: [4 * L + 4 + 29], maturite: 2, etat: ETATS_SITE.germe });
  poserScore(org, g, 'pont', 1);
  majSitesOrgane(monde, org);
  PARTIE.avancerPartie(P, 30);
  PARTIE.soumettreJoueur(P, { type: 'vouer', site: g, carte: 'citerne' });
  PARTIE.avancerPartie(P, 1);
  const prise = PARTIE.prendreTrame(P), vue = creerLecteur().lire(prise.buffer);
  let vu = false;
  for (let r = 0; r < F.EV_LIGNES; r++) {
    const b = r * F.EV_LARGEUR;
    if (vue.evenements[b + F.EV_TYPE] === F.EVENEMENTS.refus && vue.evenements[b + F.EV_A2] === F.RAISONS.sitePasMur) vu = true;
  }
  assert.ok(vu, 'la trame du tic porte le refus 31');
  for (const [L0, H0] of [[823, 707], [369, 905]]) {
    const { m, ligne } = page(L0, H0).voir(vue);
    assert.deepEqual(m.refus, { texte: annonceRefus(F.RAISONS.sitePasMur) });
    assert.match(m.refus.texte, new RegExp(TEXTES_REFUS[31]));
    assert.ok(ligne && !ligne.hidden, 'la ligne du refus est montrée');
    assert.equal(ecrit(ligne), m.refus.texte);
    assert.ok(parseFloat(ligne.style.fontSize) >= 14, `${ligne.style.fontSize} : 14 px au moins`);
  }
});

test('J3-95 (29, 30) : « greffe exclue » et « carte non acquise » (trames fabriquées), puis retirés après DUREE_REFUS tics', () => {
  assert.ok(Number.isInteger(DUREE_REFUS) && DUREE_REFUS >= 30, 'l\'annonce dure au moins un pouls');
  for (const [commande, raison] of [[F.COMMANDES.exprimer, F.RAISONS.greffeExclue], [F.COMMANDES.pioche, F.RAISONS.alleleNonAcquis]]) {
    const p = page(823, 707);
    // (lot I3b, décision 106 d : a3 = organisme pour les refus 29 à 32 ; forme d'avant :
    // « p.voir(trameRefus(600, [{ type: 'refus', a1: commande, a2: raison }])) », a3 à 0)
    const { m, ligne } = p.voir(trameRefus(600, [{ type: 'refus', a1: commande, a2: raison, a3: 1 }]));
    assert.deepEqual(m.refus, { texte: annonceRefus(raison) }, `raison ${raison}`);
    assert.ok(m.refus.texte.includes(TEXTES_REFUS[raison]));
    assert.ok(ligne && !ligne.hidden && ecrit(ligne) === m.refus.texte && parseFloat(ligne.style.fontSize) >= 14);
    // le tic d'après, sans événement : l'annonce reste ; DUREE_REFUS tics après, elle se retire
    assert.deepEqual(p.voir(trameRefus(601, [])).m.refus, { texte: annonceRefus(raison) });
    const fin = p.voir(trameRefus(600 + DUREE_REFUS, []));
    assert.equal(fin.m.refus, null); assert.equal(fin.ligne.hidden, true);
  }
});

// m2 (contre-i3.md) : « le contrôle garde le dernier refus du tic » (lot-i3.md § 1.3). Deux refus annoncés au même tic :
// l'annonce dit le second, dans les deux ordres. Mutation qui doit faire échouer cet essai : C4 (le premier refus du tic
// gardé), dans tools/sondes/mutations-i3.mjs.
test('J3-95 (contre-i3 m2) : deux refus annoncés au même tic — l\'annonce dit le dernier', () => {
  const R = F.RAISONS, C = F.COMMANDES;
  for (const [a, b] of [[[C.exprimer, R.greffeExclue], [C.vouer, R.sitePasMur]], [[C.vouer, R.sitePasMur], [C.pioche, R.alleleNonAcquis]]]) {
    const p = page(823, 707);
    // (lot I3b, décision 106 d : a3 = 1, le joueur ; forme d'avant : les deux événements sans a3, à 0)
    const { m, ligne } = p.voir(trameRefus(600, [{ type: 'refus', a1: a[0], a2: a[1], a3: 1 }, { type: 'refus', a1: b[0], a2: b[1], a3: 1 }]));
    assert.deepEqual(m.refus, { texte: annonceRefus(b[1]) }, `${a[1]} puis ${b[1]} : le second`);
    assert.equal(ecrit(ligne), annonceRefus(b[1]));
  }
});

// Lot I3b, décision 106 (d) : « Refus 29 à 32 : a3 = organisme » (errata de trame ; lot-i3.md § 3, écart 3, et § 5,
// point 5). L'événement refus d'une raison 29 à 32 porte en a3 l'organisme refusé ; les autres refus gardent l'épingle en
// a3 (0 sans épingle). Le contrôle n'annonce un refus 29 à 32 que si a3 est le joueur (1) : un refus d'une rivale, ou
// d'un organisme inconnu (a3 = 0), n'est pas annoncé. Mutations qui doivent faire échouer l'essai : a3 laissé à
// l'épingle (0) pour 29 à 32 dans trame.js ; le contrôle qui annonce sans lire a3.
test('J3-95 (décision 106 d) : refus 29 à 32, a3 = organisme — la trame d\'une partie le porte ; le contrôle n\'annonce que ceux du joueur', () => {
  const P = PARTIE.creerPartie({ scene: 'phage', sphincter: true }, { graine: 1 });
  const monde = PARTIE.mondeDe(P), org = monde.organismes[1], L = monde.L;
  const g = fabriquerSite(monde, org, { type: F.TYPES_STRUCTURE.pont, cellules: [4 * L + 4 + 29], maturite: 2, etat: ETATS_SITE.germe });
  poserScore(org, g, 'pont', 1);
  majSitesOrgane(monde, org);
  PARTIE.avancerPartie(P, 30);
  PARTIE.soumettreJoueur(P, { type: 'vouer', site: g, carte: 'citerne' });
  PARTIE.soumettreJoueur(P, { type: 'rappeler', epingle: 7 });
  PARTIE.avancerPartie(P, 1);
  const vue = creerLecteur().lire(PARTIE.prendreTrame(P).buffer), refus = [];
  for (let r = 0; r < F.EV_LIGNES; r++) {
    const b = r * F.EV_LARGEUR;
    if (vue.evenements[b + F.EV_TYPE] === F.EVENEMENTS.refus) refus.push([vue.evenements[b + F.EV_A1], vue.evenements[b + F.EV_A2], vue.evenements[b + F.EV_A3]]);
  }
  assert.deepEqual(refus.find(e => e[1] === F.RAISONS.sitePasMur), [F.COMMANDES.vouer, F.RAISONS.sitePasMur, 1], 'refus 31 : a3 = 1, le joueur');
  const autre = refus.find(e => e[0] === F.COMMANDES.rappeler);
  assert.ok(autre, `le refus de rappeler (${JSON.stringify(refus)})`);
  assert.equal(autre[2], 7, 'un refus hors de 29 à 32 garde l\'épingle en a3');
  // le contrôle : un refus 29 à 31 d'une rivale (a3 = 2) ou d'aucun organisme (a3 = 0) n'est pas annoncé
  for (const a3 of [2, 3, 0]) {
    const { m, ligne } = page(823, 707).voir(trameRefus(600, [{ type: 'refus', a1: F.COMMANDES.exprimer, a2: F.RAISONS.greffeExclue, a3 }]));
    assert.equal(m.refus, null, `a3 = ${a3} : pas d'annonce`);
    assert.ok(!ligne || ligne.hidden, `a3 = ${a3} : la ligne cachée`);
  }
  const { m } = page(823, 707).voir(trameRefus(600, [{ type: 'refus', a1: F.COMMANDES.exprimer, a2: F.RAISONS.greffeExclue, a3: 1 }]));
  assert.deepEqual(m.refus, { texte: annonceRefus(F.RAISONS.greffeExclue) }, 'a3 = 1 : annoncé');
});

// Lot I4 (J3-95 ; § 10.B : « I4 porte 21 à 28, 32 et les annonces ») : les refus du Troc, du Tribut, du Pacte et de la
// Fusion sont annoncés comme 29 à 31. Les raisons 21 à 28 n'ont pas d'organisme en a3 (décision 106 d : a3 = l'épingle,
// 0 pour traiter et accepter, qui n'en portent pas) ; une rivale n'envoie traiter que pour Dévorer et Épargner, qui ne
// refusent jamais pour 21 à 28 (commandes.js) : l'écran annonce 21 à 28 d'une commande traiter ou accepter à a3 = 0 ;
// 32 (trésor insuffisant) porte l'organisme en a3 et n'est annoncé que pour le joueur. Une partie réelle donne le refus
// 25 (accepter sans proposition, scène lichen). Mutations qui doivent faire échouer l'essai : RAISONS_ANNONCEES sans 21 à
// 28 ; le contrôle qui annonce 21 à 28 de toute commande.
test('J3-95 (lot I4) : refus 21 à 28 de traiter et d\'accepter, 32 du joueur — annoncés ; pas d\'une autre commande ni d\'une rivale', async () => {
  const R = F.RAISONS, C = F.COMMANDES;
  const echange = [[R.yChange, C.traiter], [R.trocRefuse, C.traiter], [R.pasDeContact, C.traiter], [R.humeurInsuffisante, C.traiter],
    [R.pasDeProposition, C.accepter], [26, C.traiter], [27, C.traiter], [28, C.traiter]];
  for (const [raison, commande] of echange) {
    assert.ok(TEXTES_REFUS[raison], `raison ${raison} : un texte écrit`);
    const { m, ligne } = page(823, 707).voir(trameRefus(600, [{ type: 'refus', a1: commande, a2: raison, a3: 0 }]));
    assert.deepEqual(m.refus, { texte: annonceRefus(raison) }, `raison ${raison} annoncée`);
    assert.ok(ligne && !ligne.hidden && ecrit(ligne) === m.refus.texte && parseFloat(ligne.style.fontSize) >= 14);
  }
  // une autre commande refusée pour 22 (code hors de traiter et accepter) n'est pas annoncée
  assert.equal(page(823, 707).voir(trameRefus(600, [{ type: 'refus', a1: C.appeler, a2: R.trocRefuse, a3: 0 }])).m.refus, null);
  // 32 : a3 = l'organisme ; seul le joueur est annoncé
  assert.deepEqual(page(823, 707).voir(trameRefus(600, [{ type: 'refus', a1: C.traiter, a2: R.tresorInsuffisant, a3: 1 }])).m.refus,
    { texte: annonceRefus(R.tresorInsuffisant) });
  assert.equal(page(823, 707).voir(trameRefus(600, [{ type: 'refus', a1: C.traiter, a2: R.tresorInsuffisant, a3: 2 }])).m.refus, null);
  // une partie réelle : accepter sans proposition ouverte donne 25, a3 = 0, annoncé à l'image qui suit le tic
  const { NOTIONS_TROC } = await import('./aides/troc.mjs');
  const P = PARTIE.creerPartie({ scene: 'lichen', lumiere: 0, notions: [...NOTIONS_TROC] }, { graine: 1 });
  PARTIE.avancerPartie(P, 30);
  PARTIE.soumettreJoueur(P, { type: 'accepter', rivale: 2 });
  PARTIE.avancerPartie(P, 1);
  const vue = creerLecteur().lire(PARTIE.prendreTrame(P).buffer);
  const { m } = page(823, 707).voir(vue);
  assert.deepEqual(m.refus, { texte: annonceRefus(R.pasDeProposition) }, 'refus 25 d\'une partie annoncé');
});
