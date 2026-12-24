// J2-38 à Éveil (relivraison des lieux de l'acte I, décision 62 d du J3) : le Scripté d'Éveil, graines a à b, par
// tools/automates/scriptes.mjs (jouerScripte, options par défaut), une ligne par partie à la forme que tools/verif-j3.mjs
// recompte (recompterJ238). tools/arene.mjs joue J2-38 aux lieux 2 à 4 seulement. Repris au lot S1-1a de l'outil d'essai de
// T2 (essais/outils/eveil-t2.mjs, branche essais/t2-2026-12-11). Sa fumée : tests/sondes-s1.test.mjs.
//   nice -n 19 node tools/sondes/j238-eveil.mjs a b
import { jouerScripte } from '../automates/scriptes.mjs';
import { empreintePartie } from '../../src/jeu/partie.js';

const [a, b] = process.argv.slice(2).map(Number);
if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b < a) { console.error('usage : j238-eveil.mjs a b (graines a à b)'); process.exit(2); }
for (let graine = a; graine <= b; graine++) {
  const r = jouerScripte('eveil', { graine });
  console.log(JSON.stringify({ critere: 'J2-38', lieu: 'eveil', automate: 'scripte', variante: 'scripte', graine, issue: r.issue, gagne: r.issue.etat === 'gagne',
    ticGagne: r.ticGagne ?? null, empreinte: empreintePartie(r.P) }));
}
