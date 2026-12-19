// PLASMODE v2 — les plages réservées et les codes du J4 (cahier du J4, § 3.2 et § 3.4 ; décision ouverte 1, adoptée au
// § 0.5 ; règle 9 du § 8 ; J4-72 (f), J4-16 (e) ; lot K4).
//
// Ce que l'essai tient :
//   - les plages du § 3.2 et les codes du § 3.4, écrits ici en littéral, sont ceux de tools/verif-j4.mjs (PLAGES_J4,
//     CODES_J4, CHAMPS_J4) ; la base (les tables de src/logique/trame-format.js à 61ab479) est celle de l'historique ;
//   - sur le dépôt : chaque code neuf depuis 61ab479 est dans sa plage (celle du J4 s'il est un code du § 3.4, celle de
//     j3 sinon), au numéro arrêté au § 3.4 ; aucun code en double dans une table ; aucun code de la base n'a bougé ; les
//     codes du § 3.4 posés au lot K4 sont tous là (les vocations 7 à 13 viennent avec leurs lots, voir CODES_J4_A_VENIR) ;
//   - les champs se suivent par numéros croissants, sans doublon ; ceux d'après le champ 46 sont dans la plage de j3
//     (47 à 59) ou dans celle du J4 (60 à 89), et un champ du J4 porte le nom du § 3.3 ;
//   - « tout recouvrement après fusion » est refusé : un code de j3 dans la plage du J4, un code du J4 hors de la sienne,
//     un numéro pris deux fois (essayé sur des tables fabriquées ici, comme le ferait une fusion de j3) ;
//   - `node tools/verif-j4.mjs --codes` rend 0 sur le dépôt (J4-16 e).
// Mutations nommées : un code du § 3.4 changé de numéro dans trame-format.js ; un code de j3 posé à 80 ; deux noms au même
// numéro ; une borne de plage décalée dans verif-j4.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as F from '../src/logique/trame-format.js';
import { PLAGES_J4 as PLAGES_AIDE, sansCodesJ4, dansPlageJ4 } from './aides/plages-j4.mjs';
import { PLAGES_J4, CODES_J4, CODES_J4_A_VENIR, CHAMPS_J4, BASE_CODES_J4, BASE_J4, verifierCodes, tablesDe } from '../tools/verif-j4.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));

// § 3.2, tel qu'écrit au cahier
const PLAGES_CAHIER = {
  CHAMPS: { j4: [[60, 89]], j3: [[47, 59]] },
  EVENEMENTS: { j4: [[80, 119]], j3: [[56, 57], [60, 79]] },
  RAISONS: { j4: [[60, 89]], j3: [[33, 59]] },
  COMMANDES: { j4: [[40, 59]], j3: [[19, 39]] },
  GENRES_INTENTION: { j4: [[20, 29]], j3: [[12, 19]] },
  OBJECTIFS: { j4: [[20, 29]], j3: [[13, 19]] },
  GENRES_ANNONCE: { j4: [[10, 19]], j3: [[5, 9]] },
  CAUSES_HUMEUR: { j4: [[20, 29]], j3: [[10, 19]] },
  CAUSES_PERTE: { j4: [[20, 29]], j3: [[10, 19]] },
  VOCATIONS_SITE: { j4: [[7, 13]], j3: [] },
};

// § 3.4, tel qu'écrit au cahier (les numéros arrêtés ; les réserves n'ont pas de nom)
const CODES_CAHIER = {
  RAISONS: { chasse: 60, kysteTaille: 61, kysteVapeur: 62, cibleLoin: 63, nonRetour: 64, filePleine: 65, reflexesPleins: 66, pasDeGanglion: 67, victoireFigee: 79 },
  EVENEMENTS: {
    kysteForme: 80, kysteSorti: 81, kysteJet: 82, sporeLachee: 83, sporeGerme: 84, sporePerdue: 85, sporeManquee: 86, chasseAnnoncee: 87,
    chasseDebut: 88, chasseFin: 89, exportPouls: 90, glucoseBrule: 91, carcasseEntamee: 92, reflexeDeclenche: 93, reflexeEcrit: 94,
    reflexeEfface: 95, arrivee: 96, oeilRevele: 100, entailleBlindage: 101, siegeDigere: 102, trocEntreRivales: 103, tributEntreRivales: 104,
    pacteEntreRivales: 105, pacteEntreRivalesRompu: 106, verdictTenu: 107, heritageApplique: 108, victoireChoisie: 110, glucoseAnnonce: 111,
    glucoseArrive: 112, jetMesure: 113, reservoirPerdu: 114, reprise: 115, javel: 116, chaleur: 117, anneauTenu: 118,
  },
  COMMANDES: { enkyster: 40, sortirKyste: 41, semer: 42, reflexe: 44, effacerReflexe: 45, choisirVictoire: 52 },
  GENRES_ANNONCE: { vapeur: 10, chasse: 11, glucose: 12, javel: 13, chaleur: 14 },
  OBJECTIFS: { revele: 20, affamer: 21, choix: 22, domination: 23, concorde: 24, gardee: 25, reservoirs: 26, export: 27, anneau: 28, verdict: 29 },
  GENRES_INTENTION: { morsureSiege: 20, acteEntreRivales: 21 },
  CAUSES_HUMEUR: { siege: 20, glande: 21 },
  VOCATIONS_SITE: { oeil: 7, blindage: 8, siege: 9, glande: 10, sporange: 11, ganglion: 12, nerf: 13 },
};

