// Décision 162 (e), (f) et (g) du J3 (cahier, § 0.44) : à Premier contact, l'écran dit où en est le cœur d'Azur, comment finissent ses
// annonces, et pourquoi attendre échoue. Le joueur (21/12) : « contre azure la victoire ne se declanche pas ou alors les conditions ne sont
// pas clair » ; le coordinateur (24/12) : le joueur doit comprendre pourquoi attendre ne marche plus.
// Mutations qui doivent faire échouer un essai : l'anneau laissé au milieu de son corps, ou posé sur un cœur pas encore vu ; la condition
// sans le moyen (« 6 s de suite ») ; la faim lue du reste et non du champ ; le compte tu pendant qu'on presse son cœur ; « vient manger
// ici » sur un Appel sans faim, sans flocon ou d'une autre rivale ; « affame » dit d'une coupe qui laisse un chemin, un voisin caché ou un
// flocon sous le cœur ; « parée » d'une annonce dans l'ombre, ou plus de 3 s ; « mordues » hors d'une Morsure ; un flocon compté deux fois.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { scene, couchesJ2 } from '../src/interface/lentilles.js';
import { disposition, modeleHud, texteFantome } from '../src/interface/hud.js';
import { celluleAzur, creerSuiviAzur, suivreAzur } from '../src/interface/vue-ecran.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerCarnetActe1, DUREE_LIGNE } from '../src/interface/carnet.js';
import { LIGNES_ACTE_I, texteLigne } from '../src/interface/textes/acte1.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const AZUR = 2, G = F.GENRES_INTENTION;
const CORPS = [...goutte(52, 52), ...segment(55, 52, 62, 52)];
// son cœur en (74, 60), au bout d'un bras d'une cellule de large vers le flocon (90, 60) ; le reste de son corps monte vers (74, 40)
const CORPS_AZUR = [...segment(74, 60, 92, 60), ...segment(74, 40, 74, 59)].map(([x, y]) => [x, y, AZUR]);
const FLOCON = { numero: 5, x: 90, y: 60, reste: 300, rayon: 2 };
/** vivres : [x, y, reste, flocons, faim, cœur] */
const VIVRES = [74, 60, 165, 1 << 5, 0, 0];
const VOIES = (compte = 0, siege = 0) => [compte, 6, 47, siege];
const lire = ({ vivres = VIVRES, voies = VOIES(), j2 = {}, repasPhrase = 0, ...o } = {}) => {
  const v = creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: CORPS_AZUR, epingles: [], jetons: { libres: 2 }, tic: 300, gisements: [FLOCON],
    s1: vivres === null ? {} : { vivres, repasPhrase }, j2: { ...codeAzur(CORPS.length, CORPS_AZUR.length), voies, ...j2 }, ...o }));
  // tout est vu, sauf ce que l'essai cache
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; });
  return v;
};
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const humeurDe = (v, h) => { for (let r = 0; r < F.SO_LIGNES; r++) if (v.souches[r * F.SO_LARGEUR + F.SO_NUMERO] === AZUR) v.souches[r * F.SO_LARGEUR + F.SO_HUMEUR] = h; return v; };

test('162 (e) : l\'anneau d\'Azur est sur son cœur dès qu\'il est vu, et le dit ; tant qu\'il est caché, il reste au milieu de ce qu\'on voit d\'elle', () => {
  const v = humeurDe(lire(), 0), c = cameraDe(v), s = scene(v, {}, c, { u1: true }), p = versEcran(c, 74.5, 60.5);
  assert.equal(celluleAzur(v), 60 * v.W + 74);
  assert.ok(Math.hypot(s.azur.x - p.x, s.azur.y - p.y) < 1, 'l\'anneau est au cœur');
  assert.equal(s.azur.texte, 'Cœur d\'Azur');
  assert.equal(scene(humeurDe(lire(), -3), {}, c, { u1: true }).azur.texte, 'Cœur d\'Azur', '(T2b-16, décision 244) forme d\'avant : « Cœur d\'Azur · Humeur − 3 »');
  // caché (VI_X à −1), ou une trame sans le champ : la forme d'avant, au milieu de son corps, sous son nom
  for (const vivres of [[-1, -1, 165, 32, 0, 0], null]) {
    const h = humeurDe(lire({ vivres }), 0);
    assert.notEqual(celluleAzur(h), 60 * h.W + 74); assert.equal(scene(h, {}, c, { u1: true }).azur.texte, 'Azur');
  }
  conforme(s.azur.texte);
});

