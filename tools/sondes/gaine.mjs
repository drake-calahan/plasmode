// PLASMODE v2 — sonde de la gaine (décisions 73 d et 77 du cahier du J3 ; lot-c1.md § 12.5 et § 13). Versée au dépôt
// par la décision 78 (f) : toute sonde dont un rapport cite les chiffres est au dépôt, avec un essai de fumée
// (tests/outils-diagnostic.test.mjs). Réécrite d'après la sonde d'origine de la tâche C1c (sonde-de.mjs, hors dépôt) :
// mêmes scènes, mêmes échantillons, mêmes colonnes ; s'y ajoutent les trois candidats de la décision 77 et le compte
// des gaines réelles (typeTissu = 6) sous la règle du dépôt lu.
//
// Usage : node tools/sondes/gaine.mjs [<dépôt>] [scenes|eveil|bande|disque3|tout] [--court] [--json] [--sans-structures]
//                                      [--diviseur=<x>]
//   <dépôt> : la racine du dépôt dont on lit src/ (par défaut, celui de la sonde) ; une copie jetable dont la règle de
//   la gaine est changée se mesure ainsi avec la même sonde. scenes : les cinq scènes dessinées du tableau de lot-c1.md
//   § 12.5 ; eveil : la sixième ; bande : la bande nourrie seule, sans montage, 3 000 tics (gaines et greniers ; le
//   grenier sans montage de lot-c1.md § 12.10, point 5 ; et grenierT de ses 8 cellules, de x = 2 à 9) ; tout : scenes
//   puis eveil. disque3 : le petit corps nourri à deux dimensions de la décision 80 (tâche C1e) : un disque de rayon 3
//   (29 cellules) sur un gisement de S et de P de rayon 1 (5 cellules), sans murs, nourri 1 200 tics sans montage,
//   échantillonné tous les 100 tics, après une ligne de scène ; puis la ligne du jugement (1') : gaines sur cellules aux
//   tics 599, 899 et 1 199, tenu si au plus la moitié à chacun (pas sous --court). Les copies jetables des candidats se
//   font par tools/sondes/gaine-candidat.mjs. --court : 100 tics par scène (200
//   pour le disque, 300 pour la bande et le disque de rayon 3), 600 tics d'Éveil (essai de fumée). --json : une ligne JSON par échantillon.
//   --sans-structures : les scènes dessinées posées sans les structures, comme les essais (la colonne c3 vaut alors 0).
//   --diviseur=<x> : une colonne de plus, cx et cxQ, pour D > max(25 ; Dmax/x) (exploration hors décision).
//
// Lecture seule de l'état (la sonde ne change aucune règle) : à chaque échantillon, pour le corps du joueur, le nombre
// de cellules qui ont une arête interne passant chaque critère, et la part des arêtes internes (les 8 directions) au-
// dessus de chaque seuil. Dmax : la plus grande conductance des arêtes internes du corps au même tic. Critères :
//   ancien : |Qm[S]| > 0,1 ou D > 25 (J3-04 tel qu'écrit au lot C1b) ; regle73d : |Qm[S]| > 0,1 ou D > Dmax/4 ;
//   dRel : D > Dmax/4 seul ; qm : |Qm[S]| > 0,1 seul ; d25 : D > 25 seul ;
//   c1 : D > max(25 ; Dmax/4) (candidat i) ; c2 : D > max(25 ; Dmax/2) (candidat ii) ;
//   c3 : D > 25 et la cellule dans l'empreinte d'une structure tronc visible (candidat iii ; structures du J1, lues par
//   lireStructures ; les scènes dessinées sont posées avec les structures pour cette colonne seule, voir plus bas) ;
//   c1Q, c2Q, c3Q : le candidat et la qualité des voisines (inhibition latérale, Q = 0,65·moyenne + 0,35·min des q bornés
//   à 1 des voisines vivantes de l'organisme, au moins TISSUS_PASSIFS.seuilQ), q étant max sur les arêtes de D / seuil ;
//   gaines, greniers : les cellules dont le type est gaine (6), grenier (5) sous la règle du dépôt lu ; troncs : les
//   cellules dans l'empreinte d'un tronc visible.
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { sansS1 } from '../moteurs/lieux-s1.js';

