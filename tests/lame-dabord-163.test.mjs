// Décision 163 (d, e) du J3 (sprint S1, lot A « Viser juste »). (d) « La Lame armée, les panneaux qui ne sont que du texte laissent
// passer le doigt : le trait commence où le doigt se pose. Un bouton reste un bouton. » Le joueur neuf (graine 13, 4:24) a tracé une
// coupe depuis le panneau de droite : la page l'a perdue. (e) « D'abord sur un Appel seul ne change rien : le bouton est gris et dit
// Un seul Appel : tout y va déjà. La feuille de la Poussée dit ce qu'elle coûtera vraiment à cet instant (15 S dépensés, la feuille
// parlait de 5). »
import test from 'node:test';
import assert from 'node:assert/strict';
import { STYLE, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerLecteur, TYPE_MORSURE, PRIX_CELLULE } from '../src/interface/lecteur-trame.js';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { creerEcrivain, ecrireTrame, validerEvenements } from '../src/logique/trame.js';
import { disposition as dispositionTrame } from '../src/logique/trame-format.js';
import { LIBRE } from '../src/logique/intention.js';
import { vueDe, doigt, L, H, DISPO } from './aides/viser-163.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { creerDocument } from './aides/dom.mjs';
import { relever } from './aides/lexique.mjs';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], AZUR = segment(68, 40, 90, 40).map(([x, y]) => [x, y, 2]);
const COEUR = { x: 40, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] };
const monde = (o = {}) => vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, gisements: [], taches: [], coeurs: [COEUR], epingles: [], jetons: { libres: 1 }, tic: 300, j2: codeAzur(CORPS.length, AZUR.length), ...o }));
const [UN, DEUX] = [{ numero: 3, x: 60, y: 42, t0: 100 }, { numero: 5, x: 30, y: 62, t0: 160 }];
const CAMERA = { cx: 56, cy: 50, rayon: 26 };

// ---------------------------------------------------------------- (d) la Lame et les panneaux

// (refondu à la tâche S1-2c2 : l'aide d'un ordre armé est une plaque, décision 166 d, sauf celle de la Lame, que son trait traverse ; forme d'avant : sans `.aideOrdre .dit`)
// (décision 237 a, lot T2b-15) la ligne « 1 corps délié » se touche ; la Lame armée, elle laisse passer le doigt comme le panneau où elle est. Forme d'avant : sans `.etage2`, qui ne se touchait pas
const PANNEAUX = ['.objectif', '.menace', '.economie', '.legende', '.bulle', '.carnet > span', '.refus > span', '.carte', '.aideOrdre .dit', '.etage2'];
const regles = STYLE.split('\n').flatMap(l => { const m = /^(\.hud[^{]*)\{([^}]*)\}/.exec(l); return m ? [{ selecteurs: m[1].split(/,(?![^(]*\))/).map(s => s.trim()), corps: m[2] }] : []; });
test('163 (d) : la Lame armée, chaque panneau de texte laisse passer le doigt ; aucun autre élément qui le prend n\'est un simple panneau', () => {
  const r = regles.find(x => x.selecteurs.some(s => s.startsWith('.hud[data-lame="1"]')));
  assert.ok(r, 'la règle'); assert.match(r.corps, /pointer-events: none/);
  for (const p of PANNEAUX) assert.ok(r.selecteurs.join().includes(p), p);
  assert.ok(!/button|\.puce|\.action|\.feuille|\.question/.test(r.selecteurs.join()), 'un bouton, une feuille et une question restent');
  // tout ce qui prend le doigt dans la feuille de style : un bouton, un état ouvert (feuille, question, pioche, carte pleine), ou un des panneaux de la règle
  const ouverts = /button|\.feuille|\.question|\.pioche|\.cartePleine|\.puces|\.rangee|\.fermer|\.carteGrande|\.emergence|\.coin|\.temps|\.fantome/;
  for (const x of regles) if (/pointer-events: auto/.test(x.corps)) for (const s of x.selecteurs) if (!ouverts.test(s)) assert.ok(PANNEAUX.some(p => s.includes(p.split(' ')[0])), `${s} prend le doigt, la Lame armée`);
});

