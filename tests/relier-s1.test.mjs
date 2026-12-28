// Sprint S1, lot S1-2, tâche S1-2a2 (décision 158 d du cahier du J3) : Relier deux bras, l'épingle de type 7.
// - `appeler { ordre: 'relier', x, y, x2, y2 }`, deux cellules du corps ; le plus court chemin libre entre les deux bras (voisinage de 8 ;
//   ni mur, ni autre souche, ni corps), gardé dans l'état avec l'épingle ; un bout est la cellule choisie et celles du corps à 3
//   cellules d'elle au plus, dans le corps (un clic n'a pas à tomber sur le bord) ;
// - refus nommés, rien ne change : 34 « ordre invalide » avec sa cause (1 pas deux bras, 2 aucun passage, 4 déjà reliés de près, 5 deux
//   parts détachées), 33 « passage trop long » avec le nombre de cellules ;
// - la première cellule libre du chemin depuis chaque bout attire ; elle seule ;
// - (décision 164 f, tâche S1-2a3) la jonction faite (événement relie), l'ordre garde son jeton et tient le passage jusqu'à [Lever] : ses
//   cellules descendent 4 fois moins vite, une cellule morte attire de nouveau, il ne s'use plus. Forme d'avant : la jonction rendait le jeton ;
// - une cellule du chemin prise par un autre : il se refait une fois par seconde ; plus de chemin : l'ordre tombe (relierTombe, sa cause),
//   jeton libre ;
// - (164 f) « déjà reliés de près » : le chemin par le corps n'est pas plus long que le passage. Forme d'avant : il ne valait pas deux fois le passage.
// Les petites scènes posent et ôtent elles-mêmes les cellules et jouent les étapes à la main (comme tests/route-s1.test.mjs). Les longueurs
// et les chemins se comparent à ceux de tools/sondes/relier-s1.mjs, écrits sans rien emprunter à la logique.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2a2.mjs et mutations-s2a3.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerCorps } from '../src/logique/corps.js';
import { composerCorps } from '../src/logique/coeur.js';
import { soumettre, avancer, instantane, restaurer, empreinteMonde, matiere } from '../src/logique/monde.js';
import { poserGisement } from '../src/logique/sol.js';
import { RAISONS, ORDRES, NOTIONS_J3 } from '../src/logique/commandes.js';
import { verifierLieu, chargerLieu } from '../src/logique/lieux/charger.js';
import * as INTENTION from '../src/logique/intention.js';
import * as F from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, empreintePartie, prendreTrame, rendreTrame, republierTrame, journal, creerJumelle, copierDans, avancerJumelle, copierEtat, tailleEtat, restaurerPartie } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { passageLibre } from '../tools/sondes/relier-s1.mjs';
import { lireLieu, petiteScene, poser, oter, coeurEn, fenetreService } from './aides/s1.mjs';

const LIBRE = 0, PRIS = 1, VERROUILLE = 3, PORTEE = 60, RELIER = 7, LENTEUR = 4;
/** Écrits ici, l'essai ne les lit pas dans le code : la borne, le rayon d'un bout (en cellules), les causes. */
const BORNE = 20, BOUT = 3, BRAS = 1, MUR = 2, LOIN = 3, PRES = 4, DETACHE = 5;
const LIEUX_RELIER = ['detour', 'contact', 'lampe', 'dedale'];
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const etats = org => org.etat.jetons.map(j => j.etat);
const etape = (m, nom) => m.etapes.find(e => e.nom === nom).fonction(m);
/** Soumet la commande et joue les commandes seules ; rend les événements publiés. */
function commander(m, c) { const e0 = m.evenements.length; soumettre(m, c); etape(m, 'commandes'); return m.evenements.slice(e0); }
const relier = (x, y, x2, y2, plus = {}) => ({ type: 'appeler', org: 1, ordre: 'relier', x, y, x2, y2, ...plus });

/**
 * Une auge (164 f) : deux bras de quatre cellules, à 14 cellules l'un de l'autre, reliés par le bas, et au milieu un mur du fond jusqu'à la
 * ligne `haut` ; un autre mur longe le fond, dessous. Le passage entre les deux têtes saute le premier : 94 cinquièmes de cellule si `haut` vaut 15, autant que par le corps ; 90 si `haut` vaut 16.
 */
const AUGE = haut => ({ cellules: [[37, 23], ...rect(30, 20, 30, 23), ...rect(31, 23, 36, 23), ...rect(38, 23, 44, 23), ...rect(44, 20, 44, 22)], murs: [...rect(37, haut, 37, 22), ...rect(28, 24, 46, 24)] });
/** Le tronc de (20, 20) à (20, bas) et ses deux bras vers l'est, jusqu'à x = 40 ; le cœur au milieu du tronc. */
const PEIGNE = (bas = 35) => [[20, 28], ...rect(20, 20, 20, 27), ...rect(20, 29, 20, bas), ...rect(21, 20, 40, 20), ...rect(21, bas, 40, bas)];
async function scene({ L = 90, H = 70, murs = [], cellules = PEIGNE(), gisements = [], usure = 300, service = 'relatif', notions = null, pousseChoisie = 1 } = {}) {
  const s = petiteScene({ L, H, murs });
  s.nums = gisements.map(g => poserGisement(s.monde, { k: 0, quantite: 40, ...g }));
  poser(s.monde, s.org, cellules); coeurEn(s.monde, s.org, ...cellules[0]); composerCorps(s.monde, s.org);
  for (let i = 0; i < s.monde.N; i++) s.org.revele[i] = 1;
  for (const g of s.nums) s.monde.etat.gisementsReveles[g] |= 1;
  s.monde.notions = notions;
  if (pousseChoisie) s.monde.etatJ2.lieu.pousseChoisie = 1;
  if (service === 'relatif') INTENTION.installerService(s.monde, usure === null ? { service } : { service, usure });
  const { releverTenues } = await import('../src/logique/tenue.js');
  s.i = (x, y) => y * L + x; s.xy = c => [c % L, Math.floor(c / L)];
  s.seconde = () => {
    const m = s.monde, e0 = m.evenements.length;
    m.tic = Math.floor(m.tic / 10) * 10; etape(m, 'jetons'); releverTenues(m);
    m.tic += 9; INTENTION.verifierIntentions(m); m.tic += 1;
    return m.evenements.slice(e0).map(e => [e.type, e.epingle]);
  };
  return s;
}
/** Le bout d'une cellule du corps, refait par l'essai : les cellules du corps à 3 cellules d'elle au plus (chanfrein 5-7, dans le corps). */
function bout(m, c, rayon = BOUT) {
  const d = new Map([[c, 0]]), file = [c];
  for (let q = 0; q < file.length; q++) for (let k = 0; k < 8; k++) {
    const j = file[q] + m.voisin[k], n = d.get(file[q]) + (m.voisin[k] === 1 || m.voisin[k] === -1 || Math.abs(m.voisin[k]) === m.L ? 5 : 7);
    if (m.proprio[j] === m.proprio[c] && n <= rayon * 5 && n < (d.get(j) ?? Infinity)) { d.set(j, n); file.push(j); }
  }
  return [...d.keys()];
}
/** Le facteur de τDown que les règles du monde posent sur les cellules du joueur : les cellules ralenties, triées (164 f). */
function ralenties(m) {
  const f = new Float64Array(4 * m.N).fill(1), t = []; m.appels.masqueDescente(m, 1, f);
  for (let i = 0; i < m.N; i++) { const v = [...f.slice(4 * i, 4 * i + 4)]; if (v.every(x => x === LENTEUR)) t.push(i); else assert.ok(v.every(x => x === 1), `${i} : ${v}`); }
  return t;
}
/** Les cellules libres qui attirent (l'attrait des cellules du corps ne se lit pas). */
const attirent = (m, org) => { const t = []; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 0 && org.attrait[i] > 0) t.push(i); return t; };
/** Les deux têtes d'un chemin : la première cellule libre depuis chaque bout. */
function tetes(m, chemin) {
  const a = chemin.find(c => m.proprio[c] === 0), b = [...chemin].reverse().find(c => m.proprio[c] === 0);
  return [...new Set([a, b])].filter(c => c !== undefined).sort((x, y) => x - y);
}

// ------------------------------------------------------------------------------------------- les lieux, l'ordre

test('158 b et d : Relier s\'ouvre au Détour (une aide), et reste ouvert à Premier contact, à La lampe et au Dédale ; ni l\'Éveil ni Carmin ; un ordre fermé dans le lieu, ou une notion fermée : 34', async () => {
  assert.ok(ORDRES.includes('relier') && NOTIONS_J3.includes('relier'));
  for (const nom of ['eveil', 'carmin', ...LIEUX_RELIER]) {
    const d = lireLieu(nom), ouvre = LIEUX_RELIER.includes(nom);
    assert.equal((d.ordres ?? []).includes('relier'), ouvre, `${nom} : ordres`); assert.equal((d.aides ?? []).includes('relier'), ouvre, `${nom} : aides`);
    assert.equal(d.notions.includes('relier'), false, `${nom} : jamais une notion neuve (plafond de J2-50)`);
    assert.equal(verifierLieu(d), true);
  }
  // l'accord des ordres et des notions
  const d = lireLieu('detour');
  assert.throws(() => verifierLieu({ ...d, aides: d.aides.filter(n => n !== 'relier') }), /relier/);
  assert.throws(() => verifierLieu({ ...d, ordres: d.ordres.filter(n => n !== 'relier') }), /relier/);
  // fermé : la même commande, refusée sans cause
  const s = await scene({ notions: ['appel'] }), e = commander(s.monde, relier(40, 20, 40, 35));
  assert.deepEqual(e.map(x => [x.type, x.raison, x.code, x.cause ?? 0]), [['refus', 'ordre invalide', 34, 0]]);
  const P = creerPartie(lireLieu('eveil'), { graine: 1 }); avancerPartie(P, 5); evenements(P);
  soumettreJoueur(P, relier(40, 20, 40, 35)); avancerPartie(P, 1); assert.deepEqual(evenements(P).filter(x => x.type === 'refus').map(x => x.code), [34]);
});

