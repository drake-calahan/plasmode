// Sprint S1, lot S1-2, tâche S1-2a1 (docs/v2/s1/SPEC.md § 2.6 pour le champ ordre et la donnée `ordres` d'un lieu, § 2.8 ;
// décision 158 c et d du cahier du J3) : la Route.
// - § 2.6 `ordre` vaut « prendre », « explorer », « tenir » ou « route » ; « prendre » exige un gisement révélé ; un ordre que le
//   lieu ferme (donnée `ordres`), ou une cible qui ne convient pas, est refusé « ordre invalide » (34) ;
// - § 2.8 `appeler { ordre: 'route', jalons: [[x, y], …] }`, 2 à 4 jalons : une épingle de type 4, un jeton jusqu'à la fin ; le
//   premier jalon est à portée du corps, chacun des autres du précédent, sinon refus « jalon hors de portée » (33) avec son rang ;
//   un jalon dans un mur : 34, avec son rang ; seul le jalon courant attire, et par le chemin montré seulement (aucun autre bord ne
//   part) ; atteint, il passe au suivant au même tic ; le dernier finit en Prendre sur un gisement révélé, en Explorer sinon ;
//   [Lever] lève toute la Route ; l'usure court sur le jalon courant.
// - l'aperçu (src/interface/route.js) : le chemin entier et chaque jalon refusé, avec sa cause, lus dans la trame seule.
// Les petites scènes posent et ôtent elles-mêmes les cellules du corps et jouent les deux étapes à la main (comme
// tests/appels-s1.test.mjs) : ce que l'essai juge est la règle, pas une pousse.
// Mutations qui doivent faire échouer un essai (tools/sondes/mutations-s2a1.mjs) : le jalon suivant jamais pris ; le passage qui
// attend une seconde ; tous les jalons qui attirent ; le couloir ôté ; le rang du refus perdu ; la portée jugée du corps pour tous
// les jalons ; les compteurs gardés au passage ; le dernier jalon pris à la première cellule ; un jeton de plus par jalon ; [Lever]
// qui ne lève que le jalon courant ; la donnée `ordres` ignorée ; l'aperçu qui s'arrête au premier jalon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerCorps } from '../src/logique/corps.js';
import { composerCorps } from '../src/logique/coeur.js';
import { soumettre, avancer, matiere, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { creerDistances, PAS, DIAGONALE, LOIN } from '../src/logique/distances.js';
import { RAISONS, COMMANDES } from '../src/logique/commandes.js';
import { verifierLieu, chargerLieu } from '../src/logique/lieux/charger.js';
import * as INTENTION from '../src/logique/intention.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, empreintePartie, prendreTrame, rendreTrame, journal, creerJumelle, copierDans, avancerJumelle, copierEtat, tailleEtat, restaurerPartie } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { lireLieu, petiteScene, poser, oter, coeurEn, fenetreService } from './aides/s1.mjs';

const LIBRE = 0, PRIS = 1, VERROUILLE = 3, PORTEE = 60, ROUTE = 4;
/** Le rayon du couloir d'une Route, en cellules (src/logique/route.js, RAYON_ROUTE) : écrit ici, l'essai ne le lit pas dans le code. */
const RAYON = 6;
const LIEUX_ROUTE = ['detour', 'contact', 'lampe', 'dedale'];
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const etats = org => org.etat.jetons.map(j => j.etat);
const epingles = org => org.etat.intentions.map(t => [t.n, t.x, t.y, t.type]);
/** Soumet la commande et joue les commandes seules (l'étape « commandes » de l'ordre du tic) ; rend les événements publiés. */
function commander(m, c) {
  const e0 = m.evenements.length;
  soumettre(m, c); m.etapes.find(e => e.nom === 'commandes').fonction(m);
  return m.evenements.slice(e0);
}
const route = (jalons, plus = {}) => ({ type: 'appeler', org: 1, ordre: 'route', jalons, ...plus });

/** Une scène sous le service donné, notions ouvertes : un corps, son cœur sur la première cellule, des gisements révélés ou non. */
async function scene({ L = 120, H = 60, murs = [], cellules, gisements = [], usure = 300, service = 'relatif', notions = null, pousseChoisie = 0, bruitLongueur = 0 }) {
  const s = petiteScene({ L, H, murs, bruitLongueur });
  s.nums = gisements.map(({ cache, ...g }) => poserGisement(s.monde, { k: 0, quantite: 40, ...g }));
  poser(s.monde, s.org, cellules); coeurEn(s.monde, s.org, ...cellules[0]);
  for (let i = 0; i < s.monde.N; i++) s.org.revele[i] = 1;
  s.nums.forEach((g, a) => { if (!gisements[a].cache) s.monde.etat.gisementsReveles[g] |= 1; });
  s.monde.notions = notions;
  if (pousseChoisie) s.monde.etatJ2.lieu.pousseChoisie = 1;
  if (service === 'relatif') INTENTION.installerService(s.monde, usure === null ? { service } : { service, usure });
  const { releverTenues } = await import('../src/logique/tenue.js');
  s.seconde = () => {
    const m = s.monde, e0 = m.evenements.length;
    m.tic = Math.floor(m.tic / 10) * 10; releverTenues(m);
    m.tic += 9; INTENTION.verifierIntentions(m); m.tic += 1;
    return m.evenements.slice(e0).map(e => [e.type, e.epingle]);
  };
  return s;
}

// ---- le chemin et le couloir d'une Route, refaits par l'essai

const calculs = new Map();
function calcul(m) { const k = `${m.L}x${m.H}`; if (!calculs.has(k)) calculs.set(k, creerDistances(m.L, m.H)); return calculs.get(k); }
function champ(m, bloque, sources, max = LOIN, facteur = null) { const c = calcul(m); c.calculer(bloque, sources, sources.length, max, facteur); return Float64Array.from(c.dist); }
/** Le plus court chemin de la cellule a à la cellule b (pas nominaux ; à chaque pas, la voisine d'indice le plus petit). */
function chemin(m, a, b) {
  const d = champ(m, m.mur, [b]), L = m.L, r = [a];
  if (d[a] >= LOIN) return null;
  for (let i = a; i !== b;) {
    let s = -1;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [-1, 1], [1, -1]]) {
      const j = i + dy * L + dx, w = dx !== 0 && dy !== 0 ? DIAGONALE : PAS;
      if (m.mur[j] || (w === DIAGONALE && (m.mur[i + dx] || m.mur[i + dy * L]))) continue;
      if (d[j] + w === d[i] && (s < 0 || j < s)) s = j;
    }
    r.push(s); i = s;
  }
  return r;
}
/** La cellule reliée du corps la plus proche de c (à égalité, le plus petit indice). */
function plusProche(m, org, c) {
  const d = champ(m, m.mur, [c]); let r = -1;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; if (m.tDelie[i] < 0 && (r < 0 || d[i] < d[r] || (d[i] === d[r] && i < r))) r = i; }
  return r;
}
/** Le couloir de la Route `points` (l'origine, puis les jalons) jusqu'au jalon de rang `rang` : 1 hors de lui ou dans un mur. */
function horsCouloir(m, points, rang, rayon = RAYON) {
  const c = [];
  for (let k = 1; k <= rang; k++) c.push(...chemin(m, points[k - 1], points[k]));
  const d = champ(m, m.mur, [...new Set(c)], rayon * PAS);
  return Uint8Array.from(d, x => (x <= rayon * PAS ? 0 : 1));
}
/** L'attrait du § 2.8 : celui du § 2.1 pour le seul jalon courant, mesuré dans le couloir ; « max » : portée − distance. */
function attraitRoute(m, org, points, rang, relatif = true, bonus = 0) {
  const d = champ(m, horsCouloir(m, points, rang), [points[rang]], 2 * PORTEE * PAS, m.bruitLongueur > 0 ? m.facteurLongueur : null), att = new Float64Array(m.N);
  let dmin = LOIN; for (let a = 0; a < org.n; a++) if (m.tDelie[org.liste[a]] < 0) dmin = Math.min(dmin, d[org.liste[a]]);
  if (relatif && dmin >= LOIN) return att;
  for (let i = 0; i < m.N; i++) if (d[i] < LOIN) att[i] = Math.max(0, PORTEE - (d[i] - (relatif ? dmin : 0)) / PAS + bonus);
  return att;
}
function memeAttrait(org, attendu, dit) {
  for (let i = 0; i < attendu.length; i++) if (Math.abs(org.attrait[i] - attendu[i]) > 1e-9) assert.fail(`${dit} : cellule ${i}, attrait ${org.attrait[i]}, attendu ${attendu[i]}`);
}

