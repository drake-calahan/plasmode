// B3 (cahier du J1, § 5.4, § 5.7, § 7.6) : lentilles.js, la toile 2D au-dessus de la toile WebGL. La lentille Flux
// (débit des tronçons épais, reste des gisements révélés, Revenu près du cœur ; les étiquettes qui se chevauchent se
// cachent, toujours celle du plus faible débit) ; les épingles (glyphe de 8 px), les taches floues, la flèche du cœur
// affamé (toujours, sans lentille), les contours des structures ; le cœur (disque de 0,6 cellule, 1 cellule gonflé) et le
// Lobe gras (contour des cellules de lobeDe), que la peau ne reçoit pas. Sous Node : la scène (ce qui se dessine, en px
// de l'écran) et les appels faits à un contexte 2D factice ; l'image elle-même est jugée au banc (J1-19, lot C).
import test from 'node:test';
import assert from 'node:assert/strict';
import { etiquettesFlux, contour, scene, creerLentilles, largeurTexte, TAILLE_TEXTE, HAUTEUR_ETIQUETTE } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { lobeDe, LOBE_MAX } from '../src/interface/vue-ecran.js';
import { disposition } from '../src/interface/hud.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { creerDocument } from './aides/dom.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const lecteur = creerLecteur();
const vueDe = o => lecteur.lire(trameEveil(o));
const camera = () => {
  const c = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(c, 823, 707, disposition(823, 707).marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  return c;
};
const E = 7.07;   // px par cellule au palier × 1 à 823 × 707
const proche = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;
const BASE = { tic: 600, bilan: { S: { revenu: 15, entretien: -2, pertes: 0, echanges: 0, surplus: 13, arrondi: 0, ecart: 0 } },
  coeurs: [{ x: 52, y: 52, tresor: [20, 0, 0], plafond: [60, 0, 0], repu: 1 }] };
const TRONCONS = [
  { x0: 20, y0: 40, x1: 30, y1: 40, debit: 40.4, classe: 2 },   // A : posée
  { x0: 20, y0: 41, x1: 30, y1: 41, debit: 12, classe: 1 },     // B : sous A, plus faible : cachée
  { x0: 62, y0: 52, x1: 74, y1: 52, debit: 30, classe: 2 },     // C : sur le reste de F1, posé avant elle : cachée
  { x0: 40, y0: 60, x1: 44, y1: 60, debit: 5, classe: 1 },      // D : seule : posée
];

test('B3 : la lentille Flux — restes et Revenu d\'abord, puis les tronçons par débit décroissant ; un chevauchement cache le plus faible', () => {
  const v = vueDe({ ...BASE, troncons: TRONCONS }), cam = camera();
  const { posees, cachees } = etiquettesFlux(v, cam);
  assert.deepEqual(posees.map(e => [e.genre, e.texte]), [['gisement', '299 S'], ['gisement', '234 S'], ['revenu', '+ 15 S repu'], ['troncon', '40'], ['troncon', '5']]);
  assert.deepEqual(cachees.map(e => [e.genre, e.texte]), [['troncon', '30'], ['troncon', '12']]);
  // le reste d'un gisement sur son centre ; le débit au milieu du tronçon ; le Revenu sous le cœur, sans le couvrir
  const f1 = versEcran(cam, 68.5, 52.5), a = versEcran(cam, 25.5, 40.5), coeur = versEcran(cam, 52.5, 52.5);
  assert.ok(proche(posees[1].x, f1.x) && proche(posees[1].y, f1.y));
  assert.ok(proche(posees[3].x, a.x) && proche(posees[3].y, a.y));
  const revenu = posees[2];
  assert.ok(proche(revenu.x, coeur.x) && revenu.y - revenu.h / 2 > coeur.y + 0.6 * E, 'le Revenu se pose sous le disque du cœur');
  for (const e of posees) assert.equal(e.h, HAUTEUR_ETIQUETTE);
  // deux étiquettes posées ne se chevauchent pas, hors restes et Revenu, qui se posent d'abord
  const chevauche = (p, q) => Math.abs(p.x - q.x) < (p.l + q.l) / 2 && Math.abs(p.y - q.y) < (p.h + q.h) / 2;
  const troncons = posees.filter(e => e.genre === 'troncon');
  for (const t of troncons) for (const q of posees) if (q !== t) assert.ok(!chevauche(t, q), `${t.texte} et ${q.texte}`);
  for (const c of cachees) assert.ok(posees.some(q => chevauche(c, q) && (q.genre !== 'troncon' || q.debit >= c.debit)), `${c.texte} cachée par plus fort`);
  // sans le cœur repu, pas de « repu » ; rien n'est écrit sur une tache floue
  const w = vueDe({ ...BASE, coeurs: [{ x: 52, y: 52, tresor: [20, 0, 0], plafond: [60, 0, 0] }] });
  assert.equal(etiquettesFlux(w, cam).posees.find(e => e.genre === 'revenu').texte, '+ 15 S');
  assert.ok(etiquettesFlux(w, cam).posees.every(e => e.genre !== 'tache'));
  // la largeur d'une étiquette vient de la mesure donnée (la toile mesure dans le navigateur)
  assert.equal(etiquettesFlux(w, cam, { mesurer: t => 100 + t.length }).posees[0].l, 105);
  assert.equal(largeurTexte('299 S'), 48);
});

test('B3 : contour — les côtés des cellules d\'un ensemble qui touchent le dehors (bord de la maille compris)', () => {
  const v = vueDe({}), W = v.W, i = (x, y) => y * W + x;
  const cle = s => s.map(t => t.join(',')).sort();
  // un carré de 2 × 2 : 8 côtés
  assert.deepEqual(cle(contour(v, [i(10, 10), i(11, 10), i(10, 11), i(11, 11)])), cle([
    [10, 10, 11, 10], [11, 10, 12, 10], [10, 12, 11, 12], [11, 12, 12, 12], [10, 10, 10, 11], [10, 11, 10, 12], [12, 10, 12, 11], [12, 11, 12, 12]]));
  // un L de trois cellules : 8 côtés ; une cellule au coin de la maille : 4
  assert.equal(contour(v, [i(5, 5), i(6, 5), i(5, 6)]).length, 8);
  assert.equal(contour(v, [i(0, 0)]).length, 4);
  assert.deepEqual(contour(v, []), []);
});

test('B3 : la scène — épingles de 8 px et cibles en attente, taches floues, cœur de 0,6 cellule (1 gonflé), Lobe gras, contours', () => {
  const cam = camera();
  const monde = { ...BASE, structures: [{ numero: 7, t: 'tronc', cellules: segment(56, 52, 63, 52) }], epingles: [{ numero: 3, x: 68, y: 52, type: 1 }, { numero: 4, x: 40, y: 80, type: 2 }],
    jetons: { libres: 0, verrous: [{ fin: 640, x: 30, y: 30, type: 2 }] }, corps: [...segment(45, 52, 63, 52), ...segment(52, 45, 52, 59)] };
  let v = vueDe(monde);
  let s = scene(v, { feuille: null, lentille: 0, ruban: null }, cam, { emergences: [] });
  const p3 = versEcran(cam, 68.5, 52.5);
  assert.deepEqual(s.epingles.map(e => [e.type, e.attente, e.r]), [['gisement', false, 8], ['etendue', false, 8], ['etendue', true, 8]]);
  assert.ok(proche(s.epingles[0].x, p3.x) && proche(s.epingles[0].y, p3.y));
  assert.deepEqual(s.taches.map(t => Math.round(t.r / E)), [8, 8, 8]);
  // le cœur : un disque centré sur sa cellule, 0,6 cellule ; gonflé (trésor ≥ plafond) : 1 cellule
  const c = versEcran(cam, 52.5, 52.5);
  assert.equal(s.coeurs.length, 1);
  assert.ok(proche(s.coeurs[0].x, c.x) && proche(s.coeurs[0].y, c.y) && proche(s.coeurs[0].r, 0.6 * E) && !s.coeurs[0].gonfle);
  v = vueDe({ ...monde, coeurs: [{ x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0] }] });
  s = scene(v, { feuille: null, lentille: 0, ruban: null }, cam, { emergences: [] });
  assert.ok(proche(s.coeurs[0].r, E) && s.coeurs[0].gonfle);
  // le Lobe gras : le contour des cellules que rend lobeDe, en px
  const lobe = new Int32Array(LOBE_MAX), n = lobeDe(v, 0, lobe), dans = new Set(lobe.subarray(0, n));
  let cotes = 0;
  for (const k of dans) { const x = k % v.W, y = (k - x) / v.W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!dans.has((y + dy) * v.W + x + dx)) cotes++; }
  assert.ok(n > 5);
  assert.equal(s.lobes.length, cotes);
  const [x0, y0] = s.lobes[0], m = versEcran(cam, 0, 0);
  assert.ok(proche(((x0 - m.x) / E) % 1, 0, 1e-6) || proche(((x0 - m.x) / E) % 1, 1, 1e-6), 'les côtés suivent la grille des cellules');
  assert.ok(Number.isFinite(y0));
  // les contours : la structure d'une première apparition, et celle de la feuille ouverte
  assert.deepEqual(s.contours, []);
  s = scene(v, { feuille: { genre: 'structure', numero: 7, rang: 0 }, lentille: 0, ruban: null }, cam, { emergences: [] });
  assert.deepEqual(s.contours.map(k => [k.numero, k.segments.length, k.choisi, k.emergence]), [[7, 18, true, false]]);
  s = scene(v, { feuille: null, lentille: 0, ruban: null }, cam, { emergences: [{ numero: 7, nom: 'Tronc', x: 59, y: 52, rang: 0 }] });
  assert.deepEqual(s.contours.map(k => [k.numero, k.choisi, k.emergence]), [[7, false, true]]);
});

