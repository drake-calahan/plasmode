// J3-01 (cahier du jalon 3, partie 1 § 2.1 et § 3 ; lot C1) : le second nutriment P et le périssable hors tissu. P périt
// de 0,0174 par seconde (9,9 % par pouls de 60 tics), sous une Citerne de 0,0085, sous antibiotique de 0,052 ; la perte
// s'applique, après la correction du transport, au stock mobile, à la réserve, au chantier et au trésor, jamais au tissu ;
// le brûlé et le cumul `perissable` la reçoivent. La perte est un facteur par cellule (perteCellule, point d'appel
// tauxPerte : la Citerne et l'antibiotique la changent cellule par cellule). À K = 1, rien ne périt.
//
// Mutations qui doivent faire échouer ces essais (J3-01) : (a) oublier le chantier ; (b) oublier le trésor ; (c) appliquer
// la perte au tissu ; (d) appliquer la perte avant la correction du transport (le contenu provisoire perd, puis la
// correction le ramène au contenu attendu : la perte est comptée au brûlé sans sortir du stock).
//
// Montage des cas 1 à 3 : une cellule seule de 7 × 7 (aucune arête), à K = 2, servie par la seule étape du transport
// (transporter, dont perirHorsTissu est la fin), pour qu'elle soit au repos : aucune veine, aucun sucre (rien ne
// s'entretient, aucune exploratrice), une capacité du stock de P égale à celle de la réserve (même concentration des deux :
// aucun échange), et le chantier de P tenu par le prix d'une cellule neuve d'une pointe (composition de P à 20, mNeuve 0,5 :
// besoin de 10 P, le chantier n'a rien de trop et n'est ni repris ni rempli : aucun appétit sans sucre, aucune biomasse
// visée en plus). Seul le périssable change ces trois comptes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { transporter } from '../src/logique/transport.js';
import * as PARAMETRES from '../src/logique/parametres.js';
import { sceneDeuxNutriments, sceneDisqueNourri } from '../src/logique/scenes.js';
import { avancer } from '../src/logique/monde.js';

const { parametres } = PARAMETRES, PERISSABLE = PARAMETRES.PERISSABLE ?? {};
const DT = 0.1;
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));

function celluleSeule({ coeur = false, appels = {} } = {}) {
  const monde = creerMonde({ largeur: 7, hauteur: 7, graine: 1, nutriments: 2 });
  installerRegles(monde, { appels });
  monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'seule', joueur: true, surcharges: { capacite: [0.2, 1], composition: [1.5, 20], gExploratrice: 0 } });
  const i = 3 * 7 + 3;
  assert.ok(naitre(monde, org, i, 1));
  monde.front[i] = 1; monde.dirige[i] = 0; monde.elu[i] = 0; monde.cible[i] = 1;
  if (coeur) placerCoeur(monde, org, i);
  return { monde, org, i };
}

// une cellule à 10 P de réserve, 10 P de chantier et 10 P de stock ; `taux` : la perte de P attendue (1/s)
function casCellule(taux, appels = {}) {
  const { monde, org, i } = celluleSeule({ appels });
  const C = org.P.capacite[1] * monde.m[i] + org.P.capaciteVeine[1] * monde.vol[i];
  monde.provision[1][i] = 10; monde.chantier[1][i] = 10; monde.phi[1][i] = 10 / C;
  const tissu0 = matiere(monde, 1) - (monde.provision[1][i] + monde.chantier[1][i] + C * monde.phi[1][i]) - monde.brule[1];
  const m0 = monde.m[i], brule0 = monde.brule[1], cumul0 = org.etat.cumul.perissable[1], M0 = matiere(monde, 1);
  for (let t = 0; t < 60; t++) {
    transporter(monde); monde.tic++;
    assert.ok(proche(matiere(monde, 1), M0), `tic ${t + 1} : matière de P ${matiere(monde, 1)} au lieu de ${M0}`);
  }
  const attendu = 10 * (1 - taux * DT) ** 60, stock = C * monde.phi[1][i];
  assert.ok(proche(monde.provision[1][i], attendu), `réserve ${monde.provision[1][i]} au lieu de ${attendu}`);
  assert.ok(proche(monde.chantier[1][i], attendu), `chantier ${monde.chantier[1][i]} au lieu de ${attendu}`);
  assert.ok(proche(stock, attendu), `stock ${stock} au lieu de ${attendu}`);
  // le tissu ne périt pas : sa biomasse et sa matière de P ne bougent pas
  assert.equal(monde.m[i], m0);
  const tissu = matiere(monde, 1) - (monde.provision[1][i] + monde.chantier[1][i] + stock) - monde.brule[1];
  assert.ok(proche(tissu, tissu0), `tissu de P ${tissu} au lieu de ${tissu0}`);
  // le brûlé et le cumul perissable reçoivent exactement la somme des pertes
  const pertes = 3 * (10 - attendu);
  assert.ok(proche(monde.brule[1] - brule0, pertes), `brûlé ${monde.brule[1] - brule0} au lieu de ${pertes}`);
  assert.ok(proche(org.etat.cumul.perissable[1] - cumul0, pertes), `perissable ${org.etat.cumul.perissable[1] - cumul0} au lieu de ${pertes}`);
}

