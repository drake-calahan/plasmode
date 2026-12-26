// La page du jeu (index.html, lot C) : ses règles de style ne doivent pas atteindre les toiles du bandeau (hud.js).
// Défaut relevé au banc : la règle « #jeu canvas { position: absolute; inset: 0; width: 100%; height: 100% } », plus
// spécifique (sélecteur d'identifiant) que « .hud .planche canvas », étirait chaque image de la planche datée sur tout
// l'écran, par-dessus la carte de fin (§ 5.7). Seules les deux toiles de la page (#c, #lentilles), enfants directs de
// #jeu, reçoivent la règle plein écran.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const style = (html.match(/<style>([\s\S]*?)<\/style>/) ?? [])[1] ?? '';
const regles = [...style.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(m => ({ selecteurs: m[1].split(',').map(s => s.trim()), corps: m[2] }));

test('page : aucune règle de index.html n\'atteint une toile descendante quelconque de #jeu (planche, loupes)', () => {
  assert.ok(regles.length > 0, 'la feuille de style de la page est lue');
  for (const r of regles) for (const s of r.selecteurs) {
    if (!/canvas/.test(s)) continue;
    // « #jeu canvas » (descendant) toucherait les toiles du bandeau ; « #jeu > canvas » (enfant direct) ne les touche pas
    assert.ok(!/(^|\s)canvas\b/.test(s.replace(/>\s*canvas/g, '')), `sélecteur trop large : « ${s} »`);
  }
});

test('page : les deux toiles de la page sont des enfants directs de #jeu', () => {
  assert.match(html, /<div id="jeu">\s*<canvas id="c"><\/canvas>\s*<canvas id="lentilles"><\/canvas>/);
  assert.ok(regles.some(r => r.selecteurs.includes('#jeu > canvas') && /width:\s*100%/.test(r.corps)), 'la règle plein écran vise #jeu > canvas');
});
