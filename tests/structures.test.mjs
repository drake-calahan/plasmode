// Essais de la reconnaissance des structures (cahier des charges des structures, § 5.1) : cas dessinés du prototype
// (chaque détecteur, positif et négatif ; fermeture ; hystérésis ; reprise d'identité), les deux détecteurs nouveaux,
// le suivi et ses événements, le tableau de bord, les plafonds (chacun débordé exprès), les points du contradicteur.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mondeDessin, vivant, poserArete, veine, grain, mur, tissu, tuer, coeur, passer, lire, parType, comparerTarjan,
} from './aides-structures.mjs';

const proche = (v, attendu, tol, texte) => assert.ok(v !== null && Math.abs(v - attendu) <= tol, `${texte} (obtenu ${v}, attendu ${attendu} ± ${tol})`);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------------------------------------------------------------------------------------------- cas dessinés

test('structures : veine droite entre deux gisements', () => {
  const d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); coeur(d, 15, 30); veine(d, [[15, 30], [55, 30]], 40, 2);
  const r = passer(d), X = d.X, S = r.tableau;
  assert.equal(X.nN, 2, 'deux nœuds'); assert.equal(X.nS, 1, 'un segment');
  proche(X.sLen[0], 40, 0.01, 'longueur du segment = distance entre les centres');
  proche(X.sD[0], 40, 0.01, 'conductance moyenne du segment'); proche(X.sQ[0], 2, 0.01, 'débit moyen du segment');
  assert.ok(S.cycles === 0 && S.composantes === 1 && S.gisementsRelies === 2, 'un arbre, deux gisements reliés');
  proche(S.longueur, 1, 0.01, 'longueur relative = 1'); proche(S.detour, 1, 0.01, 'détour = 1'); proche(S.fragilite, 1, 1e-9, 'fragilité = 1');
  proche(S.cout, Math.sqrt(40) / Math.sqrt(8), 0.12, 'coût = √D / √seuilHaut');
  const P = parType(r, 'pont'); assert.equal(P.length, 1, 'un pont'); assert.equal(P[0].a.isole, 1, 'sa coupe isole un gisement');
  const T = parType(r, 'tronc'); assert.equal(T.length, 1, 'un tronc');
  proche(T[0].a.longueur, 40, 0.01, 'longueur du tronc'); proche(T[0].a.part, 2 / S.fluxTotal, 0.01, 'part de débit du tronc');
  proche(S.fluxTotal, 4, 1e-6, 'débit puisé = débit qui sort des deux gisements');
  assert.equal(S.dependanceCoeur, null, 'dépendance au cœur indéfinie (aucune paire de gisements hors du cœur)');
});

test('structures : anneau autour d\'un obstacle', () => {
  const d = mondeDessin(), c = [40, 30], R = 14, pts = []; mur(d, 40, 30, 6);
  for (let k = 0; k <= 48; k++) { const a = 2 * Math.PI * k / 48; pts.push([Math.round(c[0] + R * Math.cos(a)), Math.round(c[1] + R * Math.sin(a))]); }
  const G = [0, 16, 32].map(k => pts[k]); for (const g of G) grain(d, g[0], g[1]); veine(d, pts, 30, 1); coeur(d, G[0][0], G[0][1]);
  const r = passer(d), X = d.X, S = r.tableau, B = parType(r, 'boucle'), L = d.monde.L;
  assert.equal(S.cycles, 1, 'un cycle'); assert.equal(B.length, 1, 'une boucle');
  const b = B[0]; assert.equal(b.classe, 'anneau'); assert.equal(b.a.enferme, 'obstacle');
  // aire attendue : cellules du complément du squelette atteintes depuis le centre (remplissage indépendant)
  const vu = new Uint8Array(d.monde.N), pile = [c[1] * L + c[0]]; vu[pile[0]] = 1; let aire = 0;
  while (pile.length) { const i = pile.pop(); aire++; for (const o of [1, -1, L, -L]) { const j = i + o; if (!vu[j] && !X.m[j]) { vu[j] = 1; pile.push(j); } } }
  assert.equal(b.a.aire, aire, 'aire enclose = remplissage indépendant');
  proche(b.a.aire, Math.PI * R * R, 0.12 * Math.PI * R * R, 'aire ≈ πR² à 12 % près');
  proche(b.a.perimetre, 2 * Math.PI * R, 0.15 * 2 * Math.PI * R, 'périmètre ≈ 2πR à 15 % près');
  assert.equal(b.a.murs, 113, 'cellules de mur encloses = disque de rayon 6');
  assert.ok(X.nN === 3 && X.nS === 3, `trois nœuds, trois segments (${X.nN}, ${X.nS})`);
  proche(S.maillage, 1, 1e-9, 'maillage α = (3 − 3 + 1) / (2·3 − 5) = 1'); proche(S.fragilite, 0, 1e-9, 'fragilité = 0');
  assert.equal(parType(r, 'pont').length + parType(r, 'charniere').length, 0, 'ni pont ni charnière');
  const c3 = 2 * R * Math.sin(Math.PI / 3), arc = 2 * Math.PI * R / 3;
  proche(S.longueur, 3 * arc / (2 * c3), 0.12, 'longueur relative = 3 arcs / 2 cordes'); proche(S.detour, 3 * arc / (4 * c3), 0.08, 'détour = 3 arcs / 4 cordes');
  proche(S.dependanceCoeur, 0, 1e-9, 'dépendance au cœur = 0');
});

test('structures : réseau en étoile (gisement central, cinq feuilles)', () => {
  const d = mondeDessin(), c = [40, 30]; grain(d, 40, 30, 2); coeur(d, 40, 30);
  for (let k = 0; k < 5; k++) { const a = 2 * Math.PI * k / 5 + 0.3, g = [Math.round(40 + 22 * Math.cos(a)), Math.round(30 + 22 * Math.sin(a))]; grain(d, g[0], g[1]); veine(d, [c, g], 25, 1); }
  const r = passer(d), X = d.X, S = r.tableau;
  assert.ok(X.nN === 6 && X.nS === 5, `six nœuds, cinq segments (${X.nN}, ${X.nS})`);
  const E = parType(r, 'etoile'); assert.ok(E.length === 1 && E[0].a.branches === 5, 'une étoile à cinq branches');
  assert.equal(parType(r, 'pont').length, 5, 'cinq ponts');
  const A = parType(r, 'charniere'); assert.ok(A.length === 1 && A[0].a.groupes === 5, 'une charnière qui sépare cinq groupes');
  proche(S.longueur, 1, 0.02, 'longueur relative = 1'); proche(S.detour, 1, 0.02, 'détour = 1');
  proche(S.fragilite, 1, 1e-9, 'fragilité = 1'); proche(S.maillage, 0, 1e-9, 'maillage = 0');
  proche(S.dependanceCoeur, 1, 1e-9, 'dépendance au cœur = 1');
  const D = parType(r, 'delta'); assert.ok(D.length === 1 && D[0].a.rayons === 5 && D[0].classe === 'delta', 'le gisement central porte un delta à 5 rayons');
});

