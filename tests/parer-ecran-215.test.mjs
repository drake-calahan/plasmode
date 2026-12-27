// Décision 215 (d) du cahier du J3 (§ 0.97), lot T2b-9, à l'écran : toucher l'annonce d'une coupe d'Azur (ses ciseaux) tranche la cellule qui la porte, tout de suite. Quand ta Lame ne le peut
// pas, l'écran dit pourquoi en une ligne, dès l'annonce si aucun Appel n'est libre ; et il dit ce que l'annonce est devenue. La règle : tests/coupe-paree-215.test.mjs.
// Formes d'avant : le toucher ouvrait la feuille de l'annonce, dont la parade était un conseil (« tranche son bras près d'ici ») ; une annonce tombée se jugeait à l'endroit visé (203 d).
// Mutations : tools/sondes/mutations-t2b9.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerRessenti, direRessenti } from '../src/interface/ressenti.js';
import { creerCarnet, avecAnnonces, DUREE_LIGNE } from '../src/interface/carnet.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { doigt, griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, G = F.GENRES_INTENTION, net = t => t.replaceAll('\u00a0', ' '), conforme = t => { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.doesNotMatch(t, /—|–/); };
const MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], BRAS = segment(66, 52, 84, 52), P = [66, 52], TIC = 300, FIN = 360;
/** Une trame : ton bras jusqu'en (64, 52), celui d'Azur à partir de (66, 52), l'annonce portée par sa cellule `en` ; `cible` négative : elle se tranche (docs/v2/trame.md, champ 24). */
function lire({ tic = TIC, corps = MOI, elle = BRAS, en = P, fin = FIN, cible = -F.JOUEUR, libres = 2, coupes = 0, annonce = true, autres = [], gris = [], s1 = {}, ...o } = {}) {
  const l = F.creerLecteur().lire(trameEveil({ corps, etrangers: elle.map(([x, y]) => [x, y, AZUR]), gisements: [], taches: [], epingles: [], jetons: { libres }, tic, delie: { n: 0, x: 0 },
    j2: { ...codeAzur(corps.length, elle.length), intentionsAutres: [...(annonce ? [[AZUR, G.coupeEtrangere, en[0], en[1], cible, fin]] : []), ...autres] }, s1: { coups: [coupes, 3 * coupes, 0, 0], ...s1 }, ...o }));
  l.revele.fill(1); return griser(l, gris);
}
const VUE = { camera: { cx: 62, cy: 52, echelle: 13.5, palier: 3 } };
const refus = r => net(r.hud().messageRefus?.texte ?? r.hud().refus?.texte ?? '');
/** Le trait passe-t-il à une cellule et demie de (x, y), le rayon de la Lame ? */
function passe(c, [x, y]) {
  const u = c.x1 - c.x0, v = c.y1 - c.y0, t = Math.max(0, Math.min(1, ((x - c.x0) * u + (y - c.y0) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - c.x0 - t * u, y - c.y0 - t * v) <= 1.5;
}

test('215 (d) : toucher l\'annonce tranche la cellule qui la porte : un ordre, sans aperçu ni feuille', () => {
  const d = doigt(lire(), VUE), r = d.toucher(d.ecran(...P));
  assert.equal(r.soumis.length, 1); const [c] = r.soumis;
  assert.deepEqual([c.type, c.cible, r.lances.length, r.etat.feuille, r.etat.loupe], ['couper', AZUR, 0, null, null]);
  assert.ok(passe(c, P), 'la Lame passe par elle');
  // au doigt, à côté : le même geste ; une annonce qui ne se tranche pas (cible positive), non : sa feuille, comme avant
  const e = doigt(lire(), { ...VUE, genre: 'doigt' }), [x, y] = e.ecran(...P); assert.equal(e.toucher([x, y - 14]).soumis[0]?.type, 'couper');
  const f = doigt(lire({ cible: F.JOUEUR }), VUE), s = f.toucher(f.ecran(...P)); assert.deepEqual([s.soumis.length, s.etat.feuille?.genre], [0, 'epingleRivale']);
});