// ------------------------------------------------------------------------------------------- la pose et le chemin

test('158 d : la pose — une épingle de type 7, un jeton, le plus court chemin libre entre les deux bras gardé dans l\'état ; les deux premières cellules libres attirent, et elles seules, à la portée d\'un Appel', async () => {
  for (const service of ['relatif', 'max']) {
    const s = await scene({ service }), m = s.monde, org = s.org;
    assert.deepEqual(commander(m, relier(40, 20, 40, 35)), [], service);
    const [t] = org.etat.intentions; assert.equal(org.etat.intentions.length, 1);
    assert.deepEqual([t.n, t.type, t.x, t.y, t.x2, t.y2, t.t0], [1, RELIER, 40, 20, 40, 35, m.tic]);
    assert.deepEqual(etats(org).filter(e => e === PRIS).length, 1);
    // à longueur égale, le passage part de la cellule choisie et arrive à l'autre
    assert.deepEqual(t.chemin.map(s.xy), rect(40, 20, 40, 35), 'tout droit, les deux bouts compris');
    assert.deepEqual(attirent(m, org), tetes(m, t.chemin)); assert.deepEqual(attirent(m, org).map(s.xy), [[40, 21], [40, 34]]);
    for (const c of attirent(m, org)) assert.equal(org.attrait[c], PORTEE);
    if (service === 'relatif') assert.deepEqual([...new Set(org.epingleDe)].sort(), [0, 1]);
  }
});

test('158 d : le chemin contourne les murs et les autres souches, et ne passe jamais par le corps ; la longueur est celle du plus court (comparée à la sonde, 60 scènes au sort)', async () => {
  let vus = 0, hasard = 12345; const tirer = n => { hasard = (hasard * 1103515245 + 12345) & 0x7fffffff; return hasard % n; };
  for (let k = 0; k < 60; k++) {
    const murs = []; for (let a = 0; a < 40; a++) { const x = 22 + tirer(30), y = 21 + tirer(14); if (x !== 20) murs.push([x, y]); }
    const s = await scene({ murs: murs.filter(([x, y]) => y !== 20 && y !== 35), cellules: PEIGNE() }), m = s.monde, org = s.org, autre = creerCorps(m, { nom: 'azur' });
    for (let a = 0; a < 25; a++) { const c = s.i(22 + tirer(30), 21 + tirer(14)); if (m.mur[c] === 0 && m.proprio[c] === 0) poser(m, autre, [s.xy(c)]); }
    const a = s.i(26 + tirer(15), 20), b = s.i(26 + tirer(15), 35), juge = passageLibre(m, bout(m, a), bout(m, b)), e = commander(m, relier(...s.xy(a), ...s.xy(b)));
    if (juge === null) { assert.deepEqual(e.map(x => [x.code, x.cause]), [[34, MUR]], `scène ${k}`); continue; }
    if (e.length > 0) { assert.ok((e[0].code === 33 && juge.n > BORNE) || e[0].cause === PRES, `scène ${k} : ${JSON.stringify(e)}`); continue; }
    vus++;
    const { chemin } = org.etat.intentions[0]; let long = 0;
    assert.ok(bout(m, a).includes(chemin[0]) && bout(m, b).includes(chemin.at(-1)), `scène ${k} : les bouts`);
    chemin.forEach((c, r) => {
      assert.equal(m.mur[c], 0); assert.equal(m.proprio[c], r === 0 || r === chemin.length - 1 ? 1 : 0, `scène ${k}, cellule ${r}`);
      if (r === 0) return;
      const [x, y] = s.xy(c), [u, v] = s.xy(chemin[r - 1]); assert.ok(Math.abs(x - u) <= 1 && Math.abs(y - v) <= 1);
      if (x !== u && y !== v) for (const q of [s.i(x, v), s.i(u, y)]) assert.ok(m.mur[q] === 0 && m.proprio[q] <= 1, `scène ${k} : un coin fermé`);
      long += x !== u && y !== v ? 7 : 5;
    });
    assert.equal(long, juge.chanfrein, `scène ${k} : la longueur du plus court`);
  }
  assert.ok(vus >= 20, `${vus} scènes reliées`);
});

test('158 d : un bout au cœur d\'un amas part de son bord ; un clic à côté du bord aussi', async () => {
  // un amas de 13 × 13 au bout du bras du haut : son centre est à 6 cellules du bord
  const s = await scene({ cellules: [...PEIGNE(45), ...rect(41, 14, 53, 26)] }), m = s.monde, org = s.org;
  assert.deepEqual(commander(m, relier(47, 20, 40, 45)), []);
  const { chemin } = org.etat.intentions[0]; assert.equal(m.proprio[chemin[0]], 1); assert.equal(s.xy(chemin[0])[1], 26, 'le bord du bas de l\'amas');
  assert.equal(chemin.length - 2, 18);
});

// ------------------------------------------------------------------------------------------- les refus nommés

test('158 d : les refus nommés, dans leur ordre — pas deux bras (1), aucun passage (2), déjà reliés de près (4), trop long (33 et le nombre), deux parts détachées (5), puis aucun jeton ; rien ne change', async () => {
  const refuse = async (options, c, attendu, dit, avant = null) => {
    const s = await scene(options); if (avant) avant(s);
    const m = s.monde, e0 = empreinteMonde(m), e = commander(m, c);
    assert.deepEqual(e.map(x => [x.type, x.raison, x.code, x.cause, x.cellules]), [['refus', ...attendu]], dit);
    assert.deepEqual([s.org.etat.intentions.length, etats(s.org).every(x => x === LIBRE), s.org.etat.numeroIntention], [0, true, 0], dit);
    m.evenements.length = 0; assert.equal(empreinteMonde(m), e0, `${dit} : l'état ne bouge pas`);
  };
  const NON = (cause, cellules = 0) => ['ordre invalide', 34, cause, cellules];
  assert.equal(RAISONS['passage trop long'], 33);
  for (const [c, dit] of [[relier(40, 20, 40, 20), 'la même cellule'], [relier(40, 20, 35, 20), 'le même bras, tout près'], [relier(40, 20, 60, 50), 'le sol'], [relier(-1, 3, 40, 35), 'hors de la maille'],
    [relier(40, 20, 40.5, 35), 'pas une cellule'], [{ type: 'appeler', org: 1, ordre: 'relier', x: 40, y: 20 }, 'un seul bras']]) await refuse({}, c, NON(BRAS), dit);
  await refuse({}, relier(40, 20, 40, 35, { typeAppel: 'etendue' }), NON(0), 'un typeAppel contraire');
  // un mur d'un bord à l'autre de la maille, percé par le seul tronc
  await refuse({ murs: rect(1, 27, 88, 27).filter(([x]) => x !== 20) }, relier(40, 20, 40, 35), NON(MUR), 'un mur');
  await refuse({ cellules: PEIGNE(46) }, relier(40, 20, 40, 46), ['passage trop long', 33, LOIN, 25], '25 cellules');
  assert.deepEqual(commander((await scene({ cellules: PEIGNE(41) })).monde, relier(40, 20, 40, 41)), [], '20 cellules : la borne est comprise');
  // (refondu, décision 164 f ; forme d'avant : « relier(24, 20, 24, 35) » refusé, 109 cinquièmes de cellule par le corps pour 75 de passage)
  assert.deepEqual(commander((await scene()).monde, relier(24, 20, 24, 35)), [], 'près du tronc : plus long par le corps, accepté');
  await refuse({}, relier(22, 20, 22, 35), NON(PRES, 12), 'contre le tronc : 65 par le corps, 69 par le passage');
  await refuse(AUGE(15), relier(30, 20, 44, 20), NON(PRES, 13), 'aussi long par le corps que par le passage');
  await refuse({}, relier(24, 20, 39, 20), NON(PRES, 8), 'le long d\'un bras droit');
  // les deux bras coupés du tronc : le cœur ne tient ni l'un ni l'autre
  const coupe = (...xs) => s => { oter(s.monde, s.org, xs); composerCorps(s.monde, s.org); };
  await refuse({}, relier(40, 20, 40, 35), NON(DETACHE), 'deux parts détachées', coupe([22, 20], [22, 35]));
  // aucun jeton : après tout le reste
  const s = await scene(), m = s.monde; commander(m, { type: 'appeler', org: 1, x: 60, y: 10 }); commander(m, { type: 'appeler', org: 1, x: 60, y: 60 });
  assert.deepEqual(commander(m, relier(40, 20, 40, 35)).map(e => [e.raison, e.code]), [['aucun jeton', 2]]);
  assert.deepEqual(commander(m, relier(40, 20, 39, 20)).map(e => e.cause), [BRAS]);
});

