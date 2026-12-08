// Les comptes rendus (§ 3.11) : la matière de chaque organisme suit ses cumuls (extrait, brûlé, dépensé, laissé au sol),
// l'événement organismeMort, et le bilan du pouls. Les bilans à 1 Hz (le compte rendu de la seconde) sont retirés du jeu
// (cahier du jalon 1, § 7.3, tâche 5, et arbitrage 10 du § 7.4) : ces essais recomptent la matière depuis l'état.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, creerMonde } from '../src/logique/monde.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { celluleCoeur, placerCoeur } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { installerRegles } from '../src/logique/regles.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';
import { creerAlea } from '../src/logique/alea.js';
import { reference, mondeAleatoire, jouerAuHasard, mondeTrois } from './aides.mjs';

const BRULES = ['entretien', 'pompe', 'faim', 'pertes', 'perissable', 'gaspille', 'tropPlein'];
/** Les champs du bilan du pouls, seuls champs de org.etat.bilan depuis le retrait des bilans à 1 Hz. */
const CHAMPS_POULS = ['depart', 'ticPouls', 'cumul', 'cumulPouls', 'lignesPouls', 'cumulDelie', 'deliePouls', 'ecart', 'arrondi', 'affiche', 'matiere', 'matiere0', 'termes', 'surplus', 'lignes', 'echanges', 'delie'];

/** Ce que les cumuls de `org` donnent pour le nutriment k : [extrait, brûlé, dépensé, laissé au sol]. */
const flux = (org, k) => { const c = org.etat.cumul; return [c.extrait[k], BRULES.reduce((t, n) => t + c[n][k], 0), c.depense[k], c.detritus[k]]; };

/**
 * Conservation, organisme par organisme, d'une seconde à la suivante : ce que sa matière (recomptée depuis l'état) a gagné,
 * c'est ce qu'il a extrait du sol, moins ce qu'il a brûlé, dépensé et laissé au sol (différences des cumuls). `avant` :
 * { matiere, flux } de la seconde précédente, ou null ; rend celui de cette seconde.
 */
function verifier(monde, org, avant, message) {
  const apres = { matiere: [], flux: [] };
  for (let k = 0; k < monde.K; k++) {
    const M = matiereOrganisme(monde, org, k), f = flux(org, k);
    apres.matiere.push(M); apres.flux.push(f);
    if (!avant) continue;
    const gain = M - avant.matiere[k], d = f.map((v, a) => v - avant.flux[k][a]), attendu = d[0] - d[1] - d[2] - d[3];
    assert.ok(Math.abs(gain - attendu) <= 1e-9 * Math.max(1, M), `${message} : nutriment ${k}, gain ${gain}, flux ${attendu}`);
  }
  return apres;
}

test('bilan : aucun bilan à 1 Hz (arbitrage 10) : org.etat n\'a plus de compte rendu de la seconde ni de cumuls « vus » ; le bilan ne porte que celui du pouls', () => {
  const { monde, org, joueur } = reference();
  for (let t = 0; t < 30; t++) { joueur.tic(); avancer(monde); }
  assert.equal(org.etat.vu, undefined);
  assert.deepEqual(Object.keys(org.etat.bilan).sort(), [...CHAMPS_POULS].sort());
});

test('bilan : chaque seconde, la matière de l\'organisme varie de ce que ses cumuls ont extrait, brûlé, dépensé et laissé au sol (partie de référence, avec une coupe)', () => {
  const { monde, org, joueur } = reference();
  let avant = null;
  for (let t = 0; t < 1500; t++) {
    joueur.tic();
    if (t === 900) { const c = celluleCoeur(org), x = c % monde.L, y = (c / monde.L) | 0; soumettre(monde, { type: 'couper', org: 1, x0: x - 6, y0: y + 3, x1: x + 6, y1: y + 5 }); }
    avancer(monde);
    if (monde.tic % 10 !== 0) continue;
    avant = verifier(monde, org, avant, `tic ${monde.tic}`);
  }
  const c = org.etat.cumul;
  assert.ok(c.extrait[0] > 0 && c.entretien[0] > 0 && c.construit[0] >= 0 && c.coeur[0] > 0, JSON.stringify(c));
  assert.ok(c.detritus[0] > 0, 'la coupe a laissé de la matière au sol');
});

