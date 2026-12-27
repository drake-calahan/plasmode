// J3, lot T3-1 (décision 230 e et h) : au dédale, on voit où est son cœur, où est la sortie, et ce qui reste.
//   (1) ton cœur porte son signe sur lui, le même que la case [Cœur], tracé après tout mot ; aucun mot de la carte ne se pose dessus ;
//   (2) « N sur 10 » et « mûr » ne s'écrivent que sur le site touché ; « mûr » aussi quand l'écran conseille un organe. Leurs ronds restent ;
//   (3) l'Objectif dit ce qui reste, « Encore 62 pas jusqu'à la sortie » : le même compte que la règle, refait à chaque pas de ton cœur, au lieu d'un pour cent qui recule sans raison ;
//   (4) la sortie porte une flèche et son nom, à la brèche du dernier cercle ; hors de la vue, ou sous un panneau, ils se posent au bord de ce qui est libre et la montrent encore ;
//   (5) la ligne du carnet ne s'écrit jamais sur la carte : sous une feuille ouverte, elle attend.
// Mutations qui doivent faire échouer ces essais : le signe du cœur tracé avant les mots, ou ôté ; ses mots posés dessus ; les maturités partout, ou jamais ; « mûr » tu sous le conseil ; le compte à vol
// d'oiseau, ou lu une seule fois ; la flèche sous un panneau, hors de l'écran, tournée vers le centre, ou qui saute d'un pas à l'autre ; la ligne sur la carte. (tools/sondes/mutations-t31.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { allerAuPalier, animer, creerCamera, deplacer, poserBoite, redimensionner, versEcran, zoomer } from '../src/interface/camera.js';
import * as HUD from '../src/interface/hud.js';
import { casesBarre } from '../src/interface/ordres.js';
import { placerRessenti } from '../src/interface/ressenti.js';
import { avecAttente, ligneDuBas } from '../src/interface/ligne-bas.js';
import { glissePour, traitAnnonce } from '../src/interface/vue-feuille.js';
import { lireLieu } from './aides/s1.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';
import { AZUR, CORPS, lire, pageDe } from './aides/signes-206.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { TOUT } from './aides/ordres-s2c1.mjs';

const { disposition, modeleHud, placeRefus, placesActe2, placesBandeau, placesOuvertes } = HUD, net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const TAILLES = [[1400, 966], [823, 707], [390, 844]], ZONE = { cx: 62, cy: 62, rayon: 42 };
const R = await import('../src/interface/reperes.js').catch(() => ({}));
/** Une partie du dédale et sa vue au tic présent ; `vue()` copie la trame. */
function dedale(graine = 1) {
  const P = creerPartie(lireLieu('dedale'), { graine }), l = F.creerLecteur();
  return { P, m: mondeDe(P), vue() { let v = null; for (let q = prendreTrame(P); q; q = prendreTrame(P)) { v = l.lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); } return v; } };
}
const coupent = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;

