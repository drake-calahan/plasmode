// Sprint S1, décision 162 du directeur (cahier du jalon 3, § 0.44) : la conduite d'une rivale. Donnée du lieu `conduite: 1`
// (Premier contact seul) ; absente ou 0, rien ne change.
// - (a) elle tient parole : l'Appel réservé à ce qu'elle a annoncé ne sert à rien d'autre ;
// - (b) elle ne se répète pas : ni étendue ni flair à 6 cellules ou moins d'une de ses épingles ;
// - (c) elle a faim avant d'être vide : ses vivres sont la réserve sous ses cellules ; un flocon qu'elle a presque fini
//   redevient une cible ; à 200 S ou moins, un flocon vaut ce qu'il contient ;
// - (d) le siège se compte au cœur : ce que mange un lambeau sans cœur ne la nourrit pas (partout où le siège vaut) ;
// - (f) une annonce refusée à son échéance publie `annonceTombee`.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-162.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { etapeContacts } from '../src/logique/contact.js';
import { installerLieu } from '../src/logique/lieux/regle.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { assiegee } from '../src/logique/traiter.js';
import { candidatsRivale, listeCandidats, vivres, deciderRivales } from '../src/logique/rivales/rivale.js';
import { GENRES_INTENTION as G } from '../src/logique/trame-format.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { lireLieu } from './aides/s1.mjs';

const OBJECTIF = { type: 'rivale', souche: 2, siege: 'sansBreche', breche: { x0: 28, y0: 1, x1: 28, y1: 2 } };

/** Azur (x 28..32, y 18..22), le joueur loin à l'ouest ; `flocons` : [x, y, rayon, S par cellule] ; `cache` : Azur n'en voit aucun. */
function scene({ conduite, flocons = [], cache = false } = {}) {
  const monde = creerMonde({ largeur: 120, hauteur: 60, graine: 1, notions: ['appel', 'coupe', 'morsure'] });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  const joueur = creerCorps(monde, { nom: 'joueur', joueur: true }), azur = creerCorps(monde, { nom: 'azur' }), L = monde.L;
  azur.etatJ2.souche = 2; azur.etatJ2.rivale = true;
  if (!cache) for (let i = 0; i < monde.N; i++) azur.revele[i] = 1;
  for (const [x, y, rayon, quantite] of flocons) poserGisement(monde, { k: 0, x, y, rayon, quantite, richesse: 1.5 });
  for (let y = 18; y <= 22; y++) for (let x = 28; x <= 32; x++) naitre(monde, azur, y * L + x, 1);
  for (let y = 18; y <= 22; y++) for (let x = 4; x <= 8; x++) naitre(monde, joueur, y * L + x, 1);
  placerCoeur(monde, azur, 20 * L + 30); placerCoeur(monde, joueur, 20 * L + 6);
  installerLieu(monde, { nom: 'contact', fin: 7200, objectif: OBJECTIF });
  if (conduite !== undefined) monde.etatJ2.lieu.conduite = conduite;
  monde.tic = 9; composerCorps(monde); monde.tic = 4;
  return { monde, joueur, azur, L, ix: (x, y) => y * L + x };
}
const lire = s => { const n = candidatsRivale(s.monde, s.azur.id); return listeCandidats(s.monde).slice(0, n).map(c => ({ genre: c.genre, cible: c.cible, x: c.x, y: c.y, U: c.U, prix: c.prix })); };
const appels = L => L.filter(c => [G.appelGisement, G.appelEtendue, G.appelFlair].includes(c.genre));
const annoncer = (s, x0, y0, x1, y1, tEffet = 64) => Object.assign(s.azur.etatJ2.telegraphes[0], { genre: G.coupeEtrangere, x: x0, y: y0, x1, y1, cible: 1, tEffet, acte: 0 });
const poserEpingle = (s, x, y) => s.azur.etat.intentions.push({ n: 900 + s.azur.etat.intentions.length, x, y, i: s.ix(x, y), type: 'etendue', t0: 0, w0: 1, w: 1 });