const args = process.argv.slice(2);
const options = new Set(args.filter(a => a.startsWith('--')));
const pos = args.filter(a => !a.startsWith('--'));
const R = pos[0] ?? fileURLToPath(new URL('../..', import.meta.url));
const quoi = pos[1] ?? 'tout';
const court = options.has('--court'), json = options.has('--json');
const optDiv = [...options].find(o => o.startsWith('--diviseur=')), diviseur = optDiv ? Number(optDiv.slice(11)) : null;
const connues = o => ['--court', '--json', '--sans-structures'].includes(o) || o === optDiv;
if (!['scenes', 'eveil', 'bande', 'disque3', 'tout'].includes(quoi) || ![...options].every(connues) || (diviseur !== null && !(diviseur > 0))) {
  console.error('usage : node tools/sondes/gaine.mjs [<dépôt>] [scenes|eveil|bande|disque3|tout] [--court] [--json] [--sans-structures] [--diviseur=<x>]');
  process.exit(2);
}
const src = f => pathToFileURL(`${R}/src/${f}`).href;

const { creerMonde, avancer, arete } = await import(src('logique/monde.js'));
const { installerRegles } = await import(src('logique/regles.js'));
const { creerCorps, naitre } = await import(src('logique/corps.js'));
const { poserGisement } = await import(src('logique/sol.js'));
const { placerCoeur } = await import(src('logique/coeur.js'));
const { REGLAGE_CONTACT } = await import(src('logique/contact.js'));
const { TISSUS_PASSIFS } = await import(src('logique/parametres.js'));
const { lireStructures } = await import(src('logique/structures/api.js'));

const GAINE = 6, GRENIER = 5;
const structuresLues = [];
// les cellules dans l'empreinte d'une structure tronc visible de l'organisme (rien si l'organisme n'a pas de structures)
function cellulesTronc(monde, org) {
  const S = new Set();
  if (!org.structEtat) return S;
  const n = lireStructures(monde, org, structuresLues);
  for (let s = 0; s < n; s++) { const o = structuresLues[s]; if (o.type === 'tronc') for (const i of o.cellules) S.add(i); }
  return S;
}

