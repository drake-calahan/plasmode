// J3-04 (cahier du jalon 3, partie 1 § 2.4 ; modèle formel § 10 ; économie, « Tissus passifs » ; lot C1, seconde
// partie) : la cuirasse, le grenier et la gaine. Une fois par seconde (le bloc 1/s de l'ordre du tic, aux tics ≡ 9 mod 10,
// après les intentions : étape 'tissusPassifs'), sans décision du joueur, un tissu passif pose une demande de changement
// de type (J3-03) ; la demande se paie au chantier comme toute autre (la cuirasse coûte 1 P par unité de biomasse ; le
// grenier et la gaine ont la composition de l'ordinaire : le changement est gratuit et se fait au passage même).
//
// Six points : (1) un front de 6 cellules au contact d'une rivale immobile pose la demande de cuirasse au premier
// passage 1/s qui suit 180 tics de contact, et pas avant, puis devient cuirasse une fois le P payé ; (2) après la
// séparation, il redevient ordinaire au premier passage qui suit 300 tics sans contact et rend 1 P par unité à la
// réserve ; (3) une bande de 8 cellules nourrie, d'usage tenu sous use0, à 6 cellules au plus d'un gisement, devient
// grenier au passage du tic 599 (600 tics), et sa capacité de réserve double ; (4) une cellule voisine d'une arête de
// D > 25 devient gaine (décision 80 du J3 : D > max(25 ; Dmax/4), Dmax de l'organisme, sans la condition |Qm[S]| > 0,1 ;
// essais de la décision 80 en fin de fichier) ; (5) une cellule seule à remplir la condition, entourée de voisines à q = 0, ne bascule pas
// (inhibition latérale, décision 11 : Q ≥ 0,5, puis Q ≥ 0,2 par la décision 73 b du J3 ; le titre de l'essai du point 5,
// qui gardait « Q ≥ 0,5 », est renommé par la décision 76 d du J3) ; (6) une cellule organe ne devient pas cuirasse.
//
// Montage : des scènes dessinées, closes de murs (aucune croissance), K = 2, acte II, sans périssable, chaque corps avec
// un cœur sur un gisement de S et de P ; la rivale est de souche 3 (aucune décision) ; la morsure est coupée pendant ces
// essais (REGLAGE_CONTACT.mordant = 0, rendu ensuite) : le contact compte, rien ne se perd. Deux étapes d'essai, comme
// la veine tenue de sceneContact : l'usage tenu (après l'étape du tissu, que le tissu ne lit donc pas) et la veine tenue
// (après l'étape des veines). La matière est exacte par k à chaque tic de ces scènes. Dans ces petits corps nourris, les
// veines passent vite D = 25 : la gaine y vient d'elle-même ; les points 1, 5 et 6 jugent donc la cuirasse seule (la
// cuirasse l'emporte sur la gaine), et le point 3 tient la bande sans flux ni veine.
//
// Les fonctions neuves sont lues par espace de noms : un nom absent fait échouer l'essai sur sa valeur, pas au chargement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, matiere, avancer, arete } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, mourir } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { REGLAGE_CONTACT } from '../src/logique/contact.js';
import * as TISSU from '../src/logique/tissu.js';
import * as TRANSPORT from '../src/logique/transport.js';

const ORDINAIRE = 0, ORGANE = 1, CUIRASSE = 2, GRENIER = 5, GAINE = 6, AUCUNE = 255;
const proche = (x, y, tol = 1e-12) => Math.abs(x - y) <= tol * Math.max(1, Math.abs(y));
const matieres = monde => Array.from({ length: monde.K }, (_, k) => matiere(monde, k));
const memeMatiere = (monde, M0, quoi) => { for (let k = 0; k < monde.K; k++) assert.ok(proche(matiere(monde, k), M0[k]), `${quoi}, matière ${k} : ${matiere(monde, k)} contre ${M0[k]}`); };

// la morsure coupée le temps d'un essai, rendue ensuite
function sansMorsure(f) {
  const avant = REGLAGE_CONTACT.mordant;
  REGLAGE_CONTACT.mordant = 0;
  try { return f(); } finally { REGLAGE_CONTACT.mordant = avant; }
}

// un monde W × H tout en murs, sauf les cellules ouvertes ; K = 2, acte II
function mondeClos(W, H, ouvertes) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  for (const [x, y] of ouvertes) monde.mur[y * W + x] = 0;
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  return monde;
}
// un corps sur des cellules (x, y), à m = 1, stocks à 1, cœur sur la première ; un gisement de S et de P sous chacune
// (perissable : le périssable de l'organisme gardé, décision 73 a ; sans lui par défaut)
function corps(monde, nom, cellules, { joueur = true, souche = null, perissable = false } = {}) {
  const org = creerCorps(monde, { nom, joueur, surcharges: perissable ? { gExploratrice: 0 } : { gExploratrice: 0, perte: [0, 0] } });
  if (souche !== null) org.etatJ2.souche = souche;
  const L = monde.L, cs = [];
  for (const [x, y] of cellules) {
    const i = y * L + x;
    assert.ok(naitre(monde, org, i, 1), `naissance en (${x}, ${y})`);
    monde.phi[0][i] = 1; monde.phi[1][i] = 1; cs.push(i);
  }
  placerCoeur(monde, org, cs[0]);
  return { org, cs };
}
function gisements(monde, cellules) {
  for (const [x, y] of cellules) for (let k = 0; k < 2; k++) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 });
}
const etapeNommee = (monde, nom) => {
  const e = monde.etapes.find(x => x.nom === nom);
  assert.ok(e, `l'étape '${nom}' doit être installée par installerRegles`);
  return e;
};
// une étape d'essai insérée juste après l'étape `apres`
function apres(monde, nomApres, nom, fonction) {
  const r = monde.etapes.findIndex(e => e.nom === nomApres);
  assert.ok(r >= 0, nomApres);
  monde.etapes.splice(r + 1, 0, { nom, fonction, periode: 1, phase: 0 });
}
// les passages de l'étape des tissus passifs : avant / après, par tic
function espionner(monde, cs) {
  const e = etapeNommee(monde, 'tissusPassifs'), f = e.fonction, passages = [];
  assert.deepEqual([e.periode, e.phase], [10, 9], 'le bloc 1/s : tics ≡ 9 (mod 10), comme les intentions');
  e.fonction = m => {
    const lire = () => cs.map(i => ({ type: m.typeTissu[i], cible: m.typeCible[i], ecartP: m.mtEcart[1][i], provP: m.provision[1][i], m: m.m[i] }));
    const avant = lire(); f(m); passages.push({ tic: m.tic, avant, apres: lire() });
  };
  return passages;
}
function champsNeufs(monde) {
  for (const nom of ['stress', 'sansContact', 'grenierT']) assert.ok(monde[nom] instanceof Uint16Array, `champ ${nom} (Uint16) déclaré par installerCorps`);
}

