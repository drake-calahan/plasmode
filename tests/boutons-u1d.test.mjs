// PLASMODE v2 — lot U1d du J3, U1-14 (audit de l'interface, § 3.4 M3 et § 5 tâche 14 ; maquettes detour-1-debut-823,
// contact-1-azur-823) : chaque bouton de coin porte un signe (18 px) et un mot (14 px) sous la disposition u1 :
// « ⊕ Zoom », « ⊖ Zoom », « ❚❚ Pause », « ▶ × 1 », « ♥ Pouls », « ◎ Lentille », « ⟋ Lame ». L'aide des gestes filtre aussi
// les gestes de l'acte I par les notions du lieu : l'aide d'Éveil n'a ni Morsure ni Lame (ni Pouls, ni pioche).
// Ce qu'un essai qui passerait à tort laisserait passer : un bouton sans son mot (le signe seul, comme « ❚❚ » d'avant) ;
// un mot hors de son élément (la taille ne se lirait pas) ; l'aide d'Éveil avec la Morsure ; l'aide de La lampe sans la
// pioche (La lampe en a une) ; une notion de l'acte II qui ne s'ajouterait plus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';
import { relever } from './aides/lexique.mjs';
import { creerHud, modeleHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera } from '../src/interface/camera.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { aideGestes } from '../src/interface/textes/acte2.js';
import { AIDE_GESTES } from '../src/interface/textes/acte1.js';
import { creerSeance } from '../src/jeu/page.js';
import { LIEUX_ACTE_I } from '../src/jeu/campagne.js';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries([...LIEUX_ACTE_I, 'dedale'].map(n => [n, lire(n)]));
const ouvertes = l => [...l.notions, ...(l.aides ?? [])];

// les signes et les mots des maquettes (detour-1-debut-823.html, contact-1-azur-823.html)
// (refondu par le lot U1e, décision 138 c : le bouton du temps porte l'horloge ◷, plus le signe ▶ du bouton Pause en pause.
// Forme d'avant : vitesse: ['▶', '× 1'].)
const ATTENDUS = {
  lentille: ['◎', 'Lentille'], plus: ['⊕', 'Zoom'], moins: ['⊖', 'Zoom'], pause: ['❚❚', 'Pause'], vitesse: ['◷', '× 1'],
  pouls: ['♥', 'Pouls'], lame: ['⟋', 'Lame'],
};
const signeMot = b => b.children.filter(c => c.tagName === 'SPAN').map(c => [c.className, c.textContent]);

test('U1-14 : sous u1, chaque bouton de coin porte un signe (18 px) puis un mot (14 px) ; hors de u1, le texte d\'avant', () => {
  for (const [L, H] of [[823, 707], [1400, 966]]) {
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    const d = hud.disposer(L, H, { u1: true }); ecran.disposer(L, H, { u1: true });
    const v = creerLecteur().lire(trameEveil());
    hud.image(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: 114, hauteur: 114 }), disposition: d, vitesse: { choisie: 1, effective: null } }));
    ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
    for (const [nom, [signe, mot]] of Object.entries(ATTENDUS)) {
      const b = role(document.body, nom);
      assert.ok(b, `${L} : le bouton ${nom}`);
      assert.deepEqual(signeMot(b), [['signe', signe], ['mot', mot]], `${L} : ${nom} porte « ${signe} » puis « ${mot} »`);
      assert.deepEqual(relever(mot), [], `${nom} : « ${mot} » au lexique`);
    }
    // en pause : le signe du bouton Pause devient ▶ et son mot « Jouer » ; le bouton du temps garde sa vitesse
    // (lot U1e, vu au banc final-2 : « Reprendre » débordait du bouton de 56 px en 823 × 707. Forme de c :
    //   assert.deepEqual(signeMot(role(document.body, 'pause')), [['signe', '▶'], ['mot', 'Reprendre']]);)
    // (refondu par le lot U1e, décision 138 c : deux boutons voisins disaient « ▶ Pause » et « ▶ pause ». Forme d'avant :
    //   assert.deepEqual(signeMot(role(document.body, 'pause')), [['signe', '▶'], ['mot', 'Pause']]);
    //   assert.deepEqual(signeMot(role(document.body, 'vitesse'))[1], ['mot', 'pause']);)
    hud.image(modeleHud({ vue: v, etat: { pause: true }, camera: creerCamera({ largeur: 114, hauteur: 114 }), disposition: d }));
    assert.deepEqual(signeMot(role(document.body, 'pause')), [['signe', '▶'], ['mot', 'Jouer']]);
    assert.equal(role(document.body, 'pause').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(signeMot(role(document.body, 'vitesse'))[1], ['mot', '× 1']);
  }
  // la feuille de style : le signe à --t-gros (18 px à l'échelle), le mot à --t (14 px), l'un sous l'autre
  for (const r of ['.hud .u1b .signe { display: block; font-size: var(--t-gros, 18px); line-height: 1; }',
    '.hud .u1b .mot { display: block; font-size: var(--t, 14px); line-height: calc(17px * var(--e, 1)); white-space: pre-line; }']) assert.ok(STYLE.includes(r), `STYLE porte : ${r}`);
  // hors de u1 : les boutons d'avant (texte seul)
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const d = hud.disposer(823, 707); const v = creerLecteur().lire(trameEveil());
  hud.image(modeleHud({ vue: v, etat: {}, camera: creerCamera({ largeur: 114, hauteur: 114 }), disposition: d }));
  assert.equal(role(document.body, 'lentille').textContent, 'Lentille');
  assert.equal(role(document.body, 'pause').textContent, '❚❚');
  assert.equal(role(document.body, 'plus').textContent, '+');
  assert.equal(signeMot(role(document.body, 'lentille')).length, 0);
});