test('J3-01 : la perte de P vaut 0,0174 par seconde par défaut (9,9 % par pouls), 0 pour S et M ; Citerne 0,0085, antibiotique 0,052', () => {
  assert.deepEqual(parametres({}, 2).perte, [0, 0.0174]);
  assert.deepEqual(parametres({}, 3).perte, [0, 0.0174, 0]);
  assert.deepEqual(parametres({}, 1).perte, [0]);
  assert.equal(PERISSABLE.perteCiterne, 0.0085);
  assert.equal(PERISSABLE.perteAntibiotique, 0.052);
  assert.ok(Math.abs((1 - Math.exp(-0.0174 * 6)) - 0.0991) < 5e-5, '9,9 % par pouls');
});

test('J3-01, cas 1 : une cellule au repos perd 10 × (1 − 0,0174 × 0,1)^60 de chacun de ses 10 P de réserve, de chantier et de stock en 60 tics, et son tissu rien', () => {
  casCellule(0.0174);
});

test('J3-01, cas 2 : un trésor de P à 60 sans revenu vaut 60 × (1 − 0,00174)^600 après 600 tics ; le brûlé et le cumul reçoivent la perte', () => {
  const { monde, org } = celluleSeule({ coeur: true });
  const H = org.etat.coeurs[0];
  H.tresor[1] = 60;
  const brule0 = monde.brule[1], cumul0 = org.etat.cumul.perissable[1], M0 = matiere(monde, 1);
  for (let t = 0; t < 600; t++) {
    transporter(monde); monde.tic++;
    assert.ok(proche(matiere(monde, 1), M0), `tic ${t + 1} : matière de P`);
  }
  const attendu = 60 * (1 - 0.00174) ** 600;
  assert.ok(proche(H.tresor[1], attendu), `trésor ${H.tresor[1]} au lieu de ${attendu}`);
  assert.ok(proche(monde.brule[1] - brule0, 60 - attendu), `brûlé ${monde.brule[1] - brule0}`);
  assert.ok(proche(org.etat.cumul.perissable[1] - cumul0, 60 - attendu), `perissable ${org.etat.cumul.perissable[1] - cumul0}`);
});

test('J3-01, cas 3 : une cellule sous Citerne (0,0085), puis sous antibiotique (0,052) : mêmes formules à ces taux (point d\'appel tauxPerte)', () => {
  casCellule(0.0085, { tauxPerte: (monde, k, i, taux) => k === 1 ? PERISSABLE.perteCiterne : taux });
  casCellule(0.052, { tauxPerte: (monde, k, i, taux) => k === 1 ? PERISSABLE.perteAntibiotique : taux });
});

test('J3-01, cas 4 : à K = 1 (acte I), aucune quantité de S ne périt (disque nourri, 600 tics)', () => {
  const { monde, org } = sceneDisqueNourri({ graine: 1 });
  assert.deepEqual(org.P.perte, [0]);
  for (let t = 0; t < 600; t++) avancer(monde);
  assert.equal(org.etat.cumul.perissable[0], 0);
});

test('J3-01 : sur sceneDeuxNutriments (K = 2), P périt à chaque tic, le sucre jamais, et la matière de chaque nutriment reste exacte (graine 1, 600 tics)', () => {
  const { monde, org, joueurs } = sceneDeuxNutriments({ graine: 1 });
  const M0 = [matiere(monde, 0), matiere(monde, 1)];
  for (let t = 0; t < 600; t++) {
    for (const j of joueurs) j.tic();
    avancer(monde); monde.evenements.length = 0;
    for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k]), `tic ${t + 1}, nutriment ${k} : ${matiere(monde, k)} au lieu de ${M0[k]}`);
  }
  assert.equal(org.etat.cumul.perissable[0], 0);
  assert.ok(org.etat.cumul.perissable[1] > 0, `perissable de P : ${org.etat.cumul.perissable[1]}`);
});
