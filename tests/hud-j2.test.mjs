// I3 (cahier du jalon 2, § 5.1 à § 5.6, § 4.6 ; lot I) : hud.js au J2, sous Node. Le marqueur de menace (« Scalpel · 0:40 »,
// « Vigilance 6/6 », « Lampe · 2:10 », « Lampe · 0:50 ») et sa place, les jetons immobilisés (Morsure, coupe étrangère,
// Poussée) avec leur décompte, les feuilles du § 5.4 (ta structure, ton épingle, une cellule d'une rivale, une structure
// d'une rivale, une épingle d'une rivale, Traiter, le marqueur), le bouton Pouls et les aperçus des crans (champ 29),
// l'écran de la pioche, la carte « Fin de l'acte I », aucun texte sous 14 px, aucun bouton d'une notion fermée. Tous les
// textes passent le relevé du lexique (les noms provisoires sont relevés par textes-j2.test.mjs, I5).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  disposition, bandeau, feuilleDe, marqueurMenace, panneauPouls, boutonsCoin, piocheModele, carteFinActeModele, STYLE, cartesPioche,
  ZONE_PRENDRE, ETAGE,
} from '../src/interface/hud.js';
import { nomCarte, reversCarte } from '../src/interface/textes/acte1.js';
import { LEXIQUE } from '../src/interface/textes/lexique.js';
import { ALLELES, LOT_PREMIERE_PIOCHE } from '../src/logique/evolution/alleles.js';
import { creerLecteur, coderStructure, coderEtat, TYPES_STRUCTURE, GENRES_INTENTION, GENRES_ANNONCE, CAUSES_JETON, VIDE } from '../src/interface/lecteur-trame.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const TOUTES = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde'];
const TRONC = { numero: 7, t: 'tronc', cellules: segment(55, 52, 64, 52) };
const CORPS = [...segment(52, 52, 66, 52), [52, 51], [52, 53], [51, 52]];
const AZUR = [...segment(70, 60, 82, 60), ...segment(70, 61, 82, 61)].map(([x, y]) => [x, y, 2]);
const TB = new Array(24).fill(0);
// tableau de bord : entretien des veines aux crans 1, 2, 4 ; tissu et exploratrices à Curiosité 0, 1, 2 ; cœur aux Gardes
[3.1, 4.1, 6.0].forEach((v, k) => { TB[8 + k] = v; });
[1.2, 2.0, 3.3].forEach((v, k) => { TB[11 + k] = v; });
[0, 6, 14].forEach((v, k) => { TB[14 + k] = v; });
[1.6, 1.2, 0.8].forEach((v, k) => { TB[17 + k] = v; });
TB[20] = 1; TB[21] = 1; TB[22] = 0.6; TB[23] = -1;
function vue(o = {}) {
  const tic = o.tic ?? 600;
  return creerLecteur().lire(trameEveil({
    tic, corps: CORPS, etrangers: AZUR, structures: [TRONC], epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }],
    jetons: { libres: 1 }, coeurs: o.coeurs,
    j2: {
      souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, 2, 54, 0, 0, o.humeur ?? -1, o.merci ? 9 : 1, AZUR.length, 5000, 2000]],
      feuilles: [[1.5, 0.4, 2.2, 0, 0.7, GENRES_INTENTION.appelGisement, 68, 52, 3.2, 1.1]],
      structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 75, 60, coderEtat(false, 6), 0, 1000, 1, 5]],
      intentionsAutres: [[2, GENRES_INTENTION.morsure, 66, 52, 1, tic + 100]],
      mercisCicatrices: o.merci ? [[2, 0, tic + 180, 1]] : [[VIDE, 0, 0, 0]],
      observateur: o.observateur ?? [0, 0, 0, 0, 0, 0, 0, 0],
      annonces: o.annonces ?? [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
      tableauBord: [TB],
      poussees: o.poussee ? [[1, 0, 3, 30, tic + 600]] : [[0, 0, 0, 0, 0]],
      epinglesJetons: o.jetonsJ2 ?? [[3, 1, 0]],
      pioche: [o.pioche ?? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1]],
      profilFin: [o.profil ?? [0, 0, 0, 0, 0, 0]],
      apercusCartes: [o.apercus ?? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    },
  }));
}
const tous = [];
const garder = (...t) => { for (const s of t.flat()) if (typeof s === 'string' && s) tous.push(s); };
const textesFeuille = f => [...f.vu, ...f.pourquoi, ...(f.decisions ?? []).map(d => d.texte)];

