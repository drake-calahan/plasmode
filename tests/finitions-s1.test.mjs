// Sprint S1, finitions de la tranche 1 (décision 154 q.5 et r ; docs/v2/s1/contre-s1-1e.md, n2 et n3) : les bulles du Délié et du
// scalpel évitent les épingles du joueur ; la ligne d'un refus ne couvre pas la plaque d'une menace ; « 5 cellules sur 8 » se lit hors
// de l'anneau de l'Objectif, et ne couvre pas une épingle ; les gardes de La lampe et de la bulle du Délié, sans essai jusque-là.
// Mutations qui doivent faire échouer un essai : chercherPlace sans les épingles ; la bulle du Délié posée sur une épingle ;
// placeRefus sans menaces ; placerRessenti sans anneau ; Z7, Z8, Z9, Z15 et Z27 de contre-s1-1e.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { RAYON_TETE, SOMMET_EPINGLE } from '../src/interface/selection.js';
import { creerHud, disposition, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { distancesCorps } from '../src/interface/vue-ecran.js';
import { politiqueLampe, creerMemoireLampe } from '../src/interface/automates/politique-lampe.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { placeExiste } from './aides/bulles-208.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
const NOTIONS = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir', 'troc'];
const lire = o => F.creerLecteur().lire(trameEveil({ corps: CORPS, epingles: [], jetons: { libres: 3 }, tic: 300, ...o }));
const cam = (l, h, marges) => { const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, l, h, marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 }); return c; };
const coupent = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const suiteDe = graine => () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
const TAILLES = [[1400, 966], [823, 707]];
const DELIE = { id: 'delie', titre: 'Première fois', texte: 'Ce corps délié ne reçoit plus rien de ton cœur. Il meurt de faim si tu ne le relies pas.', ancre: { genre: 'place', place: 'economie' } };

// ---------------------------------------------------------------- n2 : aucune bulle sur une épingle du joueur

