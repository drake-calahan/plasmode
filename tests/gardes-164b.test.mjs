// Corrections après la contre-épreuve de la décision 164 (docs/v2/s1/contre-164.md, m1) : un essai pour chacune des sept gardes dont une
// mutation survivait à toute la suite. Le code était juste : chaque essai a été vu échouer sous sa mutation, pas sur le code
// (tools/sondes/mutations-164.mjs, famille F).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { CONDUITE, PHASE_RIVALES, vivres } from '../src/logique/rivales/rivale.js';
import { boitesAnnonces } from '../src/interface/annonces.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { porteeMorsure, defautPortee } from '../src/interface/portee-morsure.js';
import { cibleAppel } from '../src/interface/selection.js';
import { rivaleDouteuse, PORTEE_PEAU } from '../src/interface/visee.js';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, effet, vueDe } from './aides/viser-163.mjs';

const G = F.GENRES_INTENTION, CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = segment(68, 40, 90, 40).map(([x, y]) => [x, y, 2]);
/** Le fil d'Azur et, contre lui, un flocon de rayon 2 aux cellules libres (tests/douteux-164.test.mjs) ; `annonce` : [genre, x, y, tic]. */
const FLOCON = { numero: 4, x: 78, y: 37, reste: 200, resteInitial: 200, rayon: 2 };
const monde = ({ annonce = null, j2 = {}, ...o } = {}) => { const corps = o.corps ?? CORPS, etrangers = o.etrangers ?? FIL;
  return vueDe(descriptionEveil({ gisements: [FLOCON], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres: 1 }, tic: 300, ...o, corps, etrangers,
    j2: { ...codeAzur(corps.length, etrangers.length), ...(annonce ? { intentionsAutres: [[2, annonce[0], annonce[1], annonce[2], 0, annonce[3]]] } : {}), ...j2 } })); };

test('m1, règle (164 c) : ses vivres se notent avant sa décision — tranchée au tic où elle décide, elle va manger à ce tic, pas dix tics plus tard', () => {
  // Azur (cœur en (30, 20)) mange 300 S sous son cœur et le reste au bout de son bras, sur le flocon de (70, 20) ; bras et bout tombent. À 36
  // cellules, elle n'y retourne que si elle a faim (162 c)
  const jouer = coupe => {
    const m = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] }); installerRegles(m, { structures: false }); m.etat.acte = 1;
    const j = creerCorps(m, { nom: 'joueur', joueur: true }), a = creerCorps(m, { nom: 'azur' }), L = m.L; a.etatJ2.souche = 2; a.etatJ2.rivale = true;
    for (let i = 0; i < m.N; i++) a.revele[i] = 1;
    for (const [x, y, rayon, quantite] of [[30, 20, 1, 60], [70, 20, 2, 60]]) poserGisement(m, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
    const bloc = (o, x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) naitre(m, o, y * L + x, 1); };
    bloc(a, 28, 18, 32, 22); bloc(a, 69, 19, 71, 21); bloc(a, 33, 20, 68, 20); bloc(j, 4, 18, 8, 22);
    placerCoeur(m, a, 20 * L + 30); placerCoeur(m, j, 20 * L + 6);
    installerLieu(m, { nom: 'contact', fin: 7200, objectif: { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } } }); m.etatJ2.lieu.conduite = 1; composerCorps(m);
    while (m.tic < coupe) { avancer(m); m.evenements.length = 0; }
    const avant = vivres(m, a); for (let i = 0; i < m.N; i++) if (m.proprio[i] === a.id && i % L > 33) mourir(m, a, i); composerCorps(m); const apres = vivres(m, a);
    assert.ok(apres > CONDUITE.faim && avant - apres > avant / 2, `le témoin : seule la coupe l'affame (${avant.toFixed(0)} S, puis ${apres.toFixed(0)})`);
    // le tic de son premier Appel sur ce flocon depuis la coupe
    for (let t = 0; t < 24; t++) { avancer(m); m.evenements.length = 0; const e = a.etat.intentions.find(q => m.gisement[q.y * L + q.x] === 2 && q.t0 >= coupe); if (e) return e.t0; }
    return -1;
  };
  const D = 10 + PHASE_RIVALES;
  assert.equal(jouer(D), D, 'le bras tombe au tic de sa décision : elle y répond');
  assert.equal(jouer(D - 1), D, 'le témoin : tombé un tic plus tôt, c\'est la même décision');
});