// ---- le front : corps 1 en colonne x = 2, y de 2 à 7 (6 cellules) ; rivale en colonne x = 3, y de 1 à 8 (8 cellules) ----
// (colonnes = 2 : le front adossé de la décision 73 b, une colonne de plus derrière lui, x = 1, y de 2 à 7, sans contact ;
// le cœur sur la colonne de derrière ; a.front : les 6 cellules du front, x = 2)
function sceneFront({ perissable = false, colonnes = 1 } = {}) {
  const A = [], B = [], F = [];
  if (colonnes === 2) for (let y = 2; y <= 7; y++) A.push([1, y]);
  for (let y = 2; y <= 7; y++) { A.push([2, y]); F.push([2, y]); }
  for (let y = 1; y <= 8; y++) B.push([3, y]);
  const monde = mondeClos(6, 10, [...A, ...B]);
  gisements(monde, [...A, ...B]);
  const a = corps(monde, 'front', A, { perissable }), b = corps(monde, 'rivale', B, { joueur: false, souche: 3, perissable });
  a.front = F.map(([x, y]) => y * monde.L + x);
  champsNeufs(monde);
  return { monde, a, b };
}

test('J3-04 : les champs stress, sansContact et grenierT (Uint16) sont déclarés ; nuls à la naissance ; l\'étape tissusPassifs est au bloc 1/s, après les intentions', () => {
  const { monde, a } = sceneFront();
  for (const i of a.cs) assert.deepEqual([monde.stress[i], monde.sansContact[i], monde.grenierT[i]], [0, 0, 0]);
  const noms = monde.etapes.map(e => e.nom);
  assert.equal(noms.indexOf('tissusPassifs'), noms.indexOf('intentions') + 1, noms.join(', '));
});

// Refonte par la décision 73 (b) du J3 (§ 0.11 : seuil Q ≥ 0,2). Forme d'avant (6947dd6, prolongée en 2239e9d) : la scène
// n'était que le front d'une colonne (sceneFront(), Q = 1), et la mutation qui abaissait le seuil de Q à 0,2 y survivait
// (contre-c1b.md, m4) ; le front adossé à un corps épais (Q de 0,2167 aux bouts à 0,26 au milieu) ne devenait jamais
// cuirasse sous Q ≥ 0,5 (lot-c1.md § 11.4). Désormais l'essai joue d'abord le front adossé de 2 colonnes (la colonne de
// derrière sans contact, q = 0), puis le front d'une colonne, avec les mêmes vérifications sur les 6 cellules du front.
function points12(colonnes) {
  const { monde, a, b } = sceneFront({ colonnes });
  const front = a.front;
  const passages = espionner(monde, front), M0 = matieres(monde);
  let tCuirasse = -1;
  for (let t = 0; t < 600 && tCuirasse < 0; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    if (monde.tic === 172) for (const i of front) assert.equal(monde.stress[i], 180, 'le compteur avance de 10 à chaque contact (tics ≡ 1) : 180 au contact du tic 171');
    if (monde.tic === 162) for (const i of front) assert.equal(monde.stress[i], 170);
    if (front.every(i => monde.typeTissu[i] === CUIRASSE)) tCuirasse = monde.tic - 1;
  }
  const premier = passages.find(p => p.apres.some(c => c.cible === CUIRASSE || c.type === CUIRASSE));
  assert.ok(premier, 'une demande de cuirasse');
  assert.equal(premier.tic, 179, 'au premier passage 1/s qui suit 180 tics de contact, et pas avant');
  assert.ok(premier.apres.every(c => c.cible === CUIRASSE || c.type === CUIRASSE), 'les 6 cellules du front ensemble');
  for (const p of passages) if (p.tic < 179) assert.ok(p.apres.every(c => c.cible !== CUIRASSE && c.type !== CUIRASSE), `aucune cuirasse au passage ${p.tic}`);
  assert.ok(tCuirasse > 0, 'le front devient cuirasse une fois le P payé au chantier');
  for (const i of front) assert.ok(proche(TISSU.matiereTissu(monde, 1, i), monde.m[i]), 'mt[P] = 1 × m');
  // la séparation : la rivale meurt (sa matière passe à ses voisines, puis au sol ; la matière ne bouge pas)
  for (const i of [...b.cs].reverse()) if (monde.proprio[i] === b.org.id) mourir(monde, b.org, i);
  const tSep = monde.tic, M1 = matieres(monde);
  let retour = null;
  for (let t = 0; t < 400 && retour === null; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M1, `après séparation, tic ${monde.tic}`);
    retour = passages.find(p => p.tic >= tSep && p.apres.some(c => c.type === ORDINAIRE)) ?? null;
  }
  assert.ok(retour, 'le front redevient ordinaire');
  // premier contact compté sans contact : le premier tic ≡ 1 après la séparation ; 30 contacts plus tard, 300 tics
  const c1 = tSep + ((11 - (tSep % 10)) % 10), c30 = c1 + 290, attendu = c30 + ((19 - (c30 % 10)) % 10);
  assert.equal(retour.tic, attendu, `au premier passage qui suit 300 tics sans contact (séparation au tic ${tSep})`);
  for (let r = 0; r < front.length; r++) {
    const av = retour.avant[r], ap = retour.apres[r];
    assert.deepEqual([av.type, ap.type, ap.cible], [CUIRASSE, ORDINAIRE, AUCUNE], `cellule ${r}`);
    assert.ok(proche(ap.provP - av.provP, av.m), `cellule ${r} : rend 1 P par unité à la réserve (${ap.provP - av.provP} contre ${av.m})`);
    assert.ok(proche(ap.ecartP, 0), 'mt[P] revient à 0');
  }
  // Refonte après la contre-épreuve de C1b (docs/v2/j3/contre-c1b.md, D2). Forme d'avant (6947dd6) : l'essai s'arrêtait
  // au premier retour, et la mutation qui oublie la remise à 0 de stress hors contact (contact.js, compterContacts) le
  // passait, alors que le front séparé s'y recuirasse sans contact toutes les 130 tics environ. Désormais : 400 tics de
  // plus après le retour, stress reste à 0, aucune demande de cuirasse n'est posée et le front ne redevient pas cuirasse
  // (il peut devenir gaine : dans ce petit corps nourri, les veines passent D = 25).
  for (let t = 0; t < 400; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M1, `après le retour, tic ${monde.tic}`);
    for (const i of front) {
      assert.equal(monde.stress[i], 0, `tic ${monde.tic} : stress revenu à 0 hors contact`);
      assert.ok(monde.typeTissu[i] !== CUIRASSE && monde.typeCible[i] !== CUIRASSE, `tic ${monde.tic} : le front séparé ne se recuirasse pas (type ${monde.typeTissu[i]}, demande ${monde.typeCible[i]})`);
    }
  }
}
test('J3-04, points 1 et 2 : le front pose la demande de cuirasse au passage du tic 179 (180 tics de contact), pas avant, devient cuirasse une fois le P payé ; séparé, il redevient ordinaire au premier passage qui suit 300 tics sans contact et rend 1 P par unité à la réserve', () => sansMorsure(() => { points12(2); points12(1); }));