test('structures : delta (6 rayons), éventail (5 rayons serrés), 4 rayons sans delta', () => {
  const d = mondeDessin(); const g1 = grain(d, 22, 30, 2), g2 = grain(d, 58, 30, 3);
  for (let k = 0; k < 6; k++) { const a = 2 * Math.PI * k / 6; veine(d, [[22, 30], [Math.round(22 + 10 * Math.cos(a)), Math.round(30 + 10 * Math.sin(a))]], 20, 0.5); }
  for (let k = 0; k < 5; k++) { const a = -1.1 + 0.55 * k; veine(d, [[58, 30], [Math.round(58 + 13 * Math.cos(a)), Math.round(30 + 13 * Math.sin(a))]], 20, 0.5); }
  const r = passer(d), D = parType(r, 'delta');
  assert.equal(D.length, 2, 'deux deltas');
  const d1 = D.find(x => x.a.gisement === g1), d2 = D.find(x => x.a.gisement === g2);
  assert.ok(d1 && d1.a.rayons === 6 && d1.classe === 'delta', 'gauche : 6 rayons, delta');
  assert.ok(d2 && d2.a.rayons === 5 && d2.classe === 'eventail', `droite : 5 rayons sur 126°, éventail (${d2 && d2.a.concentration})`);
  const e = mondeDessin(); grain(e, 40, 30, 2);
  for (let k = 0; k < 4; k++) { const a = Math.PI * k / 2; veine(e, [[40, 30], [Math.round(40 + 10 * Math.cos(a)), Math.round(30 + 10 * Math.sin(a))]], 20, 0.5); }
  assert.equal(parType(passer(e), 'delta').length, 0, 'quatre rayons : pas de delta');
});

test('structures : deux mailles, un pont, deux charnières', () => {
  const d = mondeDessin(), g = [[12, 20], [12, 40], [28, 30], [52, 30], [68, 20], [68, 40]]; for (const p of g) grain(d, p[0], p[1]); coeur(d, 28, 30);
  veine(d, [g[0], g[1]]); veine(d, [g[1], g[2]]); veine(d, [g[2], g[0]]); veine(d, [g[2], g[3]]); veine(d, [g[3], g[4]]); veine(d, [g[4], g[5]]); veine(d, [g[5], g[3]]);
  const r = passer(d), X = d.X, S = r.tableau;
  assert.ok(S.cycles === 2 && X.nN === 6 && X.nS === 7, `six nœuds, sept segments, deux cycles (${X.nN}, ${X.nS}, ${S.cycles})`);
  const P = parType(r, 'pont'); assert.ok(P.length === 1 && P[0].a.isole === 3, 'un seul pont, dont la coupe isole trois gisements');
  proche(P[0].a.longueur, 24, 0.01, 'longueur du pont');
  const A = parType(r, 'charniere'); assert.ok(A.length === 2 && A.every(a => a.a.groupes === 2), 'deux charnières (les bouts du pont)');
  assert.equal(parType(r, 'boucle').length, 2, 'deux boucles'); proche(S.maillage, 2 / 7, 1e-9, 'maillage α = 2/7');
  const Ls = [dist(g[0], g[1]), dist(g[1], g[2]), dist(g[2], g[0]), 24, dist(g[3], g[4]), dist(g[4], g[5]), dist(g[5], g[3])], tot = Ls.reduce((a, b) => a + b, 0);
  proche(S.fragilite, 24 / tot, 0.01, 'fragilité = longueur du pont / longueur totale'); proche(S.fragiliteLiaisons, 1 / 7, 1e-9, 'fragilité en liaisons = 1/7');
  proche(S.dependanceCoeur, 6 / 10, 1e-9, 'dépendance au cœur (gisement 3) = 6 paires sur 10');
  assert.ok(parType(r, 'boucle').every(b => b.classe === 'anneau' && b.a.enferme === 'vide'), 'les deux mailles enferment du vide (anneaux)');
});

test('structures : plexus (carrefour de quatre veines épaisses, amas de jonctions)', () => {
  const d = mondeDessin(); for (const p of [[20, 10], [20, 50], [5, 30], [35, 30]]) { grain(d, p[0], p[1]); veine(d, [[20, 30], p], 30, 1); }
  const q = [[58, 28], [62, 28], [62, 32], [58, 32]], ext = [[48, 18], [72, 18], [72, 42], [48, 42]];
  for (let k = 0; k < 4; k++) { veine(d, [q[k], q[(k + 1) % 4]], 12, 0.3); grain(d, ext[k][0], ext[k][1]); veine(d, [q[k], ext[k]], 12, 0.3); }
  const r = passer(d), P = parType(r, 'plexus');
  assert.ok(P.some(p => p.classe === 'carrefour' && p.a.branches === 4), 'carrefour de 4 veines épaisses');
  assert.ok(P.some(p => p.classe === 'amas'), `amas de jonctions (${P.map(p => p.classe + ':' + p.a.jonctions).join(' ')})`);
  assert.equal(P.length, 2, 'deux plexus en tout');
});

test('structures : fragment isolé (bouture)', () => {
  const d = mondeDessin(); tissu(d, 10, 10, 40, 30); tissu(d, 55, 40, 60, 44); grain(d, 20, 20); grain(d, 58, 42, 1);
  const r = passer(d), F = parType(r, 'fragment');
  assert.ok(F.length === 1 && F[0].a.taille === 30 && F[0].classe === 'bouture', 'un fragment de 30 cellules, nourri par un gisement');
  assert.equal(r.tableau.fragments, 1, 'tableau : un fragment');
});

test('structures : avancée (taille, cap, rythme)', () => {
  const d = mondeDessin(); tissu(d, 10, 20, 30, 40); let x = 31;
  const r = passer(d, 9, k => { if (k >= 1) { for (let y = 26; y <= 34; y++) vivant(d, x, y); x++; } }), F = parType(r, 'avancee');
  assert.equal(F.length, 1, 'une avancée');
  assert.equal(F[0].a.taille, 27, 'taille = 3 colonnes de 9 cellules'); assert.equal(F[0].a.cap, 'E', 'cap à l\'est'); proche(F[0].a.rythme, 9, 1e-9, 'rythme = 9 cellules par seconde');
});

test('structures : fourche (120°) et jonction en T', () => {
  const d = mondeDessin(), c = [25, 30];
  for (let k = 0; k < 3; k++) { const a = 2 * Math.PI * k / 3 + 0.2, g = [Math.round(c[0] + 16 * Math.cos(a)), Math.round(c[1] + 16 * Math.sin(a))]; grain(d, g[0], g[1]); veine(d, [c, g], 20, 1); }
  for (const g of [[45, 45], [75, 45], [60, 25]]) grain(d, g[0], g[1]); veine(d, [[45, 45], [75, 45]], 20, 1); veine(d, [[60, 45], [60, 25]], 20, 1);
  const r = passer(d), S = parType(r, 'fourche');
  assert.equal(S.length, 1, 'une seule fourche (pas la jonction en T)');
  assert.ok(Math.abs(S[0].a.x - 25) <= 1.5 && Math.abs(S[0].a.y - 30) <= 1.5, `à l'endroit attendu (${S[0].a.x}, ${S[0].a.y})`);
  assert.ok(S[0].a.cosMin >= -0.766 && S[0].a.cosMax <= -0.174, 'cosinus des angles dans la fourchette d\'entrée');
});

