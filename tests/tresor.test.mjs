// Trésor plafonné, Lobe gras et repu (cahier du jalon 1, § 7.3, tâche 1 ; critère J1-27, le test du § 4 du modèle de la
// révision 3) ; et le prélèvement de chaque nutriment pour lui-même (reste du contrôle du corps, tâche 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, matiere } from '../src/logique/monde.js';
import { sceneDisqueNourri, sceneDeuxNutriments } from '../src/logique/scenes.js';
import { CORPS_J2 } from './aides.mjs';
import { lobeGras, depenser, PLAFONDS, plafondCoeur } from '../src/logique/coeur.js';
import { MUTATIONS } from '../src/logique/transport.js';
import { parametres } from '../src/logique/parametres.js';

// J1-27 se joue avec le repli « repu » ouvert (cahier, § 2.4 : retenueLobe, une cellule du Lobe ne rend rien de sa réserve
// tant que le trésor est à 0,9 du plafond, sauf en famine). Sans lui, J1-27 est manqué : la systole et la restitution
// tiennent le Lobe sous 0,95 de ΣRc (au plus 0,928, graine 1, 400 s), et le cœur n'est jamais repu (rapport du lot 0a).
// Arbitrage 5 du directeur sur le lot 0a : retenueLobe vaut 1 par défaut, en jeu comme dans les essais, et J1-27 se juge
// ainsi. J1-27 se juge au plafond de 60 S que le cahier lui donne : depuis la chronique recalée (arbitrage 2 du directeur
// sur la correction du lot A), le plafond de l'acte I du jeu est 15 S ; le même essai est aussi joué à la valeur du jeu
// (arbitrage 6 du directeur sur la correction 2 du lot A). Décision 6 du jalon 3 : le plafond de l'acte I est la ligne
// PLAFONDS[1] = [15, 0, 0] et le paramètre plafondActeI est retiré ; la scène recevait plafondActeI = 60 (ancienne forme),
// la ligne de l'acte I de la table vaut 60 le temps de la partie jouée à 60 (nouvelle forme : même scène, mêmes seuils).
const PLAFOND = 60, GRAINES = [1, 2, 3, 4, 5];

// Refondu par la décision 6 du jalon 3. Ancienne forme : « acte I : le plafond du trésor de sucre vaut 15 S au jeu
// (chronique recalée) ; 60 (J1-27) et 120 (repli « puits éteint ») restent permis, toute autre valeur est refusée »
// (parametres().plafondActeI === 15, sur la scène aussi ; 60 et 120 acceptés ; 20, 30, 40 et 0 refusés). Nouvelle forme :
// le plafond de l'acte I est la table, 15 S, lu par plafondCoeur ; toute valeur du paramètre retiré est refusée.
test('acte I : le plafond du trésor de sucre vaut 15 S au jeu (chronique recalée), la ligne PLAFONDS[1] de la table (décision 6 du J3) ; le paramètre plafondActeI est retiré, toute valeur en est refusée', () => {
  assert.deepEqual(PLAFONDS[1], [15, 0, 0]);
  const { monde, org } = sceneDisqueNourri({ graine: 1 });
  assert.equal(plafondCoeur(monde, org, 0), 15);
  assert.equal('plafondActeI' in org.P, false);
  for (const v of [15, 60, 120, 20, 30, 40, 0]) assert.throws(() => parametres({ plafondActeI: v }), RangeError);
});

test('J1-27 : le repli « repu » est ouvert par défaut (retenueLobe = 1, arbitrage 5 du lot 0a), en jeu comme dans les essais', () => {
  assert.equal(parametres().retenueLobe, 1);
  assert.equal(sceneDisqueNourri({ graine: 1 }).org.P.retenueLobe, 1);
});