// Décision 73 (a) du J3 (§ 0.11) : la cuirasse payée en P sous le périssable. Avant elle, le chantier plafonné au manque
// puis entamé par perirHorsTissu ne le couvrait jamais (lot-c1.md § 10.6, point 1) : les scènes de cet essai jouaient
// sans périssable. Ici le front et la rivale gardent le périssable de leur organisme (perte[P] = 0,0174).
test('J3-04, décision 73 (a) : sous le périssable de P, le front pose la demande de cuirasse au passage du tic 179 et devient cuirasse, payée en P au chantier ; matière exacte par k à chaque tic', () => sansMorsure(() => {
  const { monde, a } = sceneFront({ perissable: true });
  assert.ok(a.org.P.perte[1] > 0, 'le périssable de P');
  const passages = espionner(monde, a.cs), M0 = matieres(monde);
  let tCuirasse = -1;
  for (let t = 0; t < 900 && tCuirasse < 0; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    if (a.cs.every(i => monde.typeTissu[i] === CUIRASSE)) tCuirasse = monde.tic - 1;
  }
  const premier = passages.find(p => p.apres.some(c => c.cible === CUIRASSE || c.type === CUIRASSE));
  assert.ok(premier && premier.tic === 179, `la demande au passage du tic 179 (${premier?.tic})`);
  assert.ok(tCuirasse > 179, `les 6 cellules du front deviennent cuirasse, payées au chantier (tic ${tCuirasse})`);
  for (const i of a.cs) assert.ok(proche(TISSU.matiereTissu(monde, 1, i), monde.m[i]), 'mt[P] = 1 × m');
  assert.ok(a.org.etat.cumul.perissable[1] > 0, 'du P a péri');
}));

// Ajouté après la contre-épreuve de C1b (docs/v2/j3/contre-c1b.md, m1) : la mutation qui oublie de remettre sansContact
// à 0 au contact passait tous les essais, faute d'un contact interrompu. Le contact est coupé en donnant à la rivale la
// souche du front (contact.js ne compte que les voisines d'une autre souche ; rien d'autre ne lit la souche dans ces
// scènes), puis rendu en lui rendant la sienne : la matière ne bouge pas.
test('J3-04, point 2 : un contact coupé puis repris avant 300 tics ne fait pas revenir la cuirasse ; sansContact revient à 0 au contact repris', () => sansMorsure(() => {
  const { monde, a, b } = sceneFront();
  const M0 = matieres(monde), joue = (n, quoi, f) => {
    for (let t = 0; t < n; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `${quoi}, tic ${monde.tic}`); if (f) f(); }
  };
  let t = 0;
  while (!a.cs.every(i => monde.typeTissu[i] === CUIRASSE) && t++ < 600) joue(1, 'contact');
  assert.ok(a.cs.every(i => monde.typeTissu[i] === CUIRASSE), 'le front devient cuirasse');
  const souche = b.org.etatJ2.souche;
  const cuirasse = quoi => () => { for (const i of a.cs) assert.equal(monde.typeTissu[i], CUIRASSE, `${quoi}, tic ${monde.tic} : le front reste cuirasse`); };
  b.org.etatJ2.souche = a.org.etatJ2.souche;
  joue(150, 'contact coupé', cuirasse('contact coupé'));
  for (const i of a.cs) assert.equal(monde.sansContact[i], 150, '150 tics sans contact (15 pas de contact)');
  b.org.etatJ2.souche = souche;
  joue(200, 'contact repris', cuirasse('contact repris'));
  for (const i of a.cs) assert.deepEqual([monde.sansContact[i], monde.stress[i]], [0, 200], 'sansContact remis à 0 au contact repris ; le stress recompte');
  // coupé de nouveau 200 tics : 200 < 300, la cuirasse reste (sans la remise à 0, 150 + 150 tics la feraient revenir)
  b.org.etatJ2.souche = a.org.etatJ2.souche;
  joue(200, 'contact coupé de nouveau', cuirasse('contact coupé de nouveau'));
  for (const i of a.cs) assert.deepEqual([monde.sansContact[i], monde.stress[i], monde.typeCible[i]], [200, 0, AUCUNE]);
}));

// Décision 73 (c) du J3 (§ 0.11 ; contre-c1b.md, m5) : une demande de tissu passif est retirée au passage quand son
// indicateur q passe sous 1 (contact perdu, usage repassé) ; une demande de vocation (un organe) n'est jamais retirée ; le
// P déjà versé au chantier y reste. Avant elle, la demande de cuirasse du tic 179 était payée au tic 311 sans aucun
// contact (rivale tuée au tic 200 ; sonde-f de la contre-épreuve).
test('J3-04, décision 73 (c) : la rivale tuée après la demande de cuirasse et avant son paiement, la demande est retirée au premier passage où stress est revenu à 0 ; le front ne devient jamais cuirasse ; le chantier n\'est pas vidé par le retrait', () => sansMorsure(() => {
  const { monde, a, b } = sceneFront();
  const passages = espionner(monde, a.cs), M0 = matieres(monde);
  const e = etapeNommee(monde, 'tissusPassifs'), f = e.fonction, chantiers = [];
  e.fonction = m => { const av = a.cs.map(i => m.chantier[1][i]); f(m); chantiers.push({ tic: m.tic, av, ap: a.cs.map(i => m.chantier[1][i]) }); };
  for (let t = 0; t < 200; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `tic ${monde.tic}`); }
  assert.ok(a.cs.every(i => monde.typeCible[i] === CUIRASSE && monde.typeTissu[i] !== CUIRASSE), `au tic 200, la demande de cuirasse attend son P (le front est gaine : les veines de ce petit corps passent D = 25) : ${a.cs.map(i => [monde.typeTissu[i], monde.typeCible[i]])}`);
  for (const i of [...b.cs].reverse()) if (monde.proprio[i] === b.org.id) mourir(monde, b.org, i);
  const M1 = matieres(monde);
  for (let t = 0; t < 400; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M1, `après séparation, tic ${monde.tic}`);
    for (const i of a.cs) assert.ok(monde.typeTissu[i] !== CUIRASSE, `tic ${monde.tic} : le front séparé ne devient pas cuirasse`);
  }
  // le contact du tic 201 remet stress à 0 ; le passage du tic 209 retire la demande, sans toucher au chantier
  const p209 = passages.find(p => p.tic === 209), c209 = chantiers.find(c => c.tic === 209);
  assert.ok(p209.avant.every(c => c.cible === CUIRASSE), 'la demande est là avant le passage du tic 209');
  assert.ok(p209.apres.every(c => c.cible !== CUIRASSE && c.type !== CUIRASSE), `retirée au passage du tic 209 : ${p209.apres.map(c => [c.type, c.cible])}`);
  c209.av.forEach((v, r) => assert.ok(v > 0 && c209.ap[r] === v, `cellule ${r} : le P versé reste au chantier (${v} → ${c209.ap[r]})`));
}));