// Vu sur la vraie page à 1400 × 966 : la plaque bleue faisait 356 px pour 245 px de mots, et couvrait les épingles. La toile mesure déjà les mots à
// l'échelle de l'écran ; la plaque les y remettait une seconde fois. Mutation : la mesure multipliée encore par l'échelle.
test('162 (e) : la plaque « Cœur d\'Azur » tient ses mots, sans largeur de trop, quelle que soit l\'échelle de l\'écran', () => {
  const v = humeurDe(lire(), -5), c = cameraDe(v);
  for (const echelle of [1, 1.35, 1.6]) {
    const mesurer = texte => Math.ceil(texte.length * 7 * echelle) + 8;   // comme la toile : à la police de l'écran, 4 px de chaque côté
    const E = scene(v, {}, c, { u1: true, echelle, mesurer }).azur.etiquette, mots = mesurer(E.texte);
    assert.ok(E.l >= mots && E.l <= mots * 1.08 + 12 * echelle + 1, `échelle ${echelle} : plaque ${E.l}, mots ${mots}`);
  }
});

function panneau(v, L = 1400, H = 966) {
  const d = disposition(L, H, { j2: true, u1: true }), c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H, d.marges); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return structuredClone(modeleHud({ vue: v, etat: {}, camera: c, disposition: d }, {}).bandeau.panneau);
}
test('162 (e) : l\'Objectif dit le moyen et où en est son cœur : il mange, il ne mange plus, on le presse', () => {
  const objectif = { id: F.OBJECTIFS.rivale, fin: 6000 };
  const p = (vivres, voies) => panneau(lire({ vivres, voies, objectif })).condition;
  // (refondu, décision 253 d : l'état d'Azur, plus son sucre. Forme d'avant : « Son cœur mange : encore 165 S. »)
  // (refondu à la tâche S1-2c2 : le nombre ne quitte plus son « S », U+00A0 ; forme d'avant : une espace ordinaire, « encore 165 S. »)
  assert.equal(p(VIVRES), 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur.');
  // (refondu, décision 246 : tant qu'un flocon la nourrit, qu'elle ait faim ou non, une seule phrase. Forme d'avant, à sa faim : « Azur a faim : plus que 60 S. »)
  for (const faim of [0, 1]) assert.equal(p([74, 60, 60, 32, faim, 0]), 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur.');
  assert.equal(p([-1, -1, 165, 32, 0, 0]), 'Prive-la de flocons, 6 s de suite. Un seul flocon nourrit son cœur.', 'son cœur caché, l\'état reste dit');   // (refondu, décision 260 d : qu'il soit caché se dit à l'autre voie, tests/merci-voies-260.test.mjs ; forme d'avant : « … Son cœur est caché. Un seul flocon le nourrit. ») (décision 232 d) forme d'avant : « Son cœur mange : encore 165 S. »
  assert.equal(p([74, 60, 0, 0, 1, 0], VOIES(3, F.VO_ASSIEGEE)).replaceAll('\u00a0', ' '), 'Son cœur ne mange plus : 6 s de suite (3/6)');
  assert.equal(p(VIVRES, VOIES(2)), 'Son cœur est pressé : 2 s sur 6');   // (refondu, lot T2b-7, décision 210-1. Forme d'avant : « Son cœur est pressé : 6 s de suite (2/6) »)
  assert.equal(p(null), 'Prive-la de flocons : 6 s de suite (0/6)', 'une trame sans le champ : la forme d\'avant');
  for (const t of [p(VIVRES), p([74, 60, 60, 32, 1, 0]), p(VIVRES, VOIES(2)), p([74, 60, 0, 0, 1, 0], VOIES(3, F.VO_ASSIEGEE))]) conforme(t);
});

test('162 (e) : l\'Appel d\'une Azur affamée sur un flocon dit « Azur vient manger ici » ; rassasiée, au sol, datée, ou d\'une autre rivale : rien de tel', () => {
  const texte = (faim, epingle) => { const v = lire({ vivres: [74, 60, 60, 32, faim, 0], j2: { intentionsAutres: [epingle] } }); return couchesJ2(v, { lentille: 0 }, cameraDe(v), { solidite: 0 }).epinglesRivales.map(e => e.texte); };
  const ici = [AZUR, G.appelGisement, 60, 40, 0, -1];
  assert.deepEqual(texte(1, ici), ['Azur vient manger ici']);
  assert.deepEqual(texte(0, ici), [null]);
  assert.deepEqual(texte(1, [AZUR, G.appelEtendue, 60, 40, 0, -1]), [null]);
  assert.deepEqual(texte(1, [3, G.appelGisement, 60, 40, 0, -1]), [null]);
  // (T2b-16, décision 244) Formes d'avant : « Morsure d'Azur dans 3 s »
  assert.deepEqual(texte(1, [AZUR, G.morsure, 60, 40, 1, 400]), ['Azur te mord dans 10 s']);
  conforme('Azur vient manger ici');
});

/** L'aperçu calculé d'une coupe d'Azur qui tue `morts` : son texte. */
function apercu(morts, o = {}, commande = { type: 'couper', x0: 82, y0: 57, x1: 82, y1: 63, cible: AZUR }) {
  const v = lire(o); v.pause[1] = 2;
  for (const [x, y] of morts) v.fantome[y * v.W + x] = 1;
  for (const [x, y] of o.caches ?? []) v.revele[y * v.W + x] = 0;
  return texteFantome(v, commande);
}
const COUPE = segment(81, 60, 83, 60);
// (refondu à la décision 218 c : la trame porte ce que la coupe annonce, par la règle ; l'écran le dit, et ne devine plus. Forme d'avant : « Cette coupe affame Azur », relue ici sur ce que la
// carte montrait, qui se taisait dès qu'une voisine était cachée. Les cas de la règle sont dans tests/repas-218.test.mjs)
test('162 (e), 218 (c) : l\'aperçu de la Lame dit ce qu\'elle fait de son cœur, tout de suite après son effet, et seulement ce que la trame annonce', () => {
  const PHRASE = 'Son cœur ne mangera plus', dit = (...a) => apercu(...a).includes('cœur'), annonce = { repasPhrase: 1 };
  assert.ok(apercu(COUPE, annonce).split('\n')[1].startsWith(PHRASE), apercu(COUPE, annonce));
  assert.equal(dit(COUPE), false, 'la trame n\'annonce rien : l\'écran ne devine rien');
  assert.equal(dit(COUPE, annonce, { type: 'mordre', cible: AZUR, x: 82, y: 60 }), false, 'une Morsure');
  const v = lire(annonce); v.pause[1] = 1; assert.ok(!texteFantome(v, { type: 'couper', x0: 82, y0: 57, x1: 82, y1: 63, cible: AZUR }).includes(PHRASE), 'encore en calcul');
  conforme(PHRASE);
});

// (refondu à la décision 203 d, 203-4 : « parée » ne se dit plus que d'une parade du joueur, tests/dit-vrai-203.test.mjs ; ici, personne n'a rien paré. Formes d'avant : « Coupe
// d'Azur parée », « Morsure d'Azur parée », « Poussée d'Azur parée », fausses 103 fois sur 106 en 200 parties)
test('162 (f) : une annonce d\'Azur qui n\'a pas lieu le dit 3 s à sa place ; dans l\'ombre, rien', () => {
  const r = creerRessenti(), evenement = (genre, x = 62, y = 52) => ({ type: 'annonceTombee', a1: AZUR, a2: y * 104 + x, a3: genre });
  const v = lire({ tic: 302, evenements: [evenement(G.coupeEtrangere), evenement(G.morsure, 60, 40), evenement(G.poussee, 50, 30)] });
  r.trame(lire({ tic: 300 })); r.trame(v);
  assert.deepEqual(r.modele.parees.map(p => [p.x, p.y, p.texte]), [[62, 52, 'Pas de coupe : Azur n\'est plus assez près'], [60, 40, 'Azur n\'a pas mordu'], [50, 30, 'Azur n\'a pas poussé']]);
  for (const p of r.modele.parees) conforme(p.texte);
  const c = cameraDe(v), q = placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length });
  assert.deepEqual(q.etiquettes.filter(e => e.genre === 'paree').map(e => e.texte).sort(), ['Azur n\'a pas mordu', 'Azur n\'a pas poussé', 'Pas de coupe : Azur n\'est plus assez près']);
  r.trame(lire({ tic: 332 })); assert.equal(r.modele.parees.length, 3, '3 s');
  r.trame(lire({ tic: 333 })); assert.equal(r.modele.parees.length, 0, 'plus de 3 s');
  const ombre = lire({ tic: 340, evenements: [evenement(G.coupeEtrangere)] }); ombre.revele[52 * 104 + 62] = 0;
  r.trame(ombre); assert.equal(r.modele.parees.length, 0, 'dans l\'ombre');
  r.trame(lire({ tic: 342, evenements: [evenement(G.coupeEtrangere)] })); assert.equal(r.modele.parees.length, 1);
  r.trame(lire({ tic: 10 })); assert.equal(r.modele.parees.length, 0, 'une partie recommencée');
});

