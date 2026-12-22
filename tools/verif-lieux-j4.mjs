// PLASMODE v2 — l'outil des lieux des actes III et IV (cahier du J4, § 4.1 et § 4.9 ; un seul outil pour les sept lieux,
// sur le modèle de tools/verif-dedale.mjs). Lot L11, tâche 2 : le relevé du corps du Noir, lancé seul depuis l'état porté
// type, sans joueur et avec le scripté minimal. Lot L11, tâche 3 : le Scripté du Noir et ses variantes, le relevé de J4-47,
// le verdict, le levier suivant et le relevé du dessin.
//
//   nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante <v> [--graines a-b] [--duree t] [--essai <nom>] [--levier n]
//   node tools/verif-lieux-j4.mjs --verdict f.jsonl [g.jsonl …]      (J4-47 sur les lignes « complet » ; code 1 s'il manque)
//   node tools/verif-lieux-j4.mjs --prochain f1.jsonl f2.jsonl …     (les essais joués, dans l'ordre : le levier suivant)
//   nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --dessin [--levier n]   (porteeCone sur les murs du lieu chargé)
//
// `--levier n` (après la contre-épreuve de L11-3, m6) applique le levier n de LEVIERS_NOIR aux données lues (appliquerLevier,
// sur une copie ; noir.json n'est pas touché) avant de jouer ou de mesurer le dessin, et l'écrit à l'en-tête du relevé.
// Forme d'avant : `--levier n` n'écrivait que l'en-tête, le levier s'appliquait en éditant noir.json à la main.
//
// Variantes (VARIANTES) : sansJoueur (inerte) et minimal (le scripté minimal du J1), du lot L11-2 ; releve (le Scripté sans
// parade, J4-47 « avant tout réglage »), complet (le Scripté et sa parade), sansOeil et sansCalibre (les contournements de
// J4-54, parade comprise ; § 4.9.1) : le Scripté est src/interface/automates/politique-noir.js (tools/automates/scripte-noir.mjs).
//
// Sans --essai, les lignes vont à la sortie ; avec, elles s'ajoutent à docs/v2/j4/verif-<lieu>-<essai>.jsonl (en-tête
// d'abord, à la création du fichier, avec le levier de l'essai). Une ligne par partie : graine (de campagne), variante, duree,
// issue, ticGagne ; tic0 (cellules, jetons, trésor, gisements révélés au tic 0, après le départ pré-simulé) ; reveles (pour
// chaque gisement du lieu, le tic de la partie où il est révélé au joueur, 0 s'il l'est au tic 0, null jamais) ; listes (le
// tic où le k-ième gisement de la liste de l'objectif est vu, k = 1 à 8) ; M (matière M du joueur : trésor des cœurs, stock
// du corps, prélevé des calcites ; à chaque minute et à la fin) ; cellules (à chaque minute) ; azur (cellules d'Azur à la
// fin) ; matiere.ecartMax (l'écart relatif le plus grand de la matière de chaque nutriment au tic 0) ; empreinteFin. Pour le
// Scripté (lot L11-3, le relevé de J4-47) : front (à chaque minute, la plus grande distance, en cellules, d'une cellule du
// joueur au départ du lieu) ; parRonde (gisements de la liste vus à la fin de chaque ronde de 1 800 tics) ; eventail0 (sur la
// première trame lue : les Éventails du champ 15, code 17, et les sites sur un delta du champ 41, maturité et cartes) ;
// calcites (à chaque minute, pour chaque calcite : cellules du joueur dessus, et le D du chemin le plus large du cœur 0 à
// elle sur les veines du joueur, champ 5, null sans chemin) ; revenus (à chaque fin de pouls lue, le revenu S et M du
// pouls, champ 12) ; commandes (le compte par type des commandes du Scripté) ; voeuxOeil (les tics des vœux de l'Œil).
import { appendFileSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mondeDe } from '../src/jeu/partie.js';
import { matiere } from '../src/logique/monde.js';
import { partieSeuleActes34 } from '../src/jeu/campagne-actes34.js';
import {
  JOUEUR, CO_X, CO_Y, ST_TYPE, ST_X, ST_Y, ST_LARGEUR, ST_LIGNES, SG_PISTE, SG_TYPE, SG_X, SG_Y, SG_MATURITE, SG_CARTES, SG_LARGEUR,
  SG_LIGNES, VE_D, VE_LARGEUR, ARETE_DX, ARETE_DY, BI_REVENU, BI_LARGEUR, VIDE, TYPES_STRUCTURE, coderStructure,
} from '../src/interface/lecteur-trame.js';
import { jouerPartieActes34, lireLieuActes34 } from './arene-actes34.mjs';

