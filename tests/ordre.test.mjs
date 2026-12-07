// Cahier du jalon 1, § 7.4, tâche 6 : les étapes à effet sur le monde jouent au même tic pour tous. Chaque étape lit
// l'état du début de l'étape et toute somme sur les organismes se fait par numéro croissant : l'ordre de service des
// organismes (la rotation) ne change aucun résultat. Pointes servies par tic de naissance (la cellule i note ses voisines
// aux tics où tic − ne0 ≡ 0 mod 4) ; à égalité exacte de la meilleure note, aucune voisine n'est choisie. Croissance en
// deux phases (demandes, puis la cellule va au plus grand min_k chantier/comp_k ; à égalité exacte, elle reste vide).
// Morts en deux phases (une voisine qui meurt au même tic ne reçoit rien). Une cellule coupée laisse du mucus. La passe
// des structures de l'organisme o a lieu aux tics ≡ 2o − 1 (mod 10).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, empreinteMonde, ordre, arete, soumettre, rangerAnnonces } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { evaluerPointes } from '../src/logique/pointes.js';
import { bourgeonner, releverMorts, enterrer } from '../src/logique/croissance.js';
import { sceneDeuxOrganismes } from '../src/logique/scenes.js';
import { E_PASSE } from '../src/logique/structures/etat.js';

// b = 0 (pas de bruit de longueur), bruit des pointes nul, solveur à 1e-12, aucune exploratrice (aucune candidate)
const FIXE = { wBruit: 0, tolerance: 1e-12, phiExploratrice: 1e9 };
// direction miroir (x → −x) de chaque direction d : 0 E, 1 O, 2 S, 3 N, 4 SE, 5 NO, 6 SO, 7 NE
const MIROIR_D = [1, 0, 2, 3, 6, 7, 4, 5];
const AXE = 16, LM = 33, HM = 15;
const proche = (a, b) => Math.abs(a - b) <= 1e-9 * (1 + Math.abs(a));

/** Valeurs de départ d'une cellule, symétriques par rapport à la colonne AXE. */
function remplirCellule(monde, org, x, y) {
  const i = y * monde.L + x, v = 1 + 0.05 * Math.abs(x - AXE) + 0.03 * y;
  if (!naitre(monde, org, i, v)) throw new Error(`(${x}, ${y}) non libre`);
  monde.phi[0][i] = 0.6 + 0.02 * Math.abs(x - AXE); monde.provision[0][i] = 0.3 * v;
}
/** Une pointe prête qui vise sa voisine `d`, sans être notée à ce tic (ne0 = −1), chantier 1,5 × prix. */
function pointePrete(monde, org, x, y, d) {
  const i = y * monde.L + x;
  monde.front[i] = 1; monde.bdir[i] = d; monde.ne[i] = -1; monde.chantier[0][i] = 1.5 * org.P.composition[0] * org.P.mNeuve;
}

/**
 * État miroir à un organisme (33 × 15, axe x = 16) : un rectangle x 9..23, y 3..11, le cœur en (16, 4), des murs en
 * (16, 6) et (16, 8) ; la cellule (16, 7) est libre et deux pointes prêtes, (15, 7) et (17, 7), la demandent ensemble
 * (naissance disputée : égalité exacte des chantiers) ; trois cellules voisines meurent, (15, 10), (16, 10), (17, 10)
 * (partage des mortes : chacune donne à ses seules voisines vivantes).
 */
function miroirUn() {
  const monde = creerMonde({ largeur: LM, hauteur: HM, graine: 4 });
  installerRegles(monde, { structures: false });
  const L = monde.L; monde.mur[6 * L + AXE] = 1; monde.mur[8 * L + AXE] = 1;
  const org = creerCorps(monde, { surcharges: FIXE });
  for (let y = 3; y <= 11; y++) for (let x = 9; x <= 23; x++) if (!monde.mur[y * L + x] && !(x === AXE && y === 7)) remplirCellule(monde, org, x, y);
  placerCoeur(monde, org, 4 * L + AXE);
  pointePrete(monde, org, 15, 7, 0); pointePrete(monde, org, 17, 7, 1);
  for (const x of [15, 16, 17]) monde.m[10 * L + x] = 0.5 * org.P.mMort;
  return { monde, orgs: [org], miroirOrg: [0, 1] };
}

