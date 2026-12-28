// Cahier du jalon 2, § 7.2, tâche 9 (budget) et J2-43 (a, b, f) ; § 0.8, décision 42 (d) : les outils de budget rendent
// leurs champs, sur des scènes fabriquées et petites (essais sans temps : aucune durée n'est jugée ici).
// - tools/perf.mjs --trame : remplir une trame du J2 (63·N + 13 812 octets), moyenne, p99, pire, charge ;
// - tools/perf.mjs --lieu <lieu> --automate <automate> et --scene contact|duelMiroir : la partie jouée `executions` fois,
//   médiane par tic, puis moyenne, p99 et pire ; chaque tic rangé par la taille du corps du joueur (tranches de 1 000
//   cellules, et les tics à 2 000 cellules au plus) et marqué s'il porte une passe de structures, un pas de contact ou une
//   décision de rivale ; les tics sans marque à part ; le pic ;
// - tools/perf.mjs --j1 --temoin-partie <dossier> : la scène disque chronométrée aussi par le partie.js du témoin ;
// - tools/alloc.mjs et tools/desopt.mjs acceptent les scènes contact et duelMiroir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outil = nom => path.join(RACINE, 'tools', nom);
/** Lance un outil, rend ses lignes JSON (les lignes « # … » sont des commentaires). */
function lancer(args, options = []) {
  const r = spawnSync(process.execPath, [...options, ...args], { encoding: 'utf8', cwd: RACINE, maxBuffer: 1 << 26 });
  assert.equal(r.status, 0, `${args.join(' ')} : ${r.stderr}`);
  return r;
}
const lignesJson = sortie => sortie.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l));
const fini = x => typeof x === 'number' && Number.isFinite(x);
function statsDe(s, quoi) {
  assert.ok(s && typeof s === 'object', `${quoi} : objet`);
  for (const k of ['moyenne', 'p99', 'pire']) assert.ok(fini(s[k]) && s[k] >= 0, `${quoi}.${k} : ${s[k]}`);
  assert.ok(s.p99 <= s.pire + 1e-12 && s.moyenne <= s.pire + 1e-12, `${quoi} : p99 et moyenne sous le pire`);
}

// un petit lieu fabriqué (acte I), au format des lieux (§ 4)
const LIEU = {
  nom: 'essai-perf', refLieu: 9010, acte: 1, largeur: 32, hauteur: 32,
  murs: { boiteRonde: { cx: 16, cy: 16, rayon: 14 } }, depart: { x: 16, y: 16 }, goutte: 30,
  gisements: [{ numero: 0, x: 16, y: 16, rayon: 2, parCellule: 23, richesse10: 15, odorat: 6 }, { numero: 1, x: 22, y: 16, rayon: 2, parCellule: 40, richesse10: 15, odorat: 6 }],
  notions: ['appel'], fin: 9000, objectif: null, observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
};

