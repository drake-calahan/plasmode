// Sprint S1, lot S1-1e, à l'écran : 154 (o.2), la ligne d'état quand seules des Morsures sont posées ; 154 (p.7, n3), la bulle
// du Délié évite ce qui est ouvert ; n2 de contre-s1-1f-b.md, un essai par garde sans essai (L4 et L5, une Morsure « d'abord » ;
// L6, [Appel] à travers la loupe ; L9, la feuille d'une proposition ; L13 à L15, la place vraie des panneaux) ; m2 et m3 de
// contre-v1.md, la merci avant toute autre menace. Trames fabriquées, sauf L4 et L5 (Premier contact, graine 1).
// Mutations qui doivent faire échouer un essai : la ligne qui dit « ton corps attend » sous une Morsure ; la phrase écrite
// pendant un Appel ; la bulle du Délié posée sans chercher ; l'Économie lue à la hauteur de sa place ; L4 à L15 ; X2 (la merci
// après la Vigilance) ; la garde `fin > tic` ôtée de merciDuJoueur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, poserBoite, redimensionner, versEcran, versMonde } from '../src/interface/camera.js';
import { cibleAppel, RAYON_TETE, SOMMET_EPINGLE } from '../src/interface/selection.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerHud, disposition, marqueurMenace, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { BULLES_ACTE_II } from '../src/interface/textes/acte2.js';
import { TEXTES_BULLES } from '../src/interface/rencontres.js';
import * as T from '../src/interface/textes/ressenti.js';
import { avancerPartie, creerPartie, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { relever } from './aides/lexique.mjs';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { blocages, placeExiste } from './aides/bulles-208.mjs';
import { lireLieu } from './aides/s1.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(72, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
const NOTIONS = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir', 'troc'];
const lire = o => F.creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 3 }, tic: 300, ...o }));
const cam = (l = 1400, h = 966, rayon = 50, marges) => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, l, h, marges); poserBoite(c, { cx: 52, cy: 52, rayon }); return c; };
const coupent = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

// ---------------------------------------------------------------- 154 (o.2) : mordre n'attire pas le corps

test('154 (o.2) : quand seules des Morsures sont posées, la ligne d\'état s\'affiche et dit que mordre n\'attire pas le corps, aux trois crans ; un Appel posé ou attendu la tait ; sans Morsure, elle dit ce que fait le corps', () => {
  const ordre = type => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = type; return l; }, E = n => ({ numero: n, x: 72 + n, y: 60, t0: 100 });
  const modele = (types, seul, etat = {}, [l, h] = [1400, 966]) => modeleHud({ vue: lire({ epingles: types.map((t, k) => E(k)), s1: { budget: [0, 0, 0, 0, 0, 0, 0, seul], ordres: types.map(ordre) } }), etat, camera: cam(l, h), disposition: disposition(l, h, { j2: true, u1: true }), notions: NOTIONS }).etatCorps?.texte ?? null;
  const MORD = 'Aucun Appel : mordre n\'attire pas ton corps. Touche un endroit pour l\'y envoyer.';
  for (const seul of [1, 2, 3]) {
    for (const n of [1, 2, 3]) assert.equal(modele(new Array(n).fill(5), seul), MORD, `cran ${3 - seul}, ${n} Morsure(s)`);
    assert.equal(modele([], seul), T.ETATS_CORPS[seul]);
    assert.equal(modele([5, 1], seul), null, 'un Appel est posé');
    assert.equal(modele([5], seul, { attendus: [{ genre: 'appel', x: 60, y: 30 }] }), null, 'un Appel attend son tic');
  }
  assert.equal(modele([5], 0), null, 'sous la règle d\'avant, rien');
  assert.equal(modele([5], 3, {}, [369, 707]), MORD);
  assert.deepEqual(relever(MORD), []);
  // elle tient là où tenait la plus longue des lignes d'état (la hauteur de l'Économie s'y accorde)
  assert.ok(MORD.length <= Math.max(...T.ETATS_CORPS.map(t => t.length)), String(MORD.length));
});