/**
 * État miroir à deux organismes : l'un à l'ouest (x 9..15), l'autre son image à l'est (x 17..23, cellules créées dans
 * l'ordre miroir), séparés par une colonne de murs en x = 16 percée en (16, 7) ; chacun a son cœur, (12, 7) et (20, 7),
 * et une pointe prête vers le trou, qu'ils demandent ensemble.
 */
function miroirDeux() {
  const monde = creerMonde({ largeur: LM, hauteur: HM, graine: 4 });
  installerRegles(monde, { structures: false });
  const L = monde.L;
  for (let y = 1; y < HM - 1; y++) if (y !== 7) monde.mur[y * L + AXE] = 1;
  const a = creerCorps(monde, { surcharges: FIXE }), b = creerCorps(monde, { surcharges: FIXE });
  for (let y = 3; y <= 11; y++) for (let x = 9; x <= 15; x++) { remplirCellule(monde, a, x, y); remplirCellule(monde, b, 2 * AXE - x, y); }
  placerCoeur(monde, a, 7 * L + 12); placerCoeur(monde, b, 7 * L + 20);
  pointePrete(monde, a, 15, 7, 0); pointePrete(monde, b, 17, 7, 1);
  return { monde, orgs: [a, b], miroirOrg: [0, 2, 1] };
}

/** Écarts à la symétrie miroir (au plus `max`) : champs de cellule et d'arête, champs et état des organismes. */
function ecartsMiroir({ monde, orgs, miroirOrg }, max = 12) {
  const { L, H, front } = monde, mi = i => ((i / L) | 0) * L + (2 * AXE - i % L), e = [];
  const noter = (quoi, a, b) => { if (e.length < max) e.push(`${quoi} : ${a} contre ${b}`); };
  for (const ch of monde.champs) {
    if (ch.nom === 'pos') continue;   // (rang dans org.liste : l'ordre de création n'est pas une donnée du miroir)
    const tableaux = ch.nutriment ? monde[ch.nom] : [monde[ch.nom]];
    for (const t of tableaux) for (let y = 1; y < H - 1; y++) for (let x = 1; x < L - 1; x++) {
      const i = y * L + x, j = mi(i);
      if (ch.par === 'arete') {
        for (let k = 0; k < 4; k++) {
          // l'arête vers l'est de i a pour image l'arête vers l'ouest de j, rangée chez sa voisine et orientée en sens
          // inverse : le flux signé (Qm) change de signe ; les autres gardent leur sens
          const s = ch.nom === 'Qm' && k === 0 ? -1 : 1, a = t[4 * i + k], b = s * t[arete(monde, j, MIROIR_D[2 * k])];
          if (!proche(a, b)) noter(`${ch.nom} arête ${k} de (${x}, ${y})`, a, b);
        }
        continue;
      }
      let a = t[i], b = t[j];
      if (ch.nom === 'proprio') b = miroirOrg[b];
      else if (ch.nom === 'dir') b = b < 8 ? MIROIR_D[b] : b;
      else if (ch.nom === 'bdir' || ch.nom === 'dirige') { if (front[i] !== 1) continue; if (ch.nom === 'bdir') b = MIROIR_D[b]; }
      if (!proche(a, b)) noter(`${ch.nom} en (${x}, ${y})`, a, b);
    }
  }
  for (const org of orgs) {
    const im = monde.organismes[miroirOrg[org.id]];
    for (const ch of monde.champsOrganisme) for (let i = 0; i < monde.N; i++) {
      const x = i % L; if (x === 0 || x === L - 1) continue;
      if (!proche(org[ch.nom][i], im[ch.nom][mi(i)])) noter(`${ch.nom} de ${org.id} en ${i}`, org[ch.nom][i], im[ch.nom][mi(i)]);
    }
    const comparer = (u, v, chemin) => {
      if (typeof u === 'number') { const w = /cellule$/.test(chemin) && u >= 0 ? mi(u) : u; if (!proche(w, v)) noter(`état ${chemin}`, w, v); return; }
      if (u === null || typeof u !== 'object') { if (u !== v) noter(`état ${chemin}`, u, v); return; }
      for (const cle of Object.keys(u)) comparer(u[cle], v[cle], `${chemin}.${cle}`);
    };
    comparer(org.etat, im.etat, `${org.id}`);
  }
  return e;
}