// ------------------------------------------------------------------------------------------- § 2.6 le champ ordre, les lieux

test('S1 § 2.6 : « prendre » exige un gisement révélé et finit à la prise, « explorer » finit à la première cellule, même sur un flocon ; une cible ou un typeAppel qui ne convient pas : 34', async () => {
  const s = await scene({ cellules: rect(20, 26, 26, 30), gisements: [{ x: 40, y: 28, rayon: 2 }, { x: 20, y: 50, rayon: 2, cache: true }] }), m = s.monde, org = s.org;
  const dit = (c, attendu, quoi) => { const e = commander(m, { type: 'appeler', org: 1, ...c }); assert.deepEqual(e.map(x => [x.type, x.raison, x.code]), attendu, quoi); };
  const NON = [['refus', 'ordre invalide', 34]];
  dit({ x: 60, y: 28, ordre: 'prendre' }, NON, 'prendre le sol libre');
  dit({ x: 20, y: 50, ordre: 'prendre' }, NON, 'prendre un flocon qu\'on ne voit pas');
  dit({ x: 40, y: 28, ordre: 'prendre', typeAppel: 'etendue' }, NON, 'prendre contre typeAppel');
  dit({ x: 40, y: 28, ordre: 'explorer', typeAppel: 'gisement' }, NON, 'explorer contre typeAppel');
  dit({ x: 40, y: 28, ordre: 'marcher' }, NON, 'un ordre inconnu');
  assert.deepEqual(epingles(org), []);
  dit({ x: 40, y: 28, ordre: 'prendre' }, [], 'prendre'); dit({ x: 40, y: 27, ordre: 'explorer' }, [], 'explorer un flocon');
  assert.deepEqual(epingles(org), [[1, 40, 28, 1], [2, 40, 27, 2]]);
  poser(m, org, [...rect(27, 28, 40, 28), [40, 27]]);   // trois cellules sur le flocon : ni 8, ni 0
  assert.deepEqual(s.seconde(), [['intentionAtteinte', 2]], 'Explorer finit à la première cellule, Prendre attend la prise');
  // remplacer porte l'ordre de même
  assert.deepEqual(commander(m, { type: 'remplacer', org: 1, epingle: 1, x: 60, y: 28, ordre: 'prendre' }).map(e => e.code), [34]);
  assert.deepEqual(commander(m, { type: 'remplacer', org: 1, epingle: 1, x: 41, y: 28, ordre: 'explorer' }), []);
  const j = org.etat.jetons.find(x => x.etat === VERROUILLE); assert.deepEqual([j.x, j.y, j.type], [41, 28, 2]);
});

test('S1 § 2.6 et 158 b, d : la donnée `ordres` des lieux — la Route s\'ouvre au Détour (notion neuve, la troisième : J2-50) et reste ouverte à Premier contact et à La lampe ; Le dédale l\'ouvre ; ni l\'Éveil ni Carmin ; un ordre fermé dans le lieu : 34', () => {
  // refondu à la tâche S1-2a2 (décision 158 b et d : Relier s'ouvre au Détour et y reste ouvert dans les lieux suivants) ; forme d'avant :
  // les mêmes listes sans 'relier' ; puis au lot T3-1 (décision 230 f : [Tenir] s'ouvre au Dédale), forme d'avant : la sienne sans 'tenir'
  const attendu = { eveil: ['prendre', 'explorer'], detour: ['prendre', 'explorer', 'route', 'relier'], contact: ['prendre', 'explorer', 'tenir', 'route', 'relier'],
    lampe: ['prendre', 'explorer', 'tenir', 'route', 'relier'], dedale: ['prendre', 'explorer', 'tenir', 'route', 'relier'] };
  for (const [nom, ordres] of Object.entries(attendu)) assert.deepEqual(lireLieu(nom).ordres, ordres, nom);
  assert.deepEqual(lireLieu('carmin').ordres, ['prendre', 'explorer', 'tenir', 'relier'], 'Carmin, à T3 (décision 256, lot T3-6), sans [Route] ; avant, aucun : « Carmin attend T3 »');
  for (const nom of ['eveil', 'carmin', ...LIEUX_ROUTE]) {
    const d = lireLieu(nom), ouvre = [...d.notions, ...(d.aides ?? [])].includes('route');
    assert.equal(ouvre, LIEUX_ROUTE.includes(nom), `${nom} : la notion route`);
    const P = creerPartie(d, { graine: 1 }), M = mondeDe(P), org = M.organismes[1], c = M.etat.lieu ? org.etat.coeurs[0].cellule : 0, x = c % M.L, y = (c - x) / M.L;
    soumettreJoueur(P, route([[x + 12, y], [x + 12, y + 8]])); avancerPartie(P, 1);
    const e = evenements(P).filter(q => q.type === 'refus').map(q => [q.raison, q.code]);
    if (ouvre) { assert.deepEqual(e, [], nom); assert.deepEqual(org.etat.intentions.map(t => t.type), [ROUTE], nom); }
    else { assert.deepEqual(e, [['ordre invalide', 34]], nom); assert.equal(org.etat.intentions.length, 0, nom); }
  }
  // la donnée du lieu juge, non la notion seule : un lieu qui ferme « explorer » le refuse
  const P = creerPartie({ ...lireLieu('eveil'), ordres: ['prendre'] }, { graine: 1 });
  soumettreJoueur(P, { type: 'appeler', x: 52, y: 40, ordre: 'explorer' }); avancerPartie(P, 1);
  assert.deepEqual(evenements(P).filter(q => q.type === 'refus').map(q => q.code), [34]);
});

test('S1 § 2.6 : la donnée `ordres` se vérifie au chargement — une liste d\'ordres connus, une fois chacun, d\'accord avec les notions du lieu ; un lieu sans la donnée garde la règle des notions', () => {
  const d = lireLieu('detour');
  verifierLieu(d);
  const refuse = (change, motif) => { const l = structuredClone(d); change(l); assert.throws(() => verifierLieu(l), motif); };
  refuse(l => { l.ordres = 'route'; }, /ordres/);
  refuse(l => { l.ordres = []; }, /ordres/);
  refuse(l => { l.ordres = ['prendre', 'marcher']; }, /ordres/);
  refuse(l => { l.ordres = ['prendre', 'prendre']; }, /ordres/);
  refuse(l => { l.ordres = ['prendre', 'explorer', 'route', 'tenir']; }, /ordres.*tenir/);
  refuse(l => { l.ordres = ['prendre', 'explorer']; }, /ordres.*route/);
  refuse(l => { l.notions = l.notions.filter(n => n !== 'route'); }, /ordres.*route/);
  const { ordres, ...sans } = d; verifierLieu(sans);
  // (refondu à la tâche S1-2a2, décision 158 b : Le détour ouvre aussi Relier ; forme d'avant : « assert.equal(ordres.length, 3) »)
  assert.equal(ordres.length, 4); assert.equal(chargerLieu(sans, { graine: 1 }).ordres, null);
  assert.deepEqual([...chargerLieu(d, { graine: 1 }).ordres], ordres);
});

// ------------------------------------------------------------------------------------------- § 2.8 la pose et ses refus

test('S1 § 2.8 : une Route de 3 jalons — une épingle de type 4, un numéro, un jeton ; elle vise son premier jalon ; les jalons, le rang du jalon courant et le tic de pose sont à son état', async () => {
  assert.equal(INTENTION.TYPE_ROUTE, ROUTE); assert.equal(F.TYPES_EPINGLE.route, ROUTE);
  const s = await scene({ cellules: rect(10, 26, 16, 30) }), m = s.monde, org = s.org;
  m.tic = 37;
  assert.deepEqual(commander(m, route([[30, 28], [30, 50], [60, 50]])), []);
  assert.deepEqual(epingles(org), [[1, 30, 28, ROUTE]]);
  assert.deepEqual(etats(org).filter(e => e === PRIS).length, 1, 'un seul jeton');
  const t = org.etat.intentions[0];
  assert.equal(t.t0, 37); assert.equal(t.jalon, 1);
  // l'origine (la cellule du corps la plus proche du premier jalon), puis les jalons, à plat
  assert.deepEqual([...t.jalons], [16, 28, 30, 28, 30, 50, 60, 50]);
  assert.equal(m.evenements.length, 0);
});