test('162 (a) : l\'Appel de la coupe annoncée est réservé — un seul Appel libre et une annonce en attente : aucun Appel, aucune Morsure ; sans la donnée, elle le dépense', () => {
  const flocons = [[42, 20, 2, 600]], libre = s => { const J = s.azur.etat.jetons; for (let a = 0; a < J.length; a++) J[a].etat = a === 0 ? 0 : 1; };
  const compte = conduite => { const s = scene({ conduite, flocons }); libre(s); annoncer(s, 10, 18, 10, 22); return appels(lire(s)).length; };
  assert.ok(compte(undefined) > 0, 'la règle d\'avant : l\'Appel part ailleurs, l\'annonce sera refusée');
  assert.ok(compte(0) > 0, '0 : comme sans donnée');
  assert.equal(compte(1), 0);
  // sans annonce, l'Appel libre sert
  const s = scene({ conduite: 1, flocons }); libre(s);
  assert.ok(appels(lire(s)).length > 0);
});

test('162 (b) : elle ne se répète pas — une étendue ou un flair à 6 cellules ou moins d\'une de ses épingles n\'est plus un candidat ; plus loin, si', () => {
  const sans = appels(lire(scene({ conduite: 1 }))), s = scene({ conduite: 1 });
  assert.ok(sans.length >= 2);
  const c = sans[0]; poserEpingle(s, c.x, c.y);
  const avec = appels(lire(s));
  assert.ok(sans.some(q => (q.x - c.x) ** 2 + (q.y - c.y) ** 2 <= 36), 'le témoin : sans épingle, des candidats voisins');
  assert.ok(avec.every(q => (q.x - c.x) ** 2 + (q.y - c.y) ** 2 > 36), JSON.stringify(avec));
  const a = scene({}); poserEpingle(a, c.x, c.y);
  assert.ok(appels(lire(a)).some(q => (q.x - c.x) ** 2 + (q.y - c.y) ** 2 <= 36), 'sans la donnée : la règle d\'avant');
  // le flair : la tache d'un flocon caché, une épingle dessus ; puis une épingle à plus de 6 cellules
  const flair = (conduite, dx) => {
    const f = scene({ conduite, flocons: [[60, 40, 2, 600]], cache: true }), t = appels(lire(f)).find(q => q.genre === G.appelFlair);
    assert.ok(t, 'le témoin : le flocon caché se flaire');
    poserEpingle(f, t.x + dx, t.y);
    return appels(lire(f)).filter(q => q.genre === G.appelFlair).length;
  };
  assert.deepEqual([flair(1, 0), flair(1, 6), flair(1, 7), flair(undefined, 0)], [0, 0, 1, 1]);
});

test('162 (c) : ses vivres sont la réserve sous ses cellules — un flocon où elle n\'a plus que 100 S redevient une cible, sur sa cellule pleine la plus proche du centre', () => {
  const s = scene({ conduite: 1, flocons: [[33, 20, 2, 100]] }), { monde, azur, ix } = s;   // 13 cellules, 100 S chacune
  const dessous = [], dehors = [];
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 1) (monde.proprio[i] === azur.id ? dessous : dehors).push(i);
  assert.ok(dessous.length >= 2 && dehors.length >= 2, `${dessous.length} et ${dehors.length}`);
  const somme = () => dessous.reduce((t, i) => t + monde.reserve[0][i], 0);
  assert.ok(Math.abs(vivres(monde, azur) - somme()) < 1e-9, 'ce qui est sous elle, pas ce que le flocon contient');
  const cible = () => lire(s).filter(c => c.genre === G.appelGisement);
  assert.equal(cible().length, 0, 'plein sous elle : elle y mange, rien à appeler');
  for (const i of dessous) monde.reserve[0][i] = 100 / dessous.length;
  const l = cible();
  assert.equal(l.length, 1, 'à 100 S : une cible');
  assert.equal(l[0].cible, 1);
  const i = ix(l[0].x, l[0].y);
  assert.ok(monde.proprio[i] !== azur.id && monde.reserve[0][i] > 0, 'une cellule pleine, hors de son corps');
  const d = j => ((j % s.L) - 33) ** 2 + (((j - j % s.L) / s.L) - 20) ** 2;
  assert.equal(d(i), Math.min(...dehors.map(d)), 'la plus proche du centre');
  for (const j of dehors) monde.reserve[0][j] = 0;
  assert.equal(cible().length, 0, 'plus rien autour : plus de cible');
  // sans la donnée : elle touche ce flocon, il n'est pas une cible
  const a = scene({ flocons: [[33, 20, 2, 100]] });
  for (const j of dessous) a.monde.reserve[0][j] = 1;
  assert.equal(lire(a).filter(c => c.genre === G.appelGisement).length, 0);
});

