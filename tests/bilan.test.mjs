// Les comptes rendus (§ 3.8) : le bilan de chaque organisme, une fois par seconde (ce qui a été extrait, brûlé, prélevé,
// construit, rendu pendant la dernière seconde ; cellules, biomasse, stocks), et l'événement organismeMort.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre, creerMonde } from '../src/logique/monde.js';
import { CUMULS, creerCorps, naitre } from '../src/logique/corps.js';
import { celluleCoeur, placerCoeur } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { installerRegles } from '../src/logique/regles.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';
import { creerAlea } from '../src/logique/alea.js';
import { reference, mondeAleatoire, jouerAuHasard } from './aides.mjs';

const BRULES = ['entretien', 'pompe', 'faim', 'pertes', 'perissable', 'gaspille', 'tropPlein'];
const STOCKS = ['mobile', 'provision', 'chantier', 'tissu', 'tresor'];

/** Vérifie le bilan de `org` juste après la seconde qui vient de finir ; `avant` : le bilan de la seconde précédente. */
function verifier(monde, org, avant, message) {
  const B = org.etat.bilan, K = monde.K, P = org.P;
  assert.equal(B.tic, monde.tic - 1, message);
  assert.equal(B.cellules, org.n, message);
  let bio = 0; for (let a = 0; a < org.n; a++) bio += monde.m[org.liste[a]];
  assert.ok(Math.abs(B.biomasse - bio) <= 1e-12 * Math.max(1, bio), message);
  for (let k = 0; k < K; k++) {
    let mobile = 0, provision = 0, chantier = 0;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; mobile += (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i]; provision += monde.provision[k][i]; chantier += monde.chantier[k][i]; }
    const attendu = { mobile, provision, chantier, tissu: P.composition[k] * bio, tresor: org.etat.coeurs.reduce((t, H) => t + H.tresor[k], 0) };
    for (const s of STOCKS) assert.ok(Math.abs(B[s][k] - attendu[s]) <= 1e-9 * Math.max(1, Math.abs(attendu[s])), `${message} : ${s}[${k}] ${B[s][k]} au lieu de ${attendu[s]}`);
    assert.ok(Math.abs(B.total[k] - STOCKS.reduce((t, s) => t + B[s][k], 0)) <= 1e-12 * Math.max(1, B.total[k]), message);
    assert.equal(B.brule[k], BRULES.reduce((t, c) => t + B[c][k], 0), message);
    // conservation, organisme par organisme : ce que ses stocks ont gagné pendant la seconde, c'est ce qu'il a extrait
    // du sol, moins ce qu'il a brûlé, dépensé et laissé au sol
    if (avant) {
      const gain = B.total[k] - avant.total[k], flux = B.extrait[k] - B.brule[k] - B.depense[k] - B.detritus[k];
      assert.ok(Math.abs(gain - flux) <= 1e-9 * Math.max(1, B.total[k]), `${message} : nutriment ${k}, gain ${gain}, flux ${flux}`);
    }
  }
}
const copieBilan = B => JSON.parse(JSON.stringify(B));

test('bilan : une fois par seconde, la dernière seconde (extrait, brûlé, prélevé, construit, rendu) et les stocks ; les flux expliquent les stocks', () => {
  const { monde, org, joueur } = reference();
  const cumulAvant = JSON.parse(JSON.stringify(org.etat.cumul));
  let avant = null, dernier = -1;
  for (let t = 0; t < 1500; t++) {
    joueur.tic();
    if (t === 900) { const c = celluleCoeur(org), x = c % monde.L, y = (c / monde.L) | 0; soumettre(monde, { type: 'couper', org: 1, x0: x - 6, y0: y + 3, x1: x + 6, y1: y + 5 }); }
    avancer(monde);
    if (monde.tic % 10 !== 0) { assert.equal(org.etat.bilan.tic, dernier, 'entre deux secondes, le bilan ne bouge pas'); continue; }
    dernier = monde.tic - 1;
    verifier(monde, org, avant, `tic ${monde.tic}`);
    // les quantités de la seconde sont les différences des cumuls depuis le début
    for (const c of CUMULS) assert.ok(Math.abs(org.etat.bilan[c][0] - (org.etat.cumul[c][0] - cumulAvant[c][0])) <= 1e-9 * Math.max(1, org.etat.cumul[c][0]), `tic ${monde.tic} : ${c}`);
    Object.assign(cumulAvant, JSON.parse(JSON.stringify(org.etat.cumul)));
    avant = copieBilan(org.etat.bilan);
  }
  const B = org.etat.bilan;
  assert.ok(B.extrait[0] > 0 && B.entretien[0] > 0 && B.construit[0] >= 0 && org.etat.cumul.coeur[0] > 0, JSON.stringify(B));
  assert.ok(org.etat.cumul.detritus[0] > 0, 'la coupe a laissé de la matière au sol');
});

test('bilan : deux organismes et deux nutriments, commandes tirées au sort', () => {
  for (const graine of [1, 2]) {
    const { monde, alea, orgs } = mondeAleatoire(graine);
    const avant = [null, null];
    jouerAuHasard(monde, alea, 900, () => {
      if (monde.tic % 10 !== 0) return;
      orgs.forEach((org, o) => { verifier(monde, org, avant[o], `graine ${graine}, organisme ${org.id}, tic ${monde.tic}`); avant[o] = copieBilan(org.etat.bilan); });
    });
  }
});

test('bilan : organismeMort une seule fois quand l\'organisme n\'a plus aucune cellule ; le bilan dit 0 cellule', () => {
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
  assert.equal(org.etat.bilan.cellules, 0);
  assert.equal(org.etat.bilan.biomasse, 0);
  assert.equal(org.etat.bilan.mobile[0], 0);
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
function mondeTrois(graine) {
  const monde = creerMonde({ largeur: 72, hauteur: 56, graine, nutriments: 3 });
  installerRegles(monde);
  const alea = creerAlea(graine * 104729 + 7);
  for (let g = 0; g < 12; g++) poserGisement(monde, { k: g % 3, x: 4 + alea.entier(64), y: 4 + alea.entier(48), rayon: 1 + alea.entier(3), quantite: 30 + alea.entier(40), richesse: 1 + alea.suivant(), odorat: 5 });
  const orgs = [
    creerCorps(monde, { nom: 'un', joueur: true, surcharges: { composition: [1.4, 0.4, 0.2] } }),
    creerCorps(monde, { nom: 'deux', surcharges: { composition: [1.0, 0.6, 0.4], entretien: [0.01, 0.004, 0.002], pompe: 0.25 } }),
    creerCorps(monde, { nom: 'trois', surcharges: { composition: [1.2, 0.3, 0.5], perte: [0, 0.002, 0] } }),
  ];
  const places = [[14, 14], [58, 14], [36, 42]];
  orgs.forEach((org, o) => {
    const [x, y] = places[o];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { monde.mur[(y + dy) * monde.L + x + dx] = 0; monde.gisement[(y + dy) * monde.L + x + dx] = 0; }
    semer(monde, org, x, y, 2, { phi: 1.1, psi: 0.9 });
  });
  return { monde, orgs };
}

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
