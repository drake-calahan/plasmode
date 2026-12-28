// Sprint S1, lot S1-2, tâche S1-2c3, point 1 (décision 161 k du cahier du J3) : l'Appel posé sur une odeur suit le flocon quand il se
// révèle. L'épingle Explorer (type 2) du joueur, posée dans la tache floue d'un flocon caché, devient Prendre (type 1) au tic où il se révèle,
// sur la cellule du flocon la plus proche d'elle ; même numéro, même jeton ; événement odeurSuivie. Forme d'avant : l'épingle restait
// Explorer à la cellule touchée, le bras s'arrêtait à côté du flocon et le jeton se rendait (neuf-s1-1-c.md, point 7 : vu trois fois).
// - plusieurs flocons révélés au même tic : le plus proche de l'épingle ; un flocon qu'une autre épingle du joueur prend déjà ne compte pas ;
// - une cible qui attend la fin d'un verrou suit aussi ;
// - rien d'autre ne change : hors de la tache, posée après la révélation (l'Appel à côté d'un flocon connu reste un Appel vers le sol),
//   et les rivales ; une partie enregistrée où l'on ne touche aucune tache se rejoue au bit près (empreintes prises à c0c2d318).
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2c3.mjs.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerCorps } from '../src/logique/corps.js';
import { soumettre, avancer as unTic, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { poserGisement, tache, gisementRevele } from '../src/logique/sol.js';
import * as INTENTION from '../src/logique/intention.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, empreintePartie, prendreTrame, rendreTrame, creerJumelle, copierDans, avancerJumelle } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { sansF } from '../tools/sondes/regles-t30.mjs';
import { lireLieu, petiteScene, poser, coeurEn } from './aides/s1.mjs';

const VERROUILLE = 3, PRENDRE = 1, EXPLORER = 2;
/** Écrit ici, l'essai ne le lit pas dans le code. */
const ODEUR_SUIVIE = 66;
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const avancer = (m, n) => { for (let k = 0; k < n; k++) unTic(m); };
const epingles = org => org.etat.intentions.map(t => [t.n, t.x, t.y, t.type]);
const suivies = m => m.evenements.filter(e => e.type === 'odeurSuivie').map(({ org, epingle, gisement, x, y }) => ({ org, epingle, gisement, x, y }));

/** Un corps en ligne vers l'est, son cœur à l'ouest ; des gisements cachés (service relatif). Une cellule posée au bout révèle à 12 cellules. */
function scene({ gisements, longueur = 12, usure = 300 }) {
  const s = petiteScene({ L: 90, H: 50 });
  s.monde.etatJ2.lieu = { ...s.monde.etatJ2.lieu, pousseChoisie: 1 };   // la règle est celle des lieux du sprint S1
  s.nums = gisements.map(g => poserGisement(s.monde, { k: 0, quantite: 40, rayon: 2, ...g }));
  poser(s.monde, s.org, rect(6, 24, 6 + longueur - 1, 25)); coeurEn(s.monde, s.org, 7, 24);
  INTENTION.installerService(s.monde, { service: 'relatif', usure });
  s.bout = 6 + longueur;
  s.tache = a => tache(s.monde, s.nums[a]);
  s.poser = (x, y, plus = {}) => { soumettre(s.monde, { type: 'appeler', org: 1, x, y, typeAppel: 'etendue', ...plus }); avancer(s.monde, 1); };
  /** La révélation : une cellule du corps naît à dix cellules du flocon, puis un tic. */
  s.pousser = (n = 1, y = 24) => { poser(s.monde, s.org, rect(s.bout, y, s.bout + n - 1, y)); s.bout += n; avancer(s.monde, 1); };
  return s;
}
/** La cellule du gisement g la plus proche de (x, y), au plus petit indice : refaite ici sur la carte. */
function procheDe(m, g, x, y) {
  let mieux = -1, d2 = Infinity;
  for (let i = 0; i < m.N; i++) { if (m.gisement[i] !== g || m.mur[i]) continue; const d = (i % m.L - x) ** 2 + (Math.floor(i / m.L) - y) ** 2; if (d < d2) { d2 = d; mieux = i; } }
  return [mieux % m.L, Math.floor(mieux / m.L)];
}

test('161 (k) : l\'Appel posé sur une odeur devient Prendre sur le flocon qui se révèle, même numéro, même jeton, avec son événement', () => {
  const s = scene({ gisements: [{ x: 36, y: 24 }] }), { monde: m, org } = s, t = s.tache(0);
  const x = t.cx + 5, y = t.cy + 3;                      // dans la tache, hors du flocon
  assert.equal(m.gisement[y * m.L + x], 0, 'la cellule touchée n\'est pas du flocon');
  s.poser(x, y);
  assert.deepEqual(epingles(org), [[1, x, y, EXPLORER]]); assert.equal(gisementRevele(m, s.nums[0], org), false);
  const jetons = org.etat.jetons.map(j => j.etat);
  s.pousser(8);
  assert.equal(gisementRevele(m, s.nums[0], org), true, 'le flocon est révélé');
  const [gx, gy] = procheDe(m, s.nums[0], x, y);
  assert.deepEqual(epingles(org), [[1, gx, gy, PRENDRE]]);
  assert.deepEqual(org.etat.jetons.map(j => j.etat), jetons, 'aucun jeton de plus');
  assert.deepEqual(suivies(m), [{ org: 1, epingle: 1, gisement: s.nums[0], x: gx, y: gy }]);
  avancer(m, 30);
  assert.equal(suivies(m).length, 1, 'une seule fois'); assert.equal(epingles(org)[0]?.[3] ?? PRENDRE, PRENDRE);
});

test('161 (k) : « d\'abord » reste sur l\'épingle, et son usure repart de zéro', () => {
  const s = scene({ gisements: [{ x: 36, y: 24 }] }), { monde: m, org } = s, t = s.tache(0);
  s.poser(t.cx, t.cy); org.epingleDabord[0] = 1; avancer(m, 40); org.sansProgres[0] = 120;
  s.pousser(8);
  assert.equal(epingles(org)[0][3], PRENDRE); assert.equal(org.epingleDabord[0], 1); assert.ok(org.sansProgres[0] < 120, `${org.sansProgres[0]}`);
});

test('161 (k) : deux flocons révélés au même tic dans la même tache : le plus proche de l\'épingle ; un flocon déjà pris par une autre épingle ne compte pas', () => {
  const s = scene({ gisements: [{ x: 36, y: 20 }, { x: 36, y: 28 }] }), { monde: m, org } = s;
  const a = s.tache(0), b = s.tache(1), dans = (t, x, y) => (x - t.cx) ** 2 + (y - t.cy) ** 2 <= t.rayon ** 2;
  const communes = []; for (let y = 0; y < m.H; y++) for (let x = 0; x < m.L; x++) if (dans(a, x, y) && dans(b, x, y) && m.gisement[y * m.L + x] === 0) communes.push([x, y]);
  // (l'épingle est plus près du second flocon, celui de plus grand numéro)
  const plusPres = ([x, y]) => { const d = g => { const [u, v] = procheDe(m, s.nums[g], x, y); return (u - x) ** 2 + (v - y) ** 2; }; return d(1) + 3 < d(0); };
  const [x, y] = communes.find(plusPres);
  s.poser(x, y); s.pousser(8);
  assert.ok(gisementRevele(m, s.nums[0], org) && gisementRevele(m, s.nums[1], org), 'les deux au même tic');
  assert.deepEqual(epingles(org), [[1, ...procheDe(m, s.nums[1], x, y), PRENDRE]]);
  // deux épingles dans la même tache, un seul flocon : la première suit, la seconde reste
  const u = scene({ gisements: [{ x: 36, y: 24 }] }), t = u.tache(0);
  u.poser(t.cx, t.cy + 4); u.poser(t.cx, t.cy - 4); u.pousser(8);
  assert.deepEqual(epingles(u.org).map(e => e[3]), [PRENDRE, EXPLORER]); assert.equal(suivies(u.monde).length, 1);
});

test('161 (k) : une cible qui attend la fin de son verrou suit aussi ; l\'épingle se pose sur le flocon', () => {
  const s = scene({ gisements: [{ x: 36, y: 24 }] }), { monde: m, org } = s, t = s.tache(0), x = t.cx + 5, y = t.cy;
  s.poser(20, 40);
  soumettre(m, { type: 'remplacer', org: 1, epingle: 1, x, y }); avancer(m, 1);
  const j = org.etat.jetons.find(v => v.etat === VERROUILLE); assert.deepEqual([j.x, j.y, j.type], [x, y, EXPLORER]);
  s.pousser(8);
  const but = procheDe(m, s.nums[0], x, y); assert.deepEqual([j.x, j.y, j.type], [...but, PRENDRE]);
  assert.deepEqual(suivies(m).map(e => e.epingle), [0], 'sans épingle encore : 0');
  avancer(m, 60);
  assert.deepEqual(epingles(org), [[2, ...but, PRENDRE]]);
});

test('161 (k) : rien ne change hors d\'une tache, après la révélation, ni chez une rivale', () => {
  const s = scene({ gisements: [{ x: 36, y: 24 }] }), { monde: m, org } = s, t = s.tache(0);
  // hors de la tache, juste au-delà de son rayon
  s.poser(t.cx, t.cy - t.rayon - 1); s.pousser(8);
  assert.equal(gisementRevele(m, s.nums[0], org), true); assert.deepEqual(epingles(org), [[1, t.cx, t.cy - t.rayon - 1, EXPLORER]]);
  // posée dans la tache après la révélation : un Appel vers le sol
  s.poser(t.cx + 5, t.cy + 3); s.pousser(1); avancer(m, 20);
  assert.deepEqual(epingles(org)[1], [2, t.cx + 5, t.cy + 3, EXPLORER]); assert.deepEqual(suivies(m), []);
  // une rivale garde sa règle (ses Appels au flair sont ceux de la décision 162)
  const u = scene({ gisements: [{ x: 36, y: 24 }] }), v = u.tache(0), rivale = creerCorps(u.monde, { nom: 'rivale' });
  poser(u.monde, rivale, rect(60, 24, 66, 25)); coeurEn(u.monde, rivale, 65, 24); avancer(u.monde, 1);
  soumettre(u.monde, { type: 'appeler', org: 2, x: v.cx, y: v.cy + 4, typeAppel: 'etendue' }); avancer(u.monde, 1);
  assert.equal(gisementRevele(u.monde, u.nums[0], rivale), false);
  poser(u.monde, rivale, rect(48, 24, 59, 24)); avancer(u.monde, 1);
  assert.equal(gisementRevele(u.monde, u.nums[0], rivale), true); assert.deepEqual(epingles(rivale), [[1, v.cx, v.cy + 4, EXPLORER]]); assert.deepEqual(suivies(u.monde), []);
});

test('161 (k) : la trame porte l\'événement (66 : épingle, flocon du lieu, cellule), et le flocon touché à l\'odeur est tenu sans un geste de plus au Détour', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], lecteur = creerLecteur();
  assert.equal(F.EVENEMENTS.odeurSuivie, ODEUR_SUIVIE); assert.equal(F.NOMS_EVENEMENTS[ODEUR_SUIVIE], 'odeurSuivie');
  avancerPartie(P, 1); evenements(P);
  const t = tache(M, 2);                                  // le flocon 1 du lieu, en haut à gauche
  let c = null;
  for (let y = t.cy + t.rayon; y > t.cy && c === null; y--) for (let x = t.cx - 2; x <= t.cx + 2 && c === null; x++) if ((x - t.cx) ** 2 + (y - t.cy) ** 2 <= t.rayon ** 2 && M.gisement[y * M.L + x] === 0 && !M.mur[y * M.L + x]) c = [x, y];
  soumettreJoueur(P, { type: 'appeler', x: c[0], y: c[1], typeAppel: 'etendue' });
  let lu = null, tenu = -1;
  for (let k = 0; k < 1800 && tenu < 0; k++) {
    avancerPartie(P, 1);
    for (const e of evenements(P)) if (e.type === 'floconTenu' && e.gisement === 1) tenu = M.tic;
    const tr = prendreTrame(P), V = lecteur.lire(tr.buffer).evenements;
    for (let r = 0; r < F.EV_LIGNES; r++) if (V[r * F.EV_LARGEUR + F.EV_TYPE] === ODEUR_SUIVIE) lu = [V[r * F.EV_LARGEUR + F.EV_A1], V[r * F.EV_LARGEUR + F.EV_A2], V[r * F.EV_LARGEUR + F.EV_A3]];
    rendreTrame(P, tr.buffer);
  }
  assert.ok(lu !== null, 'l\'événement est dans la trame');
  assert.equal(lu[0], 1); assert.equal(lu[1], 1, 'le numéro du flocon dans le lieu'); assert.equal(M.gisement[lu[2]], 2);
  assert.ok(tenu > 0, 'le flocon est tenu'); assert.equal(org.etat.numeroIntention, 1, 'un seul Appel');
});

