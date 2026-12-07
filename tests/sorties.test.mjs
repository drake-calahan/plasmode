// Aucune sortie d'une cellule ou d'un organisme ne dépasse ce qu'il contient (cahier des charges, § 3.3 : « tout
// transfert qui sort d'un compte est borné par ce que le compte contient »). Le transport ne crée donc jamais de
// matière : le brûlé du monde (monde.brule[k]) et chaque cumul d'un organisme (extrait, brûlé par cause, prélevé par le
// cœur, construit, rendu, laissé au sol, dépensé), qui ne reçoivent que des quantités positives, ne décroissent jamais.
// Une matière créée par une sortie trop grande se déguiserait en brûlé négatif : matiere() resterait exacte et aucun test
// de matière ne la verrait. Vérifié à chaque tic : une cellule maigre à pointe dirigée sous son cœur (le cas le plus
// dur : la pointe et le cœur tirent ensemble sur un petit stock), et des parties tirées au sort.
// Quand le solveur a convergé, les transferts sont ceux que la solution a supposés (termes bornés retenus et résolus de
// nouveau) : aucune sortie n'a à être réduite (org.etat.reduction = 0). Sinon, elles le sont toutes ensemble.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere } from '../src/logique/monde.js';
import { creerAlea } from '../src/logique/alea.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, CUMULS } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer, installerVisee } from '../src/logique/scenes.js';
import { BORNES } from '../src/logique/parametres.js';
import { commandeAuHasard, installerCommandesEssai } from './aides.mjs';

/**
 * Garde l'état des compteurs ; `verifier()` après chaque tic lève si l'un d'eux a diminué, si la matière a bougé, si un
 * compte est négatif ou (`converge`) si des sorties ont dû être réduites.
 */
function surveillant(monde, message, { converge = true } = {}) {
  const K = monde.K, depart = Array.from({ length: K }, (_, k) => matiere(monde, k));
  const avant = { brule: Array.from(monde.brule), cumuls: monde.organismes.slice(1).map(o => CUMULS.map(c => o.etat.cumul[c].slice())) };
  return () => {
    for (let k = 0; k < K; k++) {
      if (!(monde.brule[k] >= avant.brule[k])) assert.fail(`${message}, tic ${monde.tic}, nutriment ${k} : le brûlé diminue (${avant.brule[k]} → ${monde.brule[k]})`);
      avant.brule[k] = monde.brule[k];
      const e = Math.abs(matiere(monde, k) - depart[k]) / Math.abs(depart[k]);
      if (!(e <= 1e-9)) assert.fail(`${message}, tic ${monde.tic}, nutriment ${k} : écart de matière ${e}`);
    }
    monde.organismes.slice(1).forEach((o, a) => CUMULS.forEach((c, b) => {
      for (let k = 0; k < K; k++) {
        const v = o.etat.cumul[c][k], w = avant.cumuls[a][b][k];
        if (!(v >= w)) assert.fail(`${message}, tic ${monde.tic}, organisme ${o.id}, nutriment ${k} : cumul.${c} diminue (${w} → ${v})`);
        avant.cumuls[a][b][k] = v;
      }
    }));
    // une sortie trop grande peut aussi se déguiser en stock négatif (le total restant exact) : aucun compte d'une
    // cellule (stock mobile, réserve, chantier) ni aucun trésor n'est négatif au-delà de l'arrondi (un chantier vidé par
    // l'épaississement peut finir à −10⁻¹⁹)
    for (const o of monde.organismes.slice(1)) for (let k = 0; k < K; k++) {
      for (const H of o.etat.coeurs) if (!(H.tresor[k] >= 0)) assert.fail(`${message}, tic ${monde.tic}, organisme ${o.id}, nutriment ${k} : trésor ${H.tresor[k]}`);
      for (let a = 0; a < o.n; a++) for (const nom of ['phi', 'provision', 'chantier']) {
        const i = o.liste[a], v = monde[nom][k][i];
        if (!(v >= -1e-12)) assert.fail(`${message}, tic ${monde.tic}, organisme ${o.id}, nutriment ${k}, cellule ${i} : ${nom} ${v}`);
      }
    }
    if (converge) for (const o of monde.organismes.slice(1)) if (o.etat.reduction !== 0) assert.fail(`${message}, tic ${monde.tic}, organisme ${o.id} : sorties réduites de ${o.etat.reduction} avec un solveur convergé (les transferts ne sont pas ceux de la solution)`);
  };
}

test('sorties bornées : une cellule maigre à pointe dirigée, sous son cœur, ne crée rien (le brûlé et les cumuls ne décroissent jamais)', () => {
  for (const K of [1, 2]) for (const m of [0.12, 0.2, 0.5]) for (const gPointe of [2, 5, 10]) {
    const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 1, nutriments: K });
    installerRegles(monde);
    const org = creerCorps(monde, { surcharges: K === 2 ? { composition: [1.5, 0.5] } : {} });
    semer(monde, org, 12, 12, 0, { m, phi: 0.65, psi: 0.2 });
    soumettre(monde, { type: 'appeler', org: 1, x: 18, y: 12 });
    org.P.gPointe = gPointe;   // (avant le premier tic, comme le faisait regler, qui ne le règle plus : cahier du jalon 1, § 7.4, tâche 10)
    const verifier = surveillant(monde, `K ${K}, m ${m}, gPointe ${gPointe}`);
    for (let t = 0; t < 600; t++) { avancer(monde); verifier(); }
  }
});

