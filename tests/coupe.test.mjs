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
import { reliesEpais, candidatsCoupe } from './mesures.mjs';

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
    soumettre(s.monde, { type: 'regler', org: s.org.id, nom: 'rayonCoupe', valeur: RAYON });
    soumettre(s.monde, { type: 'couper', org: s.org.id, x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 });
    let apres = null;
    const livre = suivre(s.monde, s.org, j, () => { apres = reliesEpais(s.monde, s.org).gisements; });
    const coupe = s.monde.evenements.find(e => e.type === 'coupe');
    const m = `graine ${graine} : coupe de (${c.x0}, ${c.y0}) à (${c.x1}, ${c.y1}), ${coupe.cellules} cellules`;
    assert.ok(coupe.cellules >= 3, m);
    // le reroutage est immédiat : aucun gisement ne perd sa liaison par veines épaisses
    assert.deepEqual(apres, avant, m);
    const rapports = FENETRES.map(([a, b]) => moyenne(livre, a, b) / moyenne(temoin, a, b));
    assert.ok(rapports.every(r => r >= 0.9), `${m} : livraison / témoin ${rapports.map(r => r.toFixed(2)).join(' / ')}`);
  }
});