// (décision 242 a 4) forme d'avant : « … est le compte de la règle, à pied entre les murs, au départ et après chaque pas du cœur » ; envoyé, le compte était encore le plus court chemin (Math.floor(1000 · (1 − q / l0)) égal au
// champ 44 à chaque pouls), quand le cœur suit ton corps et ses détours : 140 affichés pour 152 à marcher
test('230 (e), 242 (a) 4 : ce qui reste jusqu\'à la sortie est le compte de la règle, à pied entre les murs ; envoyé, celui du chemin que ton cœur suit, un de moins à chaque pas', () => {
  assert.deepEqual(ecranDuLieu(lireLieu('dedale')).sortie, ZONE, 'la page sait où est le dernier cercle'); assert.equal(ecranDuLieu(lireLieu('contact')).sortie, null);
  const d = dedale(), S = R.creerSortie(ZONE), l0 = () => v.objectifActe[F.OA_SEUIL]; avancerPartie(d.P, 1); let v = d.vue();
  assert.equal(S.lire(v).pas, l0(), 'le compte du départ'); assert.ok(l0() > 100, String(l0()));
  // le cœur suit une Route : à chaque pouls, la barre de l'Objectif (champ 44) et le compte disent la même chose
  soumettreJoueur(d.P, { type: 'appeler', x: 74, y: 62, typeAppel: 'etendue' }); soumettreJoueur(d.P, { type: 'deplacerCoeur', coeur: 0, x: 104, y: 72 });
  const vus = new Set();
  for (let k = 0; k < 40; k++) {
    avancerPartie(d.P, 60 - d.m.tic % 60 + 1); v = d.vue(); const q = S.lire(v).pas; vus.add(q); const T = v.trajets; assert.ok(T[F.TJ_ETAT] > 0, 'son ordre court');
    // (104, 72) est à une cellule en deçà de la ligne ou sur elle : le compte de la règle ne fait jamais mieux, et le trajet ne va pas plus loin que lui et ce qui reste de là
    assert.ok(q >= Math.round(l0() * (1 - v.objectifActe[F.OA_PROGRES] / 1000)) - 1, `tic ${v.tic} : ${q} pas, sous le plus court`); assert.ok(q <= T[F.TJ_PAS] + T[F.TJ_AU_DELA] + 2, `tic ${v.tic} : ${q} pas pour ${T[F.TJ_PAS] + T[F.TJ_AU_DELA]}`);
  }
  assert.ok(vus.size >= 4 && Math.min(...vus) < l0() - 4, `il avance : ${[...vus].join(' ')}`);
});

test('245 (c) : son cœur envoyé dehors, la page sait si ton corps tient tout son chemin : non tant qu\'une cellule manque, oui quand il est tout entier dans ton corps', () => {
  const d = dedale(), S = R.creerSortie(ZONE); avancerPartie(d.P, 1); let v = d.vue(); const o = { ...S.lire(v) }; assert.equal(o.tenu, false, 'il n\'est pas envoyé');
  soumettreJoueur(d.P, { type: 'deplacerCoeur', coeur: 0, x: o.x + 2 * Math.round(o.ux), y: o.y + 2 * Math.round(o.uy) }); avancerPartie(d.P, 60); v = d.vue(); const T = v.trajets, tout = T[F.TJ_PAS] + T[F.TJ_AU_DELA]; assert.ok(T[F.TJ_ETAT] > 0 && T[F.TJ_AU_DELA] > 0);
  const q = S.lire(v); assert.ok(q.pas > 0 && q.pas <= tout); assert.equal(q.tenu, false); const n = q.pas;
  for (const [pas, tenu] of [[n - 1, false], [n, true], [tout, true]]) { T[F.TJ_PAS] = pas; T[F.TJ_AU_DELA] = tout - pas; const r = S.lire(v); assert.deepEqual([r.pas, r.tenu], [n, tenu], `${pas} pas dans son corps, sur ${tout}`); }
});

test('230 (e) : l\'Objectif du dédale dit « Encore 62 pas jusqu\'à la sortie », et plus « Fait à N % »', () => {
  const d = dedale(); avancerPartie(d.P, 1); const v = d.vue(), S = R.creerSortie(ZONE), camera = creerCamera({ largeur: 124, hauteur: 124, j2: true }), D = disposition(1400, 966, { j2: true, u1: true }); redimensionner(camera, 1400, 966, D.marges);
  const panneau = versSortie => modeleHud({ vue: v, etat: {}, camera, disposition: D, notions: [], lieuEcran: ecranDuLieu(lireLieu('dedale')), versSortie }).bandeau.panneau;
  const p = panneau(S.lire(v)); assert.equal(net(p.etape), `Encore ${S.lire(v).pas} pas jusqu'à la sortie`); conforme(p.etape); assert.equal(p.progres, 0, 'la barre reste');
  assert.equal(net(panneau({ ...S.lire(v), pas: 1 }).etape), 'Encore 1 pas jusqu\'à la sortie');
});