test('J3-04, décision 73 (c) : au passage, les demandes de cuirasse et de grenier dont q < 1 sont retirées, celle dont q ≥ 1 reste ; une demande d\'organe (vocation) n\'est jamais retirée', () => {
  const { monde, a } = sceneBande();
  const [c0, c1, c2, c3, c4] = a.cs;
  for (const i of a.cs) { monde.chantier[1][i] = 0; monde.usage[i] = 0.2; }
  monde.typeCible[c0] = CUIRASSE; monde.stress[c0] = 0;           // q = 0 : retirée
  monde.typeCible[c1] = CUIRASSE; monde.stress[c1] = 180;         // q = 1 : reste (rien pour payer)
  monde.typeCible[c2] = ORGANE; monde.stress[c2] = 0;             // vocation : reste
  monde.typeCible[c3] = GRENIER; monde.grenierT[c3] = 0;          // usage au-dessus de use0 : q = 0, retirée
  monde.typeCible[c4] = ORGANE;                                   // vocation : reste
  const M0 = matieres(monde);
  monde.tic = 9;
  TISSU.tissusPassifs(monde);
  assert.deepEqual([c0, c1, c2, c3, c4].map(i => monde.typeCible[i]), [AUCUNE, CUIRASSE, ORGANE, AUCUNE, ORGANE]);
  assert.deepEqual([c0, c1, c2, c3, c4].map(i => monde.typeTissu[i]), [ORDINAIRE, ORDINAIRE, ORDINAIRE, ORDINAIRE, ORDINAIRE]);
  memeMatiere(monde, M0, 'retrait');
});

// Refonte du montage par la décision 73 (e) du J3 (le grenier lit l'usage hors absorption). Forme d'avant (6947dd6,
// 2239e9d) : l'étape d'essai écrivait usage = u. L'usage lu par le grenier est désormais l'usage moins la part de
// l'absorption du tic (monde.travail.absorbe, remplie par le transport) : l'étape tient cet usage-là à u (usage = u +
// absorbe), pour que les essais du point 3 tiennent ce que la règle lit ; sans tableau absorbe, l'étape d'avant.
const usageTenu = (m, i, u) => u + (m.travail.absorbe ? m.travail.absorbe[i] : 0);

// Décision 73 (h) du J3 (contre-c1b-b.md, n1) : la mutation qui, au contact, divise sansContact par 2 au lieu de le
// remettre à 0 passait l'essai d'au-dessus, dont le contact repris dure 200 tics (20 pas) : le compteur y retombait à 0.
// Ici le contact n'est repris qu'un seul pas (10 tics, un seul tic ≡ 1) après 280 tics sans contact : sansContact doit
// revenir à 0, et la cuirasse rester jusqu'à 300 tics sans contact comptés depuis la nouvelle coupure.
test('J3-04, point 2 : un contact repris un seul pas (10 tics) après 280 tics sans contact remet sansContact à 0 ; la cuirasse reste 290 tics après la nouvelle coupure et revient à l\'ordinaire après 300', () => sansMorsure(() => {
  const { monde, a, b } = sceneFront();
  const M0 = matieres(monde), joue = (n, quoi, f) => {
    for (let t = 0; t < n; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `${quoi}, tic ${monde.tic}`); if (f) f(); }
  };
  let t = 0;
  while (!a.cs.every(i => monde.typeTissu[i] === CUIRASSE) && t++ < 600) joue(1, 'contact');
  assert.ok(a.cs.every(i => monde.typeTissu[i] === CUIRASSE), 'le front devient cuirasse');
  // l'avancée jusqu'à un tic ≡ 2 (juste après un contact) pour des fenêtres de pas entiers
  while (monde.tic % 10 !== 2) joue(1, 'contact');
  const souche = b.org.etatJ2.souche;
  const cuirasse = quoi => () => { for (const i of a.cs) assert.equal(monde.typeTissu[i], CUIRASSE, `${quoi}, tic ${monde.tic} : le front reste cuirasse`); };
  b.org.etatJ2.souche = a.org.etatJ2.souche;
  joue(280, 'contact coupé', cuirasse('contact coupé'));
  for (const i of a.cs) assert.equal(monde.sansContact[i], 280, '280 tics sans contact (28 pas)');
  b.org.etatJ2.souche = souche;
  joue(10, 'contact repris un pas', cuirasse('contact repris un pas'));
  for (const i of a.cs) assert.deepEqual([monde.sansContact[i], monde.stress[i]], [0, 10], 'un seul pas de contact : sansContact remis à 0, stress à 10');
  b.org.etatJ2.souche = a.org.etatJ2.souche;
  joue(290, 'contact coupé de nouveau', cuirasse('contact coupé de nouveau'));
  for (const i of a.cs) assert.equal(monde.sansContact[i], 290);
  // le retour : au premier passage qui suit 300 tics sans contact
  let retour = -1;
  for (let n = 0; n < 30 && retour < 0; n++) { joue(1, 'retour'); if (a.cs.every(i => monde.typeTissu[i] !== CUIRASSE)) retour = monde.tic - 1; }
  assert.ok(retour > 0, 'la cuirasse revient à l\'ordinaire');
  for (const i of a.cs) assert.ok(monde.sansContact[i] >= 300, `retour après 300 tics sans contact (${monde.sansContact[i]})`);
}));

// Ajouté après le code de la décision 73 (c) (mutation de la tâche C1c qui survivait : le retrait suivi d'un « continue »).
// Choix de la tâche C1c (au directeur) : la cellule dont la demande est retirée est sans demande, et elle est évaluée au
// même passage, comme toute cellule sans demande.
test('J3-04, décision 73 (c) : une cellule dont la demande de cuirasse est retirée (stress revenu à 0) et qui remplit la condition du grenier devient grenier au même passage', () => {
  const { monde, a } = sceneBande();
  for (const i of a.cs) { monde.grenierT[i] = 600; monde.usage[i] = 0.02; }
  const i = a.cs[3];
  monde.typeCible[i] = CUIRASSE; monde.stress[i] = 0;
  monde.tic = 9;
  TISSU.tissusPassifs(monde);
  assert.deepEqual([monde.typeTissu[i], monde.typeCible[i]], [GRENIER, AUCUNE], 'retirée, puis grenier au même passage');
});

// ---- la bande du grenier : 8 cellules en ligne, y = 2, x de 2 à 9, sur des gisements de S et de P ----
function sceneBande() {
  const A = [];
  for (let x = 2; x <= 9; x++) A.push([x, 2]);
  const monde = mondeClos(12, 5, A);
  gisements(monde, A);
  const a = corps(monde, 'bande', A);
  champsNeufs(monde);
  return { monde, a };
}

test('J3-04, point 3 : une bande de 8 cellules nourrie, d\'usage tenu sous use0, devient grenier au passage du tic 599 (600 tics), pas avant ; sa capacité de réserve double ; elle redevient ordinaire quand l\'usage passe useH', () => {
  const { monde, a } = sceneBande();
  // la bande inutilisée : ni flux ni veine (Qm = 0, D = 1 sur ses arêtes, après l'étape des veines) ; son usage tenu
  // après l'étape du tissu (le tissu lit l'usage vrai)
  const tenu = { u: 0.02 };
  apres(monde, 'veines', 'veineTenue', m => {
    for (const i of a.cs) for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === a.org.id) { const e = arete(m, i, d); m.D[e] = 1; m.Qm[0][e] = 0; m.Qm[1][e] = 0; }
  });
  apres(monde, 'tissu', 'usageTenu', m => { for (const i of a.cs) m.usage[i] = usageTenu(m, i, tenu.u); });
  const passages = espionner(monde, a.cs), M0 = matieres(monde);
  assert.equal(typeof TRANSPORT.capaciteReserve, 'function', 'transport.js doit exporter capaciteReserve(monde, k, i)');
  const cap0 = a.cs.map(i => TRANSPORT.capaciteReserve(monde, 1, i) / monde.m[i]);
  for (let t = 0; t < 600; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `tic ${t + 1}`); }
  const premier = passages.find(p => p.apres.some(c => c.type === GRENIER || c.cible === GRENIER));
  assert.ok(premier, 'un grenier');
  assert.equal(premier.tic, 599, 'au passage qui suit 600 tics d\'usage sous use0');
  assert.ok(premier.apres.every(c => c.type === GRENIER && c.cible === AUCUNE), 'les 8 cellules, au passage même (changement gratuit)');
  a.cs.forEach((i, r) => assert.ok(proche(TRANSPORT.capaciteReserve(monde, 1, i) / monde.m[i], 2 * cap0[r]), `cellule ${r} : capacité de réserve doublée`));
  // le retour : l'usage repasse au-dessus de useH (0,1)
  tenu.u = 0.2;
  for (let t = 0; t < 10; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `retour, tic ${monde.tic}`); }
  assert.ok(a.cs.every(i => monde.typeTissu[i] === ORDINAIRE), 'redevenue ordinaire au passage du tic 609');
  assert.equal(passages.at(-1).tic, 609);
});

