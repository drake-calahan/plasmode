// Un cœur repu n'affame jamais sa propre cellule (arbitrage 2 du directeur sur la correction 2 du lot A, 07/12, 14 h 50) :
// le puits éteint (hK = 0) ne coupe que le prélèvement vers le trésor, pas l'entretien de la cellule du cœur, qui garde au
// moins sa cible d'empreinte (pEmpreinte : la biomasse visée d'une empreinte pleine). Scène de la contre-épreuve : la
// partie de référence et son joueur, graine 1, au plafond du jeu (15 S) : avant la règle, la cellule du cœur repu fondait
// avec son empreinte (m 0,08 au tic 6 500), six refuges, puis coeurPerdu au tic 6 692 et la partie était perdue.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, evenements, mondeDe, etatPartie } from '../src/jeu/partie.js';

test('cœur repu : partie de référence, graine 1, plafond 15 S : le cœur de départ est vivant au tic 12 000, et la cellule d\'un cœur repu vise au moins pEmpreinte', () => {
  const P = creerPartie({ scene: 'reference', joueur: true }, { graine: 1, journal: [] }), m = mondeDe(P), org = m.organismes[1];
  assert.equal(org.P.plafondActeI, 15, 'plafond du jeu');
  const pI = org.P.pEmpreinte, perdus = [];
  let secondesRepu = 0, sousPlancher = 0, mMin = Infinity;
  for (let t = 0; t < 12000; t++) {
    avancerPartie(P, 1, { auDela: true });
    for (const e of evenements(P)) if (e.type === 'coeurPerdu' || (e.type === 'coeurTue' && e.coeur === 0)) perdus.push([m.tic, e.type]);
    const H = org.etat.coeurs[0];
    if (m.tic % 10 === 9 && H !== undefined && H.provisoire !== 1 && H.repu[0] === 1) {
      const c = H.cellule; secondesRepu++;
      if (m.cible[c] < pI - 1e-12) sousPlancher++;
      if (m.m[c] < mMin) mMin = m.m[c];
    }
  }
  assert.ok(secondesRepu > 100, `le cœur est repu une bonne part de la partie (${secondesRepu} s)`);
  assert.equal(sousPlancher, 0, `cible de la cellule du cœur repu sous pEmpreinte pendant ${sousPlancher} s`);
  assert.deepEqual(perdus, [], 'aucun cœur de départ perdu');
  const H = org.etat.coeurs[0];
  assert.ok(H !== undefined && H.provisoire !== 1 && m.proprio[H.cellule] === org.id, 'le cœur de départ vit au tic 12 000');
  assert.notEqual(etatPartie(P).etat, 'perdu');
  assert.ok(mMin > org.P.mMort, `cellule du cœur repu jamais à la mort (m min ${mMin.toFixed(3)})`);
});

// La règle vaut pour tout cœur, provisoire compris (point 3 de la correction 4 du lot A) ; la marque des cellules de cœur
// repu (monde.travail.coeurRepuIci) est effacée à la fin de l'étape du tissu : jugé ici directement sur la marque, tic par
// tic. Scène : deux corps séparés par un mur ; le corps sans cœur (30 cellules, x 20 à 25) est délié au tic 9 et reçoit
// un cœur provisoire au tic 189. Sa réserve de gisement est ensuite vidée (sinon mNourrie, 0,8, masque le plancher), et
// son trésor (plafond provisoire, 40) et son Lobe gras (2 capaciteReserve · m) sont remplis avant chaque tic : il est repu.
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, plafondCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';

function sceneProvisoire() {
  const monde = creerMonde({ largeur: 44, hauteur: 14, graine: 4 });
  installerRegles(monde);
  monde.etat.acte = 1;
  const L = monde.L;
  for (let y = 0; y < monde.H; y++) monde.mur[y * L + 15] = 1;
  const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } });
  poserGisement(monde, { k: 0, x: 6, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 0, x: 22, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
  for (const [x0, x1] of [[3, 9], [20, 25]]) for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) {
    const i = y * L + x; naitre(monde, org, i, 1);
    monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0] * monde.m[i];
  }
  placerCoeur(monde, org, 6 * L + 6);
  while (monde.tic <= 189) avancer(monde);
  for (let i = 0; i < monde.N; i++) if (i % L >= 16) monde.reserve[0][i] = 0;
  return { monde, org, L };
}
const marques = (monde) => { let s = 0; for (const v of monde.travail.coeurRepuIci) s += v; return s; };

