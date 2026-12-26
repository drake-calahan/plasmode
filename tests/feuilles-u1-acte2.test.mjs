// Lot I4c du J3 (décision 141 d, § 0.29 du cahier ; décision 125 e et audit-design.md § 3.3, § 3.7, § 3.8, U1-13,
// U1-14) : les feuilles d'I4 (la rivale de l'acte II, le Troc T1 à T5, le Tribut, la proposition ; Pacte et Fusionner
// partent de la feuille de la rivale) passent à la grammaire d'écran d'U1, et la ligne du Front commun aussi.
// - Les mots d'abord : la première ligne de Vu dit en mots ce qui arrive (la situation de la rivale, la question de
//   l'étape du Troc, l'issue), en 16 px × e et en gras ; les chiffres viennent ensuite (U1-13).
// - Les boutons signe et mot (U1-14) : chaque décision de ces feuilles porte un signe (18 px × e) et un mot (14 px × e),
//   d'au moins 56 px de côté à 823 × 707 et en portrait, 72 px à 1400 × 966 (la variable --bouton, 125 e) ; rangés en
//   ligne sous Vu et Pourquoi (le titre « Décision » caché), pour tenir dans la feuille.
// - Les textes à l'échelle : 19 px à 1400 × 966 (les variables --t, --t-mots, --e, que hud.disposer pose).
// - Les feuilles tiennent dans leur place (200 px en paysage, 344 en portrait, 270 à 1400 × 966) selon le modèle de
//   geometrieFeuilleU1 (tests/aides/rivale-acte2.mjs) ; leurs textes passent le lexique.
// - Le Front commun : l'étiquette à l'échelle (19 px à 1400 × 966) et posée au-dessus du contact d'une hauteur
//   d'étiquette à l'échelle (HAUTEUR_ETIQUETTE × e), pour ne pas mordre sur la cellule de contact.
// Ce qu'un essai qui passerait à tort laisserait passer : une feuille d'I4 sans data-u1 (les boutons de 48 px d'avant) ;
// un bouton sans son signe ou sans son mot ; une feuille de l'acte I prise pour une feuille d'I4 ; une feuille qui déborde
// de sa place à l'échelle du PC ; l'étiquette du Front commun en 14 px au PC ou posée sur le contact.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerDocument } from './aides/dom.mjs';
import { relever } from './aides/lexique.mjs';
import { feuilleDe, creerHud, modeleHud, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { couchesActe2, LENTILLE_BESOINS, HAUTEUR_ETIQUETTE } from '../src/interface/lentilles.js';
import { duree } from '../src/interface/textes/eveil.js';
import { vueRivale, RELATION, TOUTES, textesFeuille, hauteurFeuilleU1 } from './aides/rivale-acte2.mjs';

const RIVALE = { genre: 'rivale', org: 2, x: 5, y: 1 };
const troc = (etape, plus = {}) => ({ genre: 'troc', org: 2, leve: false, puces: [], etape, ...plus });
const signesMots = f => f.decisions.map(d => [d.nom, d.signe, d.mot]);
const lexique = f => assert.deepEqual([...textesFeuille(f), ...f.decisions.map(d => d.mot)].flatMap(t => relever(t)), [], JSON.stringify(textesFeuille(f)));
const tient = (f, nom) => {
  for (const forme of ['paysage', 'portrait', 'pc']) {
    const [h, place] = hauteurFeuilleU1(f, forme);
    assert.ok(h <= place, `${nom}, ${forme} : ${Math.round(h)} px ≤ ${place} px (${JSON.stringify(f.vu)} ; ${JSON.stringify(f.pourquoi)})`);
  }
};

test('I4c (rivale) : la feuille de la rivale de l\'acte II dit d\'abord sa situation en mots, puis ses chiffres ; chaque bouton porte un signe et un mot', () => {
  const v = vueRivale(), f = feuilleDe(v, RIVALE, { notions: TOUTES });
  assert.equal(f.u1, true, 'la feuille d\'I4 suit la grammaire U1');
  // (corrections après la contre-épreuve d'I4c, M1 : à l'acte II, la ligne des chiffres ne dit plus de borne ; « au plus
  // + 5 » était la borne du report de campagne, non celle du lieu. Forme d'avant : « f.vu, ['Lichen : en Pacte avec
  // toi', '6 cellules · Humeur + 3 · au plus + 5', `Pacte : encore ${duree(4800)}`] »)
  // (refondu au lot S1-1b, décision 153 c : « cellules vues ». Forme d'avant : « 6 cellules · … »)
  assert.deepEqual(f.vu, ['Lichen : en Pacte avec toi', '6 cellules vues · Humeur + 3', `Pacte : encore ${duree(4800)}`]);
  // Pourquoi garde les lignes adoptées (décision 141 b)
  assert.deepEqual(f.pourquoi, ['Elle propose un Troc · encore 18 s', 'Elle prépare : Appel', 'Front commun : ta part 0,42 / seuil 0,50', 'Ses besoins : S en manque · P en prend']);
  assert.deepEqual(signesMots(f), [['morsure', '⋀', 'Morsure'], ['troc', '⇄', 'Troc'], ['tribut', '⤓', 'Tribut'], ['pacte', '∥', 'Pacte'], ['fusionner', '⋈', 'Fusionner']]);
  // à merci : [Traiter] et la situation
  const m = feuilleDe(vueRivale({ merci: true }), RIVALE, { notions: TOUTES });
  assert.equal(m.vu[0], 'Lichen : son cœur est à ta merci');
  assert.deepEqual(m.decisions[1].nom === 'traiter' && [m.decisions[1].signe, m.decisions[1].mot], ['⊙', 'Traiter']);
  // sans Pacte ni proposition : « ta rivale » ; un Pacte rompu ; une proposition sans Pacte
  const nu = [0, -1, -1, 0, 500, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0, -1];
  // (corrections après la contre-épreuve d'I4c, M1. Formes d'avant : « …vu, ['Lichen : ta rivale', '6 cellules · Humeur
  // − 2 · au plus + 5'] » et « …vu, ['Lichen : Pacte rompu', '6 cellules · Humeur + 3 · au plus + 5', `Pacte rompu :
  // encore ${duree(300)}`] »)
  // (refondu au lot S1-1b, décision 153 c : « cellules vues ». Forme d'avant : « 6 cellules · … »)
  assert.deepEqual(feuilleDe(vueRivale({ relations: [nu], humeur: -2, intentions: [] }), RIVALE, { notions: TOUTES }).vu, ['Lichen : ta rivale', '6 cellules vues · Humeur − 2']);
  const rompu = [...nu]; rompu[F.RL_PACTE_ROMPU] = 900;
  // (refondu au lot S1-1b, décision 153 c : « cellules vues ». Forme d'avant : « 6 cellules · … »)
  assert.deepEqual(feuilleDe(vueRivale({ relations: [rompu] }), RIVALE, { notions: TOUTES }).vu, ['Lichen : Pacte rompu', '6 cellules vues · Humeur + 3', `Pacte rompu : encore ${duree(300)}`]);
  const propose = [...RELATION]; propose[F.RL_PACTE] = -1;
  assert.equal(feuilleDe(vueRivale({ relations: [propose] }), RIVALE, { notions: TOUTES }).vu[0], 'Lichen : elle te propose un Troc');
  // l'acte I (le champ 39 à 0) : la feuille du J2, hors de cette grammaire
  const a1 = feuilleDe(vueRivale({ relations: null }), RIVALE, { notions: TOUTES });
  assert.notEqual(a1.u1, true, 'l\'acte I garde sa feuille');
  for (const g of [f, m]) { lexique(g); tient(g, g.vu[0]); }
  // le cas le plus long : à merci, Pacte et Pacte rompu sans fin proche, Humeur − 10, grands nombres
  const long = [...RELATION]; long[F.RL_PACTE_ROMPU] = 99999; long[F.RL_PACTE] = 99999; long[F.RL_X] = 80; long[F.RL_Y] = 9999; long[F.RL_FIN] = 2400;
  const g = feuilleDe(vueRivale({ merci: true, relations: [long], humeur: -10 }), RIVALE, { notions: TOUTES });
  lexique(g); tient(g, 'le cas long');
});

test('I4c (Troc T1 à T5) : la question ou l\'issue d\'abord, l\'étape ensuite ; les boutons du nutriment et du montant en signe et mot', () => {
  const v = vueRivale(), o = { notions: TOUTES };
  const f1 = feuilleDe(v, troc(1), o);
  assert.equal(f1.u1, true);
  assert.deepEqual(f1.vu, ['Quel nutriment donnes-tu ?', 'Troc avec Lichen · étape 1 sur 5']);
  assert.deepEqual(signesMots(f1), [['donne', 'S', 'à toi 40'], ['donne', 'P', 'à toi 12']]);
  const f2 = feuilleDe(v, troc(2, { k1: 0 }), o);
  assert.deepEqual(f2.vu, ['Tu donnes S : combien ?', 'Troc avec Lichen · étape 2 sur 5']);
  assert.deepEqual(signesMots(f2), [['retour', '‹', 'Retour'], ['montant', '20', 'S'], ['montant', '40', 'S'], ['montant', '80', 'S']]);
  const f3 = feuilleDe(v, troc(3, { k1: 0, montant: 20 }), o);
  assert.deepEqual(f3.vu, ['Tu donnes 20 S : que demandes-tu ?', 'Troc avec Lichen · étape 3 sur 5']);
  assert.deepEqual(signesMots(f3), [['retour', '‹', 'Retour'], ['demande', 'P', 'elle en prend']]);
  const v4 = vueRivale({ j2: { additionFantome: [0, 0, 0, 0, 0, 0, 0, 2] }, j3: { apercuActe: [F.COMMANDES.traiter, 2, 0, 20, 1, 7, 0, 0] } });
  const f4 = feuilleDe(v4, troc(4, { k1: 0, montant: 20, k2: 1 }), o);
  assert.deepEqual(f4.vu, ['Tu donnes 20 S, tu reçois 7 P', 'Troc avec Lichen · étape 4 sur 5']);
  assert.deepEqual(f4.pourquoi, ['Humeur + 2']);
  const f5 = feuilleDe(v, troc(5, { k1: 0, montant: 20, k2: 1, y: 7, issue: null }), o);
  assert.deepEqual(f5.vu, ['Tu donnes 20 S, tu reçois 7 P', 'Troc avec Lichen · envoyé']);
  const f5ok = feuilleDe(v, troc(5, { k1: 0, montant: 20, k2: 1, y: 7, issue: { genre: 'troc' } }), o);
  assert.deepEqual(f5ok.vu, ['Tu as donné 20 S, tu as reçu 7 P', 'Troc avec Lichen · fait']);
  const f5r = feuilleDe(v, troc(5, { k1: 0, montant: 20, k2: 1, y: 7, issue: { genre: 'refus', raison: 21 } }), o);
  assert.deepEqual(f5r.vu, ['Refus : y changé', 'Troc avec Lichen · refusé']);
  assert.deepEqual(signesMots(f5r), [['refaire', '↻', 'Refaire']]);
  for (const [k, f] of [f1, f2, f3, f4, f5, f5ok, f5r].entries()) { assert.equal(f.u1, true, `T${k}`); lexique(f); tient(f, f.vu[1]); }
});

test('I4c (Tribut, proposition) : la question d\'abord ; [20 S] en signe « 20 » et mot « S » ; [Accepter] en signe et mot', () => {
  const v = vueRivale(), t = feuilleDe(v, { genre: 'tribut', org: 2, leve: false, puces: [] }, { notions: TOUTES });
  assert.equal(t.u1, true);
  assert.deepEqual(t.vu, ['Que donnes-tu à Lichen ?', 'Tribut à Lichen']);
  assert.deepEqual(t.decisions.map(d => [d.signe, d.mot]), [['20', 'S'], ['40', 'S'], ['80', 'S'], ['20', 'P'], ['40', 'P'], ['80', 'P']]);
  const p = feuilleDe(v, { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES });
  assert.equal(p.u1, true);
  assert.deepEqual(p.vu, ['Lichen te propose un Troc · encore 18 s', 'Tu reçois 40 P, tu donnes 12 S']);
  assert.deepEqual(signesMots(p), [['accepter', '✓', 'Accepter']]);
  // une épingle d'un autre genre (Appel) garde la feuille du J2
  assert.notEqual(feuilleDe(vueRivale({ intentions: [[2, 2, 6, 2, 0, 700]] }), { genre: 'epingleRivale', org: 2, rang: 0 }, { notions: TOUTES }).u1, true);
  for (const f of [t, p]) { lexique(f); tient(f, f.vu[0]); }
});

test('I4c (page) : la feuille d\'I4 porte data-u1, ses boutons le signe et le mot (classe u1b), la feuille de style les tailles d\'U1 ; à 1400 × 966, 19 px et 72 px', () => {
  for (const [L, H, t, b] of [[823, 707, '14px', '56px'], [1400, 966, '19px', '72px'], [369, 905, '14px', '56px']]) {
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle });
    const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H); ecran.disposer(L, H);
    assert.deepEqual([hud.racine.style['--t'], hud.racine.style['--bouton']], [t, b], `${L} × ${H} : texte ${t}, bouton ${b}`);
    const cherche = (e, p) => { const l = []; for (const c of e.children ?? []) { if (p(c)) l.push(c); l.push(...cherche(c, p)); } return l; };
    const f = feuilleDe(vueRivale(), RIVALE, { notions: TOUTES });
    const m = { boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: f, pouls: null, fantome: null, pioche: null };
    ecran.image(m, null, null, {}, {});
    const feuille = cherche(hud.racine, c => c.getAttribute && c.getAttribute('data-role') === 'feuille')[0];
    assert.equal(feuille.getAttribute('data-u1'), '1', `${L} : data-u1`);
    // (corrigé avant le code : la forme de ff8ba09, cherche(hud.racine, c => c.tagName === 'BUTTON' && c.className.includes('action')),
    // comptait aussi les boutons hors de la feuille (fantôme, pioche, carnet) et le bouton sans nom du HUD ; on prend ceux de la feuille qui portent un nom)
    const boutons = cherche(feuille, c => c.tagName === 'BUTTON' && c.className.includes('action') && !!c.getAttribute('data-nom'));
    assert.equal(boutons.length, 5);
    for (const [k, bt] of boutons.entries()) {
      assert.ok(/\bu1b\b/.test(bt.className), `${f.decisions[k].nom} : la classe u1b`);
      assert.deepEqual(bt.children.filter(c => c.tagName === 'SPAN').map(c => [c.className, c.textContent]), [['signe', f.decisions[k].signe], ['mot', f.decisions[k].mot]], f.decisions[k].nom);
    }
    // une feuille d'avant (une structure du J2) : sans data-u1, ses boutons au texte seul
    ecran.image({ ...m, feuille: { genre: 'structure', vu: [], pourquoi: [], decision: null, decisions: [{ nom: 'trancher', texte: 'Trancher' }] } }, null, null, {}, {});
    assert.equal(feuille.getAttribute('data-u1'), '0');
    const tr = cherche(hud.racine, c => c.tagName === 'BUTTON' && c.getAttribute('data-nom') === 'trancher')[0];
    assert.equal(tr.textContent, 'Trancher'); assert.ok(!/\bu1b\b/.test(tr.className));
  }
  for (const r of [
    '.hud .feuille-j2[data-u1="1"] { flex-wrap: wrap; row-gap: 10px; align-content: flex-start; }',
    '.hud .feuille-j2[data-u1="1"] section.decision { flex: 1 0 100%; order: 3; }',
    '.hud .feuille-j2[data-u1="1"] section.decision h3 { display: none; }',
    '.hud .feuille-j2[data-u1="1"] section.decision > div { display: flex; flex-wrap: wrap; gap: 6px; }',
    '.hud .feuille-j2[data-u1="1"] .action { min-width: var(--bouton, 56px); min-height: var(--bouton, 56px); padding: 0 8px; }',
    '.hud .feuille-j2[data-u1="1"] section.vu .ligne:first-child { font-size: var(--t-mots, 16px); line-height: calc(20px * var(--e, 1)); font-weight: 700; }',
    '.hud .feuille-j2[data-forme="portrait"][data-u1="1"] section.vu { flex: 1 0 100%; }',
    '.hud .feuille-j2[data-forme="portrait"][data-u1="1"] section.decision { order: 2; }',
  ]) assert.ok(STYLE.includes(r), `STYLE porte : ${r}`);
  // les règles d'U1 viennent après la grille d'I4 (même poids : la dernière l'emporte)
  assert.ok(STYLE.indexOf('.hud .feuille-j2[data-u1="1"] section.decision > div') > STYLE.indexOf('.hud .feuille-j2[data-grille="2"] section.decision > div'));
});