test('structures : fermeture et pelage', () => {
  // deux brins parallèles séparés par une rangée de tissu, joints aux deux bouts par les gisements
  let d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30); tissu(d, 17, 29, 53, 31);
  veine(d, [[15, 30], [17, 29], [53, 29], [55, 30]], 20, 1); veine(d, [[15, 30], [17, 31], [53, 31], [55, 30]], 20, 1);
  let r = passer(d, 1); assert.ok(d.X.nS === 1 && r.tableau.cycles === 0, `brins séparés par du tissu : un seul segment (${d.X.nS}, ${r.tableau.cycles} cycles)`);
  proche(d.X.sD[0], 40, 1.5, 'sa conductance est la somme des deux brins');
  // mêmes brins séparés par une fente vide, fermée aux deux bouts
  d = mondeDessin(); grain(d, 15, 30); grain(d, 55, 30);
  veine(d, [[15, 30], [17, 29], [53, 29], [55, 30]], 20, 1); veine(d, [[15, 30], [17, 31], [53, 31], [55, 30]], 20, 1);
  r = passer(d, 1); assert.ok(d.X.nS === 1 && r.tableau.cycles === 0, `brins séparés par une fente vide : un seul segment (${d.X.nS}, ${r.tableau.cycles} cycles)`);
  // un bout de veine qui s'arrête à une case vide d'une autre veine : pas de liaison
  const trois = options => { const e = mondeDessin({ options }); grain(e, 15, 20); grain(e, 65, 20); grain(e, 40, 45); veine(e, [[15, 20], [65, 20]], 20, 1); veine(e, [[40, 45], [40, 22]], 20, 1); return e; };
  d = trois({}); r = passer(d, 1); assert.ok(r.tableau.composantes === 2 && r.tableau.gisementsRelies === 2, `pas de liaison inventée (${r.tableau.composantes} composantes)`);
  r = passer(trois({ pelage: 0 }), 1); assert.equal(r.tableau.composantes, 1, 'sans pelage, la fermeture invente la liaison (le défaut corrigé)');
  vivant(d, 40, 21); r = passer(d, 1); assert.ok(r.tableau.composantes === 1 && r.tableau.gisementsRelies === 3, 'le même écart rempli de tissu : liaison');
});

test('structures : fermeture qui ne traverse pas un mur', () => {
  // deux veines parallèles à deux cellules d'écart, séparées par un mur : la fermeture 3 × 3 ne les soude pas
  const d = mondeDessin(); for (let x = 16; x <= 54; x++) d.monde.mur[30 * d.monde.L + x] = 1;
  grain(d, 15, 29, 1); grain(d, 55, 29, 1); grain(d, 15, 31, 1); grain(d, 55, 31, 1);
  veine(d, [[15, 29], [55, 29]], 20, 1); veine(d, [[15, 31], [55, 31]], 20, 1);
  const r = passer(d, 1), X = d.X;
  for (let x = 16; x <= 54; x++) assert.equal(X.m[30 * d.monde.L + x], 0, 'aucune cellule de mur dans le masque');
  let veines = 0; for (let s = 0; s < X.nS; s++) if (X.scFin[s] > X.scDeb[s]) veines++;
  assert.equal(veines, 2, 'deux segments de veine distincts de part et d\'autre du mur');
  // aux deux bouts du mur, les gisements se touchent (leurs disques se recouvrent) : un seul site de chaque côté, que les
  // deux veines relient deux fois (un cycle autour du mur)
  assert.equal(X.nSites, 2, 'les deux gisements de chaque bout du mur ne font qu\'un site');
  assert.equal(X.nS, veines, 'aucun autre segment que les deux veines');
  const nA = X.gNoeud[0], nB = X.gNoeud[1];
  for (let s = 0; s < X.nS; s++) assert.ok((X.sA[s] === nA && X.sB[s] === nB) || (X.sA[s] === nB && X.sB[s] === nA), 'chaque veine relie les deux sites');
  assert.equal(r.tableau.cycles, 1, 'un cycle autour du mur');
});

test('structures : hystérésis du masque (veine qui oscille autour du seuil)', () => {
  const sans = mondeDessin({ options: { seuilBas: 8 } }), avec = mondeDessin();
  const pose = d => { grain(d, 15, 30); grain(d, 55, 30); return veine(d, [[15, 30], [55, 30]], 9, 1); };
  const cs = pose(sans), ca = pose(avec); let nSans = 0, nAvec = 0, avS = -1, avA = -1;
  for (let k = 0; k < 40; k++) {
    const D = k % 2 ? 6.5 : 9.5;
    for (let a = 0; a + 1 < cs.length; a++) poserArete(sans, cs[a], cs[a + 1], D, 1);
    for (let a = 0; a + 1 < ca.length; a++) poserArete(avec, ca[a], ca[a + 1], D, 1);
    passer(sans, 1); passer(avec, 1);
    if (avS >= 0 && sans.X.nS !== avS) nSans++; if (avA >= 0 && avec.X.nS !== avA) nAvec++; avS = sans.X.nS; avA = avec.X.nS;
  }
  assert.equal(nSans, 39, 'sans hystérésis, la veine clignote à chaque passe'); assert.equal(nAvec, 0, 'avec hystérésis 8 / 4, elle reste');
});

test('structures : reprise d\'identité (un tronc disparaît puis revient décalé)', () => {
  const essai = reprise => {
    const d = mondeDessin({ options: { reprise, sursis: 3 } }); grain(d, 15, 30); grain(d, 55, 30); grain(d, 55, 46);
    const avant = veine(d, [[15, 30], [55, 30]], 40, 2);
    let r = passer(d, 12); const id0 = parType(r, 'tronc').map(s => s.id).join(',');
    for (let a = 0; a + 1 < avant.length; a++) poserArete(d, avant[a], avant[a + 1], 0, 0);
    r = passer(d, 8); const pendant = parType(r, 'tronc').length;
    const apres = veine(d, [[15, 30], [29, 30], [55, 46]], 40, 2); r = passer(d, 12);
    const L = d.monde.L, vieux = new Set(avant), commun = apres.filter(i => vieux.has(i) || vieux.has(i - L) || vieux.has(i + L)).length;
    return { id0, pendant, id1: parType(r, 'tronc').map(s => s.id).join(','), part: commun / Math.min(avant.length, apres.length), ev: d.evenements.filter(e => e.structure === 'tronc') };
  };
  const a = essai(0.3), b = essai(0);
  assert.ok(a.part > 0.3 && a.part < 0.5, `recouvrement entre 30 et 50 % (${a.part})`);
  assert.ok(a.id0 === 'T1' && a.pendant === 0, `T1 annoncé, puis caché pendant son absence (${a.id0}, ${a.pendant})`);
  assert.ok(a.id1 === 'T1' && a.ev.some(e => e.genre === 'retour' && e.id === 'T1') && !a.ev.some(e => e.genre === 'naissance'), `reprise 0,3 : T1 réapparaît (${a.id1})`);
  assert.ok(b.id1 === 'T2' && b.ev.some(e => e.genre === 'naissance' && e.id === 'T2'), `reprise 0 : nouvelle identité T2 (${b.id1})`);
});

// ---------------------------------------------------------------------------------------------- détecteurs nouveaux

test('structures : empreinte (veine qui a servi, maigre, ne porte plus) et ses cas négatifs', () => {
  const essai = (n, D, emp) => {
    const d = mondeDessin(); tissu(d, 10, 20, 50, 40); const L = d.monde.L;
    for (let x = 15; x < 15 + n - 1; x++) { const e = poserArete(d, 30 * L + x, 30 * L + x + 1, D, 0); d.monde.empreinte[e] = emp; }
    return parType(passer(d), 'empreinte');
  };
  const E = essai(12, 2, 0.8);
  assert.equal(E.length, 1, 'une empreinte');
  assert.equal(E[0].a.longueur, 12, 'chaîne de 12 cellules'); proche(E[0].a.empreinte, 0.8, 1e-12, 'empreinte moyenne'); assert.equal(E[0].nCellules, 12);
  assert.equal(essai(12, 40, 0.8).length, 0, 'veine qui porte encore (conductance au-dessus du seuil) : pas une empreinte');
  assert.equal(essai(12, 2, 0.3).length, 0, 'empreinte faible : rien');
  assert.equal(essai(7, 2, 0.8).length, 0, 'chaîne de 7 cellules (entrée à 8) : rien');
});

