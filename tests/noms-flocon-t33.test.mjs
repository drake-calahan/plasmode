// Un flocon garde son nom (décision 245 b du J3 ; lot T3-3, point 4). Un joueur neuf a lu le même flocon « de droite », « du haut », puis « du haut à droite » : sa direction se prenait depuis ton cœur, qui
// marche, et parmi les seuls flocons révélés, qui se révèlent. Elle se prend depuis le milieu de la boîte, parmi tous les flocons du lieu. Et la flèche « Sortie » ne bouge pas pendant un aperçu (242 c).
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t33.mjs, série N.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerGain } from '../src/interface/gain.js';
import { nomFlocon, ligneCause, phraseCause, FAMILLES } from '../src/interface/textes/gain.js';
import { classeDe } from '../src/interface/textes/eveil.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { avancerPartie, creerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerReperes } from '../src/interface/reperes.js';
import { creerCamera, redimensionner, poserBoite, deplacer, versEcran } from '../src/interface/camera.js';
import { disposition, zoneFantome } from '../src/interface/hud.js';
import * as F from '../src/interface/lecteur-trame.js';
import { relever } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
/** La dernière trame d'une partie, copiée. */
function derniereTrame(P) { let v = null; for (let q = prendreTrame(P); q; q = prendreTrame(P)) { v = F.creerLecteur().lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); } return v; }
const lireLieu = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const LIEUX = ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale'];
/** Une vue où ton cœur est en (x, y) et où les flocons `vus` (numéros) sont révélés. */
function vueDe(lieu, [x, y], vus) {
  const G = new Float32Array(F.GI_LIGNES * F.GI_LARGEUR).fill(F.VIDE), C = new Float32Array(F.CO_LIGNES * F.CO_LARGEUR).fill(-1); C[F.CO_X] = x; C[F.CO_Y] = y;
  vus.forEach((n, r) => { const g = lieu.gisements.find(q => q.numero === n); G.set([n, g.x, g.y, 100, 13 * (g.parCellule ?? 0), 0, 2], r * F.GI_LARGEUR); });
  return { W: lieu.largeur, H: lieu.hauteur, gisements: G, coeurs: C };
}

test('245 (b) : chaque flocon a un nom à lui dans son lieu, celui de sa place dans la boîte ; deux flocons du même côté se disent « de gauche » et « tout à gauche »', () => {
  const noms = Object.fromEntries(LIEUX.map(nom => { const L = lireLieu(nom), g = creerGain(ecranDuLieu(L)), v = vueDe(L, [L.depart.x, L.depart.y], []); return [nom, L.gisements.map(q => nomFlocon(g.nom(v, q.numero)).replace('flocon ', ''))]; }));
  // (réuni avec T2b-19, décision 249 c, 8) celui du départ se nomme par sa place, comme les autres. Forme d'avant : « de départ » partout
  // (T2b-2, au directeur) à dix cases au plus du centre de la boîte, en largeur et en hauteur : « du milieu ». Formes d'avant : « de départ » à L'éveil et au Dédale, où aucun côté ne le montrait
  // (décision 258 b) une colonie se dit « colonie », et se nomme parmi les colonies. Forme d'avant : « flocon tout en haut à gauche », « flocon du bas »
  assert.deepEqual(noms, {
    eveil: ['du milieu', 'de droite', 'du haut', 'riche', 'du bas à gauche'],
    detour: ['du haut', 'du haut à gauche', 'du haut à droite', 'riche', 'de gauche', 'de droite'],
    // (réuni avec T2b-2, décision 253 a) celui du centre n'a plus que 312 S : il n'est plus riche. Formes d'avant : « riche », puis « de gauche », que le joueur confondait avec « tout à gauche », celui du départ
    contact: ['de gauche', 'du haut à gauche', 'du milieu', 'de droite', 'du haut', 'du bas'],
    lampe: ['du haut', 'du haut à gauche', 'de droite', 'du bas', 'de gauche', 'du haut à droite', 'du bas à gauche'],
    // (refondu, lot T3-6, décision 256 : trois autres flocons y portent 1 105 S, celui du centre n'est plus le seul riche. Forme d'avant : « riche »)
    carmin: ['de gauche', 'du haut à gauche', 'du bas à gauche', 'du milieu', 'de droite', 'du haut à droite', 'du bas à droite', 'colonie de gauche', 'colonie du bas'],
    dedale: ['du milieu', 'de droite', 'de gauche', 'riche', 'tout en haut', 'du bas', 'tout à gauche', 'du bas à gauche', 'du haut à gauche', 'du haut'],
  });
  for (const nom of LIEUX) assert.equal(new Set(noms[nom]).size, noms[nom].length, `${nom} : deux flocons, deux noms`);
});

