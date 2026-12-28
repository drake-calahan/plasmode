// PLASMODE v2 — lot T3-6 (docs/v2/s1/lot-t3-6.md), décisions 256, 263 et 264 : « La moisson » se gagne en 9:00, et sa rivale vient.
//   (1) la rivale garde toujours un Appel libre pour sa coupe (263 a), là où le lieu donne `appelDeCoupe: 1` (264 d) ; tout lieu livré avec une rivale donne cette donnée, 0 ou 1 ;
//   (2) à La moisson, ses coupes s'annoncent et se parent, son raid n'en a qu'une, une coupe ne lui coûte rien dans son calcul, elle part curieuse et le joueur non ;
//   (3) la partie jugée 4901, gardée avec ses ordres, se rejoue dans le lieu de ce jugement (avant267 : la décision 267 en change la fin ; forme d'avant : dans le lieu livré) ;
//   (4) le lieu d'avant reste entier (avant263) : les parties et les relevés d'avant s'y rejouent ;
//   (5) les phrases disent les nombres du lieu, et ce que les parties gagnées ont montré (ceux de 267 : tests/carmin-267.test.mjs).
// Mutations : tools/sondes/mutations-t36.mjs (J1 à J29).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { candidatsRivale, listeCandidats } from '../src/logique/rivales/rivale.js';
import { estimer, nouveauCandidat, preparerEstimateurs } from '../src/logique/rivales/estimateurs.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';
import { avancerPartie, choisirCarte, creerPartie, etatPartie, evenements, mondeDe, soumettreJoueur } from '../src/jeu/partie.js';
import { stockCompte } from '../src/logique/lieux/objectifs-acte2.js';
import { mourir } from '../src/logique/corps.js';
import { populationColonie } from '../src/logique/retenue.js';
import * as S1 from '../tools/moteurs/lieux-s1.js';
import { jouerRaid, evsDe, CARMIN } from './aides/raid.mjs';
import { LIGNES_ACTE_II, LIGNES_ISSUE } from '../src/interface/textes/acte2.js';
import { POUR_GAGNER, ligneStockFin } from '../src/interface/textes/fins.js';

const DOSSIER = new URL('../src/logique/lieux/', import.meta.url), lire = nom => JSON.parse(readFileSync(new URL(`${nom}.json`, DOSSIER), 'utf8'));
const LIEUX = readdirSync(DOSSIER).filter(f => f.endsWith('.json') && f !== 'notions.json').map(f => f.slice(0, -5)), CARMIN_LIVRE = lire('carmin');
const avec = plus => ({ ...lire('carmin'), ...plus }), sans = (...cles) => { const d = lire('carmin'); for (const c of cles) delete d[c]; return d; };

// ---------------------------------------------------------------- (1) l'Appel gardé
/** Les Appels que la rivale de ce lieu peut proposer avec `libres` Appels libres, au tic 4. */
function appels(lieu, libres, plus = null) {
  const m = chargerLieu(lieu, { graine: 1 }), o = m.organismes[2]; m.tic = 4;
  o.etat.jetons.forEach((j, a) => { j.etat = a < libres ? 0 : 1; j.fin = 5000; });
  if (plus !== null) plus(m);
  const n = candidatsRivale(m, 2); return listeCandidats(m).slice(0, n).filter(c => [G.appelGisement, G.appelEtendue, G.appelFlair].includes(c.genre)).length;
}

test('263 (a) : là où le lieu donne `appelDeCoupe: 1`, le dernier Appel libre de la rivale ne part jamais vers un flocon ; avec deux, elle en pose', () => {
  assert.equal(CARMIN_LIVRE.appelDeCoupe, 1);
  assert.ok(appels(CARMIN_LIVRE, 2) > 0, 'deux Appels libres : elle en pose un');
  assert.equal(appels(CARMIN_LIVRE, 1), 0, 'un seul : il attend sa coupe');
  assert.ok(appels(sans('appelDeCoupe'), 1) > 0, 'sans la donnée, comme avant : elle pose le dernier');
  assert.ok(appels(avec({ appelDeCoupe: 0 }), 1) > 0, 'à 0 : de même');
});

test('264 (d) : Azur garde sa propre conduite (171 c) : à 0 ou sans la donnée, la même chose ; à 1, son dernier Appel ne part plus', () => {
  const d = lire('contact'), nue = { ...d }; delete nue.appelDeCoupe;
  assert.equal(d.appelDeCoupe, 0, 'la donnée changerait ses parties (docs/v2/s1/lot-t3-6.md) : elle n\'y entre pas');
  assert.equal(appels(d, 1), appels(nue, 1)); assert.ok(appels(d, 1) > 0, 'elle pose son dernier Appel quand elle n\'est pas servie');
  assert.equal(appels({ ...d, appelDeCoupe: 1 }, 1), 0);
});