// ---------------------------------------------------------------- 154 (p.7), n3 : la bulle du Délié

const DELIE = { id: 'delie', titre: TEXTES_BULLES.delie?.titre ?? 'Première fois', texte: typeof TEXTES_BULLES.delie?.texte === 'function' ? TEXTES_BULLES.delie.texte(3) : TEXTES_BULLES.delie?.texte ?? BULLES_ACTE_II.delie.texte, ancre: { genre: 'place', place: 'economie' } };
// (refondu, décisions 206 d et 208 b 4 : elle aussi se lit à la ligne du bas ; forme d'avant : « sans rien d'ouvert elle reste sous l'Économie, bord droit aligné, sans trait »)
test('n3 (contre-s1-1f-b.md) : la bulle du Délié ne coupe ni le panneau Pouls ouvert, à sa place ou remonté, ni la feuille du bas, ni un panneau fixe ; sans rien d\'ouvert elle est à la ligne du bas et ne désigne rien', () => {
  const vue = lire({}), fautes = [];
  let remontes = 0;
  for (const [l, h] of [[1400, 966], [823, 707]]) {
    const d = disposition(l, h, { j2: true, u1: true }), camera = cam(l, h, 50, d.marges), f = d.places.feuille, C = d.places.carnet;
    const m = (feuille, menaces = []) => modeleHud({ vue, etat: feuille ? { feuille } : {}, camera, disposition: d, notions: NOTIONS, menaces, bulle: DELIE });
    const seule = m(null).bulle;
    assert.equal(seule.vise, null); assert.deepEqual([seule.x, Math.round(seule.y + seule.h)], [C.x, Math.round(C.y + C.h)]);
    for (let haut = 0; haut <= 400; haut += 20) {
      const menace = [{ x: f.x + f.l / 2, y: f.y + f.h - 20 - haut, l: 60, h: 30 }];
      const r = m({ genre: 'pouls' }, haut === 0 ? [] : menace), p = r.pouls.place;
      if (p !== f) remontes++;
      if (coupent(r.bulle, p)) fautes.push(`${l} × ${h}, menace à ${haut} px du bas : panneau Pouls`);
      for (const n of ['objectif', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'carnetPage']) if (d.places[n] && coupent(r.bulle, d.places[n])) fautes.push(`${l} × ${h}, ${haut} : ${n}`);
    }
    if (coupent(m({ genre: 'coeur', rang: 0, x: 52, y: 52, puces: [] }).bulle, f)) fautes.push(`${l} × ${h} : la feuille`);
  }
  assert.ok(remontes > 4, `${remontes} panneaux remontés`);
  assert.deepEqual(fautes, []);
});

// ---------------------------------------------------------------- L13 à L15 : la place vraie des panneaux

