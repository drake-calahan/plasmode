// Tâche T2b-20, décision 254 (b), point 6 : au dédale, « Sortie » ne quitte pas sa place. Un joueur neuf (4:37, docs/v2/s1/lot-t2b-20.md) : une bulle couvre la dernière ouverture, la flèche va s'écrire au milieu du
// labyrinthe, tournée vers la droite. Désormais :
//   (1) la flèche ne se pose jamais dans le dédale quand il est tout entier à l'écran : à la brèche, sinon au plus près le long de son mur, dehors ; la brèche hors de la vue, au bord de l'écran, tournée vers elle ;
//   (2) seul ce qui reste à l'écran la déplace (les panneaux, les boutons) ; une bulle, une ligne, une feuille, un refus, qui s'en vont, non ;
//   (3) la bulle et la ligne du carnet s'écartent de l'ouverture ; sans autre place, la bulle attend, et son temps avec elle.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t2b20.mjs, série S.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancerPartie, creerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner, versEcran, zoomer } from '../src/interface/camera.js';
import { disposition, modeleHud, placeLigneLibre, placesActe2, placesBandeau } from '../src/interface/hud.js';
import { creerReperes, placerSortie } from '../src/interface/reperes.js';
import { creerBulleCede } from '../src/interface/vue-feuille.js';
import { casesBarre } from '../src/interface/ordres.js';
import { lireLieu } from './aides/s1.mjs';
import { TOUT } from './aides/ordres-s2c1.mjs';

const TELEPHONES = [[390, 844], [360, 740], [412, 915]], TAILLES = [...TELEPHONES, [823, 707], [1400, 966]], ZONE = lireLieu('dedale').objectif.zone, COINS = ['lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage'];
const coupent = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h, P = creerPartie(lireLieu('dedale'), { graine: 4467 }); avancerPartie(P, 1);
let vue = null; for (let q = prendreTrame(P); q; q = prendreTrame(P)) { vue = creerLecteur().lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); }
/** Une brèche du mur du dernier cercle, à `deg` degrés. */
const breche = deg => { const a = deg * Math.PI / 180, r = ZONE.rayon + 1; return { pas: 60, x: Math.round(ZONE.cx + r * Math.cos(a)), y: Math.round(ZONE.cy + r * Math.sin(a)), ux: Math.cos(a), uy: Math.sin(a), ...ZONE }; };
/** Le dédale à L × H, à sa vue du départ ; `fixes` : ce qui ne quitte pas l'écran, comme la page le compte. */
function ecran(L, H) {
  const D = disposition(L, H, { j2: true, u1: true, portraitU1: L <= H, barre: casesBarre(TOUT), carnetPage: true }), camera = creerCamera({ largeur: 124, hauteur: 124, j2: true }); redimensionner(camera, L, H, D.marges); poserBoite(camera, { cx: 62, cy: 62, rayon: 60 });
  const modele = (bulle = null, plus = {}) => modeleHud({ vue, etat: { jalons: [] }, camera, disposition: D, notions: TOUT, bulle, ...plus }, plus.sortie), m = modele();
  const fixes = placesBandeau(['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie'].map(n => D.places[n]).filter(r => r), D, false, []); for (const n of COINS) if (D.places[n]) fixes.push(D.places[n]); placesActe2(m.bandeau, fixes);
  return { L, H, D, e: Math.max(1, D.e), camera, fixes, modele };
}
/** De combien la boîte `b` entre dans le dédale, en px (négatif : elle est dehors). */
function dedans(E, b) {
  const c = versEcran(E.camera, ZONE.cx + 0.5, ZONE.cy + 0.5), dx = Math.max(b.x - c.x, 0, c.x - b.x - b.l), dy = Math.max(b.y - c.y, 0, c.y - b.y - b.h); return ZONE.rayon * E.camera.echelle - Math.hypot(dx, dy);
}
const dire = (E, deg, o) => `${E.L} × ${E.H}, brèche à ${deg}° : ${JSON.stringify(o)}`;

