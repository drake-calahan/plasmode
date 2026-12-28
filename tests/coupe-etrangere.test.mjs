// Cahier du jalon 2, § 3.10.3 et J2-08 (a à h) : les coupes. Ta coupe (celle du J1) et la coupe étrangère
// `couper { org : o, x0, y0, x1, y1, cible : q }` : acceptation (un bout à ≤ 2 cellules d'une cellule vivante de o, ou dans
// son territoire, ou dans son couloir de Morsure ; sinon refus 11 « hors territoire »), jeton immobilisé 180 tics (cause
// coupe), verrou d'une coupe étrangère par pouls pour une rivale, cellules de q à moins de 1,5 du segment tronquées devant
// un cœur (coupe partielle, refusée seulement si elle n'a rien coupé), entaille d'une arête de D ≥ 0,5·Dmax (D divisé par 2, drapeau entaillee, aucune cellule ôtée ;
// le coup suivant qui la croise la tranche), matière au sol, Humeur de q −3 ; cicatrice de toute coupe (aucune naissance
// à ≤ 3 cellules pendant 360 tics) ; drapeaux brecheE et brecheC de la brèche (§ 0.6, décision 19).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, matiere, instantane, restaurer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { IMMOBILISE, LIBRE } from '../src/logique/intention.js';
import { refusCoupe } from '../src/interface/offre.js';
import { porteeLame } from '../src/logique/coupe.js';
import { porteeLameDe } from './aides/portee-lame.mjs';
import { BP_LARGEUR, BP_SEUL, EP_LARGEUR, EP_LIGNES, JE_LIBRES, PROPRIO_MUR, VIDE } from '../src/logique/trame-format.js';

/** Monde de l'acte I, W × H, deux organismes : le joueur (1) et Azur (2), barre d'Azur sur y = yb, x de xa à xb. */
function scene({ W = 40, H = 30, yb = 15, xa = 15, xb = 25, joueur = [[5, 15], [6, 15], [7, 15]], acte = 1, souche = 0 } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = acte;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true }), b = creerCorps(monde, { nom: 'azur' });
  if (souche !== 0) b.etatJ2.souche = souche;   // (J2-08 h : Azur, souche 2 ; coupe.js ne pose la brèche que contre elle)
  const ix = (x, y) => y * W + x;
  for (const [x, y] of joueur) naitre(monde, a, ix(x, y), 1);
  placerCoeur(monde, a, ix(joueur[0][0], joueur[0][1]));
  for (let x = xa; x <= xb; x++) naitre(monde, b, ix(x, yb), 1);
  placerCoeur(monde, b, ix(xb, yb));
  return { monde, a, b, ix };
}
const couper = (monde, c) => monde.executeurs.couper(monde, { type: 'couper', ...c });
const refus = monde => monde.evenements.filter(e => e.type === 'refus').map(e => e.code);
const etat = monde => { const s = instantane(monde); delete s.evenements; return JSON.stringify(s); };
const libres = org => org.etat.jetons.filter(j => j.etat === LIBRE).length;

