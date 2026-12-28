// Décision 155 (e) du J3 (docs/v2/s1/neuf-s1-1.md, défaut D4 ; captures 13 à 15 de docs/v2/s1/captures/neuf-s1-1/) : à Premier
// contact, dans l'anneau de mur, le bandeau d'Azur et jusqu'à sept étiquettes couvraient le combat, un flocon et les épingles.
// « Une seule étiquette par combat (la plus proche de son terme, avec le nombre des autres) ; le bandeau d'Azur s'écarte des
// épingles, des flocons et du combat ; une épingle posée se voit à l'image suivante. »
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { RAYON_TETE, SOMMET_EPINGLE } from '../src/interface/selection.js';
import { mesurerEtiquettes } from '../tools/sondes/etiquettes-155.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(67, 48, 67, 56), ...segment(68, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
const contactAu = cellules => ({ contact: (x, y) => cellules.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 });
const lire = (contacts, o = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, tic: 300, j2: { ...codeAzur(CORPS.length, AZUR.length), ...contactAu(contacts) }, ...o }));
const ressentiDe = v => { const r = creerRessenti(); r.trame(v); return r; };
const tombes = contacts => ressentiDe(lire(contacts)).modele.tombes;
const cameraDe = (v, l = 1400, h = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, l, h); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
// la vraie toile de la page, sans dessin : la scène qu'elle rend
const toileDe = () => { const t = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }); return (v, etat, camera, r) => t.dessiner(v, { lentille: 0, ...etat }, camera, { largeur: camera.largeurEcran, hauteur: camera.hauteurEcran, u1: true, ressenti: r.modele }); };
const couvre = (E, x0, y0, x1, y1) => !E.cachee && E.x - E.l / 2 < x1 && E.x + E.l / 2 > x0 && E.y - E.h / 2 < y1 && E.y + E.h / 2 > y0;
const tete = p => [p.x - RAYON_TETE, p.y - SOMMET_EPINGLE, p.x + RAYON_TETE, p.y];

// (refondu à la décision 162 g : sans Morsure posée près d'elles, les cellules s'usent au contact ; formes d'avant : « N cellules mordues, … » et, à
// l'étroit, « N mordues, … ». Le mot « mordues » près d'une Morsure : tests/coeur-azur-s1.test.mjs.)
// (refondu à la décision 172 (c), point 3, cahier du J3, § 0.54 : le combat dit à qui est ce qui s'use et contre quoi ;
// formes d'avant : « 5 cellules usées au contact, dont 2 à toi, la première tombe dans 1 pouls », « …, toutes à toi, … », « ta cellule tombe dans 1 pouls », « tombe dans 2 pouls », et à
// l'étroit « 3 usées, la première dans 1 pouls »)
test('155 e : un combat, une étiquette : cinq cellules mordues des deux côtés disent leur nombre, celles du joueur, et la première qui tombe, à sa cellule', () => {
  const T = tombes([[67, 50, 3], [67, 52, 2], [67, 55, 3], [66, 52, 1], [65, 52, 3]]);
  assert.deepEqual(T.map(t => [t.x, t.y, t.texte, t.soi, t.n]), [[66, 52, '2 cellules à toi et 3 d\'Azur s\'usent, une à toi tombe en moins de 6 s', true, 1]]);
  assert.deepEqual(tombes([[67, 50, 1], [67, 52, 2], [67, 55, 3], [67, 54, 2], [67, 48, 3]]).map(t => t.texte), ['5 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 6 s']);
  assert.deepEqual(tombes([[66, 52, 2], [65, 52, 1]]).map(t => t.texte), ['2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s']);
});

test('155 e : une cellule seule garde son texte ; à terme égal, celle du joueur passe devant ; une cellule mordue sans terme proche compte sans parler ; deux combats éloignés ont chacun la leur', () => {
  assert.deepEqual(tombes([[66, 52, 1]]).map(t => t.texte), ['Ta cellule tombe en moins de 6 s contre Azur']);
  assert.deepEqual(tombes([[67, 54, 2]]).map(t => t.texte), ['Une cellule d\'Azur tombe en moins de 12 s']);
  assert.deepEqual(tombes([[67, 50, 2], [66, 52, 2]]).map(t => [t.x, t.y, t.soi]), [[66, 52, true]]);
  assert.deepEqual(tombes([[66, 52, 2], [67, 52, 9], [67, 53, 255]]).map(t => t.texte), ['1 cellule à toi et 1 d\'Azur s\'usent, une à toi tombe en moins de 12 s'], '255 : contact sans perte');
  assert.deepEqual(tombes([[67, 52, 9]]), [], 'rien ne tombe bientôt : rien ne s\'écrit');
  assert.deepEqual(tombes([[66, 52, 3], [80, 60, 1]]).map(t => t.texte), ['Une cellule d\'Azur tombe en moins de 6 s', 'Ta cellule tombe en moins de 18 s contre Azur'], 'la plus pressée d\'abord');
});

test('155 e : l\'étiquette d\'un combat ne couvre ni ses cellules ni une épingle ; à l\'étroit elle se dit en court', () => {
  const v = lire([[67, 50, 1], [67, 52, 2], [67, 55, 3]], { epingles: [{ numero: 3, x: 67, y: 47, t0: 100 }] }), r = ressentiDe(v), c = cameraDe(v), s = toileDe()(v, {}, c, r);
  const E = s.ressenti.etiquettes.filter(e => e.genre === 'tombe'), ech = c.echelle;
  assert.equal(E.length, 1);
  for (const y of [50, 52, 55]) { const p = versEcran(c, 67, y); assert.ok(!couvre(E[0], p.x, p.y, p.x + ech, p.y + ech), `la cellule 67, ${y}`); }
  assert.ok(!couvre(E[0], ...tete(versEcran(c, 67.5, 47.5))), 'l\'épingle');
  const petit = cameraDe(v, 300, 640), q = placerRessenti(r.modele, petit, (x, y) => versEcran(petit, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length });
  assert.deepEqual(q.etiquettes.filter(e => e.genre === 'tombe').map(e => e.texte), ['3 d\'Azur s\'usent contre toi : 6 s']);
});

