// La trame de l'acte II, partie 1 (cahier du jalon 3, § 3.1 et partie 1 § 5.4 ; J3-19, décision 70 c : les champs 36 à 38
// écrits en une fois au lot C2) : les champs 36 (cellulesP), 37 (tissus) et 38 (retenue) aux décalages, types et largeurs
// du § 5.4 (point 1) ; leurs valeurs, écrites par republierTrame, égales à l'état (point 2) ; lues par nom par
// lecteur-trame.js (point 4 ; le point 3, le Worker, est au lot C4). À K = 1, ils existent et valent 0, ou −1 pour le
// champ 38. L'événement typeEnAttente (38) de la décision 73 (f) : champ Uint16 attenteType, publié une fois au 21e
// pouls d'attente, a1 la cellule, a2 le type visé. Le troisième seuil de J3-06 : l'aperçu de la Retenue dans la trame
// (champ 38) à la fin de chaque pouls, égal à apercuRetenue (20 graines × 3 crans, la règle de J3-06).
//
// Contre-épreuve de C2 (contre-c2.md, D1) : J3-19, 73 (f) et le troisième seuil de J3-06 manquaient au lot.
//
// Montage : la scène de la colonie (scenes.js, sceneColonie) jouée en partie (partie.js, scène « colonie », acte II,
// K = 2) ; les modules sont lus par espace de noms : un nom absent fait échouer l'essai sur sa valeur, pas au chargement.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import * as LECTEUR from '../src/interface/lecteur-trame.js';
import * as TRAME from '../src/logique/trame.js';
import * as TISSU from '../src/logique/tissu.js';
import * as R from '../src/logique/retenue.js';
import { creerMonde, avancer } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { poserGisement } from '../src/logique/sol.js';
import { placerCoeur } from '../src/logique/coeur.js';

const eveil = () => JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8'));
const f32 = Math.fround;
const MAILLES = [[2, 2], [4, 6], [104, 104], [114, 114], [120, 90], [60, 20], [32, 16], [2, 1000]];
const ORGANE = 1, CUIRASSE = 2;