test('158 d : une part détachée se relie au corps — un bout suffit au cœur ; la jonction faite, elle tient à lui', async () => {
  const s = await scene(), m = s.monde, org = s.org; oter(m, org, [[22, 20]]); composerCorps(m, org);
  assert.ok(m.tDelie[s.i(40, 20)] >= 0, 'le bras du haut est détaché');
  assert.deepEqual(commander(m, relier(40, 20, 40, 35)), []);
  poser(m, org, rect(40, 21, 40, 34)); assert.deepEqual(s.seconde(), [['relie', 1]]);
  composerCorps(m, org); assert.ok(m.tDelie[s.i(40, 20)] < 0);
  // et de près aussi : aucun chemin dans le corps, donc aucun détour trop court
  // (refondu, décision 164 f ; forme d'avant : le bras du haut coupé, « relier(24, 20, 24, 35) », que la règle à 1 fois accepte sans la coupe)
  const p = await scene(); oter(p.monde, p.org, [[31, 20]]); composerCorps(p.monde, p.org); assert.deepEqual(commander(p.monde, relier(24, 20, 39, 20)), []);
});

// ------------------------------------------------------------------------------------------- la pousse, la jonction, le chemin refait

test('158 d : les têtes avancent au tic où leur cellule naît, et reculent si elle meurt ; un Appel d\'à côté garde son attrait ; « d\'abord » leur donne la fenêtre de service plus une note', async () => {
  const s = await scene({ gisements: [{ x: 60, y: 28, rayon: 2 }] }), m = s.monde, org = s.org;
  commander(m, relier(40, 20, 40, 35)); const t = org.etat.intentions[0];
  poser(m, org, [[40, 21]]); etape(m, 'jetons'); assert.deepEqual(attirent(m, org).map(s.xy), [[40, 22], [40, 34]]);
  poser(m, org, [[40, 34], [40, 33]]); etape(m, 'jetons'); assert.deepEqual(tetes(m, t.chemin).map(s.xy), [[40, 22], [40, 32]]); assert.equal(org.attrait[s.i(40, 32)], PORTEE);
  // (l'ancienne tête garde son attrait jusqu'au relevé de la seconde : une cellule du corps ne le lit pas ; morte, elle redevient la tête)
  oter(m, org, [[40, 33]]); s.seconde(); assert.deepEqual(attirent(m, org).map(s.xy), [[40, 22], [40, 33]]);
  // d'abord
  assert.deepEqual(commander(m, { type: 'prioriser', org: 1, epingle: 1 }), []); etape(m, 'jetons');
  for (const c of attirent(m, org)) assert.ok(Math.abs(org.attrait[c] - (PORTEE + fenetreService(org) + INTENTION.MARGE_DABORD)) < 1e-9, `${org.attrait[c]}`);
  commander(m, { type: 'prioriser', org: 1, epingle: 1 }); s.seconde();
  // un Appel vers le flocon de l'est : partout le plus haut des deux
  const seul = await scene({ gisements: [{ x: 60, y: 28, rayon: 2 }] }); poser(seul.monde, seul.org, [[40, 21], [40, 34]]); commander(seul.monde, { type: 'appeler', org: 1, x: 60, y: 28 });
  commander(m, { type: 'appeler', org: 1, x: 60, y: 28 }); s.seconde(); seul.seconde();
  const T = new Set(tetes(m, t.chemin));
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 0) assert.equal(org.attrait[i], T.has(i) ? Math.max(PORTEE, seul.org.attrait[i]) : seul.org.attrait[i], `${s.xy(i)}`);
});

// (refondu, décision 164 f : « la jonction faite, l'épingle reste, l'Appel aussi, et le passage tient ; [Lever] rend l'Appel et le passage redevient
// une veine comme une autre ». Forme d'avant : « l'épingle part, son jeton est libre, sans verrou, et plus rien n'attire »)
test('164 f : la jonction faite — toutes les cellules du chemin au corps — publie relie { cellules, les deux bouts, tenu }, une fois ; l\'épingle reste, son jeton est pris, plus rien n\'attire ; [Lever] verrouille le jeton 60 tics', async () => {
  for (const service of ['relatif', 'max']) {
    const s = await scene({ service }), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35)); assert.equal(org.etat.intentions[0].tenu, 0);
    poser(m, org, [...rect(40, 21, 40, 27), ...rect(40, 29, 40, 34)]); assert.deepEqual(s.seconde(), [], 'il manque une cellule');
    poser(m, org, [[40, 28]]); assert.deepEqual(s.seconde(), [['relie', 1]], service);
    const e = m.evenements.at(-1); assert.deepEqual([e.org, e.x, e.y, e.x2, e.y2, e.cellules, e.tenu], [1, 40, 20, 40, 35, 14, 1]);
    const [t] = org.etat.intentions; assert.deepEqual([org.etat.intentions.length, t.n, t.type, t.tenu, t.chemin.length], [1, 1, RELIER, 1, 16]);
    assert.equal(etats(org).filter(x => x === PRIS).length, 1); assert.deepEqual(attirent(m, org), []);
    // ni un second relie, ni l'usure : dix fois son délai
    for (let k = 0; k < 300; k++) assert.deepEqual(s.seconde(), [], `${service}, seconde ${k}`);
    assert.deepEqual([org.etat.intentions.length, org.sansProgres[0]], [1, 0]);
    assert.deepEqual(commander(m, { type: 'rappeler', org: 1, epingle: 1 }), []);
    assert.deepEqual([org.etat.intentions.length, etats(org).filter(x => x === VERROUILLE).length], [0, 1]);
    m.tic += 60; etape(m, 'jetons'); assert.ok(etats(org).every(x => x === LIBRE)); assert.deepEqual(ralenties(m), []);
  }
});

test('164 f : une cellule du passage tenu meurt — il ne tombe pas, ne s\'use pas, elle attire de nouveau dès le tic suivant ; un bout mort aussi, tant que son bras est là ; sans le bras, l\'ordre tombe (relierTombe, un bras perdu)', async () => {
  const s = await scene({ usure: 50 }), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35)); poser(m, org, rect(40, 21, 40, 34)); s.seconde();
  oter(m, org, [[40, 26], [40, 30], [40, 31]]); etape(m, 'jetons'); assert.deepEqual(attirent(m, org).map(s.xy), [[40, 26], [40, 31]]);
  for (let k = 0; k < 20; k++) assert.deepEqual(s.seconde(), []);
  assert.deepEqual([org.etat.intentions[0].tenu, org.sansProgres[0]], [1, 0]);
  poser(m, org, [[40, 26], [40, 30], [40, 31]]); assert.deepEqual(s.seconde(), [], 'repoussé : pas de second relie'); assert.deepEqual(attirent(m, org), []);
  // le bout du haut meurt, son bras reste : la cellule du bout attire, le passage ne change pas
  const avant = [...org.etat.intentions[0].chemin]; oter(m, org, [[40, 20]]); assert.deepEqual(s.seconde(), []); assert.deepEqual([...org.etat.intentions[0].chemin], avant);
  assert.deepEqual([org.etat.intentions[0].tenu, ...attirent(m, org).map(s.xy)], [1, [40, 20]]);
  // le bras du haut meurt : plus rien à relier de ce côté
  oter(m, org, rect(21, 20, 39, 20)); assert.deepEqual(s.seconde(), [['relierTombe', 1]]); assert.equal(m.evenements.at(-1).cause, BRAS);
  assert.deepEqual([org.etat.intentions.length, etats(org).every(x => x === LIBRE)], [0, true]); assert.deepEqual(attirent(m, org), []);
});

test('164 f : un autre prend une cellule du passage tenu — le passage se refait et se pousse de nouveau (tenu 0, l\'usure court), puis relie se redit à la jonction neuve ; sans passage, relierTombe', async () => {
  const s = await scene({ usure: 50 }), m = s.monde, org = s.org, autre = creerCorps(m, { nom: 'azur' }); commander(m, relier(40, 20, 40, 35)); poser(m, org, rect(40, 21, 40, 34)); s.seconde();
  oter(m, org, [[40, 27], [40, 28]]); poser(m, autre, [[40, 28]]); assert.deepEqual(s.seconde(), []);
  const [t] = org.etat.intentions; assert.deepEqual([t.n, t.tenu], [1, 0]); assert.ok(!t.chemin.map(s.xy).some(([x, y]) => x === 40 && y === 28));
  s.seconde(); assert.equal(org.sansProgres[0], 10); poser(m, org, t.chemin.filter(c => m.proprio[c] === 0).map(s.xy));
  assert.deepEqual(s.seconde(), [['relie', 1]]); assert.deepEqual([org.etat.intentions[0].tenu, org.sansProgres[0]], [1, 0]);
  oter(m, org, rect(1, 28, 88, 28).filter(([x, y]) => x !== 20 && m.proprio[s.i(x, y)] === 1)); poser(m, autre, rect(1, 28, 88, 28).filter(([x, y]) => x !== 20 && m.proprio[s.i(x, y)] === 0));
  assert.deepEqual(s.seconde(), [['relierTombe', 1]]); assert.equal(m.evenements.at(-1).cause, MUR); assert.ok(etats(org).every(x => x === LIBRE));
});