// Ajouté après la contre-épreuve de C1b (docs/v2/j3/contre-c1b.md, m2) : la mutation qui oublie de remettre grenierT à 0
// quand l'usage repasse use0 passait tous les essais, faute d'un usage interrompu. Un usage tenu sous use0 400 tics,
// interrompu un passage par un usage entre use0 et useH (0,07 : ni grenier, ni retour), repart de 0 : le grenier vient
// au passage du tic 1009 (60 passages de 419 à 1009), non au passage du tic 609 (400 + 200).
test('J3-04, point 3 : un usage sous use0 interrompu par un passage au-dessus repart de 0 (600 tics continus)', () => {
  const { monde, a } = sceneBande();
  const tenu = { u: 0.02 };
  apres(monde, 'veines', 'veineTenue', m => {
    for (const i of a.cs) for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === a.org.id) { const e = arete(m, i, d); m.D[e] = 1; m.Qm[0][e] = 0; m.Qm[1][e] = 0; }
  });
  apres(monde, 'tissu', 'usageTenu', m => { for (const i of a.cs) m.usage[i] = usageTenu(m, i, tenu.u); });
  const passages = espionner(monde, a.cs), M0 = matieres(monde);
  for (let t = 0; t < 1010; t++) {
    tenu.u = t >= 400 && t < 410 ? 0.07 : 0.02;
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${monde.tic}`);
    if (monde.tic === 400) for (const i of a.cs) assert.equal(monde.grenierT[i], 400, '40 passages sous use0');
    if (monde.tic === 410) for (const i of a.cs) assert.equal(monde.grenierT[i], 0, 'remis à 0 au passage du tic 409 (usage 0,07 ≥ use0)');
  }
  const premier = passages.find(p => p.apres.some(c => c.type === GRENIER || c.cible === GRENIER));
  assert.ok(premier, 'un grenier');
  assert.equal(premier.tic, 1009, 'au passage qui suit 600 tics continus d\'usage sous use0, comptés depuis l\'interruption');
  assert.ok(premier.apres.every(c => c.type === GRENIER && c.cible === AUCUNE), 'les 8 cellules, au passage même');
});

// Décision 73 (e) du J3 (§ 0.11 ; lot-c1.md § 10.6, point 6) : le grenier lit l'usage hors absorption. Avant elle, une
// cellule nourrie sur son gisement avait un usage porté au-dessus de use0 par sa propre absorption, et aucun grenier ne
// venait sans tenir l'usage (mesures : aucun dans la bande nourrie ni dans le disque nourri ci-dessous, en 3 000 tics).
test('J3-04, décision 73 (e) : la bande sur ses gisements, veines tenues (D = 1, Qm = 0) mais usage non tenu, devient grenier au passage du tic 599 : sa propre absorption ne compte pas dans l\'usage du grenier', () => {
  const { monde, a } = sceneBande();
  apres(monde, 'veines', 'veineTenue', m => {
    for (const i of a.cs) for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === a.org.id) { const e = arete(m, i, d); m.D[e] = 1; m.Qm[0][e] = 0; m.Qm[1][e] = 0; }
  });
  const passages = espionner(monde, a.cs), M0 = matieres(monde);
  for (let t = 0; t < 700; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `tic ${monde.tic}`); }
  const premier = passages.find(p => p.apres.some(c => c.type === GRENIER || c.cible === GRENIER));
  assert.ok(premier, 'un grenier');
  assert.equal(premier.tic, 599, 'au passage qui suit 600 tics d\'usage hors absorption sous use0');
  assert.ok(premier.apres.filter(c => c.type === GRENIER).length >= 4, `au moins la moitié de la bande : ${premier.apres.map(c => c.type)}`);
});

// Ajoutés après le code de la décision 73 (e) (mutations de la tâche C1c qui survivaient : le retour du grenier sur
// l'usage lu ; le tableau absorbe jamais remis à 0 ; absorbe sans le poids du flux).
test('J3-04, décision 73 (e) : la bande devenue grenier sur ses gisements, veines tenues, le reste 300 tics : son retour lit aussi l\'usage hors absorption (l\'usage lu, absorption comprise, passe useH)', () => {
  const { monde, a } = sceneBande();
  apres(monde, 'veines', 'veineTenue', m => {
    for (const i of a.cs) for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === a.org.id) { const e = arete(m, i, d); m.D[e] = 1; m.Qm[0][e] = 0; m.Qm[1][e] = 0; }
  });
  const M0 = matieres(monde);
  for (let t = 0; t < 600; t++) { avancer(monde); monde.evenements.length = 0; }
  const greniers = a.cs.filter(i => monde.typeTissu[i] === GRENIER);
  assert.ok(greniers.length >= 4, `des greniers au tic 600 : ${a.cs.map(i => monde.typeTissu[i])}`);
  let luAuDessus = false;
  for (let t = 0; t < 300; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${monde.tic}`);
    for (const i of greniers) { assert.equal(monde.typeTissu[i], GRENIER, `tic ${monde.tic} : le grenier reste`); if (monde.usage[i] > 0.1) luAuDessus = true; }
  }
  assert.ok(luAuDessus, 'l\'usage lu, absorption comprise, passe useH pendant ces 300 tics');
});