test('264 (d) : tout lieu livré qui a une rivale dit si elle garde un Appel pour sa coupe ; les autres n\'en disent rien', () => {
  const vus = [];
  for (const nom of LIEUX) {
    const d = lire(nom), rivale = (d.rivales ?? []).length > 0; if (rivale) vus.push(nom);
    assert.ok(rivale ? d.appelDeCoupe === 0 || d.appelDeCoupe === 1 : d.appelDeCoupe === undefined, `${nom}.json : appelDeCoupe ${d.appelDeCoupe}, ${rivale ? 'une rivale' : 'aucune rivale'}`);
  }
  assert.deepEqual(vus.sort(), ['carmin', 'contact'], 'les lieux à rivale, aujourd\'hui');
});

test('263, 256 : les données neuves d\'un lieu se vérifient au chargement', () => {
  assert.equal(verifierLieu(lire('carmin')), true);
  for (const [cle, mauvais] of [['appelDeCoupe', [2, -1, true, '1']], ['coupeAnnoncee', [2, true]], ['prixCoupe', [-1, 0.5, '0']]]) {
    for (const v of mauvais) assert.throws(() => verifierLieu(avec({ [cle]: v })), new RegExp(`lieu : ${cle}`), `${cle} ${JSON.stringify(v)}`);
    const seul = lire('detour'); seul[cle] = 0; assert.throws(() => verifierLieu(seul), new RegExp(`lieu : ${cle}`), `${cle} sans rivale`);
  }
  const d = lire('carmin'); d.rivales[0].curiositeDepart = 9; assert.throws(() => chargerLieu(d, { graine: 1 }), /curiositeDepart/);
});

// ---------------------------------------------------------------- (2) sa conduite à La moisson
test('263 : ce qu\'une coupe lui coûte dans son calcul se lit au lieu ; 0 à La moisson, le nombre d\'avant sans la donnée', () => {
  const prix = lieu => { const m = chargerLieu(lieu, { graine: 1 }), c = Object.assign(nouveauCandidat(), { genre: G.coupeEtrangere, cible: 1, x: 22, y: 55, x1: 22, y1: 59 }); preparerEstimateurs(m, 2); estimer(m, 2, c, new Float64Array(16)); return c.prix; };
  assert.equal(prix(CARMIN_LIVRE), 0); assert.equal(prix(sans('prixCoupe')), 15); assert.equal(prix(avec({ prixCoupe: 5 })), 5);
});

test('256 : elle part curieuse, le joueur non ; sans la donnée de la rivale, tous deux ont la Curiosité du lieu', () => {
  const crans = lieu => { const m = chargerLieu(lieu, { graine: 1 }); return [1, 2].map(o => m.organismes[o].etat.curiosite); };
  const d = lire('carmin'); assert.deepEqual([d.curiositeDepart, d.rivales[0].curiositeDepart], [0, 1]);
  assert.deepEqual(crans(d), [0, 1]);
  delete d.rivales[0].curiositeDepart; assert.deepEqual(crans(d), [0, 0]);
});

test('256 (a) : son raid n\'a qu\'une coupe, annoncée six secondes avant comme les autres ; sans la donnée, deux, sans un signe', () => {
  const coupes = R => R.evs.filter(x => x.e.type === 'coupe' && x.e.attaquant === CARMIN).map(x => x.tic), ciseaux = R => R.evs.filter(x => x.e.type === 'telegraphe' && x.e.org === CARMIN && x.e.genre === G.coupeEtrangere).map(x => x.tic);
  for (const graine of [1, 2, 3]) {
    const avant = jouerRaid({ graine }), tA = evsDe(avant, 'raidAnnonce')[0].tic;
    assert.deepEqual(ciseaux(avant).filter(t => t >= tA && t <= tA + 420), [], `graine ${graine} : sans la donnée, rien ne s'annonce`);
    const R = jouerRaid({ graine, monter: s => { s.monde.etatJ2.lieu.coupeAnnoncee = 1; } }), a = evsDe(R, 'raidAnnonce')[0].tic, c = ciseaux(R).filter(t => t >= a && t <= a + 420);
    assert.deepEqual(c, [a + 180], `graine ${graine} : une annonce, à la Poussée`);
    assert.ok(coupes(R).filter(t => t > a && t <= a + 420).length <= 1, `graine ${graine} : une coupe au plus`);
    // (parée, le raid n'essaie même plus de couper : sa coupe d'avant, à la Morsure, tombait au tic même de la coupe annoncée ; une coupe par pouls au plus, elle était donc refusée, et seul ce refus la montre)
    const P = jouerRaid({ graine, monter: s => { const m = s.monde; m.etatJ2.lieu.coupeAnnoncee = 1; m.etapes.unshift({ nom: 'parade', periode: 1, phase: 0, fonction: () => { if (m.tic === a + 200) mourir(m, s.carmin, s.carmin.etatJ2.coupe.porteuse); } }); } });
    assert.deepEqual([evsDe(P, 'annonceTombee').map(x => x.tic), coupes(P), evsDe(P, 'refus').filter(x => x.e.org === CARMIN)], [[a + 200], [], []], `graine ${graine} : la cellule qui porte sa coupe morte, son raid ne coupe rien`);
  }
});
test('256 (a) : l\'Appel promis à une coupe annoncée n\'est plus libre : elle ne le donne à rien d\'autre avant qu\'elle parte', () => {
  const promis = m => { const l = m.organismes[2].etatJ2.telegraphes[0]; l.genre = G.coupeEtrangere; l.cible = 1; l.tEffet = 64; };
  assert.ok(appels(avec({ appelDeCoupe: 0 }), 1) > 0, 'rien d\'annoncé'); assert.equal(appels(avec({ appelDeCoupe: 0 }), 1, promis), 0, 'une coupe annoncée, un seul Appel : il est pris');
  const d = avec({ appelDeCoupe: 0 }); delete d.coupeAnnoncee; assert.ok(appels(d, 1, promis) > 0, 'là où ses coupes ne se parent pas, comme avant');
});

