// Les comptes rendus (§ 3.8) : le bilan de chaque organisme, une fois par seconde (ce qui a été extrait, brûlé, prélevé,
// construit, rendu pendant la dernière seconde ; cellules, biomasse, stocks), et l'événement organismeMort.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, soumettre } from '../src/logique/monde.js';
import { CUMULS } from '../src/logique/corps.js';
import { celluleCoeur } from '../src/logique/coeur.js';
import { couperSegment } from '../src/logique/coupe.js';
import { reference, mondeAleatoire, jouerAuHasard } from './aides.mjs';

const BRULES = ['entretien', 'pompe', 'faim', 'pertes', 'perissable', 'gaspille'];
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
