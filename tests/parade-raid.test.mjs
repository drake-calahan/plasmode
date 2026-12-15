// J3-34 (b) relu sur la scène tenue (décision 133 (a) du cahier du J3, § 0.27 ; lot R9b ; Choix R9b-2 adopté par la décision 139 (a)). Le raid doit pouvoir se parer :
// sur sceneRaid({ tenu: true }) (le joueur ne perd pas son tissu avant t_A, son second chemin tenu : src/logique/scenes.js),
// graines 1 à 10,
//   - sans parade (`aucune`), le pont tombe (raidFini, sauve faux) sur 8 graines sur 10 au moins ;
//   - avec la parade écrite complète (`complete` : second chemin avant, contre-Poussée à t_A + 180, contre-Morsure à
//     t_A + 240 ; partie 2 § 2.9, sans soin), le pont est sauvé sur 8 graines sur 10 au moins. Le pont est sauvé quand
//     raidFini le dit, ou, si Carmin ne lance aucun raid, quand la règle « Pont sauvé » du § 2.8 tient au tic du
//     raidFini de la même graine sans parade : le gisement de P de la salle est (celui que le pont servait) reste relié à
//     un cœur non provisoire, aucun cœur perdu.
// Cette lecture (« sans raid, relié » compte comme sauvé) est le **Choix R9b-2, adopté par la décision 139 (a) du cahier
// du J3** (§ 0.29) : une parade qui ôte au raid sa valeur (U 322 → −21 à la graine 1, sonde raid-tenue-r9b) et que le
// joueur voit agir (le raid ne vient pas) est une parade. La décision 133 (b) (règle de la coupe 2) n'est pas faite. (Lot
// R9c, n1 de contre-r9b.md : l'en-tête d'avant ne nommait pas ce Choix, alors en attente.) La lecture d'arène est autre :
// J3-35 reste tel qu'écrit (une graine sans raid y compte comme échec dans les deux bras, décision 139 b).
// (Lot R9c, n2 de contre-r9b.md : l'en-tête d'avant disait « le second chemin ôte le Pont du squelette du joueur : plus
// rien à viser ». Au code de R9b, c'était faux : avec la parade complète, le candidat raid existait toujours, sa valeur
// sous celle du meilleur Appel d'étendue ; mais il n'existait que parce que le cœur du joueur, affamé, s'était posé dans
// l'anneau du Pont (n4). Sur la scène corrigée par la décision 139 (c), le cœur reste dans la salle ouest, et, avec la
// parade complète, aucun Pont n'isole plus de gisement : Carmin n'a pas de candidat raid (sonde raid-tenue-r9b).)
// Et la scène tient ce qu'elle dit : avec la parade complète, le second chemin a, au tic de ce verdict, au moins 90 % de
// ses cellules du tic 0.
import test from 'node:test';
import assert from 'node:assert/strict';
import { jouerRaid } from './aides/raid.mjs';
import { PLAN_RAID } from '../src/logique/scenes.js';
import { pontSauve } from '../src/logique/rivales/carmin.js';

const GRAINES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const SEUIL = 8;

// les cellules du joueur dans le second chemin (y de PLAN_RAID.second.y0 à y1)
const secondChemin = monde => { let n = 0; const { y0, y1 } = PLAN_RAID.second; for (let i = 0; i < monde.N; i++) { const y = (i / monde.L) | 0; if (monde.proprio[i] === 1 && y >= y0 && y <= y1) n++; } return n; };

test('J3-34 (b), décision 133 (a) : sur sceneRaid tenue, le pont tombe sans parade (≥ 8 sur 10) et la parade écrite complète le sauve (≥ 8 sur 10)', { timeout: 600000 }, () => {
  let perdus = 0, sauves = 0;
  const lignes = [];
  for (const g of GRAINES) {
    const A = jouerRaid({ graine: g, parade: 'aucune', tenu: true, sonde: false });
    assert.ok(A.tA >= 0 && A.fini === A.tA + 420, `graine ${g} : sans parade, un raid entier (t_A ${A.tA}, raidFini ${A.fini})`);
    const fa = A.evs.find(x => x.e.type === 'raidFini').e;
    if (!fa.sauve) perdus++;
    // avec la parade complète, jouée jusqu'au tic qui suit le verdict de la partie sans parade
    let n0 = -1;
    const B = jouerRaid({ graine: g, parade: 'complete', tenu: true, sonde: false, jusqua: A.fini + 1, monter: s => { n0 = secondChemin(s.monde); } });
    const fb = B.evs.find(x => x.e.type === 'raidFini');
    const { monde, joueur } = B.s, L = monde.L, gEst = monde.gisement[PLAN_RAID.est.y * L + PLAN_RAID.est.x];
    let sauve;
    if (fb) sauve = fb.e.sauve === true;
    else sauve = B.tA < 0 && pontSauve(monde, { coeurs: 1, nGisements: 1, gisements: [gEst] }) && joueur.etat.coeurs.length >= 1;
    if (sauve) sauves++;
    const n1 = secondChemin(monde);
    assert.ok(n0 > 0 && n1 >= 0.9 * n0, `graine ${g} : le second chemin tenu (${n1} cellules sur ${n0} au tic ${monde.tic})`);
    lignes.push(`g${g} sans parade ${fa.sauve ? 'S' : 'T'}, complète ${fb ? (sauve ? 'S' : 'T') : (sauve ? 'sans raid, relié' : 'sans raid, délié')}`);
  }
  assert.ok(perdus >= SEUIL, `sans parade, pont perdu sur ${perdus} graines sur 10 (seuil ${SEUIL}) : ${lignes.join(' ; ')}`);
  assert.ok(sauves >= SEUIL, `parade écrite complète, pont sauvé sur ${sauves} graines sur 10 (seuil ${SEUIL}) : ${lignes.join(' ; ')}`);
});