test('n2 (contre-s1-1e.md) : la bulle du Délié et celle du scalpel ne couvrent aucune de trois épingles posées au hasard (tête et pointe), ni un panneau, 1 000 tirages par taille', () => {
  for (const [l, h] of TAILLES) {
    const d = disposition(l, h, { j2: true, u1: true }), camera = cam(l, h, d.marges), hasard = suiteDe(7), fautes = { delie: 0, scalpel: 0, panneau: 0 };
    for (let k = 0; k < 1000; k++) {
      const E = [1, 2, 3].map(numero => { const a = 2 * Math.PI * hasard(), r = 47 * Math.sqrt(hasard()); return { numero, x: Math.round(52 + r * Math.cos(a)), y: Math.round(52 + r * Math.sin(a)), t0: 100 }; });
      const vue = lire({ epingles: E }), ax = Math.round(25 + 54 * hasard()), ay = Math.round(25 + 54 * hasard());
      for (const [nom, bulle] of [['delie', DELIE], ['scalpel', { id: `scalpel-${k}`, titre: 'Première fois', texte: 'Le scalpel coupera ici dans 2:51. Un second chemin autour de la pierre te garde relié.', ancre: { genre: 'monde', x: ax, y: ay } }]]) {
        const b = modeleHud({ vue, etat: {}, camera, disposition: d, notions: NOTIONS, bulle }).bulle;
        if (E.some(e => { const q = versEcran(camera, e.x + 0.5, e.y + 0.5); return coupent(b, { x: q.x - RAYON_TETE, y: q.y - SOMMET_EPINGLE, l: 2 * RAYON_TETE, h: SOMMET_EPINGLE }); })) fautes[nom]++;
        for (const n of ['objectif', 'menace', 'economie', 'lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'carnetPage']) if (d.places[n] && coupent(b, d.places[n])) fautes.panneau++;
      }
    }
    assert.deepEqual(fautes, { delie: 0, scalpel: 0, panneau: 0 }, `${l} × ${h}`);
  }
});

// (refondu, décisions 206 d et 208 b 4 : elle est écartée de la ligne du bas, et n'y redescend pas sous les yeux ; forme d'avant : « l'épingle est partie, elle revient sous l'Économie »)
test('n3, Z15 (contre-s1-1e.md) : la bulle du Délié écartée d\'une épingle garde sa place d\'une image à l\'autre tant que cette place reste libre, au lieu de suivre le moindre mouvement de la carte', () => {
  for (const [l, h] of TAILLES) {
    const d = disposition(l, h, { j2: true, u1: true }), camera = cam(l, h, d.marges), image = (x, y) => { const b = modeleHud({ vue: lire({ epingles: [{ numero: 1, x, y, t0: 100 }] }), etat: {}, camera, disposition: d, notions: NOTIONS, bulle: DELIE }, sortie).bulle; return [b.x, b.y]; };
    let sortie = {};
    // deux épingles sous la place d'origine de la bulle, dont l'une l'enverrait seule ailleurs que l'autre
    const libre = modeleHud({ vue: lire({}), etat: {}, camera, disposition: d, notions: NOTIONS, bulle: DELIE }).bulle, sous = [], seule = new Map();
    for (let y = 64; y < 100; y++) for (let x = 4; x < 100; x++) {
      const b = modeleHud({ vue: lire({ epingles: [{ numero: 1, x, y, t0: 100 }] }), etat: {}, camera, disposition: d, notions: NOTIONS, bulle: DELIE }).bulle;
      if (b.x !== libre.x || b.y !== libre.y) { sous.push([x, y]); seule.set(`${x},${y}`, { x: b.x, y: b.y, l: b.l, h: b.h }); }
    }
    assert.ok(sous.length > 1, `${l} × ${h}`);
    const tete = ([x, y]) => { const q = versEcran(camera, x + 0.5, y + 0.5); return { x: q.x - RAYON_TETE - 3, y: q.y - SOMMET_EPINGLE - 3, l: 2 * RAYON_TETE + 6, h: SOMMET_EPINGLE + 7 }; };
    let paires = 0;
    for (const A of sous.filter((_, k) => k % 5 === 0)) for (const B of sous.filter((_, k) => k % 7 === 0)) {
      const a = seule.get(String(A)), b = seule.get(String(B)); if ((a.x === b.x && a.y === b.y) || coupent(a, tete(B))) continue;
      sortie = {}; const une = image(...A); assert.deepEqual(une, [a.x, a.y]);
      paires++; assert.deepEqual(image(...B), une, `${l} × ${h} : ${A} puis ${B}`);
      assert.deepEqual(image(52, 52), une, `${l} × ${h} : l'épingle est partie, elle reste où on la lit`);
      if (paires >= 40) break;
    }
    assert.ok(paires > 0, `${l} × ${h} : ${paires} paires`);
  }
});

// ---------------------------------------------------------------- q.5 : un refus et la plaque d'une menace

test('154 (q.5), vu au Détour : la ligne d\'un refus ne couvre ni la plaque ni le cercle d\'une menace, où qu\'elle soit ; sans menace dessous elle reste à sa place ; elle ne sort pas de l\'écran, et une bulle l\'évite là où elle est', () => {
  for (const [l, h] of TAILLES) {
    const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
    hud.disposer(l, h, { u1: true, j2: true }); const d = ecran.disposer(l, h, { u1: true, j2: true }), camera = cam(l, h, d.marges), sortie = {}, vue = lire({});
    const image = (menaces, bulle = null, datees = []) => {
      const m = modeleHud({ vue, etat: { refus: { commande: 'appeler', raison: 3, tic: 290 } }, camera, disposition: d, notions: NOTIONS, menaces, bulle, datees }, sortie); ecran.image(m, null, null, {}, {});
      const s = role(document.body, 'refus').style; return { b: m.bulle, x: parseFloat(s.left), y: parseFloat(s.top), l: parseFloat(s.width), h: parseFloat(s.height) };
    };
    const seul = image([]); let bouge = 0, serrees = 0; const fautes = [];
    for (let my = 40; my < h - 40; my += 12) for (const mx of [l / 2, l / 2 - 120, l / 2 + 120]) {
      const Z = { x: mx, y: my, l: 196, h: 140 }, r = image([Z], { id: `b-${my}-${mx}`, titre: 'Première fois', texte: 'Le scalpel coupera ici.', ancre: { genre: 'monde', x: 52, y: 20 } });
      if (coupent(r, { x: Z.x - Z.l / 2, y: Z.y - Z.h / 2, l: Z.l, h: Z.h }) || r.y < 4 || r.y + r.h > h) fautes.push([mx, my, r.y]);
      if (coupent(r.b, r)) fautes.push(['bulle', mx, my]);
      // (décision 208 b, 4 : la bulle est en bas, loin de lui) tout le bas pris, elle monte jusqu'au refus, là où il est vraiment
      const bas = { x: 0, y: r.y + r.h + 8 * d.e, l, h: h }, prises = [bas, r, ...['objectif', 'menace', 'economie', 'temps', 'plus', 'moins', 'pouls', 'lame', 'lentille', 'addition', 'tresor', 'alterne'].map(k => d.places[k]).filter(Boolean)];
      if (r.y === seul.y || !placeExiste(d, prises, 270 * d.e, 110 * d.e)) continue;
      const s = image([Z], { id: `s-${my}-${mx}`, titre: 'Première fois', texte: 'Le scalpel coupera ici.', ancre: { genre: 'place', place: 'economie', x: 0, y: 0 } }, [bas]); serrees++; if (coupent(s.b, s)) fautes.push(['bulle, le bas pris', mx, my]);
      if (r.y !== seul.y) bouge++; else assert.ok(!coupent(seul, { x: Z.x - Z.l / 2, y: Z.y - Z.h / 2, l: Z.l, h: Z.h }));
    }
    assert.ok(bouge > 0, `${l} × ${h}`); if (l > h) assert.ok(serrees > 3, `${l} × ${h} : ${serrees}`); assert.deepEqual(fautes, [], `${l} × ${h}`);
    assert.equal(image([]).y, seul.y, 'elle revient');
  }
});

// ---------------------------------------------------------------- q.5 : « 5 cellules sur 8 » et l'anneau de l'Objectif

test('154 (q.5), vu au Détour : le mot de service d\'une épingle posée dans l\'anneau de l\'Objectif se lit hors de l\'anneau, sans couvrir une épingle ; hors de l\'anneau, sa place ne change pas', () => {
  const service = (x, y, texte) => ({ numero: 1, x0: x + 8, y0: y, x1: x, y1: y, etat: 'plein', dabord: false, texte, use: null });
  const modele = services => ({ services, ondes: [], usees: [], sites: [], ruptures: [], coeurs: [], tombes: [] }), camera = { largeurEcran: 1400, hauteurEcran: 966, echelle: 8 }, versEcranFixe = (x, y) => ({ x: 8 * x, y: 8 * y });
  const poser = (services, anneau, fortes = []) => placerRessenti(modele(services), camera, versEcranFixe, { mesurer: t => 8 * t.length + 10, fortes, anneau });
  const anneau = { x: 800, y: 480, r: 40 }, plaque = { x: 800, y: 537, l: 240, h: 22 };
  const loinDe = o => Math.hypot(Math.max(0, Math.abs(o.x - anneau.x) - o.l / 2), Math.max(0, Math.abs(o.y - anneau.y) - o.h / 2));
  for (const [x, y] of [[100, 60], [98, 60], [103, 61], [100, 57], [101, 63]]) for (const voisine of [null, [101, 53], [94, 60], [106, 60]]) for (const mot of ['5 cellules sur 8', '1 · d\'abord · 5 cellules sur 8']) {   // (157 k, l) le plus long mot de service ; avant : « 5 sur 8 »
    const L = [service(x, y, mot)]; if (voisine) L.push({ ...service(...voisine, null), numero: 2 });
    const E = poser(L, anneau, [plaque]).etiquettes; assert.equal(E.length, 1, `${x},${y} ${voisine}`);
    const e = E[0]; assert.ok(loinDe(e) >= anneau.r, `${x},${y} ${voisine} : ${loinDe(e)} px du centre`); assert.ok(loinDe(e) < anneau.r + 60, 'près de lui');
    for (const s of L) assert.ok(!coupent({ x: e.x - e.l / 2, y: e.y - e.h / 2, l: e.l, h: e.h }, { x: 8 * s.x1 - RAYON_TETE, y: 8 * s.y1 - SOMMET_EPINGLE, l: 2 * RAYON_TETE, h: SOMMET_EPINGLE }), `${x},${y} ${voisine} : sur une épingle`);
  }
  assert.deepEqual(poser([service(60, 60, '5 cellules sur 8')], anneau).etiquettes, poser([service(60, 60, '5 cellules sur 8')], null).etiquettes);
});

test('154 (q.5) : à la toile, l\'anneau dessiné de l\'Objectif est celui que le mot de service évite, et « 5 cellules sur 8 » s\'y lit dehors', () => {
  const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = 1; l[F.OR_DABORD] = 0; l[F.OR_SERVIE] = 1; l[F.OR_TENUES] = 5; l[F.OR_SANS_PROGRES] = 0; l[F.OR_SEUIL] = 8;
  const vue = lire({ gisements: [{ numero: 1, x: 68, y: 60, reste: 234, resteInitial: 234 }], objectif: { id: 1, progres: 0, cible: 2, gisement: 1 }, epingles: [{ numero: 1, x: 68, y: 60, t0: 100, type: 'gisement' }], s1: { ordres: [l] } });
  const ressenti = creerRessenti(); ressenti.trame(vue);
  const s = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 }).dessiner(vue, { lentille: 0 }, cam(1400, 966), { largeur: 1400, hauteur: 966, u1: true, j2: {}, ressenti: ressenti.modele });
  assert.ok(s.objectif, 'un anneau'); const e = s.ressenti.etiquettes.find(o => o.texte === '5 cellules sur 8'); assert.ok(e, JSON.stringify(s.ressenti));
  assert.ok(Math.hypot(Math.max(0, Math.abs(e.x - s.objectif.x) - e.l / 2), Math.max(0, Math.abs(e.y - s.objectif.y) - e.h / 2)) >= s.objectif.r, JSON.stringify([e, s.objectif]));
});