test('un tic depuis un état miroir (b = 0, bruit nul, solveur à 1e-12) rend un état symétrique à 1e-9 : naissance disputée, partage des mortes', () => {
  for (const creer of [miroirUn, miroirDeux]) {
    const s = creer(), { monde } = s, L = monde.L;
    assert.deepEqual(ecartsMiroir(s), [], `${creer.name} : l'état de départ est miroir`);
    avancer(monde);
    assert.deepEqual(ecartsMiroir(s), [], `${creer.name} : l'état après un tic est miroir`);
    assert.equal(monde.proprio[7 * L + AXE], 0, `${creer.name} : la cellule disputée reste vide (égalité exacte des chantiers)`);
    assert.equal(monde.front[7 * L + 15], 0, `${creer.name} : la pointe de l'ouest cesse d'être une pointe`);
    assert.equal(monde.front[7 * L + 17], 0, `${creer.name} : celle de l'est aussi`);
    if (creer === miroirUn) for (const x of [15, 16, 17]) {
      assert.equal(monde.proprio[10 * L + x], 0, `(${x}, 10) est morte`); assert.equal(monde.mucus[10 * L + x], 1);
    }
  }
});

test('rotation : inverser ou décaler l\'ordre de service laisse l\'empreinte identique au bit près sur 600 s (deux organismes, b = 0,15)', () => {
  const variantes = [[1, 0], [-1, 0], [1, 1]];
  const parties = variantes.map(([sens, decalage]) => {
    const p = sceneDeuxOrganismes({ graine: 3, bruitLongueur: 0.15 });
    p.monde.sensRotation = sens; p.monde.decalageRotation = decalage;
    return p;
  });
  assert.equal(parties[0].monde.bruitLongueur, 0.15);
  // le crochet change bien l'ordre de service : au tic 0, 1 puis 2 ; inversé ou décalé d'un cran, 2 puis 1
  assert.deepEqual(parties.map(p => ordre(p.monde, []).map(o => o.id)), [[1, 2], [2, 1], [2, 1]]);
  let contacts = 0;
  for (let t = 1; t <= 6000; t++) {
    for (const p of parties) { for (const j of p.joueurs) j.tic(); avancer(p.monde); }
    // les mêmes événements, dans le même ordre
    const ev = parties.map(p => JSON.stringify(p.monde.evenements));
    assert.equal(ev[1], ev[0], `tic ${t} : événements, rotation inversée`); assert.equal(ev[2], ev[0], `tic ${t} : événements, rotation décalée`);
    for (const p of parties) p.monde.evenements.length = 0;
    if (t % 600 !== 0) continue;
    const e = parties.map(p => empreinteMonde(p.monde));
    assert.equal(e[1], e[0], `tic ${t} : empreinte, rotation inversée`); assert.equal(e[2], e[0], `tic ${t} : empreinte, rotation décalée`);
    const { monde } = parties[0], [a] = parties[0].orgs;
    for (let k = 0; k < a.n; k++) { const i = a.liste[k]; for (let d = 0; d < 8; d++) if (monde.proprio[i + monde.voisin[d]] === 2) { contacts++; break; } }
  }
  assert.ok(contacts > 0, 'les deux corps se touchent (des naissances se disputent entre organismes)');
});

test('rangerAnnonces : les événements publiés depuis e0 sont rangés par organisme croissant, ceux d\'un même organisme dans leur ordre', () => {
  const monde = creerMonde({ largeur: 8, hauteur: 8 });
  monde.evenements.push({ type: 'avant', org: 9, n: 0 });
  for (const [org, n] of [[2, 1], [1, 1], [2, 2], [1, 2], [3, 1]]) monde.evenements.push({ type: 'x', org, n });
  rangerAnnonces(monde, 1);
  assert.deepEqual(monde.evenements.map(e => [e.org, e.n]), [[9, 0], [1, 1], [1, 2], [2, 1], [2, 2], [3, 1]]);
});