/** Les variantes de l'outil, leur automate et les options du Scripté (lot L11-2 : sansJoueur, minimal ; lot L11-3 : le
 * Scripté). Forme d'avant (L11-2) : `{ sansJoueur: 'inerte', minimal: 'minimal' }`. */
export const VARIANTES = Object.freeze({
  sansJoueur: Object.freeze({ automate: 'inerte', options: null }),
  minimal: Object.freeze({ automate: 'minimal', options: null }),
  releve: Object.freeze({ automate: 'scripte', options: Object.freeze({ parade: false }) }),
  complet: Object.freeze({ automate: 'scripte', options: Object.freeze({ parade: true }) }),
  sansOeil: Object.freeze({ automate: 'scripte', options: Object.freeze({ parade: true, sansOeil: true }) }),
  sansCalibre: Object.freeze({ automate: 'scripte', options: Object.freeze({ parade: true, sansCalibre: true }) }),
});
/** Les leviers du Noir, dans l'ordre (§ 4.9.1, « Leviers ») ; le 5 seulement si sansOeil gagne. Le directeur tranche après
 * trois leviers sans succès (§ 4.1.2, règle 3). */
export const LEVIERS_NOIR = Object.freeze([
  Object.freeze({ numero: 1, texte: 'calcites rapprochées de 5 cellules du départ' }),
  Object.freeze({ numero: 2, texte: 'flocon 3 porté à 715 S' }),
  Object.freeze({ numero: 3, texte: 'vue portée à 8' }),
  Object.freeze({ numero: 4, texte: 'n abaissé à 5' }),
  Object.freeze({ numero: 5, texte: 'calcites éloignées de 5 cellules de toute odeur (si sansOeil gagne)' }),
]);
/** J4-47 : graines 1 à 10, victoire avant FIN_NOIR sur chacune. */
export const GRAINES_J447 = Object.freeze([1, 10]), FIN_NOIR = 7200, LEVIERS_MAX = 3;
/** Le cône de l'Œil (§ 3.12.2) : 125 (25 cellules, distance de Dial) ; la couronne d'un delta, r + 4,5 (deltas.js). */
export const PORTEE_CONE = 125, COURONNE = 4.5;
const MINUTE = 600, RONDE = 1800, POULS = 60, KM = 2, CALCITE = 'calcite', EVENTAIL = coderStructure(TYPES_STRUCTURE.delta, 1);

// la matière M du joueur : trésors de ses cœurs, et stock de ses cellules (réserve, stocks mobiles, chantier)
function matiereM(monde) {
  const org = monde.organismes[1];
  let tresor = 0, corps = 0;
  if (!org || monde.K <= KM) return { tresor, corps };
  for (const c of org.etat.coeurs) tresor += c.tresor[KM];
  const P = org.P, cap = P.capacite[KM], capV = P.capaciteVeine[KM], pv = monde.provision[KM], phi = monde.phi[KM], ch = monde.chantier[KM];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; corps += pv[i] + (cap * monde.m[i] + capV * monde.vol[i]) * phi[i] + ch[i]; }
  return { tresor, corps };
}
// le M prélevé des calcites du lieu (initial − reste, numéros du lieu)
const preleveCalcites = (monde, d) => d.gisements.filter(g => g.nature === 'calcite').reduce((s, g) => { const G = monde.etat.gisements[g.numero + 1]; return s + (G.initial - G.reste); }, 0);
const arrondi = v => Math.round(v * 1000) / 1000;