// (décision 260 a, 5 du J3 : l'essai demandait un refus à toute coupe partielle ; celle qui a pris une cellule n'en publie plus, tests/coupe-260.test.mjs)
test('J2-08 a : coupe sur le cœur, la tienne ou une étrangère : coupe partielle (partiel 1), aucune cellule de cœur coupée, aucun refus quand elle a pris une cellule ; sinon le refus « cœur » (raison 3)', () => {
  // étrangère : le joueur, tout près, coupe la barre d'Azur jusqu'à son cœur (25, 15)
  const s = scene({ joueur: [[5, 15], [20, 12], [21, 12], [22, 12]] });
  couper(s.monde, { org: 1, x0: 20.5, y0: 13, x1: 25, y1: 15, cible: 2 });
  assert.equal(s.monde.proprio[s.ix(25, 15)], 2, 'le cœur d\'Azur reste');
  const cp = s.monde.evenements.find(e => e.type === 'coupe');
  assert.ok(cp && cp.partiel === 1, 'coupe partielle publiée');
  assert.ok(cp.cellules > 0, 'elle a pris une cellule'); assert.deepEqual(refus(s.monde), [], 'réussie : aucun refus');
  // la tienne (règle du J1) : de même
  const t = scene();
  couper(t.monde, { org: 1, x0: 7, y0: 15, x1: 5, y1: 15 });
  assert.equal(t.monde.proprio[t.ix(5, 15)], 1, 'ton cœur reste');
  assert.ok(t.monde.evenements.find(e => e.type === 'coupe').cellules > 0); assert.deepEqual(refus(t.monde), []);
  // rien que le cœur sous le trait : aucune cellule prise, le refus reste
  const v = scene({ joueur: [[5, 15], [24, 12], [25, 12], [26, 12]] });
  couper(v.monde, { org: 1, x0: 25, y0: 13, x1: 25, y1: 15, cible: 2 });
  assert.equal(v.monde.proprio[v.ix(25, 15)], 2, 'le cœur d\'Azur reste'); assert.equal(v.monde.evenements.find(e => e.type === 'coupe').cellules, 0); assert.deepEqual(refus(v.monde), [3], 'refus « cœur »');
});

// (décision 157 g du J3, second joueur neuf de S1-1 : quinze traits de Lame à Premier contact, trois acceptés) le trait entier compte,
// pas ses seuls bouts : « trace près de ton corps » veut dire que la Lame passe près de toi. Un trait parti de ton corps coupait
// déjà n'importe où : la portée ne grandit pas, elle se comprend. Forme d'avant : un bout du segment ; elle reste celle d'un lieu
// d'avant la pousse choisie (les journaux gelés s'y rejouent au bit près) et des rivales.
test('J2-08 b : acceptation — le trait passe à ≤ 2 cellules de ton corps, ou dans ton territoire, ou dans ton couloir de Morsure ; sinon « hors territoire », état intact', () => {
  const seg = { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 };
  const choisie = s => { s.monde.etatJ2.lieu.pousseChoisie = 1; return s; };
  // trop loin : le joueur est en x ≤ 7
  const loin = scene(), avant = etat(loin.monde);
  couper(loin.monde, seg);
  assert.deepEqual(refus(loin.monde), [11], 'hors territoire');
  assert.equal(etat(loin.monde), avant, 'état intact');
  // à 2 cellules : une cellule du joueur en (19, 10) ; le bout (18,5 ; 12) est dans la case (19, 12)
  const pres = scene({ joueur: [[5, 15], [19, 10]] });
  couper(pres.monde, seg);
  assert.deepEqual(refus(pres.monde), [], 'à 2 cellules : acceptée');
  assert.equal(pres.monde.proprio[pres.ix(18, 15)], 0, 'la cellule d\'Azur est coupée');
  // à 3 cellules : refus
  const trois = scene({ joueur: [[5, 15], [19, 9]] });
  couper(trois.monde, seg);
  assert.deepEqual(refus(trois.monde), [11], 'à 3 cellules : refus');
  // le milieu du trait : ta cellule à 2 cases de lui, ses deux bouts à 6 cellules et plus de toi (ses cases : la colonne 19)
  const long = { org: 1, x0: 18.5, y0: 5, x1: 18.5, y1: 25, cible: 2 };
  for (const [x, y, code] of [[17, 11, []], [16, 11, [11]], [21, 19, []], [22, 19, [11]]]) {
    const m = choisie(scene({ xa: 17, xb: 25, joueur: [[5, 15], [x, y]] }));
    couper(m.monde, long);
    assert.deepEqual(refus(m.monde), code, `ta cellule en (${x}, ${y}), le trait sur la colonne 19`);
    // (décision 224 a : accepté, il ne coupe que là où il porte, la case (19, y) ; Azur est à 4 cases de là. Forme d'avant : `code.length === 0 ? 0 : 2`, tout le trait coupait)
    assert.equal(m.monde.proprio[m.ix(18, 15)], 2); if (code.length === 0) { const e = m.monde.evenements.find(q => q.type === 'coupe'); assert.deepEqual([e.x0, e.y0, e.x1, e.y1, e.cellules], [19, y, 19, y, 0]); }
    const gele = scene({ xa: 17, xb: 25, joueur: [[5, 15], [x, y]] });
    couper(gele.monde, long);
    assert.deepEqual(refus(gele.monde), [11], 'un lieu d\'avant la pousse choisie : ses deux bouts seulement');
  }
  // un mur entre le milieu du trait et toi : la mesure le contourne, comme au bout
  const mur = choisie(scene({ xa: 17, xb: 25, joueur: [[5, 15], [17, 11]] }));
  for (let y = 8; y <= 13; y++) mur.monde.mur[mur.ix(18, y)] = 1;
  couper(mur.monde, long);
  assert.deepEqual(refus(mur.monde), [11], 'derrière un mur : refus');
  // dans ton territoire : un bout, ou le milieu
  for (const y of [12, 14]) {
    const ter = choisie(scene()); ter.monde.territoire[ter.ix(19, y)] = 1;
    couper(ter.monde, seg);
    assert.deepEqual(refus(ter.monde), [], `case (19, ${y}) dans le territoire du joueur : acceptée`);
  }
  // dans ton couloir de Morsure (bit de la souche visée) : un bout, ou le milieu
  for (const y of [17, 14]) {
    const cou = choisie(scene()); cou.a.couloir[cou.ix(19, y)] = 1 << 2;
    couper(cou.monde, seg);
    assert.deepEqual(refus(cou.monde), [], `case (19, ${y}) dans un couloir de Morsure du joueur : acceptée`);
  }
});

