// (Décision 224 a du J3, lot T2b-10) Ce qu'un trait de la Lame du joueur ôte à une rivale, la règle jouée dans une jumelle de la partie `P`, sans rien y changer : ses cellules parties, plus un par entaille.
import { creerJumelle, copierDans } from '../../src/jeu/partie.js';
import { couperEtranger } from '../../src/logique/coupe.js';
export function prises(P, c) {
  const J = creerJumelle(P); copierDans(J, P); const m = J.monde, avant = Uint8Array.from(m.proprio); m.evenements.length = 0; couperEtranger(m, { ...c, org: 1 });
  return avant.reduce((n, p, i) => n + (p === c.cible && m.proprio[i] !== p ? 1 : 0), 0) + m.evenements.filter(e => e.type === 'entaille').length;
}
