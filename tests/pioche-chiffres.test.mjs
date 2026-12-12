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

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; contre-d92.md, défaut 3 :
// l'essai précédent ne lit que l'existence et la taille des planches ; une planche B tirée du sauvage, ou d'un autre tic,
// passerait. Celui-ci lit l'image : (1) l'outil (planchesDe, la fonction du mode planches) refait les planches A et B
// d'Arythmie (1-3) à l'octet près de celles du dépôt ; (2) pour chaque carte, les pixels de B diffèrent de ceux de A sur 1 %
// de l'image au moins (pixelsPng, le décodeur de l'outil : RVB 8 bits, filtre nul, la forme qu'écrit tools/png.mjs).
// Mutation qui le fait échouer : B tirée du sauvage (monde('sauvage') pour les deux) ; ou une planche du dépôt changée.
test('décision 93 (c) du J2, contre-d92 défaut 3 : les planches se lisent ; l\'outil refait celles d\'Arythmie à l\'octet près, et B diffère de A sur 1 % des pixels au moins pour chaque carte', async () => {
  const { planchesDe, pixelsPng } = await import('../tools/pioche-cartes.mjs');
  assert.equal(typeof planchesDe, 'function', 'planchesDe exportée par l\'outil');
  const a = LOT_PIOCHE.find(x => x.locus === 1 && x.allele === 3);
  const p = await planchesDe(a, { graine: TABLE.planches.graine, tic: TABLE.planches.tic });
  for (const [cote, png] of [['A', p.A], ['B', p.B]]) {
    const depot = readFileSync(new URL(`assets/pioche/1-3-${cote}.png`, racine));
    assert.ok(Buffer.compare(Buffer.from(png), depot) === 0, `Arythmie, planche ${cote} : l'outil la refait à l'octet près (${png.length} et ${depot.length} octets)`);
  }
  for (const x of LOT_PIOCHE) {
    const A = pixelsPng(readFileSync(new URL(`assets/pioche/${x.locus}-${x.allele}-A.png`, racine)));
    const B = pixelsPng(readFileSync(new URL(`assets/pioche/${x.locus}-${x.allele}-B.png`, racine)));
    assert.equal(A.px.length, 3 * A.largeur * A.hauteur);
    let n = 0;
    for (let i = 0; i < A.px.length; i += 3) if (A.px[i] !== B.px[i] || A.px[i + 1] !== B.px[i + 1] || A.px[i + 2] !== B.px[i + 2]) n++;
    assert.ok(n >= 0.01 * A.largeur * A.hauteur, `${x.nom} : ${n} pixels de B diffèrent de A (sur ${A.largeur * A.hauteur})`);
  }
});

// Décision 93 (c) du J2 (dette du premier lot d'interface, dette.md § 3 ; décision 82 k du J3) ; controle-final-3.md : « la
// planche B porte une petite croix blanche au bord gauche du disque, aux trois profils », cause non lue. Cause lue : c'est
// la croix des intentions de tools/voir.mjs (image(), option intentions, oui par défaut : une croix [235, 240, 255] sur la
// cible de chaque Appel en cours de l'expert), que le mode planches ne coupait pas ; elle tombe sur les planches B de
// Bradycarde, Arythmie, Nappe et Éclaireuse (26, 26, 13 et 13 pixels clairs). Aucune planche ne porte plus de pixel clair
// (les trois canaux à 200 ou plus : rien d'autre n'en dessine sur une planche).
// Mutation qui le fait échouer : l'option intentions: false ôtée du mode planches (puis le mode rejoué).
test('décision 93 (c) du J2, contrôle final 3 : aucune planche ne porte la croix blanche des intentions (aucun pixel clair, trois canaux ≥ 200)', async () => {
  const { pixelsPng } = await import('../tools/pioche-cartes.mjs');
  for (const x of LOT_PIOCHE) for (const cote of ['A', 'B']) {
    const P = pixelsPng(readFileSync(new URL(`assets/pioche/${x.locus}-${x.allele}-${cote}.png`, racine)));
    let n = 0;
    for (let i = 0; i < P.px.length; i += 3) if (P.px[i] >= 200 && P.px[i + 1] >= 200 && P.px[i + 2] >= 200) n++;
    assert.equal(n, 0, `${x.nom}, planche ${cote} : ${n} pixels clairs`);
  }
});
