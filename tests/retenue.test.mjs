// J3-05 (cahier du jalon 3, partie 1 § 2.5 et § 5.1 à § 5.4 ; lot C2) : les sources de P et la Retenue, sur la scène neuve
// sceneColonie({ graine, K: 2, cran, delta }) (scenes.js) : une colonie (K_col 120, taux1000 150) tenue par `delta`
// cellules d'un organisme qui ne pousse nulle part. Six points :
//   (1) sans organisme, la colonie entamée à N = 60 suit la logistique discrète par tic, à 1e-12 de la récurrence calculée
//       ici ;
//   (2) sous Récolter, la colonie reste au-dessus de 60 P pendant 6 000 tics (graines 1 à 10) ;
//   (3) sous Piller, un Delta de 6 cellules ou plus la tue (lysat stérile) en moins de 1 800 tics (graines 1 à 10) ;
//   (4) sous Cueillir, l'absorption de l'organisme sur ce gisement ne dépasse jamais 2/60 P par tic (à 1e-12), sous
//       Récolter jamais 4/60 ;
//   (5) la repousse entre dans apporte[1] au même tic, et la matière reste exacte ;
//   (6) vidée, la colonie ne repousse plus, et l'événement `lysat` est publié.
// Et la commande `retenue` (code 14, § 3.2) : refus 5 « invalide » sur un gisement sans colonie (décision 13), cran hors
// de 0, 1, 2 refusé, notion fermée ; l'état déclaré (champ d'organisme `retenue`, colonies de etatJ2) traverse
// l'instantané.
//
// Point 3, lot C2 : le cahier dit « un Delta de 6 cellules ou plus ». Mesuré (lot-c2.md) : sur cette scène, 6 cellules ne
// tuent la colonie qu'au tic 4 268 (graine 1), 9 au tic 1 677, 13 au tic 972. L'essai joue la colonie tenue entière (13
// cellules, l'un des Deltas « de 6 ou plus ») ; le cas de 6 cellules va au directeur (lot-c2.md, § « Au directeur »).
// Décision 78 (a) du J3 (voie b) : le point 3 se lit « un Delta qui tient la colonie entière (13 cellules dans
// sceneColonie) la tue sous Piller avant 1 800 tics » (l'essai du point 3, inchangé), et s'y ajoute un jugement de pente :
// sur les graines 1 à 10, le tic du lysat décroît strictement de 6 à 9 à 13 cellules (essai « décision 78 (a) »). Aucune
// donnée de la colonie ne change (r, K_col restent ceux du cahier).
// Décision 78 (b) du J3 : le P sous 1e-6 d'une colonie qui lyse passe au brûlé au tic du lysat (règle neuve ; la matière
// reste exacte). Essai « décision 78 (b) ».
//
// Montage : les fonctions sont lues par espace de noms (un nom absent fait échouer l'essai sur sa valeur, pas au
// chargement) ; retenue.js, neuf au lot C2, est importé à part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as SCENES from '../src/logique/scenes.js';
import { avancer, matiere, soumettre, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { COMMANDES, RAISONS } from '../src/logique/commandes.js';
import * as F from '../src/logique/trame-format.js';
import * as SOL from '../src/logique/sol.js';

const R = await import('../src/logique/retenue.js').catch(() => ({}));

const K_COL = 120, TAUX = 0.15;
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));

function scene(o) {
  assert.equal(typeof SCENES.sceneColonie, 'function', 'scenes.js doit exporter sceneColonie');
  return SCENES.sceneColonie({ K: 2, ...o });
}

// N de la colonie, recompté ici : la réserve de P sur les cellules du gisement
function N(monde, g) {
  let s = 0;
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) s += monde.reserve[1][i];
  return s;
}

test('J3-05 (1) : sans organisme, la colonie entamée à N = 60 suit la logistique discrète par tic (1e-12)', () => {
  const { monde, colonie } = scene({ graine: 1, organisme: false, N0: 60 });
  let attendu = 60;
  assert.ok(proche(N(monde, colonie), 60));
  for (let t = 0; t < 3000; t++) {
    attendu += (TAUX / 60) * attendu * (1 - attendu / K_COL);
    avancer(monde);
    const n = N(monde, colonie);
    assert.ok(Math.abs(n - attendu) <= 1e-12 * attendu, `tic ${monde.tic} : N ${n}, récurrence ${attendu}`);
  }
  // elle monte vers K_col sans le dépasser
  assert.ok(attendu > 110 && attendu < K_COL, `N ${attendu} après 3 000 tics`);
});

