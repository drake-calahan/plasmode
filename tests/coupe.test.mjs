// Émergence (cahier des charges, § 6, test 4) : une coupe de tronc est contournée s'il existe une boucle. Expérience 5
// du prototype (exp-coupe.mjs) : à 420 s de la partie de référence, on coupe (rayon 1,6) la veine épaisse la plus chargée
// dont la coupe laisse tous les gisements reliés au cœur par des veines épaisses (une autre route existe : « boucle »),
// et on compare pendant 180 s la livraison au cœur à celle de la même partie sans coupe (le témoin, repris d'un
// instantané). Prototype à la même convergence (P="tol=1e-5", graines 1 à 5, 7 et 8) : livraison au moins 99 % du
// témoin sur chaque fenêtre (au moins 91 % à son réglage par défaut, graines 7 et 8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, instantane, restaurer } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { reliesEpais, candidatsCoupe, boucleEtPont, fluxVers } from './mesures.mjs';

const RAYON = 1.6, FENETRES = [[1, 10], [11, 30], [31, 60], [61, 180]];

/** Joue 180 s avec le joueur scripté ; rend le sucre livré au cœur pendant chaque seconde (indice 1 à 180). */
function suivre(monde, org, joueur, apresPremierTic = () => {}) {
  const livre = [0]; let avant = org.etat.cumul.coeur[0];
  for (let t = 1; t <= 1800; t++) {
    joueur.tic(); avancer(monde);
    if (t === 1) apresPremierTic();
    if (t % 10) continue;
    const c = org.etat.cumul.coeur[0]; livre.push(c - avant); avant = c;
  }
  return livre;
}
const moyenne = (l, a, b) => { let s = 0; for (let k = a; k <= b; k++) s += l[k]; return s / (b - a + 1); };

test('émergence : une coupe de tronc est contournée s\'il existe une boucle (partie de référence, coupe à 420 s, 5 graines)', () => {
  for (const graine of [1, 2, 3, 4, 5]) {
    const { monde, org } = sceneReference({ graine }), joueur = creerJoueurPrototype(monde, org);
    for (let t = 0; t < 4200; t++) { joueur.tic(); avancer(monde); }
    const photo = instantane(monde), cand = candidatsCoupe(monde, org, RAYON), c = cand.boucle;
    assert.ok(c && cand.pont, `graine ${graine} : une veine de tronc doublée par une autre route, et un pont`);
    assert.ok(cand.pont.perdus >= 1, 'couper un pont délie au moins un gisement');
    const temoin = suivre(monde, org, joueur);
    // la même partie, coupée
    const s = sceneReference({ graine }); restaurer(s.monde, photo);
    const j = creerJoueurPrototype(s.monde, s.org), avant = reliesEpais(s.monde, s.org).gisements;
    // (regler ne règle plus rayonCoupe, cahier du jalon 1, § 7.4, tâche 10 : le paramètre est posé avant le tic de la coupe,
    // comme la commande le faisait au début de ce tic)
    s.org.P.rayonCoupe = RAYON;
    soumettre(s.monde, { type: 'couper', org: s.org.id, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 });
    let apres = null;
    const livre = suivre(s.monde, s.org, j, () => { apres = reliesEpais(s.monde, s.org).gisements; });
    const coupe = s.monde.evenements.find(e => e.type === 'coupe');
    const m = `graine ${graine} : coupe de (${c.x0}, ${c.y0}) à (${c.x1}, ${c.y1}), ${coupe.cellules} cellules`;
    assert.ok(coupe.cellules >= 3, m);
    // le reroutage est immédiat : aucun gisement ne perd sa liaison par veines épaisses
    assert.deepEqual(apres, avant, m);
    // (un témoin qui ne livre rien sur une fenêtre est un échec explicite, et non un rapport 0/0)
    for (const [a, b] of FENETRES) assert.ok(moyenne(temoin, a, b) > 0, `${m} : le témoin ne livre rien au cœur de ${a} à ${b} s`);
    // prototype à la même convergence : au moins 0,99 sur chaque fenêtre ; portage : de 0,979 à 1,035 (graines 1 à 5 ;
    // de 0,979 à 1,057 sur les graines 1 à 10). Le seuil était 0,9 : une perte de 10 % de la livraison passait.
    const rapports = FENETRES.map(([a, b]) => moyenne(livre, a, b) / moyenne(temoin, a, b));
    assert.ok(rapports.every(r => r >= 0.97), `${m} : livraison / témoin ${rapports.map(r => r.toFixed(3)).join(' / ')}`);
  }
});

