// Lot T3-6, décision 276 (c) du J3 (cahier, § 0.158 ; docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet ») : le troisième joueur neuf a lu « Dès 1:00 » comme « à 1:00 pile », et l'a compris dans la dernière minute ; et « Elle »
// disait tantôt son corps, tantôt Carmin. La règle de La moisson s'écrit d'une seule façon ; ses phrases nomment Carmin ; et la Menace dit d'abord la coupe qu'il peut parer. Mutations : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { LIGNES_ACTE_II, BULLES_ACTE_II, LIGNE_RAID, LIGNE_COUPE_PREVUE, titreCoupePrevue, feuilleObjectif, PANNEAU_STOCK } from '../src/interface/textes/acte2.js';
import { POUR_GAGNER } from '../src/interface/textes/fins.js';
import { creerLecteur, GENRES_INTENTION } from '../src/interface/lecteur-trame.js';
import { marqueurMenace } from '../src/interface/hud.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

const REGLE = 'endant la dernière minute, il te faut en même temps 75 P en stock et tes 2 colonies au-dessus de 60 P.', carmin = id => LIGNES_ACTE_II.find(l => l.id === `carmin.${id}`).texte;

test('276 (c) : la règle de La moisson s\'écrit d\'une seule façon : à l\'ouverture, à l\'Objectif touché, à la carte de fin ; « dès 1:00 » n\'est plus écrit nulle part', () => {
  for (const [ou, t] of [['ouverture', carmin('debut')], ['Objectif touché', feuilleObjectif({ type: 7, progres: 480, seuil: 75, reste: 3000 }).pourquoi[0]], ['carte de fin', POUR_GAGNER.carmin]]) assert.ok(t.includes(REGLE), `${ou} : ${t}`);
  assert.equal(PANNEAU_STOCK.etape(0, 'P', '1:20'), 'Jugé dans 1:20');   // (refondu avant la poussée : « Jugé à la dernière minute », 25 signes, ne tient pas à côté des pastilles)
  const D = new URL('../src/interface/textes/', import.meta.url); for (const f of readdirSync(D)) for (const l of readFileSync(new URL(f, D), 'utf8').split('\n')) if (!/^\s*(\/\/|\*|\/\*)/.test(l)) assert.doesNotMatch(l.replace(/\/\/.*$/, ''), /dès 1:00|Dès 1:00|Jugé dès/, f);
});

test('276 : une phrase de Carmin la nomme ; « Elle » n\'y ouvre plus une phrase, ni pour elle ni pour ton corps', () => {
  const dites = [...LIGNES_ACTE_II.filter(l => l.id.startsWith('carmin.')).map(l => l.texte), LIGNE_RAID, LIGNE_COUPE_PREVUE, titreCoupePrevue(3), BULLES_ACTE_II.carmin.texte(), BULLES_ACTE_II.raid.texte(180)]; assert.ok(dites.length >= 14);
  for (const t of dites) assert.doesNotMatch(t, /^(Elle|Ce qu'elle)\b|L'autre culture se/, t);
  for (const t of [LIGNE_RAID, titreCoupePrevue(3), carmin('raid.aparte'), carmin('raid.conseil'), BULLES_ACTE_II.raid.texte(180)]) assert.match(t, /Carmin/, t);
});

test('un raid et une coupe annoncés ensemble : la Menace dit la coupe, celle qu\'il peut parer maintenant ; elle tombée, le raid', () => {
  const carte = ['############', '#1111......#', '#1111......#', '#11........#', '#..........#', '#..........#', '#..........#', '############'], raid = [2, GENRES_INTENTION.raid, 5, 5, 0, 5262], coupe = [2, GENRES_INTENTION.coupeEtrangere, 6, 2, -1, 5262];
  const m = L => marqueurMenace(creerLecteur().lire(fabriquerTrame({ carte, tic: 5210, j2: { intentionsAutres: L } })), ecranDuLieu(lireLieu('carmin')).menaces);
  assert.equal(m([raid, coupe]).titre, 'Carmin te coupe dans 6 s'); assert.equal(m([raid]).genre, 'raid'); assert.equal(m([raid]).ligne, LIGNE_RAID);
});