test('J3-05 (2) : sous Récolter, la colonie reste au-dessus de 60 P pendant 6 000 tics (graines 1 à 10)', () => {
  for (let graine = 1; graine <= 10; graine++) {
    const { monde, org, colonie } = scene({ graine, cran: 1, delta: 6 });
    assert.equal(org.retenue[colonie - 1], 1);
    let min = Infinity;
    for (let t = 0; t < 6000; t++) { avancer(monde); const n = N(monde, colonie); if (n < min) min = n; }
    assert.ok(min > 60, `graine ${graine} : N est descendu à ${min}`);
    assert.equal(monde.etatJ2.sterile[colonie], 0);
  }
});

test('J3-05 (3) : sous Piller, la colonie tenue entière (13 cellules) meurt en lysat stérile avant 1 800 tics (graines 1 à 10)', () => {
  for (let graine = 1; graine <= 10; graine++) {
    const { monde, org, colonie } = scene({ graine, cran: 2, delta: 13 });
    assert.equal(org.retenue[colonie - 1], 2);
    let mort = -1;
    for (let t = 0; t < 1800 && mort < 0; t++) { avancer(monde); if (monde.etatJ2.sterile[colonie] === 1) mort = monde.tic; }
    assert.ok(mort > 0 && mort < 1800, `graine ${graine} : lysat au tic ${mort}`);
    assert.ok(N(monde, colonie) < 1e-6);
  }
});

// l'extraction d'un tic : N d'avant + la repousse du tic (apporte[1], la seule source de P de la scène) − N d'après
function extractions(cran, tics) {
  const { monde, colonie } = scene({ graine: 1, cran, delta: 6 });
  const x = [];
  for (let t = 0; t < tics; t++) {
    const n0 = N(monde, colonie), a0 = monde.apporte[1];
    avancer(monde);
    x.push(n0 + (monde.apporte[1] - a0) - N(monde, colonie));
  }
  return x;
}

test('J3-05 (4) : sous Cueillir, l\'absorption sur la colonie ne dépasse jamais 2/60 P par tic ; sous Récolter, 4/60 (1e-12)', () => {
  for (const [cran, plafond] of [[0, 2 / 60], [1, 4 / 60]]) {
    const x = extractions(cran, 1200);
    const max = Math.max(...x);
    assert.ok(max <= plafond + 1e-12, `cran ${cran} : ${max} par tic, plafond ${plafond}`);
    // le plafond mord : l'organisme demande plus (sous Piller, la même scène extrait plus de 4/60 par tic au départ)
    assert.ok(x.filter(v => Math.abs(v - plafond) <= 1e-12).length > 600, `cran ${cran} : le plafond ne borne presque jamais`);
  }
  const piller = extractions(2, 60);
  assert.ok(Math.max(...piller) > 4 / 60, `Piller : ${Math.max(...piller)} par tic au plus`);
});

test('J3-05 (5) : la repousse entre dans apporte[1] au même tic, et la matière reste exacte', () => {
  // sans organisme : la repousse du tic est (r/60)·N·(1 − N/K_col), de N au début du tic
  {
    const { monde, colonie } = scene({ graine: 1, organisme: false, N0: 60 });
    const M0 = [matiere(monde, 0), matiere(monde, 1)];
    for (let t = 0; t < 600; t++) {
      const n0 = N(monde, colonie), a0 = monde.apporte[1];
      avancer(monde);
      const dA = monde.apporte[1] - a0, attendu = (TAUX / 60) * n0 * (1 - n0 / K_COL);
      assert.ok(proche(dA, attendu), `tic ${monde.tic} : apporte[1] + ${dA}, repousse ${attendu}`);
      assert.ok(proche(N(monde, colonie) - n0, dA, 1e-9), `tic ${monde.tic} : N + ${N(monde, colonie) - n0}, apporte + ${dA}`);
      for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k], 1e-9), `tic ${monde.tic}, matière ${k}`);
    }
  }
  // avec l'organisme, sous chaque cran : la matière de S et de P exacte à chaque tic
  for (const cran of [0, 1, 2]) {
    const { monde } = scene({ graine: 2, cran, delta: 6 });
    const M0 = [matiere(monde, 0), matiere(monde, 1)];
    for (let t = 0; t < 900; t++) {
      avancer(monde);
      for (let k = 0; k < 2; k++) assert.ok(proche(matiere(monde, k), M0[k], 1e-9), `cran ${cran}, tic ${monde.tic}, matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`);
    }
  }
});