test('164 f : la descente — les veines des cellules du passage tenu descendent 4 fois moins vite, elles seules ; ni avant la jonction, ni sur une cellule morte, ni pour un autre organisme ; posée dans tout lieu qui ouvre Relier', async () => {
  const { masquerTenir } = await import('../src/logique/tenir.js'), { APPELS_NEUTRES } = await import('../src/logique/appels.js');
  for (const nom of ['eveil', 'carmin', ...LIEUX_RELIER]) assert.equal(chargerLieu(lireLieu(nom), { graine: 1 }).appels.masqueDescente, LIEUX_RELIER.includes(nom) ? masquerTenir : APPELS_NEUTRES.masqueDescente, nom);
  const { P, M, org, c } = partieAuDetour(); soumettreJoueur(P, c); avancerPartie(P, 1);
  const [t] = org.etat.intentions, xy = i => [i % M.L, Math.floor(i / M.L)]; assert.deepEqual(ralenties(M), [], 'en poussée');
  poser(M, org, [...t.chemin].filter(i => M.proprio[i] === 0).map(xy)); for (let k = 0; k < 10; k++) avancerPartie(P, 1);
  assert.equal(org.etat.intentions[0].tenu, 1); const attendu = () => [...org.etat.intentions[0].chemin].filter(i => M.proprio[i] === 1).sort((a, b) => a - b);
  assert.ok(attendu().length >= 14); assert.deepEqual(ralenties(M), attendu());
  oter(M, org, [xy(t.chemin[5])]); assert.ok(!ralenties(M).includes(t.chemin[5])); assert.deepEqual(ralenties(M), attendu());
  soumettreJoueur(P, { type: 'rappeler', epingle: t.n }); avancerPartie(P, 1); assert.deepEqual(ralenties(M), [], 'levé : une veine comme une autre');
});

test('158 d : une cellule du chemin prise par un autre — le chemin se refait au relevé de la seconde, depuis ce qui est déjà poussé, et contourne ; l\'épingle, son numéro et son jeton restent', async () => {
  const s = await scene(), m = s.monde, org = s.org, autre = creerCorps(m, { nom: 'azur' });
  commander(m, relier(40, 20, 40, 35)); poser(m, org, rect(40, 21, 40, 23)); etape(m, 'jetons');
  poser(m, autre, rect(37, 28, 43, 28)); const avant = [...org.etat.intentions[0].chemin]; etape(m, 'jetons');
  assert.deepEqual([...org.etat.intentions[0].chemin], avant, 'pas avant la seconde');
  assert.deepEqual(s.seconde(), []);
  const [t] = org.etat.intentions; assert.deepEqual([t.n, t.type, etats(org).filter(x => x === PRIS).length], [1, RELIER, 1]);
  assert.notDeepEqual([...t.chemin], avant); assert.ok(t.chemin.slice(1, -1).every(c => m.proprio[c] === 0 && m.mur[c] === 0));
  const juge = passageLibre(m, bout(m, s.i(40, 23)), bout(m, s.i(40, 35))); assert.equal(t.chemin.length - 2, juge.n, 'le plus court, depuis la pousse faite');
  assert.deepEqual([t.x, t.y, t.x2, t.y2], [...s.xy(t.chemin[0]), ...s.xy(t.chemin.at(-1))]);
  assert.deepEqual(attirent(m, org), tetes(m, t.chemin));
  // un coin du chemin fermé par un autre : refait aussi, même si aucune de ses cellules n'est prise
  const garde = [...t.chemin]; const oblique = garde.findIndex((c, k) => k > 0 && s.xy(c)[0] !== s.xy(garde[k - 1])[0] && s.xy(c)[1] !== s.xy(garde[k - 1])[1]);
  assert.ok(oblique > 0, 'le détour a un pas en diagonale'); const [x, y] = s.xy(garde[oblique]), [u, v] = s.xy(garde[oblique - 1]), coin = [s.i(x, v), s.i(u, y)].find(c => m.proprio[c] === 0);
  poser(m, autre, [s.xy(coin)]); s.seconde(); assert.notDeepEqual([...org.etat.intentions[0].chemin], garde);
});

test('158 d : plus de chemin, ou plus de 20 cellules — l\'ordre tombe : relierTombe avec sa cause, jeton libre ; un bras perdu aussi ; sans autre prise, le chemin ne bouge pas', async () => {
  const jouer = async (gene, options = {}) => {
    const s = await scene(options), m = s.monde; commander(m, relier(40, 20, 40, 35)); const c0 = [...s.org.etat.intentions[0].chemin];
    gene(s, m); const e = s.seconde(); return { s, m, e, c0, dit: m.evenements.at(-1) };
  };
  const rien = await jouer(() => {}); assert.deepEqual([rien.e, [...rien.s.org.etat.intentions[0].chemin]], [[], rien.c0]);
  const autre = (m, cellules) => poser(m, creerCorps(m, { nom: 'azur' }), cellules);
  const ferme = await jouer((s, m) => autre(m, rect(1, 27, 88, 27).filter(([x]) => x !== 20)));
  assert.deepEqual([ferme.e, ferme.dit.cause, ferme.dit.x, ferme.dit.y], [[['relierTombe', 1]], MUR, 40, 20]);
  // (une ouverture à l'est, loin : le tour fait plus de 20 cellules)
  const long = await jouer((s, m) => autre(m, rect(1, 27, 56, 27).filter(([x]) => x !== 20)));
  assert.equal(long.dit.type, 'relierTombe'); assert.equal(long.dit.cause, LOIN); assert.ok(long.dit.cellules > BORNE, `${long.dit.cellules} cellules`);
  // le bras du haut meurt en entier
  const perdu = await jouer((s, m) => { oter(m, s.org, rect(21, 20, 40, 20)); composerCorps(m, s.org); }); assert.deepEqual([perdu.e, perdu.dit.cause], [[['relierTombe', 1]], BRAS]);
  for (const r of [ferme, long, perdu]) { assert.deepEqual([r.s.org.etat.intentions.length, etats(r.s.org).every(x => x === LIBRE)], [0, true]); assert.deepEqual(attirent(r.m, r.s.org), []); }
  // le bout du bras recule de deux cellules : le chemin repart du nouveau bout
  const recule = await jouer((s, m) => oter(m, s.org, [[40, 20], [39, 20]])); assert.deepEqual(recule.e, []);
  const [t] = recule.s.org.etat.intentions; assert.equal(recule.m.proprio[t.chemin[0]], 1); assert.ok(t.x <= 38 && t.y === 20, `${t.x}, ${t.y}`);
});

test('S1 § 2.4 : un Relier s\'use comme un Appel — `usure` tics sans une cellule de plus sur le chemin, il tombe (epingleUsee), jeton libre ; chaque cellule poussée, et un chemin refait, font repartir son compteur', async () => {
  const s = await scene({ usure: 50 }), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35));
  for (let k = 0; k < 4; k++) assert.deepEqual(s.seconde(), []);
  assert.equal(org.sansProgres[0], 40);
  poser(m, org, [[40, 21]]); s.seconde(); assert.equal(org.sansProgres[0], 0);
  for (let k = 0; k < 3; k++) s.seconde();
  oter(m, org, [[40, 21]]); s.seconde(); assert.equal(org.sansProgres[0], 40, 'une cellule perdue n\'est pas un progrès');
  poser(m, org, [[40, 21]]); assert.deepEqual(s.seconde(), [['epingleUsee', 1]], 'ni la même, reprise');
  assert.deepEqual([org.etat.intentions.length, etats(org).every(x => x === LIBRE)], [0, true]);
  const r = await scene({ usure: 50 }), a = creerCorps(r.monde, { nom: 'azur' }); commander(r.monde, relier(40, 20, 40, 35));
  for (let k = 0; k < 4; k++) r.seconde(); poser(r.monde, a, rect(38, 28, 42, 28)); assert.deepEqual(r.seconde(), []); assert.equal(r.org.sansProgres[0], 0);
});

test('T2b-1b, 4 : tant qu\'une plaie ferme les deux têtes d\'un Relier, il attend sans s\'user ; la plaie refermée, ou une seule tête fermée, son compteur court', async () => {
  // la plaie d'une coupe dure 360 tics, l'usure 300 : posé sur la croix du scalpel, un Relier tombait avant que rien puisse y naître (tools/sondes/couture-t2b1b.mjs)
  const s = await scene({ usure: 50 }), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35));
  const fin = m.tic + 205; for (let y = 21; y <= 34; y++) m.cicatrice[s.i(40, y)] = fin;
  for (let k = 0; k < 20; k++) assert.deepEqual(s.seconde(), [], `seconde ${k}`);
  assert.deepEqual([org.sansProgres[0], org.etat.intentions.length], [0, 1]);
  for (let k = 0; k < 4; k++) assert.deepEqual(s.seconde(), []);
  assert.deepEqual(s.seconde(), [['epingleUsee', 1]], 'refermée : cinquante tics sans une cellule de plus');
  // une seule tête dans la plaie : l'autre bras peut pousser, et s'use s'il ne le fait pas
  const u = await scene({ usure: 50 }); commander(u.monde, relier(40, 20, 40, 35)); u.monde.cicatrice[u.i(40, 21)] = u.monde.tic + 205;
  for (let k = 0; k < 4; k++) u.seconde(); assert.deepEqual(u.seconde(), [['epingleUsee', 1]]);
  // un Appel s'use comme avant : il peut passer à côté
  const p = await scene({ usure: 50 }); commander(p.monde, { type: 'appeler', org: 1, x: 40, y: 28, typeAppel: 'etendue' }); for (let y = 21; y <= 34; y++) p.monde.cicatrice[p.i(40, y)] = p.monde.tic + 205;
  let usee = false; for (let k = 0; k < 8; k++) usee ||= p.seconde().some(e => e[0] === 'epingleUsee'); assert.equal(usee, true);
});

