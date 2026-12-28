// Décision 164 (d) du J3 (cahier, § 0.46) : trois mots vrais.
// 1. « 4 cellules usées au contact… » s'écrivait sur « Coupe d'Azur dans 6 s » (docs/v2/s1/captures/163a/1400-06-etiquette-touchee.jpg) : deux
//    toiles qui ne se connaissaient pas. La menace passe, l'autre attend ou se pose à côté.
// 2. « Ton cœur affamé avance seul… » se disait d'un cœur qui n'a pas faim : l'événement est le même (la règle de faim compte les pouls),
//    l'écran dit d'un cœur qu'il a faim quand son Trésor est vide et que son corps ne gagne rien (163 k).
// 3. La feuille d'une annonce d'Azur écrivait « Pourquoi » suivi de rien : elle dit la parade du moment. Ce qui pare vraiment, et ce qui ne
//    pare pas, se mesure : tools/sondes/parades-164.mjs.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-164.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerCarnetActe2 } from '../src/interface/carnet.js';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { doigt, pageDe, vueDe } from './aides/viser-163.mjs';

const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };
const CORPS = [...goutte(40, 52), ...segment(43, 52, 66, 52)], AZUR = [...segment(68, 40, 90, 40), ...segment(68, 41, 68, 60)].map(([x, y]) => [x, y, 2]);
/** Le front au contact d'Azur ; `annonce` : [genre, x, y, décompte] au champ 24. */
function monde({ annonce = null, libres = 1, tic = 300 } = {}) {
  const v = vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52 }], jetons: { libres }, tic, j2: codeAzur(CORPS.length, AZUR.length), corps: CORPS, etrangers: AZUR }));
  if (annonce) [2, annonce[0], annonce[1], annonce[2], 1, tic + annonce[3]].forEach((x, k) => { v.intentionsAutres[k] = x; });
  return v;
}
const G = F.GENRES_INTENTION, USEES = '1 cellule à toi et 3 d\'Azur s\'usent, une à toi tombe en moins de 18 s', COURT = '1 à toi, 3 d\'Azur s\'usent : 18 s';   // (refondu à la décision 172 (c), point 3 ; formes d'avant : « 4 cellules usées au contact, dont 1 à toi, la première tombe dans 3 pouls », « 4 usées, la première dans 3 pouls »)
const combat = (x, y, r = 1) => m => { m.tombes.push({ x, y, texte: USEES, court: COURT, soi: true, n: 3, x0: x - r, y0: y - r, x1: x + r, y1: y + r }); };
const recouvre = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

test('164 (d) : l\'annonce d\'Azur passe, l\'étiquette d\'un combat ne s\'écrit plus dessus', () => {
  let sur = 0, dites = 0;
  for (const taille of [[1400, 966], [823, 707], [390, 844]]) for (const [dx, dy] of [[0, 0], [0, 1], [0, 2], [1, 1], [-2, 1], [2, -1], [0, 3], [3, 0]]) {
    const vue = monde({ annonce: [G.coupeEtrangere, 66, 50, 60] }), b = doigt(vue, { camera: { cx: 66, cy: 50, echelle: 11, palier: 1 }, taille });
    const seule = pageDe(vue, b.camera, { modele: combat(66 + dx, 50 + dy) }), sans = pageDe(monde(), b.camera, { modele: combat(66 + dx, 50 + dy) });
    // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
    const annonce = seule.mots.find(m => m.texte === 'Azur te coupe dans 6 s'), ou = `${taille.join(' × ')}, combat à (${dx}, ${dy}) de l'annonce`;
    assert.ok(annonce, `${ou} : l'annonce est écrite`);
    assert.ok(seule.ecrits.some(e => e.texte === annonce.texte && e.x === annonce.x && e.y === annonce.y), `${ou} : tracée où le contrôle la lit`);
    const usee = s => s.scene.ressenti.etiquettes.filter(e => e.genre === 'tombe');
    assert.equal(usee(sans).length, 1, `${ou} : sans annonce, le combat se dit`);
    if (recouvre(usee(sans)[0], annonce)) sur++;
    for (const e of seule.scene.ressenti.etiquettes) { assert.ok(!recouvre(e, annonce), `${ou} : « ${e.texte} » (${e.x}, ${e.y}) sur « ${annonce.texte} » (${annonce.x}, ${annonce.y})`); dites++; }
  }
  assert.ok(sur >= 6, `la scène mord : ${sur} poses recouvraient l'annonce`);
  assert.ok(dites >= 12, `le combat se dit encore à côté : ${dites} sur 24`);
});

test('164 (d) : sans annonce écrite, les étiquettes du ressenti se posent où elles se posaient', () => {
  const pose = v => { const b = doigt(v, { camera: { cx: 66, cy: 50, echelle: 11, palier: 1 } }); return pageDe(v, b.camera, { modele: combat(66, 51) }).scene.ressenti.etiquettes; };
  // un Appel d'Azur posé (sans décompte) n'écrit rien : son épingle ne cache aucun mot
  assert.deepEqual(pose(monde({ annonce: [G.appelEtendue, 66, 50, -400] })), pose(monde()));
});