test('m1, portée (164 b) : le corps de chacun de tes cœurs mord, pas seulement celui du premier', () => {
  // deux corps à toi, un cœur chacun ; seul le second touche Azur. Le premier cœur du champ 9 est tantôt l'un, tantôt l'autre
  const BORD = '#'.repeat(24), l = ['', '1111...1122222'], carte = [BORD, ...Array.from({ length: 12 }, (_, k) => `#${(l[k] ?? '').padEnd(22, '.')}#`), BORD];
  for (const coeurs of [[[1, 2], [8, 2]], [[8, 2], [1, 2]]]) {
    const v = vueDe({ carte, revele: true, tic: 600, jetons: { libres: 2 }, coeurs: coeurs.map(([x, y]) => ({ x, y, tresor: [30, 0, 0] })), j2: codeAzur(6, 5) });
    const p = porteeMorsure(v, 2, 10, 2);
    assert.deepEqual([p.touche, p.delie], [true, false], JSON.stringify(coeurs)); assert.equal(defautPortee(v, { type: 'mordre', cible: 2, x: 10, y: 2 }), null);
  }
});

test('m1, étiquettes (164 d) : l\'annonce passée, sa place se libère — la liste reprise d\'une image à l\'autre ne garde aucune boîte d\'avant', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 66, cy: 50, rayon: 26 });
  const lire = (v, sortie) => boitesAnnonces(v, camera, 1, t => 8 * t.length, () => 2, sortie), sortie = [];
  const deux = monde({ j2: { intentionsAutres: [[2, G.coupeEtrangere, 66, 50, 0, 360], [2, G.morsure, 74, 44, 0, 360]] } });
  assert.equal(lire(deux, sortie), sortie, 'la même liste, reprise'); assert.equal(sortie.length, 2);
  const une = lire(monde({ annonce: [G.coupeEtrangere, 66, 50, 360] }), sortie); assert.equal(une.length, 1, 'une annonce de moins, une boîte de moins');
  assert.equal(une[0].x, versEcran(camera, 66.5, 50.5).x);
  assert.deepEqual(lire(monde(), sortie), [], 'aucune annonce, aucune boîte');
});

// un doigt sur un point douteux (sur le flocon libre et la peau d'Azur), que le mot « Coupe d'Azur dans 6 s » recouvre
const CAMERA = { cx: 74, cy: 42, echelle: 9.5, palier: 1 }, ANNONCE = [G.coupeEtrangere, 78, 40, 360];
function sousLeMot(o = {}) {
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
  const nu = doigt(monde(o), { camera: CAMERA }), b = doigt(monde({ ...o, annonce: ANNONCE }), { camera: CAMERA, page: {} }), m = b.ecrits.find(e => /^Azur te coupe/.test(e.texte));
  assert.ok(m, b.ecrits.map(e => e.texte).join(' | ')); const p = [m.x, m.y];
  assert.equal(effet(nu.toucher(p)), 'azur', 'le témoin : sans mot, ce point est douteux, il ouvre sa feuille');
  return { b, p };
}
test('m1, doute (163 c, 164 a) : une feuille ouverte, le mot écrit sur un point douteux répond : la feuille de ce qu\'il nomme, pas celle d\'Azur', () => {
  const { b, p } = sousLeMot();
  assert.equal(b.toucher(p).etat.feuille?.genre, 'epingleRivale', 'sans feuille ouverte, déjà');
  const r = b.toucher(p, (ctl, q) => { q('bas', b.ecran(40, 52)); q('haut', b.ecran(40, 52)); assert.equal(ctl.etat().feuille?.genre, 'coeur'); });
  assert.deepEqual([r.soumis, r.etat.feuille?.genre], [[], 'epingleRivale']);
});
test('m1, doute (163 c, 164 a) : pendant la question « Remplacer quelle épingle ? », le même mot répond de même', () => {
  const { b, p } = sousLeMot({ jetons: { libres: 0 }, epingles: [{ numero: 3, x: 50, y: 60, t0: 100 }] });
  const r = b.toucher(p, (ctl, q) => {
    const de = b.ecran(55, 52), a = b.ecran(60, 62); q('bas', de); q('bouge', [(de[0] + a[0]) / 2, (de[1] + a[1]) / 2]); q('bouge', a); q('haut', a); assert.ok(ctl.etat().question, 'la question est posée');
  });
  assert.deepEqual([r.soumis, r.etat.question, r.etat.feuille?.genre], [[], null, 'epingleRivale']);
});