/** Le front du relevé : la plus grande distance euclidienne (cellules) d'une des `org.n` premières cellules de `org.liste` au
 * départ (x0, y0), sur une maille de largeur L ; 0 sans organisme. */
export function frontDuCorps(org, L, x0, y0) {
  let fr = 0;
  if (org) for (let a = 0; a < org.n; a++) { const i = org.liste[a], x = i % L, y = (i - x) / L; fr = Math.max(fr, Math.hypot(x - x0, y - y0)); }
  return fr;
}

/** Le D du chemin le plus large (le plus grand des minimums de D le long d'un chemin) du cœur 0 aux cellules `cibles`, sur
 * les arêtes du champ 5 entre deux cellules du joueur ; null sans chemin. */
export function cheminLePlusLarge(vue, cibles) {
  const W = vue.W, N = vue.N, pr = vue.proprio, ve = vue.veines, x0 = vue.coeurs[CO_X], y0 = vue.coeurs[CO_Y];
  if (!(x0 >= 0 && y0 >= 0)) return null;
  const s = y0 * W + x0, best = new Float64Array(N).fill(-1), fait = new Uint8Array(N), tas = [];
  const pousser = (i, b) => { if (b <= best[i]) return; best[i] = b; tas.push([b, i]); let k = tas.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (tas[p][0] >= tas[k][0]) break; [tas[p], tas[k]] = [tas[k], tas[p]]; k = p; } };
  const tirer = () => { const h = tas[0], f = tas.pop(); if (tas.length) { tas[0] = f; let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < tas.length && tas[a][0] > tas[m][0]) m = a; if (b < tas.length && tas[b][0] > tas[m][0]) m = b; if (m === k) break; [tas[m], tas[k]] = [tas[k], tas[m]]; k = m; } } return h; };
  if (pr[s] !== JOUEUR) return null;
  pousser(s, Infinity);
  const veut = new Set(cibles);
  while (tas.length) {
    const [b, i] = tirer(); if (fait[i]) continue; fait[i] = 1;
    if (veut.has(i)) return b === Infinity ? null : b;
    const x = i % W, y = (i - x) / W;
    for (let k = 0; k < 4; k++) {
      // l'arête k « avant » de i, puis la même arête vue de la voisine « arrière »
      for (const sens of [1, -1]) {
        const u = x + sens * ARETE_DX[k], v = y + sens * ARETE_DY[k]; if (u < 0 || v < 0 || u >= W || v >= vue.H) continue;
        const j = v * W + u; if (pr[j] !== JOUEUR || fait[j]) continue;
        const D = sens === 1 ? ve[i * VE_LARGEUR + VE_D + k] : ve[j * VE_LARGEUR + VE_D + k];
        if (D > 0) pousser(j, Math.min(b, D));
      }
    }
  }
  return null;
}
const cellulesDe = (g, L, H) => { const o = []; for (let y = Math.floor(g.y - g.rayon); y <= Math.ceil(g.y + g.rayon); y++) for (let x = Math.floor(g.x - g.rayon); x <= Math.ceil(g.x + g.rayon); x++) if (x >= 0 && y >= 0 && x < L && y < H && (x - g.x) ** 2 + (y - g.y) ** 2 <= g.rayon * g.rayon) o.push(y * L + x); return o; };