test('162 (g) : la première faim d\'Azur, une fois, au carnet de Premier contact : ce qui vient, et les trois façons de répondre', () => {
  // (refondu à la décision 163 f : tranchée, elle a faim dès sa coupe, d'un flocon encore plein, et revient vers lui. Forme d'avant : « TEXTE =
  // 'Azur a presque vidé son flocon : elle part manger ailleurs. Prends-lui la place, tranche son bras, ou presse son cœur.' », fausse à la
  // graine 14 du quatrième joueur neuf, à 2:57, juste après sa coupe. Refondu à la décision 203 d, 203-3 : la troisième façon dit comment. Forme d'avant : « TEXTE =
  // 'Azur a faim : elle cherche un flocon. Prends-lui la place, tranche son bras, ou presse son cœur.' ».)
  // (refondu, lot T2b-7, décision 212 a : un Appel posé sur son cœur le suit. Forme d'avant : « un Appel contre lui »)
  // (refondu, décision 246 : elle a faim avant d'être vide, et son cœur mange encore quand cette ligne vient. Forme d'avant : « Azur a faim. »)
  const ligne = LIGNES_ACTE_I.find(l => l.id === 'contact.faim'), TEXTE = 'Contre Azur, trois moyens. Prends-lui la place, tranche son bras, ou presse son cœur 6 s : un Appel sur lui, 2 ou 3 cellules, une Morsure.';
  assert.ok(ligne); assert.equal(ligne.voix, 'conseil'); assert.equal(texteLigne(ligne, {}), TEXTE); conforme(TEXTE);
  const jouer = (lieu, faims) => {
    const c = creerCarnetActe1({ lieu });
    let temps = 0;
    faims.forEach((f, k) => { c.trame(lire({ tic: 300 + 10 * k, vivres: [74, 60, 100, 32, f, 0] }), temps, { notions: [] }); for (let q = 0; q < 3 * DUREE_LIGNE; q++) c.avancer(temps += 1); });
    return c.historique.map(l => l.id);
  };
  assert.deepEqual(jouer('contact', [0, 0]).filter(i => i === 'contact.faim'), []);
  assert.deepEqual(jouer('contact', [0, 1, 1, 0, 1]).filter(i => i === 'contact.faim'), ['contact.faim']);
  assert.ok(!jouer('lampe', [1, 1]).includes('contact.faim'));
});

