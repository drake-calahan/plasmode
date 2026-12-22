// PLASMODE v2 — J4-11 (ce qui touche M, lot L11, tâche 1a) : la matière exacte à K = 3 sous le masque de M (cahier du J4,
// § 3.8.1). Scène disqueM (src/logique/scenes-j4.js) en réseau libre : les conductances de départ alternent au-dessus et
// au-dessous de 100, puis suivent les veines, si bien que le masque de M (les arêtes de D ≥ 100) change d'un tic à l'autre ;
// une calcite sous le corps ; le cœur garde son seuil phiCoeur de M (0,6). Graines 1 à 10, 600 tics chacune :
//   (1) la matière de chaque nutriment (sol + corps + brûlé − apporté, monde.js, matiere) ne change pas, à 1e-12 près en
//       valeur relative, à chaque tic ;
//   (2) à chaque fin de pouls, la somme des quatre termes exacts du bilan de l'organisme (lignes L0 à L7 et échanges, comme
//       tests/bilan.test.mjs) égale la variation de sa matière, à 1e-9 près, pour chaque nutriment ;
//   (3) le masque a joué : des arêtes de l'organisme sous 100 et d'autres au-dessus pendant la partie, et du M extrait de
//       la calcite.
// Mutation qui doit faire échouer cet essai (tools/sondes/mutations-l11-1a.mjs) : la correction par corps de M faite sur le
// graphe entier au lieu du sous-graphe E_M (les racines du masque oubliées) — la matière de M n'est plus exacte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere } from '../src/logique/monde.js';
import { SEUIL_D_M } from '../src/logique/mineraux.js';
import { sceneDisqueM } from '../src/logique/scenes-j4.js';

const TERMES = 4, LIGNES = 8, TOLERANCE = 1e-12;
function matiereOrganisme(monde, org, k) {
  const P = org.P; let s = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    s += (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.phi[k][i] + monde.provision[k][i] + monde.chantier[k][i] + P.composition[k] * monde.m[i];
  }
  for (const H of org.etat.coeurs) s += H.tresor[k];
  return s;
}
// les arêtes de l'organisme (les deux cellules à lui) au-dessus et au-dessous du seuil
function aretes(monde, org) {
  let haut = 0, bas = 0;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (let d = 0; d < 4; d++) {
      const j = i + monde.voisin[2 * d]; if (j < 0 || j >= monde.N || monde.proprio[j] !== org.id) continue;
      if (monde.D[4 * i + d] >= SEUIL_D_M) haut++; else bas++;
    }
  }
  return { haut, bas };
}

test('J4-11 (M) : à K = 3 sous le masque de M, la matière de chaque nutriment est exacte à 1e-12 à chaque tic, et le bilan de l\'organisme à 1e-9 à chaque pouls (graines 1 à 10)', () => {
  let pireMatiere = 0, pireBilan = 0, pouls = 0;
  for (let graine = 1; graine <= 10; graine++) {
    const { monde, org, calcite } = sceneDisqueM({ graine, D: null });
    assert.equal(monde.K, 3);
    const K = monde.K, depart = [0, 1, 2].map(k => matiere(monde, k));
    const avant = [0, 1, 2].map(k => matiereOrganisme(monde, org, k));
    let haut = 0, bas = 0, sol0 = 0;
    for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === calcite) sol0 += monde.reserve[2][i];
    for (let t = 0; t < 600; t++) {
      avancer(monde);
      for (let k = 0; k < K; k++) {
        const e = Math.abs(matiere(monde, k) - depart[k]) / Math.abs(depart[k]);
        pireMatiere = Math.max(pireMatiere, e);
        assert.ok(e <= TOLERANCE, `graine ${graine}, tic ${monde.tic}, nutriment ${k} : écart relatif ${e}`);
      }
      if (t % 50 === 0) { const a = aretes(monde, org); haut += a.haut > 0 ? 1 : 0; bas += a.bas > 0 ? 1 : 0; }
      if (monde.tic % 60 !== 0) continue;
      pouls++;
      const B = org.etat.bilan;
      for (let k = 0; k < K; k++) {
        const lignes = B.lignes.slice(k * LIGNES, k * LIGNES + LIGNES);
        const exacts = [lignes[0] + lignes[1], -(lignes[2] + lignes[3]), -(lignes[4] + lignes[5] + lignes[6] + lignes[7]), B.echanges[k]];
        const somme = exacts[0] + exacts[1] + exacts[2] + exacts[3], apres = matiereOrganisme(monde, org, k), variation = apres - avant[k];
        const ecart = Math.abs(somme - variation) / Math.max(1, Math.abs(apres));
        pireBilan = Math.max(pireBilan, ecart);
        assert.ok(ecart <= 1e-9, `graine ${graine}, tic ${monde.tic - 1}, k ${k} : somme des termes ${somme}, variation ${variation}`);
        avant[k] = apres;
      }
      assert.equal(B.termes.length, TERMES * K);
    }
    let sol = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === calcite) sol += monde.reserve[2][i];
    assert.ok(haut > 0 && bas > 0, `graine ${graine} : des arêtes au-dessus et au-dessous de 100 (${haut}, ${bas} relevés)`);
    assert.ok(sol < sol0, `graine ${graine} : du M extrait de la calcite (${sol0} → ${sol})`);
  }
  console.log(`J4-11 (M) : matière au pire ${pireMatiere.toExponential(2)} (relatif, par tic), bilan au pire ${pireBilan.toExponential(2)} (${pouls} pouls)`);
});