test('I3 : le marqueur de menace — Scalpel pendant une annonce, Vigilance en permanence à La lampe, Lampe annoncée puis allumée ; sa place', () => {
  assert.equal(marqueurMenace(vue()), null, 'sans observateur ni annonce : rien');
  const scalpel = marqueurMenace(vue({ annonces: [[GENRES_ANNONCE.prelevement, 600, 1000, 1100, 0, 70, 60, 3, 0, 0, 0, 0]] }));
  assert.deepEqual([scalpel.genre, scalpel.texte], ['scalpel', 'Scalpel · 0:40']);
  // (refondu au lot S1-1d, SPEC S1 § 3.4 : une phrase. Forme d'avant : « 'Vigilance 6/6' »)
  // (refondu à la tâche S1-2d, décision 189 : les points d'aujourd'hui, champ 26, et non ceux du départ ; il agit à 6. Forme d'avant : « 'Le laborantin
  // t'observe : 6 (au-delà de 6, il agit).' »)
  assert.equal(marqueurMenace(vue({ observateur: [8, 2, 6, 2400, 300, 12, 40, 6] })).texte, 'Le laborantin t\'observe : 8 (dès 6, il agit).');
  assert.equal(marqueurMenace(vue({ observateur: [8, 2, 6, 2400, 300, 12, 40, 6], annonces: [[GENRES_ANNONCE.lampe, 600, 1900, 2400, 0, 70, 60, 0, 0, 0, 0, 0]] })).texte, 'Lampe · 2:10');
  assert.equal(marqueurMenace(vue({ observateur: [8, 2, 6, 2400, 300, 12, 40, 6], annonces: [[GENRES_ANNONCE.lampe, 0, 400, 1100, 0, 70, 60, 0, 0, 0, 0, 1]] })).texte, 'Lampe · 0:50');
  garder(scalpel.texte, 'Le laborantin t\'observe : 8 (dès 6, il agit).', 'Lampe · 2:10');
  // sa place : étage 2 à gauche, 90 × 40 ; « Cœur repu » et Délié à sa droite, 90 × 40
  for (const [L, H] of [[823, 707], [369, 905]]) {
    const p = disposition(L, H, { j2: true }).places;
    assert.deepEqual([p.menace.x, p.menace.y, p.menace.l, p.menace.h], [0, 40, 90, 40], `${L}`);
    assert.deepEqual([p.alterne.x, p.alterne.l], [90, 90], `${L}`);
  }
  // la feuille de l'observateur, quand on touche le marqueur : points, niveau, plafond, gains, part visible, extraction
  const f = feuilleDe(vue({ observateur: [8, 2, 6, 2400, 300, 12, 40, 6] }), { genre: 'observateur' }, { notions: TOUTES });
  assert.ok(f.vu.some(l => /8/.test(l) && /2/.test(l) && /6/.test(l)), f.vu.join(' | '));
  assert.ok(f.pourquoi.some(l => /40/.test(l)) && f.pourquoi.some(l => /30 %/.test(l)) && f.pourquoi.some(l => /1,2/.test(l)), f.pourquoi.join(' | '));
  assert.deepEqual(f.decisions, []);
  garder(textesFeuille(f));
});

test('I3 : les jetons immobilisés (Morsure, coupe étrangère, Poussée) et le décompte du premier qui revient', () => {
  const v = vue({ jetonsJ2: [[3, 1, 0], [VIDE, 0, 0], [VIDE, 0, 0], [VIDE, 0, 0], [VIDE, 0, 0], [VIDE, 0, 0], [1, -1, 0], [2, 900, CAUSES_JETON.morsure], [2, 700, CAUSES_JETON.poussee]] });
  const b = bandeau(v, 0, { j2: true });
  assert.equal(b.jetons.filter(j => j === 'immobilise').length, 2);
  assert.deepEqual(b.immobilises.map(i => i.cause), ['morsure', 'poussee']);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « 'jeton libre dans 10 s' »)
  assert.equal(b.decompteImmobilise, 'Appel libre dans 10 s', 'le premier qui revient : la Poussée, dans 100 tics');
  // sans J2, rien de neuf
  assert.equal(bandeau(v, 0).jetons.includes('immobilise'), false);
  garder(b.decompteImmobilise);
});

