// Tâche S1-2c3 (docs/v2/s1/lot-s1-2c3.md) : les fumées de ses sondes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mesurerCoeurMerci } from '../tools/sondes/coeur-merci-s2c3.mjs';

test('fumée : tools/sondes/coeur-merci-s2c3.mjs refait le journal du cœur à la merci d\'Azur, celui de tests/donnees/s1-2c3-coeur-merci-g5.json ; arrêtée avant, elle dit « jamais »', () => {
  const garde = JSON.parse(readFileSync(new URL('./donnees/s1-2c3-coeur-merci-g5.json', import.meta.url), 'utf8')), r = mesurerCoeurMerci(garde.graine);
  assert.deepEqual([r.graine, r.ticMerci, r.journal], [garde.graine, garde.ticMerci, garde.journal]);
  assert.deepEqual(mesurerCoeurMerci(5, { fin: 60 }), { graine: 5, ticMerci: null, journal: [] });
});