/** Une petite maille vide (24 × 14) à un ou deux organismes, sans les structures. */
function petiteMaille(n = 1, surcharges = FIXE) {
  const monde = creerMonde({ largeur: 24, hauteur: 14, graine: 9 });
  installerRegles(monde, { structures: false });
  const orgs = []; for (let k = 0; k < n; k++) orgs.push(creerCorps(monde, { surcharges }));
  return { monde, orgs, c: (x, y) => y * monde.L + x };
}

test('pointes : la cellule i note ses voisines aux tics où tic − ne0 ≡ 0 (mod 4) ; une cellule née au tic t note au tic t + 4', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  const ligne = []; for (let x = 4; x <= 11; x++) { naitre(monde, org, c(x, 6), 1); ligne.push(c(x, 6)); }
  ligne.forEach((i, a) => { monde.ne[i] = a + 1; monde.front[i] = 2; });
  for (let T = 8; T < 12; T++) {
    monde.tic = T; evaluerPointes(monde);
    // notées depuis le tic 8 : celles dont un tic T' de 8 à T vérifie T' − ne0 ≡ 0 (mod 4)
    const notees = ligne.filter(i => monde.front[i] !== 2).map(i => monde.ne[i]);
    const attendu = ligne.map(i => monde.ne[i]).filter(ne => { for (let T2 = 8; T2 <= T; T2++) if ((T2 - ne) % 4 === 0) return true; return false; });
    assert.deepEqual(notees, attendu, `tic ${T}`);
  }
  // à la fin, chaque cellule a été notée une fois, à son tic
  assert.ok(ligne.every(i => monde.front[i] !== 2));
  // une naissance au tic t : front 2 (née, pas encore notée) jusqu'à sa première note, au tic t + 4
  const { monde: m2, orgs: [o2], c: c2 } = petiteMaille();
  naitre(m2, o2, c2(5, 6), 1); placerCoeur(m2, o2, c2(5, 6));
  const p = c2(5, 6), j = c2(6, 6);
  m2.tic = 3; m2.ne[p] = 3; m2.front[p] = 1; m2.bdir[p] = 0; m2.chantier[0][p] = 2 * o2.P.composition[0] * o2.P.mNeuve;
  bourgeonner(m2);
  assert.equal(m2.proprio[j], o2.id); assert.equal(m2.ne[j], 3); assert.equal(m2.front[j], 2);
  for (const T of [4, 5, 6]) { m2.tic = T; evaluerPointes(m2); assert.equal(m2.front[j], 2, `pas notée au tic ${T}`); }
  m2.tic = 7; evaluerPointes(m2); assert.notEqual(m2.front[j], 2, 'notée au tic 7');
});

test('pointes : à égalité exacte de la meilleure note, aucune voisine n\'est choisie', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  const i = c(10, 6); naitre(monde, org, i, 1); monde.ne[i] = 0;
  // seule, sans direction de naissance ni bruit : ses huit voisines ont la même note
  evaluerPointes(monde); assert.equal(monde.front[i], 0, 'huit voisines à égalité : aucune choisie');
  // née vers le nord : le nord a la prime d'inertie, seul
  monde.dir[i] = 3; evaluerPointes(monde); assert.equal(monde.front[i], 1); assert.equal(monde.bdir[i], 3);
  // le nord fermé par un mur : nord-est et nord-ouest à égalité (wInertie / 2)
  monde.mur[c(10, 5)] = 1; evaluerPointes(monde); assert.equal(monde.front[i], 0, 'nord-est et nord-ouest à égalité : aucune choisie');
});

