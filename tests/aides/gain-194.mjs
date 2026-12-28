// Une partie fabriquée, un pouls par trame, pour les essais du gain (décision 194 a, b, c du J3, cahier § 0.76) : chaque pouls est un livre de comptes, écrit aux champs 12, 18, 29 et 54
// comme la règle les écrit (bilan.js, comptes.js) ; tests/comptes-194.test.mjs compare la règle elle-même au monde.
import * as F from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { trameEveil, goutte } from './eveil-trame.mjs';

export const net = t => (t ?? '').replaceAll('\u00a0', ' ');
/** Le flocon du départ, sous le cœur (52, 52), et trois autres : le riche à droite, un en haut à gauche, un en bas. */
export const GISEMENTS = Object.freeze([
  { numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299, tenu: 1 }, { numero: 1, x: 80, y: 52, reste: 1404, resteInitial: 1404, tenu: 1 },
  { numero: 2, x: 34, y: 34, reste: 715, resteInitial: 715, tenu: 1 }, { numero: 3, x: 52, y: 84, reste: 520, resteInitial: 520, tenu: 1 },
]);
/** Les cellules du joueur : la goutte du cœur (`n` cellules) et neuf cellules sur chacun des flocons `sur`, reliées au cœur par une rangée. */
export function corpsSur(sur = [], n = 40) {
  const C = new Map(goutte(52, 52, n).map(c => [c.join(), c]));
  for (const g of sur) {
    const { x, y } = GISEMENTS[g], pas = Math.max(Math.abs(x - 52), Math.abs(y - 52));
    for (let k = 0; k <= pas; k++) { const c = [Math.round(52 + (x - 52) * k / pas), Math.round(52 + (y - 52) * k / pas)]; C.set(c.join(), c); if (k > 0) { const e = [c[0], c[1] + 1]; C.set(e.join(), e); } }
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) C.set([x + u, y + v].join(), [x + u, y + v]);
  }
  return [...C.values()];
}
/** Le livre `l` d'un pouls, en options de trame : { flocons: { numéro: S }, sol, pris, veines, tissu, pompe, combat, maigre, delie, rendue, scalpel, coeur, coupe, coupeElle, isolee, cede, trop, lampe, gene, autre, sel (champ 46), coeurMort (le reste de la ligne L7) }, tous positifs. */
export function livre(l) {
  const v = k => l[k] ?? 0, comptes = Array(F.CG_LARGEUR).fill(0), S = Object.values(l.flocons ?? {}).reduce((s, x) => s + x, 0), use = v('cede') / 2;
  for (const g in l.flocons ?? {}) comptes[F.CG_FLOCONS + Number(g)] = l.flocons[g];
  for (const [c, k] of [[F.CG_CEDE, 'cede'], [F.CG_PRIS, 'pris'], [F.CG_COUPE, 'coupe'], [F.CG_COUPE_ELLE, 'coupeElle'], [F.CG_ISOLEE, 'isolee'], [F.CG_SCALPEL, 'scalpel'], [F.CG_COEUR, 'coeur'], [F.CG_DELIE, 'delie'], [F.CG_RENDUE, 'rendue'], [F.CG_LAMPE, 'lampe'], [F.CG_GENE, 'gene'], [F.CG_AUTRE, 'autre']]) comptes[c] = v(k);
  const L = [S, v('sol'), v('veines') + v('tissu') + v('combat'), v('pompe'), v('maigre') + v('delie') + v('rendue') + v('scalpel') + v('coeur') + v('lampe') + v('gene') + v('autre') + v('sel'), 0, v('trop'), v('coupe') + v('coupeElle') + v('isolee') + v('coeurMort') + use];
  const revenu = L[0] + L[1], entretien = -(L[2] + L[3]), pertes = -(L[4] + L[6] + L[7]), echanges = v('pris') - use;
  return { bilan: { S: { revenu, entretien, pertes, echanges, surplus: revenu + entretien + pertes + echanges } }, lignes: { S: L }, s1: { comptes }, ...(v('sel') > 0 ? { j3: { autodigestion: [v('sel'), 0, 0] } } : {}) };
}
/** Un pouls ordinaire : + 10 S, un corps de 40 cellules sur le flocon du départ. `o` change ce qu'il dit ; hors du livre : `corps`, `m` (tissu d'une cellule, ou une fonction de sa place), `tresor`, `plafond`, `phi`, et toute option de trameEveil. */
export const pouls = (o = {}) => ({ flocons: { 0: 14 }, veines: 2, tissu: 1, pompe: 0, maigre: 1, ...o });
const DU_LIVRE = ['flocons', 'sol', 'pris', 'veines', 'tissu', 'pompe', 'combat', 'maigre', 'delie', 'rendue', 'scalpel', 'coeur', 'coupe', 'coupeElle', 'isolee', 'cede', 'trop', 'lampe', 'gene', 'autre', 'sel', 'coeurMort', 'm', 'tresor', 'plafond', 'phi', 'sucre', 'paye'];
/** La vue du pouls `p` au tic `tic` ; `sucre(x, y)` : le sucre du sol sous une cellule (1 partout sans lui) ; `paye` : ce que la Poussée en cours a payé, en S (champ 56 ; 0 sans elle). */
export function vueDe(lecteur, p, tic) {
  const reste = Object.fromEntries(Object.entries(p).filter(([k]) => !DU_LIVRE.includes(k))), tresor = p.tresor ?? 15, plafond = p.plafond ?? 15;
  const v = lecteur.lire(trameEveil({ gisements: GISEMENTS.map(g => ({ ...g })), corps: corpsSur(), coeurs: [{ x: 52, y: 52, tresor: [tresor, 0, 0], plafond: [plafond, 0, 0] }], resteSol: p.sucre ?? 1, ...reste, ...livre(p), tic }));
  v.tableauBord[F.TB_ENTRETIEN_VEINES] = p.veines ?? 0; v.tableauBord[F.TB_ENTRETIEN_TISSU] = p.tissu ?? 0;
  for (let i = 0; i < v.N; i++) if (v.proprio[i] === F.JOUEUR) v.cellules[i * F.CE_LARGEUR + F.CE_M] = typeof p.m === 'function' ? p.m(i % v.W, (i / v.W) | 0) : p.m ?? 1;
  v.phi[52 * v.W + 52] = p.phi ?? 1; v.cheminsPoussee[F.PP_PAYE] = Math.round(1000 * (p.paye ?? 0)); v.cheminsPoussee[F.PP_N] = p.paye === undefined ? 0 : 15;
  return v;
}
/** La partie des pouls `P`, vue depuis son premier tic (`debut` 0) ou reprise en route ; `entre(k)` : des trames de plus avant la fin du pouls k ([{ decalage, ...pouls }]). Rend ce que dit le modèle à chaque pouls. */
export function jouer(P, { debut = 0, entre = () => [], r = creerRessenti(), lecteur = F.creerLecteur() } = {}) {
  const dits = [], voir = (p, tic) => { const v = vueDe(lecteur, p, tic); r.trame(v); return v; };
  voir(P[0], debut * 60 + 1);
  P.forEach((p, k) => {
    const fin = (debut + k + 1) * 60 - 1;
    for (const e of entre(k)) voir({ ...p, ...e }, fin - 60 + e.decalage);
    const v = voir(p, fin), g = r.modele.gain;
    dits.push({ texte: net(g.texte), ton: g.ton, cause: g.cause === null ? null : { ...g.cause }, tresor: g.tresor, vu: g.feuille?.vu.map(net) ?? null, pourquoi: g.feuille?.pourquoi.map(net) ?? null, carnet: r.annonces().filter(a => a.cle === 'gain').length, vue: v });
  });
  return dits;
}
