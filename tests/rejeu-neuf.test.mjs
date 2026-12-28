// PLASMODE v2 — les parties des joueurs neufs se rejouent telles qu'à leur écran (décision 186 i du cahier du J3 ; tâche S1-2f). Des essais lisent les
// quatre parties de Premier contact des quatrième et cinquième joueurs neufs. Leurs empreintes (toutes les cellules, tous les dix tics) sont prises sur la
// version qu'ils ont jouée : 793778c pour les graines 13 et 14, 0686d939 pour 21 et 22, où le rejeu est celui de leur écran, sans un écart de cellule
// (docs/v2/s1/neuf-s1-1-d.md et neuf-s1-1-e.md). Avant 186, Azur y suivait sa conduite d'aujourd'hui : depuis 171, la partie 22 n'était plus la leur dès le tic 60.
import test from 'node:test';
import assert from 'node:assert/strict';
import { rejouerNeuf, partieNeuve, empreinteCellules, PAS_EMPREINTE } from './aides/rejeu-neuf.mjs';

// aucune règle du corps ne fait encore diverger ces parties : la borne de chacune est sa fin. Si une décision en fait diverger une, sa ligne prend le premier
// tic où elle le fait et cite la décision, et les essais qui lisent plus loin en changent (186 i)
const PARTIES = [['d', 13, 3147], ['d', 14, 3027], ['e', 21, 4601], ['e', 22, 3381], ['g', 42, 1811]];   // (décision 199 : la partie 42 du septième, jouée sur 86a410d9)
for (const [joueur, graine, borne] of PARTIES) test(`186 (i) : la partie ${graine} rejouée est celle de l'écran, cellule pour cellule, jusqu'au tic ${borne}`, () => {
  const d = partieNeuve(graine, joueur), E = d.empreintes.split(' ');
  let k = 0;
  rejouerNeuf(graine, { joueur, fin: borne, suivre(m) {
    if (m.tic % PAS_EMPREINTE !== 0) return true;
    assert.equal(empreinteCellules(m), E[k++], `la partie n'est plus la sienne au tic ${m.tic}`);
    return true;
  } });
  assert.equal(d.fin, borne); assert.equal(k, Math.floor(borne / PAS_EMPREINTE), 'toutes les empreintes lues');
});

test('186 (i) : les ordres d\'Azur rendus sont ceux qu\'elle a donnés ; sa conduite se tait, et reprend au tic demandé', () => {
  const d = partieNeuve(21, 'e'), donnes = [];
  const relever = m => { for (const type of ['appeler', 'couper', 'mordre', 'pousser', 'rappeler', 'regler']) { const f = m.executeurs[type]; m.executeurs[type] = (monde, c) => { if (c.org === 2) donnes.push([monde.tic, c.type]); f(monde, c); }; } };
  let pose = false;
  rejouerNeuf(21, { joueur: 'e', suivre(m) { if (!pose) { pose = true; relever(m); } return true; } });
  assert.deepEqual(donnes, d.azur.filter(([t, a]) => t > 1 && a.type !== undefined).map(([t, a]) => [t, a.type]));
  // relevés jusqu'à 2 000 seulement : après, elle décide, et sa feuille (champ 25) l'écrit ; avant, elle reste vide
  const feuille = m => m.organismes[2].etatJ2.feuille;
  let avant = null, apres = null;
  rejouerNeuf(21, { joueur: 'e', azur: 2000, fin: 2033, suivre(m) { if (m.tic === 2001) avant = feuille(m).U; apres = feuille(m).U; return true; } });
  assert.equal(avant, 0, 'sa conduite se tait'); assert.notEqual(apres, 0, 'sa conduite a repris');
});