test('sorties bornées même sans résolution : solveur arrêté avant sa première itération (iterationsMax 0 ou 1), les sorties sont réduites ensemble (theta)', () => {
  // Les bornes des termes (retenir) supposent une solution convergée ; si le solveur s'arrête trop tôt, les sorties tirées
  // de sa solution peuvent dépasser le contenu : elles sont alors réduites au prorata, et rien ne se crée.
  let reduites = 0;
  for (const iterationsMax of [0, 1]) for (const K of [1, 2]) for (const m of [0.12, 0.2, 0.5]) for (const gPointe of [2, 10]) {
    const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 1, nutriments: K });
    installerRegles(monde);
    const org = creerCorps(monde, { surcharges: { iterationsMax, ...(K === 2 ? { composition: [1.5, 0.5] } : {}) } });
    semer(monde, org, 12, 12, 1, { m, phi: 0.65, psi: 0.2 });
    soumettre(monde, { type: 'appeler', org: 1, x: 18, y: 12 });
    org.P.gPointe = gPointe;   // (avant le premier tic, comme le faisait regler, qui ne le règle plus : cahier du jalon 1, § 7.4, tâche 10)
    const verifier = surveillant(monde, `iterationsMax ${iterationsMax}, K ${K}, m ${m}, gPointe ${gPointe}`, { converge: false });
    for (let t = 0; t < 600; t++) { avancer(monde); verifier(); if (org.etat.reduction > 0) reduites++; }
  }
  assert.ok(reduites > 0, 'la réduction des sorties n\'a jamais servi : le cas n\'éprouve pas la garantie');
});

/**
 * Un monde tiré au sort : petits corps (une à 13 cellules) ou moyens, 1 à 3 nutriments, murs, gisements, 1 à 3
 * organismes dont les paramètres réglables sont tirés dans leurs bornes (appétit des pointes, prélèvement du cœur…).
 */
function mondeTire(graine) {
  const A = creerAlea(graine * 7477 + 3), L = 24 + A.entier(24), H = 18 + A.entier(18), K = 1 + A.entier(3);
  const monde = creerMonde({ largeur: L, hauteur: H, graine, nutriments: K });
  installerRegles(monde); installerVisee(monde); installerCommandesEssai(monde);
  for (let t = 0; t < 4; t++) {
    const cx = 2 + A.entier(L - 4), cy = 2 + A.entier(H - 4), r = A.entier(3);
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const X = cx + x, Y = cy + y; if (X > 0 && Y > 0 && X < L - 1 && Y < H - 1 && x * x + y * y <= r * r) monde.mur[Y * L + X] = 1; }
  }
  for (let g = 0; g < 2 + A.entier(6); g++) poserGisement(monde, { k: A.entier(K), x: 2 + A.entier(L - 4), y: 2 + A.entier(H - 4), rayon: 1 + A.entier(3), quantite: 10 + A.entier(60), richesse: 0.8 + 1.7 * A.suivant(), odorat: A.entier(8) });
  const nOrg = 1 + A.entier(3), composition = Array.from({ length: K }, (_, k) => k === 0 ? 1.5 : 0.2 + 1.5 * A.suivant());
  for (let o = 0; o < nOrg; o++) {
    const surcharges = { composition };
    for (const [nom, b] of Object.entries(BORNES)) {
      if (A.suivant() < 0.5) continue;
      const tirer = () => { let v = b.min + A.suivant() * (b.max - b.min); if (b.pas > 0) v = Math.min(b.max, Math.round(v / b.pas) * b.pas); return v; };
      surcharges[nom] = b.parNutriment ? Array.from({ length: K }, tirer) : tirer();
    }
    const org = creerCorps(monde, { nom: `o${o + 1}`, surcharges }), r = A.entier(3);
    for (let essai = 0; essai < 200; essai++) {
      const x = 1 + r + A.entier(L - 2 - 2 * r), y = 1 + r + A.entier(H - 2 - 2 * r), i = y * L + x;
      if (monde.mur[i] || monde.proprio[i]) continue;
      semer(monde, org, x, y, r, { m: 0.2 + 0.8 * A.suivant(), phi: 0.3 + 1.2 * A.suivant(), psi: 0.1 + 0.9 * A.suivant() });
      break;
    }
  }
  return { monde, A };
}

test('sorties bornées : parties tirées au sort (1 à 3 nutriments et organismes, paramètres réglables tirés dans leurs bornes, commandes au hasard)', () => {
  for (let graine = 1; graine <= 16; graine++) {
    const { monde, A } = mondeTire(graine);
    if (monde.organismes.slice(1).every(o => o.n === 0)) continue;
    const verifier = surveillant(monde, `graine ${graine}`);
    for (let t = 0; t < 1500; t++) {
      if (A.suivant() < 0.03) soumettre(monde, commandeAuHasard(monde, A));
      avancer(monde); verifier();
    }
  }
});
