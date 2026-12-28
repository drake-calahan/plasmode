// Lot T2b-20, point 3 à l'écran (décisions 254 b 3 et 257 du cahier du J3) : un bras à toi s'ouvre du premier toucher, quel que soit son âge ou sa maigreur. Cinq touchers sur le même bras avaient donné trois réponses
// (un joueur neuf, 27/12) : la feuille d'une forme, « C'est ton corps », un Appel que personne n'avait demandé.
// - toute cellule de ton corps relié ouvre une feuille : [Rétracter] et ce que ce bras nourrit, ou la raison pour laquelle il ne se rétracte pas ;
// - aucun toucher sur ton corps relié ne pose un Appel, sauf sur un flocon montré ; le trou étroit et le sol tout contre un bras, sous un doigt, ouvrent la feuille avec [Appel ici] ;
// - l'aperçu dit le prix : combien de cellules et de quel côté de ton cœur, le S et où il va, l'Appel qui renverrait le bras, et [Lever et rétracter] ; s'il emporte tout, il le dit en premier.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b20.mjs (R, E).
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition, texteFantome } from '../src/interface/hud.js';
import { creerDocument, chercher } from './aides/dom.mjs';
import { creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { AA_CODE, AA_K1, AA_X, COMMANDES, PL_RENDUE } from '../src/interface/lecteur-trame.js';
import { banc as bancNu, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt'], [360, 740, 'doigt']];
// ton cœur (52, 52), un tronc vers l'est jusqu'à un flocon, un bras vers le sud depuis (64, 52), un flocon à son bout : tous deux servent
const TRONC = [...goutte(52, 52), ...segment(55, 52, 74, 52)], BRAS = segment(64, 53, 64, 70), F0 = { numero: 0, x: 74, y: 52, reste: 200, resteInitial: 200 }, F1 = { numero: 1, x: 64, y: 72, reste: 200, resteInitial: 200 };
const monde = (plus = {}) => ({ corps: [...TRONC, ...BRAS], etrangers: [], structures: [], epingles: [], gisements: [F0, F1], ...plus });
function banc({ largeur = 823, hauteur = 707, notions = TOUT, ...o } = {}) {
  const b = bancNu({ largeur, hauteur, notions, monde: monde(), ...o });
  b.modele = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(largeur, hauteur, { j2: true, u1: true }), notions }); b.feuille = () => b.modele().feuille;
  b.dit = () => { const f = b.feuille(); return net([...f.vu, ...f.pourquoi].join(' | ')); }; b.noms = () => b.feuille().decisions.map(d => d.nom); return b;
}

test('257 : un bras vivant touché ouvre sa feuille aux quatre tailles : ses cellules d\'ici au bout, ce qu\'il mange, [Rétracter] ; l\'aperçu part de l\'endroit touché, [Confirmer] l\'envoie ; aucun Appel', () => {
  for (const [largeur, hauteur, genre] of TAILLES) for (const y of [56, 60, 64]) {
    const b = banc({ largeur, hauteur, genre }); b.clic([64, y]); assert.equal(resume(b), 'feuille branche', `${largeur}, ${y}`); assert.deepEqual([b.soumis, b.lances], [[], []]);
    assert.match(b.dit(), new RegExp(`^Ton bras, d'ici au bout : ${71 - y} cellules \\| .*flocon`)); for (const t of [...b.feuille().vu, ...b.feuille().pourquoi]) conforme(t); assert.deepEqual(b.noms(), ['retracter']);
    assert.ok(b.ctl.bouton('retracter')); assert.deepEqual([b.lances, b.soumis], [[{ type: 'rendre', x: 64, y }], []]); assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual(b.soumis, [{ type: 'rendre', x: 64, y }]);
  }
});