// ---------------------------------------------------------------- n3 : les gardes de La lampe

const W = 60, N = W * W, D = 5;
const lecteur = F.creerLecteur();
const TACHES = [{ numero: 1, cx: 20, cy: 30, classe: 'moyenne' }, { numero: 3, cx: 30, cy: 52, classe: 'riche' }, { numero: 5, cx: 44, cy: 18, classe: 'petite' }];
const ordre = (type, servie) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[F.OR_ORDRE] = type; l[F.OR_DABORD] = 0; l[F.OR_SERVIE] = servie; l[3] = 0; l[F.OR_SANS_PROGRES] = 0; l[F.OR_RESTE] = 300; l[15] = 0; return l; };
function lampe(memoire, d) {
  const proprio = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const x = i % W, y = (i - x) / W; if (x === 0 || y === 0 || x === W - 1 || y === W - 1) proprio[i] = 255; else if ((x - 30) ** 2 + (y - 30) ** 2 <= 4) proprio[i] = 1; }
  const vue = lecteur.lire(fabriquerTrame({ W, H: W, proprio, taches: TACHES, jetons: { libres: 1 }, ...d })), sortie = [];
  politiqueLampe(vue, distancesCorps(vue, new Int32Array(N)), sortie, memoire);
  return sortie.map(c => ({ ...c }));
}
const REPU = [{ x: 30, y: 30, tresor: [12], repu: 1 }];
// une lampe annoncée par secteurs loin de tout : l'étape 4 passe, rien n'est rappelé ; la cible reste la tache riche (30, 52)
const SECTEURS = { j2: { annonces: [[2, 1799, 3599, 4199, 0, 30, 30, 0, -1, -1, -1, 0]] } };

