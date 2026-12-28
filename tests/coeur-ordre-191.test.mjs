// Décision 191 (a) du cahier du J3 (tâche T2b-1a) : le cœur du joueur ne marche que sur ordre. Jusque-là, à Premier contact, un cœur affamé partait de
// lui-même vers ce qui nourrit le corps, et la carte le datait (« Ton cœur part dans 2 pouls »). Le joueur : « plus de contrôle ». Maintenant :
// - la règle : `coeurFixe` 1 à Premier contact, et au Dédale où la mesure n'y perd rien (docs/v2/s1/releves/191-coeur-acte2.jsonl) ; un cœur affamé y reste ; l'ordre qu'on lui donne est gratuit jusqu'au bout (197 a), dans tous les lieux, La lampe
//   comprise (formes d'avant : contact.json sans la donnée ; coeur.js, pasGratuit, « !coeurFixe(monde, org) && », décision 164 g). Azur garde sa marche ;
// - l'écran : (décision 209, lot T2b-6) la proposition du [Cœur], qui disait que c'est gratuit et revenait à chaque faim, se tait : la suivre n'aidait à rien (tests/conseils-209.test.mjs) ;
//   [Cœur] armé, l'endroit où l'envoyer est marqué sur la carte ; « il part dans N pouls » ne se dit plus là où il ne part plus.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1a.mjs, série C.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { pasGratuit } from '../src/logique/coeur.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { marcheDuCoeur } from '../src/interface/vue-ecran.js';
import { scene } from '../src/interface/lentilles.js';
import * as PROPOSITIONS from '../src/interface/propositions.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { ANCRAGES_ACTE_II } from '../src/interface/carnet.js';
import { texteLigne } from '../src/interface/textes/acte1.js';
import { LIGNES_ACTE_II } from '../src/interface/textes/acte2.js';
import { CO_CIBLE_X, CO_CIBLE_Y, EVENEMENTS, JOUEUR } from '../src/logique/trame-format.js';
import { observer } from '../src/interface/observer.js';
import { creerVueObservee } from '../src/interface/automates/vue-observee.js';
import { creerScripteLieu } from '../tools/automates/scriptes.mjs';
import { lireLieu } from './aides/s1.mjs';
import { banc, COEUR } from './aides/ordres-s2c1.mjs';
import { goutte, segment } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const net = t => t.replaceAll('\u00a0', ' ').replaceAll('\u2019', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const conseil = (vue, seul) => (PROPOSITIONS.conseilCoeur ?? (() => assert.fail('propositions.js, conseilCoeur : pas encore')))(vue, seul);

// ---------------------------------------------------------------- la règle

// (défaut latent depuis S1-2a2) l'automate de l'écran lisait 0 à la place de « aucune cible » : pour lui le cœur marchait toujours, et il ne l'a jamais envoyé une fois
test('191 (a) : l\'automate de l\'écran voit si son cœur marche : aucune cible sans marche, la sienne en marche', () => {
  const cible = c => { const v = creerVueObservee().lire(observer(affame({}, c).vue, { j2: true })).coeurs; return [v[CO_CIBLE_X], v[CO_CIBLE_Y]]; };
  assert.deepEqual([cible({}), cible({ cible: [60, 52] })], [[-1, -1], [60, 52]]);
});

/** Joue Premier contact avec son Scripté : les pas de faim de chaque organisme, et ce que l'écran dirait du départ de son cœur, toutes les dix tics. */
function jouer(source, graine, duree) {
  const P = creerPartie(source, { graine }), A = creerScripteLieu(source.nom), lecteur = creerLecteur(), pas = { 1: 0, 2: 0 }, dits = new Set();
  let affame = 0;
  for (let t = 0; t < duree; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'coeurDeplace' && e.cause === 'faim') pas[e.org]++;
    if (t % 10 === 9) { const T = prendreTrame(P), m = marcheDuCoeur(lecteur.lire(T.buffer), 0); if (m !== null && m >= 0) dits.add(m); if (mondeDe(P).organismes[1].etat.coeurs[0]?.faim >= 3) affame++; rendreTrame(P, T.buffer); }
    A.apres(P, ev);
  }
  return { pas, dits: [...dits], affame };
}