test('158 d : lever un Relier verrouille son jeton 60 tics ; remplacer en fait un Appel, et un Relier ne remplace pas', async () => {
  const s = await scene(), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35));
  assert.deepEqual(commander(m, { type: 'remplacer', org: 1, epingle: 1, ordre: 'relier', x: 40, y: 20, x2: 40, y2: 35 }).map(e => e.code), [34]); assert.equal(org.etat.intentions.length, 1);
  assert.deepEqual(commander(m, { type: 'rappeler', org: 1, epingle: 1 }), []);
  assert.deepEqual([org.etat.intentions.length, etats(org).filter(e => e === VERROUILLE).length, attirent(m, org).length], [0, 1, 0]);
  commander(m, relier(40, 20, 40, 35)); assert.deepEqual(commander(m, { type: 'remplacer', org: 1, epingle: 2, x: 60, y: 28 }), []);
  assert.deepEqual(org.etat.jetons.filter(j => j.etat === VERROUILLE).map(j => [j.x, j.y, j.type]).at(-1), [60, 28, 2]);
});

// ------------------------------------------------------------------------------------------- la trame, l'état, l'aperçu

/** Deux bras posés à la main au Détour, dans la salle du départ ; rend la partie, son monde, le joueur et la commande. */
function partieAuDetour(graine = 1) {
  const P = creerPartie(lireLieu('detour'), { graine }), M = mondeDe(P), org = M.organismes[1]; avancerPartie(P, 1); evenements(P);
  const c = org.etat.coeurs[0].cellule, x0 = c % M.L, y0 = Math.floor(c / M.L), prendre = cs => poser(M, org, cs.filter(([x, y]) => M.proprio[y * M.L + x] === 0));
  prendre(rect(x0, y0 - 7, x0, y0 + 7)); prendre(rect(x0, y0 - 7, x0 + 18, y0 - 7)); prendre(rect(x0, y0 + 7, x0 + 18, y0 + 7));
  for (let a = 0; a < org.n; a++) M.phi[0][org.liste[a]] = 1;
  avancerPartie(P, 10); evenements(P);
  return { P, M, org, c: relier(x0 + 18, y0 - 7, x0 + 18, y0 + 7) };
}

test('158 d, trame : le champ 50 d\'un Relier — ordre 7, cellules poussées et cellules du passage, les deux bouts et les pas du chemin (relus par cheminRelier) ; les événements 64 et 65 ; les refus 33 (le nombre) et 34 (la cause)', async () => {
  const { cheminRelier } = await import('../src/interface/relier.js');
  assert.deepEqual([F.EVENEMENTS.relie, F.EVENEMENTS.relierTombe, F.TYPES_EPINGLE.relier], [64, 65, RELIER]);
  assert.deepEqual({ ...F.CAUSES_RELIER }, { bras: BRAS, mur: MUR, loin: LOIN, pres: PRES, detache: DETACHE });
  const { P, M, org, c } = partieAuDetour(), lecteur = creerLecteur(), L = M.L;
  const lire = f => { const tr = prendreTrame(P), r = f(lecteur.lire(tr.buffer)); rendreTrame(P, tr.buffer); return r; };
  soumettreJoueur(P, c); avancerPartie(P, 1); assert.deepEqual(evenements(P).filter(e => e.type === 'refus'), []);
  let fini = null; const poussees = new Set();
  for (let t = 0; t < 2400 && fini === null; t++) {
    const e = org.etat.intentions[0];
    lire(v => {
      const l = Array.from(v.ordres.slice(0, F.OR_LARGEUR)), fait = e.chemin.filter(i => M.proprio[i] === 1).length - 2; poussees.add(fait);
      assert.deepEqual([l[F.OR_ORDRE], l[F.OR_JALON], l[F.OR_NB_JALONS]], [RELIER, fait, e.chemin.length - 2], `tic ${t}`);
      assert.deepEqual(l.slice(F.OR_X1, F.OR_X1 + 4), [e.chemin[0] % L, Math.floor(e.chemin[0] / L), e.chemin.at(-1) % L, Math.floor(e.chemin.at(-1) / L)]);
      assert.deepEqual(cheminRelier(v, 0), [...e.chemin]);
      assert.deepEqual([l[F.OR_TENUES], l[F.OR_SEUIL], l[F.OR_SANS_PROGRES], l[F.OR_RESTE]], [0, e.chemin.length - 2, org.sansProgres[0], 300 - org.sansProgres[0]]);
      assert.deepEqual([l[F.OR_X1 + 7], F.OR_TENU, e.tenu], [0, F.OR_X1 + 7, 0], 'il se pousse encore');   // (164 f ; −1 avant)
      assert.deepEqual(Array.from(v.epingles.slice(0, F.EP_LARGEUR)), [e.n, e.x, e.y, RELIER, e.t0]);
      assert.equal(cheminRelier(v, 1), null);
    });
    avancerPartie(P, 1);
    for (const x of evenements(P)) if (x.type === 'relie' || x.type === 'epingleUsee' || x.type === 'relierTombe') fini = x;
    if (fini !== null) lire(v => {
      const k = [...Array(F.EV_LIGNES).keys()].find(r => v.evenements[r * F.EV_LARGEUR + F.EV_TYPE] === 64), b = k * F.EV_LARGEUR;
      assert.deepEqual([v.evenements[b + F.EV_A1], v.evenements[b + F.EV_A2], v.evenements[b + F.EV_A3]], [e.n, 1, e.chemin[e.chemin.length >> 1]]);
      // (164 f) l'ordre reste au champ 50, tenu : son passage entier, et il ne s'use plus
      const l = Array.from(v.ordres.slice(0, F.OR_LARGEUR));
      assert.deepEqual([l[F.OR_ORDRE], l[F.OR_JALON], l[F.OR_NB_JALONS], l[F.OR_TENU], l[F.OR_SANS_PROGRES], l[F.OR_RESTE]], [RELIER, e.chemin.length - 2, e.chemin.length - 2, 1, 0, -1]);
      assert.deepEqual(cheminRelier(v, 0), [...e.chemin]);
    });
  }
  soumettreJoueur(P, { type: 'rappeler', epingle: org.etat.intentions[0].n }); avancerPartie(P, 1); evenements(P);
  lire(v => assert.deepEqual([v.ordres[F.OR_ORDRE], v.ordres[F.OR_TENU]], [0, -1], 'levé'));
  assert.equal(fini?.type, 'relie', `la boucle se ferme : ${JSON.stringify(fini)}`); assert.ok(poussees.size >= 3, `${[...poussees]}`);
  // les refus : la cause au-dessus de l'organisme (a3 = 1 + 16 × cause), le nombre de cellules
  const refus = commande => { soumettreJoueur(P, commande); avancerPartie(P, 1); evenements(P); return lire(v => { for (let r = F.EV_LIGNES - 1; r >= 0; r--) { const b = r * F.EV_LARGEUR; if (v.evenements[b + F.EV_TYPE] === F.EVENEMENTS.refus) return [v.evenements[b + F.EV_A2], v.evenements[b + F.EV_A3]]; } return null; }); };
  assert.deepEqual(refus(relier(c.x, c.y, c.x, c.y)), [34, 1 + 16 * BRAS]);
  poser(M, org, rect(c.x - 18, c.y2 + 1, c.x - 18, c.y + 27).filter(([x, y]) => M.proprio[y * L + x] === 0)); poser(M, org, rect(c.x - 17, c.y + 27, c.x, c.y + 27).filter(([x, y]) => M.proprio[y * L + x] === 0));
  // (forme d'avant, trop lâche et fausse : du deuxième bras au troisième, 12 cellules, la commande était acceptée) du premier au troisième
  const v = INTENTION.jugerRelier(M, org, c.x, c.y, c.x, c.y + 27); assert.equal(v.cause, LOIN); assert.ok(v.n > BORNE, `${v.n}`);
  assert.deepEqual(refus(relier(c.x, c.y, c.x, c.y + 27)), [33, v.n]);
});

test('158 d : l\'état d\'un Relier se garde — instantané, sauvegarde du jeu, journal rejoué et jumelle, chemin entamé, au bit près, à chaque tic ; la matière est gardée', () => {
  // (le journal ne porte pas les cellules posées à la main : la partie rejouée part de la même scène)
  const { P, M, org, c } = partieAuDetour(2), m0 = matiere(M, 0); soumettreJoueur(P, c);
  for (let t = 0; t < 600 && !(org.etat.intentions[0]?.chemin?.filter(i => M.proprio[i] === 1).length >= 5); t++) avancerPartie(P, 1);
  assert.equal(org.etat.intentions[0]?.type, RELIER, 'le Relier est en cours');
  const tampon = new ArrayBuffer(tailleEtat(P)); copierEtat(P, tampon); const Q = restaurerPartie(lireLieu('detour'), tampon);
  const N = mondeDe(creerPartie(lireLieu('detour'), { graine: 2 })); restaurer(N, JSON.parse(JSON.stringify(instantane(M)))); assert.equal(empreinteMonde(N), empreinteMonde(M));
  const J = creerJumelle(P); copierDans(J, P);
  const R = partieAuDetour(2); soumettreJoueur(R.P, c); avancerPartie(R.P, M.tic - R.M.tic);
  // (forme d'avant : les empreintes un tic sur cinquante, le seul attrait de la jumelle au tic 60. Un travail mal repris se rattrape au relevé de
  // la seconde : l'essai passait à côté, docs/v2/s1/contre-s1-2a2.md, D1)
  for (let t = 0; t < 400; t++) {
    avancerPartie(P, 1); avancerPartie(Q, 1); avancerPartie(R.P, 1); avancer(N); avancerJumelle(J, 1); const e = empreintePartie(P);
    assert.equal(empreintePartie(Q), e, `sauvegarde, ${t}`); assert.equal(empreinteMonde(N), e, `instantané, ${t}`); assert.equal(empreinteMonde(J.monde), e, `jumelle, ${t}`); assert.equal(empreintePartie(R.P), e, `rejeu, ${t}`);
    if (t === 59) assert.deepEqual(Array.from(J.monde.organismes[1].attrait), Array.from(org.attrait), 'la jumelle');
  }
  assert.equal(org.etat.intentions[0]?.tenu, 1, 'la jonction et le passage tenu sont dans la fenêtre comparée (164 f)');
  assert.ok(Math.abs(matiere(M, 0) - m0) <= 1e-9 * m0, 'matière'); assert.equal(journal(P).at(-1).commande.x2, c.x2);
});