test('B3 : la flèche du cœur affamé se voit toujours, sans lentille ; le ruban « Appel » suit le doigt et dit s\'il porte', () => {
  const cam = camera();
  let v = vueDe({ ...BASE, coeurs: [{ x: 52, y: 52, tresor: [0, 0, 0], plafond: [60, 0, 0], faim: 3, cible: [68, 52] }] });
  let s = scene(v, { feuille: null, lentille: 0, ruban: null }, cam);
  const a = versEcran(cam, 52.5, 52.5), b = versEcran(cam, 68.5, 52.5);
  // refondu à la décision 172 (c), point 6 : la flèche est un trait brisé aux pixels entiers (un nombre à virgule passé à la toile alloue à chaque
  // image) ; forme d'avant : « proche(s.fleche.x0, a.x) » et les trois autres, à 1e-6 px
  assert.deepEqual([s.fleche.x0, s.fleche.y0, s.fleche.x1, s.fleche.y1], [a.x, a.y, b.x, b.y].map(Math.round));
  // (décision 157 e : le cœur qui marche ne manque de rien, il suit la nourriture ; forme d'avant : « Cœur affamé → flocon »)
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur → flocon' »
  // (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part vers ce qui te nourrit »), ici et plus bas
  assert.equal(s.fleche.texte, 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit');
  assert.equal(s.etiquettes, null, 'sans lentille, aucune étiquette de Flux');
  // une cible hors des flocons révélés : la même étiquette ; pas affamé (faim 2) ou sans cible : pas de flèche
  v = vueDe({ ...BASE, coeurs: [{ x: 52, y: 52, faim: 4, cible: [40, 40] }] });
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur → ce qui te nourrit' »
  assert.equal(scene(v, { lentille: 0 }, cam).fleche.texte, 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit');
  assert.equal(scene(vueDe({ ...BASE, coeurs: [{ x: 52, y: 52, faim: 2, cible: [68, 52] }] }), { lentille: 0 }, cam).fleche, null);
  // affamé sans cible de migration : l'étiquette reste (« toujours visible », § 1.6), sans trait
  const seule = scene(vueDe({ ...BASE, coeurs: [{ x: 52, y: 52, faim: 5 }] }), { lentille: 0 }, cam).fleche;
  // (décision 163 k : ce corps gagne 13 S par pouls, son cœur n'a pas faim ; forme d'avant : « Cœur affamé », ici et au cœur arrivé plus bas)
  assert.ok(seule && seule.texte === 'Ton cœur cherche à manger' && seule.trait === false, 'en route sans cible : l\'étiquette seule');
  // banc (ctr-f-01-fin, j1-19-*-360) : le cœur arrivé au barycentre de ce qu'il absorbe a pour cible sa propre cellule ;
  // la flèche de longueur nulle se cachait sous son disque. (décision 157 e, défaut N4 du second joueur neuf de S1-1) Elle montrait
  // alors le flocon du plus fort débit, où le cœur n'allait pas : aucune flèche ne ment, l'étiquette seule
  const nourri = { ...BASE, gisements: [{ numero: 0, x: 52, y: 52, reste: 0, resteInitial: 299 }, { numero: 1, x: 68, y: 52, reste: 180, resteInitial: 234, debit: 6, tenu: 1 },
    { numero: 2, x: 72, y: 30, reste: 400, resteInitial: 481, debit: 9, tenu: 1 }] };
  let f = scene(vueDe({ ...nourri, coeurs: [{ x: 57, y: 52, faim: 10, cible: [57, 52] }] }), { lentille: 0 }, cam).fleche;
  assert.ok(f && !f.trait && f.texte === 'Ton cœur cherche à manger', 'aucune flèche vers un flocon où il ne va pas');
  // une cible de migration sur un flocon révélé reste la tête de la flèche
  f = scene(vueDe({ ...nourri, coeurs: [{ x: 57, y: 52, faim: 10, cible: [68, 53] }] }), { lentille: 0 }, cam).fleche;
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « const c68 = versEcran(cam, 68.5, 52.5); … 'vers le centre du flocon de la cible' » : elle finit où il va
  const c68 = versEcran(cam, 68.5, 53.5);
  // (de même : au pixel entier ; forme d'avant : « proche(f.x1, c68.x) », à 1e-6 px)
  assert.deepEqual([f.x1, f.y1], [Math.round(c68.x), Math.round(c68.y)], 'jusqu\'à la cellule de la cible');
  // une flèche ne se cache jamais sous le disque du cœur : au moins 3 cellules de long
  f = scene(vueDe({ ...nourri, coeurs: [{ x: 67, y: 52, faim: 10, cible: [68, 52] }] }), { lentille: 0 }, cam).fleche;
  assert.ok(Math.hypot(f.x1 - f.x0, f.y1 - f.y0) >= 3 * E - 1e-6, `longueur ${Math.hypot(f.x1 - f.x0, f.y1 - f.y0)}`);
  // le ruban
  s = scene(v, { lentille: 0, ruban: { x0: 400, y0: 350, x: 500, y: 300, valide: true } }, cam);
  // (refondu, décision 205 c du J3 : le ruban d'un Appel qui irait droit porte les `n` points de son passage, aucun ici. Forme d'avant : { x0, y0, x1, y1, valide, texte })
  // (décision 224 a : le ruban dit de quelle part à quelle part la Lame coupe, `de` et `a` ; un Appel va d'un bout à l'autre ; forme d'avant : le même sans eux)
  assert.deepEqual(s.ruban, { x0: 400, y0: 350, x1: 500, y1: 300, valide: true, de: 0, a: 1, texte: 'Appel', n: 0, xs: [], ys: [] });
  assert.equal(scene(v, { lentille: 0, ruban: { x0: 400, y0: 350, x: 5, y: 5, valide: false } }, cam).ruban.valide, false);
  // avec Flux : les étiquettes
  assert.ok(scene(v, { lentille: 1 }, cam).etiquettes.posees.length > 0);
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur → flocon', 'Ton cœur → ce qui te nourrit' »
  for (const t of ['Ton cœur a faim : il part vers ce qui te nourrit', 'Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit', 'Ton cœur cherche à manger', 'Cœur affamé', 'Appel']) assert.equal(relever(t).length, 0, decrireManques(t, relever(t)));
});

test('B3 : le dessin — la toile suit l\'écran et sa densité, le cœur et les étiquettes au bon endroit, aucun texte sous 14 px', () => {
  const document = creerDocument(), toile = document.createElement('canvas'), cam = camera();
  const lentilles = creerLentilles({ toile, densite: () => 2 });
  const v = vueDe({ ...BASE, troncons: TRONCONS, coeurs: [{ x: 52, y: 52, tresor: [20, 0, 0], plafond: [60, 0, 0], faim: 3, cible: [68, 52] }] });
  lentilles.dessiner(v, { feuille: null, lentille: 0, ruban: null }, cam, { largeur: 823, hauteur: 707 });
  assert.deepEqual([toile.width, toile.height, toile.style.width, toile.style.height], [1646, 1414, '823px', '707px']);
  const appels = toile.getContext('2d').appels;
  const c = versEcran(cam, 52.5, 52.5);
  assert.ok(appels.some(a => a[0] === 'arc' && proche(a[1], c.x) && proche(a[2], c.y) && proche(a[3], 0.6 * E)), 'le disque du cœur');
  assert.ok(appels.some(a => a[0] === 'setTransform' && a[1] === 2 && a[4] === 2));
  const textes = () => appels.filter(a => a[0] === 'fillText').map(a => a[1]);
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur → flocon' »
  // (refondu à la décision 181 (a), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : « a faim » ne se dit que le Trésor vide et le corps sans gain ; forme d'avant : « Ton cœur a faim : il part vers ce qui te nourrit »)
  assert.ok(textes().map(t => t.replaceAll('\u00a0', ' ')).includes('Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit'));
  assert.ok(!textes().includes('299 S'), 'sans lentille, pas de reste');
  appels.length = 0;
  lentilles.dessiner(v, { feuille: null, lentille: 1, ruban: null }, cam, { largeur: 823, hauteur: 707 });
  for (const t of ['299 S', '234 S', '+ 15 S', '40', '5']) assert.ok(textes().includes(t), t);
  for (const t of ['30', '12']) assert.ok(!textes().includes(t), `${t} cachée`);
  const tailles = appels.filter(a => a[0] === '=font').map(a => Number(/(\d+(?:\.\d+)?)px/.exec(a[1])[1]));
  assert.ok(tailles.length > 0 && tailles.every(t => t >= TAILLE_TEXTE), tailles.join(', '));
});

test('B3 : les flocons révélés sont nets (§ 1.2 : « le flocon proche (F1) est net ») — un cœur lumineux et un cercle, plus marqués que les taches', () => {
  // banc (ctr-d-02-depart, j1-19-souris-000-simple) : F1, révélé dès le tic 0, n'était qu'une trace verte de quelques
  // pixels de la peau, moins visible que les taches floues. La surcouche le dessine comme les cibles de la v1.
  const cam = camera();
  const v = vueDe({ ...BASE, gisements: [{ numero: 0, x: 52, y: 52, reste: 0, resteInitial: 299 }, { numero: 1, x: 68, y: 52, reste: 117, resteInitial: 234 }] });
  const s = scene(v, { lentille: 0 }, cam);
  const f1 = versEcran(cam, 68.5, 52.5);
  assert.deepEqual(s.flocons.map(f => [f.numero, f.vide]), [[0, true], [1, false]]);
  const g = s.flocons[1];
  assert.ok(proche(g.x, f1.x) && proche(g.y, f1.y));
  assert.ok(proche(g.r, 2.5 * E), `cercle au bord du flocon (rayon 2 + ½ cellule) : ${g.r}`);
  assert.ok(proche(g.part, 0.5));
  // le dessin : le cercle net du flocon, et son cœur lumineux ; un flocon vide n'a que son cercle, en pointillé
  const document = creerDocument(), toile = document.createElement('canvas');
  creerLentilles({ toile, densite: () => 1 }).dessiner(v, { lentille: 0 }, cam, { largeur: 823, hauteur: 707 });
  const appels = toile.getContext('2d').appels;
  assert.ok(appels.some(a => a[0] === 'arc' && proche(a[1], f1.x) && proche(a[2], f1.y) && proche(a[3], 2.5 * E)), 'le cercle de F1');
  assert.ok(appels.some(a => a[0] === 'arc' && proche(a[1], f1.x) && proche(a[2], f1.y) && a[3] > 2.5 * E), 'le halo de F1');
});

test('B3 : l\'étiquette « Appel » du ruban reste dans l\'écran quand le doigt va au bord', () => {
  const document = creerDocument(), toile = document.createElement('canvas'), cam = camera();
  const v = vueDe(BASE);
  creerLentilles({ toile, densite: () => 1 }).dessiner(v, { lentille: 0, ruban: { x0: 300, y0: 350, x: 2, y: 10, valide: false } }, cam, { largeur: 823, hauteur: 707 });
  const appels = toile.getContext('2d').appels, t = appels.find(a => a[0] === 'fillText' && a[1] === 'Appel');
  assert.ok(t, 'l\'étiquette est dessinée');
  const l = largeurTexte('Appel');
  assert.ok(t[2] - l / 2 >= 0 && t[3] - HAUTEUR_ETIQUETTE / 2 >= 0, `étiquette en (${t[2]}, ${t[3]})`);
});

test('B3 : « Remplacer quelle épingle ? » ouverte — chaque épingle porte le rang de son choix (la plus ancienne : 1)', () => {
  const cam = camera();
  const v = vueDe({ ...BASE, tic: 300, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 68, y: 52, t0: 50 }], jetons: { libres: 0 } });
  assert.deepEqual(scene(v, { lentille: 0 }, cam).marques, [], 'sans question, aucune marque');
  const s = scene(v, { lentille: 0, question: { x: 80, y: 40, typeAppel: 'etendue' } }, cam);
  const p5 = versEcran(cam, 68.5, 52.5), p3 = versEcran(cam, 60.5, 40.5);
  assert.deepEqual(s.marques.map(m => [m.texte, Math.round(m.ax), Math.round(m.ay)]), [['1', Math.round(p5.x), Math.round(p5.y)], ['2', Math.round(p3.x), Math.round(p3.y)]]);
});