/** Joue une partie du relevé : lieu `d` (données), graine de campagne, variante ; rend sa ligne. */
export function releverPartie({ d, graine, variante, duree = null }) {
  if (!Object.hasOwn(VARIANTES, variante)) throw new RangeError(`relevé : variante « ${variante} » (${Object.keys(VARIANTES).join(', ')})`);
  const V = VARIANTES[variante], scripte = V.automate === 'scripte';
  const nG = d.gisements.length, liste = d.objectif && Array.isArray(d.objectif.gisements) ? d.objectif.gisements : [];
  const reveles = Array(nG).fill(null), minutes = [], parRonde = [], revenus = [], front = [], calcitesMin = [];
  const calcites = d.gisements.filter(g => g.nature === CALCITE), dx0 = d.depart ? d.depart.x : 0, dy0 = d.depart ? d.depart.y : 0;
  let m0 = null, tic0 = null, ecartMax = 0, eventail0 = null, ticDebut = null;
  const releverRevele = (monde, t) => { for (let g = 0; g < nG; g++) if (reveles[g] === null && ((monde.etat.gisementsReveles[g + 1] ?? 0) & 1) !== 0) reveles[g] = t; };
  const vus = () => liste.filter(g => reveles[g] !== null).length;
  const auDepart = P => {
    const monde = mondeDe(P), org = monde.organismes[1];
    m0 = Array.from({ length: monde.K }, (_, k) => matiere(monde, k));
    releverRevele(monde, 0);
    tic0 = { cellules: org.n, jetons: org.etat.jetons.length, tresor: Array.from(org.etat.coeurs[0].tresor, arrondi), reveles: reveles.map((t, g) => (t === 0 ? g : -1)).filter(g => g >= 0) };
  };
  const suivre = (P, ev, t) => {
    const monde = mondeDe(P);
    for (let k = 0; k < monde.K; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k])));
    releverRevele(monde, t + 1);
    if ((t + 1) % RONDE === 0) parRonde.push({ tic: t + 1, vus: vus() });
    if ((t + 1) % MINUTE === 0) {
      const M = matiereM(monde), org = monde.organismes[1];
      front.push(arrondi(frontDuCorps(org, monde.L, dx0, dy0)));
      minutes.push({ tic: t + 1, cellules: org ? org.n : 0, vus: vus(), M: { tresor: arrondi(M.tresor), corps: arrondi(M.corps), calcites: arrondi(preleveCalcites(monde, d)) } });
    }
  };
  // le relevé du Scripté, sur la vue qu'il lit (la trame n'est prise qu'une fois)
  const relever = (vue, distances, tic) => {
    if (ticDebut === null) {
      ticDebut = tic;
      const ev = [], sites = [];
      for (let r = 0; r < ST_LIGNES; r++) { const b = r * ST_LARGEUR; if (vue.structures[b] !== VIDE && vue.structures[b + ST_TYPE] === EVENTAIL) ev.push([vue.structures[b + ST_X], vue.structures[b + ST_Y]]); }
      for (let r = 0; r < SG_LIGNES; r++) { const b = r * SG_LARGEUR; if (vue.sitesOrgane[b + SG_PISTE] !== VIDE && vue.sitesOrgane[b + SG_TYPE] === TYPES_STRUCTURE.delta) sites.push({ site: r, x: vue.sitesOrgane[b + SG_X], y: vue.sitesOrgane[b + SG_Y], maturite: vue.sitesOrgane[b + SG_MATURITE], cartes: Array.from(vue.sitesOrgane.subarray(b + SG_CARTES, b + SG_CARTES + 3)) }); }
      eventail0 = { tic, eventails: ev, sitesDelta: sites };
    }
    if (tic % POULS === POULS - 1) revenus.push([tic, arrondi(vue.bilan[BI_REVENU]), arrondi(vue.bilan[2 * BI_LARGEUR + BI_REVENU])]);
    if ((tic + 1) % MINUTE === 0) {
      calcitesMin.push({ tic, calcites: calcites.map(c => { const cel = cellulesDe(c, vue.W, vue.H), n = cel.filter(i => vue.proprio[i] === JOUEUR).length; return { numero: c.numero, cellules: n, D: n > 0 ? cheminLePlusLarge(vue, cel) : null }; }) });
    }
  };
  const l = jouerPartieActes34({ source: d, graine, automate: V.automate, duree, auDepart, suivre, scripte: V.options ?? {}, relever: scripte ? relever : null, garder: true });
  const listes = liste.map(g => reveles[g]).filter(t => t !== null).sort((a, b) => a - b);
  const ligne = {
    lieu: d.nom, variante, graine, duree: l.duree, issue: l.issue, ticGagne: l.ticGagne, tic0, reveles, listes, vusFin: listes.length,
    minutes, M: minutes.length ? minutes[minutes.length - 1].M : null, cellulesFin: l.cellules, azurFin: l.azur,
    matiere: { ecartMax }, empreinte0: l.empreinte0, empreinteFin: l.empreinte, temps: arrondi(l.temps),
  };
  if (scripte) {
    const cmd = {}, voeux = [];
    for (const dec of l.automateGarde.decisions) for (const c of dec.commandes) { cmd[c.type] = (cmd[c.type] ?? 0) + 1; if (c.type === 'vouer' && c.carte === 'oeil') voeux.push(dec.tic); }
    Object.assign(ligne, { front, parRonde, eventail0, calcites: calcitesMin, revenus, commandes: cmd, voeuxOeil: voeux });
  }
  return ligne;
}