test('perf --trame : une trame du J2 remplie (63·N + 13 812 octets), moyenne, p99, pire et charge rendus', () => {
  const r = lancer([outil('perf.mjs'), '--trame', '--cellules', '300', '--executions', '1', '--appels', '20']);
  const l = lignesJson(r.stdout).filter(x => x.mesure === 'trame');
  assert.equal(l.length, 1);
  const t = l[0];
  statsDe(t, 'trame');
  assert.equal(t.cellules, 300);
  assert.ok(Number.isInteger(t.vivantes) && t.vivantes > 0, `vivantes ${t.vivantes}`);
  assert.ok(Number.isInteger(t.N) && t.N > 0);
  // refondu au lot C2 du J3 (J3-19, décision 70 c : les six essais de taille refondus une fois) : la trame a les champs 36
  // à 38 de l'acte II ; forme d'avant : « assert.equal(t.octets, 63 * t.N + 13812, 'la trame du J2') »
  // refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.octets, 76 * t.N + 14580, …) »
  // refondu à la tâche I2 du J3 (décisions 85 d et 89 b : les champs 39 à 45 suivent le champ 38, la trame fait 78·N + 17 412 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.octets, 76 * t.N + 14964, '… et les champs 36 à 38') »
  // refondu à la tâche I2b du J3 (décision 92 e : le champ 46, autodigestion, suit le champ 45 ; la trame fait 78·N + 17 424 octets ; les essais de taille refondus une fois) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 17412, '… et les champs 36 à 45') »
  // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 17424, 'la trame du J2 (63·N + 13 812 octets) et les champs 36 à 46'); »
  // refondu au lot V1 du J3 (décision 148 b : le champ 47, « Voies de la rivale », Int32 × 4, suit le champ 46 ; la trame fait 78·N + 17 448 octets) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 17432, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 46'); »
  // refondu au lot S1-1a (docs/v2/s1/SPEC.md § 3.1 : le champ 50, « Ordres et routes », Int32 × 6 × 17, suit le champ 47, 48 et 49 réservés ; la trame fait 78·N + 17 856 octets) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 17448, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 47'); »
  // refondu au lot S1-1c (docs/v2/s1/SPEC.md § 2.11, § 2.17 et § 3.1 : les champs 48, « Échéances », Int32 × 6 × 8, et 49, « Budget du pouls », Float32 × 8, suivent le champ 50 ; la trame fait 78·N + 18 080 octets) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 17856, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 47 et 50'); »
  // refondu à la décision 162 (e) (cahier du J3, § 0.44 : le champ 51, « Vivres de la rivale », Int32 × 6, suit le champ 49 ; la trame fait 78·N + 18 104 octets) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 18080, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 50'); »
  // refondu à la décision 172 (c) (cahier du J3, § 0.54 : les champs 52, « Chemins des cœurs », Int32 × 9 × 4, et 53, « Portée de la Lame », Uint8 × N, suivent le champ 51 ; la trame fait 79·N + 18 248 octets) ; forme d'avant : « assert.equal(t.octets, 78 * t.N + 18104, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 51'); »
  // refondu à la décision 194 (b et d) (cahier du J3, § 0.76 : le champ 54, « Coups du joueur sur la rivale », Int32 × 9, suit le champ 53 ; le champ 55, « Comptes du gain », Float32 × 44, le suit ; puis à la décision 182 (c), § 0.64 : le champ 56, « Chemins de la Poussée », Int32 × 30 × 2, suit le champ 55 ; la trame fait 79·N + 18 700 octets) ; forme d'avant : « assert.equal(t.octets, 79 * t.N + 18248, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 53'); »
  // refondu à la décision 203 (d) (cahier du J3, § 0.85 : le champ 58, « Seconds cœurs et cœur pressé », Int32 8 × 8 puis × 6, suit le champ 56 ; la trame fait 79·N + 18 980 octets) ; forme d'avant : « 79 * t.N + 18700 », « les champs 36 à 56' »
  // refondu à la décision 199 (b) (cahier du J3, § 0.81 : le champ 59, « Passages des Appels », Int32 × 18 × 6, suit le champ 56 ; la trame fait 79·N + 19 132 octets) ; forme d'avant : « assert.equal(t.octets, 79 * t.N + 18700, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 56'); »
  // à la quatrième réunion (T2b-5 et T2b-1c), les deux ensemble : 58, puis 59, 79·N + 19 412 octets
  // à la réunion de T3-1 (décision 230 a : le champ 60, trajets) et de T2b-10 (décisions 218 et 224 d), les champs 57 et 61 suivent le champ 60 : 61 champs, 80·N + 20 208 octets
  // à la décision 266 (c) (lot T2b-22), le champ 63 suit le champ 61 : 62 champs, 80·N + 20 324 octets
  assert.equal(t.octets, 80 * t.N + 20324, 'la trame du J2 (63·N + 13 820 octets) et les champs 36 à 63');
  assert.equal(t.appels, 20); assert.equal(t.executions, 1);
  assert.ok(Array.isArray(t.charge) && t.charge.length === 2 && t.charge.every(fini), 'charge avant et après');
});

