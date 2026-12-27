// Décision 244 du J3 (cahier, § 0.126), lot T2b-16 : les mots que trois lecteurs sur quatre n'ont pas compris, ou ont lus à l'envers.
//   « Coupe d'Azur dans 3 s » se lisait dans les deux sens : c'est elle qui agit, elle est le sujet, et tu es l'objet : « Azur te coupe dans 3 s », de même pour sa Morsure, partout.
//   « Un flocon retrouvé » (par qui ?) : « Son cœur mange de nouveau » s'il ne mangeait plus rien, « Son cœur a un flocon de plus » sinon.
//   « 1 corps délié » : « 1 bras coupé », le mot de la croix. Un seul mot pour une seule chose.
//   « Humeur − 10 envers toi · au plus + 5 » : à l'acte I, la seule chose qu'elle change, et seulement quand elle la change.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A1 from '../src/interface/textes/acte1.js';
import * as S from '../src/interface/textes/signes.js';
import * as R from '../src/interface/textes/ressenti.js';
import * as EV from '../src/interface/textes/eveil.js';
import { feuilleRivaleActe2, ICONES } from '../src/interface/textes/acte2.js';
import { perteCoupe } from '../src/interface/textes/gain.js';
import { creerSuiviVivres, suivreVivres, vivresAuPanneau } from '../src/interface/vivres-azur.js';
import * as F from '../src/interface/lecteur-trame.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { lire, pageDe, CORPS, AZUR } from './aides/signes-206.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { versEcran } from '../src/interface/camera.js';
import { feuilleDe } from '../src/interface/hud.js';
import { vueRivale, TOUTES } from './aides/rivale-acte2.mjs';

const G = F.GENRES_INTENTION, net = t => (typeof t === 'string' ? t.replaceAll('\u00a0', ' ').replaceAll('’', '\'') : t);
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };

test('244 : sa coupe et sa Morsure disent qui agit, et contre qui ; contre une autre rivale, elles ne disent pas « te »', () => {
  // formes d'avant : « Coupe d'Azur dans 3 s », « Morsure d'Azur dans 3 s »
  assert.deepEqual([1, -1].map(c => net(A1.epingleDans(G.coupeEtrangere, 2, 30, c))), ['Azur te coupe dans 3 s', 'Azur te coupe dans 3 s'], 'une cible négative : une de ses cellules la porte (215 d)');
  assert.equal(net(A1.epingleDans(G.coupeEtrangere, 2, 30)), 'Azur te coupe dans 3 s'); assert.equal(net(A1.epingleDans(G.morsure, 3, 41, 1)), 'Carmin te mord dans 5 s');
  assert.deepEqual([G.coupeEtrangere, G.morsure].map(g => [3, -3].map(c => net(A1.epingleDans(g, 2, 30, c)))), [['Azur coupe une autre rivale dans 3 s', 'Azur coupe une autre rivale dans 3 s'], ['Azur mord une autre rivale dans 3 s', 'Azur mord une autre rivale dans 3 s']]);
  assert.equal(net(A1.epingleDans(G.poussee, 2, 30)), 'Poussée d\'Azur dans 3 s', 'le reste ne vise personne'); assert.equal(net(A1.epingleDans(G.sort, 2, 30, -1)), 'Azur va épargner ton cœur dans 3 s');
  for (const g of [G.coupeEtrangere, G.morsure]) for (const c of [1, 3]) conforme(A1.epingleDans(g, 2, 30, c));
});
test('244 : sur la carte, « Azur te coupe dans 3 s », ou « Te coupe dans 3 s » à l\'étroit ; à la souris, la même phrase, puis la parade', () => {
  assert.equal(net(S.motCoupeCourt(3)), 'Te coupe dans 3 s'); assert.equal(net(S.motCoupe(2, 6)), 'Azur te coupe dans 6 s'); assert.equal(S.motCoupe(2, 6), S.motCoupe(2, 6));
  const v = lire([], { tic: 300, taches: [], gisements: [], j2: { intentionsAutres: [[2, G.coupeEtrangere, 40, 80, 1, 330], [2, G.morsure, 66, 49, 1, 355]] } }), q = pageDe(v), p = versEcran(q.camera, 40.5, 80.5), m = versEcran(q.camera, 66.5, 49.5);
  assert.deepEqual(q.signes.pose.filter(o => o.texte !== null).map(o => net(o.texte)), ['Azur te coupe dans 3 s']);
  assert.match(net(q.signes.phraseSous(p.x, p.y)), /^Azur te coupe dans 3 s\. /); assert.match(net(q.signes.phraseSous(m.x, m.y)), /^Azur te mord dans 6 s\. /);
});
test('244 : la coupe d\'une rivale contre une autre ne se dit pas « te coupe » : ce n\'est pas toi qu\'elle attend, et elle n\'a pas de signe', () => {
  const v = lire([], { tic: 300, taches: [], gisements: [], j2: { intentionsAutres: [[2, G.coupeEtrangere, 40, 80, 3, 330]] } }), q = pageDe(v);
  assert.deepEqual(q.signes.pose.filter(o => o.genre === 'coupeAzur'), []);
});
test('244 : les phrases sœurs, en bas, au carnet, à la feuille et au gain, disent aussi qui coupe qui', () => {
  const LOIN = F.RAISONS.horsTerritoire;
  assert.equal(net(R.ligneParade(LOIN, 2)), 'Azur te coupe : trop loin pour ta Lame.');               // avant : « Coupe d'Azur : trop loin pour ta Lame. »
  // avant : « Coupe d'Azur parée : elle n'a rien tranché. »
  assert.deepEqual([G.coupeEtrangere, G.morsure, G.poussee].map(g => net(R.ligneParee(g, R.annonceTombee(g, 2, 'paree'), 'paree'))), ['Tu as paré Azur : elle n\'a rien tranché.', 'Tu as paré Azur : elle n\'a rien mordu.', 'Tu as paré Azur : elle n\'a pas poussé.']);
  assert.match(net(R.ligneRupture(3)), /^Rompu ici : une rivale t'a coupé\. /);                       // avant : « Rompu ici : coupe d'une rivale. »
  assert.match(net(R.ligneBoucle(3)), / \(une rivale t'a coupé\)\. /);
  assert.deepEqual([perteCoupe(2), perteCoupe(0)].map(net), ['coupé par Azur', 'coupé par une rivale']); // avant : « coupe d'Azur » ; « pris par Azur » est à côté
  const f = A1.feuilleEpingleRivale({ souche: 2, genre: G.coupeEtrangere, x: 62, y: 52, decompte: 28, cible: -1 }); assert.deepEqual(f.vu.map(net), ['Azur te coupe · cible (62, 52)', 'effet dans 3 s']);
  assert.equal(net(A1.feuilleEpingleRivale({ souche: 2, genre: G.morsure, x: 6, y: 5, decompte: 28, cible: 1 }).vu[0]), 'Azur te mord · cible (6, 5)');
  assert.equal(net(A1.feuilleEpingleRivale({ souche: 2, genre: 2, x: 6, y: 5 }).vu[0]), 'Appel d\'Azur · cible (6, 5)', 'un Appel ne vise personne');
  assert.equal(net(A1.feuilleEpingleRivale({ souche: 2, genre: G.morsure, x: 6, y: 5 }).vu[0]), 'Morsure d\'Azur · cible (6, 5)', 'posée, elle ne mord pas encore : aucune date, et la trame ne dit pas qui');
  // la vraie feuille lit qui est visé dans la trame
  for (const [cible, dit] of [[1, 'Azur te coupe · cible (40, 80)'], [3, 'Azur coupe une autre rivale · cible (40, 80)']]) {
    const v = lire([], { tic: 300, taches: [], gisements: [], j2: { ...codeAzur(CORPS.length, AZUR.length), intentionsAutres: [[2, G.coupeEtrangere, 40, 80, cible, 330]] } }); assert.equal(net(feuilleDe(v, { genre: 'epingleRivale', org: 2, rang: 0, x: 40, y: 80 }, { notions: TOUTES }).vu[0]), dit);
  }
  for (const t of [R.ligneParade(LOIN, 2), R.annonceTombee(G.coupeEtrangere, 2, 'paree'), R.ligneRupture(3), perteCoupe(2), f.vu[0]]) conforme(t);
});

const A = 0b0010, B = 0b0100;
/** La condition du panneau après chacune de ces trames : `[tic, ce qu'il reste, ses flocons]`. */
const dites = trames => { const s = creerSuiviVivres(); return trames.map(([tic, reste, flocons]) => { const p = { condition: '' }, v = lire([], { tic, taches: [], gisements: [], s1: { vivres: [80, 40, reste, flocons, 0, 0] }, j2: { voies: [0, 6, 47, 0] } }); suivreVivres(v, s); vivresAuPanneau(v, s, p); return net(p.condition); }); };
test('244 : « Son cœur mange de nouveau » quand il ne mangeait plus rien ; « Son cœur a un flocon de plus » s\'il mangeait déjà ailleurs, qu\'il ait déjà eu ce flocon ou non', () => {
  // formes d'avant : « Un flocon retrouvé : encore 57 S », « Un flocon de plus : encore 57 S » ; (refondu, décision 253 d) puis « … : encore 57 S » au lieu du compte
  const SEUL = 'Prive-la de flocons, 6 s de suite. Son cœur mange sur un seul flocon.';
  assert.deepEqual(dites([[300, 90, A], [310, 0, 0], [320, 57, A]]), [SEUL, '', 'Son cœur mange de nouveau'], 'le même flocon, retrouvé');
  assert.deepEqual(dites([[300, 90, A], [310, 0, 0], [320, 57, B]]).at(-1), 'Son cœur mange de nouveau', 'un autre flocon, après avoir eu faim');
  assert.deepEqual(dites([[300, 90, A], [310, 157, A | B]]).at(-1), 'Son cœur a un flocon de plus : 2 en tout');
  // (253 d) perdu pour de bon : après 3 s ; un flocon qui clignote n'est pas « de plus ». Forme d'avant : retrouvé une seconde après
  assert.deepEqual(dites([[300, 157, A | B], [310, 90, A], [340, 90, A], [350, 157, A | B]]).at(-1), 'Son cœur a un flocon de plus : 2 en tout', 'il mangeait déjà : « de nouveau » serait faux');
  for (const t of [A1.FLOCON_DE_PLUS(5), A1.MANGE_DE_NOUVEAU]) { conforme(t); assert.ok(t.length <= 45, `${t} : ${t.length} signes`); }
});

test('244 : « bras coupé », le mot de la croix, à la puce, à la plaque, à la bulle, aux refus et aux réglages ; « délié » ne s\'écrit plus à l\'acte I', () => {
  // formes d'avant : « 1 corps délié · −9 S par pouls », « Délié : 2 corps déliés, −9 S », « Délié, −9 S », « 2 déliés, −9 S »
  assert.deepEqual([EV.delieEtat(1, -9), EV.delieEtat(2, -9)].map(net), ['1 bras coupé · −9 S par pouls', '2 bras coupés · −9 S par pouls']);
  assert.deepEqual([EV.delie(1, -9), EV.delie(2, -9), EV.delie(1, -0.2)].map(net), ['1 bras coupé, −9 S', '2 bras coupés, −9 S', '1 bras coupé, ± 0 S']);
  assert.deepEqual([EV.deliePortrait(1, -9), EV.deliePortrait(3, -9)].map(net), ['1 coupé, −9 S', '3 coupés, −9 S'], 'deux lignes de neuf signes : « Bras coupé » n\'y tient pas');
  assert.deepEqual([EV.deliePortrait(1, 0), EV.deliePortrait(2, -14)], ['1 coupé, ±\u00a00\u00a0S', '2 coupés, −14\u00a0S'], 'vu à 390 : « 1 coupé, ± », puis « 0 S » à la ligne ; sa perte ne se coupe pas en deux');
  assert.match(net(A1.BULLES_TEXTES.delie.texte(-9)), /^Bras coupé : cette part de ton corps n'est plus reliée au cœur\. /);
  assert.equal(net(A1.BULLES_TEXTES.pont.texte()), 'Pont : un chemin seul entre deux parts de ton corps. Coupé, ce qui est derrière n\'est plus relié à ton cœur.');
  assert.equal(net(R.MORSURE_DELIEE), 'Ce bout est coupé de ton cœur. Recouds-le d\'abord.'); assert.equal(net(A1.EFFETS_CRANS[0]), 'un chemin seul, fragile'); assert.equal(ICONES.delies, 'Bras coupés');
  // aucun texte de l'écran ne le garde : les chaînes de ces fichiers, sans leurs commentaires
  for (const nom of ['acte1', 'acte2', 'eveil', 'ressenti', 'gain', 'parades', 'signes', 'fins', 'structures', 'ordres', 'campagne']) {
    const texte = readFileSync(new URL(`../src/interface/textes/${nom}.js`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.replace(/\s\/\/ .*$|^\/\/.*$/, '')).join('\n');
    assert.deepEqual(texte.match(/[^\n]{0,30}[Dd]élié[^\n]{0,20}/g), null, nom);
  }
});

test('244 : à l\'acte I, l\'Humeur ne se dit que là où elle change une décision : à − 5 et moins, elle vise au plus près de ton cœur, quand elle le voit', () => {
  const vu = h => A1.feuilleRivale({ souche: 2, cellules: 32, humeur: h, u1: true }), VEUT = 'Azur t\'en veut : quand elle voit ton cœur, elle mord et coupe au plus près de lui.';
  // forme d'avant : « Humeur − 10 envers toi · au plus + 5 », à toute Humeur
  for (const h of [-10, -5]) { assert.deepEqual(vu(h).vu.map(net), ['Azur · 32 cellules vues']); assert.ok(vu(h).pourquoi.map(net).includes(VEUT), `Humeur ${h}`); }
  for (const h of [-4, 0, 4, 10]) { assert.deepEqual(vu(h).vu.map(net), ['Azur · 32 cellules vues']); assert.ok(!vu(h).pourquoi.some(t => /en veut/.test(t)), `Humeur ${h}`); }
  // sa rancune ne se dit pas deux fois : la pulsion qui l'emporte dirait aussi « t'en veut »
  const p = [0, 0, 0, 5, 0]; assert.deepEqual(A1.feuilleRivale({ souche: 2, humeur: -8, pulsions: p, u1: true }).pourquoi.filter(t => /en veut/.test(t)).map(net), [VEUT]); assert.deepEqual(A1.feuilleRivale({ souche: 2, humeur: -2, pulsions: p, u1: true }).pourquoi.map(net), ['Azur t\'en veut (rancunière).']);
  conforme(VEUT);
});
test('244 : le seuil de l\'écran est celui de la règle, pour ses morsures et pour ses coupes', () => {
  const regle = [...readFileSync(new URL('../src/logique/rivales/rivale.js', import.meta.url), 'utf8').matchAll(/m = H <= (-?\d+) \? MORSURES_COEUR/g)].map(m => +m[1]);
  assert.deepEqual(regle, [A1.RANCUNE, A1.RANCUNE]);
});
test('244 : ni son nom à la lentille, ni la souris sur elle ne portent un chiffre d\'Humeur', () => {
  // formes d'avant : « Azur · Humeur − 3 », « Cœur d'Azur · Humeur − 3 », « Cœur d'Azur. Humeur − 3 envers toi. »
  assert.equal(net(S.phraseAzur(2, true)), 'Cœur d\'Azur.'); assert.equal(net(S.phraseAzur(2, false)), 'Azur.'); assert.equal(net(S.phraseAzur(2, false, 12)), 'Cœur d\'Azur. Vu ici il y a 12 s.');
  assert.equal(A1.etiquetteAzur, undefined); assert.equal(A1.etiquetteCoeurAzur, undefined);
});
test('244 : [Épargner] ne promet « Elle ne t\'en veut plus » que si elle t\'en voulait, et que la règle la remonte au-dessus de − 5', () => {
  const carte = h => net(A1.feuilleTraiterCartes({ souche: 2, reste: 180, cellules: 32, tresor: 15, humeur: h }).effets.epargner);
  // forme d'avant : « Son Humeur passe de − 10 à + 3 : plus haute, plus elle te ménage. Tes Morsures sont levées ; elle reviendra. »
  for (let h = -10; h <= 10; h++) {
    const apres = Math.min(10, Math.max(h + 3, 3)); assert.ok(apres > A1.RANCUNE);
    assert.equal(/^Elle ne t'en veut plus/.test(carte(h)), h <= A1.RANCUNE, `Humeur ${h}`); assert.match(carte(h), /Tes Morsures sont levées ; elle reviendra\.$/); assert.doesNotMatch(carte(h), /Humeur/);
  }
  assert.equal(carte(-10), 'Elle ne t\'en veut plus : elle épargnera ton cœur plus volontiers. Tes Morsures sont levées ; elle reviendra.');
  assert.equal(carte(-2), 'Elle épargnera ton cœur plus volontiers. Tes Morsures sont levées ; elle reviendra.');
  assert.deepEqual(A1.feuilleTraiterCartes({ souche: 2, reste: 180, cellules: 32, tresor: 15, humeur: -10 }).vu.map(net), ['Azur : 32 cellules vues · Trésor 15 S']);
  for (const h of [-10, 0]) conforme(carte(h));
});
test('244 : l\'aperçu d\'un acte dit ce que l\'Humeur change, quand elle passe le seuil ; à l\'acte II, son chiffre reste, le Troc et le Pacte le demandent', () => {
  assert.equal(net(A1.rancuneApres(2, -3, -3)), 'Azur t\'en voudra'); assert.equal(A1.rancuneApres(2, 0, -3), ''); assert.equal(A1.rancuneApres(2, -6, -3), '', 'elle t\'en veut déjà');
  assert.equal(net(A1.rancuneApres(2, -10, 13)), 'Azur ne t\'en veut plus'); assert.equal(A1.rancuneApres(2, -4, 7), '');
  assert.equal(net(R.consequencesFantome({ rancune: 'Azur t\'en voudra' })), 'Azur t\'en voudra'); assert.equal(net(R.consequencesFantome({ humeur: -3 })), 'Humeur − 3');
  // la vraie feuille Traiter, à l'acte II : son chiffre d'avant et d'après
  const t = feuilleDe(vueRivale(), { genre: 'traiter', org: 2 }, { notions: TOUTES, actes: ['devorer', 'epargner'], u1: true }); assert.match(net(t.vu[0]), / · Humeur \+ 3$/); assert.match(net(t.decisions.find(d => d.nom === 'epargner').apercu), /^Son Humeur passe de \+ 3 à \+ 6 : /);
  const f = feuilleRivaleActe2({ souche: 3, cellules: 32, humeur: -3 }, { pacteFin: -1, pacteRompuFin: -1, frontCommun: { actif: false, seuil: 0, part: 0 }, besoins: [], propose: null }); assert.match(net(f.vu.join(' ')), /Humeur − 3/);
});