// (T2b-16, décision 244) Formes d'avant : « Coupé, ce qui est derrière se délie. »
const DESCENTE = 60, TEXTE = 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.';
test('n2, L13 à L15 : la bulle évite l\'Économie à sa largeur vraie, la Menace là où elle descend et l\'Objectif à sa hauteur vraie, chacun seul à grandir', () => {
  // (refondu, décisions 206 d et 208 b 4 : la bulle est à la ligne du bas ; ici le bas de l'écran, et un côté, sont pris, elle monte jusqu'aux panneaux. Forme d'avant : 529 ancres, la bulle près de
  // chacune, et celle du Délié sous l'Économie)
  for (const [l, h] of [[1400, 966], [823, 707]]) for (const quoi of ['economie large', 'menace descendue', 'objectif haut', 'economie haute']) {
    const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(l, h, { u1: true, j2: true }); const d = ecran.disposer(l, h, { u1: true, j2: true }), P = d.places, e = d.e, c = cam(l, h, 50, d.marges);
    const el = n => role(document.body, n), pose = (n, hauteur, largeur) => { Object.defineProperty(el(n), 'offsetHeight', { value: Math.round(hauteur), configurable: true }); Object.defineProperty(el(n), 'offsetWidth', { value: Math.round(largeur), configurable: true }); };
    // (l'Objectif grandi pousse la Menace, plus basse que sa place : « menace descendue » ne regarde qu'elle)
    pose('objectif', P.objectif.h + (quoi === 'objectif haut' ? 260 * e : quoi === 'menace descendue' ? DESCENTE * e : 0), P.objectif.l);
    // (« objectif haut » : aucune menace montrée, sa place vide, et l'Objectif descend au-dessous d'elle ; avec elle, rien n'y tient)
    pose('menace', quoi === 'objectif haut' ? 0 : P.menace.h, P.menace.l);
    pose('economie', P.economie.h + (quoi === 'economie haute' ? 120 * e : 0), P.economie.l + (quoi === 'economie large' ? 170 * e : 0));
    const vue = lire({ objectif: { id: 1, progres: 1, cible: 3, fin: 4800 }, j2: { annonces: [[F.GENRES_ANNONCE.prelevement, 200, 1000, 1100, 0, 70, 60, 3, 0, 0, 0, 0]] } }), sortie = {};
    const image = (bulle, datees = []) => { const r = modeleHud({ vue, etat: {}, camera: c, disposition: d, bulle, datees, notions: NOTIONS }, sortie); hud.image(r); ecran.image(r, vue, c, {}, {}); return r.bulle; };
    const vrai = () => {
      const n = quoi.split(' ')[0], q = P[n], L = el(n).offsetWidth, x = n === 'economie' ? q.x + q.l - L : q.x;
      return { x, y: n === 'menace' ? parseFloat(el('menace').style.top) : q.y, l: L, h: el(n).offsetHeight };
    };
    let fautes = 0, temoins = 0, essais = 0, n = 0;
    image({ id: 'premiere', titre: '', texte: TEXTE, ancre: { genre: 'monde', x: 52, y: 52 } }); assert.ok(!el(quoi.split(' ')[0]).hidden, `${quoi} : montré`);
    // (un nom par ancre : une bulle du même nom garde sa place d'une image à l'autre)
    for (const datees of blocages(d)) {
      const bulle = { id: `pont-${n++}`, titre: 'Première fois', texte: TEXTE, ancre: { genre: 'monde', x: 52, y: 52 } };
      d.vraies = null; const avant = { ...image(bulle, datees) }; if (coupent(avant, vrai())) temoins++;
      if (!placeExiste(d, [vrai(), ...datees, ...['objectif', 'menace', 'economie', 'temps', 'plus', 'moins', 'pouls', 'lame', 'lentille'].map(k => P[k]).filter(Boolean)], 270 * e, 130 * e)) continue;
      essais++; if (coupent(image(bulle, datees), vrai())) fautes++;
    }
    if (quoi === 'menace descendue') assert.ok(vrai().y > P.menace.y + 20, 'la Menace est descendue');
    assert.equal(fautes, 0, `${l} × ${h}, ${quoi}`);
    assert.ok(essais > 10, `${l} × ${h}, ${quoi} : ${essais} essais`);
    assert.ok(temoins > 0, `${l} × ${h}, ${quoi} : sans la mesure, une bulle le coupait (témoin) : ${temoins}`);
  }
});

// ---------------------------------------------------------------- L4, L5 : une Morsure « d'abord »