test('I3 : la feuille de ta structure — [Rétracter] (aide ouverte, sans cœur) et [Trancher] ; celle de ton épingle — [Lever] et [Poussée ici]', () => {
  const v = vue();
  const s = feuilleDe(v, { genre: 'structure', numero: 7, t: TYPES_STRUCTURE.tronc, leve: false, puces: [] }, { notions: TOUTES });
  assert.deepEqual(s.decisions.map(d => d.nom), ['retracter', 'trancher']);
  assert.deepEqual(s.decisions.map(d => d.texte), ['Rétracter', 'Trancher']);
  assert.deepEqual(feuilleDe(v, { genre: 'structure', numero: 7, t: 0 }, { notions: ['appel', 'cran'] }).decisions, [], 'notions fermées : aucun bouton');
  // le Tronc qui porte le cœur : pas de [Rétracter]
  const avecCoeur = vue({ coeurs: [{ x: 58, y: 52 }] });
  assert.deepEqual(feuilleDe(avecCoeur, { genre: 'structure', numero: 7, t: 0 }, { notions: TOUTES }).decisions.map(d => d.nom), ['trancher']);
  const e = feuilleDe(v, { genre: 'epingle', numero: 3, rang: 0, leve: false, puces: [] }, { notions: TOUTES });
  // (décision 93 b, décision 49 appliquée) le bouton s'écrivait « Poussée ici », nom provisoire ; il s'écrit « Poussée »
  // (lot I5-carmin-b, décision 145 h, D1 de L3-4, voie P2) [Remplacer] s'ajoute entre [Lever] et [Poussée], la notion appel
  // ouverte et l'épingle posée ; forme d'avant : « [['lever', 'Lever'], ['poussee', 'Poussée']] »
  assert.deepEqual(e.decisions.map(d => [d.nom, d.texte]), [['lever', 'Lever'], ['remplacerEpingle', 'Remplacer'], ['poussee', 'Poussée']]);
  // (lot I5-carmin-b, 145 h, P2) la notion appel seule : [Lever] et [Remplacer] ; forme d'avant : « ['lever'] »
  assert.deepEqual(feuilleDe(v, { genre: 'epingle', numero: 3, rang: 0 }, { notions: ['appel'] }).decisions.map(d => d.nom), ['lever', 'remplacerEpingle']);
  // la feuille du J1 (sans notions) reste celle du J1
  assert.equal(feuilleDe(v, { genre: 'epingle', numero: 3, rang: 0 }).decisions, undefined);
  garder(textesFeuille(s), textesFeuille(e));
});

test('I3 : la feuille d\'une cellule d\'une rivale — souche, cellules, pulsions, action préparée ; [Morsure], [Traiter] à merci', () => {
  const f = feuilleDe(vue(), { genre: 'rivale', org: 2, x: 80, y: 61 }, { notions: TOUTES });
  assert.match(f.vu[0], /^Azur · 26 cellules/);
  // (T2b-16, décision 244) à l'acte I, son chiffre ne se dit plus : elle n'y change rien au-dessus de − 5 (tests/mots-244.test.mjs). Forme d'avant : « Humeur − 1 envers toi · au plus + 5 »
  assert.ok(![...f.vu, ...f.pourquoi].some(l => /Humeur|en veut/.test(l)), f.vu.join(' | '));
  // (refondu au lot S1-1d, SPEC S1 § 3.4, S1-07 : des mots ; les chiffres bruts des pulsions à la lentille Besoins seulement.
  // Forme d'avant, sur la feuille sans lentille : « for (const nom of ['Voracité', 'Expansion', 'Prudence', 'Rancune', 'Flair'])
  // assert.ok(f.pourquoi.join(' ').includes(nom), nom); assert.ok(f.pourquoi.some(l => /U 3,2/.test(l) && /prix 1,1/.test(l))) »)
  assert.ok(f.pourquoi.includes('Azur se défend (prudente).'), f.pourquoi.join(' | '));
  assert.ok(f.pourquoi.includes('Elle prépare : Appel sur un flocon'), f.pourquoi.join(' | '));
  for (const nom of ['Voracité', 'Expansion', 'Prudence', 'Rancune', 'Flair', 'prix']) assert.ok(!f.pourquoi.join(' ').includes(nom), `sans lentille, pas de « ${nom} »`);
  const chiffres = feuilleDe(vue(), { genre: 'rivale', org: 2, x: 80, y: 61 }, { notions: TOUTES, besoins: true });
  for (const nom of ['Voracité', 'Expansion', 'Prudence', 'Rancune', 'Flair']) assert.ok(chiffres.pourquoi.join(' ').includes(nom), nom);
  assert.ok(chiffres.pourquoi.some(l => /U 3,2/.test(l) && /prix 1,1/.test(l)), chiffres.pourquoi.join(' | '));
  assert.deepEqual(f.decisions.map(d => d.nom), ['morsure']);
  const m = feuilleDe(vue({ merci: true }), { genre: 'rivale', org: 2, x: 80, y: 61 }, { notions: TOUTES });
  assert.deepEqual(m.decisions.map(d => [d.nom, d.texte]), [['morsure', 'Morsure'], ['traiter', 'Traiter']]);
  assert.ok(m.vu.some(l => /à merci/.test(l)));
  assert.deepEqual(feuilleDe(vue({ merci: true }), { genre: 'rivale', org: 2, x: 80, y: 61 }, { notions: ['appel', 'coupe'] }).decisions, []);
  garder(textesFeuille(f), textesFeuille(m));
});