// ------------------------------------------------------------------------------------------------ verdict et leviers

/** J4-47 : les lignes « complet » des graines 1 à 10 ; ok si chacune est là et gagnée avant FIN_NOIR. Médiane des tics de
 * victoire (la chronique se recale sur elle). */
export function verdictNoir(lignes) {
  const [g0, g1] = GRAINES_J447, c = lignes.filter(l => l.variante === 'complet' && l.graine >= g0 && l.graine <= g1);
  const parGraine = new Map(c.map(l => [l.graine, l]));
  const gagnees = [], perdues = [], manquantes = [];
  for (let g = g0; g <= g1; g++) {
    const l = parGraine.get(g);
    if (l === undefined) manquantes.push(g);
    else if (l.ticGagne !== null && l.ticGagne !== undefined && l.ticGagne < FIN_NOIR) gagnees.push(g);
    else perdues.push(g);
  }
  const tics = c.filter(l => gagnees.includes(l.graine)).map(l => l.ticGagne).sort((a, b) => a - b);
  const mediane = tics.length === 0 ? null : tics.length % 2 ? tics[(tics.length - 1) / 2] : (tics[tics.length / 2 - 1] + tics[tics.length / 2]) / 2;
  return { critere: 'J4-47', graines: GRAINES_J447, ok: manquantes.length === 0 && perdues.length === 0, gagnees, perdues, manquantes, mediane };
}

/** Le levier suivant (§ 4.9.1 ; § 4.1.2) : `essais`, dans l'ordre joué, [{ levier (0 : la base), ok, sansOeilGagne }]. Rend
 * { levier: 0 } (l'essai de base d'abord), { levier: n } (le suivant), { levier: 5 } si sansOeil gagne, { levier: null }
 * (le verdict tient), ou { directeur: true } après LEVIERS_MAX leviers sans succès. */
export function prochainLevier(essais) {
  if (essais.length === 0) return { levier: 0 };
  const dernier = essais[essais.length - 1];
  if (dernier.sansOeilGagne && !essais.some(e => e.levier === 5)) return { levier: 5 };
  if (dernier.ok) return { levier: null };
  const faits = essais.filter(e => e.levier >= 1 && e.levier <= 4 && !e.ok).length;
  if (faits >= LEVIERS_MAX) return { directeur: true };
  const max = Math.max(0, ...essais.filter(e => e.levier <= 4).map(e => e.levier));
  return max >= 4 ? { directeur: true } : { levier: max + 1 };
}

/**
 * Les données du lieu `d` sous le levier n (§ 4.9.1, « Leviers » ; LEVIERS_NOIR), sur une copie : (0) la base ; (1) chaque
 * calcite rapprochée de 5 cellules du départ, sur la droite qui l'y mène, arrondie ; (2) le flocon 3 à 715 S (13 cellules
 * × 55) ; (3) la vue à 8 ; (4) n à 5, à l'objectif et à sa variante (Choix de la correction : la variante est l'objectif
 * sans calibre, § 4.9.1, son n suit) ; (5) refusé (RangeError) : « éloignées de 5 cellules de toute odeur » ne dit pas dans
 * quelle direction, au directeur. Un seul levier à la fois (le cumul n'est pas écrit au § 4.1.2 : au directeur).
 */
