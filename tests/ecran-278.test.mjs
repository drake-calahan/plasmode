// Décisions 278 (a, b, d, e) et 276 (d) du J3, lot T2b-28 : l'écran répète ce que la logique juge. « L'épingle 2 passe d'abord » ne s'écrit que si la trame porte la marque (OR_DABORD, négatif), et part au tic où elle part ;
// sans elle, c'est du sucre qui manque. Un Appel arrivé par une part coupée le dit au tic même. À la moitié de ses trente secondes, un bras muet dit sa cause. Devant une plaie, la fiche ne dit plus « ton bras y arrive ».
// La règle : tests/attendre-278.test.mjs. Mutations : tools/sondes/mutations-t2b28.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { avecAnnonces } from '../src/interface/carnet.js';
import { feuilleDe, modeleHud, disposition } from '../src/interface/hud.js';
import { refusPoussee, plaieDevant } from '../src/interface/offre.js';
import { ligneUsure } from '../src/interface/textes/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { pageDe, cameraDe } from './aides/signes-206.mjs';
import { banc } from './aides/ordres-s2c1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const W = 104, T = F.TYPES_EPINGLE, R = F.RAISONS, net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const MIEN = { numero: 3, x: 80, y: 52, t0: 100, type: T.etendue }, AUTRE = { ...MIEN, numero: 5, x: 52, y: 80 }, NOTIONS = ['appel', 'poussee', 'priorite', 'tenir', 'coupe', 'morsure'];
const BRAS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], TRESOR = { x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] };
const ordre = ({ o = 2, dabord = 0, servie = 0, tenues = 0, sans = 0, seuil = 1 } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = o; l[F.OR_DABORD] = dabord; l[F.OR_SERVIE] = servie; l[F.OR_TENUES] = tenues; l[F.OR_SANS_PROGRES] = sans; l[F.OR_JALON] = 0; l[F.OR_NB_JALONS] = 0; l[F.OR_SEUIL] = seuil; l[F.OR_RESTE] = 300 - sans; return l; };
/** Une trame ; `attentes: false` : la marque est celle que l'essai écrit, et rien d'autre. */
function lire({ corps = BRAS, ordres, epingles = [MIEN], tic = 300, coeurs = [TRESOR], plaies = [], sol = [], visent = [], tuees = [] }) {
  const v = F.creerLecteur().lire(trameEveil({ corps, coeurs, epingles, jetons: { libres: 1 }, tic, s1: { ordres, porteeLame: 0, attentes: false }, j2: { ...codeAzur(corps.length, 0), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), ...plaies] } }));
  v.revele.fill(1); for (const [x, y] of sol) v.porteeLame[y * W + x] |= F.PL_SOL_EN_PLAIE; for (const [x, y] of visent) v.porteeLame[y * W + x] |= F.PL_PLAIE; for (const [x, y] of tuees) v.proprio[y * W + x] = 0; return v;
}
/** Une partie sans navigateur : une trame par tic, et tout ce que l'écran dit de l'épingle 3. */
function partie(pas) {
  const r = creerRessenti(), carnet = avecAnnonces({ avancer() {}, trame() {}, ligne: () => null }), lignes = []; let tic = 299, v = null;
  const P = {
    jusque(fin) { while (tic < fin) { tic++; v = lire({ tic, ...pas(tic) }); r.trame(v); carnet.trame(v, tic / 10); for (const a of r.annonces()) if (a.cle === 'arret') { carnet.annoncer(a, tic / 10); lignes.push([tic, net(a.texte ?? a.ligne?.texte)]); } } return P; },
    ligne: () => net(carnet.avancer(tic / 10)?.texte), dit: () => r.modele.arrets.find(a => a.numero === 3)?.cause ?? null, fond: () => r.modele.causes.find(a => a.numero === 3)?.cause ?? null, lignes,
    tout() { const q = pageDe(v, { ressenti: r }), m = q.signes.pose.find(s => s.genre === 'bras' && s.numero === 3); return { carte: net(m?.texte), souris: net(q.au(80, 52)), feuille: net(feuilleDe(v, { genre: 'epingle', numero: 3 }, { notions: NOTIONS, actes: [], arrets: r.modele.arrets, causes: r.modele.causes }).pourquoi.join(' ')), forte: net(r.modele.services.find(s => s.numero === 3)?.mot) }; },
  };
  return P;
}
const DABORD = /passe d'abord|\d d'abord/, aucune = (d, quand) => { for (const [ou, t] of Object.entries(d)) assert.doesNotMatch(t, DABORD, `${quand}, ${ou}`); };
const deux = (marque, sans = 0) => ({ epingles: [MIEN, AUTRE], ordres: [ordre({ dabord: marque, sans }), ordre({ servie: 40 })] });