test('I4c (Front commun) : l\'étiquette à l\'échelle, 19 px à 1400 × 966, posée au-dessus du contact d\'une hauteur d\'étiquette à l\'échelle', () => {
  const CP = () => [0.5, 0.5, 1];
  for (const [L, H, e, px] of [[823, 707, 1, 14], [1400, 966, 1.35, 19]]) {
    const cam = creerCamera({ largeur: 12, hauteur: 8 });
    redimensionner(cam, L, H); poserBoite(cam, { cx: 6, cy: 4, rayon: 5 });
    const f = couchesActe2(vueRivale({ j3: { cellulesP: CP } }), { lentille: LENTILLE_BESOINS }, cam, { besoins: true, echelle: e }).frontCommun;
    const c = versEcran(cam, 4.5, 1.5);
    assert.ok(Math.abs(f.y - (c.y - cam.echelle / 2 - Math.round(HAUTEUR_ETIQUETTE * e))) < 1e-9, `${L} : ${f.y} = ${c.y} − ${cam.echelle / 2} − ${Math.round(HAUTEUR_ETIQUETTE * e)}`);
    // la toile du J2 l'écrit en px × e, à ce y
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle });
    const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(L, H); ecran.disposer(L, H);
    const cherche = (x, role) => { for (const k of x.children ?? []) { if (k.getAttribute && k.getAttribute('data-role') === role) return k; const r = cherche(k, role); if (r) return r; } return null; };
    const A = cherche(hud.racine, 'couches-j2').getContext('2d').appels;
    A.length = 0;
    ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, vueRivale({ j3: { cellulesP: CP } }), cam, { lentille: LENTILLE_BESOINS }, { besoins: true });
    let font = null, ecrit = null;
    for (const a of A) { if (a[0] === '=font') font = a[1]; else if (a[0] === 'fillText' && /ta part/.test(a[1])) { ecrit = { font, y: a[3] }; break; } }
    assert.ok(ecrit && new RegExp(`^${px}px`).test(ecrit.font), `${L} : ${ecrit && ecrit.font}, ${px} px attendus`);
    assert.ok(Math.abs(ecrit.y - f.y) < 1e-9, `${L} : écrite à y ${ecrit.y} (${f.y})`);
  }
});