test('155 e : le mot d\'un combat laisse libre ce qu\'il ne doit pas couvrir (`evites`) s\'il a une autre place ; sans autre place, il se dit quand même', () => {
  const v = lire([[67, 50, 1], [67, 52, 2]]), r = ressentiDe(v), c = cameraDe(v);
  const mot = evites => placerRessenti(r.modele, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, evites }).etiquettes.find(e => e.genre === 'tombe');
  const E0 = mot([]), flocon = { x: E0.x, y: E0.y, l: 24, h: 24 }, E = mot([flocon]);
  assert.ok(E && !couvre(E, flocon.x - 12, flocon.y - 12, flocon.x + 12, flocon.y + 12), 'écarté du flocon');
  assert.deepEqual([E0.texte, mot([{ x: 700, y: 483, l: 1400, h: 966 }])?.texte], [E0.texte, E0.texte], 'tout l\'écran à éviter : à sa première place');
});

test('155 e : le bandeau d\'Azur s\'écarte d\'une épingle, d\'un Appel qui part, d\'un flocon et du combat ; sans rien dessous il reste à sa droite', () => {
  const vide = lire([]), c = cameraDe(vide), libre = toileDe()(vide, {}, c, ressentiDe(vide)).azur, E0 = { ...libre.etiquette }, ech = c.echelle;
  assert.equal(E0.cachee, false); assert.ok(E0.x - E0.l / 2 > libre.x + libre.r, 'à droite de l\'anneau');
  // la cellule de la trame qui est sous le milieu du bandeau
  const cx = Math.floor(c.cx + (E0.x - c.largeurEcran / 2) / ech), cy = Math.floor(c.cy + (E0.y - c.hauteurEcran / 2) / ech), p = versEcran(c, cx + 0.5, cy + 0.5);
  assert.ok(couvre(E0, p.x, p.y, p.x + 1, p.y + 1), 'la place d\'avant couvre cette cellule');
  const cas = [
    ['une épingle', lire([], { epingles: [{ numero: 3, x: cx, y: cy, t0: 100 }] }), {}, tete(p)],
    ['un Appel qui part', vide, { attendus: [{ genre: 'appel', x: cx, y: cy }] }, tete(p)],
    ['un flocon', lire([], { gisements: [{ numero: 0, x: cx, y: cy, reste: 100, resteInitial: 100 }] }), {}, [p.x - 2 * ech, p.y - 2 * ech, p.x + 2 * ech, p.y + 2 * ech]],
    ['le combat', lire([[cx, cy, 2]]), {}, [p.x - ech / 2, p.y - ech / 2, p.x + ech / 2, p.y + ech / 2]],
  ];
  for (const [nom, v, etat, boite] of cas) {
    const s = toileDe()(v, etat, c, ressentiDe(v)), E = s.azur.etiquette;
    assert.equal(E.cachee, false, `${nom} : il reste une place`); assert.ok(!couvre(E, ...boite), `${nom} : couvert`);
    assert.ok(E.x - E.l / 2 >= 0 && E.x + E.l / 2 <= 1400 && E.y - E.h / 2 >= 0 && E.y + E.h / 2 <= 966, `${nom} : dans l'écran`);
  }
});

test('155 e : le bandeau d\'Azur garde sa place tant qu\'elle est libre : il ne saute pas d\'une image à l\'autre', () => {
  const vide = lire([]), c = cameraDe(vide), dessiner = toileDe(), E0 = { ...dessiner(vide, {}, c, ressentiDe(vide)).azur.etiquette };
  const cx = Math.floor(c.cx + (E0.x - c.largeurEcran / 2) / c.echelle), cy = Math.floor(c.cy + (E0.y - c.hauteurEcran / 2) / c.echelle);
  const pris = { ...dessiner(lire([], { epingles: [{ numero: 3, x: cx, y: cy, t0: 100 }] }), {}, c, ressentiDe(vide)).azur.etiquette };
  assert.notDeepEqual([pris.x, pris.y], [E0.x, E0.y]);
  const apres = dessiner(vide, {}, c, ressentiDe(vide)).azur.etiquette;
  assert.deepEqual([apres.x, apres.y], [pris.x, pris.y], 'l\'épingle levée, il ne revient pas aussitôt');
});

for (const [joueur, graine, duree] of [['neuf', 11, 3200], ['scripte', 1, 3200]]) test(`155 e : Premier contact entier (${joueur}, graine ${graine}), une image par seconde : le bandeau d'Azur ne couvre ni épingle, ni flocon, ni combat ; une étiquette au plus par combat, et le bandeau reste montré`, () => {
  const r = mesurerEtiquettes(graine, { joueur, duree });
  // (157 g) au moins 250 images : la Lame lit tout le trait, le Scripté gagne la graine 1 au tic 2 580 au lieu de 3 360 (avant : 300)
  assert.ok(r.images >= 250 && r.combats > 0, JSON.stringify({ ...r, detail: undefined }));
  assert.deepEqual(r.azurSur, { epingle: 0, flocon: 0, combat: 0 });
  assert.ok(r.anneauMax <= 1, `${r.anneauMax} étiquettes dans l'anneau de mur`); assert.ok(r.azur >= 0.95 * r.images, `${r.azur} sur ${r.images}`);
});
