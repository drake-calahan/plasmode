// Les ondes de la peau dans la caméra (cahier du J1, § 7.7, lot C) : avec `camera.ondes`, versEcran et versMonde passent
// par l'affichage courbé de la peau (peau.versEcran / peau.versLogique, docs/v2/peau.md), pour que la surcouche et les
// gestes tombent sur la cellule montrée ; sans elles, rien ne change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCamera, redimensionner, poserBoite, versEcran, versMonde, cellule } from '../src/interface/camera.js';
import { Peau } from '../src/v2/peau.js';

const CELL = 8;
function ondesDe(peau) {
  return {
    versLogique: (x, y) => { const l = peau.versLogique(x * CELL, y * CELL); return [l[0] / CELL, l[1] / CELL]; },
    versAffiche: (x, y) => { const a = peau.versEcran(x * CELL, y * CELL); return [a[0] / CELL, a[1] / CELL]; },
  };
}

test('caméra et ondes : aller-retour, écart montré, et sans ondes la projection linéaire', () => {
  const c = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(c, 823, 707);
  poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  const lin = versEcran(c, 60.5, 40.5);
  const peau = new Peau({ W: 104, H: 104, cell: CELL, agents: 1024, finesse: 1, graine: 4 });
  c.ondes = ondesDe(peau);
  let ecartMax = 0, ecartMoyen = 0, n = 0;
  for (let y = 10; y < 95; y += 5) for (let x = 10; x < 95; x += 5) {
    const p = versEcran(c, x + 0.5, y + 0.5), w = versMonde(c, p.x, p.y);
    assert.ok(Math.abs(w.x - x - 0.5) < 1e-4 && Math.abs(w.y - y - 0.5) < 1e-4, `aller-retour (${x}, ${y})`);
    assert.equal(cellule(c, p.x, p.y), y * 104 + x);
    delete c.ondes; const l = versEcran(c, x + 0.5, y + 0.5); c.ondes = ondesDe(peau);
    const e = Math.hypot(p.x - l.x, p.y - l.y) / c.echelle;
    ecartMax = Math.max(ecartMax, e); ecartMoyen += e; n++;
  }
  ecartMoyen /= n;
  assert.ok(ecartMoyen > 0.3 && ecartMax < 2, `écart montré moyen ${ecartMoyen.toFixed(2)}, au plus ${ecartMax.toFixed(2)} cellule`);
  delete c.ondes;
  assert.deepEqual(versEcran(c, 60.5, 40.5), lin);
});