// treize reprises et treize copies d'une partie qui pousse un Relier, une tous les trois tics ; `avant` : un Appel posé d'abord (contre-s1-2a2-b.md, Y10)
function reprises(avant) {
  const { P, M, org, c } = partieAuDetour(2), V = partieAuDetour(2).P, J = creerJumelle(P), N = mondeDe(creerPartie(lireLieu('detour'), { graine: 2 })), vide = instantane(mondeDe(V)), rang = avant ? 1 : 0;
  if (avant) soumettreJoueur(P, { type: 'appeler', x: c.x + 8, y: c.y });
  soumettreJoueur(P, c); avancerPartie(P, 1);
  const ecarts = { reprise: [], copie: [] };
  for (let k = 0; k < 13; k++) {
    assert.equal(org.etat.intentions[rang]?.type, RELIER, `le Relier se pousse, reprise ${k}`);
    // (d'abord un monde sans Relier, joué une seconde : son travail est celui d'une partie qui n'en a pas)
    copierDans(J, V); avancerJumelle(J, 10); restaurer(N, vide); for (let t = 0; t < 10; t++) avancer(N);
    copierDans(J, P); restaurer(N, instantane(M));
    for (let t = 0; t < 3; t++) {
      avancerPartie(P, 1); avancer(N); avancerJumelle(J, 1); const e = empreintePartie(P);
      if (empreinteMonde(N) !== e) ecarts.reprise.push([k, t]); if (empreinteMonde(J.monde) !== e) ecarts.copie.push([k, t]);
    }
  }
  assert.deepEqual(ecarts, { reprise: [], copie: [] });
}
test('158 d, contre-épreuve D1 : une partie sauvée ou copiée à n\'importe quel tic de la seconde, pendant un Relier, reste la même — treize reprises et treize copies, une tous les trois tics ; la jumelle avait servi sans Relier', () => reprises(false));

test('158 d, contre-épreuve n2 (Y10) : de même quand un Appel est posé avant le Relier — les Relier se comptent sur toutes les épingles', () => reprises(true));

test('165 g, contre-épreuve n1 : une jumelle qui a tenu un Relier au même rang qu\'un Appel de la partie n\'en garde ni le second bout ni le passage — même état, même empreinte ; et l\'inverse', () => {
  const { P, M, org, c } = partieAuDetour(2), J = creerJumelle(P), epingles = m => m.organismes[1].etat.intentions;
  const memes = quand => {
    copierDans(J, P); assert.deepEqual(epingles(J.monde).map(t => Object.keys(t).sort()), epingles(M).map(t => Object.keys(t).sort()), `${quand} : les champs de chaque épingle`);
    assert.deepEqual(epingles(J.monde), epingles(M), quand); assert.equal(empreinteMonde(J.monde), empreintePartie(P), `${quand} : l'empreinte`);
  };
  const pousser = commande => { soumettreJoueur(P, commande); avancerPartie(P, 1); };
  pousser(c); assert.equal(epingles(M)[0].type, RELIER); memes('un Relier'); const relie = epingles(J.monde)[0].chemin;
  // l'épingle levée, le second jeton la remplace au même rang
  pousser({ type: 'rappeler', epingle: epingles(M)[0].n }); pousser({ type: 'appeler', x: c.x + 8, y: c.y });
  assert.deepEqual([epingles(M).length, epingles(M)[0].type, 'chemin' in epingles(M)[0]], [1, 2, false]); memes('un Appel');
  // la partie ne perd rien : le passage de sa jumelle n'était pas le sien ; un Relier de nouveau, au même rang
  assert.ok(relie.length > 2); avancerPartie(P, 61); pousser({ type: 'rappeler', epingle: epingles(M)[0].n }); pousser(c); assert.equal(epingles(M)[0].type, RELIER, 'un Relier de nouveau'); memes('un Relier de nouveau');
});

test('158 d : pendant un Relier seul, rien d\'autre que ses têtes n\'attire, à chaque tic, au début de l\'étape des pointes ; les cellules nées en réponse sont sur le chemin', () => {
  const { P, M, org, c } = partieAuDetour(), pointes = M.etapes.find(e => e.nom === 'pointes'), f = pointes.fonction; let vus = 0;
  soumettreJoueur(P, c); avancerPartie(P, 1);
  // (une ancienne tête morte ou un ancien chemin garderaient leur attrait jusqu'au relevé de la seconde : ici, rien ne meurt sur le chemin)
  pointes.fonction = m => { const e = org.etat.intentions[0]; if (e?.type === RELIER) { vus++; assert.deepEqual(attirent(m, org), tetes(m, e.chemin), `tic ${m.tic}`); } f(m); };
  const chemin = new Set(org.etat.intentions[0].chemin); let avant = Uint8Array.from(M.proprio), dirigees = 0;
  // (refondu, décision 164 f : l'ordre reste après la jonction ; forme d'avant : « t < 900 && org.etat.intentions.length > 0 »)
  for (let t = 0; t < 900 && org.etat.intentions[0]?.tenu === 0; t++) {
    avancerPartie(P, 1); evenements(P);
    for (let i = 0; i < M.N; i++) if (M.proprio[i] === 1 && avant[i] !== 1 && chemin.has(i)) dirigees++;
    avant = Uint8Array.from(M.proprio);
  }
  assert.ok(vus > 20 && dirigees >= 13, `${vus} tics, ${dirigees} cellules`);
});

test('158 d et f : l\'aperçu (apercuRelier) refait la règle sur la trame seule — même refus, même cause, même longueur, même chemin que la commande, sur 300 paires au sort de parties jouées', async () => {
  const { apercuRelier } = await import('../src/interface/relier.js'), { jouerScripte } = await import('../tools/automates/scriptes.mjs'), lecteur = creerLecteur();
  let hasard = 777; const tirer = n => { hasard = (hasard * 48271) % 2147483647; return Math.floor(hasard / 2147483647 * n); }, compte = { ok: 0 };
  // (refondu, décision 199 b : l'Appel va droit, celui d'Azur aussi ; à Premier contact, graine 3, un de ses bras est dans l'ombre entre les deux bras au tic 1 500. La règle de Relier lit le monde,
  // et le contourne ; la trame ne le montre pas, et l'aperçu passe dessus : deux longueurs pour un même refus. La règle de Relier n'a pas changé ; la graine 4 n'a personne dans l'ombre
  // sur ces cent paires. Forme d'avant : graine 3 aux trois lieux)
  for (const [lieu, tic, graine] of [['detour', 2400, 3], ['contact', 1500, 4], ['lampe', 2400, 3]]) {
    let P = null; jouerScripte(lieu, { graine, duree: tic, suivre(p) { P = p; } });
    const M = mondeDe(P), org = M.organismes[1]; republierTrame(P); const tr = prendreTrame(P), vue = lecteur.lire(tr.buffer);   // (le Scripté a déjà pris la trame du dernier tic)
    for (let k = 0; k < 100; k++) {
      const au = () => { const i = tirer(12) === 0 ? tirer(M.N) : org.liste[tirer(org.n)]; return [i % M.L, Math.floor(i / M.L)]; }, a = au();
      // (deux cellules proches ne font pas deux bras : cinq fois sur six, la seconde est à 8 cellules au moins)
      let b = au(); for (let q = tirer(6) === 0 ? 40 : 0; q < 40 && Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) < 8; q++) b = au();
      const r = apercuRelier(vue, a, b);
      const v = INTENTION.jugerRelier(M, org, ...a, ...b);
      assert.deepEqual([r.refus?.code ?? 0, r.refus?.cause ?? 0, r.cellules, r.chemin], [v.cause === 0 ? 0 : v.cause === LOIN ? 33 : 34, v.cause, v.n, v.chemin], `${lieu} : ${a} et ${b}`);
      const nom = r.refus === null ? 'ok' : r.refus.cause; compte[nom] = (compte[nom] ?? 0) + 1;
    }
    rendreTrame(P, tr.buffer);
  }
  assert.ok(compte.ok >= 5 && compte[BRAS] >= 5 && compte[PRES] >= 5 && compte[LOIN] >= 5, JSON.stringify(compte));
});

// ------------------------------------------------------------------------------------------- nés des mutations (docs/v2/s1/lot-s1-2a2.md § 4)

/** Ce que l'aperçu lit d'une petite scène : la maille, à qui est chaque cellule, les cœurs du joueur (comme tests/route-s1.test.mjs). */
function vueScene(m, org) {
  const proprio = Uint8Array.from(m.proprio, (p, i) => (m.mur[i] ? F.PROPRIO_MUR : p)), coeurs = new Int16Array(F.CO_LIGNES * F.CO_LARGEUR).fill(-1);
  org.etat.coeurs.forEach((c, r) => { coeurs[r * F.CO_LARGEUR + F.CO_X] = c.cellule % m.L; coeurs[r * F.CO_LARGEUR + F.CO_Y] = Math.floor(c.cellule / m.L); });
  return { W: m.L, H: m.H, N: m.N, proprio, coeurs };
}