test('structures : isthme (corps qui se scinde à l\'érosion), aussi dans une porte remplie par le corps ; appendice léger : non', () => {
  // deux carrés de 15 × 15 reliés par un couloir de 3 cellules de large
  const d = mondeDessin(); tissu(d, 5, 10, 19, 24); tissu(d, 40, 10, 54, 24); tissu(d, 20, 16, 39, 18);
  const r = passer(d), I = parType(r, 'isthme');
  assert.equal(I.length, 1, 'un isthme');
  assert.ok(I[0].a.part >= 0.4 && I[0].a.part <= 0.5, `deux moitiés presque égales (${I[0].a.part})`); assert.equal(I[0].a.largeur, 3, 'couloir de 3 cellules');
  const L = d.monde.L; for (const i of I[0].cellules) { const x = i % L; assert.ok(x >= 18 && x <= 41, `empreinte dans la bande du couloir (x = ${x})`); }
  // la même forme, mais le couloir passe une porte dans un mur qu'il remplit : le mur érode comme le vide, c'est le même isthme
  const p = mondeDessin(); for (let y = 5; y <= 30; y++) for (let x = 20; x <= 39; x++) if (y < 16 || y > 18) p.monde.mur[y * p.monde.L + x] = 1;
  tissu(p, 5, 10, 19, 24); tissu(p, 40, 10, 54, 24); tissu(p, 20, 16, 39, 18);
  const Ip = parType(passer(p), 'isthme');
  assert.equal(Ip.length, 1, 'porte remplie par le corps : un isthme'); assert.ok(Ip[0].a.part >= 0.4 && Ip[0].a.part <= 0.5, `deux moitiés presque égales (${Ip[0].a.part})`);
  assert.equal(Ip[0].a.largeur, 3, 'porte de 3 cellules');
  for (const i of Ip[0].cellules) { const x = i % L; assert.ok(x >= 18 && x <= 41, `empreinte dans la bande de la porte (x = ${x})`); }
  // appendice de 3 × 3 au bout d'un couloir : moins de 3 % de la biomasse
  const a = mondeDessin(); tissu(a, 5, 5, 34, 34); tissu(a, 35, 19, 44, 21); tissu(a, 45, 17, 49, 23);
  assert.equal(parType(passer(a), 'isthme').length, 0, 'appendice léger : pas un isthme');
});

// ---------------------------------------------------------------------------------------------- points des contradicteurs

// deux gisements collés (G1, G2), chacun relié par sa veine à un troisième (G3, le cœur) ; `bord` : une veine longe aussi
// le contact des deux gisements
function colles({ ecart = 4, bord = false } = {}) {
  const d = mondeDessin(); grain(d, 20, 20); grain(d, 20 + ecart, 20); grain(d, 40, 45); coeur(d, 40, 45);
  veine(d, [[20, 20], [20, 45], [40, 45]], 40, 1); veine(d, [[20 + ecart, 20], [36 + ecart, 20], [40, 45]], 40, 1); veine(d, [[20, 20], [20 + ecart, 20]], 40, 1);
  if (bord) veine(d, [[12, 23], [34, 23]], 40, 1);
  return d;
}
test('structures : deux gisements collés sont un seul site, un seul nœud (cycle gardé, ni pont ni charnière) ; faces = cycles', () => {
  for (const ecart of [10, 4, 3]) {
    const d = colles({ ecart }), r = passer(d, 14), X = d.X, s1 = X.siteGis[1], s2 = X.siteGis[2], L = d.monde.L;
    if (ecart > 4) {
      const n1 = X.gNoeud[s1], n2 = X.gNoeud[s2]; let lien = -1;
      for (let s = 0; s < X.nS; s++) if ((X.sA[s] === n1 && X.sB[s] === n2) || (X.sA[s] === n2 && X.sB[s] === n1)) lien = s;
      assert.ok(lien >= 0, `écart ${ecart} : un segment relie G1 et G2`);
    } else {
      assert.equal(s1, s2, `écart ${ecart} : G1 et G2 se touchent, un seul site`);
      let sx = 0, sy = 0, n = 0; for (let i = 0; i < d.monde.N; i++) if (d.monde.gisement[i] === 1 || d.monde.gisement[i] === 2) { sx += i % L; sy += (i / L) | 0; n++; }
      const v = X.gNoeud[s1]; proche(X.nX[v], sx / n, 1e-9, `écart ${ecart} : le nœud du site est au barycentre des cellules des deux gisements (x)`); proche(X.nY[v], sy / n, 1e-9, '(y)');
    }
    assert.equal(r.tableau.cycles, 1, `écart ${ecart} : un cycle`); assert.equal(X.nF, 1, `écart ${ecart} : une face`);
    assert.equal(parType(r, 'pont').length + parType(r, 'charniere').length, 0, `écart ${ecart} : ni pont ni charnière (${r.structures.map(s => s.id)})`);
    assert.equal(parType(r, 'boucle').length, 1, `écart ${ecart} : une boucle`); assert.equal(r.tableau.fragilite, 0);
  }
  // une veine longe le contact : les cellules voisines des deux gisements ne doublent pas le lien
  for (const ecart of [4, 3]) {
    const d = colles({ ecart, bord: true }), r = passer(d, 14), X = d.X;
    assert.equal(X.nF, r.tableau.cycles, `écart ${ecart}, veine le long du contact : faces (${X.nF}) = cycles (${r.tableau.cycles})`);
    assert.equal(parType(r, 'pont').filter(p => p.a.isole > 0 && (p.a.de === 1 || p.a.vers === 1 || p.a.de === 2 || p.a.vers === 2)).length, 0, 'aucun pont entre G1 et G2');
  }
});

