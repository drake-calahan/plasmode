// Tâche T2b-20, décision 254 (b), points 2 et 5 : fermer ce qui est ouvert ne donne pas un ordre que le joueur n'a pas visé. Point 2 : le toucher qui ferme une fiche n'appelle que sur un flocon montré, où il
// reste à manger ; sur une tache floue ou un flocon vide, il ferme et le dit, et le toucher suivant appelle (défaut 1 du second joueur neuf du dédale : son doigt fermait une fiche, une tache était dessous, et un bras
// partait dehors). Point 5 : un devis se refuse par un bouton. Les gestes et les boutons du joueur, sur des trames fabriquées (tests/aides/ordres-s2c1.mjs). Rapport : docs/v2/s1/lot-t2b-20.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { banc, resume, ETATS, appeler, EPINGLE, DEPART, FLOCON, TACHE, NU } from './aides/ordres-s2c1.mjs';
import { gisementDe, tacheDe } from '../src/interface/vue-ecran.js';
import { MESSAGES_GESTE } from '../src/interface/textes/ressenti.js';

// un flocon montré, plein ; et un autre, vide, dont le cercle est encore dessiné
const VIDE = [40, 70], FLOCONS = [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }, { numero: 1, x: 68, y: 52, reste: 234, resteInitial: 234 }, { numero: 2, x: VIDE[0], y: VIDE[1], reste: 0, resteInitial: 200 }];
const OUVRIR = {
  'une feuille d\'épingle': b => b.clic(EPINGLE), 'une feuille de rivale': b => b.clic([78, 70]), 'une loupe': b => b.clic([65.5, 52.5]), 'le panneau Pouls': b => { b.ctl.bouton('pouls'); return b; },
  'une feuille qui attend sa cible, refermée': b => { b.clic(EPINGLE); b.attendre(600); b.clic(NU); b.attendre(600); return b.clic(EPINGLE); },
};
const nouveau = (genre, o = {}) => banc({ genre, monde: { gisements: FLOCONS }, ...o });

test('254 b 2 : le toucher qui ferme une fiche n\'appelle que sur un flocon montré ; sur une tache floue ou un flocon vide, il ferme et le dit ; le toucher suivant appelle', () => {
  const temoin = nouveau('doigt'); assert.ok(tacheDe(temoin.vue, TACHE[1] * temoin.vue.W + TACHE[0]) >= 0 && gisementDe(temoin.vue, VIDE[1] * temoin.vue.W + VIDE[0]) >= 0, 'une tache, un flocon vide');
  for (const genre of ['doigt', 'souris']) for (const [nom, ouvrir] of Object.entries(OUVRIR)) {
    for (const [quoi, c, type] of [['la tache', TACHE, 'etendue'], ['le flocon vide', VIDE, 'gisement']]) {
      const b = nouveau(genre), cas = `${genre}, ${nom}, ${quoi}`; ouvrir(b); assert.notEqual(resume(b), 'repos', cas); b.attendre(600);
      b.clic(c); assert.deepEqual(b.soumis, [], `${cas} : rien ne part`); assert.equal(resume(b), 'repos', cas); assert.equal(b.ligne(), MESSAGES_GESTE.feuilleFermee, cas);
      b.clic(c); assert.deepEqual(b.soumis, [appeler(c, type)], `${cas} : le toucher suivant appelle`);
    }
    if (nom === 'une loupe') continue;   // le flocon est sous elle
    const b = nouveau(genre); ouvrir(b); b.attendre(600); b.clic(FLOCON); assert.deepEqual(b.soumis, [appeler(FLOCON, 'gisement')], `${genre}, ${nom} : le flocon montré, 157 b`); assert.equal(resume(b), 'repos');
  }
});

test('254 b 2 : la question d\'un Appel de trop : une tache touchée la ferme, un flocon montré la reprend ; un glisser du corps vers une tache reste un ordre', () => {
  const q = ETATS.question(); q.clic(TACHE); assert.deepEqual([q.soumis, resume(q), q.ligne()], [[], 'repos', MESSAGES_GESTE.questionFermee]);
  const r = ETATS.question(); r.clic(FLOCON); assert.deepEqual([r.soumis, resume(r)], [[], 'question']); assert.equal(r.etat().question.typeAppel, 'gisement');
  const g = ETATS.feuille(); g.glisser(DEPART, TACHE); assert.deepEqual([g.soumis, resume(g)], [[appeler(TACHE, 'etendue')], 'repos'], '155 b : un geste d\'ordre reste un ordre');
});