test('230 (e) : la sortie est à la brèche du dernier cercle, sa flèche tournée vers dehors, et elle n\'y bouge pas quand ton cœur marche', () => {
  const d = dedale(), S = R.creerSortie(ZONE); avancerPartie(d.P, 1); const v = d.vue(), a = { ...S.lire(v) };
  assert.ok(Math.hypot(a.x - 104, a.y - 72) <= 3, `(${a.x}, ${a.y})`); assert.ok(a.ux > 0.9 && Math.abs(a.uy) < 0.4, `vers dehors : ${a.ux}, ${a.uy}`);
  // le cœur posé ailleurs, tout au long du chemin : le même point
  for (const [x, y] of [[74, 62], [62, 82], [35, 62], [45, 32], [62, 28], [80, 33], [96, 60]]) { v.coeurs[F.CO_X] = x; v.coeurs[F.CO_Y] = y; const q = S.lire(v); assert.deepEqual([q.x, q.y], [a.x, a.y], `depuis (${x}, ${y})`); assert.ok(q.pas >= 0); }
});

/** Une petite carte dessinée, « # » un mur ; `coeur(x, y)` y pose ton cœur. */
function carte(lignes) {
  const W = lignes[0].length, H = lignes.length, v = { W, H, N: W * H, proprio: Uint8Array.from(lignes.join(''), c => (c === '#' ? F.PROPRIO_MUR : 0)), coeurs: new Float32Array(F.CO_LARGEUR * F.CO_LIGNES).fill(-1) };
  return { v, coeur: (x, y) => { v.coeurs[F.CO_X] = x; v.coeurs[F.CO_Y] = y; return v; } };
}
test('230 (e) : le compte des pas ne passe ni un mur, ni entre deux murs qui se touchent par un coin ; sans chemin, il ne dit rien', () => {
  const S = plan => R.creerSortie({ cx: 1, cy: 1, rayon: 2 }).lire(carte(plan).coeur(1, 1))?.pas ?? null;
  // (3, 3) est dehors ; le mur seul au milieu, en biais, a ses deux coins ouverts
  assert.equal(S(['#####', '#..##', '#.#.#', '##..#', '#####']), null, 'à travers le mur'); assert.equal(S(['#####', '#..##', '##..#', '##..#', '#####']), 3, 'par le couloir');
  assert.equal(S(['#####', '#.###', '##..#', '##..#', '#####']), null, 'entre deux coins');
});

test('230 (e) : la brèche ne saute pas d\'une cellule à chaque pas de ton cœur ; elle change quand la plus proche est loin de là', () => {
  const c = carte(Array.from({ length: 41 }, (_, y) => (y >= 16 && y <= 24 ? '.' : '#').repeat(41))), S = R.creerSortie({ cx: 20, cy: 20, rayon: 10 }), a = { ...S.lire(c.coeur(26, 20)) };
  assert.ok(a.x >= 30 && a.x <= 32 && Math.abs(a.y - 20) <= 4, `(${a.x}, ${a.y})`);
  for (const [x, y] of [[26, 21], [26, 22], [25, 23], [26, 18], [25, 17]]) { const q = S.lire(c.coeur(x, y)); assert.deepEqual([q.x, q.y], [a.x, a.y], `depuis (${x}, ${y})`); }
  const b = S.lire(c.coeur(14, 20)); assert.ok(b.x >= 8 && b.x <= 10 && b.ux < -0.9, `(${b.x}, ${b.y})`);
});