test('S1 § 2.8 : refus 33 « jalon hors de portée » avec le rang du jalon — le premier se juge du corps, chacun des autres du précédent, en contournant les murs ; 34 pour un jalon dans un mur, avec son rang ; rien ne change', async () => {
  const murs = rect(70, 1, 70, 50);   // un mur percé en bas seulement
  const s = await scene({ L: 200, H: 60, murs, cellules: rect(10, 8, 16, 12) }), m = s.monde, org = s.org;
  const refus = (jalons, attendu, quoi) => {
    const avant = JSON.stringify([org.etat.intentions, org.etat.jetons, org.etat.numeroIntention]);
    assert.deepEqual(commander(m, route(jalons)).map(e => [e.type, e.commande, e.raison, e.code, e.rang]), [['refus', 'appeler', ...attendu]], quoi);
    assert.equal(JSON.stringify([org.etat.intentions, org.etat.jetons, org.etat.numeroIntention]), avant, `${quoi} : rien ne change`);
  };
  assert.equal(RAISONS['jalon hors de portée'], 33); assert.equal(F.RAISONS.jalonHorsDePortee, 33);
  const LOINTAIN = ['jalon hors de portée', 33], NON = ['ordre invalide', 34];
  refus([[90, 10], [92, 10]], [...LOINTAIN, 1], 'le premier, trop loin du corps');
  refus([[60, 10], [60, 40], [60, 45], [125, 45]], [...LOINTAIN, 4], 'le quatrième, à 65 du troisième');
  refus([[50, 10], [80, 10], [82, 10]], [...LOINTAIN, 2], 'le deuxième, à 30 à vol d\'oiseau, derrière le mur');
  refus([[60, 10], [70, 20]], [...NON, 2], 'un jalon dans le mur');
  refus([[70, 20], [150, 20]], [...NON, 1], 'le premier refusé gagne');
  refus([[60, 10], [400, 10]], [...NON, 2], 'hors de la maille');
  refus([[60, 10], [60.5, 12]], [...NON, 2], 'pas une cellule');
  for (const [quoi, j] of [['un seul jalon', [[60, 10]]], ['cinq', [[20, 10], [22, 10], [24, 10], [26, 10], [28, 10]]], ['aucun', []], ['sans liste', undefined], ['une liste plate', [60, 10, 60, 20]],
    ['trois nombres', [[60, 10, 1], [60, 20, 1]]], ['un texte', '60,10'], ['un nombre infini', [[60, 10], [Infinity, 10]]]]) refus(j, [...NON, 0], quoi);
  assert.deepEqual(commander(m, route([[60, 10], [60, 40]], { typeAppel: 'gisement' })).map(e => e.code), [34], 'une Route n\'a pas de typeAppel');
  // la borne est celle d'un Appel : attrait > 0, donc moins de 60 cellules du précédent
  refus([[60, 10], [60, 40], [120, 40]], [...LOINTAIN, 3], 'à 60 cellules tout juste');
  assert.deepEqual(commander(m, route([[60, 10], [60, 40], [60, 50], [119, 50]])).map(e => e.code), [], 'à 59');
  // sans jeton libre : « aucun jeton », après les jalons
  while (org.etat.jetons.some(j => j.etat === LIBRE)) commander(m, { type: 'appeler', org: 1, x: 40, y: 10 + org.etat.intentions.length });
  assert.deepEqual(commander(m, route([[60, 10], [60, 40]])).map(e => [e.raison, e.rang]), [['aucun jeton', undefined]]);
});

test('S1 § 2.8 et § 3.1 : dans la trame, le refus 33 porte le rang du jalon (a3) ; 34 garde l\'organisme, comme avant', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 1 }), lecteur = creerLecteur(), M = mondeDe(P), vus = [];
  avancerPartie(P, 5);
  for (const jalons of [[[57, 30], [57, 110]], [[57, 30], [57, 40], [44, 48], [57, 112]], [[57, 30], [0, 0]]]) {
    soumettreJoueur(P, route(jalons)); avancerPartie(P, 1);
    const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    for (let r = 0; r < F.EV_LIGNES; r++) { const b = r * F.EV_LARGEUR; if (v.evenements[b + F.EV_TYPE] === F.EVENEMENTS.refus) vus.push([v.evenements[b + F.EV_A1], v.evenements[b + F.EV_A2], v.evenements[b + F.EV_A3]]); }
    rendreTrame(P, t.buffer);
  }
  assert.equal(M.mur[110 * M.L + 57], 0); assert.equal(M.mur[112 * M.L + 57], 0);
  assert.deepEqual(vus, [[COMMANDES.appeler, 33, 2], [COMMANDES.appeler, 33, 4], [COMMANDES.appeler, 34, 1]]);
});

// ------------------------------------------------------------------------------------------- § 2.8 l'effet

// un corps à l'ouest, un mur vertical en x = 60 percé en bas, et un bras leurre : à 14 cellules du jalon 2, quand le jalon 1 en est à 32
const LEURRE = { murs: rect(60, 1, 60, 40), cellules: [[20, 10], ...rect(16, 8, 19, 12), ...rect(20, 8, 24, 9), ...rect(20, 11, 24, 12), ...rect(21, 10, 24, 10), ...rect(22, 13, 22, 44), ...rect(23, 44, 34, 44)] };
const JALONS = [[48, 12], [48, 44], [78, 44]];

test('S1 § 2.8 : une Route de 3 jalons autour d\'un mur — seul le jalon courant attire, dans le couloir du chemin montré : la formule du § 2.1 sur ce couloir ; atteint, le jalon passe au suivant au tic d\'atteinte, sans événement', async () => {
  const s = await scene(LEURRE), m = s.monde, org = s.org, L = m.L;
  assert.deepEqual(commander(m, route(JALONS)), []);
  const points = [plusProche(m, org, 12 * L + 48), ...JALONS.map(([x, y]) => y * L + x)], t = org.etat.intentions[0];
  assert.deepEqual([...t.jalons].slice(0, 2), [points[0] % L, Math.floor(points[0] / L)]);
  memeAttrait(org, attraitRoute(m, org, points, 1), 'à la pose');
  assert.equal(org.attrait[44 * L + 48], 0, 'le jalon 2 n\'attire pas encore');
  // le bras avance, une cellule avant le jalon : rien ne change de rang
  poser(m, org, rect(25, 12, 47, 12)); assert.deepEqual(s.seconde(), []); assert.equal(t.jalon, 1);
  memeAttrait(org, attraitRoute(m, org, points, 1), 'le bras avance');
  // le jalon 1 est occupé : au relevé de la seconde, le jalon 2 est courant et son attrait posé, au même tic
  poser(m, org, [[48, 12]]); assert.deepEqual(s.seconde(), [], 'un passage ne publie rien');
  assert.deepEqual([t.jalon, t.x, t.y, t.n, t.t0], [2, 48, 44, 1, 0]);
  memeAttrait(org, attraitRoute(m, org, points, 2), 'au passage');
  assert.ok(org.attrait[13 * L + 48] > PORTEE, 'le bras repart de son bout');
  assert.equal(org.attrait[44 * L + 78], 0, 'le jalon 3 n\'attire pas encore');
  poser(m, org, rect(48, 13, 48, 44)); assert.deepEqual(s.seconde(), []);
  assert.deepEqual([t.jalon, t.x, t.y], [3, 78, 44]); memeAttrait(org, attraitRoute(m, org, points, 3), 'au second passage');
  assert.deepEqual(etats(org).filter(e => e === PRIS).length, 1, 'toujours un seul jeton');
  poser(m, org, rect(49, 44, 78, 44));
  assert.deepEqual(s.seconde(), [['intentionAtteinte', 1]], 'le dernier jalon, sur le sol, finit en Explorer');
  assert.deepEqual([org.etat.intentions.length, etats(org).filter(e => e !== LIBRE).length], [0, 0]);
  assert.equal(org.attrait.some(a => a > 0), false);
});