test('I3 : la feuille d\'une structure d\'une rivale — « Pont d\'Azur », longueur, ce qu\'elle relie ; [Trancher]. Celle d\'une épingle d\'une rivale : genre et décompte', () => {
  const s = feuilleDe(vue(), { genre: 'structureAutre', org: 2, numero: 9, t: TYPES_STRUCTURE.pont, x: 75, y: 60, nx: 0, ny: 1 }, { notions: TOUTES });
  assert.match(s.vu[0], /^Pont d'Azur · longueur 6/);
  assert.ok(s.pourquoi.some(l => /1 gisement/.test(l) && /5 cellules/.test(l)), s.pourquoi.join(' | '));
  assert.deepEqual(s.decisions.map(d => [d.nom, d.texte]), [['trancher', 'Trancher']]);
  const e = feuilleDe(vue(), { genre: 'epingleRivale', org: 2, rang: 0, x: 66, y: 52 }, { notions: TOUTES });
  // (T2b-16, décision 244) Formes d'avant : « Morsure d'Azur dans 3 s »
  assert.match(e.vu[0], /^Azur te mord/);
  assert.ok(e.vu.some(l => /dans 10 s/.test(l)), e.vu.join(' | '));
  assert.deepEqual(e.decisions, []);
  garder(textesFeuille(s), textesFeuille(e));
});

test('I3 : la feuille Traiter — « Cœur d\'Azur à merci · 0:18 », le prix réel de chaque acte, un bouton par acte ouvert', () => {
  const v = vue({ merci: true, humeur: -1 });
  const f = feuilleDe(v, { genre: 'traiter', org: 2 }, { notions: TOUTES, actes: ['devorer', 'epargner'] });
  assert.equal(f.vu[0], 'Cœur d\'Azur à merci · 0:18');
  assert.ok(f.vu.some(l => /26 cellules/.test(l) && /2 S/.test(l)), f.vu.join(' | '));
  // (refondu au lot S1-1d, S1-07 ; forme d'avant : « … meurt et tombe au sol en lysat »)
  assert.ok(f.pourquoi[0].startsWith('Dévorer : toute Azur meurt et nourrit le sol'), f.pourquoi[0]);
  assert.ok(f.pourquoi[0].includes('Vigilance + 4 au lieu suivant'));
  assert.equal(f.pourquoi[1], 'Épargner : Humeur − 1 → 3 ; tes Morsures sur elle sont levées ; elle reviendra avec cette Humeur, bornée à + 5');
  assert.deepEqual(f.decisions.map(d => [d.nom, d.texte]), [['devorer', 'Dévorer'], ['epargner', 'Épargner']]);
  assert.deepEqual(feuilleDe(v, { genre: 'traiter', org: 2 }, { notions: TOUTES, actes: ['epargner'] }).decisions.map(d => d.nom), ['epargner']);
  // Humeur + 4 : max(4 + 3, 3) = 7, écrit tel quel (la borne + 5 vaut au retour)
  assert.ok(feuilleDe(vue({ merci: true, humeur: 4 }), { genre: 'traiter', org: 2 }, { notions: TOUTES }).pourquoi[1].startsWith('Épargner : Humeur + 4 → 7'));
  garder(textesFeuille(f));
});

test('I3 : le bouton Pouls et ses aperçus — une rangée par réglage ouvert, l\'aperçu chiffré du champ 29, le cran en cours marqué, le verrou', () => {
  assert.deepEqual(boutonsCoin(TOUTES), { pouls: true, lame: true });
  assert.deepEqual(boutonsCoin(['appel']), { pouls: false, lame: false }, 'Éveil : ni Pouls ni Lame');
  assert.deepEqual(boutonsCoin(['appel', 'cran']), { pouls: true, lame: false }, 'Le détour : Pouls');
  const p = panneauPouls(vue(), TOUTES);
  assert.deepEqual(p.rangees.map(r => r.parametre), ['cran', 'curiosite', 'garde']);
  assert.deepEqual(p.rangees[0].crans.map(c => c.texte), ['Calme · veines 3,1 S/pouls (± 0,0)', 'Franc · veines 4,1 S/pouls (+ 1,0)', 'Fort · veines 6,0 S/pouls (+ 2,9)']);
  assert.deepEqual(p.rangees[0].crans.map(c => c.courant), [true, false, false]);
  assert.equal(p.rangees[1].crans[2].texte, 'Curiosité 2 · tissu 3,3 S/pouls · 14 cellules en quête'  /* « 14 exploratrices » avant la décision 93 b : Avancée est une structure */);
  assert.deepEqual(p.rangees[1].crans.map(c => c.courant), [false, true, false]);
  assert.equal(p.rangees[2].crans[2].texte, 'Garde Faible · cœur 0,8 S/pouls');
  assert.deepEqual(p.rangees[2].crans.map(c => c.courant), [false, true, false]);
  assert.equal(p.rangees[0].verrou, null);
  assert.deepEqual(panneauPouls(vue(), ['appel', 'cran']).rangees.map(r => r.parametre), ['cran'], 'Le détour : la seule rangée Cran');
  // le verrou de réglage (champ 29) se montre en décompte sur la rangée
  TB[23] = 900; const v = panneauPouls(vue(), TOUTES); TB[23] = -1;
  // (refondu au lot S1-1d, SPEC S1 § 3.3 point 10 ; forme d'avant : « 'réglage libre dans 0:30' »)
  assert.equal(v.rangees[0].verrou, 'verrouillé · 30 s');
  for (const r of p.rangees) garder(r.crans.map(c => c.texte));
  garder(v.rangees[0].verrou);
});

test('I3 : l\'écran de la pioche — « Choisis une règle », le profil des marques, les cartes nommées, [Prendre] après le choix, l\'attente', () => {
  const P = [1, 3, 0, 2, 0, 1, 1, 1, 2, 3, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1];   // (locus, allèle) : (0, 2), (1, 1), (2, 3)
  const d = disposition(823, 707, { j2: true });
  // (contre-épreuve du lot C2 : c2-9 et c2-10 disaient 0 % partout, la carte de fin 15 / 62 / 23 %) le champ 33 porte s_c
  // en fraction (trame-format.js, profilFin ; trame.js l'écrit par evolution/marques.js, profilFin), pas en millièmes
  const m = piocheModele(vue({ pioche: P, profil: [0.3, 0.1, 0.2, 0.25, 0.1, 0.05] }), d, { focus: -1 });
  assert.equal(m.titre, 'Choisis une règle');
  // (décision 93 c du J2, tâche I1b du J3) chaque article insécable (U+00A0). Refondu une fois ; forme d'avant :
  //   assert.deepEqual(m.profil, ['Réseau 30 %', 'Prédation 10 %', 'Alliance 20 %', 'Exploration 25 %', 'Sobriété 10 %', 'Apprentissage 5 %']);
  assert.deepEqual(m.profil, ['Réseau 30 %', 'Prédation 10 %', 'Alliance 20 %', 'Exploration 25 %', 'Sobriété 10 %', 'Apprentissage 5 %'].map(t => t.replace(/ /g, '\u00a0')));
  // (décision 92 d, lot d92) les noms suivent le lot des allèles (alleles.js, ALLELES) : l'allèle k d'un locus est le k-e
  // de ce locus. Forme d'avant (fausse : l'allèle pris au rang k de toute la famille Allèles du lexique) :
  //   assert.deepEqual(m.cartes.map(c => c.nom), ['Plasticité · Tranchante', 'Rythme · Fidèle', 'Largeur · Tachycarde']);
  assert.deepEqual(m.cartes.map(c => c.nom), ['Plasticité · Fidèle', 'Rythme · Tachycarde', 'Largeur · Éclaireuse']);
  assert.deepEqual(m.cartes.map(c => c.fantome), [true, true, true], '[Fantôme 10 pouls] sur Plasticité, Rythme et Largeur');
  assert.deepEqual(m.cartes.map(c => [c.x, c.y, c.l, c.h]), cartesPioche(d, 3, 0).map(c => [c.x, c.y, c.l, c.h]));
  assert.equal(m.prendre.actif, false);
  assert.equal(piocheModele(vue({ pioche: P }), d, { focus: 1 }).prendre.actif, true);
  // la carte prise : « En attente : s'exprimera au premier pouls de Carmin où le trésor atteint 80 S »
  const pris = piocheModele(vue({ pioche: [2, 3, 0, 2, 0, 1, 1, 1, 1, 2, 0, 0, 0, 0, 0, 0, 1, 0, 2, -1].map((v, k) => (k === 18 ? 0 : k === 19 ? 2 : v)) }), d, { focus: 1 });
  // (décision 93 c du J2) « 80 S » insécable. Refondu une fois ; forme d'avant : « … le trésor atteint 80 S') » (espace ordinaire)
  assert.equal(pris.attente, 'En attente : s\'exprimera au premier pouls de Carmin où le trésor atteint 80\u00a0S');
  garder(m.titre, m.profil, m.cartes.map(c => c.nom), pris.attente);
});

test('I3 : la carte « Fin de l\'acte I » — sort d\'Azur, profil des marques, l\'allèle en attente, son revers et son prix', () => {
  const c = carteFinActeModele({ sort: 'epargnee', profil: [300, 100, 200, 250, 100, 50], locus: 0, allele: 2 });
  assert.equal(c.titre, 'Fin de l\'acte I');
  assert.ok(c.lignes.includes('Azur épargnée'));
  // (décision 93 c du J2) insécables. Refondu une fois ; forme d'avant : l.includes('Réseau 30 %') (espaces ordinaires)
  assert.ok(c.lignes.some(l => l.includes('Réseau\u00a030\u00a0%')));
  // (décision 92 d, lot d92) l'allèle 2 de Plasticité est Fidèle, et son revers est écrit sous la ligne d'attente. Forme
  // d'avant (nom faux, pas de revers) :
  //   assert.ok(c.lignes.some(l => l.includes('Plasticité · Tranchante') && l.includes('80 S au trésor de Carmin')));
  // (décision 93 c du J2) Refondu une fois ; forme d'avant : l.includes('80 S au trésor de Carmin') (espace ordinaire)
  assert.ok(c.lignes.some(l => l.includes('Plasticité · Fidèle') && l.includes('80\u00a0S au trésor de Carmin')));
  assert.ok(c.lignes.includes(reversCarte(0, 2)), 'le revers de l\'allèle en attente');
  assert.equal(carteFinActeModele({ sort: 'eteinte', profil: [0, 0, 0, 0, 0, 0] }).lignes[0], 'Azur éteinte');
  assert.equal(c.bouton.nom, 'rejouerActe');
  assert.ok(carteFinActeModele({ sort: 'devoree', profil: [0, 0, 0, 0, 0, 0] }).lignes.includes('Azur dévorée'));
  garder(c.lignes.filter(l => !l.includes('acte I')));
});

test('décision 92 (d) : le nom de chaque carte suit le lot des allèles, et chaque allèle du lot a son revers écrit', () => {
  const revers = new Set();
  // (lot E1 du J3, partie 3 § 2.1) ALLELES est devenu le lot de l'acte II (21) ; les noms et revers des 10 allèles neufs
  // sont de l'écran de l'acte II (lot I3, partie 5) : l'essai garde le lot de la première pioche, LOT_PREMIERE_PIOCHE (les
  // 11 du J2). Refondu une fois ; forme d'avant :
  //   for (const a of ALLELES) {
  //   …
  //   assert.equal(revers.size, LOT_PREMIERE_PIOCHE.length, 'un revers par allèle');
  for (const a of LOT_PREMIERE_PIOCHE) {
    assert.equal(nomCarte(a.locus, a.allele), `${LEXIQUE.Locus[a.locus]} · ${a.nom}`, `(${a.locus}, ${a.allele})`);
    const r = reversCarte(a.locus, a.allele);
    assert.ok(typeof r === 'string' && r.length > 20, `revers de ${a.nom} : ${r}`);
    revers.add(r); garder(r);
  }
  assert.equal(revers.size, LOT_PREMIERE_PIOCHE.length, 'un revers par allèle');
});

test('décision 92 (d), § 5.6 : chaque carte — nom, revers, aperçu analytique, chiffres d\'arène à 5, 10 et 15 min contre le sauvage, planche A/B ; toucher l\'ouvre en grand', () => {
  const chiffres = JSON.parse(readFileSync(new URL('../assets/pioche/chiffres.json', import.meta.url), 'utf8'));
  // (locus, allèle) : (0, 1) Maillée, (1, 2) Bradycarde, (2, 3) Éclaireuse, (4, 1) Fermentation
  const P = [1, 4, 0, 1, 0, 1, 2, 0, 2, 3, 0, 4, 1, 0, 0, 0, 0, -1, -1, -1];
  // aperçus (apercus-cartes.js) : parts d'arêtes en hausse et en baisse ; Surplus et −Entretien prédits ; cellules de bord
  // gagnées et perdues ; écarts d'entretien et d'extraction par pouls
  const apercus = [0.25, 0.1, 1.54, -3.2, 4, 2, -0.12, -0.6, 0, 0, 0, 0];
  for (const [forme, L, H] of [['paysage', 823, 707], ['portrait', 369, 905]]) {
    const d = disposition(L, H, { j2: true });
    const m = piocheModele(vue({ pioche: P, apercus }), d, { focus: -1 }, chiffres);
    assert.deepEqual(m.cartes.map(c => c.nom).slice(0, 2), ['Plasticité · Maillée', 'Rythme · Bradycarde'], forme);
    for (const c of m.cartes) {
      const [locus, allele] = [P[2 + 3 * c.k], P[3 + 3 * c.k]];
      assert.equal(c.revers, reversCarte(locus, allele), `${forme} : revers de la carte ${c.k}`);
      // la planche : le sauvage (A) et l'allèle (B) de l'arène, au même instant ; la vignette de la petite carte montre B
      // (décision 93 c du J2, dette du premier lot d'interface du J3 : « vignettes toutes en planche A »). Refondu une fois ;
      // forme d'avant (A montrée d'abord) : « …, b: `assets/pioche/${locus}-${allele}-B.png`, montree: 'A', »
      assert.deepEqual(c.planche, { a: `assets/pioche/${locus}-${allele}-A.png`, b: `assets/pioche/${locus}-${allele}-B.png`, montree: 'B',
        legendes: ['A · sauvage', `B · ${ALLELES.find(x => x.locus === locus && x.allele === allele).nom}`] }, `${forme} : planche ${c.k}`);
      for (const f of [c.planche.a, c.planche.b]) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f);
      // la vignette de la planche tient dans la carte, sous ses textes
      assert.ok(c.vignette >= 64 && c.vignette <= c.l - 24, `${forme} : vignette de ${c.vignette} px dans une carte de ${c.l}`);
    }
    assert.deepEqual(m.cartes.map(c => c.fantome), m.cartes.map(c => [0, 1, 2].includes(P[2 + 3 * c.k])), '[Fantôme 10 pouls] sur Plasticité, Rythme et Largeur seulement');
    assert.equal(m.grande, null, 'aucune carte en grand avant le toucher');
  }
  const d = disposition(823, 707, { j2: true });
  const m = piocheModele(vue({ pioche: P, apercus }), d, { focus: -1, defilement: 0 }, chiffres);
  assert.deepEqual(m.cartes.map(c => c.apercu), [
    'arêtes : 25 % en hausse, 10 % en baisse',
    'surplus + 1,5 S/pouls · entretien 3,2 S/pouls',
    'bord : 4 cellules gagnées, 2 perdues',
    'entretien − 0,1 S/pouls · extraction − 0,6 S/pouls',
  ]);
  // les chiffres d'arène (assets/pioche/chiffres.json : allèle moins sauvage, moyenne des graines 1 à 20) de Maillée
  // (refondu, lot T2b-1a, décision 182 a : la table est remesurée sous la Poussée qui avance. Forme d'avant : cellules − 18, − 62, + 63 ;
  // S du corps − 77, − 106, − 152 ; S aux flocons + 42, + 76, − 496 ;
  // refondu, lot T3-2, décision 242 b : la table est remesurée sous le bras rendu par le bout, l'expert de l'arène en rend : 240 parties, run 52122184346, docs/v2/j2/batteries/t32-J2-27-run52122184346.jsonl.
  // Forme d'avant : cellules − 20, − 37, + 79 ; S du corps − 77, − 65, − 217 ; S aux flocons + 41, + 49, − 513)
  assert.deepEqual(m.cartes[0].chiffres, { entetes: ['', '5 min', '10 min', '15 min'], lignes: [
    ['cellules', '− 20', '− 26', '+ 102'], ['S du corps', '− 78', '− 77', '− 157'], ['S aux flocons', '+ 42', '+ 23', '− 637']] });
  assert.equal(piocheModele(vue({ pioche: P, apercus }), d, { focus: -1 }).cartes[0].chiffres, null, 'sans table : pas de chiffres');
  // planche B : la carte montre l'allèle
  assert.ok(piocheModele(vue({ pioche: P }), d, { focus: -1, planche: 'B' }, chiffres).cartes.every(c => c.planche.montree === 'B'));
  // en grand : la carte au focus, au-dessus de [Prendre], planche pleine largeur (les deux corps côte à côte), [Fermer]
  for (const [forme, L, H] of [['paysage', 823, 707], ['portrait', 369, 905], ['souris', 1280, 720]]) {
    const dd = disposition(L, H, { j2: true });
    const g = piocheModele(vue({ pioche: P, apercus }), dd, { focus: 2, grande: true, planche: 'B' }, chiffres);
    assert.equal(g.grande.k, 2, forme);
    const r = g.grande.place;
    assert.ok(r.x >= 0 && r.x + r.l <= L && r.y >= ETAGE && r.y + r.h <= H - ZONE_PRENDRE, `${forme} : ${JSON.stringify(r)}`);
    assert.ok(r.l >= Math.min(L - 32, 2 * 190), `${forme} : pleine largeur (${r.l} px)`);
    assert.ok(g.grande.cote >= 120 && 2 * g.grande.cote + 8 <= r.l - 24, `${forme} : deux planches de ${g.grande.cote} px côte à côte`);
    assert.equal(g.grande.carte.revers, reversCarte(2, 3), forme);
    assert.equal(g.grande.carte.nom, 'Largeur · Éclaireuse');
    assert.equal(g.fermer, 'Fermer');
    assert.equal(g.prendre.actif, true, '[Prendre] choisit la carte ouverte');
    garder(g.grande.carte.chiffres.lignes.flat(), g.grande.carte.planche.legendes);
  }
  garder(m.cartes.map(c => [c.revers, c.apercu, c.planche.legendes]).flat(2), m.cartes[0].chiffres.entetes, m.cartes[0].chiffres.lignes.flat());
});