const E = F.EVENEMENTS;
/** La ligne de la première faim du cœur, dans une trame où son Trésor et le surplus du pouls sont ceux-là. */
function pasSeul({ tresor, surplus }) {
  const c = creerCarnetActe2({ lieu: 'dedale' });
  const v = vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52, tresor: [tresor, 0, 0], faim: 3 }], tic: 300, corps: CORPS, etrangers: [],
    bilan: { S: { surplus } }, evenements: [{ type: E.coeurAffame, a1: 0, a2: -1, a3: F.JOUEUR }] }));
  c.trame(v, 1, { notions: [] }); for (let t = 2; t < 60; t++) c.avancer(t);
  return c.historique.find(l => l.id === 'dedale.faim')?.texte ?? null;
}
// (refondu, lot T2b-1a, décision 191 a : au Dédale non plus il n'avance plus seul. Forme d'avant : « Ton cœur affamé avance seul, d'un pas par pouls : trop lent
// pour sortir à temps. Mène-le : [Déplacer le cœur]. », sans « affamé » quand il n'avait pas faim ; la règle du mot « a faim » est la même ; puis, décision 197 a, l'ordre
// est gratuit jusqu'au bout : « …, gratuit tant qu'il a faim. » et « …, gratuit tant qu'il en manque. » deviennent « …, c'est gratuit. »)
// (refondu, lot T3-1, décisions 230 a et c : au Dédale un cœur qui a de quoi payer paie ses pas, affamé ou non, et on l'envoie plus loin que son corps. Forme d'avant : « …, c'est gratuit. »)
test('164 (d) : « Ton cœur a faim », au Dédale, ne se dit que d\'un cœur qui a faim', () => {
  const suite = ' Il ne bouge que si tu le mènes : [Déplacer le cœur], même plus loin que ton corps.', peu = `Peu de sucre arrive à ton cœur.${suite}`;
  assert.equal(pasSeul({ tresor: 0, surplus: -4 }), `Ton cœur a faim.${suite}`);
  for (const o of [{ tresor: 31, surplus: -4 }, { tresor: 0, surplus: 12 }, { tresor: 40, surplus: 20 }]) assert.equal(pasSeul(o), peu, JSON.stringify(o));
  conforme(peu);
});

test('164 (d) : la feuille d\'une annonce d\'Azur dit la parade du moment ; « Pourquoi » n\'est plus vide', () => {
  const PREND = 'Elle ne prend que quelques cellules, mais ce qui est au-delà se détache un moment.';
  const attendus = [
    [G.coupeEtrangere, 60, 1, [PREND, 'Pour la parer : tranche son bras près d\'ici. Si elle ne touche plus cet endroit, sa coupe n\'a pas lieu.']],
    [G.coupeEtrangere, 60, 0, [PREND, 'Aucun Appel libre pour trancher son bras : laisse-la faire, ton corps se referme seul.']],
    [G.morsure, 60, 1, ['Elle ne mord que là où son corps touche le tien.', 'Pour la parer : tranche le bras qui te touche.']],
    [G.morsure, 60, 0, ['Elle ne mord que là où son corps touche le tien.', 'Pour la parer, il te faut un Appel libre : lève une épingle, puis tranche le bras qui te touche.']],
    // (refondu, lot T2b-1a, décision 182 a : une Poussée fait son chemin et n'engraisse plus le corps. Forme d'avant : « une Poussée ou une Morsure à toi »)
    [G.poussee, 60, 1, ['Son corps va pousser plus vite vers cette épingle.', 'Là où vous vous touchez, une Morsure à toi renforce tes cellules.']],
    [G.appelEtendue, -400, 1, ['Son corps pousse vers cette épingle.']],
  ];
  for (const [genre, decompte, libres, lignes] of attendus) {
    const vue = monde({ annonce: [genre, 66, 50, decompte], libres }), b = doigt(vue, { camera: { cx: 66, cy: 50, echelle: 11, palier: 1 } });
    if (decompte < 0) vue.intentionsAutres[5] = -1;
    const t = b.toucher(b.ecran(66, 50)); assert.equal(t.etat.feuille?.genre, 'epingleRivale', `genre ${genre}`);
    assert.deepEqual(t.hud().feuille.pourquoi, lignes, `genre ${genre}, ${libres} Appel libre`);
    for (const l of lignes) conforme(l);
  }
  // elle a faim et y vient manger (162 e) : la feuille dit comment l'en priver
  const vue = monde({ annonce: [G.appelGisement, 66, 50, -400] }); vue.intentionsAutres[5] = -1; vue.vivres[F.VI_FAIM] = 1;
  const b = doigt(vue, { camera: { cx: 66, cy: 50, echelle: 11, palier: 1 } }), dit = b.toucher(b.ecran(66, 50)).hud().feuille.pourquoi;
  // (refondu, décision 246 : son cœur mange encore ailleurs. Forme d'avant : « Elle a faim et vient manger ici. »)
  assert.deepEqual(dit, ['Elle vient manger ici.', 'Prends-lui la place, ou tranche le bras qui y va.']); dit.forEach(conforme);
});

test('164 (d) : le raid de Carmin dit la sienne ; aucune annonce datée ne laisse « Pourquoi » vide', async () => {
  const { feuilleEpingleRivale } = await import('../src/interface/textes/acte1.js');
  assert.deepEqual(feuilleEpingleRivale({ souche: 3, genre: G.raid, decompte: 100, libres: 2 }).pourquoi, ['Elle coupera ce pont. Un second chemin te garde la colonie.']);   // (refondu, lot T2b-1a ; avant : « Un second chemin te garde la colonie. Sinon, une Poussée vers le pont, puis une Morsure sur elle. » : la Poussée s'y refuse, bras déjà là)
  for (const [nom, genre] of Object.entries(G)) for (const libres of [0, 1]) for (const decompte of [-1, 60]) {
    const p = feuilleEpingleRivale({ souche: 2, genre, decompte, libres }).pourquoi;
    assert.ok(p.length > 0 && p.every(l => typeof l === 'string' && l.length > 0), `${nom}, ${libres}, ${decompte} : ${JSON.stringify(p)}`); p.forEach(conforme);
  }
});