test('254 (b) 6 : à toute brèche, aux cinq tailles, « Sortie » est à l\'ouverture ou dehors le long du mur, jamais dans le dédale ; aussi quand un panneau couvre l\'ouverture, ou qu\'un Appel est posé devant', () => {
  for (const [L, H] of TAILLES) {
    const E = ecran(L, H), { camera, e, fixes } = E; let ici = 0, n = 0;
    for (let deg = 0; deg < 360; deg += 5) {
      const q = breche(deg), p = versEcran(camera, q.x + 0.5, q.y + 0.5), bloc = { x: p.x - 60 * e, y: p.y - 60 * e, l: 120 * e, h: 120 * e }, tete = versEcran(camera, q.x + 4 * q.ux + 0.5, q.y + 4 * q.uy + 0.5);
      for (const [quoi, durs, tetes] of [['seule', fixes, []], ['un panneau dessus', [...fixes, bloc], []], ['un Appel devant', fixes, [tete.x, tete.y]]]) {
        const o = placerSortie(q, camera, L, H, e, durs, tetes, {}); assert.equal(o.vue, true, `${quoi}, ${dire(E, deg, o)}`);
        for (const r of durs) assert.ok(!coupent(o.boite, r), `${quoi}, ${dire(E, deg, o)}`);
        if (quoi === 'seule') { n++; if (o.ici) ici++; }
        if (o.ici) continue;
        assert.ok(dedans(E, o.boite) <= 0, `${quoi}, dans le dédale de ${dedans(E, o.boite).toFixed(0)} px, ${dire(E, deg, o)}`);
        const d = Math.hypot(p.x - o.x, p.y - o.y); assert.ok((o.ux * (p.x - o.x) + o.uy * (p.y - o.y)) / d > 0.98, `${quoi}, elle montre l'ouverture, ${dire(E, deg, o)}`);
        assert.ok(dedans(E, o.boite) > -14 * e, `${quoi}, contre le mur : à ${(-dedans(E, o.boite)).toFixed(0)} px, ${dire(E, deg, o)}`);
        assert.ok(d <= (quoi === 'un panneau dessus' ? 240 : 160) * e, `${quoi}, au plus près : ${d.toFixed(0)} px, ${dire(E, deg, o)}`);
      }
    }
    assert.ok(ici >= 0.7 * n, `${L} × ${H} : à l'ouverture ${ici} fois sur ${n}`);
  }
});

test('254 (b) 6 : l\'ouverture hors de la vue, la carte grossie : « Sortie » est au bord de l\'écran, tournée vers elle', () => {
  for (const [L, H] of TAILLES) for (let deg = 0; deg < 360; deg += 30) {
    const E = ecran(L, H), { camera, e, fixes } = E, q = breche(deg); zoomer(camera, 4, L / 2, H / 2); const p = versEcran(camera, q.x + 0.5, q.y + 0.5); if (p.x >= 0 && p.y >= 0 && p.x <= L && p.y <= H) continue;
    const o = placerSortie(q, camera, L, H, e, fixes, [], {}), d = Math.hypot(p.x - o.x, p.y - o.y); assert.equal(o.vue, true); assert.equal(o.ici, false); assert.ok((o.ux * (p.x - o.x) + o.uy * (p.y - o.y)) / d > 0.98, dire(E, deg, o));
    // rien de libre plus près de l'ouverture, sur le trait qui y va
    for (let k = 12; k < d; k += 6) { const b = { ...o.boite, x: o.boite.x + o.ux * k, y: o.boite.y + o.uy * k }; assert.ok(b.x < 4 || b.y < 4 || b.x + b.l > L - 4 || b.y + b.h > H - 4 || fixes.some(r => coupent(b, r)), `au bord, ${dire(E, deg, o)}`); }
  }
});