// la vue d'un lieu joué sans commande jusqu'au tic `tic` (graine 1), par sa vraie trame
// (avec `journal` : la partie du Scripté, tests/donnees/j2-<lieu>-g1.json)
function vueDuLieu(nom, tic, journal = false) {
  const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
  // (S1 § 0.4 : un journal enregistré se rejoue sans les données S1 du lieu ; ancienne forme : le lieu livré dans les deux cas)
  const livre = lire(`../src/logique/lieux/${nom}.json`);
  const P = creerPartie(journal ? sansS1(livre) : livre, { graine: 1, journal: journal ? lire(`./donnees/j2-${nom}-g1.json`).journal : undefined });
  avancerPartie(P, tic);
  const T = prendreTrame(P), v = creerLecteur().lire(T.buffer.slice(0));
  rendreTrame(P, T.buffer);
  return v;
}

test('§ 5.1 : l\'objectif abrégé de chaque lieu au bandeau (§ 4.3 à § 4.5), pas celui d\'Éveil (contre-épreuve du lot C2)', () => {
  const ob = (nom, tic, journal) => { const b = bandeau(vueDuLieu(nom, tic, journal), 0, { j2: true }); return b.objectif === null ? null : [...b.objectif]; };
  // Le détour : « Flocon riche relié après 2 prélèvements », avec le décompte du prochain prélèvement, une fois annoncé
  // (partie du Scripté, graine 1 : le prélèvement du tic 5 399 est annoncé au tic 3 599)
  assert.deepEqual(ob('detour', 600), ['Flocon riche relié après 2 prélèvements', '']);
  assert.deepEqual(ob('detour', 3700, true), ['Flocon riche relié après 2 prélèvements', '2:50'], 'prélèvement du tic 5 399, au tic 3 699');
  // Premier contact : « Azur : épargnée ou plus de cellule », puis le temps restant (fin datée à 6 000, décision 72 du J3 ;
  // refondu : avant, fin datée à 7 200 et « 11:00 » au tic 600)
  // (refondu au lot S1-1b, décision 153 a : les deux voies et leur moyen ; forme d'avant : « ['Azur : épargnée ou plus de
  // cellule', '9:00'] »)
  assert.deepEqual(ob('contact', 600), ['Azur : sans flocon ou cœur pressé, 6 s', '9:00']);
  // La lampe : « Caché touché, riche tenu après la lampe » (décision 63 c du J3 : l'objectif demande de toucher le
  // garde-manger caché, F6, et de tenir F3, la tache riche, après la lampe ; 40 caractères au plus sur deux lignes, § 5.1 ;
  // avant : « Flocon d'en face tenu après
  // la lampe », décision 90 f du J2, et avant elle « Flocon d'en face tenu »), puis le temps restant
  assert.deepEqual(ob('lampe', 600), ['Caché touché, riche tenu après la lampe', '11:00']);
  for (const [n, t] of [['detour', 600], ['contact', 600], ['lampe', 600]]) assert.ok(!ob(n, t)[0].includes('Flocons tenus'), n);
  garder(ob('detour', 3700, true), ob('contact', 600), ob('lampe', 600));
});