test('245 (b) : « du milieu », à dix cases au plus du centre en largeur et en hauteur, un seul par lieu ; il ne compte plus pour le côté des autres', () => {
  const nom = (flocons, n = 0) => nomFlocon(creerGain({ flocons: flocons.map(([dx, dy, riche = false], numero) => ({ numero, x: 57 + dx, y: 57 + dy, riche, depart: false })) }).nom(vueDe({ largeur: 114, hauteur: 114, gisements: [] }, [5, 5], []), n)), LOIN = [30, 30];
  for (const d of [[0, 0], [-10, 0], [10, 10], [-10, 10], [3, -10]]) assert.equal(nom([d, LOIN]), 'flocon du milieu', `${d}`);
  assert.equal(nom([[-11, 0], LOIN]), 'flocon de gauche'); assert.equal(nom([[0, 11], [30, -30]]), 'flocon du bas'); assert.equal(nom([[-10, 11], [30, -30]]), 'flocon du bas');
  // deux au milieu : aucun des deux n'est « du milieu », leur côté les montre
  assert.deepEqual([nom([[-8, 0], [8, 0]]), nom([[-8, 0], [8, 0]], 1)], ['flocon de gauche', 'flocon de droite']);
  // au centre même, avec un autre au milieu, rien ne le montre : celui du départ est « de départ »
  assert.equal(nomFlocon(creerGain({ flocons: [{ numero: 0, x: 57, y: 57, riche: false, depart: true }, { numero: 1, x: 62, y: 62, riche: false, depart: false }] }).nom(vueDe({ largeur: 114, hauteur: 114, gisements: [] }, [5, 5], []), 0)), 'flocon de départ');
  // le seul riche garde son nom ; et celui du milieu n'est à gauche de personne : l'autre est « de gauche », pas « tout à gauche »
  assert.equal(nom([[2, 0, true], LOIN]), 'flocon riche'); assert.equal(nom([[-35, 0], [-8, 0]]), 'flocon de gauche'); assert.equal(nom([[-35, 0], [-12, 0]]), 'flocon tout à gauche');
  assert.deepEqual(relever('Flocon du milieu vide : vises-en un autre'), []);
});

test('245 (b) : son nom ne change ni quand ton cœur marche, ni quand un autre flocon se révèle, ni à la reprise d\'une partie', () => {
  for (const nom of LIEUX) {
    const L = lireLieu(nom), tous = L.gisements.map(g => g.numero), g = creerGain(ecranDuLieu(L)), dits = tous.map(n => nomFlocon(g.nom(vueDe(L, [L.depart.x, L.depart.y], tous), n)));
    for (const coeur of [[5, 5], [L.largeur - 6, 40], ...L.gisements.map(q => [q.x, q.y]), [-1, -1]]) for (const vus of [tous, []]) for (const n of tous) assert.equal(nomFlocon(g.nom(vueDe(L, coeur, vus.length === 0 ? [n] : vus), n)), dits[n], `${nom}, le flocon ${n}, ton cœur en ${coeur}`);
  }
});

test('245 (b) : la page passe au gain les flocons de son lieu, avec leur richesse, celle que la trame donne ; sans lieu, il nomme ceux que la trame montre', () => {
  for (const nom of LIEUX) {
    const L = lireLieu(nom), e = ecranDuLieu(L), P = creerPartie(L, { graine: 3847 }); avancerPartie(P, 2); const v = derniereTrame(P);
    assert.equal(e.flocons.length, L.gisements.length, nom); assert.deepEqual(e.flocons.filter(f => f.depart).map(f => f.numero), [0], `${nom} : celui du départ`);
    for (let r = 0, vus = 0; r < F.GI_LIGNES; r++) {
      const b = r * F.GI_LARGEUR, n = v.gisements[b + F.GI_NUMERO]; if (n === F.VIDE) { assert.ok(vus > 0, nom); continue; } vus++;
      const f = e.flocons.find(q => q.numero === n); assert.deepEqual([f.x, f.y, f.riche], [v.gisements[b + F.GI_X], v.gisements[b + F.GI_Y], classeDe(v.gisements[b + F.GI_RESTE_INITIAL]) === 2], `${nom}, le flocon ${n}`);
    }
  }
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /const ressenti = creerRessenti\(lieuEcran\)/);
  const L = lireLieu('dedale'), nu = creerGain(); assert.equal(nomFlocon(nu.nom(vueDe(L, [30, 60], [6]), 6)), 'flocon de gauche'); assert.equal(nomFlocon(nu.nom(vueDe(L, [30, 60], [2, 6]), 6)), 'flocon tout à gauche');
});