test('n3, Z7 et Z27 (contre-s1-1e.md) : à La lampe, étape 5, la Poussée du cœur repu va à une épingle qui avance, jamais à celle « en attente » ; si aucune n\'avance, elle n\'est pas perdue et part dès qu\'une avance', () => {
  const E = [{ numero: 1, x: 20, y: 30, type: 2 }, { numero: 2, x: 30, y: 52, type: 2 }], neuve = () => { const m = creerMemoireLampe(); lampe(m, { tic: 0 }); lampe(m, { tic: 1799, epingles: E, ...SECTEURS }); assert.ok(m.etape4); return m; };
  const jouer = (m, tic, a, b) => lampe(m, { tic, epingles: E, coeurs: REPU, s1: { ordres: [ordre(2, a), ordre(2, b)] }, ...SECTEURS }).filter(c => c.type === 'pousser').map(c => c.epingle);
  assert.deepEqual(jouer(neuve(), 1859, 3, 2), [2], 'les deux avancent : la plus proche de la tache riche');
  assert.deepEqual(jouer(neuve(), 1859, 3, 0), [1], 'celle de la tache riche est en attente');
  const m = neuve();
  assert.deepEqual(jouer(m, 1859, 0, 0), [], 'aucune n\'avance'); assert.deepEqual(jouer(m, 1919, 0, 1), [2], 'elle part dès qu\'une avance'); assert.deepEqual(jouer(m, 1979, 1, 1), [], 'une seule fois');
});