test('I3 : aucun texte sous 14 px, les places neuves ont leur style, et tous les textes neufs passent le relevé du lexique', () => {
  const tailles = [...STYLE.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(m => Number(m[1]));
  assert.ok(tailles.length > 0 && tailles.every(t => t >= 14), `tailles ${tailles}`);
  for (const classe of ['menace', 'pouls', 'lame', 'pioche', 'cran']) assert.match(STYLE, new RegExp(`\\.${classe}\\b`), classe);
  assert.ok(tous.length > 30, `${tous.length} textes relevés`);
  for (const s of tous) { const m = relever(s, { cartes: true }); assert.equal(m.length, 0, decrireManques(s, m)); }
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; contre-d92.md (au
// directeur) et controle-final-3.md : les vignettes des petites cartes montraient toutes la planche A, la même image du
// sauvage, et ne distinguaient pas les cartes. La vignette de chaque petite carte montre B, l'allèle (la proposition de
// contre-d92), que la planche du contrôle soit A ou B ; la carte en grand garde les deux corps et la bascule A/B (§ 5.6 :
// « toucher la planche bascule A et B »), A montrée tant qu'on n'a pas basculé. (Choix, au directeur.)
// Mutation qui le fait échouer : montree: planche === 'B' ? 'B' : 'A' pour les petites cartes (la forme d'avant).
test('décision 93 (c) du J2 : chaque petite carte de la pioche montre en vignette la planche B (l\'allèle), la planche du contrôle A ou B ; la carte en grand bascule toujours A et B', async () => {
  const { creerHud } = await import('../src/interface/hud.js');
  const { creerEcranJ2 } = await import('../src/interface/ecran-j2.js');
  const { creerDocument, chercher } = await import('./aides/dom.mjs');
  // (refondu, décision 230 g, lot T3-1 : quatre cartes dont les planches sont livrées, à trois colonnes par carte ; forme d'avant : [1, 4, 0, 1, 1, 2, 1, 2, 3, 2, 4, 1, 0, …], qui nommait (3, 2) et (1, 0), sans image au dossier)
  const P = [1, 4, 0, 1, 0, 1, 2, 0, 2, 3, 0, 4, 1, 0, 0, 0, 0, -1, -1, -1];
  const d = disposition(823, 707, { j2: true });
  for (const planche of ['A', 'B']) {
    const m = piocheModele(vue({ pioche: P }), d, { focus: -1, planche });
    assert.ok(m.cartes.length > 0);
    assert.ok(m.cartes.every(c => c.planche.montree === 'B'), `planche du contrôle ${planche} : les vignettes montrent B`);
    const document = creerDocument(), controle = { bouton: () => true };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle, actions: { progression: () => 0 } });
    hud.disposer(823, 707); ecran.disposer(823, 707);
    ecran.image({ boutons: { pouls: true, lame: true, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: m }, null, null, {}, {});
    const v = chercher(document.body, e => e.getAttribute && e.getAttribute('data-role') === 'vignette');
    assert.deepEqual(v.map(e => e.getAttribute('src')), m.cartes.map(c => c.planche.b), `planche ${planche} : la page montre B`);
    // la carte en grand : la planche du contrôle est celle qu'elle montre
    const g = piocheModele(vue({ pioche: P }), d, { focus: 1, grande: true, planche });
    assert.equal(g.planche, planche);
  }
});