// gisements collés sans veine propre ou par un seul coin : des gisements qui se touchent (une cellule de l'un voisine
// d'une cellule de l'autre, en 8-connexité) sont un seul site, un seul nœud — comme des grains du prototype, qui suivaient
// pourtant la nourriture et non la carte (essai suivant) — même quand l'un
// d'eux n'est pas ancré ; une diagonale au coin d'un mur ne les colle pas
const types = r => r.structures.map(s => s.id.replace(/[0-9]+$/, '')).sort().join(' ');
test('structures : gisements collés (chaîne de trois sans veine au milieu, contact par un coin) : un seul site, le cycle passe par eux, ni pont ni charnière', () => {
  // chaîne G1 – G2 – G3 collés, G2 sans veine ; G1 et G3 reliés à G4 : un cycle G1 G2 G3 G4
  let d = mondeDessin(); grain(d, 20, 20); grain(d, 24, 20); grain(d, 28, 20); grain(d, 24, 50); coeur(d, 24, 50);
  veine(d, [[20, 20], [10, 35], [24, 50]], 40, 1); veine(d, [[28, 20], [38, 35], [24, 50]], 40, 1);
  let r = passer(d, 14);
  assert.equal(r.tableau.cycles, 1, 'chaîne de trois collés : un cycle'); assert.equal(d.X.nF, 1, 'une face');
  assert.equal(types(r), 'B T T', `chaîne de trois collés : deux troncs et une boucle (${r.structures.map(s => s.id)})`);
  assert.equal(r.tableau.gisementsRelies, 2, 'deux sites reliés : la chaîne et G4');
  // disques de rayon 1 qui se touchent par un coin (G2 au sud-est de G1), la veine de G1 longe G2
  d = mondeDessin(); grain(d, 20, 20, 1); grain(d, 22, 22, 1); grain(d, 50, 45); coeur(d, 50, 45);
  veine(d, [[20, 20], [20, 45], [50, 45]], 40, 1); veine(d, [[22, 22], [50, 22], [50, 45]], 40, 1);
  r = passer(d, 14);
  assert.equal(r.tableau.cycles, 1, 'contact par un coin : un cycle');
  assert.equal(types(r), 'B T T', `contact par un coin : ni pont ni charnière (${r.structures.map(s => s.id)})`);
  // les mêmes disques écartés d'une cellule ne se touchent pas : deux sites, deux ponts et la charnière de G3
  d = mondeDessin(); grain(d, 20, 20, 1); grain(d, 23, 23, 1); grain(d, 50, 45); coeur(d, 50, 45);
  veine(d, [[20, 20], [20, 45], [50, 45]], 40, 1); veine(d, [[23, 23], [50, 23], [50, 45]], 40, 1);
  r = passer(d, 14); assert.equal(types(r), 'CH P P T T', `disques écartés : ${r.structures.map(s => s.id)}`);
  // G2 pendu à G1 par le seul contact, G1 relié à G3 : un pont (le site G1 G2 et G3)
  d = mondeDessin(); grain(d, 20, 20); grain(d, 24, 20); grain(d, 40, 45); coeur(d, 40, 45); veine(d, [[20, 20], [20, 45], [40, 45]], 40, 1);
  r = passer(d, 14); assert.equal(types(r), 'P T', `G2 pendu à G1 : ${r.structures.map(s => s.id)}`); assert.equal(r.tableau.gisementsRelies, 2);
  // contact par un coin au coin d'un mur (le mur en (21, 21), coin des deux diagonales qui joignent les disques ; la
  // veine de G1 part vers l'ouest, loin de G2) : la diagonale ne colle pas (le corps fermera ces arêtes) : deux sites ; un
  // mur posé ou retiré en cours de partie défait ou refait l'amas (index refait à la passe qui suit la lecture de
  // l'empreinte des murs par le tableau de bord)
  const coin = avecMur => {
    const e = mondeDessin(); if (avecMur) e.monde.mur[21 * e.monde.L + 21] = 1;
    grain(e, 20, 20, 1); grain(e, 22, 22, 1); grain(e, 50, 45); coeur(e, 50, 45);
    veine(e, [[20, 20], [10, 20], [10, 45], [50, 45]], 40, 1); veine(e, [[22, 22], [50, 22], [50, 45]], 40, 1);
    return e;
  };
  d = coin(true); r = passer(d, 14);
  assert.notEqual(d.X.siteGis[1], d.X.siteGis[2], 'coin d\'un mur : deux sites');
  assert.equal(r.tableau.cycles, 0, 'coin d\'un mur : pas de cycle'); assert.equal(types(r), 'CH P P T T', `coin d'un mur : ${r.structures.map(s => s.id)}`);
  d.monde.mur[21 * d.monde.L + 21] = 0; r = passer(d, 25);
  assert.equal(d.X.siteGis[1], d.X.siteGis[2], 'mur retiré : un seul site'); assert.equal(r.tableau.cycles, 1, 'mur retiré : le cycle');
  assert.equal(types(r), 'B T T', `mur retiré : ${r.structures.map(s => s.id)}`);
  d = coin(false); r = passer(d, 14); assert.equal(types(r), 'B T T');
  d.monde.mur[21 * d.monde.L + 21] = 1; r = passer(d, 6);
  assert.notEqual(d.X.siteGis[1], d.X.siteGis[2], 'mur posé : deux sites'); assert.equal(r.tableau.cycles, 0, 'mur posé : plus de cycle');
});

// décision du directeur (cahier du jalon 1, § 7.4, restes du contrôle des structures) : un gisement épuisé reste un site
// et son amas ne change pas — les sites suivent la carte des gisements, pas la nourriture (le prototype, dont les grains
// suivaient la nourriture, coupait la même chaîne au milieu épuisé en T1 T2 P1 P2 PA1)
test('structures : un gisement épuisé reste un site et son amas ne change pas (chaîne G1 – G2 – G3 au milieu épuisé : deux troncs et une boucle)', () => {
  const d = mondeDessin(), { monde } = d; grain(d, 20, 20); grain(d, 24, 20); grain(d, 28, 20); grain(d, 24, 50); coeur(d, 24, 50);
  veine(d, [[20, 20], [10, 35], [24, 50]], 40, 1); veine(d, [[28, 20], [38, 35], [24, 50]], 40, 1);
  let r = passer(d, 14); assert.equal(types(r), 'B T T', `avant l'épuisement : ${r.structures.map(s => s.id)}`);
  const avant = r.structures.map(s => s.id).sort();
  let n = 0; for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === 2) { for (let k = 0; k < monde.K; k++) monde.reserve[k][i] = 0; n++; }
  assert.ok(n > 0, 'G2 a des cellules');
  r = passer(d, 30); const X = d.X;
  assert.ok(X.siteGis[1] === X.siteGis[2] && X.siteGis[2] === X.siteGis[3], 'G1, G2 épuisé et G3 : un seul site');
  assert.equal(r.tableau.cycles, 1, 'le cycle passe encore par la chaîne');
  assert.deepEqual(r.structures.map(s => s.id).sort(), avant, `mêmes structures, mêmes noms : ${r.structures.map(s => s.id)}`);
  assert.equal(d.evenements.filter(e => e.genre === 'fin').length, 0, 'aucune fin');
});

// deux veines de part et d'autre d'un mur mince en diagonale (escalier x + y = 90) : leurs cellules se touchent en
// diagonale au coin du mur, par des arêtes fermées (D = 0, comme le corps les fermera) ou de simple tissu (D = 1, corps
// actuel) ; chaque veine longe le mur par des pas diagonaux de veine (D = 40) qui passent eux aussi au coin du mur
function diagonaleMur(D) {
  const d = mondeDessin({ L: 100, H: 80 }), L = d.monde.L;
  for (let k = 0; k <= 30; k++) d.monde.mur[(60 - k) * L + 30 + k] = 1;
  const A = veine(d, [[58, 31], [32, 57]], 40, 1); veine(d, [[58, 31], [58, 13]], 40, 1); grain(d, 58, 13);
  veine(d, [[59, 32], [33, 58]], 40, 1); veine(d, [[33, 58], [33, 75]], 40, 1); grain(d, 33, 75);
  for (const a of A) { const b = a + L + 1; if (d.monde.proprio[b] === d.org.id) poserArete(d, a, b, D, 0); }
  return d;
}
test('structures : une diagonale au coin d\'un mur sans veine qui la traverse ne relie pas (amincissement, degrés, faces)', () => {
  for (const D of [0, 1]) {
    const d = diagonaleMur(D), r = passer(d, 14);
    assert.equal(r.tableau.composantes, 2, `diagonales à D = ${D} : deux composantes`);
    assert.equal(parType(r, 'tronc').length, 2, `D = ${D} : deux troncs`); assert.equal(parType(r, 'pont').length, 0, `D = ${D} : aucun pont`);
    for (const t of parType(r, 'tronc')) assert.ok(t.a.longueur > 50, `D = ${D} : chaque veine reste entière le long du mur (pas diagonaux de veine) : ${t.a.longueur}`);
  }
  // anneau dont un coin est un pas diagonal au coin d'un mur, sans arête : pas de cycle, l'intérieur fuit par la brèche
  const d = mondeDessin(), L = d.monde.L; d.monde.mur[20 * L + 41] = 1;
  veine(d, [[30, 20], [40, 20]], 40, 1); veine(d, [[41, 21], [41, 30], [30, 30], [30, 20]], 40, 1); grain(d, 30, 30);
  poserArete(d, 20 * L + 40, 21 * L + 41, 0, 0);
  const r = passer(d, 6);
  assert.equal(r.tableau.cycles, 0, 'pas de cycle à travers le coin du mur'); assert.equal(d.X.nF, 0, 'pas de face'); assert.equal(parType(r, 'boucle').length, 0);
  // la même brèche franchie par une veine (arête diagonale de veine) : le cycle et sa face
  const e = mondeDessin(); e.monde.mur[20 * L + 41] = 1;
  veine(e, [[30, 20], [40, 20]], 40, 1); veine(e, [[41, 21], [41, 30], [30, 30], [30, 20]], 40, 1); grain(e, 30, 30);
  poserArete(e, 20 * L + 40, 21 * L + 41, 40, 1);
  const re = passer(e, 6);
  assert.equal(re.tableau.cycles, 1, 'une veine passe au coin du mur : un cycle'); assert.equal(e.X.nF, 1, 'et sa face');
});