function mesurer(monde, org) {
  const { proprio, voisin, D } = monde, Qm = monde.Qm[0], id = org.id, liste = org.liste, n = org.n;
  let Dmax = 0;
  for (let a = 0; a < n; a++) { const i = liste[a]; for (let d = 0; d < 8; d++) if (proprio[i + voisin[d]] === id) { const e = arete(monde, i, d); if (D[e] > Dmax) Dmax = D[e]; } }
  const s1 = Math.max(25, Dmax / 4), s2 = Math.max(25, Dmax / 2), sx = diviseur === null ? Infinity : Math.max(25, Dmax / diviseur), tronc = cellulesTronc(monde, org);
  const c = { ancien: 0, regle73d: 0, dRel: 0, qm: 0, d25: 0, c1: 0, c2: 0, c3: 0, c1Q: 0, c2Q: 0, c3Q: 0, gaines: 0, greniers: 0, troncs: 0 };
  if (diviseur !== null) { c.cx = 0; c.cxQ = 0; }
  const ar = { dRel: 0, d25: 0, c1: 0, c2: 0 };
  let nAr = 0;
  const q1 = new Map(), q2 = new Map(), q3 = new Map(), qx = new Map();
  for (let a = 0; a < n; a++) {
    const i = liste[a], estTronc = tronc.has(i);
    let fa = false, fr = false, fd = false, fq = false, f25 = false, f1 = false, f2 = false, fx = false, m1 = 0, m2 = 0, m3 = 0, mx = 0;
    for (let d = 0; d < 8; d++) {
      if (proprio[i + voisin[d]] !== id) continue;
      const e = arete(monde, i, d), q = Math.abs(Qm[e]) > 0.1, De = D[e];
      const dr = De > Dmax / 4, d25 = De > 25, e1 = De > s1, e2 = De > s2;
      nAr++; if (dr) ar.dRel++; if (d25) ar.d25++; if (e1) ar.c1++; if (e2) ar.c2++;
      fq ||= q; fd ||= dr; f25 ||= d25; fa ||= q || d25; fr ||= q || dr; f1 ||= e1; f2 ||= e2; fx ||= De > sx;
      m1 = Math.max(m1, De / s1); m2 = Math.max(m2, De / s2); m3 = Math.max(m3, estTronc ? De / 25 : 0); mx = Math.max(mx, De / sx);
    }
    c.ancien += fa; c.regle73d += fr; c.dRel += fd; c.qm += fq; c.d25 += f25; c.c1 += f1; c.c2 += f2; c.c3 += estTronc && f25;
    c.gaines += monde.typeTissu[i] === GAINE; c.greniers += monde.typeTissu[i] === GRENIER; c.troncs += estTronc;
    if (diviseur !== null) c.cx += fx;
    q1.set(i, m1); q2.set(i, m2); q3.set(i, m3); qx.set(i, mx);
  }
  // la qualité des voisines, comme tissu.js (qualite) : 0,65·moyenne + 0,35·min des q bornés à 1 ; 0 sans voisine
  const qualite = (i, qs) => {
    let s = 0, mn = 1, k = 0;
    for (let d = 0; d < 8; d++) { const j = i + voisin[d]; if (proprio[j] !== id) continue; const v = Math.min(1, qs.get(j)); s += v; if (v < mn) mn = v; k++; }
    return k === 0 ? 0 : TISSUS_PASSIFS.poidsMoyenne * (s / k) + TISSUS_PASSIFS.poidsMinimum * mn;
  };
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    if (q1.get(i) > 1 && qualite(i, q1) >= TISSUS_PASSIFS.seuilQ) c.c1Q++;
    if (q2.get(i) > 1 && qualite(i, q2) >= TISSUS_PASSIFS.seuilQ) c.c2Q++;
    if (q3.get(i) > 1 && qualite(i, q3) >= TISSUS_PASSIFS.seuilQ) c.c3Q++;
    if (diviseur !== null && qx.get(i) > 1 && qualite(i, qx) >= TISSUS_PASSIFS.seuilQ) c.cxQ++;
  }
  const part = x => Math.round(100 * x / Math.max(1, nAr));
  return { n, Dmax, c, aretes: { dRel: part(ar.dRel), d25: part(ar.d25), c1: part(ar.c1), c2: part(ar.c2) } };
}

function ecrire(scene, tic, g) {
  if (json) { console.log(JSON.stringify({ scene, tic, n: g.n, Dmax: Number(g.Dmax.toFixed(3)), ...g.c, aretes: g.aretes, ...(g.grenierT ? { grenierT: g.grenierT } : {}) })); return; }
  const c = g.c, a = g.aretes;
  console.log(`${scene}\ttic ${tic}\tn ${g.n}\tDmax ${g.Dmax.toFixed(2)}\tancien ${c.ancien}\tregle73d ${c.regle73d}\tDrel ${c.dRel}\t|Qm| ${c.qm}\tD25 ${c.d25}`
    + `\tc1 ${c.c1}\tc2 ${c.c2}\tc3 ${c.c3}\tc1Q ${c.c1Q}\tc2Q ${c.c2Q}\tc3Q ${c.c3Q}\tgaines ${c.gaines}\tgreniers ${c.greniers}\ttroncs ${c.troncs}`
    + `\taretes>Dmax/4 ${a.dRel}%\taretes>25 ${a.d25}%\taretes>c1 ${a.c1}%\taretes>c2 ${a.c2}%`
    + (diviseur !== null ? `\tc(Dmax/${diviseur}) ${c.cx}\tc(Dmax/${diviseur})Q ${c.cxQ}` : '')
    + (g.grenierT ? `\tgrenierT ${g.grenierT.join(' ')}` : ''));
}