/** Les champs d'une mesure de partie (--lieu ou --scene). */
function champsPartie(p, tics) {
  assert.equal(p.mesure, 'partie');
  assert.equal(p.tics, tics);
  statsDe(p, 'partie');
  assert.ok(p.pic && fini(p.pic.ms) && Number.isInteger(p.pic.tic) && p.pic.tic >= 0 && p.pic.tic < tics && Number.isInteger(p.pic.cellules), 'pic : tic, ms, cellules');
  assert.ok(Math.abs(p.pic.ms - p.pire) <= 1e-12, 'le pic est le pire tic');
  // les tics à 2 000 cellules au plus (seuil (a)) ; les tranches de 1 000 cellules couvrent tous les tics
  assert.ok(p.sous2000 && Number.isInteger(p.sous2000.tics), 'sous2000');
  if (p.sous2000.tics > 0) statsDe(p.sous2000, 'sous2000');
  assert.ok(Array.isArray(p.tranches) && p.tranches.length >= 1, 'tranches');
  let n = 0;
  for (const t of p.tranches) {
    assert.ok(Number.isInteger(t.de) && t.a === t.de + 999 && t.de % 1000 === 0, `tranche ${t.de}–${t.a}`);
    assert.ok(Number.isInteger(t.tics) && t.tics > 0 && fini(t.moyenne) && fini(t.pire), `tranche ${t.de}`);
    n += t.tics;
  }
  assert.equal(n, tics, 'chaque tic dans une tranche');
  // marques : passe de structures, pas de contact, décision de rivale ; les tics sans marque à part
  assert.ok(p.marques && ['passe', 'contact', 'rivale'].every(k => Number.isInteger(p.marques[k]) && p.marques[k] >= 0), 'marques');
  assert.ok(p.sansMarque && Number.isInteger(p.sansMarque.tics), 'sansMarque');
  if (p.sansMarque.tics > 0) { statsDe(p.sansMarque, 'sansMarque'); assert.ok(fini(p.sansMarque.p99SurMoyenne)); }
  assert.ok(p.sansMarque.tics <= tics);
  assert.ok(Number.isInteger(p.cellulesFin) && p.cellulesFin > 0, 'cellules du joueur à la fin');
  assert.ok(Array.isArray(p.charge) && p.charge.length === 2 && p.charge.every(fini), 'charge');
  assert.equal(typeof p.valide, 'boolean');
}

test('perf --lieu : un lieu fabriqué joué par un automate, chaque tic rangé et marqué', () => {
  const d = mkdtempSync(path.join(tmpdir(), 'perf-j2-')), f = path.join(d, 'lieu.json');
  writeFileSync(f, JSON.stringify(LIEU));
  const r = lancer([outil('perf.mjs'), '--lieu', f, '--automate', 'minimal', '--tics', '40', '--executions', '2']);
  const l = lignesJson(r.stdout).filter(x => x.mesure === 'partie');
  assert.equal(l.length, 1);
  const p = l[0];
  champsPartie(p, 40);
  assert.equal(p.lieu, 'essai-perf'); assert.equal(p.automate, 'minimal'); assert.equal(p.executions, 2); assert.equal(p.graine, 1);
  // un seul organisme : sa passe aux tics ≡ 1 (mod 10), ni contact ni rivale
  assert.equal(p.marques.passe, 4, 'tics 1, 11, 21, 31');
  assert.equal(p.marques.contact, 0); assert.equal(p.marques.rivale, 0);
  assert.equal(p.sansMarque.tics, 36);
  assert.equal(p.sous2000.tics, 40, 'un petit corps');
  assert.deepEqual(p.tranches.map(t => [t.de, t.tics]), [[0, 40]]);
});

test('perf --scene contact et duelMiroir : passes et pas de contact marqués', () => {
  const c = lignesJson(lancer([outil('perf.mjs'), '--scene', 'contact', '--tics', '30', '--executions', '1']).stdout).find(x => x.mesure === 'partie');
  champsPartie(c, 30);
  assert.equal(c.scene, 'contact');
  assert.equal(c.marques.contact, 3, 'tics 1, 11, 21 (acte I, deux organismes)');
  assert.equal(c.marques.rivale, 0, 'la scène contact n\'a pas de décision de rivale');
  assert.ok(c.marques.passe >= 3, 'passes des deux organismes');
  const m = lignesJson(lancer([outil('perf.mjs'), '--scene', 'duelMiroir', '--tics', '30', '--executions', '1']).stdout).find(x => x.mesure === 'partie');
  champsPartie(m, 30);
  assert.equal(m.scene, 'duelMiroir');
  // (duelMiroir, § 2.2 : les deux organismes sont joués par l'expert, aucun n'est une rivale : aucune décision de rivale)
  assert.equal(m.marques.rivale, 0);
  assert.equal(m.marques.contact, 3);
});