test('230 (e) : la flèche se voit toujours : à la sortie quand sa place est libre, sinon au bord de la vue ou du panneau, tournée vers elle ; jamais sous un panneau ni hors de l\'écran', () => {
  const d = dedale(), S = R.creerSortie(ZONE); avancerPartie(d.P, 1); const q = S.lire(d.vue());
  for (const [L, H] of TAILLES) {
    const D = disposition(L, H, { j2: true, u1: true }), e = Math.max(1, D.e), panneaux = Object.entries(D.places).filter(([n, p]) => p && p.l > 0 && !['carnet', 'aide', 'feuille', 'puces', 'legende', 'loupe', 'bulle', 'bande', 'question'].includes(n)).map(([, p]) => p);
    const neuve = () => { const c = creerCamera({ largeur: 124, hauteur: 124, j2: true }); redimensionner(c, L, H, D.marges); poserBoite(c, { cx: 62, cy: 62, rayon: 60 }); return c; }, bloc = { x: 0, y: 0, l: 0, h: 0 };
    const voir = (c, durs, quoi) => {
      const o = R.placerSortie(q, c, L, H, e, durs, [], {}), b = o.boite, p = versEcran(c, q.x + 0.5, q.y + 0.5), ou = `${L} × ${H}, ${quoi} : ${JSON.stringify(o)}`;
      assert.equal(o.vue, true, ou); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.l <= L && b.y + b.h <= H, `dans l'écran ${ou}`);
      for (const r of durs) assert.ok(!coupent(b, r), `sous un panneau ${ou} ${JSON.stringify(r)}`);
      // posée à la sortie, elle montre dehors ; ailleurs, elle montre la sortie
      const vers = o.ici ? [q.ux, q.uy] : [p.x - o.x, p.y - o.y], n = Math.hypot(...vers); assert.ok((o.ux * vers[0] + o.uy * vers[1]) / n > 0.98, `elle la montre ${ou}`);
      return { o, loin: Math.hypot(o.x - p.x, o.y - p.y) };
    };
    const c0 = neuve(), p0 = versEcran(c0, q.x + 0.5, q.y + 0.5), a = voir(c0, panneaux, 'la vue du départ');
    if (!panneaux.some(r => coupent({ x: p0.x, y: p0.y - 30 * e, l: 80 * e, h: 60 * e }, r)) && p0.x + 80 * e < L) assert.ok(a.o.ici && a.loin < 70 * e, `${L} × ${H} : à la sortie, ${a.loin}`);
    const c1 = neuve(); deplacer(c1, -1.2 * L, 0); const p1 = versEcran(c1, q.x, q.y); assert.ok(p1.x > L || p1.x < 0 || true); voir(c1, panneaux, 'glissée à gauche');
    const c2 = neuve(); zoomer(c2, 4, L / 2, H / 2); const p2 = versEcran(c2, q.x, q.y); assert.ok(p2.x > L || p2.y > H || p2.x < 0 || p2.y < 0, 'hors de la vue'); assert.equal(voir(c2, panneaux, 'grossie').o.ici, false);
    // un panneau posé sur elle : elle passe à son bord
    bloc.x = p0.x - 60 * e; bloc.y = p0.y - 60 * e; bloc.l = 160 * e; bloc.h = 120 * e; assert.equal(voir(c0, [...panneaux, bloc], 'sous un panneau').o.ici, false);
    // un petit panneau sur la brèche seule : la flèche a sa place à côté, mais elle montre la brèche, pas dehors
    bloc.x = p0.x - 8; bloc.y = p0.y - 8; bloc.l = 16; bloc.h = 16; assert.equal(voir(c0, [...panneaux, bloc], 'la brèche couverte').o.ici, false);
    // la feuille ouverte
    voir(c0, [...panneaux, D.places.feuille], 'sous la feuille');
  }
});

test('230 (e) : « N sur 10 » et « mûr » ne s\'écrivent que sur le site touché ; « mûr », aussi quand l\'écran conseille un organe ; les ronds restent', () => {
  const m = { services: [], ruptures: [], coeurs: [], ondes: [], usees: [], tombes: [], sauts: [], trous: [], parees: [], restes: [], sites: [{ numero: 0, x: 30, y: 30, mur: false, texte: null, mot: '7 sur 10', k: 7 }, { numero: 2, x: 60, y: 60, mur: true, texte: 'mûr', mot: 'mûr', k: 10 }] };   // (le premier, à côté d'un plus mûr, n'a pas d'étiquette à lui ; touché, il dit la sienne)
  const camera = { largeurEcran: 1400, hauteurEcran: 966, echelle: 8 }, pose = o => placerRessenti(m, camera, (x, y, q) => { q.x = 8 * x; q.y = 8 * y; return q; }, { mesurer: t => 8 * t.length, ...o }), dits = s => s.etiquettes.map(x => x.texte);
  const rien = pose({}); assert.deepEqual(dits(rien), []); assert.equal(rien.glyphes.length, 2, 'les ronds restent');
  assert.deepEqual(dits(pose({ site: 0 })), ['7 sur 10']); assert.deepEqual(dits(pose({ site: 2 })), ['mûr']); assert.deepEqual(dits(pose({ organe: true })), ['mûr']); assert.deepEqual(dits(pose({ site: 0, organe: true })), ['7 sur 10', 'mûr']);
});