// refondu à la tâche I1b du J3 (décision 82 d : le champ 38 gagne les colonnes RE_EQ_0 à RE_EQ_2, 32 × 9 Float32, 1 152 octets ; les essais de taille refondus une fois). Formes d'avant : « [38, 'retenue', 76 * N + 13812, 768, [['retenue', 'Float32', 32, 6]]] », la fin à « 76 * N +
// 14580 », les colonnes « [0, 1, 2, 3, 4, 5, 6, 32] » (RE_LARGEUR 6) ; « v.retenue.length, 192 » ; les lignes du champ 38
// lues par « subarray(6 * r, 6 * r + 6) » et comparées à six valeurs
test('J3-19 (1) : champs 36 à 38 aux décalages, types et largeurs du § 5.4 ; fin des champs de la partie 1 à 76·N + 14 580', () => {
  for (const [W, H] of MAILLES) {
    const d = F.disposition(W, H), N = W * H, nom = `${W} × ${H}`;
    assert.ok(d.champs.length >= 38, `${nom} : ${d.champs.length} champs`);
    const attendu = [
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [36, 'cellulesP', 63 * N + 13812, 12 * N, [['cellulesP', 'Float32', N, 3]]], »
      [36, 'cellulesP', 63 * N + 13820, 12 * N, [['cellulesP', 'Float32', N, 3]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [37, 'tissus', 75 * N + 13812, N, [['tissus', 'Uint8', N, 1]]], »
      [37, 'tissus', 75 * N + 13820, N, [['tissus', 'Uint8', N, 1]]],
      // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « [38, 'retenue', 76 * N + 13812, 1152, [['retenue', 'Float32', 32, 9]]], »
      [38, 'retenue', 76 * N + 13820, 1152, [['retenue', 'Float32', 32, 9]]],
    ];
    for (const [numero, nomChamp, decalage, longueur, parties] of attendu) {
      const c = d.champs[numero - 1];
      assert.equal(c.numero, numero, `${nom}, champ ${numero}`);
      assert.equal(c.nom, nomChamp, `${nom}, champ ${numero} : nom`);
      assert.equal(c.decalage, decalage, `${nom}, champ ${numero} : décalage`);
      assert.equal(c.longueur, longueur, `${nom}, champ ${numero} : octets`);
      assert.equal(c.decalage % 4, 0, `${nom}, champ ${numero} : aligné sur 4`);
      assert.deepEqual(c.parties.map(p => [p.nom, p.type, p.lignes, p.largeur]), parties, `${nom}, champ ${numero} : type, lignes × largeur`);
      for (const p of c.parties) assert.equal(d.parties[p.nom], p, `${nom}, partie ${p.nom} rangée sous son nom`);
    }
    assert.equal(d.champs[35].decalage, d.champs[34].decalage + d.champs[34].longueur, `${nom} : le champ 36 suit le champ 35`);
    // refondu au lot U1a du J3 (U1-3, décision 125 b : OB_GISEMENT et OB_ETAPE au champ 14, deux Int32 de plus, les champs 15 à 46 décalés de 8 octets ; la trame fait 78·N + 17 432 octets) ; forme d'avant : « assert.equal(d.champs[37].decalage + d.champs[37].longueur, 76 * N + 14964, `${nom} : fin des champs 36 à 38`); »
    assert.equal(d.champs[37].decalage + d.champs[37].longueur, 76 * N + 14972, `${nom} : fin des champs 36 à 38`);
    // (tâche I2 : la trame ne finit plus au champ 38 ; la ligne suivante est inchangée, elle compare deux fonctions)
    assert.equal(F.tailleTrame(W, H), d.taille);
  }
  // colonnes (§ 5.4)
  assert.deepEqual([F.CP_MT, F.CP_SAT, F.CP_STOCK, F.CP_LARGEUR], [0, 1, 2, 3]);
  assert.deepEqual([F.TI_TYPE, F.TI_ATTENTE], [7, 128], 'champ 37 : bits 0 à 2 le type, bit 7 l\'attente');
  assert.deepEqual([F.RE_CRAN, F.RE_PLAFOND, F.RE_COLONIE, F.RE_EQUILIBRE, F.RE_EPUISEMENT, F.RE_PREVU, F.RE_EQ_0, F.RE_EQ_1, F.RE_EQ_2, F.RE_LARGEUR, F.RE_LIGNES],
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 32]);
  // l'événement de la décision 73 (f) : code 38, avant lysat (39) (§ 3.2)
  assert.equal(F.EVENEMENTS.typeEnAttente, 38);
  assert.equal(F.NOMS_EVENEMENTS[38], 'typeEnAttente');
  assert.equal(F.EVENEMENTS.lysat, 39);
});

// les valeurs attendues des champs 36 à 38, recalculées ici depuis l'état
function controler(v, monde, quoi) {
  const org = monde.organismes[1], P = org.P, sK = monde.travail.sK[1];
  let joueur = 0, attentes = 0, organes = 0;
  for (let i = 0; i < monde.N; i++) {
    const j = 3 * i, c = `${quoi}, cellule ${i}`;
    if (monde.proprio[i] !== 1) {
      assert.deepEqual([v.cellulesP[j], v.cellulesP[j + 1], v.cellulesP[j + 2], v.tissus[i]], [0, 0, 0, 0], `${c} : hors du joueur`);
      continue;
    }
    joueur++;
    const stock = (P.capacite[1] * monde.m[i] + P.capaciteVeine[1] * monde.vol[i]) * monde.phi[1][i] + monde.provision[1][i];
    assert.equal(v.cellulesP[j], f32(TISSU.matiereTissu(monde, 1, i)), `${c} : mt[1]`);
    assert.equal(v.cellulesP[j + 1], f32(sK[i]), `${c} : satisfaction en P`);
    assert.equal(v.cellulesP[j + 2], f32(stock), `${c} : stock de P`);
    const attend = TISSU.typeEnAttente(monde, i);
    assert.equal(v.tissus[i], monde.typeTissu[i] | (attend ? 128 : 0), `${c} : tissus`);
    attentes += attend ? 1 : 0; organes += monde.typeTissu[i] === ORGANE ? 1 : 0;
  }
  assert.ok(joueur > 0, `${quoi} : des cellules du joueur`);
  let colonies = 0;
  for (let r = 0; r < 32; r++) {
    const n = v.gisements[7 * r], ligne = Array.from(v.retenue.subarray(9 * r, 9 * r + 9)), g = n + 1;
    if (n < 0 || !(monde.etatJ2.colonieK[g] > 0)) { assert.deepEqual(ligne, [-1, -1, -1, -1, -1, -1, -1, -1, -1], `${quoi}, ligne ${r} : sans colonie`); continue; }
    colonies++;
    let N = 0;
    for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === g) N += monde.reserve[1][i];
    // refondu au lot T3-6 (l'annonce de la Retenue est juste à 10 % près : la trame porte ce que ses cellules prendront au pouls qui vient, apercuRetenue au cran, lu de l'état au tic) ; forme d'avant :
    // « prevu = org.retenueSuivi[b + R.SU_PREVU] » et « f32(org.retenueSuivi[b + R.SU_EPUISEMENT]) », la demande du dernier pouls
    const cran = org.retenue[n], vu = R.apercuRetenue(monde, org, n, cran), prevu = vu.parPouls;
    const eq = R.equilibreColonie(monde.etatJ2.colonieK[g], monde.etatJ2.colonieTaux[g], prevu);
    // (décision 82 d) N* de chaque cran : l'équilibre de apercuRetenue à ce cran
    const eqs = [0, 1, 2].map(k => f32(R.apercuRetenue(monde, org, n, k).equilibre));
    assert.deepEqual(ligne, [cran, [2, 4, -1][cran], f32(N), f32(eq), f32(vu.epuisement), f32(prevu), ...eqs], `${quoi}, ligne ${r} : retenue`);
  }
  return { colonies, attentes, organes };
}

