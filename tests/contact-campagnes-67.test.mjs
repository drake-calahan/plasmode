// Essai de la décision 67 (a) du cahier du J3 (tâche T4 ; branche essais/contact-2026-12-11, jamais fusionnée) : les trois
// campagnes que le Scripté de Premier contact perdait par la fin datée (4, 9 et 10, conception-detour.md § 4.1 et § 4.2),
// rejouées à l'état porté (Éveil, puis Le détour, puis Premier contact, par src/jeu/campagne.js), doivent gagner Premier
// contact. Lent (≈ 15 s par campagne sous charge) : à jouer seul, une campagne à la fois, sous nice -n 19 :
//   nice -n 19 node --test --test-concurrency=1 tests/contact-campagnes-67.test.mjs
// La correction se joue en copiant essais/outils/politique-contact-67.js sur src/interface/automates/politique-contact.js
// (variable OPT, « a1,a2,c » par défaut : la décision telle qu'écrite).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../src/jeu/campagne.js';

function jusquAuContact(g) {
  const lieux = {}; for (const n of LIEUX_ACTE_I) lieux[n] = lireLieu(n);
  const c = creerCampagne({ graine: g, lieux }), issues = [];
  while (c.rang < LIEUX_ACTE_I.length) {
    const nom = LIEUX_ACTE_I[c.rang];
    const r = jouerScripte(nom, { graine: graineDuLieu(g, c.rang), duree: lieux[nom].fin + 10, porte: c.porte ?? undefined });
    issues.push({ lieu: nom, etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.ticGagne ?? r.issue.tic });
    if (r.issue.etat !== 'gagne' || nom === 'contact') break;
    finirLieu(c, r.P);
  }
  return issues;
}

for (const g of [4, 9, 10]) {
  test(`décision 67 (a) du J3 : la campagne ${g}, à l'état porté, gagne Premier contact`, () => {
    const issues = jusquAuContact(g), contact = issues.find(x => x.lieu === 'contact');
    assert.ok(contact, `campagne ${g} : Premier contact non atteint (${JSON.stringify(issues)})`);
    assert.equal(contact.etat, 'gagne', `campagne ${g} : ${JSON.stringify(issues)}`);
  });
}