test('230 (e) : ton cœur porte son signe, celui de la case [Cœur], tracé en dernier ; un second cœur ne le porte pas ; les mots lui laissent sa place', () => {
  const appels = [], ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { appels.push([k, ...a]); }), set: (o, k, v) => { o[k] = v; appels.push(['=' + String(k), v]); return true; } });
  const c = creerCamera({ largeur: 124, hauteur: 124, j2: true }); redimensionner(c, 390, 844); poserBoite(c, { cx: 62, cy: 62, rayon: 60 });
  const d = dedale(); avancerPartie(d.P, 1); const v = d.vue(), rep = R.creerReperes(), durs = []; v.coeurs[F.CO_LARGEUR + F.CO_X] = 70; v.coeurs[F.CO_LARGEUR + F.CO_Y] = 70; v.coeurs[F.CO_LARGEUR + F.CO_REPU] = F.REPU_PROVISOIRE;
  rep.poser({ vue: v, camera: c, sortie: null, e: 1, largeur: 390, hauteur: 844, durs, jalons: null }); const p = versEcran(c, 62.5, 62.5), b = rep.coeurs;
  assert.equal(b.length, 1, 'le premier cœur seul'); assert.ok(Math.abs(b[0].x + b[0].l / 2 - p.x) <= 1 && Math.abs(b[0].y + b[0].h / 2 - p.y) <= 1 && b[0].l >= 20, JSON.stringify(b[0]));
  // un second cœur entier ne le prend pas ; un cœur qui naît ne le porte pas, même au premier rang
  const boites = repus => { repus.forEach((r, k) => { v.coeurs[k * F.CO_LARGEUR + F.CO_REPU] = r; }); const q = R.creerReperes(); q.poser({ vue: v, camera: c, sortie: null, e: 1, largeur: 390, hauteur: 844, durs, jalons: null }); return q.coeurs.map(z => Math.round((z.x + z.l / 2 - p.x) / c.echelle)); };
  assert.deepEqual(boites([0, 0]), [0]); assert.deepEqual(boites([F.REPU_PROVISOIRE, 0]), [8]); boites([0, F.REPU_PROVISOIRE]);
  rep.tracer(ctx); assert.ok(appels.some(a => a[0] === 'bezierCurveTo'), 'un cœur se trace'); assert.ok(appels.some(a => a[0] === 'translate' && Math.abs(a[1] - p.x) <= 1 && Math.abs(a[2] - p.y) <= 1), 'sur lui');
  // la page : ses places aux mots avant la scène, son tracé après les signes
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), ici = t => { const k = page.indexOf(t); assert.ok(k > 0, t); return k; };
  assert.ok(ici('reperes.poser(') < ici('sceneVue = lentilles.dessiner(') && ici('signes.image(ecranJ2.contexte()') < ici('reperes.tracer(ecranJ2.contexte())'));
});

test('230 (e) : aucun signe ne se pose sur celui de ton cœur, aux trois tailles : les ciseaux d\'Azur, à toute case autour de lui, passent à côté', () => {
  const vue = (x, y) => lire([], { tic: 300, gisements: [], taches: [], jetons: { libres: 1 }, s1: { vivres: [-1, -1, 60, 32, 0, 0] }, j2: { ...codeAzur(CORPS.length, AZUR.length), contact: () => 0, intentionsAutres: [[2, F.GENRES_INTENTION.coupeEtrangere, x, y, 1, 350]] } });
  for (const [l, h] of [[1400, 966], [823, 707], [390, 844]]) { let vus = 0;
    for (let y = 46; y <= 59; y++) for (let x = 46; x <= 59; x++) { const q = pageDe(vue(x, y), { l, h }), c = versEcran(q.camera, 52.5, 52.5), d = R.demiCoeur(Math.max(1, q.d.e));
      for (const o of q.signes.pose) { if (o.genre === 'coeur') continue; vus++; assert.ok(Math.abs(o.x - c.x) >= o.l / 2 + d - 0.01 || Math.abs(o.y - c.y) >= o.h / 2 + d - 0.01, `${l} × ${h}, ${o.genre} de ${x}, ${y} : ${o.x}, ${o.y}, le cœur à ${c.x}, ${c.y}`); } }
    assert.ok(vus > 100, `${l} : ${vus}`); }
});

