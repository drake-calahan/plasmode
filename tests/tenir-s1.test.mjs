// Sprint S1, lot S1-1b, paire T (docs/v2/s1/SPEC.md § 2.6 réduit au champ ordre, § 2.7 sans coupe ; décision 151 a, c et f ;
// S1-13, S1-16 b) : Tenir.
// - § 2.6 `appeler` et `remplacer` portent un champ facultatif `ordre` : absent ou « defaut », la règle d'avant (au bit
//   près) ; « tenir », l'épingle de type 6. Tout autre ordre, ou une cible qui ne convient pas (ni une cellule de son corps,
//   ni un gisement révélé où il en a une), est refusé 'ordre invalide' (34). Remplacer garde l'ordre de l'épingle qu'il
//   remplace, sauf si la commande en donne un.
// - § 2.7 un jeton pris tant que Tenir tient ; jamais atteinte, jamais usée ; lever verrouille le jeton 60 tics. Sur son
//   corps : dans Z, le disque euclidien de rayon 6 (murs ignorés), les veines descendent 4 fois moins vite (masqueDescente) ;
//   l'épingle n'attire pas. Sur un gisement non vide : elle attire, avant comme après la tenue.
// Mutations qui doivent faire échouer un essai : FACTEUR_TENIR à 1 ; rayon 5 ou 7 ; Z en carré ; Z qui déborde sur une autre
// souche ; Tenir atteinte à la tenue ; Tenir usée ; l'attrait éteint sur un gisement ; l'attrait allumé sur le corps ; Tenir
// posée sur le sol libre ; remplacer qui perd l'ordre ; l'ordre inconnu accepté ; la notion ignorée.
import './aides/contact-avant-253.mjs';   // (décision 253 a) ses parties se rejouent sur le lieu où elles ont été vues ; à importer en premier
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { soumettre, matiere } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { RAISONS } from '../src/logique/commandes.js';
import { verifierLieu } from '../src/logique/lieux/charger.js';
import * as INTENTION from '../src/logique/intention.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, empreintePartie, etatPartie, prendreTrame, rendreTrame, copierEtat, tailleEtat, restaurerPartie } from '../src/jeu/partie.js';
import { TYPES_EPINGLE, RAISONS as RAISONS_TRAME, OR_ORDRE, OR_RESTE, OR_SEUIL, OR_TENUES, OR_DABORD, EP_TYPE, EVENEMENTS, COMMANDES } from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerScripteLieu } from '../tools/automates/scriptes.mjs';
import { lireLieu, petiteScene, poser, oter, coeurEn } from './aides/s1.mjs';

const PRIS = 1, VERROUILLE = 3;
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const etats = org => org.etat.jetons.map(j => j.etat);
const epingles = org => org.etat.intentions.map(t => [t.n, t.x, t.y, t.type]);
/** Soumet la commande et joue les commandes seules (l'étape « commandes » de l'ordre du tic). */
async function commander(m, c) {
  const e0 = m.evenements.length;
  soumettre(m, c); m.etapes.find(e => e.nom === 'commandes').fonction(m);
  return m.evenements.slice(e0);
}

/** Une scène de service relatif, notions ouvertes : un corps de 21 × 5 cellules, un gisement (45, 15) de rayon 2 et un autre (14, 15), sous le corps. */
async function scene({ notions = null, usure = 300, service = 'relatif', murs = [] } = {}) {
  const s = petiteScene({ L: 70, H: 40, murs });
  s.pris = poserGisement(s.monde, { x: 14, y: 15, rayon: 2, quantite: 40, k: 0 });
  s.libre = poserGisement(s.monde, { x: 45, y: 15, rayon: 2, quantite: 40, k: 0 });
  poser(s.monde, s.org, rect(20, 13, 40, 17)); coeurEn(s.monde, s.org, 30, 15);
  for (let i = 0; i < s.monde.N; i++) s.org.revele[i] = 1;
  for (const g of [s.pris, s.libre]) s.monde.etat.gisementsReveles[g] |= 1;
  s.monde.notions = notions;
  INTENTION.installerService(s.monde, { service, usure });
  const { releverTenues } = await import('../src/logique/tenue.js');
  s.seconde = () => {
    const m = s.monde, e0 = m.evenements.length;
    m.tic = Math.floor(m.tic / 10) * 10; releverTenues(m);
    m.tic += 9; INTENTION.verifierIntentions(m); m.tic += 1;
    return m.evenements.slice(e0).map(e => e.type);
  };
  return s;
}