// les scènes dessinées de tests/tissus-passifs.test.mjs : un monde W × H tout en murs sauf les cellules ouvertes, K = 2,
// acte II ; corps à m = 1, stocks à 1, sans périssable ni exploratrice, cœur sur la première cellule. Les structures sont
// posées (leur passe ne lit et n'écrit que ses propres champs, la physique ne les lit pas : la colonne c3 en a besoin ;
// l'essai de fumée vérifie que les autres colonnes ne changent pas sans elles, option --sans-structures)
const avecStructures = !options.has('--sans-structures');
function mondeClos(W, H, ouvertes) {
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  for (let i = 0; i < W * H; i++) monde.mur[i] = 1;
  for (const [x, y] of ouvertes) monde.mur[y * W + x] = 0;
  installerRegles(monde, avecStructures ? {} : { structures: false }); monde.etat.acte = 2;
  return monde;
}
function corps(monde, nom, cel, { joueur = true, souche = null } = {}) {
  const org = creerCorps(monde, { nom, joueur, surcharges: { gExploratrice: 0, perte: [0, 0] } });
  if (souche) org.etatJ2.souche = souche;
  const cs = cel.map(([x, y]) => y * monde.L + x);
  for (const i of cs) { naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.phi[1][i] = 1; }
  placerCoeur(monde, org, cs[0]);
  return { org, cs };
}
const gis = (monde, cel) => { for (const [x, y] of cel) for (const k of [0, 1]) poserGisement(monde, { k, x, y, rayon: 0, quantite: 50, richesse: 1.5, odorat: 0 }); };
// (cs : des cellules dont on rend aussi grenierT, dans leur ordre)
// (rend les échantillons, { tic, n, gaines, … })
function jouer(nom, monde, org, tics, pas = 100, cs = null) {
  const vus = [];
  for (let t = 0; t < tics; t++) {
    avancer(monde); monde.evenements.length = 0;
    if (monde.tic % pas === 0) { const g = mesurer(monde, org); if (cs) g.grenierT = cs.map(i => monde.grenierT[i]); ecrire(nom, monde.tic - 1, g); vus.push({ tic: monde.tic - 1, n: g.n, gaines: g.c.gaines }); }
  }
  return vus;
}
const borne = t => (court ? Math.min(t, 100) : t);