// (décision 157 g, reprise) lire tout le trait ajoute des coupes, et n'en retire aucune. La première forme sautait les murs partout, même
// aux deux bouts : le trait posé en travers de la brèche d'Azur, d'un mur à l'autre, accepté depuis le J2, était refusé dix-neuf
// fois de suite, et la campagne 4 perdait Premier contact à 10:00. Les murs ne sont sautés qu'entre les deux bouts.
test('J2-08 b bis : là où tout le trait compte, tout ce que ses deux bouts permettaient reste permis, un bout sur un mur compris ; un mur entre les bouts n\'ouvre rien', () => {
  const seg = { org: 1, x0: 19, y0: 12, x1: 19, y1: 18, cible: 2 };
  for (const choisie of [0, 1]) for (const y of [12, 18]) {
    const s = scene({ joueur: [[5, 15], [17, y]] }); s.monde.etatJ2.lieu.pousseChoisie = choisie;
    s.monde.mur[s.ix(19, y)] = 1;   // le bout du trait sur un mur, ton corps à 2 cellules
    couper(s.monde, seg);
    assert.deepEqual(refus(s.monde), [], `pousseChoisie ${choisie}, bout sur le mur (19, ${y})`);
    assert.equal(s.monde.proprio[s.ix(19, 15)], choisie === 0 ? 0 : 2);   // (224 a : là où tout le trait compte, la Lame s'arrête à ta portée, 3 cases avant elle ; forme d'avant : 0)
  }
  // le même mur entre les deux bouts : rien que lui à ta portée, refus
  const entre = scene({ xa: 17, xb: 25, joueur: [[5, 15], [17, 11]] }); entre.monde.etatJ2.lieu.pousseChoisie = 1;
  for (const y of [10, 12]) entre.monde.mur[entre.ix(19, y)] = 1;
  entre.monde.mur[entre.ix(19, 11)] = 1;
  couper(entre.monde, { org: 1, x0: 19, y0: 5, x1: 19, y1: 25, cible: 2 });
  assert.deepEqual(refus(entre.monde), [11], 'un mur au milieu du trait n\'est pas une case à ta portée');
  // au hasard : 400 scènes, murs et corps semés, le même trait jugé par les deux règles
  let h = 12345; const de = n => { h = (h * 1103515245 + 12345) % 2147483648; return Math.floor(h / 65536) % n; };
  let avant = 0, apres = 0;
  for (let k = 0; k < 400; k++) {
    const joueur = [[5, 15]]; for (let j = 0; j < 4; j++) joueur.push([15 + de(10), 8 + de(6)]);
    const murs = []; for (let j = 0; j < 14; j++) murs.push([14 + de(12), 7 + de(8)]);
    const c = { org: 1, x0: 14 + de(12), y0: 6 + de(6), x1: 14 + de(12), y1: 16 + de(6), cible: 2 }, codes = [];
    for (const choisie of [0, 1]) {
      const s = scene({ joueur: joueur.filter(([x, y], i) => joueur.findIndex(q => q[0] === x && q[1] === y) === i) }); s.monde.etatJ2.lieu.pousseChoisie = choisie;
      for (const [x, y] of murs) if (s.monde.proprio[s.ix(x, y)] === 0) s.monde.mur[s.ix(x, y)] = 1;
      couper(s.monde, c); codes.push(refus(s.monde).includes(11));
    }
    if (!codes[0]) avant++; if (!codes[1]) apres++;
    assert.ok(codes[0] || !codes[1], `trait ${k} : permis par ses bouts, refusé par le trait entier (${JSON.stringify([c, joueur, murs])})`);
  }
  assert.ok(avant >= 60 && apres > avant && apres < 400, `${avant} permis par les bouts, ${apres} par le trait entier, sur 400`);
});