test('278 (b) : la marque absente, rien ne dit « passe d\'abord », même quand l\'autre épingle reçoit quarante fois plus ; c\'est le sucre qui manque, et l\'écran le dit', () => {
  const p = partie(t => deux(0, Math.min(290, t - 300)));
  for (let t = 300; t <= 480; t += 10) { p.jusque(t); aucune(p.tout(), `au tic ${t}`); aucune({ ligne: p.ligne() }, `au tic ${t}`); }
  assert.equal(p.dit(), 'sucre'); assert.match(p.tout().souris, /attend du sucre/); assert.match(p.tout().feuille, /attend du sucre/);
});
test('278 (b) : la marque portée, l\'écran la répète partout, et nomme l\'épingle qu\'elle nomme', () => {
  const p = partie(() => deux(-5)); p.jusque(300); assert.match(p.tout().souris, /^Épingle 1\. L'épingle 2 passe d'abord\./, 'à la souris, tout de suite');
  p.jusque(480); const d = p.tout(); for (const ou of ['carte', 'souris', 'feuille', 'forte']) assert.match(d[ou], DABORD, ou); assert.equal(p.dit(), 'dabord');
});
test('278 (b) : la marque part, et « passe d\'abord » part au tic même, de partout ; elle ne dit pas une demi-seconde de plus ce qui n\'est plus vrai', () => {
  const p = partie(t => deux(t < 480 ? -5 : 0)); p.jusque(479); assert.match(p.tout().carte, DABORD); assert.match(p.tout().forte, DABORD);
  p.jusque(480); aucune(p.tout(), 'au tic où elle part'); assert.equal(p.fond(), 'sucre');
});
test('278 (b) : la marque part et une plaie arrive au même tic, une cause encore rare : la souris ne garde pas « passe d\'abord » en attendant que la plaie soit la plus fréquente', () => {
  const p = partie(t => (t < 480 ? deux(-5) : { ...deux(0), plaies: [[67, 52, 3, 700]], visent: [[66, 52]] })); p.jusque(479); assert.equal(p.fond(), 'dabord'); p.jusque(480); aucune(p.tout(), 'une plaie devant'); assert.equal(p.fond(), 'plaie');
});
test('278 (a) : tant qu\'elle attend son tour, l\'écran n\'annonce pas qu\'elle s\'éteint ; la marque partie, il le redit', () => {
  const s = marque => { const p = partie(() => deux(marque, 200)); p.jusque(301); return p.tout().souris; };
  assert.doesNotMatch(s(-5), /s'éteint/); assert.match(s(0), /Ton Appel s'éteint dans 10 s\./);
});

