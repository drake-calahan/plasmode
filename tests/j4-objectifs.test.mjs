// PLASMODE v2 — J4-45, objectifs neufs des actes III et IV (cahier du J4, § 2.5 et § 4.3) ; lot L11, tâche 2 : le type
// 20 `revele` du Noir (src/logique/lieux/objectifs-actes34.js), sur une scène fabriquée.
//
// La scène : un petit lieu de l'acte III (maille 40, boîte de rayon 18, vue 3 : rien n'est révélé au-delà du corps), une goutte de 200 cellules sur le départ qui
// couvre le gisement 0 et deux calcites (numéros 4 et 5, rayon 2, 13 cellules chacune) ; trois flocons listés (1 à 3),
// à 14 cellules du départ. Les révélations se posent à la main (gisementsReveles, un bit par organisme) et le calibre par le champ D des
// arêtes ; l'évaluation (evaluerObjectif, objectifs.js) est appelée aux tics d'évaluation (≡ 0 mod 10), sans jouer de tic.
//
// `revele` (§ 4.3) : vrai quand ≥ n gisements de la liste sont révélés à l'organisme 1 et chaque calcite est tenue (8
// cellules du corps compté, gisement non vide) par un chemin au cœur dont chaque arête a D ≥ dCalibre ; tenu 60 tics.
import test from 'node:test';
import assert from 'node:assert/strict';

const SCENE = {
  nom: 'essaiRevele', acte: 3, nutriments: 3, largeur: 40, hauteur: 40, murs: { boiteRonde: { cx: 20, cy: 20, rayon: 18 } },
  depart: { x: 20, y: 20 }, goutte: 200, vue: 3, notions: ['appel'], fin: 7200, curiositeDepart: 1,
  gisements: [
    { numero: 0, x: 20, y: 20, rayon: 1, parCellule: 23, richesse10: 15, odorat: 6 },
    { numero: 1, x: 34, y: 20, rayon: 1, parCellule: 55, richesse10: 15, odorat: 6 },
    { numero: 2, x: 6, y: 20, rayon: 1, parCellule: 55, richesse10: 15, odorat: 6 },
    { numero: 3, x: 20, y: 34, rayon: 1, parCellule: 55, richesse10: 15, odorat: 6 },
    { numero: 4, x: 25, y: 20, rayon: 2, parCellule: 12, richesse10: 15, odorat: 0, nature: 'calcite', k: 2 },
    { numero: 5, x: 15, y: 20, rayon: 2, parCellule: 12, richesse10: 15, odorat: 0, nature: 'calcite', k: 2 },
  ],
  objectif: { type: 'revele', gisements: [1, 2, 3], n: 2, calcites: [4, 5], dCalibre: 100 },
};

async function modules() {
  const charger = await import('../src/logique/lieux/charger.js');
  const objectifs = await import('../src/logique/lieux/objectifs.js');
  const a34 = await import('../src/logique/lieux/objectifs-actes34.js');
  return { ...charger, ...objectifs, ...a34 };
}

// la scène chargée ; `objectif` remplace celui de SCENE
async function scene(objectif = SCENE.objectif) {
  const M = await modules();
  const m = M.chargerLieu({ ...structuredClone(SCENE), objectif: structuredClone(objectif) }, { graine: 1, jouerDepart: false });
  return { M, m, L: m.etat.lieu, org: m.organismes[1] };
}
// révèle à l'organisme 1 les gisements `numeros` (numéros du lieu ; monde : + 1)
const reveler = (m, numeros) => { for (const g of numeros) m.etat.gisementsReveles[g + 1] |= 1; };
// une évaluation au tic t
const evaluer = (s, t) => { s.m.tic = t; return s.M.evaluerObjectif(s.m, s.L, s.org); };

test('J4-45 revele : la scène tient les calcites par la goutte (≥ 8 cellules chacune), rien de listé n\'est révélé au départ', async () => {
  const { m } = await scene();
  for (const g of [4, 5]) {
    let n = 0;
    for (let i = 0; i < m.N; i++) if (m.gisement[i] === g + 1 && m.proprio[i] === 1) n++;
    assert.ok(n >= 8, `calcite ${g} : ${n} cellules du joueur`);
  }
  for (const g of [1, 2, 3]) assert.equal(m.etat.gisementsReveles[g + 1] & 1, 0, `flocon ${g} non révélé`);
});

