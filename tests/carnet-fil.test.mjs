// Décision 94 (f) du J3 (lot I2b) : le texte de l'événement d'interface `filIndisponible` au carnet. Le portail
// (src/jeu/portail.js) publie { type: 'filIndisponible', raison } quand le fil de la logique ne s'ouvre pas et que la
// logique reste au fil principal (décision 12 du J3, lot C4) ; la page (principal.js) le passe au carnet du J1, qui le dit
// une fois par partie, en ligne de 6 s au bas du disque (voix « aparté » : une ligne à durée fixe), avec son texte de
// LIGNES_PAGE (textes/eveil.js). Le texte est un Choix du lot I2b, porté au directeur ; il passe le lexique, et ne dit
// aucun mot interdit au carnet. Ce qui ne se voit qu'à l'image (la ligne sur la page au banc ?fil=1) va au banc B1.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerCarnet } from '../src/interface/carnet.js';
import { LIGNES_PAGE, APARTES, CONSEILS } from '../src/interface/textes/eveil.js';
import { relever } from './aides/lexique.mjs';

const memoire = () => { const m = new Map(); return { lire: k => m.get(k) ?? null, ecrire: (k, v) => m.set(k, v) }; };

test('94 (f) : filIndisponible a son texte au carnet, qui passe le lexique sans mot interdit au carnet', () => {
  const t = LIGNES_PAGE.filIndisponible;
  assert.equal(typeof t, 'string');
  assert.ok(t.length > 0 && t.length <= 80, `une ligne courte (${t.length} signes)`);
  assert.deepEqual(relever(t), [], 'le lexique');
  assert.deepEqual(relever(t, { carnet: true }), [], 'aucun mot interdit au carnet');
  assert.ok(!Object.values(APARTES).includes(t) && !Object.values(CONSEILS).includes(t), 'un texte à lui');
});

test('94 (f) : le carnet du J1 dit filIndisponible une fois par partie, en ligne de 6 s ; un autre événement d\'interface ne dit rien', () => {
  const c = creerCarnet({ memoire: memoire() });
  assert.equal(c.evenement({ type: 'inconnu' }, 0), false, 'un événement inconnu est ignoré');
  assert.equal(c.evenement({ type: 'filIndisponible', raison: 'le fil ne répond pas' }, 1), true);
  const l = c.avancer(1.5);
  assert.ok(l, 'une ligne');
  assert.equal(l.cle, 'filIndisponible');
  assert.equal(l.texte, LIGNES_PAGE.filIndisponible);
  assert.equal(l.voix, 'aparte');
  assert.equal(l.fin - l.debut, 6, '6 s');
  assert.equal(c.evenement({ type: 'filIndisponible', raison: 'encore' }, 2), true);
  c.avancer(20);
  assert.equal(c.historique().filter(h => h.cle === 'filIndisponible').length, 1, 'une fois par partie');
});

test('94 (f) : la page passe au carnet les événements du portail (principal.js, au commencement de la partie)', () => {
  const src = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  const debut = src.indexOf('function commencer()'), corps = src.slice(debut, src.indexOf('\n  }\n', debut));
  assert.ok(debut > 0, 'commencer()');
  assert.match(corps, /for \(const e of evenementsFil\) carnet\.evenement\(e, temps\)/, 'commencer() passe evenementsFil au carnet');
});