test('254 (b) 6 : elle ne revient pas dans le dédale quand la carte grossie laisse voir l\'ouverture au bord de l\'écran, sauf faute de place dehors, et alors contre l\'ouverture', () => {
  let dehors = 0, contre = 0;
  for (const [L, H] of TELEPHONES) for (let deg = 0; deg < 360; deg += 10) for (const z of [1.5, 2, 3]) {
    const E = ecran(L, H), { camera, e, fixes } = E, q = breche(deg); zoomer(camera, z, L / 2, H / 2); const p = versEcran(camera, q.x + 0.5, q.y + 0.5); if (p.x < 0 || p.y < 0 || p.x > L || p.y > H) continue;
    const o = placerSortie(q, camera, L, H, e, fixes, [], {}); if (o.ici) continue; assert.equal(o.vue, true, dire(E, deg, o));
    if (dedans(E, o.boite) <= 0) { dehors++; continue; }
    // faute de place dehors : la première place libre sur le trait qui va de l'ouverture au milieu de la vue
    contre++; const D = Math.hypot(p.x - o.x, p.y - o.y) - 23 * e; for (let k = 12; k < D; k += 6) { const b = { ...o.boite, x: o.boite.x + o.ux * k, y: o.boite.y + o.uy * k }; assert.ok(b.x < 4 || b.y < 4 || b.x + b.l > L - 4 || b.y + b.h > H - 4 || fixes.some(r => coupent(b, r)), `contre l'ouverture, ${dire(E, deg, o)}`); }
  }
  assert.ok(dehors > 0 && contre > 0, `${dehors} dehors, ${contre} contre l'ouverture`);
});