test('257 : cinq touchers sur le même bras, de sa fourche à son bout, donnent la même réponse ; au bout, il recule jusqu\'à tenir cinq cellules', () => {
  for (const [largeur, hauteur, genre] of TAILLES) for (const y of [54, 58, 62, 66, 69]) {
    const b = banc({ largeur, hauteur, genre, monde: monde({ gisements: [F0, { ...F1, y: 78 }], epingles: [{ numero: 3, x: 64, y: 78, t0: 100 }] }) }); b.clic([64, y]);
    assert.equal(resume(b), 'feuille branche', `${largeur}, ${y}`); assert.deepEqual(b.noms(), ['retracter']); assert.match(b.dit(), new RegExp(`: ${Math.max(5, 71 - y)} cellules \\| .*mène à ton Appel 1`)); assert.deepEqual(b.soumis, []);
  }
});

test('257 (c) : ce qui ne se rétracte pas ouvre une feuille qui dit pourquoi, sans [Rétracter] : la boucle, le moignon, contre ton cœur, le bras qui se rétracte déjà', () => {
  const boucle = [...TRONC, ...segment(60, 53, 60, 66), ...segment(61, 66, 69, 66), ...segment(70, 53, 70, 66)];
  for (const [ou, plus, c, dit] of [['boucle', { corps: boucle }, [60, 60], /boucle/], ['moignon', { corps: [...TRONC, ...segment(64, 53, 64, 55)], gisements: [F0, { ...F1, y: 55, rayon: 0.4, reste: 0 }], epingles: [{ numero: 3, x: 64, y: 58, t0: 100 }] }, [64, 55], /trop court.*5 cellules/], ['cœur', {}, [54, 53], /cœur/],
    ['déjà', { s1: { porteeLame: (x, y) => (x === 64 && y > 52 ? PL_RENDUE : 0) } }, [64, 60], /se rétracte déjà/]]) {
    const b = banc({ monde: monde(plus) }); b.clic(c); assert.equal(resume(b), 'feuille branche', ou); assert.match(b.dit(), dit, ou); assert.deepEqual(b.noms(), [], ou); assert.equal(b.ctl.bouton('retracter'), false, ou); assert.deepEqual([b.soumis, b.lances], [[], []], ou);
    for (const t of [...b.feuille().vu, ...b.feuille().pourquoi]) conforme(t);
  }
});

test('257 : aucun toucher sur ton corps relié ne pose un Appel, sauf sur un flocon montré ; un flocon vide sous lui, un trou étroit, non', () => {
  for (const [largeur, hauteur, genre] of TAILLES) {
    const jouer = (plus, c) => { const b = banc({ largeur, hauteur, genre, monde: monde(plus) }); b.clic(c); return b; };
    const plein = jouer({ gisements: [F0, { ...F1, y: 66 }] }, [64, 66]); assert.deepEqual(plein.soumis.map(c => [c.type, c.typeAppel]), [['appeler', 'gisement']], `${largeur}, montré`);
    const vide = jouer({ gisements: [F0, { ...F1, y: 66, reste: 0 }, { ...F1, numero: 2, y: 76 }], epingles: [{ numero: 3, x: 64, y: 78, t0: 100 }] }, [64, 66]); assert.deepEqual([vide.soumis, resume(vide)], [[], 'feuille branche'], `${largeur}, vide`);
    // un trou d'une cellule dans le bras : avant, un Appel partait au milieu du trou
    const trou = [...TRONC, ...segment(64, 53, 64, 58), [63, 59], [65, 59], [63, 60], [65, 60], [63, 61], [65, 61], ...segment(64, 62, 64, 70)], t = jouer({ corps: trou }, [63, 60]); assert.deepEqual([t.soumis, resume(t)], [[], 'feuille branche'], `${largeur}, trou`);
    if (genre === 'souris') continue;
    // un trou étroit entre deux bras, sous un doigt : cet Appel-là s'offre sur la feuille du bras, et part au milieu du trou, pas sous le doigt (mutation R3 de la table 157)
    const bras2 = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(52, 49, 52, 30), ...segment(53, 30, 66, 30), ...segment(66, 31, 66, 48)], e = jouer({ corps: bras2, gisements: [F0] }, [66, 48]);
    assert.deepEqual([e.soumis, resume(e), e.noms().includes('appel')], [[], 'feuille branche', true], `${largeur}, trou étroit`); assert.ok(e.ctl.bouton('appel')); assert.deepEqual(e.soumis, [{ type: 'appeler', x: 66, y: 50, typeAppel: 'etendue' }], `${largeur}, au milieu du trou`);
  }
});

