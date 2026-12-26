// Décisions 182 (a), (b), (d) et 191 (b) du cahier du J3 (lot T2b-1a) : la Poussée fait son chemin. Il part d'une cellule qui tient au
// cœur, passe par des cellules libres (ni mur, ni corps, ni plaie, ni contact d'une rivale) et finit aussi près de l'épingle que le budget le
// permet : une cellule tous les quatre tics pendant six secondes, quinze au plus, au prix d'une cellule. Seul ce qui a servi est payé. Le refus
// vient avant de payer et dit ce qui bloque, dans l'ordre de 182 (b). Azur suit la même règle. (Décision 197 b) Les trois cellules à gagner se comptent par le
// passage ouvert, ni mur ni rivale, comme 180-1 : un chemin qui va buter sur son flanc se refuse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, instantane, restaurer, avancer, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur, mourirAuSol } from '../src/logique/corps.js';
import { placerCoeur, composerCorps } from '../src/logique/coeur.js';
import { appelerEpingle, leverEpingle, LIBRE, IMMOBILISE, TYPE_ETENDUE, TYPE_RELIER } from '../src/logique/intention.js';
import { RAISONS } from '../src/logique/commandes.js';
import { POUSSEE, pousseeUtile } from '../src/logique/poussee.js';
import { jugerChemin, CAUSES_POUSSEE } from '../src/logique/chemin-poussee.js';

const W = 60, H = 40, ix = (x, y) => y * W + x;
// un disque carré de 5 × 5 autour de (10, 20), sans rien dans ses veines : seule la Poussée fait naître. L'épingle, en (x, y).
function scene({ x = 40, y = 20, tresor = 50, murs = [], rival = [], souche = 1 } = {}) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 1;
  for (const [u, v] of murs) monde.mur[ix(u, v)] = 1;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true });
  a.etatJ2.souche = souche;
  for (let v = 18; v <= 22; v++) for (let u = 8; u <= 12; u++) naitre(monde, a, ix(u, v), 1);
  placerCoeur(monde, a, ix(10, 20));
  a.etat.coeurs[0].tresor[0] = tresor;
  let b = null;
  if (rival.length > 0) { b = creerCorps(monde, { nom: 'azur' }); for (const [u, v] of rival) naitre(monde, b, ix(u, v), 1); placerCoeur(monde, b, ix(...rival[0])); }
  composerCorps(monde);
  const n = appelerEpingle(monde, a, x, y, TYPE_ETENDUE);
  return { monde, a, b, n, tresor0: tresor };
}
const pousser = s => s.monde.executeurs.pousser(s.monde, { type: 'pousser', org: 1, epingle: s.n });
const refus = m => m.evenements.filter(e => e.type === 'refus').map(e => e.code);
const ligne = (m, o = 1) => m.etatJ2.poussees.find(p => p.org === o);
const chemin = p => p.chemin.slice(0, p.n);
const colonne = (x, y0, y1) => { const t = []; for (let y = y0; y <= y1; y++) t.push([x, y]); return t; };
const PRIX = 0.75;   // composition 1,5 × 0,5 de biomasse
// joue la Poussée, et relève à chaque tic les cellules nées et le trésor
function jouer(s, tics = 60) {
  const nees = [], M0 = matiere(s.monde, 0);
  let n = s.a.n;
  for (let t = 0; t < tics; t++) {
    const avant = new Set(s.a.liste.subarray(0, s.a.n));
    avancer(s.monde);
    for (let k = 0; k < s.a.n; k++) if (!avant.has(s.a.liste[k])) nees.push([t, s.a.liste[k]]);
    n = s.a.n;
    assert.ok(Math.abs(matiere(s.monde, 0) - M0) <= 1e-9, `tic ${t} : matière ${matiere(s.monde, 0) - M0}`);
  }
  return { nees, n };
}