// Le test ci-dessus suit l'expérience du prototype, mais il ne distingue pas une boucle d'un pont : sa « boucle » est
// seulement une coupe qui ne délie aucun gisement (souvent une branche sans issue), et une coupe de pont garde elle aussi
// 90 % de la livraison sur 3 graines sur 5 (le cœur prélève ce qui lui arrive, d'où qu'il vienne). Ici, sur le même
// instantané, une vraie boucle (la veine coupée est sur un cycle de veines épaisses, et la route de contournement, de
// 20 pas au plus, est une boucle du réseau et non le tour du corps : boucleEtPont) et un pont, coupés chacun dans sa
// copie, et le même critère de contournement pour les deux, mesuré sur 30 s contre le témoin :
//   - une route de veines épaisses relie les deux bouts du tronc coupé hors de la zone de coupe (la route de contournement) ;
//   - le flux y monte : sur l'une de ses arêtes au moins, le flux net lissé moyen des 30 s gagne 10 % du flux de la
//     veine coupée (le flux qu'elle portait passe par l'autre route) ;
//   - aucun gisement relié au cœur par des veines épaisses dans le témoin ne l'est plus dans la partie coupée, à 1 s, 10 s
//     et 30 s ;
//   - la livraison au cœur garde 90 % de celle du témoin sur 1-10 s et 11-30 s (un témoin qui ne livre rien est un échec
//     explicite, et non un rapport 0/0).
// Il doit passer pour la boucle et échouer pour le pont. L'instantané est pris à 420 s, ou à la première demi-minute
// suivante où le corps a une vraie boucle et un pont (les boucles naissent et disparaissent avec la charge) ; un corps
// sans vraie boucle jusqu'à 600 s fait échouer le test. Mesures (graines 1 à 10) : chaque boucle passe (flux de la
// route de contournement + 0,13 à + 1,50 fois le flux coupé, livraison au moins 0,98 du témoin), chaque pont échoue
// (2 à 6 manques : pas de route, gisements déliés, et pour 6 graines sur 10 une livraison sous 0,9 du témoin).
// Graine 1, en échec depuis la règle « un corps sans cœur n'absorbe pas » (5873746) : diagnostic de la correction 3 du
// lot A (tools/boucle-diag.mjs ; docs/v2/j1/lot-a.md, section « Correction 3 ») : ce n'est pas une perte du
// contournement. Aucun corps délié pendant les 30 s jouées depuis l'instantané (témoin et coupe) : la règle n'agit pas
// sur l'expérience. La partie diverge entre 250 et 300 s (débris qui n'absorbent plus) ; à 510 s, la même veine
// (85, 66)-(86, 67) et la même route sont choisies, mais la route porte déjà 0,30 et 0,33 sur ses deux premières arêtes
// dans le témoin, et la coupe ne la charge pas (+ 0,006 pour 0,252) ; c'est la seule boucle candidate de cet instantané,
// la livraison reste 1,000 du témoin. Le directeur tranche ; le seuil ne bouge pas.
const SECONDES = 30, ROUTE_MAX = 20;

/** Joue 30 s depuis l'instantané, coupé ou non : livraison au cœur par seconde, |flux| des routes, gisements reliés. */
function jouer(graine, photo, coupe, routes) {
  const s = sceneReference({ graine }); restaurer(s.monde, photo);
  const j = creerJoueurPrototype(s.monde, s.org);
  if (coupe) {
    s.org.P.rayonCoupe = RAYON;   // (comme ci-dessus : regler ne le règle plus)
    soumettre(s.monde, { type: 'couper', org: s.org.id, x0: coupe.x0, y0: coupe.y0, x1: coupe.x1, y1: coupe.y1 });
  }
  const livre = [0], flux = routes.map(r => new Float64Array(r ? r.length : 0)), relies = {};
  let avant = s.org.etat.cumul.coeur[0];
  for (let t = 1; t <= SECONDES * 10; t++) {
    j.tic(); avancer(s.monde);
    if (t === 1 || t === 100 || t === 300) relies[t / 10] = reliesEpais(s.monde, s.org).gisements;   // à 0,1 s, 10 s et 30 s
    if (t % 10) continue;
    const c = s.org.etat.cumul.coeur[0]; livre.push(c - avant); avant = c;
    routes.forEach((r, k) => { if (r) r.forEach(([x, d], e) => { flux[k][e] += Math.abs(fluxVers(s.monde, x, d)) / SECONDES; }); });
  }
  return { livre, flux, relies, coupe: s.monde.evenements.find(e => e.type === 'coupe') };
}