test('J3-05 (6) : vidée, la colonie ne repousse plus, et l\'événement lysat est publié une fois', () => {
  const { monde, colonie } = scene({ graine: 3, cran: 2, delta: 13 });
  let mort = -1;
  for (let t = 0; t < 1800 && mort < 0; t++) { avancer(monde); if (monde.etatJ2.sterile[colonie] === 1) mort = monde.tic; }
  assert.ok(mort > 0, 'la colonie ne meurt pas');
  const lysats = monde.evenements.filter(e => e.type === 'lysat');
  assert.equal(lysats.length, 1);
  assert.equal(lysats[0].gisement, colonie);
  assert.equal(lysats[0].k, 1);
  // la trame nomme l'événement (39) ; plus aucune repousse : apporte[1] et N ne bougent plus
  assert.equal(F.EVENEMENTS.lysat, 39);
  const a0 = monde.apporte[1], n0 = N(monde, colonie);
  for (let t = 0; t < 600; t++) avancer(monde);
  assert.equal(monde.apporte[1], a0);
  assert.equal(N(monde, colonie), n0);
  assert.equal(monde.evenements.filter(e => e.type === 'lysat').length, 1, 'lysat publié de nouveau');
});

test('J3-05 : la commande retenue (code 14) règle le cran ; refus 5 « invalide » hors d\'une colonie (décision 13)', () => {
  assert.equal(COMMANDES.retenue, 14);
  assert.equal(F.COMMANDES.retenue, 14);
  assert.equal(R.CRAN_DEPART, 2);
  assert.deepEqual([...R.CRANS_POULS], [2, 4, Infinity]);
  const { monde, org, colonie } = scene({ graine: 1, cran: 2, delta: 6 });
  // (les événements restent dans monde.evenements jusqu'à leur lecteur : ceux de chaque commande, depuis e0)
  let e0 = 0;
  const refus = () => { const r = monde.evenements.slice(e0).filter(e => e.type === 'refus'); e0 = monde.evenements.length; return r; };
  // le gisement de S (numéro 0 du lieu) ne repousse pas
  assert.equal(org.retenue[0], 2);
  soumettre(monde, { type: 'retenue', org: 1, gisement: 0, cran: 1 }); avancer(monde);
  assert.deepEqual(refus().map(e => [e.commande, e.raison, e.code]), [['retenue', 'invalide', 5]]);
  assert.equal(org.retenue[0], 2);
  soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran: 3 }); avancer(monde);
  assert.deepEqual(refus().map(e => [e.raison, e.code]), [['valeur invalide', RAISONS['valeur invalide']]]);
  soumettre(monde, { type: 'retenue', org: 1, gisement: 40, cran: 0 }); avancer(monde);
  assert.deepEqual(refus().map(e => e.code), [5]);
  soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran: 0 }); avancer(monde);
  assert.deepEqual(refus(), []);
  assert.equal(org.retenue[colonie - 1], 0);
  // notion fermée dans un lieu qui ne la nomme pas
  monde.notions = ['appel'];
  soumettre(monde, { type: 'retenue', org: 1, gisement: colonie - 1, cran: 1 }); avancer(monde);
  assert.deepEqual(refus().map(e => e.raison), ['notion fermée']);
  assert.equal(org.retenue[colonie - 1], 0);
});

test('J3-05 : l\'état de la colonie et de la Retenue traverse l\'instantané (la reprise suit la partie continue)', () => {
  const creer = () => scene({ graine: 4, cran: 1, delta: 6 });
  const { monde } = creer();
  for (let t = 0; t < 700; t++) avancer(monde);
  const s = JSON.parse(JSON.stringify(instantane(monde)));
  for (let t = 0; t < 300; t++) avancer(monde);
  const { monde: m } = creer();
  restaurer(m, s);
  assert.equal(m.organismes[1].retenue[1], 1);
  assert.equal(m.etatJ2.colonieK[2], 120);
  for (let t = 0; t < 300; t++) avancer(m);
  assert.equal(empreinteMonde(m), empreinteMonde(monde));
});