test('S1 § 2.8 : le chemin d\'une étape en biais va, à longueur égale, par la voisine d\'indice le plus petit, et ne coupe pas le coin d\'un mur ; deux Routes vers le même point, l\'une après l\'autre, ont chacune le couloir de leur chemin', async () => {
  // (S1-2a1, après les mutations R6, R7 et R10 : les scènes d'avant n'ont que des étapes droites, et des Routes vers des points différents)
  const s = await scene({ murs: [[59, 20]], cellules: rect(20, 8, 30, 12) }), m = s.monde, org = s.org, L = m.L;
  const jalons = [[60, 20], [59, 45]], points = [plusProche(m, org, 20 * L + 60), 20 * L + 60, 45 * L + 59];
  assert.deepEqual(commander(m, route(jalons)), []); const t = org.etat.intentions[0];
  memeAttrait(org, attraitRoute(m, org, points, 1), 'une étape en biais');
  poser(m, org, chemin(m, points[0], points[1]).slice(1).map(i => [i % L, Math.floor(i / L)])); assert.deepEqual(s.seconde(), []); assert.equal(t.jalon, 2);
  assert.ok(!chemin(m, points[1], points[2]).includes(21 * L + 59), 'le mur en (59, 20) ferme la diagonale');
  memeAttrait(org, attraitRoute(m, org, points, 2), 'une étape qui part au coin d\'un mur');
  // levée ; une autre Route vers (59, 45), par une cellule déjà occupée du premier corps : son premier jalon se saute, son chemin part de lui
  commander(m, { type: 'rappeler', org: 1, tout: true }); assert.equal(org.attrait.some(a => a > 0), false);
  assert.deepEqual(commander(m, route([[20, 12], [59, 45]])), []); assert.deepEqual([org.etat.intentions[0].jalon, org.etat.intentions[0].n], [2, 2]);
  memeAttrait(org, attraitRoute(m, org, [12 * L + 20, 12 * L + 20, 45 * L + 59], 2), 'la seconde Route');
});

test('S1 § 2.8 et décision 155 f : là où le joueur ne pousse que sur ordre, un morceau délié n\'est pas le corps d\'où part une Route — son premier jalon se juge, et son chemin part, de la cellule reliée la plus proche ; ailleurs, le morceau compte', async () => {
  // (S1-2a1, après la mutation P10 : aucune scène d'avant n'avait de morceau délié)
  const delie = rect(60, 8, 64, 12);
  for (const pousseChoisie of [1, 0]) {
    const s = await scene({ cellules: [...rect(20, 8, 30, 12), ...delie], pousseChoisie }), m = s.monde, org = s.org, L = m.L;
    for (const [x, y] of delie) m.tDelie[y * L + x] = 0;
    const loin = commander(m, route([[92, 10], [92, 20]])).map(e => [e.code, e.rang]);   // à 62 cellules du corps relié, à 28 du morceau
    assert.deepEqual(loin, pousseChoisie ? [[33, 1]] : [], `le premier jalon à 62 cellules, pousseChoisie ${pousseChoisie}`);
    commander(m, { type: 'rappeler', org: 1, tout: true });
    assert.deepEqual(commander(m, route([[80, 10], [80, 20]])), []);
    assert.deepEqual(org.etat.intentions[0].jalons.slice(0, 2), pousseChoisie ? [30, 10] : [64, 10], `l'origine, pousseChoisie ${pousseChoisie}`);
  }
});

test('S1 § 2.8 et 158 c : aucun autre bord ne part — un bras plus près du jalon 2 que ne l\'est le jalon 1 n\'a aucun attrait ; un Appel au même endroit le ferait partir', async () => {
  const s = await scene(LEURRE), m = s.monde, org = s.org, L = m.L, bout = 44 * L + 35;
  commander(m, route(JALONS)); poser(m, org, rect(25, 12, 48, 12)); s.seconde();
  assert.equal(org.etat.intentions[0].jalon, 2);
  assert.equal(org.attrait[bout], 0, 'le bout du bras leurre, à 13 cellules du jalon 2');
  const c = await scene(LEURRE); poser(c.monde, c.org, rect(25, 12, 48, 12)); commander(c.monde, { type: 'appeler', org: 1, x: 48, y: 44 });
  assert.ok(c.org.attrait[bout] > PORTEE, 'contre-épreuve : sous un Appel, c\'est lui qui part'); assert.ok(c.org.attrait[13 * L + 48] < PORTEE);
  // aucune cellule libre qui touche le corps n'a d'attrait hors du couloir
  const o = org.etat.intentions[0].jalons, points = [o[1] * L + o[0], ...JALONS.map(([x, y]) => y * L + x)], hors = horsCouloir(m, points, 2);
  for (let a = 0; a < org.n; a++) for (let d = 0; d < 8; d++) { const j = org.liste[a] + m.voisin[d]; if (hors[j]) assert.equal(org.attrait[j], 0, `(${j % L}, ${Math.floor(j / L)})`); }
});

test('S1 § 2.8 : des jalons déjà occupés se sautent, à la pose comme en route ; une Route tenue en entier : « déjà là » (35) là où le joueur ne pousse que sur ordre, atteinte aussitôt ailleurs', async () => {
  const cellules = [[10, 28], ...rect(11, 28, 50, 28), ...rect(8, 26, 9, 30)];
  const s = await scene({ cellules, pousseChoisie: 1 }), m = s.monde, org = s.org;
  assert.deepEqual(commander(m, route([[30, 28], [48, 28], [48, 50]])), []);
  assert.deepEqual([org.etat.intentions[0].jalon, org.etat.intentions[0].x, org.etat.intentions[0].y], [3, 48, 50]);
  assert.deepEqual(commander(m, route([[30, 28], [48, 28]])).map(e => [e.raison, e.code]), [['déjà là', 35]]);
  const r = await scene({ cellules });
  assert.deepEqual(commander(r.monde, route([[30, 28], [48, 28]])).map(e => [e.type, e.epingle, e.x, e.y]), [['intentionAtteinte', 1, 48, 28]]);
  assert.deepEqual([r.org.etat.intentions.length, etats(r.org).filter(e => e !== LIBRE).length], [0, 0]);
  // en route : le jalon 1 pris, le 2 déjà au corps, le 3 est courant au même relevé
  const q = await scene({ cellules });
  commander(q.monde, route([[30, 40], [48, 28], [48, 50]])); poser(q.monde, q.org, rect(30, 29, 30, 40)); q.seconde();
  assert.equal(q.org.etat.intentions[0].jalon, 3);
});

test('S1 § 2.8 : le dernier jalon sur un gisement révélé finit en Prendre, à min(8 ; cellules) tenues ; sur le sol, en Explorer ; un gisement caché à la pose se révèle au toucher et finit en Prendre aussi ; un jalon de passage sur un flocon se passe à la première cellule', async () => {
  const g = { x: 60, y: 28, rayon: 2 }, passage = { x: 40, y: 28, rayon: 2 };
  const jouer = async (gisements, fin) => {
    const s = await scene({ cellules: rect(20, 26, 26, 30), gisements }), m = s.monde, org = s.org;
    commander(m, route([[40, 28], [60, 28]]));
    poser(m, org, rect(27, 28, 40, 28)); s.seconde(); assert.equal(org.etat.intentions[0].jalon, 2, 'le passage, à la première cellule');
    if (fin) fin(s);
    poser(m, org, rect(41, 28, 60, 28)); return s;
  };
  const s = await jouer([passage, g]), m = s.monde, org = s.org;
  assert.deepEqual(s.seconde(), [], 'trois cellules sur le flocon : pas encore pris');
  assert.equal(org.tenuesEpingles[0], 3);
  poser(m, org, [[59, 27], [60, 27], [61, 27], [59, 29]]); assert.deepEqual(s.seconde(), [], 'sept'); assert.equal(org.tenuesEpingles[0], 7);
  poser(m, org, [[60, 29]]); assert.deepEqual(s.seconde(), [['intentionAtteinte', 1]], 'huit : pris');
  // caché à la pose et tout le long du chemin : le corps le révèle en le touchant (sol.js), et la Route le prend
  let cache = -1; const c = await jouer([passage, { ...g, cache: true }], x => { cache = x.monde.etat.gisementsReveles[x.nums[1]] & 1; });
  assert.equal(cache, 0, 'caché quand le dernier jalon devient courant'); assert.equal(c.monde.etat.gisementsReveles[c.nums[1]] & 1, 1);
  assert.deepEqual(c.seconde(), [], 'révélé au toucher : pas encore pris');
  poser(c.monde, c.org, [[59, 27], [60, 27], [61, 27], [59, 29], [60, 29]]); assert.deepEqual(c.seconde(), [['intentionAtteinte', 1]]);
  const v = await jouer([passage]); assert.deepEqual(v.seconde(), [['intentionAtteinte', 1]], 'le sol : la première cellule suffit');
});