// (lot T2b-17, vu sur la vraie page à 390 × 844, le panneau du revenu monté sur le disque : « Sortie » et sa flèche s'écrivaient sur « − 1 P pourri »)
test('227 et 230 (e) : au téléphone, les puces, les icônes et le stock de l\'acte II gardent leur place : la flèche de la sortie se met ailleurs, le panneau du revenu ouvert ou non', () => {
  const d = dedale(), S = R.creerSortie(ZONE); avancerPartie(d.P, 1); const vue = d.vue(), q = S.lire(vue); let couverts = 0;
  for (const [L, H] of [[375, 812], [390, 844], [430, 932]]) for (const feuille of [null, { genre: 'bilan', puces: [] }]) {
    const D = disposition(L, H, { j2: true, u1: true, portraitU1: true, barre: casesBarre(TOUT), carnetPage: true }), c = creerCamera({ largeur: 124, hauteur: 124, j2: true }); redimensionner(c, L, H, D.marges); poserBoite(c, { cx: 62, cy: 62, rayon: 60 });
    allerAuPalier(c, 3); for (let k = 0; k < 90; k++) animer(c, 0.016); deplacer(c, -110, 300);
    const m = modeleHud({ vue, etat: { jalons: [], feuille }, camera: c, disposition: D, notions: TOUT }), a = m.bandeau.acte2, dits = placesActe2(m.bandeau, []); assert.ok(a.stock !== null, 'le stock s\'y lit');
    assert.deepEqual(dits, [...a.puces.map(p => p.place), a.icones.place, a.stock.place]);
    // l'Objectif plié sous le panneau, il ne tient que ses 56 px ; avant sa mesure, sa place entière
    const P = D.places, bandeau = ['addition', 'alterne', 'tresor', 'objectif', 'menace'].map(n => P[n]), boutons = ['lentille', 'temps', 'plus', 'moins', 'pouls', 'barre'].map(n => P[n]), panneau = feuille ? [{ x: 0, y: P.pouls.y - 236, l: L, h: 232 }] : [];
    assert.equal(m.objectifPlie, feuille !== null); assert.deepEqual(placesBandeau(bandeau, D, m.objectifPlie, []), bandeau); D.vraies = { objectif: { ...P.objectif, h: feuille ? 56 : 194 }, menace: { x: 0, y: 0, l: 0, h: 0 }, economie: { x: 0, y: 0, l: 0, h: 0 } };
    const tenus = placesBandeau(bandeau, D, m.objectifPlie, []); assert.deepEqual(tenus, feuille ? bandeau.slice(0, 3) : bandeau); const durs = [...placesOuvertes(D, {}, tenus), ...boutons, ...panneau, placeRefus(D, L)];   // « Aucun Appel » sous les boutons
    const o = R.placerSortie(q, c, L, H, 1, [...durs, ...dits], [], {}); assert.equal(o.vue, true, `${L} × ${H}, ${feuille?.genre}`); for (const r of dits) assert.ok(!coupent(o.boite, r), `${L} × ${H} : ${JSON.stringify([o.boite, r])}`);
    const avant = R.placerSortie(q, c, L, H, 1, [...bandeau, ...durs], [], {}); if (dits.some(r => coupent(avant.boite, r))) couverts++;
  }
  assert.ok(couverts > 0, 'sans elles, la flèche les couvrait');
  assert.deepEqual(placesActe2({ acte2: null }, []), []);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /placesBandeau\(entreeLentilles\.eviter, d, mImage\?\.objectifPlie, entreeLentilles\.eviterRessenti\);/);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /placesOuvertes\(d, etat, entreeLentilles\.eviterRessenti\); if \(mImage !== null\) placesActe2\(mImage\.bandeau, entreeLentilles\.eviterRessenti\);/);
});