test('182 (a) : une Poussée fait son chemin, une cellule tous les quatre tics, quinze en six secondes, au prix d\'une cellule ; seul ce qui sert est payé', () => {
  const s = scene();
  pousser(s);
  assert.deepEqual(refus(s.monde), []);
  const p = ligne(s.monde);
  assert.deepEqual([p.org, p.coeur, p.epingle, p.fin, p.n, p.faites, p.reste], [1, 0, s.n, 60, 15, 0, 0]);
  assert.equal(s.a.etat.coeurs[0].tresor[0], 50, 'rien n\'est payé avant de servir');
  assert.deepEqual(chemin(p), Array.from({ length: 15 }, (_, k) => ix(13 + k, 20)), 'le chemin va droit à l\'épingle');
  const ev = s.monde.evenements.find(e => e.type === 'poussee');
  assert.deepEqual([ev.org, ev.epingle, ev.cellules, ev.quantite, ev.fin], [1, s.n, 15, 15 * PRIX, 60]);
  const prevu = chemin(p), r = jouer(s);
  assert.deepEqual(r.nees, prevu.map((c, k) => [4 * k, c]), 'chaque cellule du chemin naît à son tour, et rien d\'autre');
  assert.ok(Math.abs(s.a.etat.coeurs[0].tresor[0] - (50 - 15 * PRIX)) < 1e-9, `le trésor paie quinze cellules : ${50 - s.a.etat.coeurs[0].tresor[0]} S`);
  assert.ok(Math.abs(s.a.etatJ2.accusFlux.depense - 15 * PRIX) < 1e-9, 'la dépense compte ce qui a servi');
  avancer(s.monde);
  assert.equal(ligne(s.monde), undefined, 'la ligne est rendue à la fin');
  assert.equal(s.a.etat.jetons.filter(j => j.etat === IMMOBILISE).length, 0, 'le jeton aussi');
});

test('182 (a) : arrivée à l\'épingle avant la fin, elle s\'arrête et ne paie que ses cellules ; un trésor court paie ce qu\'il peut', () => {
  const s = scene({ x: 18 });
  pousser(s);
  assert.deepEqual(chemin(ligne(s.monde)), [13, 14, 15, 16, 17, 18].map(x => ix(x, 20)));
  const r = jouer(s);
  assert.equal(r.nees.length, 6);
  assert.ok(Math.abs(s.a.etat.coeurs[0].tresor[0] - (50 - 6 * PRIX)) < 1e-9);
  const q = scene({ tresor: 5 });
  pousser(q);
  assert.equal(ligne(q.monde).n, 6, '5 S paient six cellules');
  jouer(q);
  assert.ok(q.a.etat.coeurs[0].tresor[0] >= 0 && Math.abs(q.a.etat.coeurs[0].tresor[0] - 0.5) < 1e-9);
  const v = scene({ tresor: 2.2 });
  pousser(v);
  assert.deepEqual(refus(v.monde), [RAISONS['trésor vide']], 'moins de trois cellules à payer : trésor vide');
});

test('182 (a) : le chemin contourne un mur et une plaie, et part de la cellule du corps qui y mène', () => {
  // un mur en x = 16, ouvert en y = 26 seulement
  const s = scene({ x: 24, y: 24, murs: colonne(16, 1, 25).concat(colonne(16, 27, 38)) });
  pousser(s);
  const p = ligne(s.monde), c = chemin(p);
  assert.ok(c.includes(ix(16, 26)), `il passe par l'ouverture : ${c.map(i => [i % W, (i / W) | 0].join(','))}`);
  assert.ok(c.every(i => s.monde.mur[i] === 0));
  assert.equal(c[c.length - 1], ix(24, 24), 'et arrive à l\'épingle');
  assert.equal(jouer(s).nees.length, c.length);
  // une plaie en travers du chemin droit
  const q = scene();
  for (let y = 15; y <= 22; y++) for (let x = 15; x <= 17; x++) q.monde.cicatrice[ix(x, y)] = 300;
  pousser(q);
  const d = chemin(ligne(q.monde));
  assert.ok(d.length > 5 && d.every(i => q.monde.cicatrice[i] === 0), 'aucune cellule dans la plaie');
  assert.equal(jouer(q).nees.length, d.length);
});

test('182 (c) : le chemin est une ligne à lire, pas un zigzag : en terrain libre il ne tourne qu\'une fois, et il garde la direction de son bout', () => {
  const trace = o => { const s = scene(o); pousser(s); const c = [s.monde.travail.cheminPoussee.depart, ...chemin(ligne(s.monde))]; return { c, pas: c.slice(1).map((i, k) => i - c[k]) }; };
  for (const [x, y] of [[27, 26], [27, 14], [24, 29]]) {
    const { c, pas } = trace({ x, y });
    assert.equal(c[c.length - 1], ix(x, y), 'il arrive à l\'épingle');
    assert.ok(pas.filter((d, k) => k > 0 && d !== pas[k - 1]).length <= 1, `vers ${x},${y} : ${c.map(i => [i % W, (i / W) | 0].join(','))}`);
  }
  // un mur à gauche de l'épingle l'oblige à y arriver en diagonale : il ne redevient droit que là où la diagonale ne mène plus au corps
  const { c, pas } = trace({ x: 27, y: 26, murs: [[25, 26]] });
  assert.equal(c[c.length - 1], ix(27, 26));
  assert.ok(pas.slice(-8).every(d => d === W + 1), `sa fin tourne : ${c.map(i => [i % W, (i / W) | 0].join(','))}`);
});