test('J3-04, décision 73 (e) : à chaque tic, le tableau de travail absorbe vaut, pour chaque cellule, Σk poidsFlux[k] × absorbé[k] / dt (l\'absorbé lu sur la baisse du sol), sous des poids du flux différents (1 ; 0,5)', () => {
  const A = [];
  for (let x = 2; x <= 9; x++) A.push([x, 2]);
  const monde = mondeClos(12, 5, A);
  gisements(monde, A);
  const org = creerCorps(monde, { nom: 'bande', joueur: true, surcharges: { gExploratrice: 0, perte: [0, 0], poidsFlux: [1, 0.5] } });
  const cs = A.map(([x, y]) => y * monde.L + x);
  for (const i of cs) { assert.ok(naitre(monde, org, i, 1)); monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  assert.deepEqual(Array.from(org.P.poidsFlux), [1, 0.5]);
  let vu = 0;
  for (let t = 0; t < 60; t++) {
    const avant = monde.reserve.map(r => Float64Array.from(r));
    avancer(monde); monde.evenements.length = 0;
    assert.ok(monde.travail.absorbe instanceof Float64Array, 'monde.travail.absorbe');
    for (const i of cs) {
      let att = 0;
      for (let k = 0; k < 2; k++) att += org.P.poidsFlux[k] * (avant[k][i] - monde.reserve[k][i]) / monde.dt;
      assert.ok(Math.abs(monde.travail.absorbe[i] - att) <= 1e-9 * Math.max(1, att), `tic ${monde.tic}, cellule ${i} : absorbe ${monde.travail.absorbe[i]} contre ${att}`);
      if (att > 0) vu++;
    }
  }
  assert.ok(vu > 0, 'de l\'absorption');
});

test('J3-04, décision 73 (e) : un grenier vient dans un corps nourri sans montage (un disque de rayon 5 sur un gisement de S et de P de rayon 2, 3 000 tics) ; matière exacte par k à chaque tic', () => {
  const W = 30, H = 30, A = [[15, 15]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 15) ** 2 + (y - 15) ** 2 <= 25 && !(x === 15 && y === 15)) A.push([x, y]);
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const a = corps(monde, 'disque', A);
  for (let k = 0; k < 2; k++) poserGisement(monde, { k, x: 15, y: 15, rayon: 2, quantite: 200, richesse: 1.5, odorat: 0 });
  const M0 = matieres(monde);
  let premier = -1;
  for (let t = 0; t < 3000 && premier < 0; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${monde.tic}`);
    for (let r = 0; r < a.org.n; r++) if (monde.typeTissu[a.org.liste[r]] === GRENIER) premier = monde.tic - 1;
  }
  assert.ok(premier > 0, 'un grenier vient');
});

test('J3-04, point 3 : la distance au gisement (6 cellules au plus, Chebyshev) est lue au passage', () => {
  // la bande sans gisement sous elle ; un gisement en (15, 5) : la cellule x = 9 est à 6 (max(6, 3)), x = 8 à 7
  const A = [];
  for (let x = 2; x <= 9; x++) A.push([x, 2]);
  const monde = mondeClos(18, 8, [...A, [15, 5]]);
  gisements(monde, [[15, 5]]);
  const a = corps(monde, 'bande', A);
  champsNeufs(monde);
  assert.equal(typeof TISSU.tissusPassifs, 'function', 'tissu.js doit exporter tissusPassifs(monde)');
  for (const i of a.cs) { monde.grenierT[i] = 600; monde.usage[i] = 0.02; }
  monde.tic = 9;
  TISSU.tissusPassifs(monde);
  assert.deepEqual(a.cs.map(i => monde.typeTissu[i]), [0, 0, 0, 0, 0, 0, 0, GRENIER], 'seule x = 9 est à 6 cellules du gisement');
});

test('J3-04, point 4 : une plaque dont les arêtes ont D > 25 devient gaine au premier passage', () => {
  const A = [];
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) A.push([x, y]);
  const monde = mondeClos(7, 7, A);
  gisements(monde, A);
  const a = corps(monde, 'plaque', A);
  champsNeufs(monde);
  apres(monde, 'veines', 'veineTenue', m => {
    for (const i of a.cs) for (let d = 0; d < 8; d++) if (m.proprio[i + m.voisin[d]] === a.org.id) m.D[arete(m, i, d)] = 30;
  });
  const passages = espionner(monde, a.cs), M0 = matieres(monde);
  for (let t = 0; t < 10; t++) { avancer(monde); monde.evenements.length = 0; memeMatiere(monde, M0, `tic ${t + 1}`); }
  assert.equal(passages.length, 1);
  assert.ok(passages[0].apres.every(c => c.type === GAINE && c.cible === AUCUNE), `gaine au passage du tic 9 : ${passages[0].apres.map(c => c.type)}`);
});

// (renommé par la décision 76 (d) du J3 : le seuil est Q ≥ 0,2 depuis la décision 73 (b). Titre d'avant : « J3-04, point
// 5 : une cellule seule au contact, entourée de voisines à q = 0, ne devient pas cuirasse (inhibition latérale, Q ≥ 0,5) ».)
test('J3-04, point 5 : une cellule seule au contact, entourée de voisines à q = 0, ne devient pas cuirasse (inhibition latérale, Q ≥ 0,2, décision 73 b)', () => sansMorsure(() => {
  // corps 1 : un bloc 3 × 3 (x de 2 à 4, y de 2 à 4) et une avancée en (5, 3) ; rivale en colonne x = 6, y de 2 à 4 :
  // seule l'avancée la touche ; ses trois voisines du corps 1 n'ont aucun contact (q = 0)
  const A = [[5, 3]], B = [];
  for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) A.push([x, y]);
  for (let y = 2; y <= 4; y++) B.push([6, y]);
  const monde = mondeClos(9, 7, [...A, ...B]);
  gisements(monde, [...A, ...B]);
  const a = corps(monde, 'bloc', A), b = corps(monde, 'rivale', B, { joueur: false, souche: 3 });
  champsNeufs(monde);
  const avancee = a.cs[0], M0 = matieres(monde);
  espionner(monde, a.cs);
  for (let t = 0; t < 400; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    assert.ok(monde.typeCible[avancee] !== CUIRASSE && monde.typeTissu[avancee] !== CUIRASSE, `tic ${monde.tic} : l'avancée ne devient pas cuirasse`);
  }
  assert.ok(monde.stress[avancee] >= 180, `l'avancée remplit la condition seule (stress ${monde.stress[avancee]})`);
  for (const i of a.cs.slice(1)) assert.equal(monde.stress[i], 0, 'ses voisines n\'ont aucun contact');
  assert.ok(b.cs.every(i => monde.proprio[i] === b.org.id));
}));

// Décision 73 (b) du J3 : le seuil Q ≥ 0,2 borné par en dessous (le front adossé de l'essai des points 1 et 2 le borne par
// au-dessus : Q = 0,2167 à ses bouts). Deux avancées l'une sur l'autre, (5, 3) et (5, 4), au contact d'une rivale ; le bloc
// 3 × 5 derrière elles n'a aucun contact. Chacune a quatre voisines du corps, dont une seule (l'autre avancée) à q = 1 :
// Q = 0,65 × 1/4 + 0,35 × 0 = 0,1625, sous 0,2 ; aucune ne devient cuirasse.
test('J3-04, point 5 (décision 73 b) : deux avancées au contact, chacune avec une seule voisine au contact parmi quatre (Q = 0,1625 < 0,2), ne deviennent pas cuirasse', () => sansMorsure(() => {
  const A = [[5, 3], [5, 4]], B = [];
  for (let y = 1; y <= 5; y++) for (let x = 2; x <= 4; x++) A.push([x, y]);
  for (let y = 2; y <= 5; y++) B.push([6, y]);
  const monde = mondeClos(9, 8, [...A, ...B]);
  gisements(monde, [...A, ...B]);
  const a = corps(monde, 'bloc', A), b = corps(monde, 'rivale', B, { joueur: false, souche: 3 });
  champsNeufs(monde);
  const av = a.cs.slice(0, 2), M0 = matieres(monde);
  espionner(monde, a.cs);
  for (let t = 0; t < 400; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    for (const i of av) assert.ok(monde.typeCible[i] !== CUIRASSE && monde.typeTissu[i] !== CUIRASSE, `tic ${monde.tic} : l'avancée ${i} ne devient pas cuirasse`);
  }
  for (const i of av) assert.ok(monde.stress[i] >= 180, `l'avancée ${i} remplit la condition (stress ${monde.stress[i]})`);
  for (const i of a.cs.slice(2)) assert.equal(monde.stress[i], 0, 'le bloc n\'a aucun contact');
  assert.ok(b.cs.every(i => monde.proprio[i] === b.org.id));
}));