// Contrôle final du lot C, arbitrage 2 : les listes de la scène sont réutilisées d'une image à l'autre (une `sortie`
// gardée par la toile), sans changer ce qu'elles disent : mêmes tableaux, mêmes objets, même contenu qu'une scène neuve.
test('B3 : la scène réutilise ses listes (sortie) et rend le même contenu qu\'une scène neuve', () => {
  const cam = camera();
  const monde = { ...BASE, epingles: [{ numero: 3, x: 68, y: 52, type: 1 }], jetons: { libres: 0, verrous: [{ fin: 640, x: 30, y: 30, type: 2 }] }, corps: [...segment(45, 52, 63, 52)] };
  const v = vueDe(monde), etat = { feuille: null, lentille: 0, ruban: null }, sortie = {};
  const a = scene(v, etat, cam, { emergences: [], sortie });
  const listes = ['taches', 'flocons', 'epingles', 'coeurs'].map(k => a[k]), objets = ['taches', 'flocons', 'epingles', 'coeurs'].map(k => a[k][0]);
  const b = scene(v, etat, cam, { emergences: [], sortie });
  assert.equal(b, a, 'la même sortie');
  ['taches', 'flocons', 'epingles', 'coeurs'].forEach((k, n) => { assert.equal(b[k], listes[n], `${k} : même tableau`); assert.equal(b[k][0], objets[n], `${k} : mêmes objets`); });
  assert.deepEqual(JSON.parse(JSON.stringify(b)), JSON.parse(JSON.stringify(scene(v, etat, cam, { emergences: [] }))));
  // une vue avec moins d'épingles : la liste raccourcit
  const c = scene(vueDe({ ...monde, epingles: [], jetons: { libres: 2 } }), etat, cam, { emergences: [], sortie });
  assert.equal(c.epingles.length, 0);
});
