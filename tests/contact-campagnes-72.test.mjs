// Décision 72 du cahier du J3 (tâche T5) : la proposition P1 de lot-t4.md (§ 5) portée dans le Scripté de Premier
// contact. Essai d'abord : les campagnes 4 et 10, que le Scripté de j3 perdait par la fin datée (finDatee à 7 199 ; T4,
// run 48877706546, bras S0), rejouées à l'état porté (Éveil, puis Le détour, puis Premier contact, par src/jeu/campagne.js),
// gagnent Premier contact. Mesuré sous P1 au run 48877706546 (bras P1, fin 7 200) : campagne 4 gagnée à 5 580, campagne 10
// à 6 360.
// - La campagne 4 se joue sous la fin datée de contact.json ; elle est gagnée avant 6 000 (la fin retenue par la décision 72).
// - La campagne 10 se joue sous la fin de 7 200 (celle de contact.json avant la décision 72), écrite ici : sous la fin de
//   6 000 elle s'arrête à Premier contact, dette datée au contrôle final du J3 (Z1, décision 72 ; docs/v2/j3/dette.md).
// Lent (≈ 15 à 30 s par campagne sous charge) ; au conteneur, une campagne à la fois, sous nice -n 19 :
//   nice -n 19 node --test --test-concurrency=1 tests/contact-campagnes-72.test.mjs
// Forme d'essai d'avant : tests/contact-campagnes-67.test.mjs de la branche essais/contact-2026-12-11 (T4, 8c0c92b,
// jamais fusionnée ; campagnes 4, 9 et 10, sans fin écrite).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { creerCampagne, finirLieu, graineDuLieu, LIEUX_ACTE_I } from '../src/jeu/campagne.js';

// la campagne de la graine g jusqu'à Premier contact compris ; `finContact` : la fin datée de Premier contact (celle du
// lieu si absente)
function jusquAuContact(g, finContact = null) {
  const lieux = {}; for (const n of LIEUX_ACTE_I) lieux[n] = lireLieu(n);
  if (finContact !== null) lieux.contact = { ...lieux.contact, fin: finContact };
  const c = creerCampagne({ graine: g, lieux }), issues = [];
  while (c.rang < LIEUX_ACTE_I.length) {
    const nom = LIEUX_ACTE_I[c.rang];
    const r = jouerScripte(nom, { graine: graineDuLieu(g, c.rang), source: lieux[nom], duree: lieux[nom].fin + 10, porte: c.porte ?? undefined });
    issues.push({ lieu: nom, etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.ticGagne ?? r.issue.tic });
    if (r.issue.etat !== 'gagne' || nom === 'contact') break;
    finirLieu(c, r.P);
  }
  return issues;
}

test('décision 72 du J3 : la campagne 4, à l\'état porté, gagne Premier contact avant 6 000 tics (5 580 sous P1 ; finDatee à 7 199 avant)', () => {
  const issues = jusquAuContact(4), contact = issues.find(x => x.lieu === 'contact');
  assert.ok(contact, `campagne 4 : Premier contact non atteint (${JSON.stringify(issues)})`);
  assert.equal(contact.etat, 'gagne', `campagne 4 : ${JSON.stringify(issues)}`);
  assert.ok(contact.tic < 6000, `campagne 4 : gagnée au tic ${contact.tic}`);
});

test('décision 72 du J3 : la campagne 10, à l\'état porté et sous la fin de 7 200, gagne Premier contact (6 360 sous P1 ; finDatee à 7 199 avant)', () => {
  const issues = jusquAuContact(10, 7200), contact = issues.find(x => x.lieu === 'contact');
  assert.ok(contact, `campagne 10 : Premier contact non atteint (${JSON.stringify(issues)})`);
  assert.equal(contact.etat, 'gagne', `campagne 10 : ${JSON.stringify(issues)}`);
});