// (refondu après la décision 44 du directeur, § 0.9 : « les rivales décident toutes au même tic sur l'état figé » ; la
// logique l'applique depuis ce passage (regles.js, etapeRivales → deciderRivales au tic ≡ PHASE_RIVALES = 2 mod 10).
// Ancien essai : « perf : la marque « décision de rivale » au tic ≡ 2o (mod 10) d'une rivale o, étape des rivales
// installée », qui attendait la marque au tic ≡ 4 pour Azur (o = 2) et rien au tic ≡ 2 ; nouvel essai : la marque au tic
// ≡ 2 dès qu'une rivale vit, rien au tic ≡ 4 ni sans rivale. Preuve par mutation : avec l'ancienne règle de marquesTic
// ((2·o) mod 10 === r), cet essai échoue sur « tic ≡ 2 : la décision de toutes les rivales »)
test('perf : la marque « décision de rivale » au tic ≡ 2 (mod 10) de toutes les rivales (décision 44), étape des rivales installée', async () => {
  const { marquesTic } = await import('../tools/perf.mjs');
  const { estRivale, PHASE_RIVALES } = await import('../src/logique/rivales/rivale.js');
  const { sceneContact } = await import('../src/logique/scenes.js');
  assert.equal(PHASE_RIVALES, 2);
  const { monde } = sceneContact({ graine: 1, souche2: 2 });   // l'organisme 2 est Azur (souche 2)
  const marques = t => { monde.tic = t; return marquesTic(monde, estRivale, true); };
  assert.equal(marques(2), 4, 'tic ≡ 2 : la décision de toutes les rivales');
  assert.equal(marques(12), 4);
  assert.equal(marques(4), 0, 'tic ≡ 4 : plus de décision propre à l\'organisme 2');
  assert.equal(marques(1), 1 | 2, 'tic ≡ 1 : passe de l\'organisme 1 et pas de contact');
  assert.equal(marques(3), 1, 'tic ≡ 3 : passe de l\'organisme 2');
  monde.tic = 2; assert.equal(marquesTic(monde, estRivale, false), 0, 'sans étape des rivales');
  // sans rivale (organisme 2 de souche 3, sans drapeau) : aucune décision
  const { monde: sans } = sceneContact({ graine: 1, souche2: 3 });
  sans.tic = 2; assert.equal(marquesTic(sans, estRivale, true), 0, 'aucune rivale : aucune marque');
});

test('perf --j1 --temoin-partie : la scène disque chronométrée aussi par le partie.js du témoin', () => {
  // le témoin est ici le dépôt lui-même (une copie jetable d'une autre version en mesure)
  const r = lancer([outil('perf.mjs'), '--j1', '--cellules', '300', '--tics', '20', '--executions', '1', '--temoin-partie', RACINE]);
  const t = lignesJson(r.stdout).find(x => x.mesure === 'tic');
  assert.ok(t, 'une ligne « tic »');
  statsDe(t, 'mesurée');
  assert.ok(t.temoin && t.temoin.partie === true && t.temoin.trame === true, 'témoin joué par son partie.js, trame comprise');
  statsDe(t.temoin, 'témoin');
  assert.equal(t.temoin.dossier, RACINE);
  assert.ok(Number.isInteger(t.temoin.cellulesFin) && t.temoin.cellulesFin > 0);
});

test('alloc et desopt acceptent les scènes contact et duelMiroir', async () => {
  for (const scene of ['contact', 'duelMiroir']) {
    const r = lancer([outil('alloc.mjs'), '--scene', scene, '--chauffe', '20', '--tics', '20', '--profil', '0'], ['--expose-gc']);
    assert.match(r.stdout, /le tic seul/, `alloc ${scene}`);
    // J2-43 (b) : les événements du tic seul se comptent (rejeu déterministe de la même partie), et le seuil s'en déduit
    const m = r.stdout.match(/événements du tic seul \(rejeu\) : (\d+) du corps, (\d+) des structures ; seuil \(J2-43 b\) : (\d+) octets/);
    assert.ok(m, `alloc ${scene} : compte des événements et seuil`);
    assert.equal(Number(m[3]), 16384 + 100 * Number(m[1]) + 1024 * Number(m[2]));
  }
  const { desoptimisations } = await import('../tools/desopt.mjs');
  for (const scene of ['contact', 'duelMiroir']) assert.ok(Array.isArray(desoptimisations({ scene, tics: 30, apres: 0 })), `desopt ${scene}`);
});

// J2-43 (b), jugé comme le cahier le dit (§ 7.2) : 5 000 tics après 2 000 de chauffe, le tic seul alloue au plus
// 16 384 octets plus 100 par événement du corps et 1 024 par événement des structures, sans ramassage. La contre-épreuve
// du lot 0a mesurait 403 184 octets (contact) et 360 280 (duelMiroir) : la promesse était tenue sur le papier seulement.
test('J2-43 b : le tic seul tient son budget d\'allocation sur les scènes contact et duelMiroir', () => {
  for (const scene of ['contact', 'duelMiroir']) {
    const r = lancer([outil('alloc.mjs'), '--scene', scene, '--chauffe', '2000', '--tics', '5000', '--profil', '0'], ['--expose-gc']);
    const m = r.stdout.match(/seuil \(J2-43 b\) : (\d+) octets ; (tenu|manqué) \((\d+) octets, (\d+) ramassage\)/);
    assert.ok(m, `alloc ${scene} : verdict rendu`);
    assert.equal(m[2], 'tenu', `alloc ${scene} : ${m[3]} octets pour un seuil de ${m[1]}, ${m[4]} ramassage`);
  }
});