test('161 (k) : la règle est celle des lieux du sprint S1 (`pousseChoisie`) ; sans cette donnée, une partie enregistrée avant elle se rejoue au bit près, même sur une odeur', () => {
  // empreintes prises à c0c2d318, avant la règle : un Appel au milieu de la tache du flocon 1 du Détour, révélé avant le tic 900
  for (const [graine, empreinte] of SANS_DONNEE) {
    // (refondu, lot T2b-1c, décision 199 b : elles précèdent aussi `appelDroit`. Forme d'avant : la même ligne sans elle)
    // (refondu, lot T2b-12, décision 226 a : ni `suite` à l'objectif. Forme d'avant : la même ligne sans elle)
    const { pousseChoisie, appelDroit, ...avant } = structuredClone(lireLieu('detour')); assert.deepEqual([pousseChoisie, appelDroit, avant.objectif.suite], [1, 1, 200]); delete avant.objectif.suite;
    const P = creerPartie(avant, { graine }); avancerPartie(P, 1); const M = mondeDe(P), t = tache(M, 2); soumettreJoueur(P, { type: 'appeler', x: t.cx, y: t.cy, typeAppel: 'etendue' }); avancerPartie(P, 900);
    assert.equal(gisementRevele(M, 2, M.organismes[1]), true, 'le flocon s\'est révélé');
    assert.deepEqual([suivies(M).length, empreintePartie(P)], [0, empreinte], `graine ${graine}`);
  }
});
const SANS_DONNEE = [[1, 4041888398], [2, 1128083261]];