test('191 (a) : à Premier contact, le cœur du joueur ne fait aucun pas de lui-même, tout affamé qu\'il est, et l\'écran n\'annonce aucun départ ; Azur garde sa marche', () => {
  const L = lireLieu('contact'); assert.equal(L.coeurFixe, 1);
  const ici = jouer(L, 3, 1500), { coeurFixe: _, ...avant } = L, jadis = jouer(avant, 3, 1500);
  assert.ok(ici.affame >= 20, `il a eu faim (${ici.affame} lectures)`);
  assert.deepEqual([ici.pas[1], ici.dits], [0, []]); assert.ok(ici.pas[2] > 0, 'Azur marche');
  assert.ok(jadis.pas[1] > 0 && jadis.dits.includes(1), `la règle d'avant, sur la même graine : ${jadis.pas[1]} pas, un départ daté`);
});

test('191 (a) : au Dédale, le cœur du joueur ne fait aucun pas de lui-même non plus ; à Carmin de même, où [Cœur] s\'est ouvert avec la décision 256', () => {
  const L = lireLieu('dedale'); assert.equal(L.coeurFixe, 1);
  const ici = jouer(L, 1, 1500), { coeurFixe: _, ...avant } = L, jadis = jouer(avant, 1, 1500);
  assert.ok(ici.affame >= 5, `il a eu faim (${ici.affame} lectures)`); assert.deepEqual([ici.pas[1], ici.dits], [0, []]); assert.ok(jadis.pas[1] > 0, `la règle d'avant : ${jadis.pas[1]} pas`);
  const C = lireLieu('carmin'); assert.deepEqual([C.coeurFixe, [...C.notions, ...(C.aides ?? [])].includes('deplacerCoeur')], [1, true], 'il ne part que sur ordre, et l\'ordre y est (lot T3-6 ; avant, ni l\'un ni l\'autre : « à Carmin, rien ne l\'enverrait »)');
});

// (refondu à la décision 197 a ; formes d'avant : « gratuit tant qu'il a faim », « gratuit tant qu'il en manque » ; puis à la 230 a et c, lot T3-1 : « […], c'est gratuit. », faux d'un cœur qui a de quoi payer)
test('191 (a), 230 (c) : Le dédale dit une fois que ton cœur a faim et que toi seul le mènes', () => {
  const dit = faim => net(texteLigne(LIGNES_ACTE_II.find(l => l.id === 'dedale.faim'), { faim }));
  assert.equal(dit(1), 'Ton cœur a faim. Il ne bouge que si tu le mènes : [Déplacer le cœur], même plus loin que ton corps.');
  assert.equal(dit(0), 'Peu de sucre arrive à ton cœur. Il ne bouge que si tu le mènes : [Déplacer le cœur], même plus loin que ton corps.');
  for (const f of [0, 1]) conforme(dit(f));
  const ancre = ANCRAGES_ACTE_II['dedale.faim']; assert.deepEqual([ancre.evenement, ancre.si(0, -1, JOUEUR), ancre.si(0, -1, 2)], [EVENEMENTS.coeurAffame, true, false], 'à la troisième faim, celle du joueur');
});

test('191 (a) : dans tous les lieux où [Cœur] est ouvert, les pas ordonnés d\'un cœur affamé sont gratuits (au Dédale, si son Trésor est vide), ceux d\'un cœur nourri se paient ; ceux d\'Azur aussi', () => {
  // (à Carmin, [Cœur] n'est pas ouvert : sa marche de faim y reste ; mesuré, docs/v2/s1/lot-t2b-1a.md)
  for (const nom of ['contact', 'lampe', 'dedale']) {
    const L = lireLieu(nom); assert.ok([...L.notions, ...(L.aides ?? [])].includes('deplacerCoeur'), `${nom} : [Cœur] y est ouvert`);
    const m = mondeDe(creerPartie(L, { graine: 1 })), org = m.organismes[1], H = org.etat.coeurs[0];
    // (décision 230 c, lot T3-1) au Dédale, le prix ne suit plus la faim mais le Trésor : 2 S le pas tant qu'il les a. Forme d'avant : la même liste dans les trois lieux
    if (nom === 'dedale') { assert.deepEqual([[40, 9], [2, 0], [1, 9], [0, 0]].map(([t, f]) => { H.tresor[0] = t; H.faim = f; return pasGratuit(m, org, H); }), [false, false, true, true], nom); continue; }
    while (m.tic % (org.P.periodePouls | 0) === (org.P.periodePouls | 0) - 1) m.tic++;
    assert.deepEqual([0, 2, 3, 9].map(f => { H.faim = f; return pasGratuit(m, org, H); }), [false, false, true, true], nom);
    const autre = m.organismes[2]; if (autre) { const A = autre.etat.coeurs[0]; A.faim = 9; assert.equal(pasGratuit(m, autre, A), false, `${nom} : une rivale`); }
  }
});