// J2-43 (b), la fonction qui faisait échouer l'essai précédent par moments sur duelMiroir (7 vérifications sur 30 ; de
// 58 000 à 69 000 octets pour 48 436 ; docs/v2/s1/lot-alloc-duel.md). coeurIrait (coeur.js), que la trame appelle à chaque tic où un
// cœur a faim (champ 48), lisait un champ à virgule : tant que le moteur ne l'a ni incorporée ni optimisée, chaque lecture
// met un nombre en boîte (16 octets), et le moment des compilations décide si elle l'est. L'essai la prend au pire : jamais
// optimisée. Le témoin, la même lecture dans une fonction à lui, prouve que la mesure la verrait.
// (T2b-10) La même mesure, les lentilles chargées d'abord, comme dans la page : l'écran y écrit des points { x, y } à virgule, V8 donne leur forme au `depart` du lieu, et la cellule du cœur se
// rangeait en nombre à virgule. placerCoeur (coeur.js) la rend entière.
for (const [ou, page] of [['', ''], [', les lentilles de la page chargées d\'abord', "import './src/interface/lentilles.js';"]]) test('J2-43 b : coeurIrait n\'alloue rien, même jamais optimisée ; le témoin, une lecture de champ à virgule, est vu à 16 octets par appel' + ou, () => {
  const code = `
    ${page}
    import { compterRamassages } from './tools/alloc.mjs';
    import { creerPartie, avancerPartie, mondeDe } from './src/jeu/partie.js';
    import { coeurIrait } from './src/logique/coeur.js';
    const temoin = org => org.etat.baryPoids > 0;
    %NeverOptimizeFunction(coeurIrait); %NeverOptimizeFunction(temoin);
    const P = creerPartie({ scene: 'duelMiroir', nourri: true }, { graine: 1 }), monde = mondeDe(P);
    avancerPartie(P, 1980, { auDela: true });
    const org = monde.organismes[1], H = org.etat.coeurs[0];
    const mesurer = async f => { for (let a = 0; a < 3000; a++) f(); return (await compterRamassages(f, 5000)).nouveaux; };
    const r = { irait: coeurIrait(monde, org, H), coeurIrait: await mesurer(() => coeurIrait(monde, org, H)), temoin: await mesurer(() => temoin(org)) };
    org.etat.baryPoids = org.etat.baryX = org.etat.baryY = 0;
    r.sansAbsorption = coeurIrait(monde, org, H);
    console.log(JSON.stringify(r));`;
  const [m] = lignesJson(lancer(['--input-type=module', '-e', code], ['--expose-gc', '--allow-natives-syntax']).stdout);
  assert.equal(m.irait, true, 'au tic 1 980 toutes ses conditions sont évaluées et tenues');
  assert.equal(m.sansAbsorption, false, 'un corps qui n\'absorbe pas ne marche pas, sans que son poids soit lu');
  assert.ok(m.temoin >= 16 * 5000, `le témoin : ${m.temoin} octets pour 5 000 appels`);
  assert.ok(m.coeurIrait < 5000, `coeurIrait : ${m.coeurIrait} octets pour 5 000 appels (moins d'un par appel attendu)`);
});

// J2-43 (b), la désoptimisation (§ 7.2) : aucune après le 1 000e tic, sur les scènes contact et duelMiroir (6 000 tics,
// tools/desopt.mjs). La contre-épreuve du lot 0a en trouvait 2 sur duelMiroir (ecrireStructures vers le tic 1 600,
// etapeObjectifs vers le tic 5 100 : la défaite du joueur, premier appel de perdre).
test('J2-43 b : aucune désoptimisation après le 1 000e tic sur les scènes contact et duelMiroir (6 000 tics)', async () => {
  const { desoptimisations } = await import('../tools/desopt.mjs');
  for (const scene of ['contact', 'duelMiroir']) {
    const l = desoptimisations({ scene, tics: 6000, apres: 1000 });
    assert.deepEqual(l.map(x => `${x.fonction} vers le tic ${x.tic} (${x.raison})`), [], scene);
  }
});