test('162 (c) : à 200 S de vivres ou moins, un flocon vu vaut tout ce qu\'il contient, un flocon flairé la valeur de sa classe, moins le prix ; au-dessus, l\'estimation d\'avant', () => {
  const loin = [80, 20, 1, 140], fin = quantite => [30, 20, 1, quantite / 5];   // (5 cellules chacun ; 700 S au loin)
  const U = (conduite, quantite, options = {}) => lire(scene({ conduite, flocons: [fin(quantite), loin], ...options })).find(c => c.genre === (options.cache ? G.appelFlair : G.appelGisement) && c.cible === 2);
  const faim = U(1, 200), repue = U(1, 205), avant = U(undefined, 200);
  assert.ok(Math.abs(faim.U - (700 - faim.prix)) < 1e-6, `${faim.U} pour 700 − ${faim.prix}`);
  assert.ok(faim.U > 0 && avant.U < 0, 'le témoin : à 47 cellules, la règle d\'avant n\'y va jamais');
  assert.equal(repue.U, avant.U, 'au-dessus de 200 S : l\'estimation d\'avant');
  const flair = U(1, 200, { cache: true }), flairAvant = U(undefined, 200, { cache: true });
  assert.ok(Math.abs(flair.U - (600 - flair.prix)) < 1e-6, `tache moyenne : ${flair.U} pour 600 − ${flair.prix}`);
  assert.ok(flairAvant.U < flair.U);
});

test('164 (c) : coupée de plus de la moitié de ses vivres, elle va au flocon suivant même au-dessus de 200 S ; servie, l\'estimation d\'avant ; sans « conduite », rien', () => {
  const loin = [80, 20, 1, 140], U = (conduite, bas) => { const s = scene({ conduite, flocons: [[30, 20, 1, 100], loin] }); s.azur.etatJ2.faimCoupe.bas = bas; return [vivres(s.monde, s.azur), lire(s).find(c => c.genre === G.appelGisement && c.cible === 2)]; };
  const [v, coupee] = U(1, 300), [, servie] = U(1, -1), [, avant] = U(undefined, 300);
  assert.equal(v, 500, 'ses vivres : bien plus que les 200 S de la faim');
  assert.ok(Math.abs(coupee.U - (700 - coupee.prix)) < 1e-6, `${coupee.U} pour 700 − ${coupee.prix}`);
  assert.ok(servie.U < 0, 'le témoin : sans coupe, elle n\'y va pas'); assert.equal(avant.U, servie.U);
});

test('162 (d) : le siège se compte au cœur — un lambeau sans cœur sur un flocon plein ne la nourrit plus ; le corps du cœur, si ; et la merci vient en six pas', () => {
  const s = scene({ conduite: 1, flocons: [[46, 20, 1, 500]] }), { monde, azur, ix } = s;
  assert.equal(assiegee(monde, azur), true, 'aucune cellule sur un flocon');
  // un bras de x 33 à 46, jusqu'au flocon : elle mange
  for (let x = 33; x <= 46; x++) naitre(monde, azur, ix(x, 20), 1);
  monde.tic = 19; composerCorps(monde);
  assert.equal(assiegee(monde, azur), false);
  assert.equal(assiegee(monde, azur, null, azur.etat.coeurs[0].cellule), false);
  // le bras tranché en x 38 : le bout mange encore, le cœur non
  monde.tic = 29;
  const i = ix(38, 20), k = Array.from(azur.liste.slice(0, azur.n)).indexOf(i);
  assert.ok(k >= 0); monde.proprio[i] = 0; azur.liste[k] = azur.liste[azur.n - 1]; azur.n--;
  composerCorps(monde);
  assert.notEqual(monde.corps[ix(46, 20)], monde.corps[ix(30, 20)], 'deux corps');
  assert.equal(assiegee(monde, azur), true, 'avant : false, le lambeau suffisait');
  // l'estimateur de l'expert ne compte que ce qu'il voit
  const revele = new Uint8Array(monde.N); assert.equal(assiegee(monde, azur, revele), true);
  for (let p = 0; p < 6; p++) { monde.tic = 31 + 10 * p; s.joueur.livre.fill(0); azur.livre.fill(0); etapeContacts(monde); }
  assert.deepEqual(monde.evenements.filter(e => e.type === 'coeurAMerci').map(e => [e.tic, e.org, e.attaquant]), [[81, 2, 1]]);
});

