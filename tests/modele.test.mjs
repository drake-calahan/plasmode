// docs/v2/modele.md dit ce que fait le code : son tableau des paramètres et son ordre du tic sont ceux du code
// (tools/modele.mjs), il nomme chaque commande, événement, compte, cumul et stock, et cinq de ses équations, recalculées
// telles qu'il les écrit, redonnent ce que fait un tic de la partie de référence.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fautes, FICHIER } from '../tools/modele.mjs';
import { SCALAIRES, PAR_NUTRIMENT, REGLE_PAR } from '../src/logique/parametres.js';
import { CUMULS } from '../src/logique/corps.js';
import { avancer, ouverte, arete } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { plafondCoeur, celluleCoeur } from '../src/logique/coeur.js';

const texte = readFileSync(FICHIER, 'utf8');

test('modele.md : tableau des paramètres et ordre du tic à jour', () => {
  assert.deepEqual(fautes(texte), []);
  for (const nom of Object.keys(REGLE_PAR)) assert.ok(nom in SCALAIRES || nom in PAR_NUTRIMENT, `${nom} est changé par un réglage mais n'est pas un paramètre`);
});

test('modele.md : chaque commande, événement, compte, cumul et stock du code y est nommé', () => {
  const { monde } = sceneReference();
  for (const type of Object.keys(monde.executeurs)) assert.ok(texte.includes(`{ type: '${type}'`), `commande ${type}`);
  // événements : les types publiés dans src/logique (publier, annonces préparées pour publierSi, et annonces que publierSi
  // reçoit créées sous condition : `cond === 1 ? { tic, type: '…', … } : …`)
  const sources = ['bilan', 'coeur', 'commandes', 'intention', 'sol'].map(f => readFileSync(new URL(`../src/logique/${f}.js`, import.meta.url), 'utf8')).join('\n');
  const types = new Set([...sources.matchAll(/publier\(\w+, '(\w+)'/g), ...sources.matchAll(/tic: 0, type: '(\w+)'/g),
    ...sources.matchAll(/\{ tic, type: '(\w+)'/g)].map(m => m[1]));
  assert.ok(types.size >= 7, [...types].join(', '));
  for (const type of types) assert.ok(texte.includes(`| \`${type}\` |`), `événement ${type} absent du tableau des événements`);
  for (const c of monde.comptes) assert.ok(texte.includes(`| \`${c.nom}\` |`), `compte ${c.nom}`);
  for (const nom of CUMULS) assert.ok(texte.includes(`\`${nom}\``), `cumul ${nom}`);
});

/** La matière de sucre de `org`, recomptée : stock mobile, réserves, chantiers, tissu (composition × biomasse), trésors. */
function matiere0(monde, org) {
  const P = org.P; let mobile = 0, provision = 0, chantier = 0, bio = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a]; bio += monde.m[i];
    mobile += (P.capacite[0] * monde.m[i] + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i]; provision += monde.provision[0][i]; chantier += monde.chantier[0][i];
  }
  return mobile + provision + chantier + P.composition[0] * bio + org.etat.coeurs.reduce((s, H) => s + H.tresor[0], 0);
}

// f(x) du § 3.1 : l'onde du pouls
const f = x => x < 0.5 ? 16 * x * (0.5 - x) : -16 * (x - 0.5) * (1 - x);
const proche = (a, b, tol = 1e-12) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