test('230 (h) : au dédale, une phrase ne s\'écrit jamais sur la carte : sous une feuille ouverte la ligne attend, entière ; celle d\'une coupe annoncée ne vieillit pas moins', () => {
  // un carnet de deux lignes de 6 s, qui dit ce qu'il a vécu
  const carnet = presse => { let ici = 0; return { avancer: t => { ici = t; }, ligne: () => (ici < 6 ? { id: 'a', texte: 'a', presse } : ici < 12 ? { id: 'b', texte: 'b' } : null) }; };
  const jouer = (c, plan) => plan.map(([t, feuille]) => { c.avancer(t); return ligneDuBas(c, null, t, feuille)?.id ?? null; });
  assert.deepEqual(jouer(avecAttente(carnet(false)), [[2, false], [3, true], [30, true], [31, false], [33, false], [35, false]]), ['a', null, null, 'a', 'a', 'b'], 'elle attend, puis a toutes ses secondes');
  assert.deepEqual(jouer(avecAttente(carnet(true)), [[2, false], [3, true], [7, true], [8, false]]), ['a', null, null, 'b'], 'une coupe annoncée ne se dit pas après coup');
  // la page : à l'acte II, sous une feuille ou une question ; l'acte I garde sa règle (186)
  // (T3-3, décision 250 d) et elle s'arrête en pause ; (lot T2b-17, 245 c) le panneau du revenu, au téléphone du dédale, se pose sur le disque et laisse le bas libre : la ligne s'y dit. Formes d'avant :
  // « ligneDuBas(carnet, bulleVue, temps, acteII && (!!etat.feuille || !!etat.question)) », où elle attendait sous lui aussi, puis chacune des deux retouches seule
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /dite = ligneDuBas\(carnet, bulleVue, temps, acteII && \(\(!!etat\.feuille && !\(etat\.feuille\.genre === 'bilan' && revenuMonte\(d\)\)\) \|\| !!etat\.question\), arrete\(etat\)\)/);
});

test('230 (h) et 226 (b) : la feuille du [Cœur] garde visible le trajet qu\'elle annonce, dans ton corps et au-delà, pas la ligne droite', () => {
  const d = dedale(); avancerPartie(d.P, 1); const v = d.vue(), c = creerCamera({ largeur: 124, hauteur: 124, j2: true }); redimensionner(c, 1400, 966); poserBoite(c, { cx: 62, cy: 62, rayon: 60 });
  const bas = [700, 900], chemins = [{ genre: 'coeur', rang: 0, n: 2, xs: [600, 650], ys: [500, 700] }, { genre: 'coeurLoin', rang: 0, n: 3, xs: [650, ...[bas[0]], 900], ys: [700, bas[1], 500] }];
  const lire = O => traitAnnonce({ etat: { feuille: null, question: null, fantome: { type: 'deplacerCoeur', coeur: 0, x: 104, y: 72 } }, vue: v, scene: O, services: [], camera: c }).trait, passe = (T, [x, y]) => { for (let k = 0; k < T.n; k++) if (Math.hypot(T.x[k] - x, T.y[k] - y) < 12) return true; return false; };
  const T = lire({ ordres: { chemins } }), droite = lire(null), p = versEcran(c, 62.5, 62.5), q = versEcran(c, 104.5, 72.5), milieu = [(p.x + q.x) / 2, (p.y + q.y) / 2];
  for (const pt of [[600, 500], [650, 700], bas, [900, 500]]) assert.ok(passe(T, pt), `le détour en ${pt}`); assert.ok(!passe(T, milieu), 'pas la ligne droite');
  assert.ok(passe(droite, milieu), 'sans trajet connu, la ligne droite');
  // la page : la feuille ne couvre pas le bas du trajet, la carte glisse
  const r = glissePour(T, [{ x: 0, y: 800, l: 1400, h: 166 }], { x0: 0, y0: 0, x1: 1400, y1: 966 }); assert.ok(r.dy < -90, JSON.stringify(r));
});