test('m1, doute (164 a) : [Appel au flocon] vise toujours une cellule de ce flocon, même où un toucher aurait appelé juste à côté', () => {
  // la peau courbée : la cellule dessinée sous le doigt est au flocon, celle des règles une à côté, et l'aimant de la souris (3 px) ne l'atteint pas
  let vus = 0;
  for (const [echelle, graine, x, y] of [[14, 1, 78.87, 39.25], [14, 4, 78.87, 39.48], [14, 11, 79.79, 37.87], [14, 13, 79.79, 38.56], [14, 17, 76.11, 38.56], [9.5, 4, 78.87, 39.48]]) {
    const vue = monde(), b = doigt(vue, { graine, camera: { cx: 74, cy: 42, echelle, palier: 1 } }), p = b.ecran(x, y), w = b.vise(p), ou = `× ${echelle}, graine ${graine}`;
    assert.ok(rivaleDouteuse(vue, w, echelle, 3, []), `${ou} : douteux`); assert.equal(cibleAppel(vue, w.x, w.y, echelle, 3, w).typeAppel, 'etendue', `${ou} : le témoin, un Appel d'ici irait à côté`); vus++;
    const t = b.toucher(p), c = t.etat.feuille.sol.cible;
    assert.deepEqual([c.typeAppel, Math.hypot(c.x - FLOCON.x, c.y - FLOCON.y) <= FLOCON.rayon], ['gisement', true], `${ou} : ${JSON.stringify(c)}`);
    assert.equal(t.ctl.bouton('appelFlocon'), true); assert.deepEqual(t.soumis, [{ type: 'appeler', ...c }], ou);
  }
  assert.equal(vus, 6);
});

test('m1, doute (163 a, 164 a) : dans l\'anneau d\'Azur, un flocon libre est douteux aussi, plus loin d\'elle que sa peau ; hors de l\'anneau, le même flocon s\'appelle', () => {
  // vue de loin, l'anneau est plus large que la peau : un flocon libre s'y trouve, à plus de PORTEE_PEAU cellules d'elle
  const flocon = { numero: 4, x: 79, y: 34, reste: 200, resteInitial: 200, rayon: 4 }, echelle = 3.6;
  // (décision 232 d, lot T2b-13) l'anneau n'est plus que sur un cœur que tu vois : la trame le montre, au milieu d'elle. Forme d'avant : le même anneau sans l'avoir vu
  const b = doigt(monde({ gisements: [flocon], s1: { vivres: [79, 40, 60, 32, 0, 0] } }), { camera: { cx: 74, cy: 42, echelle, palier: 0 }, page: {} }), A = b.scene.azur, compte = { dedans: 0, dehors: 0 };
  assert.equal(A.repere, false, 'l\'anneau est sur elle');
  for (let y = 30.5; y < 37; y += 0.5) for (let x = 75.5; x < 83; x += 0.5) {
    const p = b.ecran(x, y); if (Math.hypot(x - flocon.x, y - flocon.y) > flocon.rayon - 0.5 || b.proche(p, 2).d <= PORTEE_PEAU + 0.1) continue;
    const r = Math.hypot(p[0] - A.x, p[1] - A.y), t = b.toucher(p), ou = `(${x}, ${y}) à ${r.toFixed(1)} px de l'anneau de ${A.r} px`; if (Math.abs(r - A.r) < 1) continue;
    if (r > A.r) { compte.dehors++; assert.deepEqual([effet(t), t.soumis.length], ['appel', 1], ou); continue; }
    if (r < 15.1) { assert.deepEqual([effet(t), t.soumis, t.hud().feuille.decisions.map(q => q.nom).includes('appelCoeur')], ['azur', [], true], `${ou} : sur le cœur même, comme avant`); continue; }
    compte.dedans++; assert.deepEqual([effet(t), t.soumis, t.etat.feuille.sol.dabord, t.hud().feuille.decisions[0].nom], ['azur', [], true, 'appelFlocon'], ou);
  }
  // son cœur jamais vu : pas d'anneau, le même flocon s'appelle, à la même distance de sa peau
  const s = doigt(monde({ gisements: [flocon] }), { camera: { cx: 74, cy: 42, echelle, palier: 0 }, page: {} }); assert.equal(s.scene.azur.r, 0, 'son nom seul, sans anneau'); assert.deepEqual([effet(s.toucher(s.ecran(79, 35))), s.proche(s.ecran(79, 35), 2).d > PORTEE_PEAU], ['appel', true]);
  assert.ok(compte.dedans >= 10 && compte.dehors >= 10, JSON.stringify(compte));
});
