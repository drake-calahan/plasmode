// Cahier du jalon 2, § 0.10, décision 58 : « Moyeu : point d'appel masqueDescente dans veines.js, neutre par défaut ».
// Le repli « moyeu » (§ 2.4 ; § 3.10.12 : τDown × 3 sur les arêtes d'une jonction d'au moins 3 arêtes de D ≥ 0,25·Dmax)
// agit arête par arête dans l'étape des veines, ce que bornesVeines (Dmax et Qh par organisme) ne permet pas. Le point
// masqueDescente(monde, o, facteur) reçoit, pour l'organisme o, un Float64Array(4·N) indexé par arête (4·i + k) et mis à 1
// sur les arêtes de o ; la descente de l'arête e se fait en τDown × facteur[e]. Neutre : rien n'est écrit, et l'étape ne
// prépare ni n'appelle rien (le tic du J1, au bit près). Choix de signature de ce passage (au rapport).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { avancer, empreinteMonde } from '../src/logique/monde.js';
import { APPELS_NEUTRES } from '../src/logique/appels.js';

// la partie de référence (graine 7, joueur scripté), sans structures, avec les points d'appel donnés
function partie(appels) {
  const regles = appels === null ? { structures: false } : { structures: false, appels };
  const { monde, org } = sceneReference({ graine: 7, regles }), j = creerJoueurPrototype(monde, org);
  return { monde, pas() { j.tic(); avancer(monde); } };
}

test('décision 58 : masqueDescente est un point d\'appel neutre (rien n\'est écrit) ; un point qui laisse le facteur à 1 rend le monde du J1 au bit près', () => {
  assert.equal(typeof APPELS_NEUTRES.masqueDescente, 'function', 'point d\'appel masqueDescente');
  const f = new Float64Array(8).fill(1); f[3] = 2.5;
  APPELS_NEUTRES.masqueDescente(null, 1, f);
  assert.deepEqual([...f], [1, 1, 1, 2.5, 1, 1, 1, 1], 'la valeur neutre n\'écrit rien');
  const a = partie(null), b = partie({ masqueDescente(monde, o, facteur) { void monde; void o; void facteur; } });
  for (let t = 0; t < 900; t++) { a.pas(); b.pas(); }
  assert.equal(empreinteMonde(b.monde), empreinteMonde(a.monde), 'facteur 1 partout : même monde');
});

test('décision 58 : masqueDescente est appelé une fois par organisme et par tic, facteur à 1 sur les arêtes de o ; τDown × f sur l\'arête où f est posé, et elle seule', () => {
  // A : point qui ne pose rien ; B : le même, qui pose f = 3 sur une arête descendante au tic T. Jusqu'au tic T, A et B
  // sont le même monde (essai précédent) ; au tic T, la descente de cette arête est divisée par 3 (kDown/3), les autres
  // arêtes ne changent pas.
  const T = 600, F = 3;
  let cible = -1, actif = false;
  const appels = [];
  const espion = (monde, o, facteur) => {
    appels.push(o);
    assert.equal(facteur.length, 4 * monde.N, 'un facteur par arête');
    const org = monde.organismes[o];
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; for (let k = 0; k < 4; k++) assert.equal(facteur[4 * i + k], 1, `facteur de l'arête ${4 * i + k} à 1`); }
    if (actif && cible >= 0) facteur[cible] = F;
  };
  const a = partie({ masqueDescente: espion });
  for (let t = 0; t < T; t++) a.pas();
  assert.equal(appels.length, T, 'une fois par tic (un organisme)');
  assert.ok(appels.every(o => o === 1));
  const avant = Float64Array.from(a.monde.D);
  a.pas();
  const apresA = Float64Array.from(a.monde.D);
  // l'arête qui descend le plus à ce tic, sans en mourir
  let best = 0;
  for (let e = 0; e < avant.length; e++) { const d = avant[e] - apresA[e]; if (apresA[e] > 0 && d > best) { best = d; cible = e; } }
  assert.ok(cible >= 0 && best > 1e-6, `une arête descend au tic ${T} (${best})`);
  const b = partie({ masqueDescente: espion });
  for (let t = 0; t < T; t++) b.pas();
  assert.deepEqual(Float64Array.from(b.monde.D), avant, 'même monde avant le tic T');
  actif = true; b.pas(); actif = false;
  const apresB = b.monde.D;
  const dA = avant[cible] - apresA[cible], dB = avant[cible] - apresB[cible];
  assert.ok(Math.abs(dB - dA / F) <= 1e-9 * dA, `descente de l'arête ${cible} : ${dB} pour ${dA / F} attendu (τDown × ${F})`);
  let autres = 0;
  for (let e = 0; e < avant.length; e++) if (e !== cible && apresB[e] !== apresA[e]) autres++;
  assert.equal(autres, 0, 'les autres arêtes ne changent pas');
});