// Arbitrage 6 du directeur sur le lot 0a : la scène disqueNourri dépend de la graine (bruitLongueur tiré de la graine, comme
// les autres scènes ; 0,15 par défaut, la valeur du jeu), et J1-27 se juge sur cinq parties distinctes.
test('J1-27 : la scène disqueNourri dépend de la graine (bruitLongueur 0,15 par défaut) : les graines 1 à 5 donnent cinq parties distinctes', () => {
  const champs = new Set();
  for (const graine of GRAINES) {
    const { monde, org } = sceneDisqueNourri({ graine });
    assert.ok(monde.bruitLongueur > 0, `bruitLongueur ${monde.bruitLongueur} : la graine tire les longueurs`);
    for (let t = 0; t < 300; t++) avancer(monde);
    // les champs physiques à 30 s (biomasse, concentration, réserves, trésor), au bit près
    const t = [Array.from(monde.m), Array.from(monde.phi[0]), Array.from(monde.provision[0]), org.etat.coeurs[0].tresor[0]];
    champs.add(JSON.stringify(t));
  }
  assert.equal(champs.size, GRAINES.length, `${champs.size} partie(s) distincte(s) sur ${GRAINES.length} graines`);
});

/**
 * Joue le disque nourri de J1-27 (plafond 60 S) et rend ce qu'il faut juger : tic du trésor plein, tic du passage à repu
 * et son annonce, prélèvement et brûlé pendant le repu, remplissage moyen du Lobe gras pendant le repu, prélèvement au
 * tic qui suit une dépense de 15 % du plafond, plus grand écart relatif de matière.
 */
function jouerDisque(graine, PLAFOND = 60) {
  // la ligne de l'acte I de la table vaut PLAFOND le temps de la partie (décision 6 du J3 : plus de paramètre plafondActeI)
  const garde = PLAFONDS[1][0];
  PLAFONDS[1][0] = PLAFOND;
  try { return jouerDisqueAuPlafond(graine, PLAFOND); } finally { PLAFONDS[1][0] = garde; }
}
function jouerDisqueAuPlafond(graine, PLAFOND) {
  const { monde, org } = sceneDisqueNourri({ graine }), E = org.etat, H = E.coeurs[0], P = org.P, depart = matiere(monde, 0), sortie = new Int32Array(64);
  assert.equal(plafondCoeur(monde, org, 0), PLAFOND, 'plafond de la partie jouée');
  const r = { tPlein: -1, tRepu: -1, annonces: [], prisRepu: 0, ticsRepu: 0, lobe: 0, apresDepense: -1, ecart: 0, gaspille: 0 };
  let vus = 0, tDepense = -1;
  for (let t = 0; t < 4000 && (tDepense < 0 || monde.tic <= tDepense + 1); t++) {
    const pris0 = E.cumul.coeur[0], repuAvant = H.repu[0];
    avancer(monde);
    const e = Math.abs(matiere(monde, 0) - depart) / Math.abs(depart); if (e > r.ecart) r.ecart = e;
    for (; vus < monde.evenements.length; vus++) if (monde.evenements[vus].type === 'coeurRepu') r.annonces.push(monde.evenements[vus]);
    const pris = E.cumul.coeur[0] - pris0;
    if (r.tPlein < 0 && H.tresor[0] >= PLAFOND) r.tPlein = monde.tic;
    if (r.tRepu < 0 && H.repu[0] === 1) r.tRepu = monde.tic;
    if (tDepense >= 0 && monde.tic === tDepense + 1) r.apresDepense = pris;
    if (repuAvant === 1 && H.repu[0] === 1 && tDepense < 0) {
      // repu pendant tout ce tic : le puits est éteint, et le Lobe gras est mesuré
      r.prisRepu += pris; r.ticsRepu++;
      const n = lobeGras(monde, H.cellule, sortie);
      let res = 0, rc = 0;
      for (let a = 0; a < n; a++) { const i = sortie[a]; res += monde.provision[0][i]; rc += 2 * P.capaciteReserve[0] * monde.m[i]; }
      r.lobe += res / rc;
      // 60 s de repu, puis une dépense de 15 % du plafond
      if (monde.tic === r.tRepu + 600) { assert.ok(depenser(monde, org, 0, 0.15 * PLAFOND)); tDepense = monde.tic; }
    }
  }
  r.lobe /= Math.max(1, r.ticsRepu);
  r.gaspille = E.cumul.gaspille ? E.cumul.gaspille[0] : 0;
  return r;
}

