// Lot U1e du J3, décision 138 (d) : sur lampe-30-fin, la bulle « Première fois · Délié » se peignait par-dessus la carte
// de fin (la bulle a z-index 3, la carte pleine aucun) et coupait son texte ; le relevé du banc, qui ne comptait pas les
// cartes pleines, disait 0. Une carte pleine montrée (titre, fin, page du carnet, aide : la classe cartePleine, sans
// l'attribut hidden) cache la bulle et son trait.
// Mutation qui doit faire échouer l'essai : la règle ôtée de STYLE.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STYLE } from '../src/interface/hud.js';

// (refondu, décisions 206 d et 208 b 4 : la bulle n'a plus de trait ; forme d'avant : la bulle et « .bulle-trait »)
test('U1e (d) : une carte pleine montrée cache la bulle de première rencontre (lampe-30)', () => {
  const css = STYLE.replace(/\s+/g, ' ');
  const sel = '.hud:has(> .cartePleine:not([hidden]))';
  for (const cible of ['.bulle']) {
    const re = new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} ${cible.replace('.', '\\.')}[ ,{][^}]*?\\{?[^}]*visibility: hidden`);
    assert.match(css, re, `${cible} cachée sous une carte pleine`);
  }
});