test('S1 § 2.8 : [Lever] lève toute la Route et verrouille un jeton 60 tics, à tout jalon ; lever tout aussi ; remplacer en fait un Appel, et une Route ne remplace pas', async () => {
  const s = await scene({ cellules: rect(10, 26, 16, 30) }), m = s.monde, org = s.org;
  commander(m, route([[30, 28], [30, 50], [60, 50]])); poser(m, org, rect(17, 28, 30, 28)); s.seconde();
  assert.equal(org.etat.intentions[0].jalon, 2);
  const t0 = m.tic;
  assert.deepEqual(commander(m, { type: 'rappeler', org: 1, epingle: 1 }), []);
  assert.deepEqual([org.etat.intentions.length, etats(org).filter(e => e === VERROUILLE).length, etats(org).filter(e => e === PRIS).length], [0, 1, 0]);
  assert.equal(org.etat.jetons.find(j => j.etat === VERROUILLE).fin, t0 + INTENTION.VERROU_JETON);
  assert.equal(org.attrait.some(a => a > 0), false, 'plus rien n\'attire');
  for (let k = 0; k < 7; k++) { s.seconde(); INTENTION.finirVerrous(m); }
  assert.deepEqual([org.etat.intentions.length, etats(org).every(e => e === LIBRE)], [0, true], 'aucun jalon ne revient');
  commander(m, route([[30, 50], [60, 50]])); const n = org.etat.intentions[0].n; assert.equal(n, 2);
  assert.deepEqual(commander(m, { type: 'remplacer', org: 1, epingle: n, ordre: 'route', jalons: [[40, 28], [60, 28]] }).map(e => e.code), [34], 'remplacer ne pose pas de Route');
  assert.deepEqual(commander(m, { type: 'remplacer', org: 1, epingle: n, x: 60, y: 28 }), []);
  const j = org.etat.jetons.find(x => x.etat === VERROUILLE); assert.deepEqual([j.x, j.y, j.type, org.etat.intentions.length], [60, 28, 2, 0]);
  commander(m, route([[30, 50], [60, 50]])); commander(m, { type: 'rappeler', org: 1, tout: true });
  assert.deepEqual([org.etat.intentions.length, etats(org).includes(PRIS)], [0, false]);
});

test('S1 § 2.8 et § 2.4 : l\'usure court sur le jalon courant — son compteur repart à chaque passage ; sans progrès vers lui depuis `usure` tics, toute la Route tombe, son jeton libre ; « d\'abord » passe d\'un jalon à l\'autre avec elle', async () => {
  const s = await scene({ cellules: rect(10, 26, 16, 30), usure: 50 }), m = s.monde, org = s.org;
  commander(m, route([[30, 28], [30, 50]])); commander(m, { type: 'prioriser', org: 1, epingle: 1 });
  for (let k = 0; k < 4; k++) assert.deepEqual(s.seconde(), []);
  assert.equal(org.sansProgres[0], 40);
  // le passage : le compteur, le record de distance et celui des tenues repartent du jalon 2
  poser(m, org, rect(17, 28, 30, 28)); assert.deepEqual(s.seconde(), []);
  assert.deepEqual([org.etat.intentions[0].jalon, org.sansProgres[0], org.meilleureDist[0], org.meilleuresTenues[0]], [2, 0, 22 * PAS, 0]);
  assert.equal(org.epingleDabord[0], 1, 'd\'abord reste à la Route');
  assert.ok(Math.abs(org.attrait[29 * m.L + 30] - (PORTEE + 1 + fenetreService(org) + INTENTION.MARGE_DABORD)) < 1e-9);
  for (let k = 0; k < 4; k++) assert.deepEqual(s.seconde(), [], `seconde ${k}`);
  assert.deepEqual(s.seconde(), [['epingleUsee', 1]]);
  assert.deepEqual([org.etat.intentions.length, etats(org).every(e => e === LIBRE), org.epingleDabord[0]], [0, true, 0]);
  assert.deepEqual([m.evenements.at(-1).x, m.evenements.at(-1).y], [30, 50], 'le jalon qui s\'est usé');
});

test('S1 § 2.8 sous le service « max » (Le dédale) : la portée moins la distance au jalon courant dans le couloir ; à côté d\'un Appel, le plus haut des deux ; passage et fin de même', async () => {
  const s = await scene({ ...LEURRE, service: 'max' }), m = s.monde, org = s.org, L = m.L;
  commander(m, route(JALONS));
  const points = [plusProche(m, org, 12 * L + 48), ...JALONS.map(([x, y]) => y * L + x)];
  memeAttrait(org, attraitRoute(m, org, points, 1, false), 'à la pose');
  poser(m, org, rect(25, 12, 48, 12)); assert.deepEqual(s.seconde(), []);
  assert.equal(org.etat.intentions[0].jalon, 2); memeAttrait(org, attraitRoute(m, org, points, 2, false), 'au passage');
  commander(m, { type: 'appeler', org: 1, x: 10, y: 30 });
  const d = champ(m, m.mur, [30 * L + 10]), r = attraitRoute(m, org, points, 2, false);
  memeAttrait(org, r.map((a, i) => Math.max(a, d[i] < LOIN ? PORTEE - d[i] / PAS : 0)), 'avec un Appel');
  assert.ok([org.sansProgres, org.meilleureDist, org.meilleuresTenues, org.tenuesEpingles, org.epingleDe].every(t => t.every(x => x === 0)), 'aucun compteur sous « max »');
  poser(m, org, rect(48, 13, 48, 44)); s.seconde(); poser(m, org, rect(49, 44, 78, 44));
  assert.deepEqual(s.seconde(), [['intentionAtteinte', 1]]);
});

// ------------------------------------------------------------------------------------------- trame, état, journal

test('S1 § 3.1 : le champ 50 d\'une Route — ordre 4, jalonCourant, nbJalons, les jalons (−1 au-delà), et seuil, tenues, sansProgres, reste du jalon courant ; le champ 9 montre le jalon courant', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], lecteur = creerLecteur();
  soumettreJoueur(P, { type: 'appeler', x: 50, y: 30 }); soumettreJoueur(P, route([[57, 32], [60, 40]]));
  const vus = new Set(); let finie = null;
  for (let t = 0; t < 1500 && finie === null; t++) {
    avancerPartie(P, 1);
    for (const e of evenements(P)) if (e.type === 'intentionAtteinte' && e.epingle === 2) finie = [e.x, e.y];
    const tr = prendreTrame(P), v = lecteur.lire(tr.buffer), r = org.etat.intentions.findIndex(e => e.type === ROUTE);
    if (r >= 0) {
      const e = org.etat.intentions[r], l = Array.from(v.ordres.slice(F.OR_LARGEUR * r, F.OR_LARGEUR * (r + 1)));
      vus.add(e.jalon);
      assert.deepEqual([l[F.OR_ORDRE], l[F.OR_JALON], l[F.OR_NB_JALONS]], [ROUTE, e.jalon, 2], `tic ${t}`);
      assert.deepEqual(l.slice(F.OR_X1, F.OR_SEUIL), [57, 32, 60, 40, -1, -1, -1, -1]);
      assert.deepEqual([l[F.OR_SEUIL], l[F.OR_TENUES], l[F.OR_SANS_PROGRES], l[F.OR_RESTE]], [1, org.tenuesEpingles[r], org.sansProgres[r], 300 - org.sansProgres[r]]);
      assert.deepEqual(Array.from(v.epingles.slice(F.EP_LARGEUR * r, F.EP_LARGEUR * (r + 1))), [2, e.x, e.y, ROUTE, 0]);
      assert.ok(l[F.OR_SERVIE] >= 0);
    }
    rendreTrame(P, tr.buffer);
  }
  assert.deepEqual([[...vus], finie], [[1, 2], [60, 40]], 'les deux jalons vus, puis la fin');
  // (S1-2a1, après la mutation U3) un jalon de passage sur un flocon révélé : 1 cellule à tenir, aucune tenue comptée ; le même, dernier : son seuil de Prendre
  const Q = creerPartie(lireLieu('detour'), { graine: 1 });   // (F2, en (37, 32), révélé ici à la main)
  mondeDe(Q).etat.gisementsReveles[2] |= 1;
  const ligne = jalons => {
    soumettreJoueur(Q, { type: 'rappeler', tout: true }); soumettreJoueur(Q, route(jalons)); avancerPartie(Q, 1);
    const tr = prendreTrame(Q), l = Array.from(lecteur.lire(tr.buffer).ordres.slice(0, F.OR_LARGEUR)); rendreTrame(Q, tr.buffer);
    return [l[F.OR_ORDRE], l[F.OR_JALON], l[F.OR_SEUIL], l[F.OR_TENUES]];
  };
  assert.deepEqual(ligne([[37, 32], [57, 32]]), [ROUTE, 1, 1, 0], 'de passage'); avancerPartie(Q, 60);
  assert.deepEqual(ligne([[57, 20], [37, 32]]), [ROUTE, 2, 8, 0], 'dernier, courant à la pose : son premier jalon est sous le cœur');
});