test('cœur repu : la cellule d\'un cœur provisoire repu vise au moins pEmpreinte ; la marque coeurRepuIci est effacée à chaque tic', () => {
  const { monde, org, L } = sceneProvisoire();
  assert.equal(org.etat.coeurs.length, 2); const H = org.etat.coeurs[1];
  assert.equal(H.provisoire, 1, 'cœur provisoire au tic 189');
  const pI = org.P.pEmpreinte, c = H.cellule;
  assert.equal(monde.gisement[c] === 0 || monde.reserve[0][c] === 0, true, 'la cellule du cœur n\'est plus nourrie par un gisement');
  let secondes = 0, sous = 0, cMin = Infinity;
  for (let t = 0; t < 60; t++) {
    H.tresor[0] = plafondCoeur(monde, org, 0, 1);
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (i % L >= 16) monde.provision[0][i] = 2 * org.P.capaciteReserve[0] * monde.m[i]; }
    avancer(monde);
    assert.equal(marques(monde), 0, `tic ${monde.tic} : marque coeurRepuIci restée après l'étape du tissu`);
    if (H.repu[0] !== 1) continue;
    secondes++; if (monde.cible[c] < pI - 1e-12) sous++; if (monde.cible[c] < cMin) cMin = monde.cible[c];
  }
  assert.ok(secondes >= 50, `le cœur provisoire est repu (${secondes} tics sur 60)`);
  assert.equal(sous, 0, `cible de la cellule du cœur provisoire repu sous pEmpreinte pendant ${sous} tics (min ${cMin})`);
  // sans le plancher, la cible de la cellule tombe sous pEmpreinte : c'est bien la règle qui la tient (puits éteint)
  assert.ok(Math.abs(cMin - pI) < 1e-12, `cible tenue exactement à pEmpreinte (${cMin})`);
  // fin du repu : trésor vidé ; la marque reste effacée, la cellule n'est plus marquée
  H.tresor[0] = 0;
  for (let t = 0; t < 10; t++) { avancer(monde); assert.equal(H.repu[0], 0); assert.equal(marques(monde), 0, `tic ${monde.tic} : marque restée`); }
});

// Plancher d'un cœur repu d'un autre nutriment que le premier (correction 5 du lot A, point 5 ; mutant « seul repu[0] est
// lu dans tissu.js » de la contre-épreuve, que les deux essais ci-dessus laissaient passer : ils ne font repu que le
// sucre). Scène dessinée à deux nutriments, acte 2 (plafond du second : 60 S), pointes éteintes, corps de 40 cellules
// (au-dessus du seuil de détresse) ; le prélèvement du sucre est nul et le trésor de sucre tenu vide, celui du second
// nutriment tenu au plafond avec un Lobe gras plein : le cœur est repu du second nutriment seulement, et sa cellule
// garde au moins pEmpreinte.
test('cœur repu : repu du second nutriment seulement, la cellule du cœur vise au moins pEmpreinte (deux nutriments)', () => {
  const monde = creerMonde({ largeur: 30, hauteur: 14, graine: 5, nutriments: 2 });
  installerRegles(monde); monde.etat.acte = 2;
  const L = monde.L, org = creerCorps(monde, { surcharges: { gExploratrice: 0, gPointe: 0, prelevement: [0, 8] } });
  for (let x = 3; x <= 12; x++) for (let y = 4; y <= 7; y++) {
    const i = y * L + x; naitre(monde, org, i, 1);
    for (let k = 0; k < 2; k++) { monde.phi[k][i] = 1; monde.provision[k][i] = org.P.capaciteReserve[k]; }
  }
  const c = 6 * L + 7; placerCoeur(monde, org, c);
  const H = org.etat.coeurs[0], pI = org.P.pEmpreinte;
  let repu1 = 0, repu0 = 0, sous = 0, cMin = Infinity;
  for (let t = 0; t < 400; t++) {
    H.tresor[1] = plafondCoeur(monde, org, 1, 0); H.tresor[0] = 0;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; monde.provision[1][i] = 2 * org.P.capaciteReserve[1] * monde.m[i]; }
    avancer(monde);
    assert.equal(monde.travail.detresseH[0], 0, `tic ${monde.tic} : cœur en détresse (corps de ${org.n} cellules)`);
    if (t < 200) continue;
    repu0 += H.repu[0]; repu1 += H.repu[1];
    if (H.repu[1] !== 1) continue;
    if (monde.cible[c] < pI - 1e-12) sous++; if (monde.cible[c] < cMin) cMin = monde.cible[c];
  }
  assert.equal(repu0, 0, 'jamais repu de sucre');
  assert.ok(repu1 >= 190, `repu du second nutriment (${repu1} tics sur 200)`);
  assert.equal(sous, 0, `cible de la cellule du cœur repu du second nutriment sous pEmpreinte pendant ${sous} tics (min ${cMin})`);
  assert.equal(monde.proprio[c], org.id, 'la cellule du cœur est vivante');
});