test('J3-04, point 6 : une cellule organe au front ne devient pas cuirasse ; ses voisines du front le deviennent', () => sansMorsure(() => {
  const { monde, a } = sceneFront();
  const org3 = a.cs[2];
  assert.ok(TISSU.poserTypeTissu(monde, org3, ORGANE));
  const M0 = matieres(monde);
  espionner(monde, a.cs);
  for (let t = 0; t < 600; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${t + 1}`);
    assert.ok(monde.typeTissu[org3] === ORGANE && monde.typeCible[org3] === AUCUNE, `tic ${monde.tic} : l'organe reste organe, sans demande`);
  }
  assert.ok(monde.stress[org3] >= 180, 'l\'organe est au contact');
  assert.ok(a.cs.filter(i => i !== org3).every(i => monde.typeTissu[i] === CUIRASSE), `les autres : ${a.cs.map(i => monde.typeTissu[i])}`);
}));

test('J3-04, point 3 : le transport lit la capacité de réserve doublée du grenier (une bande grenier remplit sa réserve plus vite que la même bande ordinaire)', () => {
  const gain = grenier => {
    const { monde, a } = sceneBande();
    for (const i of a.cs) { if (grenier) assert.ok(TISSU.poserTypeTissu(monde, i, GRENIER)); monde.provision[0][i] = 0; monde.provision[1][i] = 0; }
    avancer(monde);
    return a.cs.map(i => monde.provision[0][i]);
  };
  const o = gain(false), g = gain(true);
  o.forEach((v, r) => assert.ok(g[r] > v, `cellule ${r} : réserve de S après un tic, grenier ${g[r]} contre ordinaire ${v}`));
});

// ---- décision 80 du J3 (tâche C1e) : la gaine à D > max(25 ; Dmax/4), sans la condition |Qm| (candidat (i) de la
// décision 77, adopté par règle fixe après le jugement (1') ci-dessous) ; Dmax est la plus grande conductance des arêtes
// internes de l'organisme au passage, lue par organisme. Forme d'avant (lot C1b) : |Qm[S]| > 0,1 ou D > 25.
// Des plaques 3 × 3 closes de murs, posées côte à côte (x de 2 à 4, puis de 7 à 9 pour une seconde), chacune d'un
// organisme ; les conductances des arêtes internes tenues à la main, puis un passage de tissusPassifs (tic 9).
function plaques(n) {
  const P = [];
  for (let p = 0; p < n; p++) { const A = []; for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) A.push([x + 5 * p, y]); P.push(A); }
  const monde = mondeClos(5 * n + 2, 7, P.flat());
  const os = P.map((A, p) => corps(monde, `plaque${p}`, A, { joueur: p === 0 }));
  champsNeufs(monde);
  return { monde, os };
}
// D(i, j) sur chaque arête interne de l'organisme o (les deux sens) ; qm(i, j), s'il est donné, met Qm[S] de même
function tenirAretes(monde, o, D, qm = null) {
  for (const i of o.cs) for (let d = 0; d < 8; d++) {
    const j = i + monde.voisin[d];
    if (monde.proprio[j] !== o.org.id) continue;
    const e = arete(monde, i, d);
    monde.D[e] = D(i, j);
    if (qm) monde.Qm[0][e] = qm(i, j);
  }
}
const lArete = (a, b) => (i, j) => (i === a && j === b) || (i === b && j === a);
const gainesDe = (monde, o) => o.cs.filter(i => monde.typeTissu[i] === GAINE);
function passage(monde) { monde.tic = 9; TISSU.tissusPassifs(monde); }

test('J3-04, décision 80 : |Qm[S]| > 0,1 ne fait plus gaine : une plaque aux arêtes à D = 1 et |Qm[S]| = 0,5 (des deux signes) ne devient pas gaine au passage', () => {
  const { monde, os: [a] } = plaques(1);
  tenirAretes(monde, a, () => 1, (i, j) => (i < j ? 0.5 : -0.5));
  passage(monde);
  assert.deepEqual(gainesDe(monde, a), [], `types ${a.cs.map(i => monde.typeTissu[i])}`);
});

test('J3-04, décision 80 : le seuil est relatif au calibre du corps : une plaque dont une arête a D = 200 et les autres D = 30 n\'a de gaine qu\'aux deux bouts de l\'arête à 200 (seuil max(25 ; 200/4) = 50)', () => {
  const { monde, os: [a] } = plaques(1);
  const [c0, c1] = a.cs, auBout = lArete(c0, c1);
  tenirAretes(monde, a, (i, j) => (auBout(i, j) ? 200 : 30));
  passage(monde);
  assert.deepEqual(gainesDe(monde, a), [c0, c1], `types ${a.cs.map(i => monde.typeTissu[i])}`);
});

test('J3-04, décision 80 : le plancher de 25 reste : une plaque aux conductances égales (D = 1 partout, Dmax/4 = 0,25) ne devient pas gaine ; à D = 30 partout, elle le devient entière', () => {
  for (const [D, attendu] of [[1, 0], [30, 9]]) {
    const { monde, os: [a] } = plaques(1);
    tenirAretes(monde, a, () => D);
    passage(monde);
    assert.equal(gainesDe(monde, a).length, attendu, `D = ${D} : types ${a.cs.map(i => monde.typeTissu[i])}`);
  }
});

test('J3-04, décision 80 : Dmax se lit par organisme : deux plaques au même passage, l\'une à D = 200, l\'autre à D = 22 sauf une arête à 40, ont 9 et 2 gaines (seuils 50 et 25)', () => {
  const { monde, os: [a, b] } = plaques(2);
  const [c0, c1] = b.cs, auBout = lArete(c0, c1);
  tenirAretes(monde, a, () => 200);
  tenirAretes(monde, b, (i, j) => (auBout(i, j) ? 40 : 22));
  passage(monde);
  assert.equal(gainesDe(monde, a).length, 9);
  assert.deepEqual(gainesDe(monde, b), [c0, c1]);
  // et dans l'autre ordre des organismes (la petite plaque d'abord), le même compte
  const s = plaques(2), [p, q] = s.os, [d0, d1] = p.cs;
  tenirAretes(s.monde, p, (i, j) => (lArete(d0, d1)(i, j) ? 40 : 22));
  tenirAretes(s.monde, q, () => 200);
  passage(s.monde);
  assert.deepEqual([gainesDe(s.monde, p), gainesDe(s.monde, q).length], [[d0, d1], 9]);
});