test('158 d, nés des mutations : les bornes au plus juste, pour la commande et pour l\'aperçu — 20 cellules passent, 21 non ; un corps aussi long que le passage est de près, plus long non (164 f) ; deux parts détachées ; l\'amas', async () => {
  const { apercuRelier } = await import('../src/interface/relier.js');
  const coupe = s => { oter(s.monde, s.org, [[22, 20], [22, 35]]); composerCorps(s.monde, s.org); };
  for (const [dit, options, a, b, cause, n, avant] of [
    ['20 cellules', { cellules: PEIGNE(41) }, [40, 20], [40, 41], 0, 20], ['21 cellules', { cellules: PEIGNE(42) }, [40, 20], [40, 42], LOIN, 21],
    // par le corps, en cinquièmes de cellule : 5 × (2 × (x − 20) + 15) − 6, les deux coins pris en biais ; le passage : 75
    // (refondu, décision 164 f, une fois le passage au lieu de deux ; forme d'avant : 149 pour 75 refusé, 159 pour 75 accepté)
    ['le corps fait 149 pour 75', {}, [28, 20], [28, 35], 0, 14], ['94 pour 94', AUGE(15), [30, 20], [44, 20], PRES, 13], ['94 pour 90', AUGE(16), [30, 20], [44, 20], 0, 13],
    ['deux parts détachées', {}, [40, 20], [40, 35], DETACHE, 0, coupe],
    ['du milieu d\'un amas', { cellules: [...PEIGNE(45), ...rect(41, 14, 53, 26)] }, [47, 20], [40, 45], 0, 18]]) {
    const s = await scene(options); if (avant) avant(s);
    const m = s.monde, v = apercuRelier(vueScene(m, s.org), a, b), e = commander(m, relier(...a, ...b));
    assert.deepEqual(e.map(x => [x.cause, x.cellules]), cause === 0 ? [] : [[cause, n]], dit);
    assert.deepEqual([v.refus?.cause ?? 0, v.cellules], [cause, n], `l'aperçu, ${dit}`);
    if (cause === 0) assert.deepEqual(v.chemin, [...s.org.etat.intentions[0].chemin], dit);
  }
});

test('158 d, nés des mutations : une seule cellule d\'un autre sur un pas en biais du passage, ses coins libres, suffit à le refaire ; et il repart du bout de la pousse, non du bras', async () => {
  const s = await scene({ cellules: [...PEIGNE(35), ...rect(41, 35, 52, 35)] }), m = s.monde, org = s.org; assert.deepEqual(commander(m, relier(40, 20, 52, 35)), []);
  const c = [...org.etat.intentions[0].chemin].map(s.xy), biais = k => c[k][0] !== c[k - 1][0] && c[k][1] !== c[k - 1][1], k = c.findIndex((_, q) => q > 1 && q < c.length - 1 && biais(q) && biais(q + 1));
  assert.ok(k > 0, 'deux pas en biais de suite'); poser(m, creerCorps(m, { nom: 'azur' }), [c[k]]);
  assert.deepEqual(s.seconde(), []); const apres = [...org.etat.intentions[0].chemin].map(s.xy);
  assert.notDeepEqual(apres, c); assert.ok(!apres.some(([x, y]) => x === c[k][0] && y === c[k][1]));
  // sept cellules poussées depuis le haut, puis un mur vivant plus bas : le passage refait part de la septième, ou de l'une des trois d'avant
  const p = await scene(), M = p.monde; commander(M, relier(40, 20, 40, 35)); poser(M, p.org, rect(40, 21, 40, 27)); poser(M, creerCorps(M, { nom: 'azur' }), rect(38, 31, 42, 31));
  assert.deepEqual(p.seconde(), []); const [t] = p.org.etat.intentions; assert.ok(t.y >= 24 && t.y <= 27, `${t.x}, ${t.y}`);
  assert.equal(t.chemin.length - 2, passageLibre(M, bout(M, p.i(40, 27)), bout(M, p.i(40, 35))).n);
});

test('158 d, nés des mutations : relierTombe dit sa cause à l\'écran ; l\'automate de l\'écran lit la notion d\'un Relier', async () => {
  const { notionDeCommandeEcran } = await import('../src/interface/automates/ecran.js'); assert.equal(notionDeCommandeEcran(relier(1, 1, 2, 2)), 'relier');
  const { P, M, org, c } = partieAuDetour(); soumettreJoueur(P, c); avancerPartie(P, 1); evenements(P); assert.equal(org.etat.intentions.length, 1);
  oter(M, org, rect(c.x - 17, c.y, c.x, c.y)); let e = null;
  for (let t = 0; t < 20 && e === null; t++) { avancerPartie(P, 1); e = evenements(P).find(x => x.type === 'relierTombe') ?? null; }
  assert.equal(e?.cause, BRAS); const tr = prendreTrame(P), v = creerLecteur().lire(tr.buffer), b = [...Array(F.EV_LIGNES).keys()].find(r => v.evenements[r * F.EV_LARGEUR + F.EV_TYPE] === 65) * F.EV_LARGEUR;
  assert.deepEqual([v.evenements[b + F.EV_A1], v.evenements[b + F.EV_A2]], [e.epingle, BRAS]); rendreTrame(P, tr.buffer);
});

// ------------------------------------------------------------------------------------------- nés de la contre-épreuve (docs/v2/s1/contre-s1-2a2.md)

test('158 d, contre-épreuve m3 (X6) : deux cellules d\'un même bras détaché — « pas deux bras » se dit avant « détachées », pour la commande et pour l\'aperçu', async () => {
  const { apercuRelier } = await import('../src/interface/relier.js'), s = await scene(), m = s.monde; oter(m, s.org, [[22, 20], [22, 35]]); composerCorps(m, s.org);
  assert.ok(m.tDelie[s.i(40, 20)] >= 0 && m.tDelie[s.i(36, 20)] >= 0, 'le bras du haut est détaché');
  for (const [b, cause] of [[[36, 20], BRAS], [[40, 35], DETACHE]]) {
    assert.equal(apercuRelier(vueScene(m, s.org), [40, 20], b).refus.cause, cause, `l'aperçu, ${b}`);
    assert.deepEqual(commander(m, relier(40, 20, ...b)).map(e => [e.code, e.cause]), [[34, cause]], `la commande, ${b}`);
  }
});

test('158 d, contre-épreuve m3 (X11, X12) : le passage coupé, les deux pousses qui se touchent par le corps ferment la boucle (relie), et le passage tenu est celui du corps, d\'un bout à l\'autre (164 f) ; si l\'un des deux bouts est mort, elles ne la ferment pas (relierTombe, un bras perdu)', async () => {
  // les deux pousses contournent d'elles-mêmes la cellule (40, 28), qu'un autre a prise
  const s = await scene(), m = s.monde; commander(m, relier(40, 20, 40, 35));
  poser(m, creerCorps(m, { nom: 'azur' }), [[40, 28]]); poser(m, s.org, [...rect(40, 21, 40, 27), ...rect(40, 29, 40, 34), [41, 27], [42, 28], [41, 29]]);
  // (refondu, décision 164 f ; forme d'avant : l'épingle partie, son jeton libre)
  assert.deepEqual(s.seconde(), [['relie', 1]]); const [t] = s.org.etat.intentions; assert.deepEqual([t.tenu, etats(s.org).filter(x => x === PRIS).length], [1, 1]);
  assert.deepEqual(t.chemin.map(s.xy), [...rect(40, 20, 40, 27), [41, 27], [42, 28], [41, 29], ...rect(40, 29, 40, 35)]); assert.equal(m.evenements.at(-1).cellules, t.chemin.length - 2);
  assert.deepEqual([t.x, t.y, t.x2, t.y2], [40, 20, 40, 35]); assert.deepEqual(attirent(m, s.org), []);
  // la pousse du bas a rempli tout le passage ; le bout du haut meurt : le bras (39, 20) la touche encore
  const p = await scene(), M = p.monde; commander(M, relier(40, 20, 40, 35)); poser(M, p.org, rect(40, 21, 40, 34)); oter(M, p.org, [[40, 20]]);
  assert.deepEqual(p.seconde(), [['relierTombe', 1]]); assert.equal(M.evenements.at(-1).cause, BRAS);
});

test('158 d et 164 f (X11, X12) : le passage fermé par le corps ne repasse jamais par une cellule — le corps remonte d\'une cellule la pousse du haut avant de rejoindre celle du bas', async () => {
  // deux bras décalés : le passage descend droit, puis en diagonale ; une autre, en (37, 27), ferme son premier pas en diagonale
  const s = await scene({ cellules: [[20, 28], ...rect(20, 20, 20, 27), ...rect(20, 29, 20, 45), ...rect(21, 20, 36, 20), ...rect(21, 45, 60, 45), ...rect(60, 35, 60, 44), ...rect(44, 35, 59, 35)] }), m = s.monde;
  const bas = [[38, 29], [39, 30], [40, 31], [41, 32], [42, 33], [43, 34], [44, 35]], lien = [[37, 26], [38, 26], [38, 27], [38, 28]];
  assert.deepEqual(commander(m, relier(36, 20, 44, 35)), []); const [t] = s.org.etat.intentions;
  assert.deepEqual(t.chemin.map(s.xy), [...rect(36, 20, 36, 27), [37, 28], ...bas]);
  poser(m, creerCorps(m, { nom: 'azur' }), [[37, 27]]); poser(m, s.org, [...rect(36, 21, 36, 27), [37, 28], ...bas.slice(0, -1), ...lien]);
  assert.deepEqual(s.seconde(), [['relie', 1]]);
  // de (36, 27), le corps repasse par (36, 26) : le passage tenu s'y coupe, sans la pointe morte (36, 27)
  assert.deepEqual(t.chemin.map(s.xy), [...rect(36, 20, 36, 26), ...lien, [37, 28], ...bas]); assert.equal(m.evenements.at(-1).cellules, t.chemin.length - 2);
});