// Décision 139 (c) du cahier du J3 (§ 0.29 ; lot R9c ; mineur n4 de contre-r9b.md) : la scène tenue est corrigée. Sur
// sceneRaid({ tenu: true }) au code de R9b, le cœur du joueur publiait coeurAffame au tic 179, faisait 8 pas de migration
// de faim et finissait en (20, 18), sur le Pont du couloir, dans son anneau ôté : le côté isolé comptait alors tout le
// corps, et les gisements visés à t_A étaient [1, 2] aux 10 graines (le gisement ouest, que le raid ne prend pas,
// compris). Graines 1 à 10 :
//   - sans parade, jusqu'à t_A : aucun coeurAffame du joueur ; à t_A, la cellule de son cœur n'est ni sur le Pont visé
//     ni voisine de l'une de ses cellules (l'anneau ôté du calcul du côté isolé) ; les gisements visés à t_A sont le
//     seul gisement de la salle est (celui que le pont sert) ;
//   - avec la parade complète, jusqu'au tic qui suit le verdict de la partie sans parade : aucun coeurAffame du joueur.
test('J3-34 (b), décision 139 (c) : sur sceneRaid tenue, le cœur du joueur n\'a pas faim avant t_A et n\'est pas dans l\'anneau du Pont visé ; le raid vise le seul gisement de la salle est', { timeout: 600000 }, async () => {
  const { sceneRaid } = await import('../src/logique/scenes.js');
  const { avancer } = await import('../src/logique/monde.js');
  const { lireStructures } = await import('../src/logique/structures/index.js');
  for (const g of GRAINES) {
    const A = sceneRaid({ graine: g, tenu: true }), { monde, joueur, carmin } = A, L = monde.L;
    const gEst = monde.gisement[PLAN_RAID.est.y * L + PLAN_RAID.est.x];
    let affame = -1, tA = -1, fini = -1, coeur = -1, gis = null, anneau = null;
    while (monde.tic < 1800 && fini < 0) {
      const n0 = monde.evenements.length, t = monde.tic;
      avancer(monde);
      for (let k = n0; k < monde.evenements.length; k++) {
        const e = monde.evenements[k];
        if (e.type === 'coeurAffame' && e.org === joueur.id && affame < 0) affame = t;
        if (e.type === 'raidAnnonce' && tA < 0) {
          tA = t; coeur = joueur.etat.coeurs[0].cellule;
          const R = carmin.etatJ2.raid; gis = Array.from(R.gisements).slice(0, R.nGisements);
          const S = [], n = lireStructures(monde, joueur, S), P = S.slice(0, n).find(s => s.type === 'pont' && s.numero === R.pont);
          assert.ok(P, `graine ${g} : le Pont visé (${R.pont}) parmi les structures vues à t_A`);
          anneau = new Set();
          for (const c of P.cellules) { anneau.add(c); for (let d = 0; d < 8; d++) anneau.add(c + monde.voisin[d]); }
        }
        if (e.type === 'raidFini' && fini < 0) fini = t;
      }
      monde.evenements.length = 0;
    }
    assert.ok(tA >= 0 && fini === tA + 420, `graine ${g} : sans parade, un raid entier (t_A ${tA}, raidFini ${fini})`);
    assert.ok(affame < 0 || affame > tA, `graine ${g} : coeurAffame du joueur au tic ${affame}, avant t_A ${tA}`);
    assert.ok(!anneau.has(coeur), `graine ${g} : le cœur du joueur en (${coeur % L}, ${(coeur / L) | 0}) à t_A, dans l'anneau du Pont visé`);
    assert.deepEqual(gis, [gEst], `graine ${g} : gisements visés à t_A`);
    const B = sceneRaid({ graine: g, tenu: true, parade: 'complete' }), mb = B.monde;
    let affameB = -1;
    while (mb.tic <= fini + 1) {
      const n0 = mb.evenements.length, t = mb.tic;
      avancer(mb);
      for (let k = n0; k < mb.evenements.length; k++) if (mb.evenements[k].type === 'coeurAffame' && mb.evenements[k].org === B.joueur.id && affameB < 0) affameB = t;
      mb.evenements.length = 0;
    }
    assert.equal(affameB, -1, `graine ${g} : parade complète, coeurAffame du joueur au tic ${affameB}`);
  }
});