test('bilan : deux organismes et deux nutriments, commandes tirées au sort', () => {
  for (const graine of [1, 2]) {
    const { monde, alea, orgs } = mondeAleatoire(graine);
    const avant = [null, null];
    jouerAuHasard(monde, alea, 900, () => {
      if (monde.tic % 10 !== 0) return;
      orgs.forEach((org, o) => { avant[o] = verifier(monde, org, avant[o], `graine ${graine}, organisme ${org.id}, tic ${monde.tic}`); });
    });
  }
});

test('bilan : organismeMort une seule fois quand l\'organisme n\'a plus aucune cellule', () => {
  const { monde, org, joueur } = reference();
  for (let t = 0; t < 300; t++) { joueur.tic(); avancer(monde); }
  // tout le corps coupé, cœur compris : la commande couper épargne le cœur (cahier du jalon 1, § 7.3, tâche 2), la coupe
  // entière passe donc par couperSegment (sans arrêt en deçà d'un cœur), au même tic que la commande d'avant
  couperSegment(monde, org, 10, 45, 110, 45, 50);
  for (let t = 0; t < 60; t++) avancer(monde);
  const morts = monde.evenements.filter(e => e.type === 'organismeMort');
  assert.equal(org.n, 0);
  assert.equal(morts.length, 1);
  assert.deepEqual(morts[0], { tic: 309, type: 'organismeMort', org: 1 });
  assert.equal(matiereOrganisme(monde, org, 0), 0);
});

// ---------------------------------------------------------------- bilan du pouls (cahier du jalon 1, § 5.1 et § 7.3, tâche 5)
// Quatre termes par pouls : Revenu (L0 + L1), Entretien (−(L2 + L3)), Pertes (−(L4 + … + L7)), Échanges ; à chaque fin de
// pouls (tic ≡ 59 mod 60), terme affiché = rnd(terme) − rnd(cumulPouls[terme]), surplus affiché = somme des termes affichés,
// arrondi = Σ des surplus affichés − variation de matière depuis le départ. Mesure de J1-04a : 600 s, 3 organismes, K = 3.

const rnd = x => Math.sign(x) * Math.floor(Math.abs(x) + 0.5);
/** Matière de `org` pour le nutriment k, recomptée depuis l'état : stock mobile, réserves, chantiers, tissu, trésors. */
function matiereOrganisme(monde, org, k) {
  const P = org.P; let s = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    s += (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i] + P.composition[k] * monde.m[i];
  }
  for (const H of org.etat.coeurs) s += H.tresor[k];
  return s;
}
/** Trois organismes, trois nutriments, sans joueur : chacun explore seul (graine tirée au sort pour les gisements). */

