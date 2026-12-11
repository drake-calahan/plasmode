// J2-38 à Éveil (décision 62 d du J3 : relivraison des quatre lieux de l'acte I) : le Scripté d'Éveil, graines A à B,
// par tools/automates/scriptes.mjs (jouerScripte, options par défaut) ; une ligne par partie.
//   node essais/outils/eveil-t2.mjs A B > out/c-J2-38-eveil-scripte-A-B.jsonl
import { jouerScripte } from '../../tools/automates/scriptes.mjs';
import { empreintePartie } from '../../src/jeu/partie.js';
const [a, b] = process.argv.slice(2).map(Number);
for (let graine = a; graine <= b; graine++) {
  const t0 = performance.now(), r = jouerScripte('eveil', { graine });
  const gagne = r.issue.etat === 'gagne';
  console.log(JSON.stringify({ critere: 'J2-38', lieu: 'eveil', automate: 'scripte', variante: 'scripte', graine, issue: r.issue, gagne, ticGagne: r.ticGagne ?? null,
    empreinte: empreintePartie(r.P), temps: +((performance.now() - t0) / 1000).toFixed(2) }));
}