// (refondu, tâche T2b-25 : le toucher est tombé sur le sol, [Appel ici] passe devant. Forme d'avant : « ['retracter', 'appel'] »)
test('257 : tout contre un bras vivant, un doigt ouvre sa feuille avec [Appel ici], qui part là où il a touché ; une souris, précise, y pose son Appel ; plus loin, le doigt aussi', () => {
  const doigt = c => { const b = banc({ largeur: 390, hauteur: 844, genre: 'doigt' }); b.clic(c); return b; };
  const b = doigt([65, 60]); assert.equal(resume(b), 'feuille branche'); assert.deepEqual(b.soumis, []); assert.deepEqual(b.noms(), ['appel', 'retracter']); assert.ok(b.ctl.bouton('appel')); assert.deepEqual(b.soumis.map(c => [c.type, c.x, c.y, c.typeAppel]), [['appeler', 65, 60, 'etendue']]); assert.equal(resume(b), 'repos');
  assert.deepEqual(doigt([68, 60]).soumis.map(c => c.type), ['appeler']); const s = banc(); s.clic([65, 60]); assert.deepEqual(s.soumis.map(c => c.type), ['appeler']);
  // la carte d'un grand lieu, une cellule n'y fait que 2,4 px : à 4 px près, l'erreur d'un doigt, c'est encore le bras (relevé du 27/12 : 51 touchers sur 2 790 y posaient un Appel)
  const loin = px => { const g = banc({ largeur: 360, hauteur: 740, genre: 'doigt' }); g.camera.echelle = 2.4; const p = g.ecran([64, 60]); g.clicEn({ ...p, x: p.x + px }); return g; };
  for (const px of [-4, 4]) { const g = loin(px); assert.equal(resume(g), 'feuille branche', `${px} px`); assert.deepEqual(g.soumis, []); } assert.deepEqual(loin(7).soumis.map(c => c.type), ['appeler']);
  // un flocon vide à côté : l'aimant du doigt y mènerait un Appel qui ne prendrait rien ; c'est le bras (relevé du 27/12 : 13 touchers sur 2 790, La lampe)
  const pres = reste => { const g = banc({ largeur: 390, hauteur: 844, genre: 'doigt', monde: monde({ gisements: [F0, F1, { numero: 2, x: 69, y: 58, rayon: 3, reste, resteInitial: 200 }] }) }), p = g.ecran([65, 60]); g.clicEn(p); return g; };
  assert.equal(resume(pres(0)), 'feuille branche'); assert.deepEqual(pres(0).soumis, []); assert.deepEqual(pres(90).soumis.map(c => c.typeAppel), ['gisement'], 'il reste à manger : l\'Appel');
  // le toucher qui ferme une feuille tout contre le bras ne promet pas un Appel que le suivant ne poserait pas
  const f = banc({ largeur: 390, hauteur: 844, genre: 'doigt', monde: monde({ epingles: [{ numero: 3, x: 40, y: 30, t0: 100 }] }) }); f.clic([40, 30]); assert.equal(resume(f), 'feuille epingle'); f.attendre(600); f.clic([65, 60]); assert.deepEqual([resume(f), f.soumis, f.etat().message?.cle], ['repos', [], 'feuilleFermeeIci']);   // (réunion avec T2b-2, décision 260 a, 3 ; forme d'avant : aucun mot) le toucher suivant ouvre la fiche du bras
});

test('257 : une part détachée se recoud toujours du premier toucher (157 d) ; là où [Rétracter] est fermé, « C\'est ton corps… » reste', () => {
  const d = banc({ monde: monde({ corps: [...TRONC, ...segment(64, 56, 64, 70)], delie: { n: 1, x: 0 } }) }); d.clic([64, 62]); assert.deepEqual(d.soumis.map(c => c.type), ['appeler']);
  const s = banc({ notions: TOUT.filter(n => n !== 'rendre') }); s.clic([64, 60]); assert.equal(resume(s), 'repos'); assert.match(net(s.ligne()), /ton corps/); assert.deepEqual(s.soumis, []);
});