const PART = segment(72, 52, 80, 52), SEUL = { corps: [...BRAS, ...PART], coeurs: [TRESOR, { x: 74, y: 52, provisoire: true }], epingles: [{ ...MIEN, type: T.gisement }] }, SEULE = 'Cette part vit seule : touche-la pour la recoudre.';
test('278 (d) : un Appel arrivé par une part qui vit seule le dit dans la ligne du bas dès qu\'il arrive, et l\'arrêt reste dit jusqu\'à la fin ; recousue, il se tait au tic même', () => {
  const p = partie(t => ({ ...SEUL, ordres: [ordre({ o: 1, seuil: 8, sans: t < 310 ? 0 : t - 310 })], ...(t < 310 ? { corps: BRAS } : t >= 400 ? { corps: [...SEUL.corps, ...segment(67, 52, 71, 52)] } : null) }));
  p.jusque(309); assert.notEqual(p.dit(), 'seule'); p.jusque(310); assert.equal(p.dit(), 'seule'); assert.equal(p.ligne(), SEULE); conforme(SEULE);
  for (let t = 311; t < 400; t++) { p.jusque(t); assert.equal(p.dit(), 'seule', `${t}`); } p.jusque(400); assert.notEqual(p.dit(), 'seule');
});
test('278 (d), 273 (c) : éteint, la ligne du bas dit la vraie cause ; forme d\'avant : « rien n\'y mène », d\'un bras qui y était', () => {
  const t = net(ligneUsure(28, 0, { cause: 'seule', org: 0, rang: 0, reste: false, route: false })); assert.match(t, /cette part de ton corps vivait seule/); assert.doesNotMatch(t, /rien n'y mène/); conforme(t);
});
test('278 (e) : à la moitié de ses trente secondes, un bras dont l\'écran n\'a encore rien dit dit sa cause, même quand elle vient de changer ; avant, il garde ses délais', () => {
  // servi, il attendrait dix-huit secondes ; vu pour la première fois à 149, puis à 150
  const p = partie(t => ({ ordres: [ordre({ servie: 6, tenues: t < 340 ? t : 340, sans: t < 340 ? 100 : 149 })] })); p.jusque(345); assert.equal(p.dit(), null);
  const q = partie(t => ({ ordres: [ordre({ servie: 6, tenues: t < 340 ? t : 340, sans: t < 340 ? 100 : 150 })] })); q.jusque(340); assert.equal(q.dit(), 'sucre');
});

// (276 d) la tête du bras en (66, 52), l'épingle à deux pas, et entre les deux une plaie qui se ferme au tic 400
const PRES = { ...MIEN, x: 68, y: 52 }, PLAIE = { epingles: [PRES], ordres: [ordre()], plaies: [[68, 52, 3, 400]] }, SUR = [[67, 52], [68, 52], [69, 52]];
test('276 (d) : devant une plaie, [Poussée] dit la plaie et son temps, et non « ton bras y arrive » ; la plaie fermée, ou ailleurs, comme avant', () => {
  const par = o => { const v = lire({ ...PLAIE, ...o }); return [refusPoussee(v, 3, 5), plaieDevant(v, 3)]; };
  assert.deepEqual(par({ sol: SUR }), [R.plaieFraiche, 400], 'l\'épingle est sur le sol fermé'); assert.deepEqual(par({ visent: [[66, 52]] }), [R.plaieFraiche, 400], 'une pointe y bute');
  assert.equal(par({ sol: SUR, tic: 400 })[0], R.brasDejaLa); assert.deepEqual(par({ plaies: [] }), [R.brasDejaLa, 0]); assert.equal(plaieDevant(lire(PLAIE), 99), 0);
  assert.equal(par({ sol: SUR, epingles: [{ ...PRES, x: 80 }] })[0], 0, 'l\'épingle loin, la Poussée reste offerte');
});
test('276 (d) : la fiche écrit la cause avec son temps, et le toucher du bouton gris répond la même chose', () => {
  const v = lire({ ...PLAIE, sol: SUR }), camera = cameraDe(v), r = creerRessenti(); r.trame(v);
  const m = modeleHud({ vue: v, etat: { jalons: [], feuille: { genre: 'epingle', numero: 3, x: 68, y: 52, puces: [] }, message: null }, camera, disposition: disposition(1400, 966), notions: NOTIONS, ressenti: r.modele });
  const dit = net(JSON.stringify(m)); assert.match(dit, /[Uu]ne plaie l'arrête encore 0:10/); assert.doesNotMatch(dit, /ton bras y arrive/);
});
test('276 (d) : au toucher du bouton gris, le refus porte le tic où la plaie se ferme : la ligne dit le même temps que la fiche', () => {
  const PIN = [60, 40], b = banc({ monde: { epingles: [{ numero: 3, x: PIN[0], y: PIN[1], t0: 100 }], corps: [...goutte(52, 52), ...segment(55, 52, 59, 52), ...segment(59, 41, 59, 51)], coeurs: [TRESOR], j2: undefined } });
  const j2 = { ...codeAzur(60, 0), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), [60, 40, 3, 700]] };
  b.trame({ etrangers: [], j2 }); b.clic(PIN); assert.equal(b.etat().feuille?.genre, 'epingle'); b.vue.porteeLame[40 * W + 60] |= F.PL_SOL_EN_PLAIE;
  b.ctl.bouton('poussee'); assert.deepEqual([b.etat().refus?.raison, b.etat().refus?.detail], [R.plaieFraiche, 700]); assert.equal(b.soumis.length, 0);
});