test('191 (b) : le chemin ne passe par aucune cellule qui touche une rivale', () => {
  const rival = []; for (let y = 10; y <= 19; y++) for (let x = 18; x <= 20; x++) rival.push([x, y]);
  const s = scene({ rival });
  pousser(s);
  const c = chemin(ligne(s.monde)), touche = i => s.monde.voisin.some(v => s.monde.proprio[i + v] === 2);
  assert.ok(c.length >= 10, `${c.length} cellules`);
  assert.ok(c.every(i => !touche(i)), 'aucune ne la touche');
  assert.ok(c.some(i => ((i / W) | 0) > 20), 'il passe au large');
});

test('182 (b) : le refus vient avant de payer et nomme ce qui bloque, dans l\'ordre ; l\'état ne change pas', () => {
  const cas = {
    'bras déjà là': () => scene({ x: 14 }),
    // une part détachée de quatre cellules, près de l'épingle ; un mur entre elle et le corps
    'bras coupé': () => {
      const s = scene({ x: 30, murs: colonne(15, 1, 38) });
      for (let x = 25; x <= 27; x++) naitre(s.monde, s.a, ix(x, 20), 1);
      composerCorps(s.monde); s.monde.tDelie[ix(25, 20)] = s.monde.tDelie[ix(26, 20)] = s.monde.tDelie[ix(27, 20)] = 0;
      return s;
    },
    'plaie fraîche': () => { const s = scene({ murs: colonne(15, 1, 19).concat(colonne(15, 21, 38)) }); s.monde.cicatrice[ix(15, 20)] = 90; return s; },
    'rivale devant': () => scene({ murs: colonne(15, 1, 18).concat(colonne(15, 22, 38)), rival: [[16, 20], [16, 19], [16, 21]] }),
    'mur devant': () => scene({ murs: colonne(15, 1, 38) }),
  };
  const codes = [];
  for (const [raison, faire] of Object.entries(cas)) {
    const s = faire(), avant = JSON.stringify(instantane(s.monde));
    assert.ok(RAISONS[raison] > 35, `« ${raison} » a son code`);
    codes.push(RAISONS[raison]);
    pousser(s);
    const e = s.monde.evenements.find(v => v.type === 'refus');
    assert.deepEqual([e && e.code, e && e.raison], [RAISONS[raison], raison]);
    if (raison === 'plaie fraîche') assert.equal(e.detail, 90, 'elle se referme à ce tic');
    if (raison === 'rivale devant') assert.equal(e.detail, 2, 'et c\'est elle qui bouche');
    s.monde.evenements.length = 0;
    assert.equal(JSON.stringify(instantane(s.monde)), avant, `${raison} : état intact`);
    assert.equal(s.a.etat.jetons.filter(j => j.etat === IMMOBILISE).length, 0);
  }
  assert.deepEqual(codes, [...codes].sort((a, b) => a - b), 'les codes suivent l\'ordre de 182 (b)');
  assert.equal(new Set(codes).size, 5);
  // l'ordre : une plaie et un mur derrière elle ne disent pas la plaie ; une plaie devant une rivale dit la plaie
  const s = scene({ murs: colonne(15, 1, 19).concat(colonne(15, 21, 38), colonne(20, 1, 38)) }); s.monde.cicatrice[ix(15, 20)] = 90;
  pousser(s);
  assert.deepEqual(refus(s.monde), [RAISONS['mur devant']], 'la plaie refermée, le mur reste');
});

