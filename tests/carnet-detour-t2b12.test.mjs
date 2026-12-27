// Lot T2b-12, décision 226 (c) (docs/v2/s1/lot-t2b-12.md) : à la fin du Détour, le carnet disait « Le flocon derrière la pierre est resté relié » même quand le scalpel l'avait détaché (17 parties sur 20 de
// l'automate). Le carnet et la carte de fin lisent la même chose dans la trame : le flocon riche a-t-il été vu délié depuis la première coupe ? Chaque phrase est jugée contre le monde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCarnetActe1 } from '../src/interface/carnet.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { creerPartie, avancerPartie, etatPartie, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { lireLieu } from './aides/s1.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const RESTE = 'Le flocon derrière la pierre est resté relié.', RELIE = 'Le flocon derrière la pierre a été relié à temps.', net = t => t.replaceAll('\u00a0', ' ');
const carte = R => net(carteFinLieuModele({ rang: rangLieu('detour'), cause: 'objectif', tic: 5600, pic: 239, detour: R.modele.detour }).lignes[3]);
/** Le carnet et la carte de fin après ces trames `[tic, étape, progrès, gagné]`. */
function dits(etats) {
  const c = creerCarnetActe1({ lieu: 'detour' }), R = creerRessenti();
  for (const [tic, etape, progres, gagne = false] of etats) {
    const v = creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], jetons: { libres: 1 }, tic, evenements: gagne ? [{ type: 'lieuGagne' }] : [], objectif: { id: 2, progres, cible: 1000, fin: 6300, gisement: 3, etape }, j2: {} }));
    R.trame(v); c.trame(v, tic / 10, { notions: [] });
  }
  const l = []; for (let t = 560; t < 640; t++) { c.avancer(t); const q = c.ligne(); if (q !== null && /flocon derrière la pierre/.test(q.texte) && !l.includes(q.texte)) l.push(q.texte); }
  return { carnet: l, carte: carte(R) };
}
const GAGNE = [5600, 2, 1000, true];

test('226 (c) : le flocon vu délié depuis la première coupe, le carnet dit « relié à temps » et la carte de fin ne dit plus « resté relié » ; tenu tout du long, les deux disent « resté relié »', () => {
  const tenu = [[3500, 0, 250], [3600, 1, 250], [4500, 1, 750], [5400, 2, 750]];
  assert.deepEqual(dits([...tenu, GAGNE]), { carnet: [RESTE], carte: 'Le flocon riche est resté relié après les 2 prélèvements.' });
  assert.deepEqual(dits([[3000, 0, 0], ...tenu, GAGNE]).carnet, [RESTE], 'délié avant la première coupe : rien à en dire');
  for (const delie of [[3700, 1, 0], [4600, 1, 500], [5410, 2, 500]]) assert.deepEqual(dits([...tenu, delie, GAGNE].sort((a, b) => a[0] - b[0])), { carnet: [RELIE], carte: 'Le flocon riche a été relié à temps.' }, `${delie}`);
  for (const t of [RELIE, 'Le flocon riche a été relié à temps.']) assert.deepEqual(relever(t), [], decrireManques(t, relever(t)));
});

test('226 (c) : une partie recommencée oublie la précédente', () => {
  const R = creerRessenti(), v = (tic, etape, progres) => creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], jetons: { libres: 1 }, tic, objectif: { id: 2, progres, cible: 1000, fin: 6300, gisement: 3, etape }, j2: {} }));
  R.trame(v(5410, 2, 500)); assert.equal(R.modele.detour.lache, true); R.trame(v(10, 0, 0)); assert.equal(R.modele.detour.lache, false);
});

test('226 (c) : trois parties du Scripté, rejouées : ce que le carnet et la carte disent est vrai dans le monde, à chaque évaluation depuis la première coupe', () => {
  const lieu = lireLieu('detour'), vus = new Set();
  for (const g of [1, 2, 3]) {
    const d = JSON.parse(readFileSync(new URL(`./donnees/j2-detour-g${g}.json`, import.meta.url), 'utf8')), P = creerPartie(lieu, { graine: g, journal: d.journal }), m = mondeDe(P), L = creerLecteur(), R = creerRessenti(), c = creerCarnetActe1({ lieu: 'detour' });
    let delie = false, t = 0; const lignes = new Set(), voir = () => { const q = c.ligne(); if (q !== null) lignes.add(q.texte); };
    while (avancerPartie(P, 1) !== 0) {
      const p = prendreTrame(P); if (p === null) break; const v = L.lire(p.buffer); t = v.tic; R.trame(v); c.trame(v, t / 10, { notions: ['appel', 'poussee'] }); voir(); rendreTrame(P, p.buffer);
      if (t >= 3600 && t % 10 === 0 && m.travail.lieuTenu[4] === 0) delie = true;
      if (etatPartie(P).etat !== 'enCours') break;
    }
    for (let q = 1; q <= 60; q++) { c.avancer(t / 10 + q); voir(); }
    assert.equal(etatPartie(P).etat, 'gagne'); assert.deepEqual([lignes.has(RESTE), lignes.has(RELIE)], [!delie, delie], `graine ${g}`); assert.equal(/resté relié/.test(carte(R)), !delie, `graine ${g} : ${carte(R)}`); vus.add(delie);
  }
  assert.equal(vus.has(true), true, 'au moins une partie où le scalpel l\'a détaché');
});