test('modele.md : cinq équations (veines, tissu, absorption, cœur et trésor, bilan) redonnent le tic du code', () => {
  const { monde, org } = sceneReference({ graine: 7 }), joueur = creerJoueurPrototype(monde, org), P = org.P, L = monde.L, dt = monde.dt;
  for (let t = 0; t < 600; t++) { joueur.tic(); avancer(monde); }
  const vus = { veines: 0, tissu: 0, absorption: 0, coeur: 0, bilan: 0 };
  let totalAvant = null;
  for (let t = 0; t < 300; t++) {
    joueur.tic();
    const avant = {
      vivant: Uint8Array.from(monde.proprio, p => p === org.id ? 1 : 0), D: monde.D.slice(), e: monde.empreinte.slice(), Qm: monde.Qm[0].slice(),
      m: monde.m.slice(), prov: monde.provision[0].slice(), sol: monde.reserve[0].slice(), phi: monde.phi[0].slice(),
      coeur: celluleCoeur(org), tresor: org.etat.coeurs.length > 0 ? org.etat.coeurs[0].tresor[0] : 0,
      prochain: org.etat.coeurs.length > 0 ? org.etat.coeurs[0].prochain : 0, revenu: org.etat.revenu[0], tic: monde.tic,
    };
    avancer(monde);
    const garde = i => avant.vivant[i] === 1 && monde.proprio[i] === org.id && monde.ne[i] < avant.tic;   // vivante avant et après, pas née pendant le tic
    const phiFin = monde.travail.phiFin[0];
    for (let a = 0; a < org.n; a++) {
      const i = org.liste[a]; if (!garde(i)) continue;
      // § 3.4 : flux, flux net lissé, débit, conductance visée, D, empreinte (arêtes que possède i)
      for (const d of [0, 2, 4, 6]) {
        const j = i + monde.voisin[d]; if (!garde(j) || !ouverte(monde, i, d)) continue;
        const s = arete(monde, i, d), g = avant.D[s] * monde.inverseLongueur[s], q = g * (phiFin[i] - phiFin[j]);
        const Qm = avant.Qm[s] + (dt / P.tauFluxNet) * (q - avant.Qm[s]), Q = P.poidsFlux[0] * Math.abs(q), u = Q / P.Qh, um = Math.pow(u, P.mu);
        const cible = P.Dmin + P.Dmax * um / (1 + um), D0 = avant.D[s], e0 = avant.e[s];
        const D = cible > D0 ? D0 + (dt / P.tauMonte) * (cible - D0) : D0 + (dt / P.tauDescend) * (cible - D0) / (1 + P.kEmpreinte * e0);
        const x = D / (D + P.Dempreinte), e = e0 + (x > e0 ? dt / P.tauMarquage : dt / P.tauOubli) * (x - e0);
        assert.ok(proche(monde.Qm[0][s], Qm) && proche(monde.Q[s], Q) && proche(monde.D[s], D) && proche(monde.empreinte[s], e), `veine ${s} au tic ${avant.tic}`);
        vus.veines++;
      }
      // § 3.5 : biomasse visée
      const T = monde.travail;
      let s = Math.max(monde.usage[i], P.kGaine * (T.sup[i] - P.qGaine)) - P.usage0, cible = s > 0 ? s / (P.usageDemi + s) : 0;
      const v = T.dmx[i] - P.Dprotege; if (v > 0) cible = Math.max(cible, P.pVeine * v / (P.DprotegeDemi + v));
      if (P.pEmpreinte > 0) cible = Math.max(cible, P.pEmpreinte * T.imx[i]);
      // la cellule d'un cœur repu d'au moins un nutriment : au moins pEmpreinte (§ 3.5 ; arbitrage 2 sur la correction 2 du lot A)
      if (org.etat.coeurs.some(H => H.cellule === i && H.repu.some(r => r === 1))) cible = Math.max(cible, P.pEmpreinte);
      if (cible < P.mNourrie && monde.gisement[i] !== 0 && monde.reserve[0][i] > 0) cible = P.mNourrie;
      assert.ok(proche(monde.cible[i], cible), `cible de ${i} au tic ${avant.tic} : ${monde.cible[i]} contre ${cible}`);
      vus.tissu++;
      // § 3.3 : absorption, sol → réserve
      if (avant.sol[i] > 0 && monde.richesse[0][i] > 0) {
        const psi = avant.prov[i] > 0 ? avant.prov[i] / (P.capaciteReserve[0] * avant.m[i]) : 0;
        let xa = P.absorption * dt * (1 - psi / monde.richesse[0][i]); if (xa > avant.sol[i]) xa = avant.sol[i];
        assert.equal(monde.reserve[0][i], xa > 0 ? avant.sol[i] - xa : avant.sol[i], `absorption de ${i} au tic ${avant.tic}`);
        vus.absorption++;
      }
    }
    // § 3.3 et 3.9 : prélèvement du cœur (le cœur de départ, seul), trésor, revenu ; w_c lue sur la phase du cœur (l'âge
    // de son dernier battement : prochain − période)
    const c = avant.coeur;
    if (c >= 0 && c === celluleCoeur(org) && org.etat.coeurs.length === 1 && garde(c)) {
      const per = P.periodePouls, h = P.prelevement[0] * (1 + P.modulationCoeur * f((((avant.tic - avant.prochain) % per + per) % per) / per));
      const phiEtoile = monde.solution[0][c], puits = h > 0 && Math.max(avant.phi[c], 0) > P.phiCoeur[0];
      const q = puits ? Math.max(h * (Math.max(phiEtoile, 0) - P.phiCoeur[0]) * dt, 0) : 0;
      assert.ok(proche(org.etat.prelevement[0], q / dt), `prélèvement au tic ${avant.tic} : ${org.etat.prelevement[0]} contre ${q / dt}`);
      assert.ok(proche(org.etat.coeurs[0].tresor[0], Math.min(avant.tresor + q, plafondCoeur(monde, org, 0))), `trésor au tic ${avant.tic}`);
      assert.ok(proche(org.etat.revenu[0], avant.revenu + (q / dt - avant.revenu) * dt / P.tauRevenu), `revenu au tic ${avant.tic}`);
      if (q > 0) vus.coeur++;
    }
    // § 3.11 : la matière de l'organisme d'une seconde à la suivante (recomptée depuis l'état ; les bilans à 1 Hz sont
    // retirés du jeu) suit ses cumuls : extrait − brûlé − dépensé − détritus
    if (avant.tic % 10 === 9) {
      const c = org.etat.cumul, total = matiere0(monde, org);
      const flux = c.extrait[0] - ['entretien', 'pompe', 'faim', 'pertes', 'perissable', 'gaspille', 'tropPlein'].reduce((s, n) => s + c[n][0], 0) - c.depense[0] - c.detritus[0];
      if (totalAvant !== null) {
        const ecart = total - totalAvant.total - (flux - totalAvant.flux);
        assert.ok(Math.abs(ecart) <= 1e-9 * total, `bilan au tic ${avant.tic} : écart ${ecart}`);
        vus.bilan++;
      }
      totalAvant = { total, flux };
    }
  }
  // chaque équation a été vérifiée sur assez de cas (et le cœur a prélevé)
  console.log(JSON.stringify(vus));
  assert.ok(vus.veines > 10000 && vus.tissu > 10000 && vus.absorption > 1000 && vus.coeur > 50 && vus.bilan >= 29, JSON.stringify(vus));
});