// (Décision 197 b, mesuré sur 47 Poussées de graines neuves : treize des trente échecs de 180-1 allaient droit au flanc d'Azur, qui bouche, alors que le passage ouvert fait un grand tour)
const refusee = (s, raison, detail, dit) => {
  const avant = JSON.stringify(instantane(s.monde)); pousser(s);
  const e = s.monde.evenements.find(v => v.type === 'refus'); assert.deepEqual([e?.raison, e?.detail ?? 0], [raison, detail], dit);
  s.monde.evenements.length = 0; assert.equal(JSON.stringify(instantane(s.monde)), avant, `${dit} : rien de payé, état intact`);
};
const mur3 = (x, y0, y1) => [colonne(x, y0, y1), colonne(x + 1, y0, y1), colonne(x + 2, y0, y1)].flat();

test('197 (b) : le chemin qui bute sur le flanc d\'une rivale et ne gagne rien par le passage ouvert se refuse sans payer, et la nomme ; celui qui y gagne trois cellules part', () => {
  // le corps finit en x = 12 ; son flanc, de x = 19 à 21, ne laisse passer qu'en bas : cinq cellules à vol d'oiseau, aucune par le tour
  refusee(scene({ x: 30, rival: mur3(19, 1, 34) }), 'rivale devant', 2, 'le flanc');
  // le même flanc, plus loin : le chemin droit rapproche aussi du tour
  const s = scene({ x: 40, rival: mur3(30, 1, 34) }); pousser(s);
  assert.deepEqual(refus(s.monde), []); assert.equal(ligne(s.monde).n, 15);
  // le même, une ouverture en face de l'épingle : il y passe
  const t = scene({ x: 30, rival: [...mur3(19, 1, 16), ...mur3(19, 24, 38)] }); pousser(t);
  assert.deepEqual(refus(t.monde), []); assert.equal(chemin(ligne(t.monde)).at(-1), ix(27, 20));
  // trois cellules, pas deux : le flanc, deux cellules plus court, laisse gagner 17 au lieu de 11 (5 la cellule droite, 7 la diagonale)
  refusee(scene({ x: 30, rival: mur3(23, 1, 30) }), 'rivale devant', 2, 'deux cellules gagnées');
  const u = scene({ x: 30, rival: mur3(23, 1, 28) }); pousser(u); assert.deepEqual(refus(u.monde), []); assert.equal(ligne(u.monde).n, 9);
});

test('197 (b) : une épingle qu\'une rivale enferme se refuse, même de loin, quand le chemin ne la touche pas encore ; sans rivale, les murs seuls ne changent rien', () => {
  const enclos = [...mur3(38, 12, 28), ...mur3(48, 12, 28), ...[12, 13, 27, 28].flatMap(y => Array.from({ length: 7 }, (_, k) => [41 + k, y]))];
  refusee(scene({ x: 44, rival: enclos }), 'rivale devant', 2, 'enfermée');
  // le nombre de cellules qu'il peut payer ne change pas la cause : quatre cellules, loin d'elle
  refusee(scene({ x: 44, rival: enclos, tresor: 3.1 }), 'rivale devant', 2, 'enfermée, un petit trésor');
  // (l'épingle sur elle : on ne pousse pas dans son corps, on le mord)
  refusee(scene({ x: 39, rival: enclos }), 'rivale devant', 2, 'sur elle');
  const s = scene({ x: 30, murs: mur3(19, 1, 34) }); pousser(s);
  assert.deepEqual(refus(s.monde), [], 'un mur se contourne'); assert.ok(chemin(ligne(s.monde)).length >= 10);
});

test('197 (b) : la cause reste la première vraie : une plaie qui se fermera sur un chemin utile se dit d\'abord ; devant un flanc qui bouche, c\'est la rivale', () => {
  const plaie = s => { for (let y = 1; y <= 38; y++) s.monde.cicatrice[ix(15, y)] = 90; return s; };
  refusee(plaie(scene({ x: 40, rival: mur3(30, 1, 34) })), 'plaie fraîche', 90, 'la plaie refermée, il avance');
  refusee(plaie(scene({ x: 30, rival: mur3(19, 1, 34) })), 'rivale devant', 2, 'la plaie refermée, elle bouche encore');
  // un bras coupé ne se dit que s'il est devant, par ce passage : du même côté qu'elle, le relier ne mènerait nulle part ; de l'autre, si
  const reste = xs => { const s = scene({ x: 30, rival: mur3(19, 1, 34) }); for (const x of xs) naitre(s.monde, s.a, ix(x, 20), 1); composerCorps(s.monde); for (const x of xs) s.monde.tDelie[ix(x, 20)] = 0; return s; };
  refusee(reste([15, 16]), 'rivale devant', 2, 'un reste entre elle et le corps'); refusee(reste([26, 27]), 'bras coupé', 0, 'un reste derrière elle');
});