// Décision 139 (b) du cahier du J3 (§ 0.29 ; lot R9c) : J3-35 reste tel qu'écrit ; il faut donc une **parade de
// réponse** : partant de la scène tenue sans parade, le joueur ne commence à parer qu'à l'annonce du raid. Choix R9c-3 :
// sceneRaid({ tenu: true, nordOuvert: true }) ouvre le couloir du second chemin (y de 3 à 5, de x = 12 à x = 46, et les
// deux montées), ni mur ni au joueur ; sans lui, la ligne « second chemin » ne peut pas se jouer en réponse.
// jouerReponseRaid (tests/aides/raid.mjs) joue les lignes de PARADES_REPONSE (celles de PARADES_RAID sauf
// 'cuirasseMorsure' : la Cuirasse n'est pas une commande du joueur) ; 'secondChemin' : trois Appels d'étendue du joueur
// au tic t_A + 1 (APPELS_SECOND_CHEMIN). Graines 1 à 10 (la table de parade-raid.md, « réponse ») :
//   - sans parade, le pont tombe à chaque graine (raidFini, sauve faux) ;
//   - avec le second chemin pris en réponse, le pont est sauvé (raidFini, sauve vrai : le raid a lieu) sur 5 graines sur
//     10 au moins, le seuil de la décision 139 (b) (en dessous : s'arrêter et rendre au directeur).
const SEUIL_REPONSE = 5;
test('J3-34 (b), décision 139 (b) : la parade de réponse ; sur sceneRaid tenue au couloir nord ouvert, le second chemin pris à l\'annonce sauve le pont sur 5 graines sur 10 au moins, et rien ne le sauve sans parade', { timeout: 600000 }, async () => {
  const { sceneRaid } = await import('../src/logique/scenes.js');
  const { avancer } = await import('../src/logique/monde.js');
  const A = await import('./aides/raid.mjs');
  assert.equal(typeof A.jouerReponseRaid, 'function', 'jouerReponseRaid (tests/aides/raid.mjs)');
  assert.deepEqual(A.PARADES_REPONSE, ['aucune', 'contrePoussee', 'contreMorsure', 'deux', 'secondChemin', 'complete']);
  assert.throws(() => sceneRaid({ nordOuvert: 'oui' }), RangeError);
  // le couloir : ouvert, pas au joueur, avec nordOuvert ; mur sans
  const { monde: m0 } = sceneRaid({ graine: 1, tenu: true }), { monde: m1 } = sceneRaid({ graine: 1, tenu: true, nordOuvert: true }), L = m1.L;
  const { ouest: O, est: E, second: D } = PLAN_RAID;
  for (let y = D.y0; y <= D.y1; y++) for (let x = O.x; x <= E.x; x++) {
    const i = y * L + x;
    assert.ok(m1.mur[i] === 0 && m1.proprio[i] !== 1, `nordOuvert : (${x}, ${y}) ouvert et pas au joueur (mur ${m1.mur[i]}, proprio ${m1.proprio[i]})`);
    assert.notEqual(m0.mur[i], 0, `sans nordOuvert : (${x}, ${y}) est un mur`);
  }
  const jouer = (g, reponse) => {
    const s = sceneRaid({ graine: g, tenu: true, nordOuvert: true }), { monde, carmin } = s, R = { tA: -1 }, etat = { numero: 0, lecture: 'front' };
    let fini = null;
    while (monde.tic < 1800 && fini === null) {
      const t = monde.tic, n0 = monde.evenements.length;
      A.jouerReponseRaid(monde, s, reponse, R, etat);
      avancer(monde);
      for (let k = n0; k < monde.evenements.length; k++) {
        const e = monde.evenements[k];
        if (e.type === 'raidAnnonce' && R.tA < 0 && e.rivale === carmin.id) R.tA = t;
        if (e.type === 'raidFini' && e.rivale === carmin.id) fini = e;
      }
      monde.evenements.length = 0;
    }
    return { tA: R.tA, fini };
  };
  let sauves = 0; const lignes = [];
  for (const g of GRAINES) {
    const a = jouer(g, 'aucune'), c = jouer(g, 'secondChemin');
    assert.ok(a.tA >= 0 && a.fini !== null && a.fini.sauve === false, `graine ${g} : sans parade, le pont tombe (t_A ${a.tA}, ${JSON.stringify(a.fini)})`);
    assert.ok(c.tA >= 0 && c.fini !== null, `graine ${g} : second chemin en réponse, un raid entier (t_A ${c.tA})`);
    if (c.fini.sauve === true) sauves++;
    lignes.push(`g${g} ${c.fini.sauve ? 'S' : 'T'} (${c.fini.pertes})`);
  }
  assert.ok(sauves >= SEUIL_REPONSE, `second chemin en réponse : pont sauvé sur ${sauves} graines sur 10 (seuil ${SEUIL_REPONSE}) : ${lignes.join(' ; ')}`);
});