// DA-15 (annexe A du cahier du jalon 3 : « la lampe coupe d'abord, puis le plafond borne ce qui reste … À tester en C2
// (J3-05, point 4, avec une lampe posée) ») ; contre-épreuve de C2 (contre-c2.md, D3 : la mutation M4, qui calcule la
// demande du plafond sans la lampe, passait les 17 essais du lot). La lampe (point d'appel facteurAbsorption de la décision
// 88 a du J2) éclaire les cellules de la colonie à 0,5. L'extraction d'un tic vaut min(plafond, demande éclairée), où la
// demande éclairée est l'extraction de la même scène sous Piller (sans plafond), même graine, même lampe : sous Cueillir
// (2 P par pouls), la demande éclairée (≈ 3,5 P par pouls) dépasse le plafond, l'extraction vaut 2/60 à chaque tic ; sous
// Récolter (4), elle ne l'atteint pas, l'extraction est celle de Piller, tic pour tic (le plafond calculé sans la lampe
// la couperait à tort).
test('J3-05 (4) et DA-15 : sous une lampe posée, la lampe coupe d\'abord, le plafond borne ce qui reste : min(plafond, demande éclairée)', () => {
  const lampe = (monde, i) => (monde.gisement[i] === 2 ? 0.5 : 1);
  const extraire = cran => {
    const { monde, colonie } = scene({ graine: 1, cran, delta: 6, regles: { appels: { facteurAbsorption: lampe } } });
    assert.equal(colonie, 2);
    const x = [];
    for (let t = 0; t < 600; t++) {
      const n0 = N(monde, colonie), a0 = monde.apporte[1];
      avancer(monde);
      x.push(n0 + (monde.apporte[1] - a0) - N(monde, colonie));
    }
    return x;
  };
  const eclairee = extraire(2), somme = x => x.reduce((s, v) => s + v, 0);
  assert.ok(somme(eclairee) / 10 > 2.5 && somme(eclairee) / 10 < 4, `demande éclairée ${somme(eclairee) / 10} P par pouls (entre les deux plafonds)`);
  for (const [cran, plafond] of [[0, 2 / 60], [1, 4 / 60]]) {
    const x = extraire(cran);
    for (let t = 0; t < 600; t++) {
      const attendu = Math.min(plafond, eclairee[t]);
      assert.ok(Math.abs(x[t] - attendu) <= 1e-12, `cran ${cran}, tic ${t + 1} : extraction ${x[t]}, min(plafond, demande éclairée) ${attendu}`);
    }
  }
});

// Contre-épreuve de C2 (contre-c2.md, m1 : la mutation M6, finirRetenue ôté, survivait). Le facteur du plafond est posé
// par gisement pour le transport du P ; il doit revenir à 1 après lui. Sinon le facteur périmé d'une colonie de P reste
// pour le transport du S du tic suivant, et une cellule de la colonie qui porte du S au sol (les détritus d'une cellule
// morte sans voisine, corps.js, mourirAuSol et leguer) l'absorbe au facteur du P. Sous Cueillir (le plafond mord à
// chaque tic), des détritus de S sont posés sous les cellules de la colonie (deposerDetritus, le dépôt de mourirAuSol) ;
// une copie restaurée (dont les tableaux de travail partent à 1) suit la partie continue, empreinte pour empreinte, et
// le S des détritus est absorbé.
test('J3-05 : le facteur du plafond revient à 1 après le transport du P (détritus de S sous la colonie, Cueillir)', () => {
  const creer = () => scene({ graine: 1, cran: 0, delta: 6 });
  const { monde, colonie } = creer();
  for (let t = 0; t < 120; t++) avancer(monde);
  let poses = 0;
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === colonie && monde.proprio[i] === 1) { SOL.deposerDetritus(monde, i, 0, 5); poses++; }
  assert.equal(poses, 6);
  const sS = () => { let s = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === colonie) s += monde.reserve[0][i]; return s; };
  const s0 = sS();
  const instant = JSON.parse(JSON.stringify(instantane(monde)));
  const { monde: m } = creer();
  restaurer(m, instant);
  for (let t = 0; t < 60; t++) {
    avancer(monde); avancer(m);
    assert.equal(empreinteMonde(m), empreinteMonde(monde), `tic ${monde.tic} : la reprise s'écarte de la partie continue`);
  }
  assert.ok(sS() < s0 - 0.5, `le S des détritus n'est pas absorbé (${s0} puis ${sS()})`);
});