test('197 (b) et 182 (d) : une rivale n\'annonce pas une Poussée que ton corps bouche ; la même, le passage ouvert, si', () => {
  const utile = o => { const s = scene({ x: 30, ...o }), e = s.a.etat.intentions[0]; return pousseeUtile(s.monde, s.a, e); };
  assert.equal(utile({ souche: 2, rival: mur3(19, 1, 34) }), false); assert.equal(utile({ souche: 2 }), true);
});

test('182 (a) : une rivale entre dans le chemin pendant la Poussée : il repart de son bout et la contourne ; ce qui n\'a pas servi reste au trésor', () => {
  const s = scene();
  pousser(s);
  jouer(s, 20);
  assert.equal(s.a.n, 30, 'cinq cellules poussées');
  // une cellule étrangère se pose en travers, trois cellules devant
  const b = creerCorps(s.monde, { nom: 'azur' }); naitre(s.monde, b, ix(21, 20), 1); placerCoeur(s.monde, b, ix(21, 20));
  for (let t = 0; t < 40; t++) avancer(s.monde);
  const p = ligne(s.monde), c = chemin(p);
  assert.deepEqual(c.slice(0, 5), [13, 14, 15, 16, 17].map(x => ix(x, 20)), 'ce qui est poussé reste au chemin');
  assert.ok(c.slice(5).every(i => i !== ix(21, 20) && !s.monde.voisin.some(v => i + v === ix(21, 20))), 'la suite passe au large');
  assert.ok(p.faites > 10 && c[p.faites - 1] % W > 21, 'et passe');
  const paye = 50 - s.a.etat.coeurs[0].tresor[0];
  assert.ok(Math.abs(paye - p.paye) < 1e-9 && paye <= 15 * PRIX + 1e-9, `payé ${paye} S`);
});

test('182 (a) : l\'épingle levée, la Poussée ne paie plus rien', () => {
  const s = scene();
  pousser(s); jouer(s, 8);
  const T = s.a.etat.coeurs[0].tresor[0], n = s.a.n;
  leverEpingle(s.monde, s.a, s.n);
  jouer(s, 40);
  assert.equal(s.a.n, n); assert.equal(s.a.etat.coeurs[0].tresor[0], T);
});

test('182 (a) : la première cellule d\'un chemin perdue, il se refait depuis le corps', () => {
  const s = scene();
  pousser(s); jouer(s, 12);
  assert.equal(s.a.n, 28);
  mourirAuSol(s.monde, s.a, ix(13, 20), 0);
  for (let t = 0; t < 8; t++) avancer(s.monde);
  assert.ok(s.a.n >= 28, 'deux cellules de plus, nées du corps relié');
  const p = ligne(s.monde);
  assert.ok(p.n <= 15 && p.faites <= p.n);
});

test('182 (d) : la règle de naissance d\'Azur ne borne plus son chemin à une cellule', () => {
  const s = scene({ souche: 2 });
  pousser(s);
  assert.equal(ligne(s.monde).n, 15);
  assert.equal(jouer(s).nees.length, 15);
});

test('182 (a) et 158 (d) : la Poussée d\'un Relier pousse son passage, depuis son bout relié', () => {
  const s = scene();
  leverEpingle(s.monde, s.a, s.n);
  const passage = [12, 13, 14, 15, 16, 17, 18].map(x => ix(x, 20));
  naitre(s.monde, s.a, ix(18, 20), 1); composerCorps(s.monde); s.monde.tDelie[ix(18, 20)] = 0;
  s.a.etat.intentions.push({ n: 77, x: 18, y: 20, type: TYPE_RELIER, t0: 0, x2: 12, y2: 20, chemin: passage.slice().reverse(), tenu: 0 });
  s.a.etat.jetons[0].etat = LIBRE; s.n = 77;
  pousser(s);
  assert.deepEqual(refus(s.monde), []);
  assert.deepEqual(chemin(ligne(s.monde)), passage.slice(1, 6));
});