test('163 (d) : l\'écran dit la Lame armée à ses panneaux (data-lame), et la rend dès qu\'elle est rangée', () => {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(L, H, { u1: true, j2: true }); ecran.disposer(L, H, { u1: true, j2: true });
  const image = lameArmee => { ecran.image({ boutons: { pouls: true, lame: true, lameArmee }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null }, null, null, {}, {}); return hud.racine.getAttribute('data-lame'); };
  assert.deepEqual([image(false), image(true), image(true), image(false)], ['0', '1', '1', '0']);
});

test('163 (d) : le contrôle coupe un trait qui commence à la place du panneau Économie, à droite, au-dessus du corps', () => {
  const E = DISPO.places.economie, de = [E.x + E.l / 2, E.y + E.h / 2], vue = monde(), vise = (cx, cy) => doigt(vue, { camera: { cx, cy, echelle: 12.92, palier: 1 } });
  const [x, y] = vise(50, 52).ecran(50, 52), b = vise(50 - (de[0] - x) / 12.92, 52 - (de[1] + 110 - y) / 12.92);   // le corps passe 110 px sous le centre du panneau
  const p = b.ecran(50, 52); assert.ok(Math.abs(p[0] - de[0]) < 1 && Math.abs(p[1] - de[1] - 110) < 1, `${p} sous ${de}`);
  const lances = b.glisserLame(de, [de[0], de[1] + 190]);
  assert.deepEqual(lances.map(c => [c.type, c.x0, c.x1]), [['couper', 50, 50]]);
});

// ---------------------------------------------------------------- (e) D'abord, et le prix de la Poussée

const MOT = 'Un seul Appel : tout y va déjà.';
const ouvrir = (vue, e) => { const b = doigt(vue, { camera: CAMERA }), t = b.toucher(b.ecran(e.x, e.y)); assert.deepEqual([t.etat.feuille?.genre, t.etat.feuille?.numero], ['epingle', e.numero]); return t; };
const decision = (t, nom) => t.hud().feuille.decisions.find(d => d.nom === nom);
test('163 (e) : [D\'abord] sur un Appel seul est gris, la feuille et l\'écran disent « Un seul Appel : tout y va déjà », et rien n\'est soumis', () => {
  const t = ouvrir(monde({ epingles: [UN] }), UN), d = decision(t, 'dabord');
  assert.ok(d, 'le bouton reste là'); assert.equal(d.inactif, true); assert.deepEqual(relever(MOT), []);
  assert.ok(t.hud().feuille.pourquoi.some(l => /un seul Appel, tout y va déjà/.test(l)), t.hud().feuille.pourquoi.join(' | '));
  assert.equal(t.ctl.bouton('dabord'), false); assert.deepEqual(t.soumis, []); assert.equal(t.hud().refus?.texte, MOT);
  // le double toucher, l'autre chemin de la même décision
  const b = doigt(monde({ epingles: [UN] }), { camera: CAMERA }), p = b.ecran(UN.x, UN.y), u = b.toucher(p, (ctl, q) => { q('bas', p); q('haut', p); });
  assert.deepEqual(u.soumis, []); assert.equal(u.hud().refus?.texte, MOT);
});

test('163 (e) : deux Appels, [D\'abord] agit comme avant ; un Appel et une Morsure, l\'Appel est toujours seul à attirer', () => {
  const t = ouvrir(monde({ epingles: [UN, DEUX] }), DEUX); assert.notEqual(decision(t, 'dabord').inactif, true);
  assert.equal(t.ctl.bouton('dabord'), true); assert.deepEqual(t.soumis, [{ type: 'prioriser', epingle: 5 }]);
  const m = ouvrir(monde({ epingles: [UN, { numero: 7, x: 75, y: 40, t0: 200, type: TYPE_MORSURE }] }), UN); assert.equal(decision(m, 'dabord').inactif, true);
});