export function appliquerLevier(d, n) {
  if (!(Number.isInteger(n) && n >= 0 && n <= LEVIERS_NOIR.length)) throw new RangeError(`levier ${n}`);
  const c = structuredClone(d);
  if (n === 0) return c;
  if (d.nom !== 'noir') throw new RangeError(`levier ${n} : les leviers écrits sont ceux du Noir (lieu « ${d.nom} »)`);
  if (n === 1) {
    for (const g of c.gisements) {
      if (g.nature !== CALCITE) continue;
      const vx = c.depart.x - g.x, vy = c.depart.y - g.y, l = Math.hypot(vx, vy);
      g.x = Math.round(g.x + 5 * vx / l); g.y = Math.round(g.y + 5 * vy / l);
    }
  } else if (n === 2) c.gisements.find(g => g.numero === 3).parCellule = 55;
  else if (n === 3) c.vue = 8;
  else if (n === 4) { c.objectif.n = 5; if (c.objectifVariante) c.objectifVariante.n = 5; }
  else throw new RangeError(`levier 5 (« ${LEVIERS_NOIR[4].texte} ») : la fiche ne dit pas où poser les calcites ; au directeur`);
  return c;
}

// ------------------------------------------------------------------------------------------------ relevé du dessin

/**
 * La portée du cône de l'Œil sur le dessin du lieu (§ 3.12.2 ; deltas.js) : pour chaque calcite et chaque autre gisement g,
 * la plus courte distance de Dial (pas 5 et 7 ; un mur arrête, une diagonale entre deux coins de mur est fermée, comme
 * revelerDial de sol.js) d'une cellule du disque de g (`disque`), ou de sa couronne de rayon r + 4,5 (`couronne` : le plus
 * loin qu'une cellule d'un delta puisse être de son gisement), à une cellule de la calcite ; Infinity sans chemin ;
 * `porte` : couronne ≤ PORTEE_CONE (le meilleur cas : l'origine du cône au bord de la couronne, le cône tourné vers elle).
 * Après la contre-épreuve de L11-3 (D1) : « chaque autre gisement » comprend les autres calcites, car un delta naît sur la
 * couronne de tout gisement vivant et touché, sans filtre de nature (deltas.js ; etatSites de sites.js) ; une calcite n'est
 * jamais l'origine d'elle-même. Forme d'avant : `if (g.nature === CALCITE) continue;` (toute calcite sautée).
 */
export function porteeCone({ L, H, mur, gisements }) {
  const N = L * H, out = [], VX = [1, -1, 0, 0, 1, -1, 1, -1], VY = [0, 0, 1, -1, 1, -1, -1, 1];
  for (const c of gisements.filter(g => g.nature === CALCITE)) {
    const dist = new Float64Array(N).fill(Infinity), seaux = new Map();
    const poser = (i, d) => { if (d >= dist[i]) return; dist[i] = d; if (!seaux.has(d)) seaux.set(d, []); seaux.get(d).push(i); };
    for (const i of cellulesDe(c, L, H)) if (!mur[i]) poser(i, 0);
    for (let d = 0; seaux.size > 0; d++) {
      const s = seaux.get(d); if (s === undefined) continue; seaux.delete(d);
      for (const i of s) {
        if (dist[i] !== d) continue;
        const x = i % L, y = (i - x) / L;
        for (let v = 0; v < 8; v++) {
          const u = x + VX[v], w = y + VY[v]; if (u < 0 || w < 0 || u >= L || w >= H) continue;
          const j = w * L + u; if (mur[j] || mur[y * L + u] || mur[w * L + x]) continue;
          poser(j, d + (v < 4 ? 5 : 7));
        }
      }
    }
    for (const g of gisements) {
      if (g === c) continue;
      const min = cel => cel.reduce((m, i) => Math.min(m, dist[i]), Infinity);
      const disque = min(cellulesDe(g, L, H)), couronne = min(cellulesDe({ ...g, rayon: g.rayon + COURONNE }, L, H));
      out.push({ calcite: c.numero, gisement: g.numero, disque, couronne, porte: couronne <= PORTEE_CONE });
    }
  }
  return out;
}