test('245 (b) : les mots neufs se lisent dans le panneau et dans sa feuille', () => {
  const c = { famille: FAMILLES.flocon, etat: 0, nom: 12, part: 9, souche: 0, lieu: -1, hausse: false }; assert.equal(net(ligneCause(c)), 'Flocon tout à gauche vide : vises-en un autre'); assert.equal(net(phraseCause(c)[0]), 'Le flocon tout à gauche est vide : 9 S de moins');
  for (let n = 8; n < 16; n++) assert.deepEqual(relever(net(ligneCause({ ...c, nom: n }))), [], String(n));
});

// ---------------------------------------------------------------- la flèche de la sortie
const Q = { pas: 60, x: 104, y: 72, ux: 0.97, uy: 0.23 };
/** Les repères d'une page du dédale à L × H, posés sous des panneaux : `poser({ durs, bande, jalons, bouge })` rend la place de la flèche. */
function repere(L, H) {
  const D = disposition(L, H, { j2: true, u1: L > H, portraitU1: L <= H }), P = creerPartie(lireLieu('dedale'), { graine: 3847 }); avancerPartie(P, 1); const vue = derniereTrame(P), c = creerCamera({ largeur: 124, hauteur: 124, j2: true }), r = creerReperes(); redimensionner(c, L, H, D.marges); poserBoite(c, { cx: 62, cy: 62, rayon: 60 });
  const poser = ({ durs = [], bande = null, jalons = null, sortie = Q } = {}) => { r.poser({ vue, camera: c, sortie, e: Math.max(1, D.e), largeur: L, hauteur: H, durs: bande === null ? durs : [...durs, bande], bande, jalons }); const s = r.sortie; return s.vue ? [s.ici, Math.round(s.x), Math.round(s.y), s.ux.toFixed(2), s.uy.toFixed(2)] : null; };
  return { D, c, poser };
}
test('242 (c) : la flèche « Sortie » ne bouge pas pendant un aperçu, même sous sa bande ou contre les jalons qu\'il pose ; l\'aperçu fermé, elle se range comme avant', () => {
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) {
    const { D, c, poser } = repere(L, H), p = versEcran(c, Q.x, Q.y), bande = { x: p.x - 70, y: p.y - 60, l: 140, h: 120 }, avant = poser(); assert.ok(avant !== null, `${L}`);
    assert.deepEqual(poser({ bande, jalons: [{ x: Q.x + 1, y: Q.y }] }), avant, `${L} : sous la bande`); assert.deepEqual(poser({ bande }), avant);
    // une feuille n'est pas un aperçu : la flèche en sort, comme avant ; et l'aperçu ouvert sur cette feuille la laisse là où elle s'est rangée
    const range = poser({ durs: [bande] }); assert.notDeepEqual(range, avant, `${L} : sous une feuille`); assert.deepEqual(poser({ durs: [], bande: { x: 0, y: 0, l: 10, h: 10 } }), range); assert.deepEqual(poser(), avant, 'l\'aperçu fermé');
    assert.ok(zoneFantome(D, {}).h > 0);
  }
});
test('242 (c) : pendant un aperçu, elle suit pourtant la carte que tu déplaces, et la bande ne la chasse toujours pas ; une autre partie ne garde rien', () => {
  const { c, poser } = repere(1400, 966), avant = poser(), p = versEcran(c, Q.x, Q.y), bande = { x: p.x - 200, y: p.y - 60, l: 400, h: 120 };
  deplacer(c, -40, 0); const apres = poser({ bande }), ici = versEcran(c, Q.x, Q.y); assert.ok(Math.abs((apres[1] - avant[1]) - (ici.x - p.x)) <= 1 && apres[2] === avant[2], `${avant} ${apres}`); assert.notEqual(apres[1], avant[1]);
  // ouvert dès la première image : à sa place, sans la bande
  const neuf = repere(1400, 966); assert.deepEqual(neuf.poser({ bande }), avant); assert.equal(neuf.poser({ bande, sortie: null }), null, 'sorti, plus de flèche');
});
test('242 (c) : la page dit aux repères quelle place est celle de l\'aperçu', () => {
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /entreeReperes\.bande = etat\.fantome \? d\.bande : null;[^\n]*\n\s*reperes\.poser\(entreeReperes\)/);
});