/** Les seuils de J1-27 sur une partie jouée ; lève au premier manqué. `afficher` : écrit les valeurs mesurées. */
function jugerDisque(graine, r, afficher = false) {
  const m = `graine ${graine} : trésor plein au tic ${r.tPlein}, repu au tic ${r.tRepu}, Lobe à ${(100 * r.lobe).toFixed(1)} % de ΣRc pendant ${r.ticsRepu} tics de repu, prélevé pendant le repu ${r.prisRepu}, au tic après la dépense ${r.apresDepense}, écart de matière ${r.ecart.toExponential(2)}`;
  if (afficher) console.log(`J1-27, ${m}`);
  assert.ok(r.tPlein > 0 && r.tRepu > 0, m);
  assert.ok(r.tRepu - r.tPlein <= 180, `repu au plus 3 pouls après le trésor plein — ${m}`);
  assert.deepEqual(r.annonces.map(e => [e.tic, e.coeur, e.k]), [[r.tRepu - 1, 0, 0]], `une annonce coeurRepu au passage — ${m}`);
  assert.ok(r.ticsRepu >= 600, m);
  assert.equal(r.prisRepu, 0, `puits éteint tant que repu — ${m}`);
  assert.equal(r.gaspille, 0, `aucun trop-plein brûlé — ${m}`);
  assert.ok(r.lobe >= 0.7, `Lobe à 70 % de ΣRc au moins — ${m}`);
  assert.ok(r.apresDepense > 0, `la dépense rallume le puits au tic suivant — ${m}`);
  assert.ok(r.ecart <= 1e-12, `matière exacte — ${m}`);
}

test('J1-27 : disque nourri, plafond 60 S, graines 1 à 5 : repu au plus 3 pouls après le trésor plein, puits éteint, Lobe plein, reprise après une dépense, matière exacte', () => {
  for (const graine of GRAINES) jugerDisque(graine, jouerDisque(graine), true);
});

// Ancienne forme du nom (décision 6 du J3) : « J1-27 : disque nourri, à la valeur du jeu (plafondActeI par défaut, 15 S),
// graines 1 à 5 : mêmes seuils » ; le plafond lu était parametres().plafondActeI, il est désormais la table.
test('J1-27 : disque nourri, à la valeur du jeu (PLAFONDS[1], 15 S), graines 1 à 5 : mêmes seuils', () => {
  const plafond = PLAFONDS[1][0];
  assert.equal(plafond, 15);
  for (const graine of GRAINES) {
    const r = jouerDisque(graine, plafond);
    const { monde, org } = sceneDisqueNourri({ graine });
    assert.equal(plafondCoeur(monde, org, 0), plafond, 'la scène telle quelle');
    jugerDisque(graine, r, true);
  }
});

test('J1-27 : la mutation ψ = res/(capR·m) dans le Lobe gras fait échouer le test', () => {
  MUTATIONS.psiLobe = 1;
  try {
    assert.throws(() => jugerDisque(1, jouerDisque(1)), assert.AssertionError);
  } finally { MUTATIONS.psiLobe = 0; }
});

