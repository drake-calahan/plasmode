// PLASMODE v2 — les automates et les scènes de partie du lot A (cahier du jalon 1, § 2.2 et § 7.5, tâche 5) : les scènes
// `appel` et `disque` et leur entrée dans creerPartie, les crans de J1-28 sur la partie de référence, et les quatre
// automates de l'arène (inerte, scripté d'Éveil, scripté minimal, joueur de la chronique), qui ne passent que par les
// commandes de l'interface et ne lisent que la trame (la chronique lit aussi les événements, en numéros du lieu).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerPartie, avancerPartie, journal, mondeDe, evenements, etatPartie, tableau } from '../src/jeu/partie.js';
import { creerAutomate, AUTOMATES } from '../tools/automates/automates.mjs';
import { REPERES, ATTENTE_ETENDUE } from '../tools/automates/chronique.mjs';
import { cibleAppel } from '../src/logique/scenes.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const vivantes = (monde, id = 1) => monde.organismes[id].n;

// joue n tics avec un automate, comme l'arène : apres(P, evenements du tic) après chaque tic
function jouer(P, automate, n) {
  automate.avant(P);
  for (let t = 0; t < n; t++) { avancerPartie(P, 1, { auDela: true }); automate.apres(P, evenements(P)); }
}

test('scène appel : boîte d\'Éveil, F0 d\'Éveil sous la goutte, un flocon de 13 cellules (715 S, richesse 1,5) en (92, 52), goutte de 40 au centre, acte I, Curiosité 1, b = 0, notion appel', () => {
  for (const graine of [1, 2]) {
    const P = creerPartie({ scene: 'appel' }, { graine }), m = mondeDe(P);
    assert.equal(m.L, 104); assert.equal(m.H, 104);
    assert.equal(m.bruitLongueur, 0);
    assert.deepEqual([...m.notions], ['appel']);
    assert.equal(m.etat.acte, 1);
    assert.equal(m.organismes[1].etat.curiosite, 1);
    assert.equal(vivantes(m), 40);
    // F0 d'Éveil (§ 4.2, mêmes données) sous la goutte, puis le flocon cible (arbitrage 1 du directeur sur le lot A)
    const G = m.etat.gisements.filter(g => g);
    assert.equal(G.length, 2);
    const f0 = eveil().gisements[0];
    assert.equal(G[0].x, f0.x); assert.equal(G[0].y, f0.y); assert.equal(G[0].rayon, f0.rayon); assert.equal(G[0].odorat, f0.odorat);
    assert.equal(G[0].richesse, f0.richesse10 / 10); assert.equal(G[0].initial, 13 * f0.parCellule);
    assert.equal(G[1].x, 92); assert.equal(G[1].y, 52); assert.equal(G[1].richesse, 1.5); assert.equal(G[1].initial, 715);
    assert.equal(cibleAppel(m), G[1].numero);
    let cellules = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === G[1].numero) cellules++;
    assert.equal(cellules, 13);
    let sousGoutte = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === G[0].numero && m.proprio[i] === 1) sousGoutte++;
    assert.equal(sousGoutte, 13);
    assert.equal(m.etat.lieu.fin, -1); assert.equal(m.etat.lieu.objectif, null);
    // la boîte ronde de rayon 50 autour de (52, 52)
    assert.equal(m.mur[52 * 104 + 2], 0); assert.equal(m.mur[52 * 104 + 1], 1); assert.equal(m.mur[2 * 104 + 2], 1);
  }
});

test('scène disque : cellules et K donnés, notions aucune, b = 0 ; la scène de tools/perf.mjs vient de scenes.js', async () => {
  const P = creerPartie({ scene: 'disque', cellules: 2000, K: 1 }), m = mondeDe(P);
  assert.equal(m.K, 1); assert.equal(m.bruitLongueur, 0); assert.deepEqual([...m.notions], []);
  assert.ok(Math.abs(vivantes(m) - 2000) < 100, `${vivantes(m)} cellules`);
  const P3 = creerPartie({ scene: 'disque', cellules: 500, K: 3 });
  assert.equal(mondeDe(P3).K, 3);
  assert.equal(mondeDe(P3).etat.acte, 1);
  const perf = readFileSync(new URL('../tools/perf.mjs', import.meta.url), 'utf8');
  assert.match(perf, /import \{[^}]*sceneDisque[^}]*\} from '\.\.\/src\/logique\/scenes\.js'/);
  assert.doesNotMatch(perf, /export function sceneDisque/);
});

test('crans de J1-28 : la partie de référence au cran kc pose pompe 0,15·kc, aspiration kc, modulationCoeur min(1 ; 0,5·kc)', () => {
  for (const kc of [1, 2, 4]) {
    const P = creerPartie({ scene: 'reference', joueur: true, cran: kc }), Pc = mondeDe(P).organismes[1].P;
    assert.ok(Math.abs(Pc.pompe - 0.15 * kc) < 1e-12); assert.equal(Pc.aspiration, kc); assert.equal(Pc.modulationCoeur, Math.min(1, 0.5 * kc));
  }
  assert.throws(() => creerPartie({ scene: 'reference', cran: 3 }), RangeError);
});

test('automates : la liste, et l\'inerte n\'envoie rien', () => {
  assert.deepEqual([...AUTOMATES].sort(), ['chronique', 'eveil', 'inerte', 'minimal']);
  const P = creerPartie(eveil());
  jouer(P, creerAutomate('inerte'), 400);
  assert.deepEqual(journal(P), []);
});

