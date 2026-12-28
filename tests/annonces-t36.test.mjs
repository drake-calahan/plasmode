// PLASMODE v2 — lot T3-6, ce qu'un joueur neuf a lu de faux à l'écran de Carmin (docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet ») : [Piller] annonçait 16,5 P par pouls et en donnait 13, à la minute qui décide ;
// la Menace promettait des raids qui ne venaient pas, et taisait les coupes qui venaient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sceneColonie } from '../src/logique/scenes.js';
import { avancer, soumettre } from '../src/logique/monde.js';
import * as R from '../src/logique/retenue.js';
import { readFileSync } from 'node:fs';
import { creerLecteur, GENRES_ANNONCE, GENRES_INTENTION } from '../src/interface/lecteur-trame.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { marqueurMenace } from '../src/interface/hud.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { BULLES_ACTE_II } from '../src/interface/textes/acte2.js';

// ce qu'il prend au pouls qui suit l'ordre, et ce que la fiche en disait au tic de l'ordre
function presser({ graine, avant, apres, delta, tenu = 300, cran = null }) {
  const { monde, org, colonie } = sceneColonie({ graine, K: 2, cran: avant, delta });
  if (cran !== null) { soumettre(monde, { type: 'regler', org: 1, parametre: 'cran', valeur: cran }); }
  for (let t = 0; t < tenu; t++) avancer(monde);
  soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran: apres }); avancer(monde); assert.equal(org.retenue[colonie - 1], apres);
  const dit = R.apercuRetenue(monde, org, colonie - 1, apres).parPouls; let pris = 0;
  for (let t = 0; t < 60; t++) { const n = R.populationColonie(monde, colonie), a = monde.apporte[1]; avancer(monde); pris += n + monde.apporte[1] - a - R.populationColonie(monde, colonie); }
  return { dit, pris, demande: org.retenueSuivi[(colonie - 1) * R.SUIVI_LARGEUR + R.SU_DEMANDE_DER] };
}
test('[Piller] après [Cueillir] ou [Récolter] : la fiche annonce ce que le pouls qui suit prend, à 10 % près (scène colonie, 5 à 13 cellules dessus, Calme, Franc et Fort)', () => {
  const hors = [];
  for (const cran of [1, 2, 4]) for (const avant of [0, 1]) for (const delta of [5, 7, 9, 11, 13]) {
    const { dit, pris } = presser({ graine: delta, avant, apres: 2, delta, cran }); assert.ok(pris > 4, `${delta} cellules : la colonie donne plus que [Récolter]`);
    if (Math.abs(dit / pris - 1) > 0.1) hors.push(`${cran}/${avant}/${delta} : ${dit.toFixed(1)} dit, ${pris.toFixed(1)} pris`);
  }
  assert.deepEqual(hors, []);
});

// ---------------------------------------------------------------- la Menace : ce qui vient, et quoi garder pour y répondre
const CARMIN = JSON.parse(readFileSync(new URL('../src/logique/lieux/carmin.json', import.meta.url), 'utf8')), W = 30, H = 20;
const CARTE = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : y === 10 && x >= 4 && x <= 14 ? '1' : y === 10 && x >= 17 && x <= 24 ? '2' : '.')).join(''));
const menaceA = (tic, j2 = {}) => marqueurMenace(creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic, jetons: { libres: 4 }, j2: { objectifActe: [7, 0, 0, 75, 0, 0, 0, 5400], souches: [[2, 3, 0, 8, 5]], ...j2 } })), ecranDuLieu(CARMIN).menaces);
test('la Menace de La moisson dit ce qui vient : Carmin veut le couper, et ce qui la pare ; elle ne promet plus un raid à une heure, venu dans moins d\'une partie sur dix (sonde annonces-t36)', () => {
  for (const tic of [0, 1800, 3599, 3600, 4000, 5000]) {
    const m = menaceA(tic); assert.equal(m.genre, 'coupe', `tic ${tic}`); assert.equal(m.titre, 'Carmin veut te couper'); assert.match(m.ligne, /Appel libre/); assert.match(m.ligne, /second chemin/); assert.equal(m.prevue, true);
    for (const t of [m.titre, m.ligne]) assert.doesNotMatch(t, /raid/i, `tic ${tic} : ${t}`);
  }
});
test('sa coupe annoncée, la Menace la date comme la carte, et dit le même geste ; une coupe qui n\'est pas pour lui n\'y est pas', () => {
  const m = menaceA(3000, { intentionsAutres: [[2, GENRES_INTENTION.coupeEtrangere, 14, 10, -1, 3050]] }); assert.equal(m.genre, 'coupe'); assert.equal(m.titre, 'Carmin te coupe dans 5 s'); assert.ok(!m.prevue); assert.equal(m.reste, 50);
  assert.match(m.ligne, /^(Touche les ciseaux : ta Lame la pare|Aucun Appel libre pour parer|Trop loin pour ta Lame|Son cœur arrête ta Lame)\.$/);
  assert.equal(menaceA(3000, { intentionsAutres: [[2, GENRES_INTENTION.coupeEtrangere, 14, 10, 3, 3050]] }).titre, 'Carmin veut te couper');
});
test('un raid annoncé passe avant ; la lampe qui s\'allume quand le lieu finit ne prend plus le panneau, celle qui brûle avant le prend', () => {
  const raid = [2, GENRES_INTENTION.raid, 5, 5, 0, 4180]; assert.equal(menaceA(4000, { intentionsAutres: [raid] }).titre, 'Raid · 0:18');
  const lampe = tEffet => ({ annonces: [[GENRES_ANNONCE.lampe, 3599, tEffet, tEffet + 720, 0, 15, 10, -1, -1, -1, -1, 0]] });
  assert.equal(menaceA(4000, lampe(5399)).genre, 'coupe', 'à 0:00, elle n\'éclaire plus rien'); assert.equal(menaceA(4000, lampe(4600)).genre, 'lampe');
});
test('la première rencontre de Carmin dit ses coupes, pas ses raids', () => { const t = BULLES_ACTE_II.carmin.texte(); assert.match(t, /coupe/); assert.doesNotMatch(t, /raid/); });