// (lot I4c, vu au banc : tools/banc/i4c-captures.mjs à 1400 × 966, la liste des décisions en colonne, chaque bouton à
// 1 068 px de large et la feuille débordée, 535 px pour 270) la règle du J2 « section.decision > div { flex-direction:
// column } » s'applique aussi sous data-u1 : la liste d'U1 la remet en rangée
test('I4c (page) : sous data-u1, la liste des décisions est une rangée (la colonne du J2 remise en ligne, après elle)', () => {
  const rangee = '.hud .feuille-j2[data-u1="1"] section.decision > div { flex-direction: row; align-items: stretch; }';
  assert.ok(STYLE.includes(rangee), `STYLE porte : ${rangee}`);
  assert.ok(STYLE.indexOf(rangee) > STYLE.indexOf('.hud .feuille-j2 section.decision > div { display: flex; flex-direction: column; gap: 6px; }'));
});

// (lot I4c, vu au banc : i4c-troc2-823x707.jpg, la colonne Vu à un tiers de la feuille, « ? » et « sur 5 » seuls sur
// leur ligne, à côté d'un Pourquoi vide qui garde ses deux tiers) sous data-u1, un Pourquoi sans ligne est caché ; hors
// d'U1 (une feuille du J2), il reste montré comme avant
test('I4c (page) : sous data-u1, la section Pourquoi sans ligne est cachée, et la colonne Vu prend la largeur', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); const d = ecran.disposer(823, 707);
  const camera = creerCamera({ largeur: 12, hauteur: 8 }); redimensionner(camera, 823, 707, d.marges); poserBoite(camera, { cx: 6, cy: 4, rayon: 5 });
  const cherche = (e, p) => { const l = []; for (const c of e.children ?? []) { if (p(c)) l.push(c); l.push(...cherche(c, p)); } return l; };
  const section = nom => cherche(hud.racine, c => c.tagName === 'SECTION' && c.getAttribute('data-role') === nom)[0]
    ?? cherche(hud.racine, c => c.tagName === 'SECTION' && c.className === nom)[0];
  const m = f => ({ ...modeleHud({ vue: vueRivale(), etat: {}, camera, disposition: d, notions: TOUTES }), feuille: f });
  const t2 = feuilleDe(vueRivale(), troc(2, { k1: 0 }), { notions: TOUTES });
  assert.deepEqual([t2.u1, t2.pourquoi], [true, []]);
  hud.image(m(t2)); ecran.image(m(t2), null, null, {}, {});
  assert.equal(section('pourquoi').hidden, true, 'Troc T2 : Pourquoi vide, caché');
  const r = feuilleDe(vueRivale(), RIVALE, { notions: TOUTES });
  hud.image(m(r)); ecran.image(m(r), null, null, {}, {});
  assert.equal(section('pourquoi').hidden, false, 'rivale : Pourquoi montré');
  const s = { genre: 'structure', vu: ['Une boucle'], pourquoi: [], decision: null, decisions: [] };
  hud.image(m(s)); ecran.image(m(s), null, null, {}, {});
  assert.equal(section('pourquoi').hidden, false, 'hors d\'U1 : Pourquoi vide montré comme avant');
});