test('J4-45 revele : faux (rien de révélé), faux à n − 1, faux à D 99 ; vrai à la limite (n révélés, D = dCalibre), victoire au tic d\'évaluation où la tenue atteint 60', async () => {
  let s = await scene();
  s.m.D.fill(200);
  for (let t = 10; t <= 200; t += 10) assert.equal(evaluer(s, t), 0, `rien de révélé, tic ${t}`);
  s = await scene(); s.m.D.fill(200); reveler(s.m, [1]);
  for (let t = 10; t <= 200; t += 10) assert.equal(evaluer(s, t), 0, `n − 1 révélés, tic ${t}`);
  s = await scene(); s.m.D.fill(99); reveler(s.m, [1, 2, 3]);
  for (let t = 10; t <= 200; t += 10) assert.equal(evaluer(s, t), 0, `D 99 < dCalibre 100, tic ${t}`);
  s = await scene(); s.m.D.fill(100); reveler(s.m, [2, 3]);
  const issues = [];
  for (let t = 10; t <= 70; t += 10) issues.push(evaluer(s, t));
  assert.deepEqual(issues, [0, 0, 0, 0, 0, 0, 1], 'tenu depuis le tic 10 : victoire au tic 70 (tenue de 60 tics), pas avant');
  assert.equal(s.L.etatObjectif.progres, 1000);
});

test('J4-45 revele : une calcite épuisée n\'est plus tenue ; la variante dCalibre 0 relie sans calibre', async () => {
  let s = await scene(); s.m.D.fill(200); reveler(s.m, [1, 2]);
  const G = s.m.etat.gisements[5 + 1]; G.reste = 0;
  for (let t = 10; t <= 200; t += 10) assert.equal(evaluer(s, t), 0, `calcite 5 vide, tic ${t}`);
  s = await scene({ ...SCENE.objectif, dCalibre: 0 }); s.m.D.fill(0); reveler(s.m, [1, 3]);
  const issues = [];
  for (let t = 10; t <= 70; t += 10) issues.push(evaluer(s, t));
  assert.deepEqual(issues, [0, 0, 0, 0, 0, 0, 1], 'variante : D 0 suffit');
});

test('J4-45 revele : tenue interrompue une évaluation, la suite repart de zéro', async () => {
  const s = await scene(); s.m.D.fill(150); reveler(s.m, [1, 2]);
  const issues = [];
  for (let t = 10; t <= 50; t += 10) issues.push(evaluer(s, t));
  s.m.D.fill(0); issues.push(evaluer(s, 60)); s.m.D.fill(150);
  for (let t = 70; t <= 130; t += 10) issues.push(evaluer(s, t));
  assert.deepEqual(issues, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1], 'tenu de 10 à 50, rompu à 60, repris à 70 : victoire à 130');
});

test('J4-45 revele : goal() rend le type 20 et la ligne chiffrée ; estimerAvancement dans [0, 1], croissant avec la mesure', async () => {
  const s = await scene(); s.m.D.fill(0);
  const av = [];
  for (const [t, vus] of [[10, []], [20, [1]], [30, [1, 2]]]) {
    reveler(s.m, vus);
    assert.equal(evaluer(s, t), 0);
    const a = s.M.estimerAvancement(null, s.m, null, 1);
    assert.ok(a >= 0 && a <= 1, `avancement ${a}`);
    av.push(a);
  }
  assert.ok(av[0] < av[1] && av[1] < av[2], `croissant avec les gisements vus : ${av.join(', ')}`);
  const g = s.M.goal(s.m, 1);
  assert.equal(g.id, 20); assert.equal(g.cible, 1000); assert.ok(g.avancement > 0 && g.avancement < 1);
  assert.equal(s.M.ligneObjectifActes34(s.m, 1), 'Gisements vus 2 / 2 · calcites reliées 0 / 2', 'D 0 < 100 : aucune calcite reliée');
  s.m.D.fill(100); evaluer(s, 40);
  assert.equal(s.M.ligneObjectifActes34(s.m, 1), 'Gisements vus 2 / 2 · calcites reliées 2 / 2');
  const s2 = await scene(); reveler(s2.m, [3]); s2.m.D.fill(100);
  assert.equal(s2.M.ligneObjectifActes34(s2.m, 1), 'Gisements vus 1 / 2 · calcites reliées 2 / 2');
});