test('J3-04, décision 80 : une gaine revient à l\'ordinaire au passage quand plus aucune de ses arêtes ne passe max(25 ; Dmax/4) (une plaque gaine entière, une arête montée à 200, les autres à 30)', () => {
  const { monde, os: [a] } = plaques(1);
  for (const i of a.cs) assert.ok(TISSU.poserTypeTissu(monde, i, GAINE));
  const [c0, c1] = a.cs, auBout = lArete(c0, c1);
  tenirAretes(monde, a, (i, j) => (auBout(i, j) ? 200 : 30));
  passage(monde);
  assert.deepEqual(a.cs.map(i => monde.typeTissu[i]), [GAINE, GAINE, ORDINAIRE, ORDINAIRE, ORDINAIRE, ORDINAIRE, ORDINAIRE, ORDINAIRE, ORDINAIRE]);
});

// Le jugement (1') de la décision 80 : un petit corps nourri à deux dimensions, sans montage (aucune étape d'essai) :
// un disque de rayon 3 (29 cellules) centré en (15, 15), dans un monde de 30 × 30 sans murs, sur un gisement de S et de
// P de rayon 1 (5 cellules, 200 par cellule, richesse 1,5), cœur au centre. Au plus la moitié des cellules vivantes du
// corps sont gaines aux tics 599, 899 et 1 199 (mesuré à la tâche C1e : 5 sur 21 aux trois tics, sous la règle de C1b
// comme sous celle-ci ; lot-c1.md § 14). Matière exacte par k à chaque tic.
test('J3-04, décision 80 (jugement 1\') : un disque de rayon 3 sur un gisement de rayon 1, nourri 1 200 tics sans montage, a au plus la moitié de ses cellules gaines aux tics 599, 899 et 1 199 ; matière exacte par k à chaque tic', () => {
  const W = 30, H = 30, A = [[15, 15]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 15) ** 2 + (y - 15) ** 2 <= 9 && !(x === 15 && y === 15)) A.push([x, y]);
  assert.equal(A.length, 29);
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const a = corps(monde, 'disque3', A);
  for (let k = 0; k < 2; k++) poserGisement(monde, { k, x: 15, y: 15, rayon: 1, quantite: 200, richesse: 1.5, odorat: 0 });
  const M0 = matieres(monde), vus = [];
  for (let t = 0; t < 1200; t++) {
    avancer(monde); monde.evenements.length = 0;
    memeMatiere(monde, M0, `tic ${monde.tic}`);
    if ([599, 899, 1199].includes(monde.tic - 1)) {
      const n = a.org.n;
      let g = 0;
      for (let r = 0; r < n; r++) g += monde.typeTissu[a.org.liste[r]] === GAINE;
      vus.push(`${monde.tic - 1} : ${g}/${n}`);
      assert.ok(n > 0 && 2 * g <= n, `tic ${monde.tic - 1} : ${g} gaines sur ${n} cellules`);
    }
  }
  assert.equal(vus.length, 3, vus.join(' ; '));
});

// (ajouté après le code de la décision 80, écart déclaré à lot-c1.md § 14 : la mutation « Dmax/2 au lieu de Dmax/4 »
// survivait aux six essais ci-dessus, dont aucune arête ne tombait entre Dmax/4 et Dmax/2)
test('J3-04, décision 80 : le seuil relatif est Dmax/4, non Dmax/2 : une plaque à une arête de 200, une de 60 (entre 50 et 100) et les autres à 30 a ses gaines aux bouts des arêtes à 200 et à 60, pas ailleurs', () => {
  const { monde, os: [a] } = plaques(1);
  const [c0, c1, , , , , c6, c7] = a.cs, a200 = lArete(c0, c1), a60 = lArete(c6, c7);
  tenirAretes(monde, a, (i, j) => (a200(i, j) ? 200 : a60(i, j) ? 60 : 30));
  passage(monde);
  assert.deepEqual(gainesDe(monde, a), [c0, c1, c6, c7], `types ${a.cs.map(i => monde.typeTissu[i])}`);
});

// ---- restes de C1e (décision 84 a du J3 ; mineurs m1, m2 et m3 de docs/v2/j3/contre-c1e.md) : aucune règle ne change ;
// trois essais qui gardent la lettre de la décision 80. Chacun est vu échouer sous la mutation de la contre-épreuve qu'il
// vise (copie jetable ; tools/sondes/mutations-e1.mjs, mutations C1m1, C1m2, C1m3).
test('J3-04, décision 84 (a), m1 de contre-c1e : Dmax se lit sur l\'organisme entier avant le seuil : une plaque dont l\'arête forte (D = 200) est entre les deux dernières cellules de la liste, les autres à 30, n\'a de gaine qu\'aux deux bouts de cette arête', () => {
  // (mutation d'ordre : chaque cellule divisée au fil de la liste par le seuil du Dmax vu jusqu'à elle ; les cellules
  // d'avant la paire forte, lues sous un Dmax de 30, seraient gaines à 30/25)
  const { monde, os: [a] } = plaques(1);
  const n = a.cs.length, cA = a.org.liste[n - 2], cB = a.org.liste[n - 1], fort = lArete(cA, cB);
  assert.ok(monde.voisin.some(v => cA + v === cB), 'les deux dernières cellules de la liste sont voisines');
  tenirAretes(monde, a, (i, j) => (fort(i, j) ? 200 : 30));
  passage(monde);
  assert.deepEqual(gainesDe(monde, a).sort((x, y) => x - y), [cA, cB].sort((x, y) => x - y), `types ${a.cs.map(i => monde.typeTissu[i])}`);
});

test('J3-04, décision 84 (a), m2 de contre-c1e : l\'inégalité est stricte, D > max(25 ; Dmax/4) : une plaque à D = 25 exactement partout (q = 1) ne devient pas gaine', () => {
  const { monde, os: [a] } = plaques(1);
  tenirAretes(monde, a, () => 25);
  passage(monde);
  assert.deepEqual(gainesDe(monde, a), [], `types ${a.cs.map(i => monde.typeTissu[i])}`);
  assert.ok(a.cs.every(i => monde.travail.qGaine[i] === 1), 'q = 1 exactement, au seuil');
});

test('J3-04, décision 84 (a), m3 de contre-c1e : l\'indicateur de la gaine repart de 0 à chaque passage : deux passages sur la même plaque, le second sous 1, aucune gaine restante et q = D/25 recalculé', () => {
  // premier passage, D = 200 partout : la plaque entière devient gaine (q = 200/50 = 4) ; second passage, les arêtes à
  // 0,5 : q = 0,5/25 = 0,02 pour chaque cellule (une mutation qui partirait du q du passage d'avant garderait 4/25), et
  // plus aucune gaine
  const { monde, os: [a] } = plaques(1);
  tenirAretes(monde, a, () => 200);
  passage(monde);
  assert.equal(gainesDe(monde, a).length, 9, 'premier passage : la plaque entière');
  assert.ok(a.cs.every(i => monde.travail.qGaine[i] === 4), 'premier passage : q = 4');
  tenirAretes(monde, a, () => 0.5);
  passage(monde);
  assert.deepEqual(gainesDe(monde, a), [], `second passage : types ${a.cs.map(i => monde.typeTissu[i])}`);
  assert.deepEqual(a.cs.map(i => monde.travail.qGaine[i]), a.cs.map(() => 0.5 / 25), 'second passage : q recalculé de 0');
});