/** Le critère de contournement : rend la liste de ce qui manque (vide : la coupe est contournée). */
function manques(c, k, temoin, coupe) {
  const out = [];
  if (!c.route) out.push('aucune route de veines épaisses entre les deux bouts du tronc coupé');
  else {
    let hausse = -Infinity; for (let e = 0; e < c.route.length; e++) hausse = Math.max(hausse, coupe.flux[k][e] - temoin.flux[k][e]);
    if (!(hausse >= 0.1 * c.flux)) out.push(`flux de la route de contournement : + ${hausse.toFixed(3)} au plus, pour ${c.flux.toFixed(3)} coupé`);
  }
  // (reliés au même instant dans le témoin : les veines épaisses changent aussi sans coupe)
  for (const s of [0.1, 10, 30]) {
    const perdus = temoin.relies[s].filter(g => !coupe.relies[s].includes(g));
    if (perdus.length) out.push(`gisements déliés à ${s} s (reliés dans le témoin) : ${perdus.join(', ')}`);
  }
  for (const [a, b] of [[1, 10], [11, SECONDES]]) {
    const lt = moyenne(temoin.livre, a, b), lc = moyenne(coupe.livre, a, b);
    if (!(lt > 0)) out.push(`le témoin ne livre rien au cœur de ${a} à ${b} s : rapport impossible`);
    else if (!(lc >= 0.9 * lt)) out.push(`livraison de ${a} à ${b} s : ${(lc / lt).toFixed(2)} du témoin`);
  }
  return out;
}

// Choix de la boucle (correction 4 du lot A, point 6) : la plus épaisse des vraies boucles de l'instantané (boucleEtPont,
// choix « epaisseur »), et non la première dans l'ordre des flux ; chaque graine est jouée et jugée, et l'essai rend
// toutes les graines en échec à la fois. Seuils, graines et instants inchangés.
// Correction 5 du lot A, point 3 (cœur en détresse armé à 20 cellules) : la détresse ne s'allume plus au départ d'une
// référence, et la trajectoire de chaque graine redevient celle de bad09e5 (graine 1 : masse identique à chaque minute
// jusqu'à 510 s, aucun tic en détresse). Graines 2 à 5 contournées (graine 2 de nouveau, comme à bad09e5). Graine 1 en
// échec comme à bad09e5, pour la cause écrite plus haut (correction 3, règle 5873746) : à 510 s, boucle retenue
// (85, 66)-(86, 67), sa route porte déjà 0,30 et 0,33 dans le témoin, + 0,006 pour 0,252 coupé. Elle passait à 4ef07ff
// seulement parce que l'ancienne détresse (dès le tic 10) faisait diverger la partie. Seuil inchangé : au directeur.
// Arbitrage 5 du directeur sur la correction 5 (07/12, 18 h 45) : même méthode que pour le trésor à deux nutriments ;
// l'essai reste sur ses 5 graines et son seuil, sans contournement, et son rouge part au bilan du J1. Correction 6 : la
// cause est vérifiée une quatrième fois à HEAD (copie jetable, la seule règle 5873746 retirée, un délié absorbe de
// nouveau : l'essai passe sur ses 5 graines) ; avec les règles du jeu, graine 1, 510 s, (85, 66)-(86, 67), + 0,006 pour
// 0,252 coupé (seuil 0,025), graines 2 à 5 contournées.
test('émergence : la coupe d\'une vraie boucle est contournée, celle d\'un pont ne l\'est pas, sur le même instantané (5 graines)', () => {
  const echecs = [];
  for (const graine of [1, 2, 3, 4, 5]) try {
    const { monde, org } = sceneReference({ graine }), joueur = creerJoueurPrototype(monde, org);
    let t = 0, cand = null, instant = 0;
    for (const s of [420, 450, 480, 510, 540, 570, 600]) {
      for (; t < s * 10; t++) { joueur.tic(); avancer(monde); }
      cand = boucleEtPont(monde, org, RAYON, ROUTE_MAX, 'epaisseur'); instant = s;
      if (cand.boucle && cand.pont) break;
    }
    assert.ok(cand.boucle && cand.pont, `graine ${graine} : pas de vraie boucle (et de pont) à couper entre 420 et 600 s`);
    const photo = instantane(monde), routes = [cand.boucle.route, cand.pont.route];
    const temoin = jouer(graine, photo, null, routes);
    const m = (nom, c) => `graine ${graine}, ${instant} s, ${nom} coupé(e) de (${c.x0}, ${c.y0}) à (${c.x1}, ${c.y1})`;
    const boucle = jouer(graine, photo, cand.boucle, routes), pont = jouer(graine, photo, cand.pont, routes);
    assert.ok(boucle.coupe.cellules >= 3 && pont.coupe.cellules >= 3, `${m('boucle', cand.boucle)} : des coupes de 3 cellules au moins`);
    const mb = manques(cand.boucle, 0, temoin, boucle), mp = manques(cand.pont, 1, temoin, pont);
    assert.deepEqual(mb, [], `${m('boucle', cand.boucle)} : elle devrait être contournée`);
    assert.ok(mp.length > 0, `${m('pont', cand.pont)} : le critère devrait échouer pour un pont`);
  } catch (e) { echecs.push(e.message); }
  assert.deepEqual(echecs, [], echecs.join('\n'));
});
