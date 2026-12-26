// Lot T2b-1b (décisions 190, 191 c et 192 c du cahier du J3), points 3 à 5 : ce que l'écran dit et propose.
// - 3 : la fin d'une Route suit une odeur : l'écran dit « ta Route », au flocon et au carnet. Forme d'avant : « ton Appel » pour tout ordre.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { CORPS } from './aides/ordres-s2c1.mjs';

const W = 104, net = t => (t ?? '').replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Un ressenti nourri de trames fabriquées, tic après tic : `lire({ … })` rend la vue du tic suivant. */
function fil(base = {}) {
  const r = creerRessenti(), lecteur = creerLecteur(); let tic = 300;
  return { r, lire(o = {}, pas = 1) { tic += pas; const v = lecteur.lire(trameEveil({ corps: CORPS, tic, ...base, ...o })); r.trame(v); return v; } };
}
/** Les étiquettes du ressenti `r`, posées sur une page de 823 × 707. */
function posees(r) {
  const camera = creerCamera({ largeur: W, hauteur: W, j2: true });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  return { camera, l: placerRessenti(r.modele, camera, (x, y) => versEcran(camera, x + 0.5, y + 0.5), { mesurer: t => 8 * t.length }).etiquettes };
}

test('T2b-1b, 3 : une Route dont la fin suit une odeur — l\'étiquette et le carnet disent « ta Route » ; un Appel garde ses mots (161 k)', () => {
  const dits = type => {
    const f = fil({ epingles: [{ numero: 4, x: 68, y: 50, t0: 100, type }], ...(type === 4 ? { s1: { ordres: [[4, 0, 1, 0, 0, 1, 2, 60, 44, 68, 50, -1, -1, -1, -1, 1, 600]] } } : {}) });
    f.lire(); assert.deepEqual(f.r.annonces().filter(a => /odeur/.test(a.texte)), []);
    f.lire({ evenements: [{ type: 'odeurSuivie', a1: 4, a2: 1, a3: 50 * W + 68 }] });
    const l = [...posees(f.r).l.map(e => net(e.texte)), ...f.r.annonces().map(a => net(a.texte))].filter(t => /odeur/.test(t));
    for (const t of l) conforme(t);
    return l;
  };
  assert.deepEqual(dits(4), ['L\'odeur menait ici : ta Route finit à ce flocon', 'L\'odeur que suivait ta Route s\'est montrée : elle finit maintenant à ce flocon.']);
  assert.deepEqual(dits(1), ['L\'odeur menait ici : ton Appel prend ce flocon', 'L\'odeur que suivait ton Appel s\'est montrée : il va maintenant à ce flocon.']);
});