test('n2, L4 et L5 : une Morsure dont l\'état porterait « d\'abord » (la commande le refuse) s\'use comme une autre, entre 300 et 360 tics sans effet, et son compteur (`vu`), celui du « s\'use dans N » de l\'écran, court (Premier contact, graine 1)', () => {
  const P = creerPartie(lireLieu('contact'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1];
  avancerPartie(P, 200);
  const c = M.organismes[2].etat.coeurs[0].cellule + 1; assert.equal(M.proprio[c], 2); org.revele[c] = 1;
  soumettreJoueur(P, { type: 'mordre', cible: 2, x: c % M.L, y: c / M.L | 0 }); avancerPartie(P, 1);
  const m = org.etat.intentions[0], t0 = M.tic - 1; assert.equal(m.type, 5);
  // (la commande refuse « d'abord » à une Morsure, qui n'attire rien : la garde ne sert qu'à un état qui le porterait)
  soumettreJoueur(P, { type: 'prioriser', epingle: m.n }); avancerPartie(P, 1);
  assert.equal(org.epingleDabord[0], 0, 'refusé'); org.epingleDabord[0] = m.n;
  avancerPartie(P, 198); assert.ok(M.tic - m.vu > 190, `le compteur court : ${M.tic - m.vu}`);
  let fin = -1;
  for (let t = 0; t < 400 && fin < 0; t++) { avancerPartie(P, 1); if (!org.etat.intentions.includes(m)) fin = M.tic - 1; }
  assert.ok(fin - t0 >= 300 && fin - t0 < 360, `usée ${fin - t0} tics après la pose`);
});

// ---------------------------------------------------------------- L6 et L9 : [Appel] près d'une rivale

const PONT = [2, 93, F.coderStructure(F.TYPES_STRUCTURE.pont, 0), 74, 60, F.coderEtat(false, 6), 0, 1000, 0, 5];
function banc(o = {}, [l, h] = [1400, 966], rayon = 30) {
  const camera = cam(l, h, rayon), soumis = [], lecteur = F.creerLecteur();
  const ctl = creerControle({ camera, notions: NOTIONS, priorite: true, soumettre: c => soumis.push(c), lancerFantome() {}, ralentir() {}, regler() {} });
  let t = 1000;
  const vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 2 }, tic: 301, ...o })); ctl.trame(vue);
  const px = (q, genre) => { for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre, bouton: 0 }); t += 40; ctl.image(t, 0.04); } };
  return { ctl, soumis, camera, vue, px, clic: ([x, y], genre = 'doigt') => px(versEcran(camera, x + 0.5, y + 0.5), genre),
    m: () => modeleHud({ vue, etat: ctl.etat(), camera, disposition: disposition(l, h, { j2: true, u1: true }), notions: NOTIONS, actes: ['devorer', 'epargner'] }) };
}

test('n2, L6 : à travers la loupe, [Appel] vise ce qui est sous le doigt dans la loupe : l\'aimant y vaut 14 px de la loupe, pas de la carte — un flocon hors de ces 14 px n\'attire pas l\'Appel', () => {
  const j2 = { ...codeAzur(CORPS.length, AZUR.length), structuresAutres: [PONT], intentionsAutres: [[2, F.GENRES_INTENTION.morsure, 75, 61, 0, -1]] };
  const o = { gisements: [{ numero: 0, x: 74, y: 64, reste: 200, resteInitial: 200 }], j2 };
  let vus = 0, differents = 0;
  for (let y = 57; y <= 63; y++) for (let x = 71; x <= 78; x++) for (let dy = -24; dy <= 24; dy += 6) for (let dx = -12; dx <= 12; dx += 12) {
    const b = banc(o, [823, 707], 50); b.clic([x, y]);
    const L = b.ctl.etat().loupe; if (!L) continue;
    b.px({ x: L.cx + dx, y: L.cy + dy }, 'doigt');
    const f = b.ctl.etat().feuille; if (!f || !f.sol || !b.m().feuille.decisions.some(q => q.nom === 'appel')) continue;
    const w = versMonde(b.camera, L.x + dx / L.facteur, L.y + dy / L.facteur), juste = cibleAppel(b.vue, w.x, w.y, b.camera.echelle * L.facteur, 14), carte = cibleAppel(b.vue, w.x, w.y, b.camera.echelle, 14);
    vus++; if (JSON.stringify(juste) !== JSON.stringify(carte)) differents++;
    assert.equal(b.ctl.bouton('appel'), true);
    assert.deepEqual(b.soumis, [{ type: 'appeler', ...juste }], `(${x}, ${y}) puis ${dx}, ${dy} px dans la loupe`);
  }
  assert.ok(vus > 20 && differents > 3, `${vus} feuilles ouvertes par la loupe, ${differents} où les deux aimants ne visent pas le même endroit`);
});