// (La réunion de T2b-1b et de T2b-1a, § 0.83 du cahier) Un bras que tu rétractes s'en va : le corps n'y pousse plus (pointes.js, croissance.js), et la Poussée non plus. Avant, elle
// partait de son bout, le plus près de l'épingle : payée, puis coupée du corps quand le bras était parti.
const retracter = (s, x0, x1) => { for (let x = x0; x <= x1; x++) { const i = ix(x, 20); s.monde.rendue[i] = x - x0 + 1; s.monde.cible[i] = 0; s.monde.front[i] = 0; } };
const bras = (s, x0, x1) => { for (let x = x0; x <= x1; x++) naitre(s.monde, s.a, ix(x, 20), 1); composerCorps(s.monde); return s; };
test('réunion : une Poussée ne part pas d\'un bras qui se rétracte, même s\'il est le plus près de l\'épingle ; elle part du corps qui reste, et ce qu\'elle gagne se compte de lui', () => {
  const vif = bras(scene(), 13, 24); pousser(vif); assert.equal(ligne(vif.monde).depart, ix(24, 20), 'le bras vif : de son bout');
  const s = bras(scene(), 13, 24); retracter(s, 13, 24); pousser(s);
  assert.deepEqual(refus(s.monde), []); const p = ligne(s.monde), D = p.depart;
  assert.equal(s.monde.rendue[D], 0, `partie de (${D % W}, ${(D / W) | 0})`); assert.ok(D % W <= 12); assert.equal(p.n, 15);
  assert.ok(chemin(p)[14] % W <= 27, 'quinze cellules du corps qui reste : trois seulement passent le bout du bras');
  // jouée : quinze cellules nées sur son chemin, aucune de plus ; le bras parti, elles tiennent toutes au cœur
  const c = new Set(), nees = []; for (let t = 0; t < 60; t++) { const l0 = new Set(s.a.liste.subarray(0, s.a.n)); avancer(s.monde); for (const i of chemin(p)) c.add(i); for (let k = 0; k < s.a.n; k++) if (!l0.has(s.a.liste[k])) nees.push(s.a.liste[k]); }
  assert.equal(nees.length, 15); assert.ok(nees.every(i => c.has(i)));
  for (let x = 13; x <= 24; x++) if (s.monde.proprio[ix(x, 20)] === 1) mourirAuSol(s.monde, s.a, ix(x, 20), 0);
  composerCorps(s.monde); assert.ok(nees.every(i => s.monde.corps[i] === s.monde.corps[ix(10, 20)]), 'reliées sans lui');
});

test('réunion : le bras se rétracte pendant la Poussée : elle repart du corps qui reste ; un Relier ne se pousse pas depuis un bout qui se rétracte', () => {
  const s = scene(); pousser(s); jouer(s, 20); assert.equal(s.a.n, 30); const avant = chemin(ligne(s.monde)).slice(0, 5);
  avant.forEach((i, k) => { s.monde.rendue[i] = k + 1; s.monde.cible[i] = 0; s.monde.front[i] = 0; });
  const l0 = new Set(s.a.liste.subarray(0, s.a.n)); for (let t = 0; t < 8; t++) avancer(s.monde);
  const p = ligne(s.monde), neuves = [...s.a.liste.subarray(0, s.a.n)].filter(i => !l0.has(i)); assert.equal(neuves.length, 2); assert.equal(s.monde.rendue[p.depart], 0);
  const V = [...s.monde.voisin.slice(0, 8)]; assert.ok(V.some(d => { const j = neuves[0] + d; return s.monde.proprio[j] === 1 && s.monde.rendue[j] === 0 && l0.has(j); }), 'née du corps qui reste');
  // le passage d'un Relier : son bout relié se rétracte, il ne pousse plus de là
  const r = bras(scene(), 13, 14); leverEpingle(r.monde, r.a, r.n); const passage = [14, 15, 16, 17, 18, 19, 20].map(x => ix(x, 20)); naitre(r.monde, r.a, ix(20, 20), 1); composerCorps(r.monde); r.monde.tDelie[ix(20, 20)] = 0;
  r.a.etat.intentions.push({ n: 77, x: 14, y: 20, type: TYPE_RELIER, t0: 0, x2: 20, y2: 20, chemin: passage, tenu: 0 }); r.a.etat.jetons[0].etat = LIBRE; r.n = 77;
  retracter(r, 13, 14); refusee(r, 'bras qui se rétracte', 0, 'le bout du passage');
});