// (refondu à la décision 182 (a) du J3, § 0.64 : elle paie ses cellules une à une ; la feuille dit le prix d'une cellule et combien le Trésor en paie, l'aperçu dit son chemin.
// Formes d'avant : « Poussée : coûte 15 S, tout le Trésor de ton cœur. » à 15 S, « 40 S, tout le Trésor » à 40, « 40 S. » à 56)
test('163 (e) : la feuille de l\'épingle dit ce que la Poussée coûte à cet instant : une cellule, et combien le Trésor en paie, quinze au plus ; un prix absent quand elle est refusée ou fermée', () => {
  const lignes = (tresor, extra = {}) => ouvrir(monde({ epingles: [UN], coeurs: [{ ...COEUR, tresor: [tresor, 0, 0] }], ...extra }), UN).hud().feuille;
  const prix = f => f.pourquoi.filter(l => /^Poussée : 0,75 S la cellule/.test(l.replaceAll('\u00a0', ' '))).map(l => l.replaceAll('\u00a0', ' '));
  assert.deepEqual(prix(lignes(6)), ['Poussée : 0,75 S la cellule, ton Trésor en paie 8.']);
  assert.deepEqual(prix(lignes(11)), ['Poussée : 0,75 S la cellule, ton Trésor en paie 14.']);
  for (const s of [11.25, 40, 56]) assert.deepEqual(prix(lignes(s)), ['Poussée : 0,75 S la cellule, 15 cellules au plus.'], `${s} S`);
  assert.deepEqual(prix(lignes(2)), [], 'pas assez de S : le bouton est gris et dit sa cause');
  for (const l of ['Poussée : 0,75 S la cellule, ton Trésor en paie 8.', 'Poussée : 0,75 S la cellule, 15 cellules au plus.']) assert.deepEqual(relever(l), [], l);
});

// (refondu à la décision 182 (a) du J3 : les cellules que l'écran dit payables sont celles que la règle fera, au bras qui en a la place. Forme d'avant : les S que l'écran disait,
// `{ s, tout }`, étaient ceux que la commande prenait d'un coup, avec 15, 50, 23,4 et 31 S aux deux cœurs)
test('163 (e) : le prix dit est celui que la règle prend, au cœur qu\'elle choisit, un ou deux corps, dans les deux ordres des cœurs', async () => {
  const { cellulesDePoussee } = await import('../src/interface/offre.js');
  let compares = 0;
  for (const [ouest, est] of [[2.3, 3.1], [3.1, 2.3], [2.9, 3.7]]) for (const inverse of [false, true]) for (const cible of [[18, 15], [24, 15], [21, 15], [12, 6]]) {
    const W = 40, m = creerMonde({ largeur: W, hauteur: 30, graine: 1 }), ix = (x, y) => y * W + x; installerRegles(m, { structures: false }); m.etat.acte = 1;
    const a = creerCorps(m, { nom: 'joueur', joueur: true });
    for (const x0 of [8, 30]) for (let y = 13; y <= 17; y++) for (let x = x0 - 2; x <= x0 + 2; x++) naitre(m, a, ix(x, y), 1);
    const coeurs = [[8, ouest], [30, est]]; if (inverse) coeurs.reverse();
    placerCoeur(m, a, ix(coeurs[0][0], 15));
    if (a.etat.coeurs.length < 2) a.etat.coeurs.push(structuredClone(a.etat.coeurs[0]));
    coeurs.forEach(([x, s], k) => { a.etat.coeurs[k].cellule = ix(x, 15); a.etat.coeurs[k].provisoire = 0; a.etat.coeurs[k].tresor[0] = s; });
    composerCorps(m, a);
    m.executeurs.appeler(m, { type: 'appeler', org: 1, x: cible[0], y: cible[1], typeAppel: 'etendue' });
    const tampon = new ArrayBuffer(dispositionTrame(W, 30).taille), E = creerEcrivain(m, [tampon]); validerEvenements(E, ecrireTrame(E, 0));
    const vue = creerLecteur().lire(tampon), n = a.etat.intentions[0].n, dit = cellulesDePoussee(vue, n);
    for (const j of a.etat.jetons) j.etat = LIBRE;
    m.executeurs.pousser(m, { type: 'pousser', org: 1, epingle: n });
    const e = m.evenements.find(q => q.type === 'poussee'), ou = `${ouest} et ${est}, ${inverse ? 'inverse' : 'droit'}, vers ${cible}`; assert.ok(e, `${ou} : elle part`);
    assert.deepEqual([e.cellules, e.quantite], [dit, dit * PRIX_CELLULE], ou); assert.equal(dit, Math.floor(a.etat.coeurs[e.coeur].tresor[0] / PRIX_CELLULE), ou); compares++;
  }
  assert.equal(compares, 24);
});