// (Corrections après la contre-épreuve d'I4c, M1 ; J3-88 : « chaque chiffre de la feuille égale le champ dont il vient » ;
// J3-113.) Le lot I4c avait ajouté à la ligne des chiffres « · au plus + 5 » : HUMEUR_BORNE de textes/acte1.js, la borne
// du report de l'Humeur d'un lieu à l'autre de la campagne (src/jeu/campagne.js). Dans un lieu de l'acte II, l'Humeur va de
// − 10 à + 10 (HUMEUR de src/logique/humeur.js), le Pacte se signe à + 5, et Troc et Tribut la montent de 3 par ronde :
// « au plus + 5 » y est faux, et ne vient d'aucun champ de la trame. La ligne reprend la forme d'I4, sans borne
// (« Humeur + 3 »). Ce qu'un essai qui passerait à tort laisserait passer : une borne écrite que la trame ne porte pas,
// fausse dès que l'Humeur dépasse + 5.
test('I4c, corrections (M1) : à l\'acte II, la ligne de l\'Humeur ne dit aucune borne ; au-dessus de + 5, elle dit le champ', () => {
  const attendus = [[6, '+ 6'], [8, '+ 8'], [10, '+ 10'], [5, '+ 5'], [-10, '− 10']];
  for (const [h, t] of attendus) {
    const f = feuilleDe(vueRivale({ humeur: h }), RIVALE, { notions: TOUTES });
    assert.equal(f.u1, true);
    // (refondu au lot S1-1b, décision 153 c : « cellules vues ». Forme d'avant : « 6 cellules · … »)
    assert.equal(f.vu[1], `6 cellules vues · Humeur ${t}`, `Humeur ${h}`);
    for (const ligne of [...f.vu, ...f.pourquoi]) assert.equal(/au plus/.test(ligne), false, `Humeur ${h} : « ${ligne} » ne dit pas de borne`);
  }
});