test('J3-19 (2) et (4) : les champs 36 à 38 écrits par republierTrame égalent l\'état et se lisent par nom (scène colonie, graines 1 à 3)', () => {
  for (let graine = 1; graine <= 3; graine++) {
    const P = PARTIE.creerPartie({ scene: 'colonie', cran: 1 }, { graine }), monde = PARTIE.mondeDe(P), lecteur = LECTEUR.creerLecteur();
    assert.equal(monde.K, 2); assert.equal(monde.etat.acte, 2);
    const cellules = monde.organismes[1].liste.slice(0, monde.organismes[1].n);
    // un organe posé (mt[1] = 0,5·m) ; une demande de cuirasse
    TISSU.poserTypeTissu(monde, cellules[3], ORGANE);
    monde.typeCible[cellules[5]] = CUIRASSE;
    const vus = { colonies: 0, attentes: 0, organes: 0 };
    for (const tic of [1, 59, 60, 300, 599, 600]) {
      while (monde.tic < tic) PARTIE.avancerPartie(P, 1);
      // une attente certaine : une demande de cuirasse sans P au chantier, posée juste avant la republication
      if (tic === 300) { monde.typeCible[cellules[7]] = CUIRASSE; monde.chantier[1][cellules[7]] = 0; }
      PARTIE.republierTrame(P);
      const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
      assert.ok(v.cellulesP instanceof Float32Array && v.tissus instanceof Uint8Array && v.retenue instanceof Float32Array, 'lecteur : champs 36 à 38 par nom');
      assert.equal(v.cellulesP.length, 3 * monde.N); assert.equal(v.tissus.length, monde.N); assert.equal(v.retenue.length, 288);
      const r = controler(v, monde, `graine ${graine}, tic ${tic}`);
      for (const k in vus) vus[k] += r[k];
      PARTIE.rendreTrame(P, t.buffer);
    }
    assert.ok(vus.colonies >= 5, `graine ${graine} : la colonie est au champ 38 (${vus.colonies} trames)`);
    assert.ok(vus.attentes >= 1 && vus.organes >= 1, `graine ${graine} : bit 7 et organe vus (${JSON.stringify(vus)})`);
  }
});

