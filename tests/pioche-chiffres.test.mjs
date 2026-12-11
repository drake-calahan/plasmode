// Décision 92 (d) du cahier du jalon 2 (§ 0.27 ; § 3.10.14, § 5.6, J2-27 c) : les chiffres d'arène des cartes de la pioche
// sont une table de données produite par un outil (tools/pioche-cartes.mjs, mode table) à partir des relevés de l'arène
// (J2-27 sur la place de référence, l'expert, 9 000 tics, graines 1 à 20 ; run GitHub Actions 48710017245, relevés dans
// docs/v2/j2/batteries/) ; la table porte ses graines et sa commande. L'essai :
//   - recalcule la table depuis les relevés (allèle moins sauvage, moyenne des graines appariées) ;
//   - rejoue l'arène sur la graine 1 (le sauvage jusqu'à 900 s, la Tranchante jusqu'à 300 s) et retrouve les relevés ;
//   - trouve la planche A (sauvage) et B (allèle) de chaque carte, à la même échelle (mode planches, même arène).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { tableDesChiffres, RELEVES_TABLE, lirePng } from '../tools/pioche-cartes.mjs';
import { jouerTrancheSuite, LOT_PIOCHE, VARIANTES_27 } from '../tools/arene-j2-suite.mjs';

const racine = new URL('../', import.meta.url);
const lire = f => readFileSync(new URL(f, racine), 'utf8');
const TABLE = JSON.parse(lire('assets/pioche/chiffres.json'));
const RELEVES = lire(RELEVES_TABLE).trim().split('\n').map(l => JSON.parse(l));
const CLES = ['cellules', 'matiere', 'nourriture'], TEMPS = ['t300', 't600', 't900'];

test('décision 92 (d) : la table des chiffres d\'arène est celle que l\'outil tire des relevés ; elle porte ses graines et sa commande', () => {
  assert.deepEqual(TABLE, tableDesChiffres(RELEVES));
  assert.deepEqual(TABLE.graines, [1, 20]);
  assert.match(TABLE.commande, /tools\/arene\.mjs --critere J2-27 --lieu reference/);
  assert.match(TABLE.commande, /tools\/pioche-cartes\.mjs table/);
  assert.equal(TABLE.releves, RELEVES_TABLE);
  // 12 variantes (le sauvage et les 11 allèles du lot), 20 graines chacune
  for (const v of VARIANTES_27) assert.equal(RELEVES.filter(l => l.variante === v).length, 20, v);
  for (const a of LOT_PIOCHE) {
    const c = TABLE[a.locus]?.[a.allele];
    assert.ok(c, `${a.nom} : sa ligne`);
    for (const t of TEMPS) for (const k of CLES) assert.ok(Number.isFinite(c[t][k]), `${a.nom} ${t} ${k}`);
  }
});

test('décision 92 (d) : la table rejouée sur la graine 1 donne les mêmes relevés (sauvage à 300, 600 et 900 s ; Tranchante à 300 s)', async () => {
  const releve = v => RELEVES.find(l => l.variante === v && l.graine === 1);
  const [s] = await jouerTrancheSuite({ critere: 'J2-27', lieu: 'reference', variante: 'sauvage', graines: [1, 1] }, () => {});
  for (const t of TEMPS) assert.deepEqual(s[t], releve('sauvage')[t], `sauvage ${t}`);
  const [x] = await jouerTrancheSuite({ critere: 'J2-27', lieu: 'reference', variante: 'tranchante', graines: [1, 1], duree: 3000 }, () => {});
  assert.deepEqual(x.t300, releve('tranchante').t300, 'Tranchante t300');
});

test('décision 92 (d) : chaque carte a sa planche A (sauvage) et B (allèle), à la même échelle, tirées de l\'arène', () => {
  assert.equal(TABLE.planches.graine, 1); assert.equal(TABLE.planches.tic, 3000);
  assert.match(TABLE.planches.commande, /tools\/pioche-cartes\.mjs planches/);
  for (const a of LOT_PIOCHE) {
    const A = new URL(`assets/pioche/${a.locus}-${a.allele}-A.png`, racine), B = new URL(`assets/pioche/${a.locus}-${a.allele}-B.png`, racine);
    assert.ok(existsSync(A) && existsSync(B), `${a.nom} : planches A et B`);
    const pa = lirePng(readFileSync(A)), pb = lirePng(readFileSync(B));
    assert.deepEqual([pa.largeur, pa.hauteur], [pb.largeur, pb.hauteur], `${a.nom} : même échelle`);
  }
});