// (décision 157 g, reprise) l'écran lit le trait comme la commande, dans les deux genres de lieu : sinon un trait plein se refuse à
// [Confirmer], ou un trait permis reste pointillé. Des murs partout où le trait passe : un mur entre les bouts, et un bout sur un mur.
test('J2-08 b ter : 600 traits au hasard entre des murs — l\'écran (refusCoupe) et la commande rendent le même « hors territoire »', () => {
  let h = 777; const de = n => { h = (h * 1103515245 + 12345) % 2147483648; return Math.floor(h / 65536) % n; };
  const ecarts = [], zones = [], vus = [0, 0]; let murSeul = 0, coins = 0;
  for (let k = 0; k < 600; k++) {
    const choisie = k % 2, joueur = [[5, 15]], murs = [];
    for (let j = 0; j < 3; j++) { const q = [15 + de(10), 8 + de(6)]; if (!joueur.some(p => p[0] === q[0] && p[1] === q[1])) joueur.push(q); }
    for (let j = 0; j < 40; j++) murs.push([14 + de(12), 6 + de(9)]);
    const c = { org: 1, x0: 14 + de(12), y0: 5 + de(6), x1: 14 + de(12), y1: 16 + de(6), cible: 2 };
    const { monde, ix } = scene({ joueur }); monde.etatJ2.lieu.pousseChoisie = choisie;
    for (const [x, y] of murs) if (monde.proprio[ix(x, y)] === 0) monde.mur[ix(x, y)] = 1;
    const budget = new Float32Array(BP_LARGEUR); budget[BP_SEUL] = choisie;
    const jetons = new Float32Array(64); jetons[JE_LIBRES] = 3;
    const vue = { W: monde.L, H: monde.H, budget, jetons, epingles: new Float32Array(EP_LARGEUR * EP_LIGNES).fill(VIDE), territoire: monde.territoire, proprio: monde.proprio.map((p, i) => (monde.mur[i] ? PROPRIO_MUR : p)), N: monde.N, porteeLame: new Uint8Array(monde.N) };
    // refondu à la décision 172 (c) (cahier du J3, § 0.54) : l'écran lit la zone que la règle écrit dans la trame (champ 53), il n'a plus sa copie de
    // la mesure ; ce qui se compare ici est cette zone et le jugement de la commande. Forme d'avant : la vue sans `porteeLame` ni `N`
    porteeLame(monde, monde.organismes[1], vue.porteeLame);
    // (décision 172 c, sabotage D6c de mutations-155) l'écran et la commande ont le même juge : ils se tromperaient ensemble. La zone se compare donc aussi
    // à un second calcul, écrit sans la règle, cellule par cellule ; `coins` : une cellule à toi en diagonale, que ses deux coins fermés séparent
    const seconde = porteeLameDe({ W: vue.W, H: vue.H, proprio: vue.proprio, territoire: i => monde.territoire[i], seul: choisie === 1 });
    for (let i = 0; i < vue.N; i++) if (vue.porteeLame[i] !== seconde[i]) zones.push([k, i % vue.W, Math.floor(i / vue.W), vue.porteeLame[i], seconde[i]]);
    const ferme = (x, y) => vue.proprio[ix(x, y)] === PROPRIO_MUR;
    for (const [x, y] of joueur) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (vue.porteeLame[ix(x + a, y + b)] === 0 && ferme(x + a, y) && ferme(x, y + b)) coins++;
    const ecran = refusCoupe(vue, c) === 11; couper(monde, c); const jeu = refus(monde).includes(11);
    vus[jeu ? 1 : 0]++; if (ecran !== jeu) ecarts.push([k, choisie, c, ecran, jeu]);
    if (choisie && jeu && murs.some(([x, y]) => y > c.y0 && y < c.y1)) murSeul++;
  }
  assert.ok(vus[0] >= 100 && vus[1] >= 100 && murSeul >= 50, `${vus[0]} permis, ${vus[1]} refusés, ${murSeul} refusés avec un mur entre les bouts`);
  assert.deepEqual(ecarts.slice(0, 3), [], `${ecarts.length} écarts sur 600`);
  assert.deepEqual(zones.slice(0, 3), [], `${zones.length} cellules où la zone n'est pas celle du second calcul`); assert.ok(coins >= 20, `${coins} diagonales fermées`);
});