test('J3-19 : à K = 1 (Éveil), les champs 36 à 38 existent et valent 0, ou −1 pour le champ 38 (§ 5.4)', () => {
  const P = PARTIE.creerPartie(eveil()), lecteur = LECTEUR.creerLecteur();
  for (const n of [1, 120]) {
    PARTIE.avancerPartie(P, n);
    PARTIE.republierTrame(P);
    const t = PARTIE.prendreTrame(P), v = lecteur.lire(t.buffer);
    assert.ok(v.cellulesP.every(x => x === 0), 'champ 36 à 0');
    assert.ok(v.tissus.every(x => x === 0), 'champ 37 à 0');
    assert.ok(v.retenue.every(x => x === -1), 'champ 38 à −1');
    PARTIE.rendreTrame(P, t.buffer);
  }
});

// une bande de 6 cellules à K = 2, acte II, sur un gisement de S, sans aucun P : une demande d'organe n'est jamais payée
function bandeSansP() {
  const monde = creerMonde({ largeur: 12, hauteur: 6, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const org = creerCorps(monde, { nom: 'bande', joueur: true, surcharges: { gExploratrice: 0 } });
  const cs = [];
  for (let a = 0; a < 6; a++) { const i = 2 * monde.L + 3 + a; assert.ok(naitre(monde, org, i, 1)); monde.phi[0][i] = 1; cs.push(i); }
  poserGisement(monde, { k: 0, x: 5, y: 2, rayon: 3, quantite: 1e5, richesse: 1.5, odorat: 0 });
  placerCoeur(monde, org, cs[0]);
  return { monde, org, cs };
}

test('décision 73 (f) : typeEnAttente (38) publié une fois au 21e pouls d\'attente (a1 la cellule, a2 le type visé) ; attenteType (Uint16) ; bit 7 du champ 37', () => {
  const { monde, cs } = bandeSansP();
  assert.ok(monde.attenteType instanceof Uint16Array, 'champ attenteType (Uint16) déclaré');
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = TRAME.creerEcrivain(monde, [tampon]), lecteur = LECTEUR.creerLecteur();
  const i = cs[4], codes = [];
  monde.typeCible[i] = ORGANE;
  const t0 = monde.tic;
  let attente = 0;
  for (let t = 0; t < 2700; t++) {
    avancer(monde);
    const n = TRAME.ecrireTrame(E, 0), v = lecteur.lire(tampon);
    for (let a = 0; a < n; a++) if (v.evenements[4 * a] === 38) codes.push([monde.tic - 1, ...v.evenements.subarray(4 * a + 1, 4 * a + 4)]);
    TRAME.validerEvenements(E, n);
    if (monde.proprio[i] !== 1) break;
    attente++;
    assert.equal(monde.attenteType[i], attente, `tic ${monde.tic - 1} : attenteType`);
    assert.equal(v.tissus[i], 128, `tic ${monde.tic - 1} : bit 7 du champ 37, type ordinaire`);
  }
  assert.equal(monde.proprio[i], 1, 'la cellule vit');
  const ev = monde.evenements.filter(e => e.type === 'typeEnAttente');
  assert.equal(ev.length, 1, `une seule publication (${ev.length})`);
  // au 21e pouls d'attente : la 1 201e attente comptée (20 pouls de 60 tics pleins, puis un tic)
  assert.deepEqual([ev[0].tic, ev[0].cellule, ev[0].vise, ev[0].org], [t0 + 1200, i, ORGANE, 1]);
  assert.deepEqual(codes, [[t0 + 1200, i, ORGANE, 1]], 'la trame porte l\'événement 38 (a1 la cellule, a2 le type, a3 l\'organisme)');
  // la demande effacée : l'attente revient à 0, le bit 7 tombe ; reposée, une nouvelle attente publie de nouveau
  monde.typeCible[i] = TISSU.SANS_DEMANDE;
  avancer(monde);
  assert.equal(monde.attenteType[i], 0);
  TRAME.validerEvenements(E, TRAME.ecrireTrame(E, 0));
  assert.equal(lecteur.lire(tampon).tissus[i], 0);
  monde.typeCible[i] = ORGANE;
  const t1 = monde.tic;
  for (let t = 0; t < 1300; t++) avancer(monde);
  const ev2 = monde.evenements.filter(e => e.type === 'typeEnAttente');
  assert.equal(ev2.length, 2);
  assert.equal(ev2[1].tic, t1 + 1200);
});

// décision 78 (e) du J3, mineurs de contre-c2-b : la publication unique de la décision 73 (f), jouée aux 10 phases du bloc
// d'une seconde (la demande posée après d = 0 à 9 tics : une publication chacune, au tic t0 + 1 200)
test('décision 78 (e) du J3 : typeEnAttente publié une fois, au tic t0 + 1 200, aux 10 phases du bloc d\'une seconde', () => {
  for (let d = 0; d < 10; d++) {
    const { monde, cs } = bandeSansP();
    for (let t = 0; t < d; t++) avancer(monde);
    const i = cs[4];
    monde.typeCible[i] = ORGANE;
    const t0 = monde.tic;
    for (let t = 0; t < 1300; t++) avancer(monde);
    assert.equal(monde.proprio[i], 1, `d = ${d} : la cellule vit`);
    const ev = monde.evenements.filter(e => e.type === 'typeEnAttente');
    assert.deepEqual(ev.map(e => e.tic - t0), [1200], `d = ${d} : une publication, au tic t0 + 1 200`);
  }
});

// décision 78 (e) du J3 : deux organismes à K = 2 (acte II), le joueur et une autre souche. Les champs 36 et 37 restent à 0
// sur les cellules de l'autre souche (§ 5.4, « 0 hors des cellules vivantes du joueur ») ; une demande d'organe impayée de
// l'autre souche publie bien son typeEnAttente dans le monde, mais la trame n'en porte aucun (celui du joueur seulement)
test('décision 78 (e) du J3 : deux organismes — champs 36 et 37 à 0 hors des cellules du joueur ; pas de typeEnAttente d\'une autre souche dans la trame', () => {
  const monde = creerMonde({ largeur: 20, hauteur: 8, graine: 1, nutriments: 2 });
  installerRegles(monde, { structures: false });
  monde.etat.acte = 2;
  const a = creerCorps(monde, { nom: 'joueur', joueur: true, surcharges: { gExploratrice: 0 } });
  const b = creerCorps(monde, { nom: 'autre', joueur: false, surcharges: { gExploratrice: 0 } });
  assert.deepEqual([monde.organismes.indexOf(a), monde.organismes.indexOf(b)], [1, 2]);
  const ca = [], cb = [];
  for (let x = 0; x < 5; x++) { const i = 2 * monde.L + 2 + x; assert.ok(naitre(monde, a, i, 1)); monde.phi[0][i] = 1; ca.push(i); }
  for (let x = 0; x < 5; x++) { const i = 5 * monde.L + 12 + x; assert.ok(naitre(monde, b, i, 1)); monde.phi[0][i] = 1; cb.push(i); }
  poserGisement(monde, { k: 0, x: 4, y: 2, rayon: 3, quantite: 1e5, richesse: 1.5, odorat: 0 });
  poserGisement(monde, { k: 0, x: 14, y: 5, rayon: 3, quantite: 1e5, richesse: 1.5, odorat: 0 });
  placerCoeur(monde, a, ca[0]); placerCoeur(monde, b, cb[0]);
  for (let t = 0; t < 30; t++) avancer(monde);
  const tampon = new ArrayBuffer(F.tailleTrame(monde.L, monde.H)), E = TRAME.creerEcrivain(monde, [tampon]), lecteur = LECTEUR.creerLecteur();
  // une réserve de P sur toutes les cellules (lue par le champ 36), et une demande d'organe impayée dans chaque souche
  for (const i of [...ca, ...cb]) monde.provision[1][i] = 1;
  TRAME.validerEvenements(E, TRAME.ecrireTrame(E, 0));
  let v = lecteur.lire(tampon), sa = 0, sb = 0;
  for (const i of ca) sa += Math.abs(v.cellulesP[3 * i]) + Math.abs(v.cellulesP[3 * i + 1]) + Math.abs(v.cellulesP[3 * i + 2]);
  for (const i of cb) sb += Math.abs(v.cellulesP[3 * i]) + Math.abs(v.cellulesP[3 * i + 1]) + Math.abs(v.cellulesP[3 * i + 2]) + v.tissus[i];
  assert.ok(sa > 0, `champ 36 du joueur non nul (${sa})`);
  assert.equal(sb, 0, 'champs 36 et 37 de l\'autre souche à 0');
  for (const i of [...ca, ...cb]) monde.provision[1][i] = 0;
  const ia = ca[3], ib = cb[3], codes = [];
  monde.typeCible[ia] = ORGANE; monde.typeCible[ib] = ORGANE;
  const t0 = monde.tic;
  for (let t = 0; t < 1300; t++) {
    avancer(monde);
    const n = TRAME.ecrireTrame(E, 0);
    v = lecteur.lire(tampon);
    for (let k = 0; k < n; k++) if (v.evenements[4 * k] === 38) codes.push([monde.tic - 1, ...v.evenements.subarray(4 * k + 1, 4 * k + 4)]);
    TRAME.validerEvenements(E, n);
    for (const i of cb) assert.equal(v.tissus[i] + Math.abs(v.cellulesP[3 * i]) + Math.abs(v.cellulesP[3 * i + 1]) + Math.abs(v.cellulesP[3 * i + 2]), 0, `tic ${monde.tic - 1} : champs 36 et 37 à 0 sur la cellule ${i} de l'autre souche`);
  }
  assert.deepEqual([monde.proprio[ia], monde.proprio[ib]], [1, 2], 'les deux cellules en attente vivent');
  assert.equal(v.tissus[ia], 128, 'bit 7 du champ 37 sur la cellule du joueur en attente');
  const ev = monde.evenements.filter(e => e.type === 'typeEnAttente').map(e => [e.tic, e.cellule, e.vise, e.org]);
  assert.deepEqual(ev, [[t0 + 1200, ia, ORGANE, 1], [t0 + 1200, ib, ORGANE, 2]], 'les deux publications dans le monde');
  assert.deepEqual(codes, [[t0 + 1200, ia, ORGANE, 1]], 'la trame ne porte que celle du joueur');
});

test('J3-06, troisième seuil : l\'aperçu de la Retenue dans la trame (champ 38) à la fin de chaque pouls, égal à apercuRetenue (graines 1 à 20 × 3 crans)', () => {
  for (const cran of [0, 1, 2]) {
    for (let graine = 1; graine <= 20; graine++) {
      const P = PARTIE.creerPartie({ scene: 'colonie', cran }, { graine }), monde = PARTIE.mondeDe(P), lecteur = LECTEUR.creerLecteur();
      const org = monde.organismes[1];
      let fins = 0;
      for (let t = 0; t < 900; t++) {
        PARTIE.avancerPartie(P, 1);
        const tr = PARTIE.prendreTrame(P);
        if (tr.tic % 60 === 59) {
          const v = lecteur.lire(tr.buffer);
          let r = 0;
          while (r < 32 && v.gisements[7 * r] !== 1) r++;   // la colonie est le gisement 1 du lieu (le 2 du monde)
          assert.ok(r < 32, `graine ${graine}, cran ${cran}, tic ${tr.tic} : la colonie est révélée`);
          const a = R.apercuRetenue(monde, org, 1, cran), l = v.retenue.subarray(9 * r, 9 * r + 9), q = `graine ${graine}, cran ${cran}, tic ${tr.tic}`;
          // (décision 82 d) N* de chaque cran, égal à l'équilibre de apercuRetenue à ce cran
          for (const k of [0, 1, 2]) assert.equal(l[F.RE_EQ_0 + k], f32(R.apercuRetenue(monde, org, 1, k).equilibre), `${q} : RE_EQ_${k}`);
          assert.equal(l[F.RE_CRAN], cran, q);
          assert.equal(l[F.RE_PLAFOND], [2, 4, -1][cran], q);
          assert.equal(l[F.RE_PREVU], f32(a.parPouls), `${q} : P par pouls prévu`);
          assert.equal(l[F.RE_EQUILIBRE], f32(a.equilibre), `${q} : équilibre`);
          assert.equal(l[F.RE_EPUISEMENT], f32(a.epuisement), `${q} : épuisement`);
          let N = 0;
          for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 2) N += monde.reserve[1][i];
          assert.equal(l[F.RE_COLONIE], f32(N), `${q} : N de la colonie`);
          fins++;
        }
        PARTIE.rendreTrame(P, tr.buffer);
      }
      assert.equal(fins, 15);
    }
  }
});

// Décision 82 (c) du cahier du J3 (tâche I1b ; mineur m3 de docs/v2/j3/contre-i1.md, mesuré par
// tools/sondes/retenue-suivi.mjs) : la logique recalcule l'aperçu de la ligne au tic de la commande `retenue` (règle du lot
// C2) ; après un changement de cran, RE_PREVU, RE_EQUILIBRE et RE_EPUISEMENT égalent l'aperçu du cran neuf
// (apercuRetenue) dès la trame suivante, et non plus après la fin du pouls (59 tics plus tard au plus). Montage : la scène
// colonie jouée en partie, graines 1 à 5, cran de départ d, 300 tics (5 pouls : la demande du dernier pouls est connue,
// la fin de pouls du tic 299 vient d'écrire l'aperçu du cran d) ; la commande du cran n ≠ d passe à soumettreJoueur, un
// tic est joué, et la trame publiée est relue (ligne de la colonie, le gisement 1 du lieu).
test('décision 82 (c) : après un changement de cran, l\'aperçu du champ 38 est celui du cran neuf dès la trame suivante (graines 1 à 5, 6 changements)', () => {
  const L = F.RE_LARGEUR;
  let vus = 0;
  for (let graine = 1; graine <= 5; graine++) {
    for (const d of [0, 1, 2]) for (const n of [0, 1, 2]) {
      if (n === d) continue;
      const P = PARTIE.creerPartie({ scene: 'colonie', cran: d }, { graine }), monde = PARTIE.mondeDe(P), org = monde.organismes[1], lecteur = LECTEUR.creerLecteur();
      PARTIE.avancerPartie(P, 300);
      PARTIE.soumettreJoueur(P, { type: 'retenue', gisement: 1, cran: n });
      PARTIE.avancerPartie(P, 1);
      const tr = PARTIE.prendreTrame(P), v = lecteur.lire(tr.buffer), q = `graine ${graine}, cran ${d} → ${n}, tic ${tr.tic}`;
      let r = 0;
      while (r < 32 && v.gisements[7 * r] !== 1) r++;
      assert.ok(r < 32, `${q} : la colonie est révélée`);
      const a = R.apercuRetenue(monde, org, 1, n), l = v.retenue.subarray(L * r, L * r + L);
      assert.equal(org.retenue[1], n, `${q} : le cran est posé`);
      assert.equal(l[F.RE_CRAN], n, `${q} : RE_CRAN`);
      assert.equal(l[F.RE_PREVU], f32(a.parPouls), `${q} : RE_PREVU (aperçu du cran neuf)`);
      assert.equal(l[F.RE_EQUILIBRE], f32(a.equilibre), `${q} : RE_EQUILIBRE (aperçu du cran neuf)`);
      assert.equal(l[F.RE_EPUISEMENT], f32(a.epuisement), `${q} : RE_EPUISEMENT (aperçu du cran neuf)`);
      PARTIE.rendreTrame(P, tr.buffer);
      vus++;
    }
  }
  assert.equal(vus, 30);
});