test('réunion : quand seul un bras qui se rétracte bouche le chemin, le refus le dit, avant de payer ; parti, la Poussée passe ; une plaie, une rivale ou un mur derrière lui se disent d\'abord', () => {
  // un couloir d'une cellule, à droite du corps, que le bras remplit
  const COULOIR = [...Array(17)].flatMap((_, k) => [[14 + k, 19], [14 + k, 21]]).concat(colonne(14, 1, 18), colonne(14, 22, 38)), faire = (fin = 18, o = {}) => { const s = bras(scene({ murs: COULOIR.concat(o.murs ?? []), rival: o.rival ?? [] }), 13, fin); retracter(s, 13, fin); return s; };
  assert.equal(RAISONS['bras qui se rétracte'], 41);
  const s = faire(); refusee(s, 'bras qui se rétracte', 0, 'le couloir'); assert.equal(s.a.etat.jetons.filter(j => j.etat === IMMOBILISE).length, 0);
  for (let x = 13; x <= 18; x++) mourirAuSol(s.monde, s.a, ix(x, 20), 0); composerCorps(s.monde); s.monde.evenements.length = 0; pousser(s); assert.deepEqual(refus(s.monde), [], 'le bras parti');
  // lui parti, deux cellules seulement avant ce qui bouche encore : c'est cela qui se dit
  const plaie = faire(14); plaie.monde.cicatrice[ix(15, 20)] = 90; refusee(plaie, 'plaie fraîche', 90, 'une plaie derrière lui');
  refusee(faire(14, { rival: [[16, 20]] }), 'rivale devant', 2, 'une rivale derrière lui'); refusee(faire(14, { murs: [[15, 20]] }), 'mur devant', 0, 'un mur derrière lui');
  // un autre de tes corps, qui ne se rétracte pas, bouche le couloir comme un mur
  const autre = scene({ murs: COULOIR }); for (let x = 15; x <= 18; x++) naitre(autre.monde, autre.a, ix(x, 20), 1); autre.a.etat.coeurs.push(nouveauCoeur(autre.monde.K, ix(16, 20), 0, 0)); autre.monde.tissu[ix(16, 20)] = 1; composerCorps(autre.monde); const C = autre.monde.corps; assert.notEqual(C[ix(10, 20)], C[ix(16, 20)]);
  assert.equal(jugerChemin(autre.monde, autre.a, autre.a.etat.intentions[0], C[ix(10, 20)], 15, POUSSEE.gain, false), 0); assert.equal(autre.monde.travail.cheminPoussee.cause, CAUSES_POUSSEE.mur);
  // l'épingle à côté du bras qui part : ton bras n'y sera plus, « ton bras y est déjà » serait faux
  const pres = bras(scene({ x: 26 }), 13, 24); retracter(pres, 13, 24); pousser(pres); assert.deepEqual(refus(pres.monde), []); assert.equal(pres.monde.rendue[ligne(pres.monde).depart], 0);
});

test('182 : la Poussée reprise d\'une sauvegarde suit le même chemin, tic pour tic ; l\'empreinte d\'un monde sans Poussée ne change pas', () => {
  const s = scene(), q = scene();
  pousser(s); jouer(s, 14);
  restaurer(q.monde, JSON.parse(JSON.stringify(instantane(s.monde))));
  for (let t = 0; t < 50; t++) { avancer(s.monde); avancer(q.monde); }
  assert.equal(JSON.stringify(instantane(q.monde)), JSON.stringify(instantane(s.monde)));
  assert.deepEqual(s.monde.etatJ2.poussees, s.monde.neutreJ2.monde.poussees, 'finie, la ligne est à sa valeur de chargement');
  // une ligne d'avant (sans chemin) se relit : son reste coule au cœur, comme avant
  const vieux = JSON.parse(JSON.stringify(instantane(scene().monde)));
  vieux.etatJ2.poussees[0] = { org: 1, coeur: 0, epingle: 1, reste: 30, fin: 40 };
  const w = scene(); restaurer(w.monde, vieux);
  for (let t = 0; t < 45; t++) avancer(w.monde);
  assert.deepEqual(w.monde.etatJ2.poussees, w.monde.neutreJ2.monde.poussees);
});

test('182 : les nombres de la règle sont des données', () => {
  assert.deepEqual([POUSSEE.duree, POUSSEE.cadence, POUSSEE.cellules, POUSSEE.gain], [60, 4, 15, 15]);
});