test('croissance en deux phases : la cellule va au plus grand chantier ; à égalité exacte, elle reste vide (un ou deux organismes)', () => {
  const prix = o => o.P.composition[0] * o.P.mNeuve;
  for (const deux of [false, true]) for (const [fa, fb] of [[1.2, 1.6], [1.6, 1.2], [1.4, 1.4]]) for (const tic of [0, 1]) {
    const { monde, orgs, c } = petiteMaille(deux ? 2 : 1);
    const ob = orgs[0], oa = deux ? orgs[1] : orgs[0];
    // la pointe de l'est (b) est créée avant celle de l'ouest (a) : servie la première dans l'ancien ordre
    const b = c(7, 6), a = c(5, 6), j = c(6, 6);
    naitre(monde, ob, b, 1); naitre(monde, oa, a, 1);
    for (const [i, d, f, o] of [[a, 0, fa, oa], [b, 1, fb, ob]]) { monde.front[i] = 1; monde.bdir[i] = d; monde.chantier[0][i] = f * prix(o); }
    // (au tic 0, l'ancien ordre servait l'organisme 1 le premier ; au tic 1, l'organisme 2)
    monde.tic = tic; bourgeonner(monde);
    const quoi = `${deux ? 'deux organismes' : 'un organisme'}, chantiers ${fa} et ${fb}, tic ${tic}`;
    if (fa === fb) {
      assert.equal(monde.proprio[j], 0, `${quoi} : la cellule reste vide`);
      assert.equal(monde.front[a], 0); assert.equal(monde.front[b], 0);
      assert.equal(monde.chantier[0][a], fa * prix(oa)); assert.equal(monde.chantier[0][b], fb * prix(ob));
      continue;
    }
    const [g, og, d, fg, p, fp] = fa > fb ? [a, oa, 0, fa, b, fb] : [b, ob, 1, fb, a, fa];
    assert.equal(monde.proprio[j], og.id, `${quoi} : née du plus gros chantier`);
    assert.equal(monde.dir[j], d); assert.equal(monde.m[j], og.P.mNeuve);
    assert.ok(Math.abs(monde.chantier[0][j] - (fg - 1) * prix(og)) < 1e-15, 'la neuve reçoit le reste du chantier');
    assert.equal(monde.chantier[0][g], 0);
    assert.equal(monde.front[p], 0, 'la perdante cesse d\'être une pointe'); assert.equal(monde.chantier[0][p], fp * prix(og), 'et garde son chantier');
  }
});

test('croissance en deux phases : une naissance dont le pas en diagonale a pour coin une cellule née au même tic d\'un autre organisme n\'a pas lieu, quel que soit l\'ordre de service', () => {
  for (const tic of [0, 1]) {
    const { monde, orgs: [o1, o2], c } = petiteMaille(2);
    const p1 = c(5, 5), p2 = c(6, 6), j1 = c(6, 5), j2 = c(7, 5);
    naitre(monde, o1, p1, 1); naitre(monde, o2, p2, 1);
    monde.front[p1] = 1; monde.bdir[p1] = 0; monde.chantier[0][p1] = 2 * o1.P.composition[0] * o1.P.mNeuve;   // vers l'est : (6, 5)
    monde.front[p2] = 1; monde.bdir[p2] = 7; monde.chantier[0][p2] = 2 * o2.P.composition[0] * o2.P.mNeuve;   // vers le nord-est : (7, 5), coins (7, 6) et (6, 5)
    monde.tic = tic; bourgeonner(monde);
    assert.equal(monde.proprio[j1], o1.id, `tic ${tic} : la naissance droite a lieu`);
    assert.equal(monde.proprio[j2], 0, `tic ${tic} : la naissance en diagonale, fermée par la neuve de l'autre, n'a pas lieu`);
    assert.equal(monde.front[p2], 0);
  }
});

/** Un rectangle x0..x1, y0..y1 à valeurs variées (pour des parts distinctes), le cœur au milieu. */
function rectangleVarie(monde, org, x0, y0, x1, y1) {
  const L = monde.L;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * L + x; naitre(monde, org, i, 1 + 0.1 * x + 0.01 * y);
    monde.phi[0][i] = 0.5 + 0.01 * x; monde.provision[0][i] = 0.2 + 0.003 * x * y; monde.chantier[0][i] = 0.01 * y;
  }
}