test('161 (k) : la règle vaut dans une jumelle et après une reprise, au bit près', () => {
  const s = () => { const P = creerPartie(lireLieu('detour'), { graine: 2 }); avancerPartie(P, 1); const t = tache(mondeDe(P), 2); soumettreJoueur(P, { type: 'appeler', x: t.cx, y: t.cy, typeAppel: 'etendue' }); return P; };
  const P = s(), J = creerJumelle(P); avancerPartie(P, 5); copierDans(J, P); avancerPartie(P, 900); avancerJumelle(J, 900);
  assert.ok(evenements(P).some(e => e.type === 'odeurSuivie'));
  assert.equal(empreinteMonde(J.monde), empreinteMonde(mondeDe(P)));
  const Q = s(); avancerPartie(Q, 5); const N = mondeDe(creerPartie(lireLieu('detour'), { graine: 2 })); restaurer(N, JSON.parse(JSON.stringify(instantane(mondeDe(Q))))); avancer(N, 900);
  assert.equal(empreinteMonde(N), empreinteMonde(mondeDe(P)));
});

/** Des parties où aucune tache n'est touchée : l'empreinte au tic dit, prise à c0c2d318, avant la règle. */
const SANS_TACHE = [
  ['detour', 1, 1500, [[1, { type: 'appeler', x: 57, y: 45, typeAppel: 'etendue' }], [400, { type: 'appeler', x: 60, y: 24, typeAppel: 'etendue' }]]],
  ['contact', 3, 1200, []],
  ['dedale', 2, 900, []],
];
// (refondu à la réunion de T2a, décision 186 i : celle de Premier contact est reprise, la conduite d'Azur de 171 y change la partie ; la même, 2311686396, l'étape
// « odeurs » muette comme avec elle. Forme d'avant : 3731356418)
// (refondu, lot T2b-1a, décision 191 a : à Premier contact et au Dédale le cœur ne marche plus que sur ordre ; sans `coeurFixe`, 2311686396 et 1181522768, les formes d'avant ; les nouvelles
// sont les mêmes, l'étape « odeurs » muette comme avec elle)
// (refondu, décision 199 b : l'Appel va droit au Détour et à Premier contact, chez Azur aussi ; sans `appelDroit`, 4275027133 et 3245722213, les formes d'avant ; les nouvelles sont les mêmes,
// l'étape « odeurs » muette comme avec elle)
// (refondu, lot T2b-12, décision 226 a : l'objectif du Détour porte `suite`, que l'empreinte compte ; la partie est la même. Forme d'avant : 3585719377, encore vraie sans `suite`, essai ci-dessous)
// (refondu, lot T3-1, décisions 230 c et f : `coeurCourt` et les règles « rien ne part seul » du Dédale ; sans elles, 1744338325, la forme d'avant, encore vraie, essai ci-dessous)
// (refondu, lot T3-6, décision 279 b : `tresorMinJoueur` au Dédale, que l'empreinte compte ; la partie est la même. Sans lui, 2662370922, la forme d'avant, encore vraie, essai ci-dessous)
const EMPREINTES = [1451878422, 1257505331, 4104254431];
export function jouerSansTache([lieu, graine, fin, ordres], donnees = lireLieu(lieu)) {
  const P = creerPartie(donnees, { graine }), M = mondeDe(P);
  for (const [tic, c] of ordres) {
    avancerPartie(P, tic - M.tic); const org = M.organismes[1];
    for (let g = 1; g < M.etat.gisements.length; g++) { const t = tache(M, g); assert.ok(gisementRevele(M, g, org) || (c.x - t.cx) ** 2 + (c.y - t.cy) ** 2 > t.rayon ** 2, `${lieu} : la commande touche la tache ${g}`); }
    soumettreJoueur(P, c);
  }
  avancerPartie(P, fin - M.tic);
  return empreintePartie(P);
}
test('161 (k) : une partie où aucune tache n\'est touchée se rejoue au bit près (empreintes prises avant la règle)', () => {
  assert.equal(EMPREINTES.length, SANS_TACHE.length);
  SANS_TACHE.forEach((p, a) => assert.equal(jouerSansTache(p), EMPREINTES[a], `${p[0]} graine ${p[1]}`));
  const sans = structuredClone(lireLieu('detour')); delete sans.objectif.suite; assert.equal(jouerSansTache(SANS_TACHE[0], sans), 3585719377, 'sans `suite`, au bit près');
  const dedale = structuredClone(lireLieu('dedale')); delete dedale.tresorMinJoueur; assert.equal(jouerSansTache(SANS_TACHE[2], structuredClone(dedale)), 2662370922, 'sans le seuil de 279, au bit près'); sansF(dedale); delete dedale.coeurCourt; assert.equal(jouerSansTache(SANS_TACHE[2], dedale), 1744338325, 'sans les règles de 230, au bit près');
});