// (champ 39 : Humeur 0, aucun Pacte, 40 S contre 20 P jusqu'au tic 480)
const PROPOSITION = [0, -1, -1, 0, 500, 0, 0, 40, 1, 20, 480, 0, 0, 0, -1, 0, 0, 0, -1];
test('n2, L9 : la feuille d\'une proposition de Troc, ouverte par un toucher à côté d\'elle, offre [Appel] à cet endroit libre, sa proposition encore ouverte ou non ; sur une cellule d\'Azur, elle ne l\'offre pas', () => {
  let offerts = 0;
  for (const propose of [true, false]) {
    const j2 = { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: [[2, F.GENRES_INTENTION.trocPropose, 78, 60, 1, 480]] };
    for (let y = 50; y <= 66; y++) for (let x = 70; x <= 86; x++) {
      const b = banc({ j2, ...(propose ? { j3: { relations: [PROPOSITION] } } : {}) }); b.clic([x, y]); const f = b.ctl.etat().feuille; if (f?.genre !== 'epingleRivale') continue;
      const m = b.m().feuille, azur = AZUR.some(a => a[0] === x && a[1] === y);
      assert.equal(m.decisions.some(q => q.nom === 'accepter'), propose, 'la feuille de la proposition, [Accepter] dans sa fenêtre');
      assert.equal(m.decisions.some(q => q.nom === 'appel'), !azur, `(${x}, ${y})`);
      if (azur) continue;
      offerts++; b.ctl.bouton('appel'); assert.equal(b.soumis.length, 1); assert.equal(b.soumis[0].type, 'appeler');
    }
  }
  assert.ok(offerts > 3, String(offerts));
});

// ---------------------------------------------------------------- m2 et m3 de contre-v1.md : la merci avant tout

test('m2 et m3 (contre-v1.md) : la merci passe avant un scalpel daté, un raid et la Vigilance ; une ligne de comptage (fin −1) ou une merci finie n\'en est pas une, et laisse la place à la menace', () => {
  const autres = { scalpel: { annonces: [[F.GENRES_ANNONCE.prelevement, 200, 1000, 1100, 0, 70, 60, 3, 0, 0, 0, 0]] }, raid: { intentionsAutres: [[2, F.GENRES_INTENTION.raid, 60, 52, 1, 600]] }, vigilance: { observateur: [[8, 2, 6, 2400, 300, 12, 40, 6]] } };
  const de = (j2, mercis) => marqueurMenace(lire({ j2: { ...codeAzur(CORPS.length, AZUR.length), ...j2, mercisCicatrices: mercis } }))?.genre ?? null;
  for (const [genre, j2] of [...Object.entries(autres), ['toutes', { ...autres.scalpel, ...autres.raid, ...autres.vigilance }], ['aucune', {}]]) {
    const sans = genre === 'toutes' ? 'scalpel' : genre === 'aucune' ? null : genre;
    assert.equal(de(j2, [[F.VIDE, 0, 0, 0]]), sans, `${genre}, sans merci`);
    assert.equal(de(j2, [[2, 0, 480, 1]]), 'merci', genre);
    for (const fin of [-1, 299, 300]) assert.equal(de(j2, [[2, 0, fin, 1]]), sans, `${genre}, une ligne dont la fin est ${fin}, au tic 300`);
    // la ligne de comptage d'un autre cœur ne cache pas la merci, ni ne lui prend son heure
    assert.equal(marqueurMenace(lire({ j2: { ...codeAzur(CORPS.length, AZUR.length), ...j2, mercisCicatrices: [[2, 1, -1, 1], [2, 0, 480, 1]] } })).reste, 180, genre);
  }
});

// ---------------------------------------------------------------- vu aux captures de clôture : un refus sur la carte de fin