// Reste du contrôle du corps (tâche 1) : depuis 7b0a447, la loi du minimum appliquée au prélèvement du cœur vidait le
// trésor à deux nutriments (graines 1 à 3, 600 s : 0,2 à 1,0 de sucre, 0,1 à 0,4 du second). Le cœur prélève chaque
// nutriment pour lui-même ; hors d'un lieu (acte 0), son trésor n'a pas de plafond. « Avant 7b0a447 » : la base du lot
// (ac0e1e2) sans la loi du minimum au prélèvement du cœur, à 600 s : graine 1, 5,4 et 404,1 ; graine 2, 44,1 et 185,7 ;
// graine 3, 4,3 et 277,1. (Le cahier cite les valeurs du portage ce250e4, mesurées avant les corrections du contrôle :
// 5 et 195, 44 et 228, 5 et 221 ; l'écart vient de la base, le rapport du lot 0a le publie.)
// Bissection (correction 4 du lot A, point 6) : passe à a7ef05d (5,44/404,10, 44,08/185,71, 4,33/277,10), échoue dès
// 05807ab (lot 0a, tâche 2 : migration de faim, cœur tué, provisoire ; 10,41/346,74) et à chaque commit essayé ensuite
// (5,25/276,75 à 6cb0382). Options déclarées essayées : faimCoeur −1 (4,78/192,48), coeurMorceau 0 (inchangé). Seuil
// inchangé : au directeur.
// Bissection à l'intérieur de 05807ab (correction 5 du lot A, point 4 ; une sous-règle neutralisée par copie jetable,
// graine 1) : corps délié retiré 10,41/345,81 ; cœur provisoire retiré, cœur tué replacé, onde globale au lieu de la phase
// du cœur : 10,41/346,74 (inchangé) ; migration de faim retirée 6,89/257,30. Aucune sous-règle seule ne fait passer
// l'essai (la cause écrite alors, « le chemin du cœur sous la migration de faim », n'était pas démontrée).
// Arbitrage 4 du directeur sur la correction 5 (07/12, 18 h 45) : la propriété gardée est « le cœur prélève chacun pour
// lui-même », jugée telle quelle. Le plancher « valeurs d'avant 7b0a447 » était une base d'avant les règles du cœur du J1
// (prélèvement, migration de faim, coeurs[]) ; il est remplacé par une base de non-régression prise à 05807ab (lot 0a,
// tâche 2, la première version avec ces règles), dans les mêmes scènes, graines et durée : graine 1, 10,41 et 346,74 ;
// graine 2, 1,16 et 86,64 ; graine 3, 2,95 et 201,47 (mesurées à la correction 6, copie jetable de 05807ab ; même
// tolérance de 0,05). Chaque nutriment doit en plus être prélevé (trésor > 0) : c'est la propriété.
// Cause cherchée à la correction 6 (HEAD sous la base) : sur les 80 commits de 05807ab à HEAD (copie jetable, chacun joué
// avec ses propres scènes), les trésors ne changent qu'à deux commits, tous deux d'avant le lot A : dca19e5 (lot 0b,
// tâche 6 : ordre du tic du cahier, pointes servies par tic de naissance, croissance et morts en deux phases ; 0,50/236,74,
// 0,73/53,78, 62,68/105,21) et 59bc60c (correction du corps, refuge du cœur ; 5,25/276,75, 79,50/74,46, 62,68/105,21,
// les valeurs de HEAD). Aucun commit du lot A (0960b53 et après) ne change ces trésors au bit près. À l'intérieur de
// dca19e5, aucune sous-règle rétablie seule ne rend la base (pointes servies par position dans la liste : 7,16/216,98,
// 0,91/70,98, 2,57/165,22 ; morts sans la phase « mourante » : seule la graine 2 bouge, 0,40/58,27 ; égalité des notes
// sans effet ; première demande servie au lieu de la plus forte : 5,99/356,62, 0,00/0,96, 0,00/79,56 ; les trois
// ensemble : 2,15/380,49, 0,91/70,98, 2,57/165,22) : les trésors de cette scène suivent la trajectoire de la partie, que
// toute règle de l'ordre du tic déplace (la graine 3 passe de 2,95 à 62,68 de sucre quand la graine 2 tombe à 0,73).
// L'essai reste rouge sur HEAD, au bilan du J1.
const BASE_05807AB = { 1: [10.41, 346.74], 2: [1.16, 86.64], 3: [2.95, 201.47] };
test('trésor : à deux nutriments, le cœur prélève chacun pour lui-même ; à 600 s, le trésor atteint au moins la base de non-régression prise à 05807ab (graines 1 à 3)', () => {
  for (const graine of [1, 2, 3]) {
    // (refonte du lot C1 du jalon 3 : le corps du J2, CORPS_J2, celui de la base de 05807ab ; forme d'avant :
    // sceneDeuxNutriments({ graine }), aux valeurs par défaut d'alors, les mêmes)
    const { monde, org, joueurs } = sceneDeuxNutriments({ graine, surcharges: CORPS_J2 });
    for (let t = 0; t < 6000; t++) { for (const j of joueurs) j.tic(); avancer(monde); }
    // (le trésor de l'organisme : la somme de ses cœurs)
    const tresor = [0, 1].map(k => org.etat.coeurs.reduce((t, H) => t + H.tresor[k], 0)), base = BASE_05807AB[graine];
    const m = `graine ${graine} : trésor ${tresor.map(v => v.toFixed(2))}, base de 05807ab ${base}`;
    console.log(`reste du contrôle, ${m}`);
    assert.ok(tresor[0] > 0 && tresor[1] > 0, `chaque nutriment est prélevé — ${m}`);
    assert.ok(tresor[0] >= base[0] - 0.05 && tresor[1] >= base[1] - 0.05, m);
  }
});