const TERMES = 4, LIGNES = 8;
test('bilan du pouls : à chaque pouls, surplus affiché = somme des termes affichés (même quand l\'arrondi de la somme diffère) ; la somme des quatre termes du pouls égale la variation de matière à 1e-9 ; |arrondi| ≤ 2 (600 s, 3 organismes, K = 3)', () => {
  let pouls = 0, sommeDiffere = 0, pireArrondi = 0, pireIdentite = 0;
  for (const graine of [1, 2]) {
    const { monde, orgs } = mondeTrois(graine), K = monde.K;
    const avant = orgs.map(org => Array.from({ length: K }, (_, k) => matiereOrganisme(monde, org, k)));
    for (let t = 0; t < 6000; t++) {
      avancer(monde);
      if (monde.tic % 60 !== 0) continue;   // le tic qui vient de jouer est ≡ 59 (mod 60) : fin de pouls
      pouls++;
      orgs.forEach((org, o) => {
        const B = org.etat.bilan, m = `graine ${graine}, organisme ${org.id}, tic ${monde.tic - 1}`;
        assert.equal(B.ticPouls, monde.tic - 1, `${m} : le bilan du pouls est écrit à la fin du pouls`);
        for (let k = 0; k < K; k++) {
          const termes = B.termes.slice(k * TERMES, k * TERMES + TERMES), lignes = B.lignes.slice(k * LIGNES, k * LIGNES + LIGNES);
          assert.ok(termes.every(Number.isInteger), `${m}, k ${k} : termes affichés entiers ${termes}`);
          assert.equal(B.surplus[k], termes[0] + termes[1] + termes[2] + termes[3], `${m}, k ${k} : surplus affiché ${B.surplus[k]}, termes ${termes}`);
          // les termes exacts du pouls, tirés de ses lignes (L0 à L7) et des échanges
          const exacts = [lignes[0] + lignes[1], -(lignes[2] + lignes[3]), -(lignes[4] + lignes[5] + lignes[6] + lignes[7]), B.echanges[k]];
          const somme = exacts[0] + exacts[1] + exacts[2] + exacts[3], apres = matiereOrganisme(monde, org, k), variation = apres - avant[o][k];
          const ecart = Math.abs(somme - variation) / Math.max(1, Math.abs(apres));
          pireIdentite = Math.max(pireIdentite, ecart);
          assert.ok(ecart <= 1e-9, `${m}, k ${k} : somme des quatre termes du pouls ${somme}, variation de matière ${variation}`);
          avant[o][k] = apres;
          if (rnd(somme) !== B.surplus[k]) sommeDiffere++;
          pireArrondi = Math.max(pireArrondi, Math.abs(B.arrondi[k]));
          assert.ok(Math.abs(B.arrondi[k]) <= 2, `${m}, k ${k} : arrondi ${B.arrondi[k]}`);
        }
      });
    }
  }
  console.log(`bilan du pouls : ${pouls} pouls × 3 organismes × 3 nutriments, surplus affiché ≠ arrondi de la somme exacte ${sommeDiffere} fois, |arrondi| au pire ${pireArrondi.toFixed(3)}, identité au pire ${pireIdentite.toExponential(2)}`);
  assert.equal(pouls, 200);
  assert.ok(sommeDiffere > 0, 'au moins un pouls où l\'arrondi de la somme diffère de la somme des termes affichés');
});

test('bilan du pouls : un détritus repris sur une cellule de gisement compte en L0 (extraction), hors gisement en L1 (détritus repris)', () => {
  const monde = creerMonde({ largeur: 16, hauteur: 10, graine: 1 }), L = monde.L;
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } });
  for (let y = 3; y <= 6; y++) for (let x = 3; x <= 12; x++) { const i = y * L + x; naitre(monde, org, i, 1); monde.phi[0][i] = 0.6; monde.provision[0][i] = 0.1; }
  placerCoeur(monde, org, 4 * L + 4);
  poserGisement(monde, { k: 0, x: 11, y: 5, rayon: 0, quantite: 40, richesse: 1.5, odorat: 0 });
  const g = 5 * L + 11, d = 5 * L + 7;
  assert.ok(monde.gisement[g] !== 0 && monde.gisement[d] === 0);
  // un détritus hors gisement (laissé par une mort : réserve au sol, richesse des détritus)
  monde.reserve[0][d] = 5; monde.richesse[0][d] = 1;
  avancer(monde);
  const B = org.etat.bilan, l0 = B.cumul[0], l1 = B.cumul[1], sg = monde.reserve[0][g], sd = monde.reserve[0][d];
  avancer(monde);
  const dg = sg - monde.reserve[0][g], dd = sd - monde.reserve[0][d];
  assert.ok(dg > 0 && dd > 0, `les deux cellules absorbent (${dg}, ${dd})`);
  assert.ok(Math.abs((B.cumul[0] - l0) - dg) <= 1e-12, `L0 : ${B.cumul[0] - l0}, repris sur le gisement ${dg}`);
  assert.ok(Math.abs((B.cumul[1] - l1) - dd) <= 1e-12, `L1 : ${B.cumul[1] - l1}, repris hors gisement ${dd}`);
});