test('J4-45 revele : refusé hors des actes III et IV ; déclarations invalides nommées', async () => {
  const { verifierLieu } = await modules();
  assert.equal(verifierLieu(structuredClone(SCENE)), true);
  // à l'acte II (nutriments 2, sans calcite), le type 20 est refusé
  const a2 = structuredClone(SCENE); a2.acte = 2; a2.nutriments = 2;
  for (const g of a2.gisements) { delete g.nature; delete g.k; g.odorat = 6; }
  a2.objectif.calcites = [];
  assert.throws(() => verifierLieu(a2), e => e instanceof RangeError && /revele/.test(e.message) && /acte/.test(e.message));
  const cas = [
    [{ n: 4 }, /n 4/], [{ n: 0 }, /n 0/], [{ gisements: [1, 99] }, /gisements/], [{ gisements: [1, 1, 2] }, /gisements/],
    [{ calcites: [1] }, /calcites/], [{ dCalibre: -1 }, /dCalibre/], [{ gisements: undefined }, /gisements/],
  ];
  for (const [delta, motif] of cas) {
    const d = structuredClone(SCENE); Object.assign(d.objectif, delta);
    if (delta.gisements === undefined && 'gisements' in delta) delete d.objectif.gisements;
    assert.throws(() => verifierLieu(d), e => e instanceof RangeError && motif.test(e.message), JSON.stringify(delta));
  }
});

// (corrections après la contre-épreuve de L11-2, m3 : la mutation X8, « >= TENU_MIN » devenu « > », survivait ; la goutte
// couvre les 13 cellules de chaque calcite) : la calcite 4 réduite à 8 cellules, puis à 7 (données fabriquées : les autres
// cellules du disque ôtées du gisement, les plus loin du départ d'abord)
test('J4-45 revele : une calcite est tenue à 8 cellules du corps (vrai), non à 7 (faux)', async () => {
  for (const [garde, attendu] of [[8, 1], [7, 0]]) {
    const s = await scene(); s.m.D.fill(100); reveler(s.m, [1, 2]);
    const W = s.m.L, cellules = [];
    for (let i = 0; i < s.m.N; i++) if (s.m.gisement[i] === 4 + 1) cellules.push(i);
    assert.equal(cellules.length, 13);
    cellules.sort((a, b) => Math.hypot(b % W - 20, ((b / W) | 0) - 20) - Math.hypot(a % W - 20, ((a / W) | 0) - 20) || a - b);
    for (const i of cellules.slice(0, 13 - garde)) s.m.gisement[i] = 0;
    for (const i of cellules.slice(13 - garde)) assert.equal(s.m.proprio[i], 1, 'la cellule gardée est au corps');
    const issues = [];
    for (let t = 10; t <= 70; t += 10) issues.push(evaluer(s, t));
    assert.deepEqual(issues, attendu ? [0, 0, 0, 0, 0, 0, 1] : [0, 0, 0, 0, 0, 0, 0], `calcite 4 à ${garde} cellules du corps`);
    assert.equal(s.M.ligneObjectifActes34(s.m, 1), `Gisements vus 2 / 2 · calcites reliées ${attendu ? 2 : 1} / 2`);
  }
});

// (corrections après la contre-épreuve de L11-2, m4 : la mutation X13, terme des calcites reliées ôté de l'avancement,
// survivait ; l'essai de goal() ne faisait croître que les gisements vus)
test('J4-45 revele : estimerAvancement croît quand une calcite devient reliée (gisements vus fixes, sans tenue)', async () => {
  const s = await scene(); reveler(s.m, [1]);   // 1 vu sur n = 2 : la tenue ne commence pas
  const G5 = s.m.etat.gisements[5 + 1], reste5 = G5.reste;
  const av = [], lignes = [];
  const etape = t => { assert.equal(evaluer(s, t), 0); av.push(s.M.estimerAvancement(null, s.m, null, 1)); lignes.push(s.M.ligneObjectifActes34(s.m, 1)); };
  s.m.D.fill(0); etape(10);                       // aucune calcite reliée (D 0 < dCalibre 100)
  s.m.D.fill(100); G5.reste = 0; etape(20);       // la calcite 4 reliée, la 5 vide
  G5.reste = reste5; etape(30);                   // les deux reliées
  assert.deepEqual(lignes, ['Gisements vus 1 / 2 · calcites reliées 0 / 2', 'Gisements vus 1 / 2 · calcites reliées 1 / 2', 'Gisements vus 1 / 2 · calcites reliées 2 / 2']);
  assert.ok(av[0] < av[1] && av[1] < av[2], `croissant avec les calcites reliées : ${av.join(', ')}`);
  assert.equal(s.L.etatObjectif.tenus, 0);
});
