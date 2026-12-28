// Lot T2b-12, décision 226 (c) (docs/v2/s1/lot-t2b-12.md) : à la fin du Détour, le carnet disait « Le flocon derrière la pierre est resté relié » même quand le scalpel l'avait détaché (17 parties sur 20 de
// l'automate). Le carnet et la carte de fin lisent la même chose dans la trame : le flocon riche a-t-il été vu délié depuis la première coupe ? Chaque phrase est jugée contre le monde.
import './aides/attente-avant-278.mjs';   // (décision 278 a, lot T2b-28) ses parties se rejouent sous l'usure où elles ont été vues ; à importer en premier
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCarnetActe1 } from '../src/interface/carnet.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { carteFinLieuModele } from '../src/interface/ecran-j2.js';
import { rangLieu } from '../src/interface/textes/campagne.js';
import { creerPartie, avancerPartie, etatPartie, mondeDe, prendreTrame, rendreTrame, republierTrame } from '../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { ordresRoutes } from '../tools/sondes/fin-t2b11.mjs';
import { trameEveil, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const RESTE = 'Le flocon derrière la pierre est resté relié.', RELIE = 'Le flocon derrière la pierre a été relié à temps.', PERDU = 'Le flocon derrière la pierre a tenu après la dernière coupe, puis s\'est détaché.', net = t => t.replaceAll('\u00a0', ' ');
const carte = R => net(carteFinLieuModele({ rang: rangLieu('detour'), cause: 'objectif', tic: 5600, pic: 239, detour: R.modele.detour }).lignes[3]);
/** Le carnet et la carte de fin après ces trames `[tic, étape, progrès, gagné]`. */
function dits(etats) {
  const c = creerCarnetActe1({ lieu: 'detour' }), R = creerRessenti();
  for (const [tic, etape, progres, gagne = false] of etats) {
    const v = creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], jetons: { libres: 1 }, tic, evenements: gagne ? [{ type: 'lieuGagne' }] : [], objectif: { id: 2, progres, cible: 1000, fin: 6300, gisement: 3, etape }, j2: {} }));
    R.trame(v); c.trame(v, tic / 10, { notions: [] });
  }
  const l = []; for (let t = 560; t < 700; t++) { c.avancer(t); const q = c.ligne(); if (q !== null && /flocon derrière la pierre/.test(q.texte) && !l.includes(q.texte)) l.push(q.texte); }
  return { carnet: l, carte: carte(R) };
}
const GAGNE = [5600, 2, 1000, true];

test('226 (c) : le flocon vu délié depuis la première coupe, le carnet dit « relié à temps » et la carte de fin ne dit plus « resté relié » ; tenu tout du long, les deux disent « resté relié »', () => {
  const tenu = [[3500, 0, 250], [3600, 1, 250], [4500, 1, 750], [5400, 2, 750]];
  assert.deepEqual(dits([...tenu, GAGNE]), { carnet: [RESTE], carte: 'Le flocon riche est resté relié après les 2 prélèvements.' });
  assert.deepEqual(dits([[3000, 0, 0], ...tenu, GAGNE]).carnet, [RESTE], 'délié avant la première coupe : rien à en dire');
  for (const delie of [[3700, 1, 0], [4600, 1, 500], [5410, 2, 500]]) assert.deepEqual(dits([...tenu, delie, [5590, 2, 750], GAGNE].sort((a, b) => a[0] - b[0])), { carnet: [RELIE], carte: 'Le flocon riche a été relié à temps.' }, `${delie}`);
  assert.deepEqual(dits([[5500, 2, 750], GAGNE]), { carnet: [RELIE], carte: 'Le flocon riche a été relié à temps.' }, 'une sauvegarde reprise après la coupe : on ne sait pas s\'il est resté relié');
  const perdu = 'Le flocon riche a tenu après le dernier prélèvement, puis il s\'est détaché.'; assert.deepEqual(dits([...tenu, [5410, 2, 500], [6280, 2, 500], [6290, 2, 1000, true]]), { carnet: [PERDU], carte: perdu }, 'gagné sans lui à la fin');
  for (const t of [RELIE, PERDU, perdu, 'Le flocon riche a été relié à temps.']) assert.deepEqual(relever(t), [], decrireManques(t, relever(t)));
});

test('226 (c) : une partie recommencée oublie la précédente', () => {
  const R = creerRessenti(), v = (tic, etape, progres) => creerLecteur().lire(trameEveil({ corps: goutte(52, 52), epingles: [], jetons: { libres: 1 }, tic, objectif: { id: 2, progres, cible: 1000, fin: 6300, gisement: 3, etape }, j2: {} }));
  R.trame(v(5410, 2, 500)); assert.equal(R.modele.detour.lache, true); R.trame(v(10, 0, 0)); assert.equal(R.modele.detour.lache, false);
});

test('226 (c) : trois parties jouées, une par phrase : ce que le carnet et la carte disent est vrai dans le monde, à chaque évaluation depuis la première coupe', () => {
  // le Scripté, graine 1 : la seconde coupe détache le flocon riche ; deux Routes sans rien d'autre, graine 9 : il tient, graine 2 : il tient à 9:00 et se détache une seconde après
  const vus = [];
  for (const [quoi, g] of [['scripte', 1], ['routes', 9], ['routes', 2]]) {
    const L = creerLecteur(), R = creerRessenti(), c = creerCarnetActe1({ lieu: 'detour' }), lignes = new Set(); let delie = false, tenu = false, t = 0;
    const suivre = P => {
      const p = prendreTrame(P); if (p === null) return; const v = L.lire(p.buffer); t = v.tic; R.trame(v); c.trame(v, t / 10, { notions: ['appel', 'poussee'] }); const q = c.ligne(); if (q !== null) lignes.add(q.texte); rendreTrame(P, p.buffer); republierTrame(P);
      if (t >= 3600 && t % 10 === 0) { tenu = mondeDe(P).travail.lieuTenu[4] !== 0; if (!tenu) delie = true; }
    };
    if (quoi === 'scripte') assert.equal(jouerScripte('detour', { graine: g, suivre }).issue.etat, 'gagne');
    else { const P = creerPartie(lireLieu('detour'), { graine: g, journal: ordresRoutes(g) }); while (avancerPartie(P, 1) !== 0) { suivre(P); if (etatPartie(P).etat !== 'enCours') break; } assert.equal(etatPartie(P).etat, 'gagne'); }
    for (let q = 1; q <= 60; q++) { c.avancer(t / 10 + q); const l = c.ligne(); if (l !== null) lignes.add(l.texte); }
    const attendue = !tenu ? 2 : delie ? 1 : 0; assert.deepEqual([RESTE, RELIE, PERDU].map(l => lignes.has(l)), [0, 1, 2].map(k => k === attendue), `${quoi} ${g}`); vus.push(attendue);
    assert.match(carte(R), [/^Le flocon riche est resté relié/, /relié (de nouveau )?à temps\.$/, /^Le flocon riche a tenu après le dernier prélèvement, puis il s'est détaché\.$/][attendue], `${quoi} ${g}`);
  }
  assert.deepEqual(vus, [1, 0, 2]);
});