// § 3.3 : les champs 60 à 75
const CHAMPS_CAHIER = {
  60: 'cellulesM', 61: 'marquesJ4', 62: 'spores', 63: 'economieJ4', 64: 'gisementsJ4', 65: 'signal', 66: 'enRoute', 67: 'reflexes',
  68: 'phaseRelais', 69: 'humeursPaires', 70: 'verdict', 71: 'organesGuerre', 72: 'entreRivales', 73: 'lieuJ4', 74: 'reservoirs', 75: 'glucoseLieu',
};

const geler = t => JSON.parse(JSON.stringify(t));

test('J4-72 (f) : les plages du § 3.2 et les codes du § 3.4 sont ceux de tools/verif-j4.mjs (et de l\'aide des essais)', () => {
  assert.equal(BASE_J4, '61ab479');
  assert.deepEqual(geler(PLAGES_J4), PLAGES_CAHIER);
  assert.deepEqual(geler(PLAGES_AIDE), PLAGES_CAHIER);
  // les codes du J4 posés (CODES_J4) et ceux qui viennent avec leurs lots (CODES_J4_A_VENIR) font ensemble le § 3.4
  const tout = {};
  for (const [t, c] of Object.entries(CODES_J4)) tout[t] = { ...c };
  for (const [t, c] of Object.entries(CODES_J4_A_VENIR)) for (const [n, x] of Object.entries(c)) { tout[t] ??= {}; tout[t][n] = x.code; }
  assert.deepEqual(tout, CODES_CAHIER);
  // à venir : les seules vocations (sites-organe.js les porte avec leur organe, et siteMur passe en base 16 au lot L11,
  // décision ouverte 2), chacune avec son lot
  assert.deepEqual(Object.keys(CODES_J4_A_VENIR), ['VOCATIONS_SITE']);
  assert.deepEqual(Object.fromEntries(Object.entries(CODES_J4_A_VENIR.VOCATIONS_SITE).map(([n, x]) => [n, x.lot])),
    { oeil: 'L11', blindage: 'L12', siege: 'L12', glande: 'L13', sporange: 'L13', ganglion: 'L15', nerf: 'L16' });
  assert.deepEqual(geler(CHAMPS_J4), CHAMPS_CAHIER);
  for (const [t, codes] of Object.entries(CODES_CAHIER)) for (const [n, c] of Object.entries(codes)) assert.ok(dansPlageJ4(t, c), `${t}.${n} = ${c} hors de la plage du J4`);
});