test('U1-14 : l\'aide des gestes filtre l\'acte I par les notions du lieu — Éveil n\'a ni Morsure ni Lame', () => {
  const cles = (l, o) => aideGestes(ouvertes(l), o).map(([c]) => c);
  // (refondu à la tâche S1-2c1, décision 161 a, c, e : la barre d'ordres, la Route et la croix du clavier ont leur ligne ; formes d'avant, dans
  // l'ordre : ['appel', 'appelFlocon', 'feuille', 'lire'] ; ['appel', 'appelFlocon', 'feuille', 'pouls', 'lire'] ; ['appel', 'appelFlocon',
  // 'feuille', 'morsure', 'lame', 'pouls', 'lire'])
  // Éveil : l'Appel (et l'Appel sur un flocon), la feuille, la lecture ; ni Morsure, ni Lame, ni Pouls, ni pioche
  // (refondu à la tâche T2b-20, décision 260 e : déplacer la vue a sa ligne, 'vue', après les ordres de la barre, dans tous les lieux ; formes d'avant : les mêmes listes sans elle)
  assert.deepEqual(cles(LIEUX.eveil, { pioche: LIEUX.eveil.pioche }), ['appel', 'vue', 'appelFlocon', 'feuille', 'lire', 'croix']);
  // Le détour : le Pouls (cran) s'ajoute ; ni Morsure ni Lame
  // (refondu à la tâche S1-2i, décision 190 g : la page s'ouvre sur les ordres de la barre, dans l'ordre de ses cases ; formes d'avant : au Détour
  // ['appel', 'appelFlocon', 'feuille', 'barre', 'route', 'pouls', 'lire', 'croix', 'relier'] ; à Premier contact ['appel', 'appelFlocon', 'feuille',
  // 'morsure', 'barre', 'route', 'lame', 'pouls', 'lire', 'croix', 'deplacerCoeur', 'relier'] ; à La lampe et au dédale [...Object.keys(AIDE_GESTES),
  // 'deplacerCoeur', 'relier', …], sans autre changement)
  // (refondu à la tâche S1-2c3 : Relier s'ouvre au Détour, à Premier contact, à La lampe et au dédale, décision 164 f, et sa ligne vient à la suite ; formes d'avant : sans elle)
  assert.deepEqual(cles(LIEUX.detour, { pioche: LIEUX.detour.pioche }), ['barre', 'appel', 'route', 'relier', 'vue', 'appelFlocon', 'feuille', 'pouls', 'lire', 'croix']);
  // Premier contact : la Morsure et la Lame (coupe) s'ajoutent ; pas de pioche
  // (refondu à la tâche S1-2a2 : Déplacer le cœur s'ouvre à Premier contact et à La lampe, décision 158 e, et son geste vient à la suite ;
  // formes d'avant : « ['appel', 'appelFlocon', 'feuille', 'morsure', 'lame', 'pouls', 'lire'] » et « Object.keys(AIDE_GESTES) » ; à la tâche
  // S1-2c1b, les lignes de 161 et celle de 158 e ensemble : « […, 'barre', 'route', 'lame', 'pouls', 'lire', 'croix'] » d'un côté,
  // « ['appel', 'appelFlocon', 'feuille', 'morsure', 'lame', 'pouls', 'lire', 'deplacerCoeur'] » de l'autre)
  assert.deepEqual(cles(LIEUX.contact, { pioche: LIEUX.contact.pioche }), ['barre', 'appel', 'route', 'relier', 'lame', 'vue', 'appelFlocon', 'feuille', 'morsure', 'pouls', 'lire', 'croix', 'deplacerCoeur']);
  // La lampe : la pioche (lampe.json : "pioche": true)
  const LAMPE = ['barre', 'appel', 'route', 'relier', 'lame', 'vue', 'appelFlocon', 'feuille', 'morsure', 'pouls', 'pioche', 'lire', 'croix', 'deplacerCoeur'];
  assert.deepEqual(cles(LIEUX.lampe, { pioche: LIEUX.lampe.pioche }), LAMPE); assert.ok(Object.keys(AIDE_GESTES).every(c => LAMPE.includes(c)), 'tout l\'acte I');
  // le dédale : tout l'acte I, puis les gestes de l'acte II ouverts
  // (refondu au lot I5-carmin : la Retenue, ouverte au Dédale, a son aide, AIDE_GESTES_ACTE_II.retenue ; forme d'avant :
  //     assert.deepEqual(cles(LIEUX.dedale, { pioche: LIEUX.dedale.pioche }), [...Object.keys(AIDE_GESTES), 'deplacerCoeur', 'citerne', 'soin']);)
  assert.deepEqual(cles(LIEUX.dedale, { pioche: LIEUX.dedale.pioche }), [...LAMPE, 'citerne', 'soin', 'retenue']);
  // la carte de titre de la séance dit si le lieu a une pioche
  for (const nom of ['eveil', 'lampe']) {
    const t = creerSeance({ lieux: LIEUX, lieu: nom, titre: true }).carteTitre();
    assert.equal(t.pioche, LIEUX[nom].pioche === true, `${nom} : carteTitre().pioche`);
  }
  // le DOM : [Gestes] de la carte de titre d'Éveil ouvre une aide sans Morsure ni Lame
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707, { u1: true }); ecran.disposer(823, 707, { u1: true });
  const t = creerSeance({ lieux: LIEUX, lieu: 'eveil', titre: true }).carteTitre();
  ecran.titre(t);
  const gestes = chercher(document.body, e => e.getAttribute && e.getAttribute('data-nom') === 'gestes')[0];
  assert.ok(gestes, '[Gestes]');
  gestes.declencher('click');
  const aide = role(document.body, 'aide-gestes');
  assert.ok(aide && visible(aide), 'l\'aide montrée');
  const lignes = chercher(aide, e => e.getAttribute && e.getAttribute('data-role') === 'geste').map(e => e.textContent);
  assert.equal(lignes.length, 6, lignes.join(' | '));   // (S1-2c1) la croix du clavier en plus ; forme d'avant : 4 ; (T2b-20, 260 e) déplacer la vue en plus ; forme d'avant : 5
  assert.ok(!lignes.some(l => /Morsure|Lame|pioche|carte/.test(l)), `ni Morsure, ni Lame, ni pioche : ${lignes.join(' | ')}`);
});

// (sprint S1, lot S1-1d, § 3.5 : aucun état porté par la couleur seule) vu au banc des gestes : la touche L ne changeait que le fond
test('S1 § 3.5 : la Lame armée se dit en mots sur son bouton (« Armée »), son nom reste « Lame » au lecteur d\'écran', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(1400, 966, { u1: true }); ecran.disposer(1400, 966, { u1: true });
  const image = lameArmee => ecran.image({ boutons: { pouls: true, lame: true, lameArmee }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, null, null, {}, {});
  const lame = () => role(document.body, 'lame');
  image(true); assert.deepEqual([signeMot(lame()), lame().getAttribute('aria-pressed'), lame().getAttribute('aria-label')], [[['signe', '⟋'], ['mot', 'Armée']], 'true', 'Lame']);
  image(false); assert.deepEqual([signeMot(lame())[1], lame().getAttribute('aria-pressed')], [['mot', 'Lame'], 'false']);
});