// J2-43 (b) : « sur 5 000 tics après 2 000 de chauffe » (§ 2.3). La contre-épreuve du lot corps (défaut 13) a relevé que
// la mesure du tic seul de tools/alloc.mjs portait sur les tics 7 000 à 12 000 (après la mesure de la partie entière),
// où le monde de duelMiroir est mort (« mesure 2 : 0 naissances, 0 morts ») : le budget y était tenu sans effort. Le tic
// seul se mesure sur les 5 000 tics qui suivent la chauffe, et les naissances et les morts de la fenêtre se comptent sur
// tous les organismes : sur les deux scènes, le monde vit pendant la mesure.
test('J2-43 b : le tic seul se mesure sur les 5 000 tics qui suivent les 2 000 de chauffe, dans un monde qui vit (contact et duelMiroir)', () => {
  for (const scene of ['contact', 'duelMiroir']) {
    const r = lancer([outil('alloc.mjs'), '--scene', scene, '--chauffe', '2000', '--tics', '5000', '--profil', '0'], ['--expose-gc']);
    const f = r.stdout.match(/2\. le tic seul \(tics (\d+) à (\d+) ; (\d+) naissances, (\d+) morts, tous organismes\)/);
    assert.ok(f, `alloc ${scene} : fenêtre du tic seul nommée`);
    assert.deepEqual([Number(f[1]), Number(f[2])], [2000, 7000], `alloc ${scene} : fenêtre du tic seul`);
    assert.ok(Number(f[3]) > 0 && Number(f[4]) > 0, `alloc ${scene} : ${f[3]} naissances et ${f[4]} morts pendant la mesure du tic seul`);
  }
});

// Décision 66 du cahier du jalon 2 (§ 0.11) : « la fenêtre est celle du cahier (après 2 000 tics de chauffe), dans une
// partie où le monde vit pendant toute la fenêtre (duelMiroir allongé ou nourri si son monde meurt) ». L'essai précédent
// ne demande que des naissances et des morts quelque part dans la fenêtre : sur duelMiroir (sans commande), les deux corps
// y meurent de faim (graine 1 : 0 et 2 cellules au tic 6 000), et la fin de la fenêtre se mesure sur un monde mort. Le
// monde vit pendant toute la fenêtre : dans chaque tranche de 1 000 tics, des naissances et des morts, et chaque organisme
// a encore des cellules au tic 7 000 (rejeu de la même partie, après les mesures). duelMiroir s'y joue nourri (option de
// la scène, montage déclaré : 10 fois la quantité du cahier sous chaque goutte).
test('J2-43 b (décision 66) : le monde vit pendant toute la fenêtre du tic seul — naissances et morts dans chaque tranche de 1 000 tics, chaque organisme vivant au tic 7 000 (contact ; duelMiroir nourri)', () => {
  for (const scene of ['contact', 'duelMiroir']) {
    const r = lancer([outil('alloc.mjs'), '--scene', scene, '--chauffe', '2000', '--tics', '5000', '--profil', '0'], ['--expose-gc']);
    if (scene === 'duelMiroir') assert.match(r.stdout, /scène duelMiroir nourri /, 'duelMiroir : la scène nourrie (décision 66)');
    const v = r.stdout.match(/vie de la fenêtre \(rejeu\) : (.*) ; cellules au tic (\d+) : ([\d, ]+)$/m);
    assert.ok(v, `alloc ${scene} : vie de la fenêtre rendue`);
    const tranches = v[1].split(' ; ').map(t => t.match(/^(\d+)–(\d+) : (\d+) naissances, (\d+) morts$/));
    assert.deepEqual(tranches.map(t => t && [Number(t[1]), Number(t[2])]), [[2000, 3000], [3000, 4000], [4000, 5000], [5000, 6000], [6000, 7000]], `alloc ${scene} : tranches de 1 000 tics`);
    for (const t of tranches) assert.ok(Number(t[3]) > 0 && Number(t[4]) > 0, `alloc ${scene}, tics ${t[1]} à ${t[2]} : ${t[3]} naissances et ${t[4]} morts`);
    assert.equal(Number(v[2]), 7000);
    const cellules = v[3].split(', ').map(Number);
    assert.equal(cellules.length, 2, `alloc ${scene} : deux organismes`);
    assert.ok(cellules.every(c => c > 0), `alloc ${scene} : cellules de chaque organisme au tic 7 000 : ${v[3]}`);
  }
});