REGLAGE_CONTACT.mordant = 0;
if (quoi === 'tout' || quoi === 'scenes') {
  { // (1) la bande nourrie de J3-04, sans montage, sur gisements
    const A = []; for (let x = 2; x <= 9; x++) A.push([x, 2]);
    const monde = mondeClos(12, 5, A); gis(monde, A); const { org } = corps(monde, 'bande', A);
    jouer('bande-nourrie', monde, org, borne(900));
  }
  { // (2) le front d'une colonne et le front adossé de 2 colonnes (points 1 et 2 de J3-04), rivale immobile de souche 3
    for (const col of [1, 2]) {
      const A = [], B = []; if (col === 2) for (let y = 2; y <= 7; y++) A.push([1, y]); for (let y = 2; y <= 7; y++) A.push([2, y]); for (let y = 1; y <= 8; y++) B.push([3, y]);
      const monde = mondeClos(6, 10, [...A, ...B]); gis(monde, [...A, ...B]);
      const { org } = corps(monde, 'front', A); corps(monde, 'rivale', B, { joueur: false, souche: 3 });
      jouer(`front-${col}col`, monde, org, borne(600));
    }
  }
  { // (3) la plaque 3 × 3 du point 4, sans veine tenue
    const A = []; for (let y = 2; y <= 4; y++) for (let x = 2; x <= 4; x++) A.push([x, y]);
    const monde = mondeClos(7, 7, A); gis(monde, A); const { org } = corps(monde, 'plaque', A);
    jouer('plaque', monde, org, borne(600));
  }
  { // (4) un corps nourri plus grand : un disque de rayon 5 sur un gisement de S et de P de rayon 2 au centre, sans murs
    const W = 30, H = 30, A = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 15) ** 2 + (y - 15) ** 2 <= 25) A.push([x, y]);
    const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
    installerRegles(monde, avecStructures ? {} : { structures: false }); monde.etat.acte = 2;
    const { org } = corps(monde, 'disque', [[15, 15], ...A.filter(([x, y]) => !(x === 15 && y === 15))]);
    for (const k of [0, 1]) poserGisement(monde, { k, x: 15, y: 15, rayon: 2, quantite: 200, richesse: 1.5, odorat: 0 });
    jouer('disque-r5', monde, org, court ? 200 : 1200, 200);
  }
}
if (quoi === 'disque3') {
  // (décision 80 du J3) un disque de rayon 3 centré en (15, 15), dans un monde de 30 × 30 sans murs, cœur au centre, sur
  // un gisement de S et de P de rayon 1 (200 par cellule, richesse 1,5) ; nourri 1 200 tics, sans montage
  const W = 30, H = 30, A = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x - 15) ** 2 + (y - 15) ** 2 <= 9) A.push([x, y]);
  const monde = creerMonde({ largeur: W, hauteur: H, graine: 1, nutriments: 2 });
  installerRegles(monde, avecStructures ? {} : { structures: false }); monde.etat.acte = 2;
  const { org } = corps(monde, 'disque3', [[15, 15], ...A.filter(([x, y]) => !(x === 15 && y === 15))]);
  for (const k of [0, 1]) poserGisement(monde, { k, x: 15, y: 15, rayon: 1, quantite: 200, richesse: 1.5, odorat: 0 });
  let gis = 0; for (let i = 0; i < monde.N; i++) gis += monde.gisement[i] !== 0;
  const tics = 1200, tete = { scene: 'disque-r3', cellules: org.n, gisement: gis, tics };
  console.log(json ? JSON.stringify(tete) : `disque-r3\tscène : ${org.n} cellules, gisement de ${gis} cellules (S et P), ${tics} tics`);
  const vus = jouer('disque-r3', monde, org, court ? 300 : tics, 100);
  const juges = vus.filter(v => [599, 899, 1199].includes(v.tic));
  if (juges.length === 3) {
    const tenu = juges.every(v => 2 * v.gaines <= v.n);
    if (json) console.log(JSON.stringify({ scene: 'disque-r3', jugement: "1'", tics: juges.map(v => v.tic), gaines: juges.map(v => v.gaines), n: juges.map(v => v.n), tenu }));
    else console.log(`disque-r3\tjugement (1') : ${juges.map(v => `tic ${v.tic} : ${v.gaines}/${v.n}`).join(' ; ')} : ${tenu ? 'tenu' : 'non tenu'}`);
  }
}
if (quoi === 'bande') { // la bande nourrie de J3-04, sans montage, sur gisements, 3 000 tics
  const A = []; for (let x = 2; x <= 9; x++) A.push([x, 2]);
  const monde = mondeClos(12, 5, A); gis(monde, A); const { org, cs } = corps(monde, 'bande', A);
  jouer('bande-3000', monde, org, court ? 300 : 3000, 100, cs);
}
if (quoi === 'tout' || quoi === 'eveil') {
  // (5) une partie d'Éveil (les commandes de tests/partie.test.mjs : Appel de F1 au tic 0, étendue au tic 150…), 3 000
  // tics, échantillonnée tous les 300 ; acte I, K = 1 : la règle des tissus passifs n'y joue pas, les critères seuls
  const { creerPartie, soumettreJoueur, avancerPartie, mondeDe } = await import(src('jeu/partie.js'));
  // (S1 : la partie publiée se rejoue sur Éveil d'avant S1)
  const eveil = sansS1(JSON.parse(readFileSync(`${R}/src/logique/lieux/eveil.json`, 'utf8')));
  const P = creerPartie(eveil), monde = mondeDe(P);
  const C = [[0, { type: 'appeler', x: 68, y: 52, typeAppel: 'gisement' }], [150, { type: 'appeler', x: 40, y: 60, typeAppel: 'etendue' }], [420, { type: 'rappeler', tout: true }], [480, { type: 'appeler', x: 30, y: 40, typeAppel: 'etendue' }]];
  const joueur = () => monde.organismes.find(o => o && o.joueur);
  const fin = court ? 600 : 3000;
  while (monde.tic < fin) {
    for (const [t, c] of C) if (t === monde.tic) soumettreJoueur(P, c);
    avancerPartie(P, 1);
    if (monde.tic % 300 === 0) ecrire('eveil', monde.tic - 1, mesurer(monde, joueur()));
  }
}