// ---------------------------------------------------------------- (3) la partie jugée
// (décision 267, lot T3-6 : la fin et le cran de départ ont changé depuis ; forme d'avant : « se rejoue dans le jeu livré », creerPartie(lire('carmin'), …))
test('263 (d) : la partie jugée 4901 se rejoue dans le lieu de ce jugement : mêmes annonces aux mêmes tics, même stock, mêmes colonies', () => {
  const R = JSON.parse(readFileSync(new URL('../docs/v2/s1/releves/t36-partie-4901.json', import.meta.url), 'utf8')), P = creerPartie(S1.avant267(lire('carmin')), { graine: R.graine });
  const annonces = []; let k = 0, tombees = 0, stock = null, n = null; evenements(P);
  const m = mondeDe(P);
  while (m.tic <= 5400) {
    for (; k < R.ordres.length && R.ordres[k][0] === m.tic; k++) { const c = { ...R.ordres[k][1] }; if (c.type === 'pioche') choisirCarte(P, { carte: c.carte }); else soumettreJoueur(P, c); }
    if (avancerPartie(P, 1) === 0) break;
    for (const e of evenements(P)) if (e.type === 'telegraphe' && e.org === 2 && e.genre === G.coupeEtrangere) annonces.push(e.tic); else if (e.type === 'annonceTombee') tombees++;
    if (m.tic === 5400 && stock === null) { stock = stockCompte(m, m.organismes[1], 1); n = [7, 8].map(c => populationColonie(m, c + 1)); }   // (l'examen)
  }
  const pres = (a, b) => Math.abs(a - b) < 0.001;
  assert.deepEqual(annonces, R.annonces); assert.ok(tombees > 0, 'il en a paré');
  assert.ok(pres(stock, R.stock), `${stock} P pour ${R.stock}`); assert.ok(n.every((v, a) => pres(v, R.colonies[a])), `colonies ${n} pour ${R.colonies}`);
  assert.equal(etatPartie(P).etat, 'gagne');
});

// ---------------------------------------------------------------- (4) le lieu d'avant
test('263 : avant263 rend le lieu d\'avant, à l\'octet ; les autres lieux passent tels quels', () => {
  const vieux = S1.avant263(lire('carmin'));
  assert.equal(createHash('sha256').update(JSON.stringify(vieux)).digest('hex').slice(0, 16), '27eeef12d3f7f181', 'le carmin.json de la réunion #30, clés dans l\'ordre');
  const d = lire('contact'); assert.equal(S1.avant263(d), d);
});

// ---------------------------------------------------------------- (5) les phrases
test('264 (e) : les phrases disent les nombres du lieu et l\'heure que l\'écran montre ; plus rien sur 100 P ni sur la ronde 4', () => {
  const { quantite, colonies, a } = CARMIN_LIVRE.objectif, dites = [...LIGNES_ACTE_II.filter(l => l.id.startsWith('carmin.')).map(l => l.texte), ...Object.values(LIGNES_ISSUE.carmin), POUR_GAGNER.carmin, ligneStockFin(12)];
  assert.deepEqual([quantite, colonies, a, CARMIN_LIVRE.fin], [75, 60, 5400, 5410]);   // (décision 267 b ; forme d'avant : 90 P)
  assert.ok(dites.length >= 12);
  for (const t of dites) { assert.doesNotMatch(t, /100 P|sur 100|ronde/, t); assert.ok(!/—|–/.test(t), t); }
  const debut = LIGNES_ACTE_II.find(l => l.id === 'carmin.debut').texte;
  for (const t of [debut, POUR_GAGNER.carmin]) for (const mot of [`${quantite} P`, `${colonies} P`, '2 colonies', '1:00', '[Piller]']) assert.ok(t.includes(mot), `« ${t} » dit ${mot}`);
  assert.ok(ligneStockFin(12).includes(`sur ${quantite}`)); assert.ok(LIGNES_ISSUE.carmin.objectif.includes(`${quantite} P`) && LIGNES_ISSUE.carmin.stockInsuffisant.includes(`${quantite} P`));
});