// Décision 78 (a) du J3 : jugement de pente du point 3. Sous Piller, sur les graines 1 à 10, le tic du lysat décroît
// strictement de 6 à 9 à 13 cellules tenues (mesuré au lot C2 et à sa contre-épreuve : 6 cellules, tics 4 248 à 4 277 ;
// 9, 1 675 à 1 679 ; 13, 971 à 973). Chaque Delta tue la colonie (avant 6 000 tics). Garde d'un comportement déjà écrit
// (aucun code) ; mutations qui le font échouer : la scène qui pose toujours 13 cellules quel que soit delta
// (`slice(0, 13)` dans sceneColonie) ; l'extraction d'une cellule bornée par une constante qui ne dépend plus de leur
// nombre.
test('décision 78 (a) du J3 : sous Piller, le tic du lysat décroît strictement de 6 à 9 à 13 cellules tenues (graines 1 à 10)', () => {
  const lysat = (graine, delta) => {
    const { monde, colonie } = scene({ graine, cran: 2, delta });
    let tenues = 0;
    for (let i = 0; i < monde.N; i++) if (monde.proprio[i] === 1 && monde.gisement[i] === colonie) tenues++;
    assert.equal(tenues, delta, `graine ${graine} : ${tenues} cellules sur la colonie pour un Delta de ${delta}`);
    for (let t = 0; t < 6000; t++) { avancer(monde); if (monde.etatJ2.sterile[colonie] === 1) return monde.tic; }
    return -1;
  };
  for (let graine = 1; graine <= 10; graine++) {
    const [t6, t9, t13] = [6, 9, 13].map(d => lysat(graine, d));
    assert.ok(t6 > 0 && t9 > 0 && t13 > 0, `graine ${graine} : lysat aux tics ${t6}, ${t9}, ${t13} (6, 9, 13 cellules)`);
    assert.ok(t6 > t9 && t9 > t13, `graine ${graine} : tics du lysat ${t6} (6), ${t9} (9), ${t13} (13) : pas strictement décroissants`);
    assert.ok(t13 < 1800, `graine ${graine} : 13 cellules, lysat au tic ${t13}`);
  }
});

// Décision 78 (b) du J3 : le reste d'un lysat. Une colonie sans organisme, posée sous le seuil (N0 = 5e-7 < SEUIL_LYSAT),
// lyse au premier tic : son P (5e-7) passe au brûlé au tic du lysat, ses cellules de sol à 0 exactement, et la matière
// de P reste exacte (1e-12 relatif, sur une matière de P qui n'est que ce reste). Avant la règle, le reste restait au sol.
// Mutation qui le fait échouer (mutation 5 de J3-10, telle qu'écrite) : le P du lysat qui disparaît au lieu d'aller au
// brûlé ; et le reste laissé au sol.
test('décision 78 (b) du J3 : le P sous 1e-6 d\'une colonie qui lyse passe au brûlé au tic du lysat ; la matière reste exacte', () => {
  const { monde, colonie } = scene({ graine: 1, organisme: false, N0: 5e-7 });
  const n0 = N(monde, colonie), b0 = monde.brule[1], M0 = matiere(monde, 1);
  assert.ok(n0 > 0 && n0 < 1e-6, `N de départ ${n0}`);
  avancer(monde);
  assert.equal(monde.etatJ2.sterile[colonie], 1, 'lysat au premier tic');
  assert.equal(monde.evenements.filter(e => e.type === 'lysat').length, 1);
  for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === colonie) assert.equal(monde.reserve[1][i], 0, `cellule ${i} du lysat : reste au sol`);
  assert.ok(Math.abs(monde.brule[1] - b0 - n0) <= 1e-12 * n0, `brûlé + ${monde.brule[1] - b0}, reste ${n0}`);
  assert.ok(Math.abs(matiere(monde, 1) - M0) <= 1e-12 * Math.max(1e-300, Math.abs(M0)), `matière de P ${matiere(monde, 1)} contre ${M0}`);
  // ensuite, plus rien : ni repousse, ni brûlé du lysat
  const b1 = monde.brule[1];
  for (let t = 0; t < 120; t++) avancer(monde);
  assert.equal(monde.brule[1], b1);
  assert.equal(N(monde, colonie), 0);
});