test('automates : le scripté d\'Éveil décide aux fins de pouls (commandes au tic ≡ 0 mod 60), au plus 2 Appels, et ne lit que la trame', () => {
  const P = creerPartie(eveil());
  jouer(P, creerAutomate('eveil'), 900);
  const j = journal(P);
  assert.ok(j.length >= 2, `${j.length} commandes`);
  for (const e of j) {
    assert.equal(e.tic % 60, 0, `commande au tic ${e.tic}`);
    assert.ok(['appeler', 'remplacer'].includes(e.commande.type));
  }
  assert.equal(j[0].tic, 60);
  assert.deepEqual({ x: j[0].commande.x, y: j[0].commande.y, typeAppel: j[0].commande.typeAppel }, { x: 68, y: 52, typeAppel: 'gisement' });
});

test('automates : le scripté minimal décide aux tics ≡ 9 (commandes au tic ≡ 0 mod 10), un seul Appel à la fois', () => {
  const P = creerPartie(eveil());
  jouer(P, creerAutomate('minimal'), 900);
  const j = journal(P);
  assert.ok(j.length >= 1);
  for (const e of j) { assert.equal(e.tic % 10, 0); assert.equal(e.commande.type, 'appeler'); }
  assert.equal(j[0].tic, 10);
});

test('automates : le joueur de la chronique appelle F1 au tic 0, la tache de F2 200 tics après F1 atteint, remplace cette épingle par F2 et appelle la tache de F4 au gisementRevele de F2, puis remplace F4 par la tache de F3 au gisementAtteint de F4', () => {
  // (refondu à la tâche S1-2c3 : l'essai jouait le seul lieu livré. Depuis la décision 161 k, l'épingle posée sur la tache de F2 y suit le flocon
  // révélé : elle n'est plus remplacée, l'Appel vers F4 vient seul. Le lieu d'avant S1 garde l'ancienne forme, mot pour mot.)
  for (const [source, suit] of [[sansS1(eveil()), 0], [eveil(), 1]]) {
    assert.deepEqual(REPERES.map(r => [r.x, r.y]), [[52, 52], [68, 52], [72, 30], [10, 52], [30, 74]]);
    assert.equal(ATTENTE_ETENDUE, 200);
    const P = creerPartie(source);
    let atteinteF1 = null, revele = null, atteintF4 = null, tacheF2 = null, tacheF4 = null, tacheF3 = null;
    const A = creerAutomate('chronique');
    A.avant(P);
    for (let t = 0; t < 4800 && etatPartie(P).etat === 'enCours'; t++) {
      avancerPartie(P, 1); const ev = evenements(P);
      if (tacheF2 === null) { const T = tableau(P); tacheF2 = T.taches.find(x => x.numero === 2) ?? null; tacheF4 = T.taches.find(x => x.numero === 4) ?? null; tacheF3 = T.taches.find(x => x.numero === 3) ?? null; }
      for (const e of ev) {
        if (e.type === 'intentionAtteinte' && e.x === 68 && e.y === 52 && atteinteF1 === null) atteinteF1 = e.tic;
        if (e.type === 'gisementRevele' && e.gisement === 2 && revele === null) revele = e.tic;
        if (e.type === 'gisementAtteint' && e.gisement === 4 && atteintF4 === null) atteintF4 = e.tic;
      }
      A.apres(P, ev);
    }
    const j = journal(P);
    assert.deepEqual(j[0], { tic: 0, commande: { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement', org: 1 } });
    assert.ok(atteinteF1 !== null && revele !== null && atteintF4 !== null, `F1 atteint ${atteinteF1}, F2 révélé ${revele}, F4 atteint ${atteintF4}`);
    assert.ok(revele > atteinteF1 + ATTENTE_ETENDUE, 'sur la graine 1, F2 se révèle après l\'Appel vers sa tache');
    // l'Appel « étendue » vers le centre de la tache de F2, 200 tics après F1 atteint
    assert.deepEqual([j[1].tic, j[1].commande.type, j[1].commande.typeAppel, j[1].commande.x, j[1].commande.y], [atteinteF1 + ATTENTE_ETENDUE + 1, 'appeler', 'etendue', tacheF2.cx, tacheF2.cy]);
    // au gisementRevele de F2 : cette épingle remplacée par F2 (rien, si elle l'a suivi), et la tache de F4 appelée
    if (!suit) assert.deepEqual([j[2].tic, j[2].commande.type, j[2].commande.x, j[2].commande.y], [revele + 1, 'remplacer', 72, 30]);
    assert.deepEqual([j[3 - suit].tic, j[3 - suit].commande.type, j[3 - suit].commande.typeAppel, j[3 - suit].commande.x, j[3 - suit].commande.y], [revele + 1, 'appeler', 'etendue', tacheF4.cx, tacheF4.cy]);
    // au gisementAtteint de F4 : l'épingle de F4 remplacée par la tache de F3 (ou, si elle est déjà atteinte, un Appel vers F3)
    assert.equal(j[4 - suit].tic, atteintF4 + 1);
    assert.ok(j[4 - suit].commande.type === 'remplacer' || (j[4 - suit].commande.type === 'appeler' && j[4 - suit].commande.typeAppel === 'etendue'));
    assert.deepEqual([j[4 - suit].commande.x, j[4 - suit].commande.y], [tacheF3.cx, tacheF3.cy]);
    assert.equal(j.length, 5 - suit);
  }
});