test('S1 § 2.8 : une Route au Détour, graine 1 — chaque cellule née pendant qu\'elle est seule est dans son couloir ou sur un flocon touché ; la matière est gardée', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], L = M.L, m0 = matiere(M, 0);
  avancerPartie(P, 60); evenements(P);
  // (refondu, décision 199 b : une Route suit son tracé, 77 cellules y suffisent ; un quatrième jalon, le minimum de 100 inchangé. Forme d'avant : [[40, 30], [34, 50], [57, 72]])
  soumettreJoueur(P, route([[40, 30], [34, 50], [57, 72], [80, 60]])); avancerPartie(P, 1);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus'), []);
  const t = org.etat.intentions[0], pts = []; for (let k = 0; k < t.jalons.length; k += 2) pts.push(t.jalons[k + 1] * L + t.jalons[k]);
  let avant = Uint8Array.from(M.proprio), nees = 0, dehors = 0; const rangs = new Set(), couloirs = [null];
  for (let k = 1; k < pts.length; k++) couloirs.push(horsCouloir(M, pts, k));
  for (let k = 0; k < 2400 && org.etat.intentions.length > 0; k++) {
    const rang = t.jalon; rangs.add(rang); avancerPartie(P, 1); evenements(P);
    for (let i = 0; i < M.N; i++) if (M.proprio[i] === 1 && avant[i] !== 1) { nees++; if (couloirs[Math.max(rang, 1)][i] && M.gisement[i] === 0) dehors++; }
    avant = Uint8Array.from(M.proprio);
  }
  assert.ok(nees > 100, `${nees} cellules nées`); assert.equal(dehors, 0, `${dehors} cellules nées hors du couloir`);
  assert.ok(rangs.has(2), `jalons parcourus : ${[...rangs]}`);
  assert.ok(Math.abs(matiere(M, 0) - m0) <= 1e-9 * Math.max(1, m0), 'matière');
});

test('S1 § 2.8 : l\'état d\'une Route se garde — instantané et restauration, sauvegarde du jeu, journal rejoué, avec une Route posée et une autre commande en attente, au bit près ; la liste des jalons du joueur est copiée', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 2 }), jalons = [[57, 32], [40, 40], [40, 60]];
  avancerPartie(P, 120); soumettreJoueur(P, route(jalons)); jalons[0][0] = 3; jalons.length = 1;
  assert.deepEqual(journal(P).at(-1).commande.jalons, [[57, 32], [40, 40], [40, 60]], 'le journal garde sa copie');
  const j = journal(P); j.at(-1).commande.jalons[0][0] = 5; assert.deepEqual(journal(P).at(-1).commande.jalons[0], [57, 32], 'et en rend une');
  let vu2 = false;
  for (let t = 0; t < 1500 && !vu2; t++) { avancerPartie(P, 1); vu2 = mondeDe(P).organismes[1].etat.intentions[0]?.jalon === 2; }
  assert.ok(vu2, 'le jalon 2 est courant');
  soumettreJoueur(P, route([[57, 34], [70, 44]]));   // en attente à la sauvegarde
  const M = mondeDe(P), s = JSON.parse(JSON.stringify(instantane(M)));
  const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon); const Q = restaurerPartie(lireLieu('detour'), tampon);
  const R = creerPartie(lireLieu('detour'), { graine: 2 }), N = mondeDe(creerPartie(lireLieu('detour'), { graine: 2 }));
  restaurer(N, s); assert.equal(empreinteMonde(N), empreinteMonde(M));
  let k = 0; const J = journal(P);
  for (let t = 0; t < M.tic; t++) { while (k < J.length && J[k].tic === t) soumettreJoueur(R, J[k++].commande); avancerPartie(R, 1); }
  while (k < J.length) soumettreJoueur(R, J[k++].commande);
  for (let t = 0; t < 400; t++) { avancerPartie(P, 1); avancerPartie(Q, 1); avancerPartie(R, 1); if (t % 50 === 49) { assert.equal(empreintePartie(Q), empreintePartie(P), `sauvegarde, ${t}`); assert.equal(empreintePartie(R), empreintePartie(P), `journal, ${t}`); } }
  assert.equal(M.organismes[1].etat.intentions.some(t => t.type === ROUTE && t.jalons[2] === 57 && t.jalons[3] === 34), true, 'la seconde Route est posée');
});

test('S1 § 2.8 : dans une jumelle, deux Routes d\'essai qui portent le même numéro gardent chacune son couloir ; la partie ne bouge pas', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 1 }), M = mondeDe(P), J = creerJumelle(P), o = J.monde.organismes[1];
  avancerPartie(P, 60); const e0 = empreintePartie(P), vus = [];
  for (const jalons of [[[57, 34], [70, 44]], [[40, 30], [70, 44]], [[57, 34], [70, 44]]]) {
    copierDans(J, P); soumettre(J.monde, route(jalons)); avancerJumelle(J, 11);
    const seule = mondeDe(creerPartie(lireLieu('detour'), { graine: 1 })); restaurer(seule, instantane(M)); soumettre(seule, route(jalons));
    for (let t = 0; t < 11; t++) avancer(seule);
    assert.equal(o.etat.intentions[0].n, 1); vus.push(Array.from(o.attrait));
    assert.deepEqual(Array.from(o.attrait), Array.from(seule.organismes[1].attrait));
  }
  assert.deepEqual(vus[0], vus[2]); assert.notDeepEqual(vus[0], vus[1]); assert.equal(empreintePartie(P), e0);
});

// ------------------------------------------------------------------------------------------- l'aperçu

/** La vue de la dernière trame de la partie (copiée par le lecteur du test), et la partie. */
function vueDe(nom, graine, tics) {
  const P = creerPartie(lireLieu(nom), { graine }), lecteur = creerLecteur(); avancerPartie(P, tics); evenements(P);
  const t = prendreTrame(P); return { P, M: mondeDe(P), vue: lecteur.lire(t.buffer) };
}

test('S1 § 2.8 et 158 c : l\'aperçu montre le chemin entier avant le clic — du bout du corps au dernier jalon, étape par étape, celui que la logique suit — et l\'accepte comme elle', async () => {
  const { apercuRoute } = await import('../src/interface/route.js');
  const { P, M, vue } = vueDe('dedale', 1, 60), L = M.L, org = M.organismes[1], jalons = [[80, 62], [62, 84], [38, 62], [30, 62]];
  const a = apercuRoute(vue, jalons);
  assert.equal(a.refus, null, JSON.stringify(a.refus)); assert.equal(a.etapes.length, 4);
  const pts = [plusProche(M, org, jalons[0][1] * L + jalons[0][0]), ...jalons.map(([x, y]) => y * L + x)];
  for (let k = 0; k < 4; k++) assert.deepEqual([...a.etapes[k].cellules], chemin(M, pts[k], pts[k + 1]), `étape ${k + 1}`);
  assert.deepEqual([...a.chemin], a.etapes.flatMap((e, k) => [...e.cellules].slice(k === 0 ? 0 : 1)), 'le chemin entier, chaque jalon une fois');
  assert.deepEqual(a.jalons.map(j => [j.rang, j.x, j.y, j.refus]), jalons.map(([x, y], k) => [k + 1, x, y, 0]));
  soumettreJoueur(P, route(jalons)); avancerPartie(P, 1);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus'), []);
  assert.deepEqual([...org.etat.intentions[0].jalons].slice(0, 2), [pts[0] % L, Math.floor(pts[0] / L)], 'la même origine');
});