// (refondu, décision 194 e : la carte dit sur combien de flocons elle mangeait encore, depuis quand, et un geste. Formes d'avant, qui restent sans le champ 51 : « Azur a mangé
// jusqu'au bout : 3 flocons de suite. », « … sur un seul flocon. », et « n'a été privée de flocons que 3 s » pour un compte qui court encore. Puis décision 195 c : sous le
// geste, le but seul. Forme d'avant : « Pour gagner : trois façons. Prends ses flocons avant elle, … », qui reste sans le champ 51, là où la carte n'a pas de geste)
test('162 (g) : perdue au temps sans qu\'Azur ait eu faim une seconde, la carte dit où elle mangeait encore et un geste, puis le but', () => {
  const carte = trames => {
    const s = creerSuiviAzur(); for (const t of trames) suivreAzur(lire(t), s);
    const l = carteFinLieuModele({ rang: rangLieu('contact'), cause: 'finDatee', tic: 5999, pic: 170, choix: s.choix, azur: s }).lignes.slice(3);
    l.forEach(conforme); return l;
  };
  const nourrie = (bits, c = 0) => ({ vivres: [74, 60, 165, bits, 0, c] });
  // (refondu, lot T2b-7, décision 210-1. Formes d'avant : « 6 s de suite sans flocon ou le cœur pressé. », « Après 6 s de suite, elle est à ta merci »)
  // (refondu à T3-3, retouche de la décision 250 : une cause, un geste. Formes d'avant : « … Tranche à la Lame le bras qui la nourrit. » sur la première ligne, puis « Pour gagner : mets Azur à ta merci, 6 s de suite sans flocon, ou le cœur
  // pressé 6 s. » ; sans le champ 51, « Pour gagner : trois façons. Prends ses flocons avant elle, tranche à la Lame le bras qui la nourrit, ou presse son cœur. Après 6 s, elle est à ta merci : choisis. »)
  const GAGNER = ['Ce qui a manqué : une coupe. Un seul trait l\'affamait à la fin.', 'Pour gagner : tranche à la Lame le bras qui la nourrit.'], FACONS = 'Pour gagner : coupe ce qui nourrit Azur, ou presse son cœur, jusqu\'à ce qu\'elle soit à ta merci.';
  assert.deepEqual(carte([nourrie(0b0010), nourrie(0b0110), nourrie(0b0100), nourrie(0b1000)]), ['Azur mangeait encore sur un flocon, depuis 0:30.', ...GAGNER], 'le dernier seul');
  assert.equal(carte([nourrie(0b0010), nourrie(0b0010)])[0], 'Azur mangeait encore sur un flocon.');
  assert.deepEqual(carte([{ vivres: null }]), ['Azur a toujours gardé un flocon.', FACONS], 'sans le champ : les lignes d\'avant');
  assert.equal(carte([{ vivres: [-1, -1, -1, -1, -1, -1] }])[0], 'Azur a toujours gardé un flocon.', 'un champ vide n\'est pas trente-deux flocons');
  assert.match(carte([nourrie(0b0010), { ...nourrie(0), voies: VOIES(3, F.VO_ASSIEGEE) }])[0], /^Au temps écoulé, Azur n'avait plus de flocon depuis 3 s : il en faut 6\./);
  // (T3-3 : ajouté ; ses flocons vus, puis plus aucun cœur lu à la fin : la carte les compte, sans dire où elle mangeait. La mutation E14 de la table 162 n'était plus prise ici depuis la décision 194 e)
  assert.equal(carte([nourrie(0b0010), { vivres: [-1, -1, -1, 0b0010, 0, -1] }])[0], 'Azur a mangé jusqu\'au bout, sur un seul flocon.');
});

// (refondu à la décision 172 (c), point 3, cahier du J3, § 0.54 : le combat dit à qui est ce qui s'use et contre quoi, donc
// « mordues » par la rivale seulement si c'est elle qui mord là ; formes d'avant : « 2 cellules usées au contact, toutes à toi, … » et « 2 cellules mordues, toutes à
// toi, … », que la Morsure posée là soit la sienne ou la tienne)
test('162 (g) : hors d\'une Morsure, un combat dit que tes cellules s\'usent ; « mordues par Azur », dans le bras d\'une Morsure posée par elle, et d\'elle seule', () => {
  const pres = [[61, 52, 1], [62, 52, 2]], contact = (x, y) => pres.find(c => c[0] === x && c[1] === y)?.[2] ?? 0;
  const texte = (o = {}) => { const { j2 = {}, ...reste } = o, r = creerRessenti(); r.trame(lire({ etrangers: [...CORPS_AZUR, [63, 52, AZUR]], ...reste, j2: { contact, ...j2 } })); return r.modele.tombes.map(t => [t.texte, t.court]); };
  const USEES = [['2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s', '2 à toi s\'usent contre Azur : 6 s']];
  assert.deepEqual(texte(), USEES);
  const MORDUES = [['2 cellules à toi mordues par Azur, la première tombe en moins de 6 s', '2 à toi mordues par Azur : 6 s']];
  // refondu à la décision 184 (a), cahier du J3, § 0.66 : une Morsure mord à la fin d'un pouls, dans son bras. Forme d'avant : au milieu d'un pouls (tic 300), une
  // Morsure posée à 6 cellules, en (60, 50) hors de ton corps, disait déjà « mordues » ; c'était faux 42 fois sur 64 (docs/v2/s1/contre-s1-2e.md, défaut 1)
  const FIN = 299, mord = (x, y, fin = -1) => ({ j2: { intentionsAutres: [[AZUR, G.morsure, x, y, 1, fin]] } });
  assert.deepEqual(texte({ tic: FIN, ...mord(62, 52) }), MORDUES, 'la sienne, posée, qui prend à la fin du pouls');
  assert.deepEqual(texte(mord(62, 52)), USEES, 'posée au milieu d\'un pouls, elle n\'a pas encore pris');
  assert.deepEqual(texte({ tic: FIN, ...mord(60, 50) }), USEES, 'à deux cellules de ton corps, elle ne prend rien');
  assert.deepEqual(texte({ epingles: [{ numero: 3, x: 65, y: 53, t0: 100, type: F.TYPE_MORSURE }] }), USEES, 'la tienne mord les siennes, pas celles-ci');
  assert.notDeepEqual(texte({ j2: { intentionsAutres: [[AZUR, G.morsure, 62, 52, 1, 400]] }, tic: FIN }), MORDUES, 'annoncée, elle ne mord pas encore');
  assert.notDeepEqual(texte({ j2: { intentionsAutres: [[AZUR, G.morsure, 40, 30, 1, -1]] }, tic: FIN }), MORDUES, 'loin de là');
  conforme(texte()[0][0]); conforme(texte()[0][1]);
});