test('J4-72 (f) : la base des codes est celle de src/logique/trame-format.js à 61ab479 (relue dans l\'historique)', async (t) => {
  const r = spawnSync('git', ['show', `${BASE_J4}:src/logique/trame-format.js`], { cwd: RACINE, encoding: 'utf8' });
  if (r.status !== 0) { t.diagnostic(`61ab479 absent de l'historique (clone superficiel) : ${r.stderr.trim()}`); }
  assert.equal(r.status, 0, 'l\'historique doit porter 61ab479 (la vérification clone tout l\'historique)');
  const dossier = mkdtempSync(join(tmpdir(), 'plages-j4-')), f = join(dossier, 'trame-format-61ab479.mjs');
  try {
    writeFileSync(f, r.stdout);
    const B = await import(pathToFileURL(f).href);
    assert.deepEqual(geler(BASE_CODES_J4), geler(tablesDe(B)));
    assert.deepEqual(BASE_CODES_J4.CHAMPS, Array.from({ length: 46 }, (_, k) => k + 1));
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

test('J4-72 (f), J4-16 (e) : sur le dépôt, chaque code neuf est dans sa plage, au numéro du § 3.4, sans double ; les codes de K4 sont posés', () => {
  const r = verifierCodes(F);
  assert.deepEqual(r.refus, []);
  assert.equal(r.ok, true);
  for (const [t, codes] of Object.entries(CODES_J4)) for (const [n, c] of Object.entries(codes)) assert.equal(F[t][n], c, `${t}.${n}`);
  // les codes du J1 au J3 n'ont pas bougé : hors de la plage du J4, chaque table est celle de 61ab479
  for (const t of Object.keys(PLAGES_CAHIER)) {
    if (t === 'CHAMPS') continue;
    const base = BASE_CODES_J4[t];
    for (const [n, c] of Object.entries(base)) assert.equal(F[t][n], c, `${t}.${n} a bougé depuis 61ab479`);
    assert.deepEqual(Object.keys(sansCodesJ4(F[t], t)).sort(), Object.keys(base).sort(), `${t} : seuls des codes du J4 s'ajoutent sur j4`);
  }
  // chaque table inverse porte les codes du J4
  for (const [t, inv] of [['EVENEMENTS', F.NOMS_EVENEMENTS], ['RAISONS', F.NOMS_RAISONS], ['COMMANDES', F.NOMS_COMMANDES], ['OBJECTIFS', F.NOMS_OBJECTIFS]])
    for (const [n, c] of Object.entries(CODES_J4[t])) assert.equal(inv[c], n, `${t} inverse : ${c}`);
});

test('J4-72 (f) : les champs se suivent par numéros croissants ; au-delà de 46, plage de j3 (47 à 59) ou du J4 (60 à 89), au nom du § 3.3', () => {
  const champs = F.disposition(4, 4).champs;
  const r = verifierCodes(F);
  assert.ok(!r.refus.some(x => x.table === 'CHAMPS'));
  for (let k = 1; k < champs.length; k++) assert.ok(champs[k].numero > champs[k - 1].numero, `champ ${champs[k].numero} après ${champs[k - 1].numero}`);
  // fabriqué : un champ du J4 mal nommé, un champ hors plage, un doublon ; sur les champs du dépôt d'avant la plage du J4
  // (refondu au lot L11 du J4, tâche 1a : le champ 60 cellulesM est désormais posé, l'ajouter une fois de plus ferait un
  // doublon ; forme d'avant : `champs: [...champs, ...extra]`, tous les champs du dépôt)
  const avantJ4 = champs.filter(c => c.numero < 60);
  const fab = (extra) => ({ ...F, disposition: () => ({ champs: [...avantJ4, ...extra] }) });
  const regles = x => verifierCodes(fab(x)).refus.filter(v => v.table === 'CHAMPS').map(v => v.regle);
  assert.deepEqual(regles([{ numero: 60, nom: 'cellulesM' }]), []);
  assert.deepEqual(regles([{ numero: 50, nom: 'unChampDeJ3' }]), []);
  assert.deepEqual(regles([{ numero: 60, nom: 'autreChose' }]), ['nom']);
  assert.deepEqual(regles([{ numero: 95, nom: 'loin' }]), ['hors plage']);
  assert.deepEqual(regles([{ numero: 60, nom: 'cellulesM' }, { numero: 60, nom: 'cellulesM' }]), ['ordre']);
});

test('J4-72 (f) : après une fusion, un recouvrement est refusé (code de j3 dans la plage du J4, code du J4 hors plage ou renuméroté, double, base changée)', () => {
  const avec = (table, ajout) => ({ ...F, [table]: Object.freeze({ ...F[table], ...ajout }) });
  const regles = M => verifierCodes(M).refus.map(v => `${v.table}.${v.nom} ${v.regle}`);
  // un code de j3 dans la réserve de j3 : accepté
  assert.deepEqual(regles(avec('EVENEMENTS', { etauSerre: 60 })), []);
  assert.deepEqual(regles(avec('RAISONS', { raisonJ3: 33 })), []);
  // un code de j3 dans la plage du J4 : refusé (recouvrement)
  assert.deepEqual(regles(avec('EVENEMENTS', { etauSerre: 119 })), ['EVENEMENTS.etauSerre recouvrement']);
  // un code neuf hors de toute plage
  assert.deepEqual(regles(avec('COMMANDES', { perdue: 70 })), ['COMMANDES.perdue hors plage']);
  // un code du J4 renuméroté
  assert.deepEqual(regles(avec('COMMANDES', { semer: 43 })), ['COMMANDES.semer numero']);
  // deux noms au même numéro
  assert.deepEqual(regles(avec('OBJECTIFS', { doublon: 21 })).sort(), ['OBJECTIFS.doublon double', 'OBJECTIFS.doublon recouvrement']);
  // un code de la base déplacé
  assert.deepEqual(regles(avec('RAISONS', { coeur: 34 })), ['RAISONS.coeur base']);
  // un code du J4 posé par K4 qui manque
  const sans = { ...F, GENRES_ANNONCE: Object.freeze({ prelevement: 1, lampe: 2, sel: 3, antibiotique: 4, vapeur: 10, chasse: 11, glucose: 12, javel: 13 }) };
  assert.deepEqual(regles(sans), ['GENRES_ANNONCE.chaleur manquant']);
  // une vocation du J4 posée avant son lot est acceptée à son numéro, refusée à un autre
  assert.deepEqual(regles(avec('VOCATIONS_SITE', { oeil: 7 })), []);
  assert.deepEqual(regles(avec('VOCATIONS_SITE', { oeil: 8 })), ['VOCATIONS_SITE.oeil numero']);
});

test('J4-16 (e) : `node tools/verif-j4.mjs --codes` rend 0 sur le dépôt et dit ce qu\'il a lu', () => {
  const r = spawnSync(process.execPath, ['tools/verif-j4.mjs', '--codes'], { cwd: RACINE, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const sortie = JSON.parse(r.stdout);
  assert.equal(sortie.ok, true);
  assert.deepEqual(sortie.refus, []);
  assert.ok(sortie.tables.includes('EVENEMENTS') && sortie.tables.includes('CHAMPS'), r.stdout);
});