test('S1 § 2.8 et décision 155 f : l\'aperçu part du corps relié, jamais d\'un morceau délié plus proche — la même origine que la commande', async () => {
  // (S1-2a1, après la mutation A4 : aucune scène de l'aperçu n'avait de morceau délié)
  const { apercuRoute } = await import('../src/interface/route.js');
  const P = creerPartie(lireLieu('detour'), { graine: 1 }), M = mondeDe(P), org = M.organismes[1], L = M.L, morceau = rect(90, 20, 93, 23), jalons = [[88, 40], [80, 50]];
  avancerPartie(P, 21); poser(M, org, morceau); avancerPartie(P, 10); evenements(P);
  const reste = morceau.filter(([x, y]) => M.proprio[y * L + x] === 1);
  assert.ok(reste.length > 0 && reste.every(([x, y]) => M.tDelie[y * L + x] >= 0), 'le morceau est là, délié');
  const tr = prendreTrame(P), a = apercuRoute(creerLecteur().lire(tr.buffer), jalons), o = plusProche(M, org, 40 * L + 88);
  assert.equal(a.refus, null); assert.equal(a.etapes[0].cellules[0], o, 'le bout du corps relié');
  assert.ok(reste.some(([x, y]) => Math.max(Math.abs(x - 88), Math.abs(y - 40)) < Math.max(Math.abs(o % L - 88), Math.abs(Math.floor(o / L) - 40))), 'le morceau est plus près');
  soumettreJoueur(P, route(jalons)); avancerPartie(P, 1);
  assert.deepEqual(org.etat.intentions[0].jalons.slice(0, 2), [o % L, Math.floor(o / L)], 'la commande aussi');
});

test('S1 § 2.8 et 158 c : l\'aperçu dit chaque jalon refusé en son lieu et sa cause — hors de portée, mur, hors de la maille — et montre la suite depuis le dernier jalon accepté ; le premier refusé est celui de la commande', async () => {
  const { apercuRoute, CAUSES_JALON } = await import('../src/interface/route.js');
  const { P, M, vue } = vueDe('dedale', 1, 60);
  assert.equal(M.mur[62 * M.L + 75], 0); assert.equal(M.mur[75 * M.L + 62], 1);
  const a = apercuRoute(vue, [[80, 62], [62, 75], [10, 62], [84, 70]]);
  assert.deepEqual(a.jalons.map(j => [j.rang, j.refus, j.cause]), [[1, 0, null], [2, 34, CAUSES_JALON.mur], [3, 33, CAUSES_JALON.portee], [4, 0, null]]);
  assert.deepEqual(a.refus, { rang: 2, code: 34, cause: CAUSES_JALON.mur });
  assert.deepEqual(a.etapes.map(e => [e.rang, e.depuis, e.accepte]), [[1, 0, true], [3, 1, false], [4, 1, true]], 'un chemin vers le jalon trop loin aussi : le joueur voit pourquoi');
  assert.ok(a.etapes[1].longueur >= PORTEE && a.etapes[2].longueur < PORTEE);
  soumettreJoueur(P, route([[80, 62], [62, 75], [10, 62], [84, 70]])); avancerPartie(P, 1);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus').map(e => [e.rang, e.code]), [[2, 34]]);
  assert.deepEqual(apercuRoute(vue, [[80, 62], [500, 1]]).refus, { rang: 2, code: 34, cause: CAUSES_JALON.maille });
  // en cours de tracé : un seul jalon n'est pas encore une Route, mais se montre ; cinq sont trop
  const un = apercuRoute(vue, [[80, 62]]); assert.deepEqual([un.refus, un.complete, un.etapes.length], [null, false, 1]);
  const cinq = apercuRoute(vue, [[80, 62], [82, 62], [84, 62], [84, 64], [84, 66]]);
  assert.deepEqual([cinq.refus, cinq.complete], [{ rang: 0, code: 34, cause: CAUSES_JALON.nombre }, false]);
  soumettreJoueur(P, route([[80, 62], [82, 62], [84, 62], [84, 64], [84, 66]])); avancerPartie(P, 1);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus').map(e => [e.rang, e.code]), [[0, 34]], 'la commande dit de même');
  assert.deepEqual(apercuRoute(vue, []).etapes, []);
});

