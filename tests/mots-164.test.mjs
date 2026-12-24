// Décision 164 (d) du J3 (cahier, § 0.46) : trois mots vrais.
// 1. « 4 cellules usées au contact… » s'écrivait sur « Coupe d'Azur dans 6 s » (docs/v2/s1/captures/163a/1400-06-etiquette-touchee.jpg) : deux
//    toiles qui ne se connaissaient pas. La menace passe, l'autre attend ou se pose à côté.
// 2. « Ton cœur affamé avance seul… » se disait d'un cœur qui n'a pas faim : l'événement est le même (la règle de faim compte les pouls),
//    l'écran dit d'un cœur qu'il a faim quand son Trésor est vide et que son corps ne gagne rien (163 k).
// 3. La feuille d'une annonce d'Azur écrivait « Pourquoi » suivi de rien : elle dit la parade du moment. Ce qui pare vraiment, et ce qui ne
//    pare pas, se mesure : tools/sondes/parades-164.mjs.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-164.mjs.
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
const G = F.GENRES_INTENTION, USEES = '4 cellules usées au contact, dont 1 à toi, la première tombe dans 3 pouls', COURT = '4 usées, la première dans 3 pouls';
const combat = (x, y, r = 1) => m => { m.tombes.push({ x, y, texte: USEES, court: COURT, soi: true, n: 3, x0: x - r, y0: y - r, x1: x + r, y1: y + r }); };
const recouvre = (a, b) => Math.abs(a.x - b.x) < (a.l + b.l) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

test('164 (d) : l\'annonce d\'Azur passe, l\'étiquette d\'un combat ne s\'écrit plus dessus', () => {
  let sur = 0, dites = 0;
  for (const taille of [[1400, 966], [823, 707], [390, 844]]) for (const [dx, dy] of [[0, 0], [0, 1], [0, 2], [1, 1], [-2, 1], [2, -1], [0, 3], [3, 0]]) {
    const vue = monde({ annonce: [G.coupeEtrangere, 66, 50, 60] }), b = doigt(vue, { camera: { cx: 66, cy: 50, echelle: 11, palier: 1 }, taille });
    const seule = pageDe(vue, b.camera, { modele: combat(66 + dx, 50 + dy) }), sans = pageDe(monde(), b.camera, { modele: combat(66 + dx, 50 + dy) });
    const annonce = seule.mots.find(m => m.texte === 'Coupe d\'Azur dans 6 s'), ou = `${taille.join(' × ')}, combat à (${dx}, ${dy}) de l'annonce`;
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
/** La ligne du premier pas seul du cœur, dans une trame où son Trésor et le surplus du pouls sont ceux-là. */
function pasSeul({ tresor, surplus }) {
  const c = creerCarnetActe2({ lieu: 'dedale' });
  const v = vueDe(descriptionEveil({ gisements: [], taches: [], epingles: [], coeurs: [{ x: 40, y: 52, tresor: [tresor, 0, 0], faim: 3 }], tic: 300, corps: CORPS, etrangers: [],
    bilan: { S: { surplus } }, evenements: [{ type: E.coeurDeplace, a1: 0, a2: 500, a3: F.CAUSES_DEPLACEMENT.faim }] }));
  c.trame(v, 1, { notions: [] }); for (let t = 2; t < 60; t++) c.avancer(t);
  return c.historique.find(l => l.id === 'dedale.faim')?.texte ?? null;
}
test('164 (d) : « Ton cœur affamé avance seul » ne se dit que d\'un cœur qui a faim', () => {
  const suite = ' avance seul, d\'un pas par pouls : trop lent pour sortir à temps. Mène-le : [Déplacer le cœur].';
  assert.equal(pasSeul({ tresor: 0, surplus: -4 }), `Ton cœur affamé${suite}`);
  for (const o of [{ tresor: 31, surplus: -4 }, { tresor: 0, surplus: 12 }, { tresor: 40, surplus: 20 }]) assert.equal(pasSeul(o), `Ton cœur${suite}`, JSON.stringify(o));
  conforme(`Ton cœur${suite}`);
});