test('158 d, contre-épreuve m3 (X13) : un bout mort se reprend sur le bras, jamais sur sa propre pousse, isolée', async () => {
  const s = await scene(), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35));
  poser(m, org, [[40, 21], [40, 22]]); oter(m, org, [[40, 20], [39, 20]]); assert.deepEqual(s.seconde(), []);
  const [t] = org.etat.intentions; assert.deepEqual([t.x, t.y], [38, 20]); assert.deepEqual(s.xy(t.chemin[0]), [38, 20]);
});

test('158 d, contre-épreuve m5 : une Poussée vers un Relier presse les pointes de ses deux bouts — la cible la plus proche se mesure au plus proche des deux (J2, § 3.10.4) ; celles d\'une autre épingle, non', async () => {
  const { facteurPoussee } = await import('../src/logique/poussee.js'), s = await scene(), m = s.monde;
  commander(m, relier(40, 20, 40, 35)); commander(m, { type: 'appeler', org: 1, x: 48, y: 41 }); assert.deepEqual(s.org.etat.intentions.map(t => [t.n, t.type]), [[1, RELIER], [2, 2]]);
  const vers = epingle => { Object.assign(m.etatJ2.poussees[0], { org: 1, coeur: 0, epingle, reste: 10, fin: m.tic + 60 }); return [[40, 20], [40, 35], [47, 41]].map(c => facteurPoussee(m, 1, s.i(...c))); };
  assert.deepEqual(vers(1), [3, 3, 1], 'le premier bout, le second, l\'Appel'); assert.deepEqual(vers(2), [1, 1, 3]);
});

// ---------------------------------------------------------------- gardes sans essai (contre-s1-2a2-b.md, n2 : Y1, Y4, Y6, Y7 ; contre-s1-2a3.md, m1 : Z5, Z6, Z8)
// (nés verts ; chacun vu en échec sous sa mutation, versée à tools/sondes/mutations-s2a3.mjs)
test('158 d, contre-épreuve n2 (Y1, Y4) : la Poussée mesure chacun des deux bouts à sa place — deux bouts qui n\'ont pas le même x, et un Appel plus près de l\'un d\'eux que l\'autre bout', async () => {
  const { facteurPoussee } = await import('../src/logique/poussee.js'), cellules = [[20, 28], ...rect(20, 20, 20, 27), ...rect(20, 29, 20, 35), ...rect(21, 20, 40, 20), ...rect(21, 35, 30, 35)];
  // l'Appel près du premier bout, puis du second
  for (const [[x, y], pointe] of [[[43, 23], [42, 23]], [[34, 38], [33, 38]]]) {
    const s = await scene({ cellules }), m = s.monde; assert.deepEqual(commander(m, relier(40, 20, 30, 35)), []); assert.deepEqual(commander(m, { type: 'appeler', org: 1, x, y }), []);
    const [t] = s.org.etat.intentions; assert.deepEqual([t.type, t.x, t.y, t.x2, t.y2, s.org.etat.intentions.length], [RELIER, 37, 20, 30, 35, 2]);
    const vers = epingle => { Object.assign(m.etatJ2.poussees[0], { org: 1, coeur: 0, epingle, reste: 10, fin: m.tic + 60 }); return [[37, 20], [30, 35], pointe].map(c => facteurPoussee(m, 1, s.i(...c))); };
    assert.deepEqual(vers(1), [3, 3, 1], `l'Appel en (${x}, ${y}) : le Relier presse ses deux bouts`); assert.deepEqual(vers(2), [1, 1, 3], `l'Appel en (${x}, ${y})`);
  }
});

test('158 d, contre-épreuve n2 (Y6, Y7) : l\'autre bout — le second mort, deux pousses qui se touchent ne ferment pas la boucle (relierTombe, un bras perdu) ; un second bout mort se reprend sur son bras, non près du premier', async () => {
  const p = await scene(), M = p.monde; commander(M, relier(40, 20, 40, 35)); poser(M, p.org, rect(40, 21, 40, 34)); oter(M, p.org, [[40, 35]]);
  assert.deepEqual(p.seconde(), [['relierTombe', 1]]); assert.equal(M.evenements.at(-1).cause, BRAS);
  const s = await scene(), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35)); poser(m, org, [[40, 34], [40, 33]]); oter(m, org, [[40, 35], [39, 35]]); assert.deepEqual(s.seconde(), []);
  // (le premier bout, vivant, donne au passage refait sa cellule la plus proche du second, repris : tout droit, 14 cellules)
  const [t] = org.etat.intentions; assert.deepEqual([t.x, t.y, t.x2, t.y2], [38, 20, 38, 35]); assert.deepEqual(t.chemin.map(s.xy), rect(38, 20, 38, 35));
});

test('164 f, contre-épreuve m1 (Z5) : le second bout d\'un passage tenu meurt — comme le premier, il attire tant que son bras est là ; sans son bras, l\'ordre tombe (relierTombe, un bras perdu)', async () => {
  const s = await scene(), m = s.monde, org = s.org; commander(m, relier(40, 20, 40, 35)); poser(m, org, rect(40, 21, 40, 34)); assert.deepEqual(s.seconde(), [['relie', 1]]);
  oter(m, org, [[40, 35]]); assert.deepEqual(s.seconde(), []); assert.deepEqual([org.etat.intentions[0].tenu, ...attirent(m, org).map(s.xy)], [1, [40, 35]]);
  oter(m, org, rect(21, 35, 39, 35)); assert.deepEqual(s.seconde(), [['relierTombe', 1]]); assert.equal(m.evenements.at(-1).cause, BRAS);
  assert.deepEqual([org.etat.intentions.length, etats(org).every(x => x === LIBRE)], [0, true]);
});

test('164 f, contre-épreuve m1 (Z6, Z8) : un passage tenu coupé que le corps contourne déjà reste tenu, par le corps — relie ne se redit pas ; au-delà de 20 cellules, l\'ordre tombe (relierTombe, trop long)', async () => {
  // le corps longe le passage en x = 41, autour de la cellule qu'un autre prend ; un passage de `n` cellules, `long` par le corps
  const couper = async bas => {
    const s = await scene({ cellules: PEIGNE(bas) }), m = s.monde, org = s.org; assert.deepEqual(commander(m, relier(40, 20, 40, bas)), []); poser(m, org, rect(40, 21, 40, bas - 1)); assert.deepEqual(s.seconde(), [['relie', 1]]);
    poser(m, org, rect(41, 27, 41, 29)); assert.deepEqual(s.seconde(), []); oter(m, org, [[40, 28]]); poser(m, creerCorps(m, { nom: 'azur' }), [[40, 28]]); return s;
  };
  const s = await couper(35), [t] = s.org.etat.intentions;
  for (let k = 0; k < 3; k++) assert.deepEqual(s.seconde(), [], `seconde ${k} : rien de neuf à dire`);
  assert.deepEqual([t.tenu, etats(s.org).filter(x => x === PRIS).length, ...attirent(s.monde, s.org)], [1, 1]);
  assert.deepEqual(t.chemin.map(s.xy), [...rect(40, 20, 40, 27), ...rect(41, 27, 41, 29), ...rect(40, 29, 40, 35)]);
  // 20 cellules tenues, 22 par le corps
  const l = await couper(41); assert.equal(l.org.etat.intentions[0].chemin.length - 2, BORNE); assert.deepEqual(l.seconde(), [['relierTombe', 1]]);
  const e = l.monde.evenements.at(-1); assert.deepEqual([e.cause, e.cellules, l.org.etat.intentions.length, etats(l.org).every(x => x === LIBRE)], [LOIN, BORNE + 2, 0, true]);
});

test('278 (a), lot T2b-28 : un Relier attend son tour comme un Appel : tant qu\'une autre épingle reçoit plus de dix fois ses pointes, son compte ne monte pas ; seul, il monte', async () => {
  const vu = async servie => {
    const s = await scene(); commander(s.monde, relier(38, 20, 38, 35)); const n = INTENTION.appelerEpingle(s.monde, s.org, 70, 60, 2); assert.equal(s.org.etat.intentions.length, 2);
    for (let k = 0; k < 12; k++) { const S = s.org.serviesEpingles; for (let c = 0; c < INTENTION.SERVIES_CASES; c++) S[INTENTION.SERVIES_LARGEUR * c + 2] = servie; s.seconde(); }
    assert.equal(s.org.etat.intentions[0].type, INTENTION.TYPE_RELIER); return [INTENTION.passeAvant(s.org, 0) === n, s.org.sansProgres[0]];
  };
  const [attend, compte] = await vu(100), [libre, court] = await vu(0); assert.deepEqual([attend, libre], [true, false]); assert.ok(compte <= 10, `une seconde avant le premier relevé, puis rien : ${compte}`); assert.equal(court, 120);
});