// Décision 8 e du directeur : régressions de la coupe des diagonales au coin d'un mur (28db205). Une diagonale au coin
// d'un mur dont l'autre cellule de coin est dans le masque ne sépare rien (ses deux cellules se touchent par cette
// cellule) : la couper ne doit pas changer l'amincissement.
test('structures : un cadre de veine dont l\'intérieur de 4 × 2 a un mur dans un coin enferme 8 cellules, sans boucle (décision 8 e)', () => {
  for (const [mx, my] of [[0, 0], [3, 1], [1, 0], [3, 0], [0, 1]]) {
    const d = mondeDessin(), L = d.monde.L, x0 = 40, y0 = 25, x1 = 45, y1 = 28;
    veine(d, [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], 30, 1); grain(d, x0 - 10, 26); veine(d, [[x0 - 10, 26], [x0, 26]], 30, 1);
    d.monde.mur[(y0 + 1 + my) * L + x0 + 1 + mx] = 1;
    const r = passer(d, 14), X = d.X;
    assert.equal(r.tableau.cycles, 1, `mur en (${x0 + 1 + mx}, ${y0 + 1 + my}) : un cycle`); assert.equal(X.nF, 1, 'une face');
    assert.equal(X.fAire[1], 8, `mur en (${x0 + 1 + mx}, ${y0 + 1 + my}) : la face enferme l'intérieur, 7 cellules et le mur (aire ${X.fAire[1]}, tissu ${X.fCorps[1]})`);
    assert.equal(parType(r, 'boucle').length, 0, 'aire 8 < 9 : pas de boucle');
  }
});
test('structures : une cellule de mur au milieu d\'un cordon de veine de 3 ne fait ni cycle ni coupe de plus (décision 8 e)', () => {
  const cordon = (xs, rangs) => {
    const d = mondeDessin(), L = d.monde.L; for (const x of xs) d.monde.mur[30 * L + x] = 1;
    grain(d, 8, 30); grain(d, 62, 30); coeur(d, 8, 30);
    for (const y of rangs) veine(d, [[8, 30], [12, y], [58, y], [62, 30]], 40, 1);
    return passer(d, 14);
  };
  const sans = cordon([], [29, 30, 31]), avec = cordon([35], [29, 30, 31]);
  assert.equal(sans.tableau.cycles, 0); assert.equal(types(sans), 'P T');
  assert.equal(avec.tableau.cycles, 0, 'un mur d\'une cellule dans un cordon de 3 : pas de cycle autour de lui');
  assert.equal(types(avec), 'P T', `même tronc et même pont que sans le mur : ${avec.structures.map(s => s.id)}`);
});

// un rival (second organisme) : ses cellules sont un obstacle pour la fermeture, et une face qui l'enferme le compte à part
const rivalDe = d => creerCorps(d.monde, { nom: 'rival' });
const cellRival = (d, rival, x, y) => { const i = y * d.monde.L + x; if (!d.monde.proprio[i] && !d.monde.mur[i]) naitre(d.monde, rival, i, 1); return i; };
test('structures : la fermeture ne soude pas deux veines à travers le corps d\'un rival ; une face compte le rival à part', () => {
  const d = mondeDessin(), rival = rivalDe(d);
  grain(d, 12, 30); grain(d, 58, 30); coeur(d, 12, 30);
  for (let x = 15; x <= 55; x++) cellRival(d, rival, x, 30);
  veine(d, [[12, 30], [14, 29], [56, 29], [58, 30]], 40, 1); veine(d, [[12, 30], [14, 31], [56, 31], [58, 30]], 40, 1);
  const r = passer(d, 14), X = d.X;
  for (let x = 15; x <= 55; x++) assert.equal(X.m[30 * d.monde.L + x], 0, 'aucune cellule du rival dans le masque');
  let surRival = 0; for (const st of r.structures) for (const i of st.cellules) if (d.monde.proprio[i] === rival.id) surRival++;
  assert.equal(surRival, 0, 'aucune cellule du rival dans les empreintes');
  assert.equal(r.tableau.cycles, 1, 'les deux veines font un cycle autour du brin du rival');
  assert.equal(parType(r, 'pont').length, 0, 'aucun pont');
  const B = parType(r, 'boucle'); assert.equal(B.length, 1, 'une boucle');
  assert.ok(B[0].a.rival >= 41 && B[0].a.vide <= 2, `la face compte le rival à part (rival ${B[0].a.rival}, vide ${B[0].a.vide})`);
  assert.ok(B[0].classe === 'anneau' && B[0].a.enferme === 'rival', `anneau qui enferme un rival (${B[0].classe}, ${B[0].a.enferme})`);
  assert.match(decrireStructure(B[0]), /enferme un rival$/);
  // cadre de veines dont l'intérieur 4 × 4 est le corps d'un rival
  const e = mondeDessin(), riv2 = rivalDe(e);
  veine(e, [[40, 25], [45, 25], [45, 30], [40, 30], [40, 25]], 30, 1); grain(e, 30, 27); veine(e, [[30, 27], [40, 27]], 30, 1);
  for (let y = 26; y <= 29; y++) for (let x = 41; x <= 44; x++) cellRival(e, riv2, x, y);
  const re = passer(e, 14), Be = parType(re, 'boucle');
  assert.equal(Be.length, 1); assert.equal(Be[0].a.rival, 16, 'seize cellules du rival'); assert.equal(Be[0].a.vide, 0, 'aucune cellule vide');
  assert.equal(Be[0].a.enferme, 'rival');
});

// deux blocs du corps (35 × 41 et 10 × 21) que relie seule une porte de w cellules percée dans une ligne de mur : couper la
// porte coupe le corps. Le mur érode comme le vide (sans être traversé) : une porte étroite est un isthme, une large non.
test('structures : une porte étroite dans un mur est un isthme, une porte large non (le mur érode comme le vide)', () => {
  for (const w of [1, 3, 4, 5, 7]) {
    const d = mondeDessin({ L: 90, H: 60 }), L = d.monde.L;
    for (let y = 5; y < 55; y++) if (y < 30 || y >= 30 + w) d.monde.mur[y * L + 45] = 1;
    tissu(d, 10, 10, 44, 50); tissu(d, 46, 20, 55, 40); tissu(d, 45, 30, 45, 30 + w - 1);
    const I = parType(passer(d, 14), 'isthme');
    if (w >= 5) { assert.equal(I.length, 0, `porte de ${w} cellules : pas un isthme`); continue; }
    assert.equal(I.length, 1, `porte de ${w} cellules : un isthme`);
    assert.ok(I[0].a.part > 0.11 && I[0].a.part < 0.15, `porte de ${w} : la petite part est le bloc de droite (${I[0].a.part})`);
    assert.equal(I[0].a.largeur, w, `porte de ${w} : largeur du passage`);
    for (const i of I[0].cellules) { const x = i % L, y = (i / L) | 0; assert.ok(x >= 42 && x <= 48 && y >= 27 && y <= 36, `porte de ${w} : empreinte autour de la porte (${x}, ${y})`); }
  }
});