test('257 : la feuille d\'un bras suit ce qu\'il devient : il pousse, il ne mène plus à rien ; parti, elle se ferme ; l\'appui long sur un flocon l\'ouvre, là où le toucher y appelle', () => {
  const b = banc(); b.clic([64, 60]); for (let k = 0; k < 12; k++) b.trame(monde({ corps: [...TRONC, ...BRAS, [64, 71]] })); assert.match(b.dit(), /: 12 cellules/);
  for (let k = 0; k < 12; k++) b.trame(monde({ gisements: [F0] })); assert.match(b.dit(), /ne mène à rien/); for (let k = 0; k < 12; k++) b.trame(monde({ corps: TRONC })); assert.equal(resume(b), 'repos');
  const d = banc({ largeur: 390, hauteur: 844, genre: 'doigt', monde: monde({ gisements: [F0, { ...F1, y: 66 }] }) }), q = d.ecran([64, 66]); d.p('bas', q); for (let k = 0; k < 12; k++) d.attendre(50); d.p('haut', q); assert.equal(resume(d), 'feuille branche'); assert.deepEqual(d.soumis, []);
});

// ------------------------------------------------------------------------------------------------ l'aperçu : le prix avant
/** Un aperçu de [Rétracter] calculé : les cellules de `rendues` au bit 2 du champ 22, leur nombre et leur S au champ 45. */
function apercu(rendues, { plus = {}, c = { type: 'rendre', x: 64, y: 60 }, S = 11, corps = [...TRONC, ...BRAS] } = {}) {
  const cles = new Set(rendues.map(String)), b = banc({ monde: monde({ corps, ...plus, j2: { ...codeAzur(corps.length, 0), fantome: (x, y) => (cles.has(`${x},${y}`) ? 2 : 0) } }) }), v = b.vue; v.pause.set([0, 2, 1000, COMMANDES.rendre]);
  v.apercuActe[AA_CODE] = COMMANDES.rendre; v.apercuActe[AA_X] = rendues.length; v.apercuActe[AA_K1] = S * 1000; return { b, v, c, lignes: net(texteFantome(v, c)).split('\n') };
}

test('257 (b) : l\'aperçu dit combien, de quel côté de ton cœur, le S et où il va : à droite, à gauche, au-dessus, au-dessous, des deux côtés', () => {
  const bras = BRAS.filter(c => c[1] >= 60), ligne = (r, o) => apercu(r, o).lignes[0];
  assert.equal(ligne(bras), 'Rétracter : 11 cellules au-dessous de ton cœur, 11 S reviennent dans ton corps en 18 s');   // (réuni avec T3-5, 254 c 4 : « reviennent dans ton corps ». Forme d'avant : « … rendent 11 S à ton corps en 18 s »)
  const croix = [...goutte(52, 52), ...segment(30, 52, 49, 52), ...segment(55, 52, 74, 52), ...segment(52, 30, 52, 49), ...segment(52, 55, 52, 74)], de = r => ligne(r, { corps: croix });
  for (const [r, cote] of [[segment(60, 52, 74, 52), 'à droite de ton cœur'], [segment(30, 52, 40, 52), 'à gauche de ton cœur'], [segment(52, 30, 52, 40), 'au-dessus de ton cœur'], [segment(52, 60, 52, 74), 'au-dessous de ton cœur'], [[...segment(30, 52, 40, 52), ...segment(64, 52, 74, 52)], 'des deux côtés de ton cœur']]) assert.equal(de(r), `Rétracter : ${r.length} cellules ${cote}, 11 S reviennent dans ton corps en 18 s`);
  for (const l of apercu(bras).lignes) conforme(l);
});

