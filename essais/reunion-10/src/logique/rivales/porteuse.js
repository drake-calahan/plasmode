// PLASMODE v2 — la cellule qui porte une coupe annoncée (décision 215 d du cahier du J3, § 0.97, lot T2b-9) : celle d'où la rivale coupe, et que montrent les ciseaux. Tranchée, ou coupée de
// son cœur, la coupe tombe (rivale.js, suivreAnnonces). Ici, laquelle c'est, et la case où l'annonce se montre : la règle, la trame et l'événement n'ont que ces deux juges.
import { GENRES_INTENTION } from '../trame-format.js';

/** Un bout de coupe est accepté à deux pas droits d'une cellule d'elle (coupe.js, boutPres). */
const PORTEE = 2;

/**
 * La porteuse de l'annonce `l` ({ x, y, x1, y1, cible }) de `org` : une de ses cellules, hors de ses cœurs, qu'une Lame n'entame pas. D'abord celles que la cible voit ; parmi elles, celles à portée
 * d'un bout du trait, reliées à son cœur avant les restes gris ; sinon (la coupe part alors de son territoire) ses cellules reliées, puis les autres ; la plus proche du milieu du trait,
 * puis le plus petit indice. −1 sans cellule. Sans allocation.
 */
export function choisirPorteuse(monde, org, l) {
  const { L, tissu, tDelie } = monde, liste = org.liste, vu = monde.organismes[l.cible].revele, sx = l.x + l.x1, sy = l.y + l.y1;
  let r = -1, rang = 8, d = Infinity;
  for (let a = 0; a < org.n; a++) {
    const i = liste[a]; if (tissu[i] === 1) continue;
    const x = i % L, y = (i - x) / L, pres = Math.abs(x - l.x) + Math.abs(y - l.y) <= PORTEE || Math.abs(x - l.x1) + Math.abs(y - l.y1) <= PORTEE;
    const k = (vu[i] === 1 ? 0 : 4) + (pres ? 0 : 2) + (tDelie[i] < 0 ? 0 : 1), e = (2 * x - sx) * (2 * x - sx) + (2 * y - sy) * (2 * y - sy);
    if (k < rang || (k === rang && (e < d || (e === d && i < r)))) { r = i; rang = k; d = e; }
  }
  return r;
}

/** L'annonce `l` de `org` se tranche-t-elle, et sa cible voit-elle la cellule qui la porte ? La trame le dit (champ 24, cible négative). */
export function seTranche(monde, org, l) {
  const i = org.etatJ2.coupe.porteuse;
  return i >= 0 && l.genre === GENRES_INTENTION.coupeEtrangere && monde.organismes[l.cible].revele[i] === 1;
}
/** La case où l'annonce `l` se montre : sa porteuse si sa cible la voit, sinon l'endroit annoncé (les bouts de la coupe du gué ne sont pas entiers : la case en dessous). */
export const caseAnnonce = (monde, org, l) => (seTranche(monde, org, l) ? org.etatJ2.coupe.porteuse : Math.floor(l.y) * monde.L + Math.floor(l.x));