test('morts en deux phases : une cellule entourée donne à ses seules voisines vivantes, en parts égales ; une voisine qui meurt au même tic ne reçoit rien', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  rectangleVarie(monde, org, 3, 3, 12, 9); placerCoeur(monde, org, c(5, 5));
  const mortes = [c(7, 6), c(8, 6), c(9, 6)], P = org.P, L = monde.L;
  for (const i of mortes) monde.m[i] = 0.5 * P.mMort;
  const prov0 = Float64Array.from(monde.provision[0]), recu = new Float64Array(monde.N);
  for (const i of mortes) {
    const vivantes = [];
    for (let d = 0; d < 8; d++) { const j = i + monde.voisin[d]; if (monde.proprio[j] === org.id && !mortes.includes(j)) vivantes.push(j); }
    const mi = monde.m[i], total = P.recyclage * P.composition[0] * mi + (P.capacite[0] * mi + P.capaciteVeine[0] * monde.vol[i]) * monde.phi[0][i] + monde.provision[0][i] + monde.chantier[0][i];
    for (const j of vivantes) recu[j] += total / vivantes.length;
  }
  releverMorts(monde); enterrer(monde);
  for (const i of mortes) assert.equal(monde.proprio[i], 0);
  for (let i = 0; i < monde.N; i++) {
    if (monde.proprio[i] !== org.id) continue;
    assert.ok(Math.abs(monde.provision[0][i] - prov0[i] - recu[i]) <= 1e-12, `(${i % L}, ${(i / L) | 0}) : reçu ${monde.provision[0][i] - prov0[i]}, attendu ${recu[i]}`);
  }
  // deux cellules seules, voisines, qui meurent au même tic : aucune n'a de voisine vivante, chacune met tout à son sol
  const { monde: m2, orgs: [o2], c: c2 } = petiteMaille();
  rectangleVarie(m2, o2, 3, 3, 12, 9); placerCoeur(m2, o2, c2(5, 5));
  const u = c2(17, 6), v = c2(18, 6);
  for (const i of [u, v]) { naitre(m2, o2, i, 0.5 * o2.P.mMort); m2.provision[0][i] = 0.7; m2.phi[0][i] = 0.4; }
  const tout = i => o2.P.composition[0] * m2.m[i] + (o2.P.capacite[0] * m2.m[i] + o2.P.capaciteVeine[0] * m2.vol[i]) * m2.phi[0][i] + m2.provision[0][i] + m2.chantier[0][i];
  const attendu = [tout(u), tout(v)], r0 = [m2.reserve[0][u], m2.reserve[0][v]];
  releverMorts(m2); enterrer(m2);
  [u, v].forEach((i, k) => {
    assert.ok(Math.abs(m2.reserve[0][i] - r0[k] - attendu[k]) <= 1e-12, `cellule ${k} : au sol ${m2.reserve[0][i] - r0[k]}, attendu ${attendu[k]}`);
    assert.ok(m2.richesse[0][i] >= 1); assert.equal(m2.mucus[i], 1);
  });
});

test('une cellule coupée met tout au sol : richesse ≥ 1, mucus 1', () => {
  const { monde, orgs: [org], c } = petiteMaille();
  rectangleVarie(monde, org, 3, 3, 12, 9); placerCoeur(monde, org, c(4, 4));
  avancer(monde);
  soumettre(monde, { type: 'couper', org: org.id, x0: 9, y0: 2, x1: 9, y1: 10 });
  avancer(monde);
  let coupees = 0;
  for (let y = 3; y <= 9; y++) { const i = c(9, y); if (monde.proprio[i] === 0) { coupees++; assert.equal(monde.mucus[i], 1, `(9, ${y}) : mucus`); assert.ok(monde.richesse[0][i] >= 1); } }
  assert.ok(coupees >= 5, `${coupees} cellules coupées`);
});

test('structures : la passe de l\'organisme o a lieu, d\'un seul tenant, aux tics ≡ 2o − 1 (mod 10)', () => {
  const monde = creerMonde({ largeur: 40, hauteur: 20, graine: 2 });
  installerRegles(monde);
  const orgs = [1, 2, 3].map(() => creerCorps(monde, { surcharges: FIXE }));
  orgs.forEach((o, k) => { for (let y = 8; y <= 11; y++) for (let x = 4 + 12 * k; x <= 9 + 12 * k; x++) naitre(monde, o, y * monde.L + x, 1); placerCoeur(monde, o, 9 * monde.L + 6 + 12 * k); });
  const passes = orgs.map(() => []);
  for (let t = 0; t < 30; t++) {
    const avant = orgs.map(o => o.structEtat[E_PASSE]);
    avancer(monde);
    orgs.forEach((o, k) => { if (o.structEtat[E_PASSE] !== avant[k]) passes[k].push(t); });
  }
  assert.deepEqual(passes, [[1, 11, 21], [3, 13, 23], [5, 15, 25]]);
});
