// Décision 155 (g) du J3, défaut D7 du joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1.md) : à Premier contact, un glisser du corps relâché
// dans le cercle « Azur », entre deux de ses fils, posait un Appel au sol. Sans épingle ni flocon sous le doigt, c'est une Morsure
// sur la cellule d'Azur visible la plus proche du doigt. Trames fabriquées, à la souris et au doigt.
// (refondu à la décision 163 a : elle se vise à PORTEE_PEAU de ses cellules, cercle ou non, et une cellule à toi plus proche passe
// avant elle. Formes d'avant, citées à leur ligne ; tout le reste est inchangé. La règle entière : tests/viser-163.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], AZUR = [...segment(72, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
const NOTIONS = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'priorite', 'tenir'];

// le cercle « Azur » est centré sur sa cellule (78, 60), large de `r` cellules ; le doigt part du corps et se lève en `a`
function glisser(a, { genre = 'souris', notions = NOTIONS, r = 4, repere = false, cercle = true, monde = {} } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }), soumis = [], lances = [], e = ([x, y]) => versEcran(camera, x + 0.5, y + 0.5);
  redimensionner(camera, 1400, 966); poserBoite(camera, { cx: 60, cy: 52, rayon: 50 });
  const ctl = creerControle({ camera, notions, priorite: true, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c) });
  ctl.trame(creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, tic: 300, j2: codeAzur(CORPS.length, AZUR.length), ...monde })));
  const q = e([78, 60]), d = e([62, 52]), f = e(a);
  if (cercle) ctl.etiquettes({ x: q.x, y: q.y, r: r * camera.echelle, repere, etiquette: { x: q.x + 200, y: q.y, l: 50, h: 20, cachee: false } });
  let t = 1000;
  const p = (phase, z) => ctl.gestes.pointeur({ phase, id: 1, x: z.x, y: z.y, t: t += 20, genre, bouton: 0 });
  p('bas', d); for (let k = 1; k <= 5; k++) p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 });
  const ruban = ctl.etat().ruban?.genre; p('haut', f);
  return { ruban, appels: soumis.filter(c => c.type === 'appeler').map(c => [c.x, c.y]), mordre: lances.filter(c => c.type === 'mordre').map(c => [c.cible, c.x, c.y]) };
}

test('155 g : un glisser du corps relâché dans le cercle « Azur », sur le sol, est une Morsure sur sa cellule visible la plus proche du doigt ; le ruban le dit avant', () => {
  for (const genre of ['souris', 'doigt']) {
    assert.deepEqual(glisser([76, 58], { genre }), { ruban: 'morsure', appels: [], mordre: [[2, 76, 60]] }, genre);
    assert.deepEqual(glisser([80, 62], { genre }).mordre, [[2, 80, 60]], genre);
  }
  // relâché sur sa propre part du corps, dans le cercle : un Appel (163 a). Forme d'avant : « Azur encore », .mordre à [[2, 78, 60]]
  const surToi = glisser([78, 58], { monde: { corps: [...CORPS, [78, 58]] } });
  assert.deepEqual([surToi.ruban, surToi.mordre], ['appel', []]);
  // au milieu du cercle, plus loin d'elle que sa peau : il la vise encore
  assert.deepEqual(glisser([78, 56]).mordre, [[2, 78, 60]]); assert.deepEqual(glisser([78, 56], { cercle: false }).appels, [[78, 56]]);
});

test('155 g : hors du cercle, sur le repère d\'une Azur pas encore vue, sans la Morsure ouverte, ou sur une épingle ou un flocon dans le cercle, le glisser reste un Appel ; sur une cellule d\'Azur, sa Morsure', () => {
  const appel = (o, a = [76, 58]) => { const r = glisser(a, o); assert.deepEqual([r.ruban, r.mordre], ['appel', []]); return r.appels; };
  assert.deepEqual(appel({}, [78, 50]), [[78, 50]], 'hors du cercle');
  // (163 a) formes d'avant : { repere: true } avec Azur vue à 2 cellules, et { cercle: false } au même point, donnaient [[76, 58]]
  assert.deepEqual(appel({ repere: true, monde: { etrangers: [] } }), [[76, 58]], 'le repère en pointillé : une direction');
  assert.deepEqual(appel({ repere: true }, [78, 56]), [[78, 56]], 'le repère ne vise rien, plus loin que sa peau');
  assert.deepEqual(glisser([76, 58], { cercle: false }).mordre, [[2, 76, 60]], 'sans cercle, sa peau suffit');
  assert.deepEqual(appel({ notions: NOTIONS.filter(n => n !== 'morsure') }), [[76, 58]]);
  assert.equal(appel({ monde: { epingles: [{ numero: 3, x: 76, y: 58, t0: 100 }] } }).length, 1, 'une épingle sous le doigt');
  assert.deepEqual(appel({ monde: { gisements: [{ numero: 0, x: 76, y: 58, reste: 100, resteInitial: 100 }] } }), [[76, 58]], 'un flocon sous le doigt');
  assert.deepEqual(glisser([78, 60]).mordre, [[2, 78, 60]]);
});