// ---------------------------------------------------------------- la bulle s'écarte ou attend
const BULLE = { id: 'signe-second', titre: 'Cœur creux dans un rond', texte: 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.', partante: false, signe: -1, ancre: { genre: 'monde', x: 48, y: 58, place: null } };
/** La page, réduite à ce qui compte : les repères posés, puis la bulle, sa ligne du bas prise par un refus (`refus`), comme à 4:37 ; rend { bulle, garde, cede }. */
function image(E, q, bulle, cede, refus = true, sortie = {}) {
  const r = creerReperes(), v = { ...vue, epingles: vue.epingles }; r.poser({ vue: v, camera: E.camera, sortie: q, e: E.e, largeur: E.L, hauteur: E.H, durs: E.fixes, jalons: null, bande: null });
  const datees = refus ? [E.D.places.carnet] : [], b = cede.avant(null, bulle, datees, r.garde), m = E.modele(b, { datees, sortie }); cede.apres(null, m, null, r.garde); return { r, bulle: m.bulle, garde: r.garde, cede: cede.cede() };
}
test('254 (b) 6 : à toute brèche, un refus écrit en bas, la bulle ne couvre ni l\'ouverture ni « Sortie » : elle s\'écarte, ou attend ; posée ailleurs, elle garde sa place', () => {
  for (const [L, H] of TAILLES) {
    const E = ecran(L, H); let ecartees = 0, attend = 0, n = 0; const libre = image(E, null, BULLE, creerBulleCede()); assert.ok(libre.bulle !== null); assert.equal(libre.garde, null, 'sans sortie, rien à garder'); const la = { x: libre.bulle.x, y: libre.bulle.y };
    for (let deg = 0; deg < 360; deg += 5) {
      const q = breche(deg), I = image(E, q, BULLE, creerBulleCede()), p = versEcran(E.camera, q.x + 0.5, q.y + 0.5); n++;
      assert.ok(I.garde !== null && I.garde.x <= I.r.sortie.boite.x && I.garde.y + I.garde.h >= I.r.sortie.boite.y + I.r.sortie.boite.h, dire(E, deg, I.garde));
      if (I.r.sortie.ici) assert.ok(p.x > I.garde.x && p.x < I.garde.x + I.garde.l && p.y > I.garde.y && p.y < I.garde.y + I.garde.h, `l'ouverture avec sa flèche, ${dire(E, deg, I.garde)}`);
      if (I.bulle === null) { attend++; assert.equal(I.cede, true, 'son temps attend avec elle'); continue; }
      assert.equal(I.cede, false); assert.ok(!coupent(I.bulle, I.garde), `${dire(E, deg, [I.bulle.x, I.bulle.y, I.bulle.l, I.bulle.h])} ${JSON.stringify(I.garde)}`);
      if (coupent({ ...la, l: libre.bulle.l, h: libre.bulle.h }, I.garde)) ecartees++; else assert.deepEqual([I.bulle.x, I.bulle.y], [la.x, la.y], `rien à lui céder, elle ne bouge pas, ${dire(E, deg, I.garde)}`);
    }
    assert.ok(attend <= 0.05 * n, `${L} × ${H} : ${attend} sur ${n} attendent`); if (L < 500) assert.ok(ecartees > 0, `${L} × ${H} : elle en couvrait`);
  }
});

test('254 (b) 6 : aucune place ne la laisse voir l\'ouverture : la bulle attend, son temps arrêté ; la place revenue, elle revient', () => {
  const E = ecran(390, 844), cede = creerBulleCede(), garde = { x: 0, y: 0, l: 390, h: 844 }, un = g => { const datees = [], m = E.modele(cede.avant(null, BULLE, datees, g), { datees }); cede.apres(null, m, null, g); return m.bulle; };
  assert.equal(un(garde), null); assert.equal(cede.cede(), true); assert.equal(un(garde), null, 'encore'); assert.equal(cede.cede(), true);
  assert.ok(un(null) !== null); assert.equal(cede.cede(), false);
});

test('254 (b) 6 : la ligne du carnet ne couvre pas non plus l\'ouverture', () => {
  let n = 0;
  for (const [L, H] of TAILLES) {
    const E = ecran(L, H), ligne = { fin: 9, texte: 'x' }, C = E.D.places.carnet; let couverte = 0;
    for (let deg = 0; deg < 360; deg += 5) {
      const r = creerReperes(); r.poser({ vue, camera: E.camera, sortie: breche(deg), e: E.e, largeur: L, hauteur: H, durs: E.fixes, jalons: null, bande: null }); if (!coupent(C, r.garde)) continue;
      n++; const q = placeLigneLibre(E.D, vue, E.camera, [], r.garde, ligne, { x: 0, y: 0, l: 0, h: 0 }); if (coupent(q, r.garde)) couverte++;
    }
    assert.equal(couverte, 0, `${L} × ${H} : ${couverte}`);
  }
  assert.ok(n > 0, 'elle en couvrait');
});

test('254 (b) 6 : la page ne donne à la flèche que ce qui reste à l\'écran, et son ouverture à la bulle et à la ligne', () => {
  const s = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), corps = s.slice(s.indexOf('reperes.poser(entreeReperes)') - 2500, s.indexOf('reperes.poser(entreeReperes)'));
  // sa liste à elle, faite du bandeau, des boutons, des panneaux mesurés et de l'acte II ; la bulle, la ligne, un refus et une feuille n'y sont pas
  assert.match(s, /durs: \[\], jalons: null/); assert.match(corps, /placesOuvertes\(d, RIEN_OUVERT, entreeReperes\.durs\)/); assert.deepEqual([...corps.matchAll(/entreeReperes\.durs\.push\(([^)]*)\)/g)].map(m => m[1]), ['r'], 'rien d\'autre'); assert.match(corps, /for \(const r of entreeLentilles\.eviterRessenti\) entreeReperes\.durs\.push\(r\)/);
  assert.match(s, /placeLigneLibre\(d, vue, camera, ressenti\.modele\.ruptures, gardeSortie, ligne, placeLigneVue\)/);
  assert.match(s, /bulleCede\.avant\(A, entreeHud\.bulle, datees, gardeSortie\)/); assert.match(s, /bulleCede\.apres\(A, mImage, d === null \? null : d\.places\.feuille, gardeSortie\)/);
});