test('162 (d), second amendement : sans la donnée `conduite`, le siège se compte comme avant, sur toutes ses cellules — le lambeau la nourrit, rien ne devient une merci', () => {
  for (const conduite of [undefined, 0]) {
    const s = scene({ conduite, flocons: [[46, 20, 1, 500]] }), { monde, azur, ix } = s;
    for (let x = 45; x <= 47; x++) naitre(monde, azur, ix(x, 20), 1);
    monde.tic = 19; composerCorps(monde);
    assert.notEqual(monde.corps[ix(46, 20)], monde.corps[ix(30, 20)], 'deux corps');
    assert.equal(assiegee(monde, azur), false, `conduite ${conduite} : le lambeau suffit`);
    assert.equal(assiegee(monde, azur, null, azur.etat.coeurs[0].cellule), false, 'même demandé à son cœur');
    for (let p = 0; p < 8; p++) { monde.tic = 31 + 10 * p; s.joueur.livre.fill(0); azur.livre.fill(0); etapeContacts(monde); }
    assert.deepEqual(monde.evenements.filter(e => e.type === 'coeurAMerci'), []);
    monde.etatJ2.lieu.conduite = 1; assert.equal(assiegee(monde, azur), true, 'avec elle : seul le corps du cœur compte');
  }
});

test('162 (f) : une annonce refusée à son échéance publie annonceTombee { org, x, y, genre } ; faite, elle ne le publie pas ; sans la donnée, rien', () => {
  const jouer = (conduite, x0) => {
    const s = scene({ conduite, flocons: [[30, 20, 1, 900]] }); s.monde.tic = 60;
    annoncer(s, x0, 18, x0, 22, 60);
    s.monde.evenements.length = 0; deciderRivales(s.monde);
    return s.monde.evenements.filter(e => e.type === 'annonceTombee').map(e => [e.tic, e.org, e.x, e.y, e.genre]);
  };
  assert.deepEqual(jouer(1, 6), [[60, 2, 6, 18, G.coupeEtrangere]], 'loin de son territoire : refusée, et dite');
  assert.deepEqual(jouer(undefined, 6), []);
  assert.deepEqual(jouer(1, 27), [], 'à sa portée : faite');
});

test('162 : le chargeur lit `conduite` (0 ou 1) et refuse le reste en le nommant ; Premier contact la porte, les autres lieux non ; sansS1 l\'ôte', () => {
  const d = lireLieu('contact');
  assert.equal(d.conduite, 1);
  for (const lieu of ['eveil', 'detour', 'lampe', 'dedale', 'carmin']) assert.equal(lireLieu(lieu).conduite, undefined, lieu);
  for (const conduite of [0, 1]) assert.equal(verifierLieu({ ...d, conduite }), true);
  for (const conduite of [2, -1, '1', true, null]) assert.throws(() => verifierLieu({ ...d, conduite }), /conduite/, String(conduite));
  const e = lireLieu('eveil'); e.conduite = 1;
  assert.throws(() => verifierLieu(e), /conduite/, 'sans rivale : refusée');
  assert.equal(chargerLieu(d, { graine: 1 }).etatJ2.lieu.conduite, 1);
  const { conduite, ...reste } = d;
  assert.equal(chargerLieu(reste, { graine: 1 }).etatJ2.lieu.conduite, undefined, 'posée seulement si le lieu la donne');
  assert.equal(sansS1(d).conduite, undefined);
});