// ---------------------------------------------------------------------------------------------- Tarjan, ossature, faces

import { creerMonde } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { tarjan, ossature } from '../src/logique/structures/analyse.js';
import { decrireStructure } from '../src/interface/textes/structures.js';
import { creerAlea } from '../src/logique/alea.js';

test('structures : Tarjan contre la force brute sur des graphes tirés au sort (boucles, arêtes multiples, gisements)', () => {
  const monde = creerMonde({ largeur: 8, hauteur: 8 }); installerRegles(monde, { structures: { maxNoeuds: 64, maxSegments: 128 } });
  const X = monde.travail.structures, alea = creerAlea(2024);
  for (let essai = 0; essai < 300; essai++) {
    const nn = 2 + alea.entier(30), ns = alea.entier(2 * nn);
    X.nN = nn; X.nS = ns; X.noeudCoeur = alea.suivant() < 0.5 ? alea.entier(nn) : -1;
    for (let v = 0; v < nn; v++) { X.nSite[v] = alea.suivant() < 0.3 ? v : -1; X.nVol[v] = 1; X.nDeg[v] = 0; }
    for (let s = 0; s < ns; s++) {
      const a = alea.entier(nn), b = alea.suivant() < 0.05 ? a : alea.entier(nn);
      X.sA[s] = a; X.sB[s] = b; X.sLen[s] = 1 + alea.entier(9); X.sDs[s] = 10; X.sQ[s] = 1; X.sVol[s] = 1; X.nDeg[a]++; X.nDeg[b]++;
    }
    let acc = 0; for (let v = 0; v < nn; v++) { X.adjDeb[v] = acc; acc += X.nDeg[v]; X.nNb[v] = X.adjDeb[v]; } X.adjDeb[nn] = acc;
    for (let s = 0; s < ns; s++) { const a = X.sA[s], b = X.sB[s]; X.adjSeg[X.nNb[a]] = s; X.adjAutre[X.nNb[a]++] = b; X.adjSeg[X.nNb[b]] = s; X.adjAutre[X.nNb[b]++] = a; }
    tarjan(X); ossature(X);
    comparerTarjan(X, `graphe ${essai}`);
  }
});

// ------------------------------------------------------------------------------------------- replis en option (J2)
// Cahier du jalon 2, § 7.3, tâche 6, et § 2.4 (lignes Cadran et Veines) : les options echangeTournant et veines passent
// par les points d'appel departOnde (pouls.js) et bornesVeines (veines.js). appelsReplis(options), de
// src/logique/structures/replis.js, rend les fonctions à passer à installerRegles (option `appels`) ; une option éteinte
// n'y met rien, et le monde est celui du J1, au bit près.
test('replis : les options echangeTournant et veines éteintes rendent le même monde que sans elles (même empreinte)', async () => {
  const { appelsReplis } = await import('../src/logique/structures/replis.js');
  const { sceneReference, creerJoueurPrototype } = await import('../src/logique/scenes.js');
  const { avancer, empreinteMonde } = await import('../src/logique/monde.js');
  assert.deepEqual(Object.keys(appelsReplis({})), []);
  assert.deepEqual(Object.keys(appelsReplis({ echangeTournant: false, veines: false })), []);
  const jouer = regles => {
    const { monde, org } = sceneReference({ graine: 7, regles }), j = creerJoueurPrototype(monde, org);
    for (let t = 0; t < 900; t++) { j.tic(); avancer(monde); }
    return empreinteMonde(monde);
  };
  const sans = jouer({ structures: false });
  assert.equal(jouer({ structures: false, appels: appelsReplis({ echangeTournant: false, veines: false }) }), sans);
  // allumées, elles changent le monde
  assert.notEqual(jouer({ structures: false, appels: appelsReplis({ veines: true }) }), sans, 'veines allumée');
  assert.notEqual(jouer({ structures: false, appels: appelsReplis({ echangeTournant: true }) }), sans, 'échange tournant allumé');
});

test('replis : l\'option veines fait lire Dmax 1 200 et Qh 3 à l\'étape des veines', async () => {
  const { appelsReplis } = await import('../src/logique/structures/replis.js');
  const { bornesVeines } = appelsReplis({ veines: true });
  const sortie = Float64Array.of(3600, 9);
  bornesVeines(null, sortie);
  assert.deepEqual(Array.from(sortie), [1200, 3]);
  // dans une partie : l'étape des veines appelle le point prérempli des valeurs de l'organisme (3 600, 9), puis lit
  // 1 200 et 3 ; aucune veine ne passe 1 200 à aucun tic
  const { sceneReference, creerJoueurPrototype } = await import('../src/logique/scenes.js');
  const { avancer } = await import('../src/logique/monde.js');
  const vus = new Set();
  const espion = (m, s) => { vus.add(`${s[0]},${s[1]}`); bornesVeines(m, s); };
  const { monde, org } = sceneReference({ graine: 7, regles: { structures: false, appels: { bornesVeines: espion } } }), j = creerJoueurPrototype(monde, org);
  let m = 0;
  for (let t = 0; t < 3000; t++) { j.tic(); avancer(monde); for (let e = 0; e < monde.D.length; e++) m = monde.D[e] > m ? monde.D[e] : m; }
  assert.deepEqual([...vus], ['3600,9'], 'le point est appelé avec les valeurs de l\'organisme');
  assert.ok(m <= 1200 + 1e-9, `D max ${m} avec l'option`);
});

// Échange tournant (§ 2.4, Choix de forme) : aux pouls pairs l'onde part du cœur ; aux pouls impairs, du pôle relié de rang
// (pouls/2) mod n, n le nombre de gisements reliés, dans l'ordre de leur numéro. Lecture (Choix de ce lot, au rapport) :
// le pouls est le rang du cœur de départ (coeurs[0]) au battement ; un gisement est relié s'il est vivant et que son
// centre est une cellule de l'organisme reliée à la cellule du cœur par des arêtes de conductance positive entre cellules
// de l'organisme (la connexité de composerCorps) ; l'onde part de ce centre. Hors d'un battement, ou sans pôle relié, la
// cellule du cœur.
test('replis : échange tournant — pouls pairs au cœur, pouls impairs au pôle relié de rang (pouls/2) mod n', async () => {
  const { appelsReplis } = await import('../src/logique/structures/replis.js');
  const { departOnde } = appelsReplis({ echangeTournant: true });
  const d = mondeDessin(), { monde, org } = d, L = monde.L;
  const g1 = grain(d, 15, 30), g2 = grain(d, 55, 30), g3 = grain(d, 35, 50);
  coeur(d, 35, 30); veine(d, [[15, 30], [55, 30]], 40, 1);
  // g3 : son disque est au corps, mais rien ne le relie au reste (aucune arête) : il n'est pas relié
  const H = org.etat.coeurs[0], c = H.cellule, centre = g => monde.etat.gisements[g].y * L + monde.etat.gisements[g].x;
  assert.ok(g1 < g2 && g3 > g2);
  monde.tic = 500; H.prochain = 500;
  const attendu = [c, centre(g1), c, centre(g2), c, centre(g1), c, centre(g2)];
  for (let r = 0; r < attendu.length; r++) { H.rang = r; assert.equal(departOnde(monde, org, 0, H), attendu[r], `pouls ${r}`); }
  // hors d'un battement : le cœur
  H.rang = 1; H.prochain = 560; assert.equal(departOnde(monde, org, 0, H), c, 'hors battement');
  // un autre cœur que coeurs[0] : sa propre cellule
  H.prochain = 500; assert.equal(departOnde(monde, org, 1, { cellule: 7 * L + 7, rang: 1, prochain: 500 }), 7 * L + 7, 'second cœur');
  // sans pôle relié : le cœur
  for (let e = 0; e < monde.D.length; e++) monde.D[e] = 0;
  H.rang = 1; assert.equal(departOnde(monde, org, 0, H), c, 'aucun pôle relié');
});