// une lampe qui brûle un disque de centre (30, 45) et de rayon D : attente (30, 38), au-delà (30, 52)
const DISQUE = { j2: { annonces: [[2, 1799, 2099, 2399, D, 30, 45, 0, 0, -1, -1, 0]] } };

test('n3, Z8 (contre-s1-1e.md) : à La lampe, étape 0, l\'épingle d\'attente que le doigt a posée à côté est rappelée quand la lampe s\'éteint ; à plus de 3 cellules, elle reste', () => {
  for (const [x, y, rappelee] of [[30, 38, true], [28, 37, true], [32, 40, true], [36, 38, false]]) {
    const m = creerMemoireLampe(), E = { epingles: [{ numero: 4, x, y, type: 2 }], ...DISQUE }; lampe(m, { tic: 0 }); lampe(m, { tic: 1799, ...DISQUE });
    assert.deepEqual([m.attente, m.finLampe], [{ x: 30, y: 38 }, 2399]);
    assert.ok(!lampe(m, { tic: 2339, ...E }).some(c => c.type === 'rappeler'), 'elle brûle');
    assert.equal(lampe(m, { tic: 2399, ...E }).some(c => c.type === 'rappeler' && c.epingle === 4), rappelee, `(${x}, ${y})`);
  }
});

test('n3, Z9 (contre-s1-1e.md) : à La lampe, le garde-manger ne prend pas le jeton de l\'épingle d\'attente posée à côté par le doigt : il rappelle l\'autre', () => {
  for (const [x, y] of [[30, 38], [28, 37], [32, 39]]) {
    const m = creerMemoireLampe(); lampe(m, { tic: 0 }); lampe(m, { tic: 1799, ...DISQUE });
    const l = lampe(m, { tic: 1859, ...DISQUE, epingles: [{ numero: 4, x, y, type: 2, t0: 10 }, { numero: 6, x: 12, y: 12, type: 2, t0: 900 }], jetons: { libres: 0 }, gisements: [{ numero: 8, x: 20, y: 36, reste: 900 }] });
    assert.deepEqual(l.slice(0, 2), [{ type: 'rappeler', epingle: 6 }, { type: 'appeler', x: 20, y: 36, typeAppel: 'gisement' }], `(${x}, ${y}) ${JSON.stringify(l)}`);
  }
});