/** Les options de la ligne de commande (voir l'en-tête). */
export function lireOptions(argv) {
  const o = { lieu: null, variante: null, graines: [1, 10], duree: null, essai: null, levier: 0, verdict: null, prochain: null, dessin: false };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a];
    if (v === '--verdict' || v === '--prochain') { o[v.slice(2)] = argv.slice(a + 1); break; }
    if (v === '--dessin') { o.dessin = true; continue; }
    const x = argv[++a];
    if (v === '--lieu') o.lieu = x;
    else if (v === '--variante') o.variante = x;
    else if (v === '--graines') { const [g0, g1] = x.split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--duree') o.duree = Number(x);
    else if (v === '--essai') o.essai = x;
    else if (v === '--levier') o.levier = Number(x);
    else throw new RangeError(`verif-lieux-j4 : option inconnue ${v}`);
  }
  if (o.verdict !== null || o.prochain !== null) return o;
  if (o.lieu === null || (o.variante === null && !o.dessin)) throw new RangeError('verif-lieux-j4 : --lieu et --variante (ou --dessin) sont requis');
  if (o.essai !== null && !/^[a-z0-9-]+$/.test(o.essai)) throw new RangeError(`verif-lieux-j4 : essai « ${o.essai} » (minuscules, chiffres, tirets)`);
  if (!(Number.isInteger(o.levier) && o.levier >= 0 && o.levier <= LEVIERS_NOIR.length)) throw new RangeError(`verif-lieux-j4 : levier ${o.levier}`);
  return o;
}

/** Les données que l'outil joue ou mesure : le lieu des options, sous le levier des options (appliquerLevier). */
export const lieuDesOptions = o => appliquerLevier(lireLieuActes34(o.lieu), o.levier);

// les lignes d'un relevé (l'en-tête mis à part)
const lireReleve = f => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(t => JSON.parse(t));

async function principal() {
  const o = lireOptions(process.argv.slice(2));
  if (o.verdict !== null) {
    const v = verdictNoir(o.verdict.flatMap(lireReleve).filter(l => !l.entete));
    console.log(JSON.stringify(v)); console.log(`@@ verdict ${JSON.stringify(v)}`);
    process.exitCode = v.ok ? 0 : 1; return;
  }
  if (o.prochain !== null) {
    const essais = o.prochain.map(f => { const L = lireReleve(f), e = L.find(l => l.entete), lignes = L.filter(l => !l.entete); return { levier: e && e.entete.levier !== undefined ? e.entete.levier : 0, ok: verdictNoir(lignes).ok, sansOeilGagne: lignes.some(l => l.variante === 'sansOeil' && l.ticGagne !== null && l.ticGagne < FIN_NOIR) }; });
    const p = prochainLevier(essais);
    console.log(JSON.stringify({ essais, prochain: p, levier: p.levier ? LEVIERS_NOIR.find(l => l.numero === p.levier) : null })); return;
  }
  const d = lieuDesOptions(o);
  if (o.dessin) {
    const monde = mondeDe(partieSeuleActes34(structuredClone(d), { graine: 1 }));
    for (const e of porteeCone({ L: monde.L, H: monde.H, mur: monde.mur, gisements: d.gisements })) console.log(`@@ dessin ${JSON.stringify(e)}`);
    return;
  }
  const fichier = o.essai === null ? null : fileURLToPath(new URL(`../docs/v2/j4/verif-${o.lieu}-${o.essai}.jsonl`, import.meta.url));
  const ecrire = l => { const t = JSON.stringify(l); if (fichier) appendFileSync(fichier, t + '\n'); else console.log(t); };
  if (fichier && !existsSync(fichier)) writeFileSync(fichier, JSON.stringify({ entete: { outil: 'tools/verif-lieux-j4.mjs', lieu: o.lieu, essai: o.essai, levier: o.levier, porte: 'etatPorteType(3)', note: 'graine de campagne ; la graine du lieu est graineDuLieu(graine, 10) ; temps en s, sous charge' } }) + '\n');
  for (let g = o.graines[0]; g <= o.graines[1]; g++) ecrire(releverPartie({ d, graine: g, variante: o.variante, duree: o.duree }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch(e => { console.error(e instanceof RangeError ? e.message : e); process.exit(2); });
}