test('captures de T1 : un refus des neuf dernières secondes (DUREE_REFUS), gardé quand la partie s\'arrête, ne se lit pas par-dessus la carte de fin, ni une ligne d\'état au portrait ; il se lit de nouveau une fois la carte fermée', () => {
  const fins = [['fin-j2', e => e.fin({ genre: 'lieu', victoire: true, cause: 'objectif', tic: 3180, pic: 232, rang: 3, boutons: ['continuer', 'rejouer'] })],
    ['fin-acte', e => e.finActe({ genre: 'acte', sort: 'sans', profil: [0.3, 0.1, 0.2, 0.25, 0.1, 0.05], locus: null, allele: null, boutons: ['rejouerActe'] })]];
  for (const [nom, montrerFin] of fins) for (const [l, h] of [[1400, 966], [823, 707], [369, 905]]) for (const etat of [{ refus: { commande: 'appeler', raison: 3, tic: 290 } }, {}]) {
    const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(l, h, { u1: true, j2: true }); const d = ecran.disposer(l, h, { u1: true, j2: true });
    const m = modeleHud({ vue: lire({ s1: { budget: [0, 0, 0, 0, 0, 0, 0, 3] } }), etat, camera: cam(l, h, 50, d.marges), disposition: d, notions: NOTIONS }), ligne = () => role(document.body, 'refus'), ou = `${nom}, ${l} x ${h}, ${etat.refus ? 'un refus' : 'un état'}`;
    const dite = !!etat.refus || d.portrait === true;
    ecran.image(m, null, null, {}, {}); assert.equal(visible(ligne()), dite, `${ou} : pendant la partie`);
    montrerFin(ecran); assert.ok(visible(role(document.body, nom)), ou); assert.ok(!visible(ligne()), `${ou} : sous la carte, dès qu'elle s'ouvre`);
    ecran.image(m, null, null, {}, {}); assert.ok(!visible(ligne()), `${ou} : sous la carte, à l'image d'après`);
    ecran.cacher(); ecran.image(m, null, null, {}, {}); assert.equal(visible(ligne()), dite, `${ou} : la carte fermée`);
  }
});

// ---------------------------------------------------------------- vu au banc des gestes (S1-02) : une bulle sur une autre épingle

test('S1-02, banc des gestes, Le détour : la bulle « Ton Appel » ne cache pas une autre épingle du joueur (tête et pointe) ; un toucher sur l\'épingle fermait la bulle et n\'ouvrait pas sa feuille', () => {
  const E = (n, x, y) => ({ numero: n, x, y, t0: 100 }), fautes = [];
  let vus = 0;
  for (const [l, h] of [[1400, 966], [823, 707]]) {
    const d = disposition(l, h, { j2: true, u1: true }), camera = cam(l, h, 50, d.marges);
    for (let ay = 20; ay <= 84; ay += 8) for (let ax = 20; ax <= 84; ax += 8) for (const [dx, dy] of [[12, 0], [-12, 0], [0, 10], [0, -10], [14, 8], [-14, 8]]) {
      const vue = lire({ epingles: [E(1, ax, ay), E(2, ax + dx, ay + dy)] }), bulle = { id: 'appel', titre: 'Première fois', texte: 'Ton Appel : ton corps pousse vers cette épingle.', ancre: { genre: 'monde', x: ax, y: ay } };
      const b = modeleHud({ vue, etat: {}, camera, disposition: d, notions: NOTIONS, bulle }).bulle, q = versEcran(camera, ax + dx + 0.5, ay + dy + 0.5);
      vus++; if (coupent({ x: b.x, y: b.y, l: b.l, h: b.h }, { x: q.x - RAYON_TETE, y: q.y - SOMMET_EPINGLE, l: 2 * RAYON_TETE, h: SOMMET_EPINGLE })) fautes.push([l, ax, ay, dx, dy]);
    }
  }
  assert.ok(vus > 900, String(vus));
  assert.deepEqual(fautes, []);
});