test('257 (b) : un retrait qui emporte le tronc le dit en premier', () => {
  const petit = [51, 52, 53].flatMap(x => segment(x, 51, x, 53)), tout = [...segment(55, 52, 74, 52), ...BRAS], corps = [...petit, [54, 52], ...tout], a = apercu(tout, { S: 24, corps }); assert.equal(a.lignes[0], `Tout ton corps, sauf le cœur : ${tout.length} cellules, 24 S reviennent dans ton corps en 18 s`); conforme(a.lignes[0]);
  // la feuille aussi, avant tout aperçu
  const b = banc({ monde: monde({ corps }) }); b.clic([62, 52]); assert.match(b.dit(), /^Ton bras, d'ici au bout : 31 cellules/); const c = banc({ monde: monde({ corps, coeurs: [{ x: 53, y: 52 }] }) }); c.clic([56, 52]); assert.match(c.dit(), /^Tout ton corps, sauf le cœur : 37 cellules/);
});

test('257 (b) : l\'Appel qui renverrait le bras se nomme, avec [Lever et rétracter] : le bras d\'abord, pour rentrer ce que l\'aperçu montrait, puis l\'Appel ; un Appel d\'ailleurs, ou qui part déjà, non', () => {
  const E = [{ numero: 3, x: 64, y: 78, t0: 100 }, { numero: 9, x: 90, y: 52, t0: 200 }], bras = BRAS.filter(c => c[1] >= 60), offre = (epingles, plus = {}) => { const a = apercu(bras, { plus: { epingles, ...plus } }); return a; };
  const a = offre(E); assert.equal(a.lignes[1], 'Ton Appel 1 le renverra : lève-le aussi.'); conforme(a.lignes[1]); assert.ok(!offre([E[1]]).lignes.some(l => /renverra/.test(l)));
  const deux = offre([E[0], { numero: 4, x: 60, y: 80, t0: 300 }]); assert.equal(deux.lignes[1], 'Tes Appels 1 et 2 le renverront : lève-les aussi.');
  // par les boutons de l'aperçu
  const b = a.b; b.clic([64, 60]); assert.ok(b.ctl.bouton('retracter')); let m = b.modele().fantome; assert.equal(net(m.leverRetracter), 'Lever et rétracter'); assert.match(net(m.texte), /Ton Appel 1 le renverra/); conforme(m.leverRetracter);
  assert.ok(b.ctl.bouton('leverRetracter')); assert.deepEqual(b.soumis, [{ type: 'rendre', x: 64, y: 60 }, { type: 'rappeler', epingle: 3 }]); assert.equal(resume(b), 'repos');
  const seul = offre([E[1]]).b; seul.clic([64, 60]); seul.ctl.bouton('retracter'); m = seul.modele().fantome; assert.equal(m.leverRetracter, undefined); assert.equal(seul.ctl.bouton('leverRetracter'), false); assert.deepEqual(seul.soumis, []);
  const leve = offre(E).b; leve.clic([64, 78]); assert.ok(leve.ctl.bouton('lever')); leve.clic([64, 60]); leve.ctl.bouton('retracter'); assert.doesNotMatch(net(leve.modele().fantome.texte), /renverra/, 'il part déjà');
});

test('257 (b) : à l\'écran, [Lever et rétracter] est un bouton de l\'aperçu, à côté d\'[Annuler] et de [Confirmer] ; sans Appel à lever, il n\'est pas là', () => {
  for (const [epingles, la] of [[[{ numero: 3, x: 64, y: 78, t0: 100 }], true], [[], false]]) {
    const { b } = apercu(BRAS.filter(c => c[1] >= 60), { plus: { epingles } }), document = creerDocument(), appuis = [], controle = { bouton: (n, k) => { appuis.push(n); return b.ctl.bouton(n, k); }, etat: () => b.etat() };
    const hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(823, 707, { u1: true, j2: true }); ecran.disposer(823, 707, { u1: true, j2: true });
    b.clic([64, 60]); b.ctl.bouton('retracter'); ecran.image(b.modele(), b.vue, b.camera, b.etat(), { solidite: 0, besoins: false }); const e = chercher(hud.racine, q => q.getAttribute('data-nom') === 'leverRetracter')[0];
    assert.equal(e?.hidden, !la); if (la) assert.equal(net(e.textContent), 'Lever et rétracter');
  }
});