test('S1 § 2.6 : ordre — absent ou « defaut », la règle d\'avant ; « tenir » sur son corps, l\'épingle de type 6 et un jeton pris ; tout autre ordre, le sol libre ou un gisement sans cellule à soi : refus « ordre invalide » (34)', async () => {
  assert.equal(INTENTION.TYPE_TENIR, 6);
  assert.equal(RAISONS['ordre invalide'], 34);
  const s = await scene(), m = s.monde;
  assert.deepEqual((await commander(m, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir' })).map(e => e.type), []);
  assert.deepEqual(epingles(s.org), [[1, 25, 15, 6]]);
  assert.deepEqual(etats(s.org).filter(e => e === PRIS).length, 1);
  for (const [quoi, c] of [['le sol libre', { x: 30, y: 25, ordre: 'tenir' }], ['un gisement sans cellule à soi', { x: 45, y: 15, ordre: 'tenir' }],
    ['un ordre inconnu', { x: 30, y: 25, ordre: 'route' }], ['un ordre qui n\'est pas une chaîne', { x: 30, y: 25, ordre: 6 }]]) {
    const avant = JSON.stringify([epingles(s.org), etats(s.org)]);
    const ev = await commander(m, { type: 'appeler', org: 1, ...c });
    assert.deepEqual(ev.map(e => [e.type, e.raison, e.code]), [['refus', 'ordre invalide', 34]], quoi);
    assert.equal(JSON.stringify([epingles(s.org), etats(s.org)]), avant, `${quoi} : rien ne change`);
  }
  // à l'acte II, l'Appel de soin n'a pas d'ordre
  m.etat.acte = 2;
  assert.deepEqual((await commander(m, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir', typeAppel: 'soin' })).map(e => e.raison), ['ordre invalide']);
  m.etat.acte = 1;
  // un gisement révélé où il a une cellule, même hors de cette cellule
  naitre(m, s.org, 15 * 70 + 43, 1);
  await commander(m, { type: 'appeler', org: 1, x: 46, y: 15, ordre: 'tenir' });
  assert.deepEqual(epingles(s.org).at(-1), [2, 46, 15, 6]);
  // sans jeton : « aucun jeton » ; « defaut » : le type tiré de la cible
  assert.deepEqual((await commander(m, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir' })).map(e => e.raison), ['aucun jeton']);
  const d = await scene();
  await commander(d.monde, { type: 'appeler', org: 1, x: 45, y: 15, ordre: 'defaut' });
  await commander(d.monde, { type: 'appeler', org: 1, x: 30, y: 25 });
  assert.deepEqual(epingles(d.org), [[1, 45, 15, 1], [2, 30, 25, 2]]);
});

test('S1 § 2.6 et 151 f : la notion tenir fermée refuse « notion fermée » (1), après l\'organisme et avant la cible ; ouverte, Tenir se pose', async () => {
  const s = await scene({ notions: ['appel'] }), m = s.monde;
  assert.deepEqual((await commander(m, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir' })).map(e => [e.raison, e.code]), [['notion fermée', 1]]);
  assert.deepEqual((await commander(m, { type: 'appeler', org: 9, x: 25, y: 15, ordre: 'tenir' })).map(e => e.raison), ['organisme inconnu']);
  assert.deepEqual((await commander(m, { type: 'appeler', org: 1, x: 30, y: 25, ordre: 'tenir' })).map(e => e.raison), ['notion fermée']);
  assert.deepEqual((await commander(m, { type: 'appeler', org: 1, x: 30, y: 25, ordre: 'route' })).map(e => e.raison), ['ordre invalide'], 'un ordre inconnu n\'est pas une notion');
  await commander(m, { type: 'appeler', org: 1, x: 30, y: 25 });
  const n = s.org.etat.intentions[0].n;
  assert.deepEqual((await commander(m, { type: 'remplacer', org: 1, epingle: n, x: 25, y: 15, ordre: 'tenir' })).map(e => e.raison), ['notion fermée']);
  const o = await scene({ notions: ['appel', 'tenir'] });
  assert.deepEqual((await commander(o.monde, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir' })).map(e => e.type), []);
  assert.equal(o.org.etat.intentions[0].type, 6);
});

test('S1 § 2.7 : Tenir n\'est jamais atteinte ni usée ; lever verrouille son jeton 60 tics ; remplacer garde l\'ordre, sauf si la commande en donne un', async () => {
  const s = await scene({ usure: 30 }), m = s.monde, org = s.org;
  await commander(m, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir' });
  for (let k = 0; k < 40; k++) assert.deepEqual(s.seconde(), [], `seconde ${k}`);
  assert.deepEqual(epingles(org), [[1, 25, 15, 6]]);
  assert.equal(org.sansProgres[0], 0);
  // sur le gisement pris, tenu (plus de 8 cellules) : elle reste aussi
  poser(m, org, rect(12, 13, 19, 17));
  await commander(m, { type: 'appeler', org: 1, x: 14, y: 15, ordre: 'tenir' });
  for (let k = 0; k < 40; k++) assert.deepEqual(s.seconde(), [], `seconde ${k}, le gisement tenu`);
  assert.deepEqual(epingles(org), [[1, 25, 15, 6], [2, 14, 15, 6]]);
  // remplacer sans ordre : la cible d'attente est de type 6 ; une cible qui ne convient pas à Tenir est refusée
  assert.deepEqual((await commander(m, { type: 'remplacer', org: 1, epingle: 1, x: 30, y: 25 })).map(e => e.raison), ['ordre invalide']);
  assert.deepEqual(epingles(org).length, 2);
  const t0 = m.tic;
  await commander(m, { type: 'remplacer', org: 1, epingle: 1, x: 35, y: 15 });
  const j = org.etat.jetons.find(x => x.etat === VERROUILLE);
  assert.deepEqual([j.fin - t0, j.x, j.y, j.type], [60, 35, 15, 6]);
  m.tic = t0 + 60; INTENTION.finirVerrous(m);
  assert.deepEqual(epingles(org), [[2, 14, 15, 6], [3, 35, 15, 6]]);
  await commander(m, { type: 'remplacer', org: 1, epingle: 3, x: 45, y: 15, ordre: 'defaut' });
  assert.equal(org.etat.jetons.find(x => x.etat === VERROUILLE).type, 1, '« defaut » : le type tiré de la cible');
  // un Appel ordinaire devient Tenir par la commande
  m.tic += 60; INTENTION.finirVerrous(m);
  naitre(m, org, 15 * 70 + 43, 1);
  await commander(m, { type: 'remplacer', org: 1, epingle: 4, x: 45, y: 15, ordre: 'tenir' });
  assert.equal(org.etat.jetons.find(x => x.etat === VERROUILLE).type, 6);
  // lever
  const t1 = m.tic; m.tic += 60; INTENTION.finirVerrous(m);
  await commander(m, { type: 'rappeler', org: 1, epingle: 2 });
  const l = org.etat.jetons.find(x => x.etat === VERROUILLE);
  assert.deepEqual([l.fin, l.x], [t1 + 120, -1]);
});

test('S1 § 2.7 : sur son corps, Tenir n\'attire pas ; sur un gisement non vide, elle attire avant comme après la tenue, et garde l\'attrait à portée (151 c) ; vidé, elle n\'attire plus', async () => {
  for (const service of ['relatif', 'max']) {
    const s = await scene({ service }), m = s.monde, org = s.org;
    await commander(m, { type: 'appeler', org: 1, x: 25, y: 15, ordre: 'tenir' });
    assert.equal(org.attrait.some(v => v !== 0), false, `${service} : le corps tenu n'attire pas`);
    poser(m, org, rect(16, 15, 19, 15));
    await commander(m, { type: 'appeler', org: 1, x: 14, y: 15, ordre: 'tenir' });
    const voisine = 14 * 70 + 14;   // une cellule libre du gisement
    assert.ok(org.attrait[voisine] > 0, `${service} : elle attire avant la tenue`);
    poser(m, org, rect(12, 13, 15, 17).filter(([x, y]) => m.gisement[y * 70 + x] === s.pris && m.proprio[y * 70 + x] === 0));
    oter(m, org, [[14, 16]]);
    for (let k = 0; k < 3; k++) s.seconde();
    assert.deepEqual(epingles(org).at(-1), [2, 14, 15, 6]);
    const trou = 16 * 70 + 14, portee = org.P.porteeIntention;
    assert.ok(Math.abs(org.attrait[trou] - (portee - 1)) < 1e-9, `${service} : tenue, la cellule perdue à côté de la cible vaut portée − 1 (${org.attrait[trou]})`);
    Object.assign(m.etat.gisements[s.pris], { reste: 0, epuise: true });
    INTENTION.recalculerAttrait(m, org);
    assert.equal(org.attrait.some(v => v !== 0), false, `${service} : le gisement vide n'attire plus`);
  }
});

test('S1 § 2.7 : Z est le disque euclidien de rayon 6 des cellules de l\'organisme, murs ignorés ; le facteur de descente y vaut 4, 1 ailleurs ; ni l\'autre souche, ni une épingle sur un gisement nourri', async () => {
  const { masquerTenir, RAYON_TENIR, FACTEUR_TENIR } = await import('../src/logique/tenir.js');
  assert.deepEqual([RAYON_TENIR, FACTEUR_TENIR], [6, 4]);
  // un corps en deux morceaux de part et d'autre d'un mur (x = 32), autour de (30, 20), et une autre souche au nord
  const s = petiteScene({ L: 70, H: 40, murs: rect(32, 10, 32, 30) }), m = s.monde, org = s.org;
  poser(m, org, [...rect(22, 14, 31, 27), ...rect(33, 14, 38, 27)]); coeurEn(m, org, 25, 20);
  const autre = creerCorps(m, { nom: 'azur' });
  poser(m, autre, rect(20, 12, 31, 13)); coeurEn(m, autre, 28, 12);
  for (let i = 0; i < m.N; i++) org.revele[i] = 1;
  org.etat.intentions.push({ n: 1, x: 30, y: 20, type: 6, t0: 0 });
  const f = new Float64Array(4 * m.N).fill(1);
  masquerTenir(m, 1, f);
  let dans = 0;
  for (let i = 0; i < m.N; i++) {
    const x = i % 70, y = (i - x) / 70, z = m.proprio[i] === 1 && (x - 30) ** 2 + (y - 20) ** 2 <= 36;
    dans += z ? 1 : 0;
    for (let k = 0; k < 4; k++) assert.equal(f[4 * i + k], z ? 4 : 1, `cellule (${x}, ${y}), arête ${k}`);
  }
  assert.ok(dans > 60 && f[4 * (20 * 70 + 34)] === 4, `${dans} cellules, derrière le mur compris`);
  f.fill(1); masquerTenir(m, 2, f);
  assert.ok(f.every(v => v === 1), 'l\'autre souche n\'a rien à tenir');
  // sur un gisement nourri, l'épingle attire et ne garde pas de veine ; près du bord de la maille, rien ne déborde
  const g = poserGisement(m, { x: 30, y: 20, rayon: 2, quantite: 40, k: 0 });
  f.fill(1); masquerTenir(m, 1, f);
  assert.ok(f.every(v => v === 1), 'gisement nourri');
  Object.assign(m.etat.gisements[g], { reste: 0, epuise: true }); org.etat.intentions[0].x = 23; org.etat.intentions[0].y = 15;
  masquerTenir(m, 1, f);
  assert.equal(f[4 * (15 * 70 + 22)], 4);
});

/** Premier contact, graine 1, le Scripté jusqu'au tic `t0`, puis deux mondes jumeaux par l'instantané creux. (Refondu à la décision 162 : sans
 * la donnée `conduite`, la partie est la même qu'avant à l'octet ; avec elle, le Scripté va ailleurs et trop peu de veines du disque
 * descendent au tic 970, 6 pour 11 au moins exigées. Forme d'avant : le lieu livré.) */
function sansConduite() { const { conduite, ...lieu } = lireLieu('contact'); assert.equal(conduite, 1); return lieu; }
function contactAu(t0) {
  const P = creerPartie(sansConduite(), { graine: 1 }), A = creerScripteLieu('contact');
  for (let t = 0; t < t0; t++) { avancerPartie(P, 1); A.apres(P, evenements(P)); }
  return P;
}
const jumelle = P => { const T = new ArrayBuffer(tailleEtat(P)); copierEtat(P, T); return restaurerPartie(sansConduite(), T.slice(0)); };

test('S1 § 2.7 : à Premier contact, une veine de Z qui descend perd en un tic 4 fois moins que sans Tenir ; hors de Z, rien ne change ; matière et restauration exactes', () => {
  const P = contactAu(900), org = mondeDe(P).organismes[1];
  soumettreJoueur(P, { type: 'rappeler', tout: true });
  for (let t = 0; t < 70; t++) avancerPartie(P, 1);
  const A = jumelle(P), B = jumelle(P), a = mondeDe(A), b = mondeDe(B);
  assert.equal(empreintePartie(A), empreintePartie(B));
  // la cellule du corps du joueur la plus loin de tout gisement nourri
  let c = -1, loin = -1;
  for (let q = 0; q < org.n; q++) {
    const i = org.liste[q]; if (a.gisement[i] !== 0) continue;
    let d = Infinity; for (const g of a.etat.gisements) if (g && g.reste > 0) d = Math.min(d, Math.hypot(g.x - i % a.L, g.y - Math.floor(i / a.L)));
    if (d > loin) { loin = d; c = i; }
  }
  const x = c % a.L, y = (c - x) / a.L, D0 = Float64Array.from(a.D);
  soumettreJoueur(B, { type: 'appeler', x, y, ordre: 'tenir' });
  avancerPartie(A, 1); avancerPartie(B, 1);
  assert.deepEqual(b.organismes[1].etat.intentions.map(t => t.type), [6]);
  let descendues = 0;
  for (let i = 0; i < a.N; i++) for (let k = 0; k < 4; k++) {
    const e = 4 * i + k, z = b.proprio[i] === 1 && (i % a.L - x) ** 2 + (Math.floor(i / a.L) - y) ** 2 <= 36;
    if (z && a.D[e] < D0[e] && a.D[e] > 0) { descendues++; assert.ok(Math.abs((D0[e] - b.D[e]) * 4 - (D0[e] - a.D[e])) < 1e-9, `arête ${e}`); }
    else assert.equal(b.D[e], a.D[e], `arête ${e}, hors de Z ou montante`);
  }
  assert.ok(descendues > 10, `${descendues} veines de Z descendent`);
  // 200 tics de plus : la matière du monde est exacte et la partie restaurée est la même
  const m0 = matiere(b, 0), T = new ArrayBuffer(tailleEtat(B)); copierEtat(B, T);
  const C = restaurerPartie(sansConduite(), T);
  for (let t = 0; t < 200; t++) { avancerPartie(B, 1); avancerPartie(C, 1); }
  assert.equal(empreintePartie(C), empreintePartie(B));
  assert.ok(Math.abs(matiere(b, 0) - m0) < 1e-6, `matière ${m0} → ${matiere(b, 0)}`);
});

test('S1 § 3.1 : la trame porte l\'épingle Tenir — type 6 au champ 9 et au champ 50 (ni usure ni seuil sur le corps ; les cellules tenues et le seuil sur un gisement) ; la raison 34', () => {
  assert.equal(TYPES_EPINGLE.tenir, 6);
  assert.equal(RAISONS_TRAME.ordreInvalide, 34);
  const P = contactAu(900), m = mondeDe(P), org = m.organismes[1], lecteur = creerLecteur();
  soumettreJoueur(P, { type: 'rappeler', tout: true });
  for (let t = 0; t < 70; t++) avancerPartie(P, 1);
  let c = -1; for (let q = 0; q < org.n && c < 0; q++) if (m.gisement[org.liste[q]] === 0) c = org.liste[q];
  let g = 0; for (let q = 0; q < org.n && g === 0; q++) { const k = m.gisement[org.liste[q]]; if (k !== 0 && m.etat.gisements[k].reste > 0) g = k; }
  assert.ok(c >= 0 && g > 0);
  soumettreJoueur(P, { type: 'appeler', x: c % m.L, y: Math.floor(c / m.L), ordre: 'tenir' });
  soumettreJoueur(P, { type: 'appeler', x: m.etat.gisements[g].x, y: m.etat.gisements[g].y, ordre: 'tenir' });
  for (let t = 0; t < 20; t++) avancerPartie(P, 1);
  assert.equal(org.etat.intentions.length, 2);
  const T = prendreTrame(P), v = lecteur.lire(T.buffer), O = v.ordres;
  assert.deepEqual([v.epingles[EP_TYPE], v.epingles[5 + EP_TYPE]], [6, 6]);
  const L = O.length / 6;
  assert.deepEqual([O[OR_ORDRE], O[OR_SEUIL], O[OR_RESTE], O[OR_DABORD]], [6, 0, -1, 0]);
  assert.deepEqual([O[L + OR_ORDRE], O[L + OR_RESTE]], [6, -1]);
  assert.ok(O[L + OR_SEUIL] > 0 && O[L + OR_TENUES] === org.tenuesEpingles[1] && org.tenuesEpingles[1] > 0, `seuil ${O[L + OR_SEUIL]}, tenues ${O[L + OR_TENUES]}`);
  rendreTrame(P, T.buffer);
  // (écran, lot S1-1b) l'événement refus de la raison 34 porte l'organisme en a3, comme 29 à 32 (décision 106 d du J3)
  soumettreJoueur(P, { type: 'appeler', x: 57, y: 57, ordre: 'autre' }); avancerPartie(P, 1);
  const T2 = prendreTrame(P), E = lecteur.lire(T2.buffer).evenements, refus = [];
  for (let b = 0; b < E.length; b += 4) if (E[b] === EVENEMENTS.refus) refus.push([E[b + 1], E[b + 2], E[b + 3]]);
  assert.deepEqual(refus, [[COMMANDES.appeler, 34, 1]]);
  rendreTrame(P, T2.buffer);
});

test('S1-1b : la notion tenir porte le nom d\'un type d\'objectif (La lampe) — le type n\'est pas une notion nommée, tout autre nom le reste (J3-60, point 4)', () => {
  const lampe = lireLieu('lampe');
  assert.equal(lampe.objectif.type, 'tenir');
  assert.doesNotThrow(() => verifierLieu(lampe));
  assert.throws(() => verifierLieu({ ...lampe, objectif: { ...lampe.objectif, tenir: 1 } }), /nomme « tenir »/);
  assert.throws(() => verifierLieu({ ...lampe, objectif: { ...lampe.objectif, par: 'tenir' } }), /nomme « tenir »/);
});

// Le relevé docs/v2/s1/releves/s1b-j2-38-contact.jsonl a été joué au commit 34c973e, avant Tenir (ni champ ordre, ni notion
// tenir, ni masque de descente posé). Les journaux du Scripté n'ont pas le champ : ils se rejouent au même état.
test('S1 § 2.6 : un journal sans champ ordre se rejoue au bit près — le Scripté de Premier contact, graines 1 et 5, contre le relevé d\'avant Tenir ; la notion ouverte ne change ni les cellules ni la victoire', () => {
  const releve = readFileSync(new URL('../docs/v2/s1/releves/s1b-j2-38-contact.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  // (refondu par S1-1c : le relevé a été joué avant la donnée `tresorMinJoueur` (§ 2.15), que l'état du lieu porte ; il se
  // rejoue sous les données de son temps, et le lieu ouvert, avec la donnée, garde le tic et les cellules. Forme d'avant :
  // « const ouvert = lireLieu('contact'), ferme = { ...ouvert, aides: ouvert.aides.filter(n => n !== 'tenir') }; »)
  const { pousseChoisie, usureMorsure, ordres, conduite, coeurFixe, appelDroit, ...ouvert } = lireLieu('contact'), { tresorMinJoueur, ...avant } = ouvert, ferme = { ...avant, aides: ouvert.aides.filter(n => n !== 'tenir') };
  // (refondu par S1-1f, décision 154 a et e : le relevé précède aussi `pousseChoisie` et `usureMorsure` ; les deux passes se
  // jouent sans elles. Forme d'avant : « const ouvert = lireLieu('contact'), { tresorMinJoueur, ...avant } = ouvert »)
  // (refondu par S1-2a1, § 2.6 : le relevé précède la donnée `ordres`, qui doit dire la même chose que les notions ; les deux passes se
  // jouent sans elle. Forme d'avant : « const { pousseChoisie, usureMorsure, ...ouvert } = lireLieu('contact') »)
  // (refondu à la décision 162, second amendement : il précède aussi `conduite`. Forme d'avant : « const { pousseChoisie, usureMorsure, ...ouvert } »)
  // (refondu, lot T2b-1a, décision 191 a : il précède aussi `coeurFixe`. Forme d'avant : la même ligne sans elle)
  // (refondu, lot T2b-1c, décision 199 b : et `appelDroit`. Forme d'avant : la même ligne sans elle)
  assert.deepEqual([pousseChoisie, usureMorsure, conduite, coeurFixe, appelDroit], [1, 300, 1, 1, 1]); assert.ok(ordres.includes('tenir'));
  assert.equal(tresorMinJoueur, 5);
  assert.ok(ouvert.aides.includes('tenir'), 'Premier contact ouvre Tenir (151 a)');
  // (refondu, lot T3-1, décision 230 f : Tenir s'ouvre aussi au Dédale. Forme d'avant : « ['eveil', 'detour', 'dedale', 'carmin'] »)
  // (refondu, lot T3-6, décision 256 : et à Carmin. Forme d'avant : « ['eveil', 'detour', 'carmin'] »)
  assert.ok(lireLieu('carmin').aides.includes('tenir'), 'Carmin l\'ouvre (256)');
  for (const nom of ['eveil', 'detour']) { const d = lireLieu(nom); assert.ok(![...d.notions, ...(d.aides ?? [])].includes('tenir'), `${nom} : pas encore (151 a)`); }
  assert.ok(lireLieu('lampe').aides.includes('tenir'), 'ouverte à Premier contact, elle le reste à La lampe (J2-50)');
  for (const graine of [1, 5]) for (const source of [ferme, ouvert]) {
    const r = releve.find(l => l.graine === graine), P = creerPartie(source, { graine }), A = creerScripteLieu('contact');
    let gagne = null;
    for (let t = 0; t < 6010 && etatPartie(P).etat === 'enCours'; t++) {
      avancerPartie(P, 1); const ev = evenements(P);
      for (const e of ev) if (e.type === 'lieuGagne' && gagne === null) gagne = e.tic;
      A.apres(P, ev);
    }
    assert.deepEqual([gagne, mondeDe(P).organismes[1].n], [r.ticGagne, r.cellules], `graine ${graine}`);
    if (source === ferme) assert.equal(empreintePartie(P), r.empreinte, `graine ${graine} : l'empreinte`);
  }
});
