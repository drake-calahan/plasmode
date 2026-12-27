// Lot T3-0 (docs/v2/s1/lot-t3-0.md) : la fumée de sa sonde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, evenements, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import * as REGLES from '../tools/sondes/regles-t30.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url));

test('fumée : tools/sondes/regles-t30.mjs (229 b) — chaque règle se charge, le fichier du jeu ne change pas, et une seule clé par règle', () => {
  const avant = readFileSync(new URL('../src/logique/lieux/dedale.json', import.meta.url), 'utf8');
  for (const r of Object.keys(REGLES.REGLES)) assert.doesNotThrow(() => creerPartie(REGLES.lieuDe(r), { graine: 1 }), r);
  assert.equal(REGLES.lieuDe('base').service, undefined); assert.equal(REGLES.lieuDe('usure').usure, 300); assert.equal(REGLES.lieuDe('usure').appelDroit, undefined);
  const t = REGLES.lieuDe('toutes'); assert.deepEqual([t.service, t.usure, t.appelDroit, t.curiositeDepart, t.tresorMinJoueur, t.notions.includes('priorite'), t.ordres.includes('tenir')], ['relatif', 300, 1, 0, 5, true, true]);
  assert.equal(readFileSync(new URL('../src/logique/lieux/dedale.json', import.meta.url), 'utf8'), avant);
});
test('fumée : le compteur voit un ordre du cœur arriver, un autre finir sans arriver, et une cellule partie sans ordre', () => {
  const P = creerPartie(REGLES.lieuDe('base'), { graine: 1 }), m = mondeDe(P), c = REGLES.compter(P), H = () => m.organismes[1].etat.coeurs[0]; evenements(P);
  const tics = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); c.voir(evenements(P)); } };
  tics(120); const seules = c.rendre().seules; assert.ok(seules > 0, 'au Dédale, la Curiosité à 1 pousse seule');   // (forme d'avant : le lieu livré, dont la Curiosité est à 0 depuis T3-1, décision 230 f)
  const vers = q => ({ type: 'deplacerCoeur', org: 1, coeur: 0, x: q % m.L, y: (q / m.L) | 0 }), autre = () => { const l = m.organismes[1].liste, h = H().cellule; for (let a = 0; a < m.organismes[1].n; a++) if (Math.abs(l[a] % m.L - h % m.L) + Math.abs(((l[a] / m.L) | 0) - ((h / m.L) | 0)) === 2) return l[a]; return -1; };
  soumettreJoueur(P, vers(autre())); tics(700); const o = c.rendre().ordres; assert.equal(o.arrives, 1, JSON.stringify(o));
  soumettreJoueur(P, vers(autre())); tics(2); const D = H().deplacement; assert.notEqual(D.actif, 0); D.x = 1; D.y = 1; tics(20);
  // (un mur : l'ordre finit sans arriver. Avant T3-1, il tombait ainsi dès que sa cible sortait du corps, et rien ne le disait ; maintenant il s'arrête et le dit : coeurArrete)
  assert.deepEqual([c.rendre().ordres.arrives, c.rendre().ordres.perdus], [1, 1]);
});
test('fumée : le résumé apparie les graines, et compte ce qui change', () => {
  const l = (regle, graine, etat) => ({ joueur: 'scripte', regle, graine, etat, tic: 100, avancement: 1, nees: 10, seules: 4, odeur: 2, pas: { commande: 3, faim: 1, refuge: 0, morceau: 0 }, faim: 5, faimPayable: 1, pouls: 10, ordres: { arrives: 1, perdus: 1, cours: 0 }, refus: 0, sansPhrase: 0, appels: 2, immobiles: 0, immobileS: 0 });
  const r = REGLES.resumer([l('base', 1, 'gagne'), l('base', 2, 'perdu'), l('service', 1, 'gagne'), l('service', 2, 'gagne')]);
  assert.deepEqual(r.map(x => [x.regle, x.gagnees, x.plus, x.moins, x.p, x.faim, x.faimPayable, x.pasSeul]), [['base', 1, 0, 0, 1, 50, 20, 1], ['service', 2, 1, 0, 1, 50, 20, 1]]);
  assert.equal(Math.round(1000 * REGLES.pSigne(9, 1)), 21);
  assert.equal(spawnSync(process.execPath, ['tools/sondes/regles-t30.mjs', '1-1', '--regles', 'rien'], { cwd: racine }).status, 2);
});