test('S1-17 (refus) : au Détour, à La lampe et au Dédale, sur 300 Routes tirées au sort, le jalon que la commande refuse et son rang sont ceux de l\'aperçu, n sur n', async () => {
  const { apercuRoute } = await import('../src/interface/route.js');
  let refusees = 0, portees = 0, acceptees = 0;
  for (const nom of ['detour', 'lampe', 'dedale']) {
    const { M, vue } = vueDe(nom, 3, 240), org = M.organismes[1];
    let a = 7; const hasard = () => { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
    for (let k = 0; k < 100; k++) {
      const jalons = []; let x = org.liste[0] % M.L, y = Math.floor(org.liste[0] / M.L);
      for (let q = 0, nb = 2 + Math.floor(3 * hasard()); q < nb; q++) { const d = 25 + 45 * hasard(), w = 2 * Math.PI * hasard(); x = Math.max(0, Math.min(M.L - 1, Math.round(x + d * Math.cos(w)))); y = Math.max(0, Math.min(M.H - 1, Math.round(y + d * Math.sin(w)))); jalons.push([x, y]); }
      const v = apercuRoute(vue, jalons), n0 = org.etat.numeroIntention, e = commander(M, route(jalons));
      const dit = e.filter(q => q.type === 'refus').map(q => [q.rang, q.code]);
      assert.deepEqual(dit, v.refus === null ? [] : [[v.refus.rang, v.refus.code]], `${nom}, Route ${JSON.stringify(jalons)}`);
      if (dit.length === 0) acceptees++; else { refusees++; if (dit[0][1] === 33) portees++; }
      if (org.etat.numeroIntention > n0) { INTENTION.leverTout(M, org); for (const j of org.etat.jetons) { j.etat = LIBRE; j.fin = -1; } }
    }
  }
  assert.ok(portees >= 30 && acceptees >= 10 && refusees >= 100, JSON.stringify({ refusees, portees, acceptees }));
});

test('S1 § 2.8 : l\'aperçu ne change pas la vue, ne lit que la trame, et rend des objets neufs', async () => {
  const { apercuRoute } = await import('../src/interface/route.js');
  const { vue } = vueDe('lampe', 1, 120), octets = () => Buffer.from(vue.proprio).toString('base64') + Buffer.from(Uint8Array.from(vue.epingles)).toString('base64');
  const o = octets(), a = apercuRoute(vue, [[57, 30], [57, 45]]), copie = JSON.stringify(a);
  apercuRoute(vue, [[40, 30], [30, 45]]);
  assert.equal(JSON.stringify(a), copie, 'le premier aperçu ne bouge pas'); assert.equal(octets(), o);
});

test('S1 § 2.8 et J1-21 (contre-épreuve de S1-2c1, D3) : le chemin seul, écrit dans une liste reprise, est celui de l\'aperçu — jalons refusés compris, d\'une maille à l\'autre, et la liste ne garde rien du chemin d\'avant', async () => {
  const { apercuRoute, cheminRouteDans } = await import('../src/interface/route.js');
  const vues = ['detour', 'dedale'].map(nom => vueDe(nom, 1, 60).vue), liste = [];
  assert.notEqual(vues[0].N, vues[1].N, 'deux mailles');
  let a = 11, plus = 0, refus = 0; const hasard = n => { a = (a * 1103515245 + 12345) % 2147483648; return Math.floor(a / 2147483648 * n); };
  for (let k = 0; k < 120; k++) {
    const vue = vues[k % 2], jalons = Array.from({ length: hasard(6) }, () => [hasard(vue.W), hasard(vue.H)]), v = apercuRoute(vue, jalons), avant = liste.length;
    assert.equal(cheminRouteDans(vue, jalons, liste), liste); assert.deepEqual(liste, v.chemin, JSON.stringify(jalons));
    if (liste.length < avant) plus++; if (v.refus !== null && v.chemin.length > 0) refus++;
  }
  assert.ok(plus >= 20 && refus >= 20, JSON.stringify({ plus, refus }));
});

// ---- six gardes que rien n'éprouvait (m4 de contre-s1-2a1.md : K6, K7, K8, K9, K12, K18), l'aperçu et la commande sur les mêmes scènes

/** Le bruit de longueur d'une partie (src/logique/lieux/charger.js) ; les autres petites scènes n'en ont pas. */
const BRUIT = 0.15;
/** Ce que l'aperçu lit d'une trame (cellules, murs, cœurs), écrit depuis une petite scène. */
function vueScene(m, org) {
  const proprio = Uint8Array.from(m.proprio, (p, i) => (m.mur[i] ? F.PROPRIO_MUR : p)), coeurs = new Int16Array(F.CO_LIGNES * F.CO_LARGEUR).fill(-1);
  org.etat.coeurs.forEach((c, r) => { coeurs[r * F.CO_LARGEUR + F.CO_X] = c.cellule % m.L; coeurs[r * F.CO_LARGEUR + F.CO_Y] = Math.floor(c.cellule / m.L); });
  return { W: m.L, H: m.H, N: m.N, proprio, coeurs };
}

test('S1 § 2.8 et m4 de contre-s1-2a1.md : un jalon à 60 cellules tout juste est refusé 33, à 59 il passe — le premier depuis le corps, le suivant depuis le jalon d\'avant ; de même dans l\'aperçu, avec et sans le bruit de longueur', async () => {
  // (K6 : la scène des refus n'avait à « 60 tout juste » qu'un jalon derrière un mur, donc plus loin)
  const { apercuRoute } = await import('../src/interface/route.js');
  for (const bruitLongueur of [0, BRUIT]) {
    const s = await scene({ L: 160, cellules: rect(10, 8, 16, 12), bruitLongueur }), m = s.monde, org = s.org;
    for (const [jalons, attendu] of [[[[76, 10], [76, 20]], [[33, 1]]], [[[40, 10], [100, 10]], [[33, 2]]], [[[40, 10], [40, 50], [100, 50]], [[33, 3]]], [[[75, 10], [134, 10]], []]]) {
      const v = apercuRoute(vueScene(m, org), jalons), dit = commander(m, route(jalons)).map(e => [e.code, e.rang]);
      assert.deepEqual(dit, attendu, `${JSON.stringify(jalons)}, bruit ${bruitLongueur}`);
      assert.deepEqual(v.refus === null ? [] : [[v.refus.code, v.refus.rang]], attendu, `l'aperçu, ${JSON.stringify(jalons)}, bruit ${bruitLongueur}`);
    }
  }
});

test('S1 § 2.8 et m4 : sans jeton libre, une Route au jalon refusé dit son jalon et son rang, non « aucun jeton » : le joueur corrige d\'abord ce qu\'il a tracé', async () => {
  // (K7 : l'essai des refus ne vidait la réserve que devant une Route aux jalons bons)
  const s = await scene({ cellules: rect(10, 26, 16, 30), murs: [[40, 40]] }), m = s.monde, org = s.org;
  while (org.etat.jetons.some(j => j.etat === LIBRE)) assert.deepEqual(commander(m, { type: 'appeler', org: 1, x: 40, y: 10 + org.etat.intentions.length }), []);
  const dit = jalons => commander(m, route(jalons)).map(e => [e.raison, e.rang]);
  assert.deepEqual([dit([[40, 28], [110, 28]]), dit([[40, 28], [40, 40]]), dit([[40, 28], [60, 28]])], [[['jalon hors de portée', 2]], [['ordre invalide', 2]], [['aucun jeton', undefined]]]);
});

test('S1 § 2.8 et m4 : deux bras à égale distance du premier jalon — l\'origine est la cellule du plus petit indice, dans la commande comme dans l\'aperçu, quel que soit l\'ordre où le corps les a pris ; le chemin montré est celui du couloir', async () => {
  // (K8 et K9 : aucune scène n'avait deux cellules à égalité, et le chemin montré aurait quitté celui de la commande)
  const { apercuRoute } = await import('../src/interface/route.js');
  const haut = rect(21, 26, 26, 26), bas = rect(21, 30, 26, 30), tronc = [[20, 28], [20, 27], [20, 29], [20, 26], [20, 30]], jalons = [[40, 28], [40, 45]];
  for (const cellules of [[...tronc, ...bas, ...haut], [...tronc, ...haut, ...bas]]) {
    const s = await scene({ cellules }), m = s.monde, org = s.org, L = m.L, d = champ(m, m.mur, [28 * L + 40]);
    assert.equal(d[26 * L + 26], d[30 * L + 26], 'les deux bouts, à égalité');
    const v = apercuRoute(vueScene(m, org), jalons);
    assert.deepEqual(commander(m, route(jalons)), []); assert.deepEqual(org.etat.intentions[0].jalons.slice(0, 2), [26, 26], 'la commande');
    assert.equal(v.etapes[0].cellules[0], 26 * L + 26, 'l\'aperçu');
    const points = [26 * L + 26, 28 * L + 40, 45 * L + 40];
    assert.deepEqual([...v.etapes[0].cellules], chemin(m, points[0], points[1])); memeAttrait(org, attraitRoute(m, org, points, 1), 'le couloir part du même bout');
  }
});

test('S1 § 2.8 et m4 : sous le bruit de longueur d\'un lieu (0,15), le couloir garde ses 6 cellules en pas nominaux — celles de l\'écran — et seule la distance au jalon, dedans, suit le bruit', async () => {
  // (K12 : toutes les petites scènes avaient un bruit nul)
  assert.equal(mondeDe(creerPartie(lireLieu('detour'), { graine: 1 })).bruitLongueur, BRUIT, 'le bruit du Détour');
  const s = await scene({ ...LEURRE, bruitLongueur: BRUIT }), m = s.monde, org = s.org, L = m.L;
  assert.ok(m.facteurLongueur.some(f => f > 1.1) && m.facteurLongueur.some(f => f < 0.9), 'des longueurs bruitées');
  assert.deepEqual(commander(m, route(JALONS)), []);
  const points = [plusProche(m, org, 12 * L + 48), ...JALONS.map(([x, y]) => y * L + x)];
  memeAttrait(org, attraitRoute(m, org, points, 1), 'à la pose');
  poser(m, org, rect(25, 12, 48, 12)); assert.deepEqual(s.seconde(), []); assert.equal(org.etat.intentions[0].jalon, 2);
  memeAttrait(org, attraitRoute(m, org, points, 2), 'au passage');
});

test('S1 § 2.8, décision 155 f et m4 : un pas en diagonale entre des cellules d\'un autre, ou au coin d\'un mur, ne relie pas le corps — l\'aperçu part du même bout que la commande', async () => {
  // (K18 : aucune scène de l'aperçu n'avait un morceau qui touche le corps par un coin fermé)
  const { apercuRoute } = await import('../src/interface/route.js');
  const jalons = [[70, 31], [70, 45]], bout = rect(31, 31, 40, 31);   // le corps finit en (30, 30) ; le morceau commence en (31, 31), par le coin
  for (const [autre, murs, relie, quoi] of [[[[31, 30], [30, 31]], [], false, 'deux coins à un autre'], [[[31, 30]], [], false, 'un coin à un autre'], [[], [[30, 31]], false, 'un coin au mur'], [[], [], true, 'deux coins libres']]) {
    const s = await scene({ murs, cellules: [...rect(20, 28, 29, 32), [30, 30], ...bout], pousseChoisie: 1 }), m = s.monde, org = s.org, L = m.L;
    poser(m, creerCorps(m, { nom: 'autre' }), autre); composerCorps(m);
    assert.equal(m.tDelie[31 * L + 40] < 0, relie, `${quoi} : la logique`);
    const v = apercuRoute(vueScene(m, org), jalons); assert.deepEqual(commander(m, route(jalons)), []);
    assert.deepEqual(org.etat.intentions[0].jalons.slice(0, 2), relie ? [40, 31] : [30, 30], `${quoi} : la commande`);
    assert.equal(v.etapes[0].cellules[0], relie ? 31 * L + 40 : 30 * L + 30, `${quoi} : l'aperçu`);
  }
});

// ------------------------------------------------------------------------------------------- l'automate à l'écran

test('S1 § 2.8 et décision 90 e : l\'automate à l\'écran lit la notion route d\'une commande qui porte l\'ordre', async () => {
  const { notionDeCommandeEcran } = await import('../src/interface/automates/ecran.js');
  assert.equal(notionDeCommandeEcran(route([[1, 1], [2, 2]])), 'route');
  assert.equal(notionDeCommandeEcran({ type: 'appeler', x: 1, y: 1, ordre: 'explorer' }), 'appel');
  assert.equal(notionDeCommandeEcran({ type: 'appeler', x: 1, y: 1, ordre: 'tenir' }), 'tenir');
});