// Le Lobe gras ne prend que les cellules du corps du cœur (cahier, § 7.3, tâche 1 : « les cellules du corps de c à distance
// ≤ 15 ») : une cellule vide ne sert que de passage pour la distance ; une cellule du même organisme dans un autre corps
// (délié ou non) n'entre jamais dans le Lobe, même à portée. Une cellule du corps reliée au cœur par un chemin qui sort de
// la fenêtre de 7 × 7 y entre.
test('Lobe gras : seulement les cellules du corps du cœur ; une cellule d\'un autre corps à portée n\'y entre pas, une cellule du corps reliée hors de la fenêtre y entre', async () => {
  const { creerMonde } = await import('../src/logique/monde.js');
  const { installerRegles } = await import('../src/logique/regles.js');
  const { creerCorps, naitre } = await import('../src/logique/corps.js');
  const { semer } = await import('../src/logique/scenes.js');
  const { composerCorps } = await import('../src/logique/coeur.js');
  const monde = creerMonde({ largeur: 24, hauteur: 20, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const L = monde.L, at = (x, y) => y * L + x, org = creerCorps(monde, { nom: 'a', joueur: true });
  semer(monde, org, 8, 10, 1);                    // le corps du cœur : (8,10) et ses 4 voisines
  naitre(monde, org, at(11, 10), 1);              // seule, derrière la colonne x = 10 vide : un autre corps, à distance 15
  // un U qui sort de la fenêtre : de (8,9) on monte à (8,4), on passe à droite jusqu'à (13,4), on redescend jusqu'à
  // (13,8), puis (12,8), (11,8) et (10,8) ; (10,8) est à distance 7 + 7 = 14 de (8,10) par le vide (en (9,9)), et n'est
  // reliée au cœur que par le U, dont (12,8) et (13,·) sont hors de la fenêtre de 7 × 7 centrée sur le cœur
  for (let y = 5; y <= 8; y++) naitre(monde, org, at(8, y), 1);
  for (let x = 9; x <= 13; x++) naitre(monde, org, at(x, 4), 1);
  naitre(monde, org, at(8, 4), 1);
  for (let y = 5; y <= 8; y++) naitre(monde, org, at(13, y), 1);
  naitre(monde, org, at(12, 8), 1); naitre(monde, org, at(11, 8), 1); naitre(monde, org, at(10, 8), 1);
  composerCorps(monde);
  const c = org.etat.coeurs[0].cellule, sortie = new Int32Array(64), n = lobeGras(monde, c, sortie), lobe = new Set(sortie.subarray(0, n));
  assert.notEqual(monde.corps[at(11, 10)], monde.corps[c], 'la cellule seule est d\'un autre corps');
  assert.equal(monde.corps[at(10, 8)], monde.corps[c], '(10,8) est du corps du cœur, par le U');
  assert.ok(!lobe.has(at(11, 10)), 'une cellule d\'un autre corps n\'entre pas dans le Lobe');
  assert.ok(lobe.has(at(10, 8)), 'une cellule du corps à portée, reliée hors de la fenêtre, entre dans le Lobe');
  for (const i of lobe) assert.equal(monde.corps[i], monde.corps[c], `la cellule (${i % L},${(i / L) | 0}) du Lobe est du corps du cœur`);
});
