// (Décision 277 e, T2b-22) « 1 coupé, −1 S › », au téléphone debout, se touche : la ligne a le cadre des boutons. Elle flottait sans fond ni bord sur la carte ; v2 le faisait aussi.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8');
const regle = tete => { const i = css.indexOf(`\n${tete} {`); assert.ok(i > 0, tete); return css.slice(i, css.indexOf('}', i)); };
const valeur = (r, nom) => new RegExp(`[{;]\\s*${nom}: ([^;]+);`).exec(r)?.[1];

test('277 (e) : la ligne d\'un bras coupé, quand elle se touche, a le fond et le bord d\'un bouton', () => {
  const ligne = regle('.hud .etage2[data-touche="1"]'), bouton = regle('.hud button');
  for (const nom of ['background', 'border']) { assert.ok(valeur(bouton, nom), nom); assert.equal(valeur(ligne, nom), valeur(bouton, nom), nom); }
  assert.equal(valeur(ligne, 'pointer-events'), 'auto');
});