// Seconde passe de la tâche 6 (lot 0b, 08/12) : les défauts mineurs 3 à 5 de la contre-épreuve et la règle de moyeu.
// Défaut 3 : la connexité de l'échange tournant suit la règle d'`arete` de monde.js dans les deux sens. Le cœur est au
// bout est de la veine : vers l'ouest (direction impaire), l'arête est rangée chez la voisine ; à l'est, il n'y a rien.
test('replis : échange tournant — cœur au bout d\'une veine coudée, pôles trouvés par les arêtes rangées chez la voisine', async () => {
  const { appelsReplis } = await import('../src/logique/structures/replis.js');
  const { departOnde } = appelsReplis({ echangeTournant: true });
  const d = mondeDessin(), { monde, org } = d, L = monde.L;
  const g1 = grain(d, 15, 20), g2 = grain(d, 35, 40);
  // veine coudée : du cœur (55, 40) vers l'ouest jusqu'à (35, 40), puis en diagonale vers (15, 20)
  veine(d, [[55, 40], [35, 40], [15, 20]], 40, 1); coeur(d, 55, 40);
  const H = org.etat.coeurs[0], c = H.cellule, centre = g => monde.etat.gisements[g].y * L + monde.etat.gisements[g].x;
  assert.equal(monde.proprio[c + 1], 0, 'rien à l\'est du cœur');
  monde.tic = 500; H.prochain = 500;
  const attendu = [c, centre(g1), c, centre(g2), c, centre(g1)];
  for (let r = 0; r < attendu.length; r++) { H.rang = r; assert.equal(departOnde(monde, org, 0, H), attendu[r], `pouls ${r}`); }
});

// Défaut 4 : l'effet de l'option veines dans l'étape elle-même : une veine sous un fort débit passe 1 200 sans l'option et
// reste dessous avec elle (l'étape des veines jouée seule, sur un gradient de fin de transport posé à la main).
test('replis : option veines — une veine qui passe 1 200 sans l\'option reste sous 1 200 avec elle (étape des veines)', async () => {
  const { appelsReplis } = await import('../src/logique/structures/replis.js');
  const { adapterVeines } = await import('../src/logique/veines.js');
  const { arete } = await import('../src/logique/monde.js');
  const essai = appels => {
    const monde = creerMonde({ largeur: 30, hauteur: 20, graine: 1 });
    installerRegles(monde, { structures: false, appels });
    const org = creerCorps(monde, { nom: 'essai', joueur: true }), L = monde.L, pf = monde.travail.phiFin[0];
    for (let x = 5; x <= 15; x++) { naitre(monde, org, 10 * L + x, 1); pf[10 * L + x] = 60 - 5 * x; }
    for (let x = 5; x < 15; x++) monde.D[arete(monde, 10 * L + x, 0)] = 1000;
    let m = 0;
    for (let t = 0; t < 3000; t++) { adapterVeines(monde); for (let x = 5; x < 15; x++) m = Math.max(m, monde.D[arete(monde, 10 * L + x, 0)]); }
    return m;
  };
  const sans = essai({}), avec = essai(appelsReplis({ veines: true }));
  assert.ok(sans > 1200, `sans l'option, D max ${sans}`);
  assert.ok(avec <= 1200, `avec l'option, D max ${avec}`);
  assert.ok(avec > 1000, `avec l'option, la veine monte encore vers sa cible (${avec})`);
});

// Défaut 5 : les tableaux de parcours de l'échange tournant sont créés avec la fonction quand la taille de la maille est
// donnée (le chargeur la connaît avant le monde), et ne sont jamais refaits pour une maille de cette taille.
test('replis : échange tournant — tableaux de parcours créés au chargement (taille de la maille donnée), jamais dans un tic', async () => {
  const { appelsReplis } = await import('../src/logique/structures/replis.js');
  const d = mondeDessin(), { monde, org } = d;
  const { departOnde } = appelsReplis({ echangeTournant: true }, { N: monde.N });
  assert.equal(departOnde.tailleTampons(), monde.N, 'créés avec la fonction');
  const t0 = departOnde.creations();
  grain(d, 15, 30); veine(d, [[15, 30], [55, 30]], 40, 1); coeur(d, 55, 30);
  const H = org.etat.coeurs[0]; monde.tic = 500; H.prochain = 500;
  for (let r = 0; r < 6; r++) { H.rang = r; departOnde(monde, org, 0, H); }
  assert.equal(departOnde.creations(), t0, 'aucun tableau créé pendant les battements');
});

// Règle de moyeu (§ 2.4, ligne « Seuils de détection ; structures rares ») : τDown × 3 à une jonction d'au moins 3 arêtes
// de D ≥ 0,25·Dmax. Lecture (Choix, au rapport) : une cellule de l'organisme d'où partent au moins 3 arêtes de D ≥
// 0,25·Dmax est une jonction ; ces arêtes-là (et elles seules) descendent 3 fois plus lentement. La règle est livrée en
// fonction (masqueMoyeu) ; son point d'appel dans veines.js (lot 0a) attend l'arrêt du directeur : l'option moyeu le dit.
test('replis : règle de moyeu — les arêtes fortes d\'une jonction de degré ≥ 3 sont marquées, et elles seules', async () => {
  const { masqueMoyeu, appelsReplis } = await import('../src/logique/structures/replis.js');
  const { arete } = await import('../src/logique/monde.js');
  const d = mondeDessin({ Dmax: 400 }), { monde, org } = d, L = monde.L;
  // une étoile à 3 branches fortes (D 150 ≥ 100) autour de (40, 30), une quatrième faible (D 50) ; une jonction de degré 2
  // forte à (20, 10)
  veine(d, [[30, 30], [40, 30], [50, 30]], 150, 1); veine(d, [[40, 30], [40, 40]], 150, 1); veine(d, [[40, 30], [40, 20]], 50, 1);
  veine(d, [[10, 10], [20, 10], [30, 10]], 300, 1);
  const masque = new Uint8Array(4 * monde.N);
  const n = masqueMoyeu(monde, org, masque);
  const j = 30 * L + 40, e = (i, dir) => arete(monde, i, dir);
  assert.equal(masque[e(j, 0)], 1, 'branche est'); assert.equal(masque[e(j, 1)], 1, 'branche ouest'); assert.equal(masque[e(j, 2)], 1, 'branche sud');
  assert.equal(masque[e(j, 3)], 0, 'branche nord, faible');
  assert.equal(masque[e(10 * L + 20, 0)], 0, 'degré 2 : rien');
  assert.equal(n, 3, 'trois arêtes marquées');
  // l'option moyeu, éteinte, ne met rien ; allumée, elle exige le point d'appel du directeur (absent : RangeError)
  assert.deepEqual(Object.keys(appelsReplis({ moyeu: false })), []);
  assert.throws(() => appelsReplis({ moyeu: true }), /moyeu/);
});