test('J2-08 c : jeton immobilisé 180 tics (cause coupe), puis libre ; Humeur de la souche coupée −3 ; sans jeton libre, refus 2', () => {
  const s = scene({ joueur: [[5, 15], [19, 10]] });
  couper(s.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  const j = s.a.etat.jetons.findIndex(x => x.etat === IMMOBILISE);
  assert.ok(j >= 0, 'un jeton immobilisé');
  assert.equal(s.a.etat.jetons[j].fin, 180);
  assert.deepEqual([s.a.etatJ2.jetons[j].cause, s.a.etatJ2.jetons[j].fin], [2, 180], 'cause coupe, fin au tic 180');
  assert.equal(s.b.humeur[0], -3, 'Humeur d\'Azur −3');
  assert.ok(s.monde.evenements.some(e => e.type === 'humeur' && e.org === 2 && e.cause === 'coupe'));
  const fin = s.monde.etapes.find(x => x.nom === 'jetons').fonction;
  s.monde.tic = 179; fin(s.monde);
  assert.equal(s.a.etat.jetons[j].etat, IMMOBILISE, 'au tic 179 : encore immobilisé');
  s.monde.tic = 180; fin(s.monde);
  assert.equal(s.a.etat.jetons[j].etat, LIBRE, 'au tic 180 : libre');
  assert.deepEqual([s.a.etatJ2.jetons[j].cause, s.a.etatJ2.jetons[j].fin], [0, -1]);
  // sans jeton libre
  const t = scene({ joueur: [[5, 15], [19, 10]] });
  for (const x of t.a.etat.jetons) x.etat = 1;
  const avant = etat(t.monde);
  couper(t.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  assert.deepEqual(refus(t.monde), [2]);
  assert.equal(etat(t.monde), avant, 'état intact');
});

test('J2-08 d : une arête de D ≥ 0,5·Dmax non entaillée est entamée (D / 2, drapeau, aucune cellule ôtée) ; le coup suivant la tranche, quel que soit son D', () => {
  for (const [D0, Dentre] of [[3600, null], [1800, 3000]]) {
    const s = scene({ joueur: [[5, 15], [19, 10]] }), e = 4 * s.ix(18, 15);   // arête Est de (18, 15)
    s.monde.D[e] = D0;
    const n0 = s.b.n;
    couper(s.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
    assert.equal(s.monde.D[e], D0 / 2, `D ${D0} : divisé par 2`);
    assert.equal(s.monde.entaillee[e], 1, 'drapeau entaillée');
    assert.equal(s.b.n, n0, 'aucune cellule ôtée');
    assert.deepEqual(s.monde.evenements.filter(x => x.type === 'entaille').map(x => [x.org, x.cellule]), [[2, s.ix(18, 15)]]);
    if (Dentre !== null) s.monde.D[e] = Dentre;   // remonté au-dessus de 0,5·Dmax entre les deux coups
    s.monde.evenements.length = 0;
    couper(s.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
    assert.ok(s.b.n < n0, `D ${D0} : le second coup tranche`);
    assert.equal(s.monde.proprio[s.ix(18, 15)], 0);
    assert.equal(s.monde.entaillee[e], 0, 'le drapeau tombe avec l\'arête');
  }
  // une arête sous 0,5·Dmax est coupée tout de suite
  const s = scene({ joueur: [[5, 15], [19, 10]] }); s.monde.D[4 * s.ix(18, 15)] = 1799;
  couper(s.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  assert.equal(s.monde.proprio[s.ix(18, 15)], 0, 'D 1 799 : coupée au premier coup');
});

test('J2-08 e : la matière des cellules coupées tombe au sol de leur case, par nutriment, à 1e-12', () => {
  const s = scene({ joueur: [[5, 15], [19, 10]] }), M0 = matiere(s.monde, 0);
  const cases = [17, 18, 19, 20].map(x => s.ix(x, 15));
  const sol0 = cases.map(i => s.monde.reserve[0][i]);
  const P = s.b.P, contenu = cases.map(i => P.composition[0] * s.monde.m[i] + (P.capacite[0] * s.monde.m[i] + P.capaciteVeine[0] * s.monde.vol[i]) * s.monde.phi[0][i] + s.monde.provision[0][i] + s.monde.chantier[0][i]);
  couper(s.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  cases.forEach((i, a) => {
    assert.equal(s.monde.proprio[i], 0, `case ${a} coupée`);
    assert.ok(Math.abs(s.monde.reserve[0][i] - sol0[a] - contenu[a]) <= 1e-12, `case ${a} : sa matière au sol`);
  });
  assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-12 * Math.max(1, M0), 'matière totale');
});

test('J2-08 f : cicatrice — aucune naissance à ≤ 3 cellules d\'une cellule coupée pendant 360 tics, de quelque organisme, puis naissance possible', () => {
  for (const etrangere of [true, false]) {
    const s = scene({ joueur: [[5, 15], [19, 10]] }), permise = s.monde.appels.naissancePermise;
    s.monde.tic = 100;
    if (etrangere) couper(s.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
    else couper(s.monde, { org: 2, x0: 18.5, y0: 12, x1: 18.5, y1: 17 });
    const qui = etrangere ? 'coupe étrangère' : 'ta coupe';
    for (const o of [1, 2]) {
      assert.equal(permise(s.monde, o, s.ix(18, 18)), false, `${qui} : à 3 cellules de (18, 15), organisme ${o}`);
      assert.equal(permise(s.monde, o, s.ix(23, 15)), true, `${qui} : à 3 cellules de la dernière coupée (20, 15) : ${o}`);
    }
    // (distance du § 0 en cellules : max + 0,4·min ; (21, 17) est à 2,4 cellules de (20, 15), (21, 18) à 3,4)
    assert.equal(permise(s.monde, 1, s.ix(21, 17)), false, `${qui} : (21, 17) à 2,4 cellules de (20, 15)`);
    assert.equal(permise(s.monde, 1, s.ix(21, 18)), true, `${qui} : (21, 18) à 3,4 cellules de (20, 15)`);
    assert.equal(permise(s.monde, 1, s.ix(18, 19)), true, `${qui} : à 4 cellules`);
    s.monde.tic = 459;
    assert.equal(permise(s.monde, 1, s.ix(18, 18)), false, `${qui} : au tic 459`);
    s.monde.tic = 460;
    assert.equal(permise(s.monde, 1, s.ix(18, 18)), true, `${qui} : après 360 tics`);
    assert.ok(s.monde.etatJ2.cicatrices.some(c => c.fin === 460 && c.rayon > 0), `${qui} : une ligne de cicatrice pour la trame`);
  }
});

test('J2-08 g : une rivale fait au plus une coupe étrangère par pouls ; la seconde est refusée, raison « verrou » ; au pouls suivant, permise', () => {
  const s = scene({ joueur: [[5, 15], [6, 15], [7, 15], [8, 15], [9, 15], [10, 15], [11, 15]], xa: 13, xb: 25 });
  const seg = { org: 2, x0: 11.5, y0: 13.5, x1: 11.5, y1: 17, cible: 1 };
  s.monde.tic = 61;
  couper(s.monde, seg);
  assert.deepEqual(refus(s.monde), [], 'première coupe de la rivale');
  assert.equal(s.monde.proprio[s.ix(11, 15)], 0, 'elle a coupé');
  s.monde.tic = 119;
  for (const x of s.b.etat.jetons) x.etat = LIBRE;
  const avant = etat(s.monde);
  couper(s.monde, seg);
  assert.deepEqual(refus(s.monde), [6], 'seconde dans le même pouls : verrou');
  assert.equal(etat(s.monde), avant, 'état intact');
  s.monde.tic = 120; s.monde.evenements.length = 0;
  couper(s.monde, seg);
  assert.deepEqual(refus(s.monde), [], 'au pouls suivant : permise');
  // le joueur n'a pas de verrou
  const t = scene({ joueur: [[5, 15], [19, 10], [21, 10]] });
  couper(t.monde, { org: 1, x0: 18.5, y0: 12, x1: 18.5, y1: 17, cible: 2 });
  couper(t.monde, { org: 1, x0: 20.5, y0: 12, x1: 20.5, y1: 17, cible: 2 });
  assert.deepEqual(refus(t.monde), [], 'le joueur coupe deux fois dans le pouls');
  assert.equal(libres(t.a), 0);
});

test('J2-08 h : drapeaux E et C de la brèche (x 78 à 82, y 56 à 58), sur un état fabriqué', () => {
  const brèche = { x0: 78, y0: 56, x1: 82, y1: 58 };
  const fab = (declare = true) => {
    const s = scene({ W: 100, H: 70, yb: 57, xa: 66, xb: 92, joueur: [[60, 40], [80, 54], [70, 54], [61, 40], [62, 40], [63, 40]], souche: 2 });
    if (declare) s.monde.etatJ2.lieu.breche = { ...brèche };
    for (const x of [70, 80]) s.monde.D[4 * s.ix(x, 57)] = 2000;   // deux arêtes épaisses d'Azur : dans le rectangle et dehors
    return s;
  };
  const libre = s => { for (const x of s.a.etat.jetons) x.etat = LIBRE; for (const x of s.b.etat.jetons) x.etat = LIBRE; };
  const s = fab();
  assert.deepEqual([s.monde.etatJ2.brecheE, s.monde.etatJ2.brecheC], [0, 0], 'à la création');
  couper(s.monde, { org: 1, x0: 70.5, y0: 55, x1: 70.5, y1: 59, cible: 2 });
  assert.equal(s.monde.entaillee[4 * s.ix(70, 57)], 1, 'entaille hors du rectangle');
  assert.deepEqual([s.monde.etatJ2.brecheE, s.monde.etatJ2.brecheC], [0, 0], 'entaille hors du rectangle : rien');
  libre(s); couper(s.monde, { org: 1, x0: 70.5, y0: 55, x1: 70.5, y1: 59, cible: 2 });
  assert.deepEqual([s.monde.etatJ2.brecheE, s.monde.etatJ2.brecheC], [0, 0], 'coupe hors du rectangle : rien');
  libre(s); couper(s.monde, { org: 1, x0: 80.5, y0: 55, x1: 80.5, y1: 59, cible: 2 });
  assert.equal(s.monde.entaillee[4 * s.ix(80, 57)], 1);
  assert.deepEqual([s.monde.etatJ2.brecheE, s.monde.etatJ2.brecheC], [1, 0], 'entaille dans le rectangle : E');
  libre(s); couper(s.monde, { org: 1, x0: 80.5, y0: 55, x1: 80.5, y1: 59, cible: 2 });
  assert.equal(s.monde.proprio[s.ix(80, 57)], 0, 'l\'arête est coupée');
  assert.deepEqual([s.monde.etatJ2.brecheE, s.monde.etatJ2.brecheC], [1, 1], 'second coup : C');
  assert.equal(s.monde.entaillee[4 * s.ix(80, 57)], 0, 'le drapeau entaillée est tombé');
  assert.deepEqual([s.monde.etatJ2.brecheE, s.monde.etatJ2.brecheC], [1, 1], 'ni E ni C ne revient à 0');
  // une coupe d'Azur sur le joueur, et ta coupe sur ton corps, ne changent rien
  const t = fab();
  couper(t.monde, { org: 2, x0: 79.5, y0: 53, x1: 80.5, y1: 55, cible: 1 });
  couper(t.monde, { org: 1, x0: 69.5, y0: 53, x1: 70.5, y1: 55 });
  assert.deepEqual([t.monde.etatJ2.brecheE, t.monde.etatJ2.brecheC], [0, 0], 'coupe d\'Azur, coupe de soi : rien');
  // sans brèche déclarée
  const u = fab(false);
  couper(u.monde, { org: 1, x0: 80.5, y0: 55, x1: 80.5, y1: 59, cible: 2 });
  libre(u); couper(u.monde, { org: 1, x0: 80.5, y0: 55, x1: 80.5, y1: 59, cible: 2 });
  assert.deepEqual([u.monde.etatJ2.brecheE, u.monde.etatJ2.brecheC], [0, 0], 'sans brèche : rien');
});

// Contre-épreuve du lot 0a (défaut 7, défaut 6 de la passe précédente) : le verrou de coupe d'une rivale
// (etatJ2.derniereCoupe) est un état déclaré. Une reprise entre deux coupes étrangères de la rivale dans le même pouls
// garde le verrou : la seconde est refusée « verrou » dans la partie et dans sa reprise.
test('J2-08 g : reprise entre deux coupes étrangères d\'une rivale dans le même pouls — la seconde est refusée « verrou » des deux côtés', () => {
  const opts = { joueur: [[5, 15], [6, 15], [7, 15], [8, 15], [9, 15], [10, 15], [11, 15]], xa: 13, xb: 25 };
  const s = scene(opts), t = scene(opts);
  const seg = { org: 2, x0: 11.5, y0: 13.5, x1: 11.5, y1: 17, cible: 1 };
  s.monde.tic = 61;
  couper(s.monde, seg);
  assert.deepEqual(refus(s.monde), [], 'première coupe de la rivale');
  for (const x of s.b.etat.jetons) x.etat = LIBRE;
  s.monde.tic = 119;
  restaurer(t.monde, JSON.parse(JSON.stringify(instantane(s.monde))));
  t.monde.evenements.length = 0;
  for (const m of [s.monde, t.monde]) {
    couper(m, seg);
    assert.deepEqual(refus(m).slice(-1), [6], 'seconde coupe dans le même pouls : verrou');
  }
});