// ---------------------------------------------------------------- l'écran

const BRAS = [...goutte(52, 52), ...segment(56, 52, 76, 52), ...segment(56, 53, 76, 53)], flocon = (x, y, o = {}) => ({ numero: 4, x, y, reste: 200, resteInitial: 481, ...o });
/** Un cœur affamé, au bout d'un bras de 24 cellules qui tient un flocon. */
const scenes = (o = {}, c = {}) => ({ corps: BRAS, etrangers: [], epingles: [], structures: [], gisements: [flocon(76, 52)], coeurs: [{ ...COEUR, faim: 4, ...c }], ...o });
const affame = (o, c) => banc({ monde: scenes(o, c) });

// (vu sur la vraie page, Premier contact, graine 2, tic 1 400 : « c'est gratuit », puis « 21 pas · 38 S, tu en as 5 » sur la fiche. Les pas ne coûtent rien tant qu'il a faim, 164 g ;
// nourri par les veines de son bras dès le troisième pas, il payait les autres, 186 a. L'écran l'a dit : « gratuit tant qu'il a faim », « Ton cœur ici · gratuit au départ ». La décision 197 (a) a
// changé la règle à la place : l'ordre donné à un cœur affamé est gratuit jusqu'au bout, et l'écran dit de nouveau « c'est gratuit », ce qui est vrai)
test('191 (a), 197 (a) : l\'aide de l\'ordre [Cœur] dit que c\'est gratuit s\'il a faim, dans tous les lieux', () => {
  assert.equal(net(aideOrdre({ arme: 'coeur', lame: false, jalons: [] }).texte), 'Cœur : touche où l\'envoyer, même plus loin que ton corps · 2 S par pas, gratuit s\'il a faim');   // (décision 230 a, lot T3-1) forme d'avant : « touche une cellule éclairée de ton corps »
});

test('191 (a) : l\'endroit où l\'envoyer : la cellule de ton corps la plus proche de lui sur un flocon tenu ; aucun s\'il n\'a pas faim, s\'il y est, s\'il y va, ou si Azur touche ce flocon', () => {
  const b = affame(), c = conseil(b.vue);
  assert.deepEqual([c?.coeur, c?.y === 52 || c?.y === 53, c?.x >= 73 && c?.x <= 76], [0, true, true], JSON.stringify(c));
  assert.equal(conseil(affame({}, { faim: 2 }).vue), null, 'pas encore affamé');
  assert.equal(conseil(affame({ gisements: [flocon(57, 52)] }).vue), null, 'il y est presque');
  assert.equal(conseil(affame({}, { cible: [60, 52] }).vue), null, 'il marche seul (Le dédale, Carmin)');
  assert.equal(conseil(affame({ etrangers: segment(80, 48, 80, 56).map(([x, y]) => [x, y, 2]) }).vue), null, 'Azur à quatre cellules : elle l\'y mangerait');
  assert.ok(conseil(affame({ etrangers: segment(90, 48, 90, 56).map(([x, y]) => [x, y, 2]) }).vue) !== null, 'Azur plus loin');
});

test('191 (a) : [Cœur] armé, affamé : l\'endroit conseillé est marqué sur la carte, « Ton cœur ici · gratuit » ; sous la souris, la visée prend sa place ; nourri, rien ne se marque', () => {
  const toile = b => scene(b.vue, b.etat(), b.camera, { mesurer: t => 7 * t.length, sortie: {} }), b = affame();
  assert.equal(toile(b).ordres.demande, null, 'au repos');
  assert.ok(b.ordre('coeur')); const c = conseil(b.vue), p = b.ecran([c.x, c.y]), o = toile(b).ordres;
  assert.deepEqual([o.demande?.x, o.demande?.y, net(o.bulle?.texte ?? ''), o.bulle?.refus], [Math.round(p.x), Math.round(p.y), 'Ton cœur ici · gratuit', false]); conforme(o.bulle.texte);
  b.survol([60, 52]); assert.equal(net(toile(b).ordres.bulle.texte), 'Ton cœur ici', 'la visée');
  const n = affame({}, { faim: 0 }); assert.ok(n.ordre('coeur')); assert.deepEqual([toile(n).ordres.demande, toile(n).ordres.bulle], [null, null]);
});
