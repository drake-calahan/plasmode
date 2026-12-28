// PLASMODE v2 — ce que la carte de fin du Détour dit de ta partie (lot T2b-11, le huitième joueur neuf, nº 9 : « elle ne parle ni de mon détour, ni de ma Poussée, ni du chemin cassé »).
// À chaque coupe du scalpel, lu dans la seule trame : ce qui s'est détaché, et le second chemin déjà rompu qui l'aurait tenu (boucle.js) ; ou, rien de détaché, le passage de ton Relier qui contourne
// la coupe, ou l'autre chemin. Puis, d'une part détachée, quand elle est recousue et par quoi. ressenti.js le nourrit ; textes/fins.js (lignesDetour) l'écrit.
import { JOUEUR, VIDE, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_LARGEUR, EV_LIGNES, EP_NUMERO, EP_X, EP_Y, EP_T0, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, CO_X, CO_Y, CO_REPU, REPU_PROVISOIRE, CO_LARGEUR,
  CO_LIGNES, GENRES_ANNONCE, OBJECTIFS, OB_ID, OB_PROGRES, OB_ETAPE, OB_GISEMENT, GI_NUMERO, GI_LARGEUR, PP_N, PP_PREMIER } from './lecteur-trame.js';
import { DETOUR_BOUCLE } from './boucle.js';
import { cheminRelier } from './relier.js';
import { gisementDe, observateurDe } from './vue-ecran.js';

/** Une part détachée se dit dès tant de cellules (comme « Rompu ici », ROMPU_MIN de ressenti.js), ou dès qu'elle emporte le flocon riche. */
export const PART_MIN = 5;
/** Un Appel posé après la coupe a recousu la part s'il est à tant de cases au plus de la cellule qui la rejoint. */
export const PRES_APPEL = 8;
const DX = [1, -1, 0, 0, 1, -1, 1, -1], DY = [0, 0, 1, -1, 1, 1, -1, -1];
/**
 * (Lot T2b-12, décision 226 c) Le flocon riche depuis la première coupe, lu au progrès de l'objectif (champ 14 : un multiple de 500 millièmes quand il est délié). `S.lache` : il a été vu délié ;
 * `S.perdu` : il l'était à la dernière trame d'avant la victoire. `premiere` : la première trame vue ; reprise d'une sauvegarde après la coupe, elle ne dit pas ce qui l'a précédée, et « resté relié »
 * ne se dit pas. compte-detour.js le garde pour la carte de fin, carnet.js pour sa ligne.
 */
export function suivreFlocon(vue, premiere, S) {
  const O = vue.objectif, p = O[OB_PROGRES]; if ((O[OB_ID] | 0) !== OBJECTIFS.relie || O[OB_ETAPE] < 1) return;
  if (premiere) S.lache = true;
  if (p < 1000) { S.perdu = p % 500 === 0; if (S.perdu) S.lache = true; }
}
/** Les ruptures d'un second chemin qu'on garde, les dernières. */
const ROMPUS_MAX = 12;

/**
 * Le suivi d'une partie : `trame(vue, perdue)` à chaque trame, dans l'ordre (`perdue` : la boucle perdue à ce tic, ou null ; `boucles` : son suivi, creerBoucles) ; `compte.coupes`, une ligne par coupe dont il
 * y a quelque chose à dire, `{ genre, t }` : 'detache' ({ n, flocon, rompu : le tic où le second chemin s'est rompu, −1 sinon, recousue : son tic, −1 sinon, reste : combien de ses cellules, par : 'poussee',
 * 'relier', 'appel' ou null }), 'contourne' ({ pose : le tic de ton ordre, entier : rien ne s'est détaché }), 'second' ; `compte.lache` et `compte.perdu` : le flocon riche depuis la première coupe (suivreFlocon).
 */
export function creerCompteDetour(boucles) {
  const compte = { coupes: [], lache: false, perdu: false }, passages = new Map(), epingles = new Int32Array(EP_LIGNES * EP_LARGEUR), O = {}; let rompus = [], attente = [], avant = null, file = null, d = null, dernier = -1, suite = false;
  function vider() { compte.coupes.length = 0; compte.lache = false; compte.perdu = false; passages.clear(); rompus = []; attente = []; suite = false; }
  function pas(vue, i, v) {
    const { W, H, proprio: P } = vue, x = i % W, y = (i - x) / W, a = x + DX[v], b = y + DY[v];
    return a < 0 || b < 0 || a >= W || b >= H || (v >= 4 && (P[y * W + a] > JOUEUR || P[b * W + x] > JOUEUR)) ? -1 : b * W + a;
  }
  // dans `d`, les pas dans `corps` (JOUEUR : à toi) depuis les `n` premières cellules de `file` ; −1 là où l'on ne va pas. `non` : des cellules qu'on ne passe pas
  function etendre(vue, n, corps = vue.proprio, non = null) {
    d.fill(-1); for (let q = 0; q < n; q++) d[file[q]] = 0;
    for (let q = 0; q < n; q++) for (let v = 0; v < 8; v++) { const j = pas(vue, file[q], v); if (j >= 0 && d[j] < 0 && corps[j] === JOUEUR && (non === null || !non.includes(j))) { d[j] = d[file[q]] + 1; file[n++] = j; } }
  }
  // ce qui tient à ton cœur ; un second cœur, né dans une part coupée, n'est pas lui
  function tenir(vue, corps = vue.proprio, non = null) {
    let n = 0;
    for (let b = 0; b < CO_LIGNES * CO_LARGEUR; b += CO_LARGEUR) if (vue.coeurs[b + CO_X] >= 0 && (vue.coeurs[b + CO_REPU] & REPU_PROVISOIRE) === 0) file[n++] = vue.coeurs[b + CO_Y] * vue.W + vue.coeurs[b + CO_X];
    etendre(vue, n, corps, non);
  }
  function coupe(vue) {
    const P = vue.proprio, t = vue.tic, mortes = []; observateurDe(vue, O);
    for (let k = 0; k < O.n; k++) if (O.annonces[k].genre === GENRES_ANNONCE.prelevement && O.annonces[k].tEffet === t) for (const c of O.annonces[k].cellules) if (c >= 0 && avant[c] === JOUEUR && P[c] !== JOUEUR) mortes.push(c);
    for (const q of rompus) for (const m of mortes) q.corps[m] = 0;
    tenir(vue); const lie = Int32Array.from(d), bords = [], part = new Uint8Array(vue.N); let n = 0;
    for (const m of mortes) for (let v = 0; v < 8; v++) { const j = pas(vue, m, v); if (j < 0 || P[j] !== JOUEUR) continue; if (lie[j] >= 0) { if (!bords.includes(j)) bords.push(j); } else if (part[j] === 0) { part[j] = 1; file[n++] = j; } }
    if (bords.length === 0) return;   // la coupe a pris un morceau qui ne tenait déjà plus à ton cœur
    for (let q = 0; q < n; q++) for (let v = 0; v < 8; v++) { const j = pas(vue, file[q], v); if (j >= 0 && P[j] === JOUEUR && part[j] === 0) { part[j] = 1; file[n++] = j; } }
    let pris = 0, garde = 0;
    for (let i = 0; i < vue.N; i++) if (P[i] === JOUEUR && riche(vue, i)) { pris += part[i]; garde += lie[i] >= 0 ? 1 : 0; }
    const flocon = pris > 0 && garde === 0;
    if (n >= PART_MIN || flocon) {
      const une = file[0], r = rompus.findLast(q => aurait(vue, q, une)), o = { genre: 'detache', t, n, flocon, rompu: r?.t ?? -1, recousue: -1, reste: 0, par: null };
      compte.coupes.push(o); attente.push({ o, part }); return;
    }
    if (bords.length < 2) return;
    file[0] = bords[0]; etendre(vue, 1); let b = bords[0]; for (const j of bords) if (d[j] > d[b]) b = j;
    const court = d[b]; let mieux = null, gain = 0;
    for (const p of passages.values()) {
      file[0] = bords[0]; etendre(vue, 1, P, p.cellules); const long = d[b] < 0 ? Infinity : d[b];
      if (long >= DETOUR_BOUCLE && long - court > gain) { gain = long - court; mieux = p; }
    }
    if (mieux !== null) compte.coupes.push({ genre: 'contourne', t, pose: mieux.pose, entier: n === 0 }); else if (court >= DETOUR_BOUCLE) compte.coupes.push({ genre: 'second', t });
  }
  // le second chemin `q`, rompu avant la coupe, aurait-il tenu la cellule `c` ? Ton corps d'aujourd'hui avec celui d'avant sa rupture (`corps`, sans ce que le scalpel a pris depuis) la tient, et ne la
  // tient plus sans les cellules mortes ce tic-là
  function aurait(vue, q, c) {
    const P = vue.proprio, U = Uint8Array.from(q.corps, (v, i) => (v === JOUEUR && P[i] !== 0 ? P[i] : v === JOUEUR || P[i] === JOUEUR ? JOUEUR : 0));
    tenir(vue, U); if (d[c] < 0) return false;
    tenir(vue, U, q.mortes); return d[c] < 0;
  }
  const riche = (vue, i) => { const g = gisementDe(vue, i); return g >= 0 && vue.gisements[g * GI_LARGEUR + GI_NUMERO] === vue.objectif[OB_GISEMENT]; };
  // les parts détachées dont tout ce qui vit tient de nouveau à ton cœur
  function recoudre(vue) {
    tenir(vue); const P = vue.proprio;
    attente = attente.filter(({ o, part }) => {
      let vivent = 0, tenues = 0; for (let i = 0; i < vue.N; i++) if (part[i] === 1 && P[i] === JOUEUR) { vivent++; if (d[i] >= 0) tenues++; }
      if (vivent === 0) return false;
      if (tenues < vivent) return true;
      o.recousue = vue.tic; o.reste = vivent; o.par = geste(vue, o.t); return false;
    });
  }
  // ce qui, de toi, a fait naître la cellule de la jonction : ta Poussée, si elle est de son chemin ; un Relier ou un Appel d'après la coupe, si elle est de son passage, ou près de lui
  function geste(vue, coupe) {
    const P = vue.proprio, W = vue.W, T = vue.cheminsPoussee, nees = []; for (let i = 0; i < vue.N; i++) if (P[i] === JOUEUR && avant[i] !== JOUEUR) nees.push(i);
    for (let k = 0; k < T[PP_N]; k++) if (nees.includes(T[PP_PREMIER + k])) return 'poussee';
    for (const E of [vue.epingles, epingles]) for (let r = 0; r < EP_LIGNES; r++) {
      const b = r * EP_LARGEUR; if (E[b + EP_NUMERO] === VIDE || E[b + EP_T0] <= coupe) continue;
      if (E[b + EP_TYPE] === TYPES_EPINGLE.relier) { if (E === vue.epingles && cheminRelier(vue, r)?.some(c => nees.includes(c))) return 'relier'; continue; }
      if (nees.some(c => Math.max(Math.abs(c % W - E[b + EP_X]), Math.abs((c - c % W) / W - E[b + EP_Y])) <= PRES_APPEL)) return 'appel';
    }
    return null;
  }
  return {
    compte,
    trame(vue, perdue) {
      if (vue.tic < dernier) vider();
      if ((vue.objectif[OB_ID] | 0) !== OBJECTIFS.relie) return;
      suivreFlocon(vue, !suite, compte);
      if (avant === null || avant.length !== vue.N) { avant = new Uint8Array(vue.N); file = new Int32Array(vue.N); d = new Int32Array(vue.N); suite = false; }
      const neuve = vue.tic !== dernier, E = vue.evenements; let coupee = false; dernier = vue.tic; if (!neuve) return;
      for (let b = 0; b < EV_LIGNES * EV_LARGEUR; b += EV_LARGEUR) {
        if (E[b + EV_TYPE] === EVENEMENTS.relie) ouvrir(vue, E[b + EV_A1]);
        else if (E[b + EV_TYPE] === EVENEMENTS.intervention && E[b + EV_A1] === GENRES_ANNONCE.prelevement && E[b + EV_A2] > 0) coupee = true;
      }
      if (coupee && suite) coupe(vue); else if (perdue !== null && suite) rompre(vue);
      if (attente.length > 0 && !coupee) recoudre(vue);
      avant.set(vue.proprio); epingles.set(vue.epingles); suite = true;
    },
  };
  // un second chemin se rompt : ton corps juste avant, et les cellules mortes de la brèche
  function rompre(vue) {
    const mortes = []; for (let i = 0; i < vue.N; i++) if (avant[i] === JOUEUR && vue.proprio[i] !== JOUEUR && boucles.la(i)) mortes.push(i);
    rompus.push({ t: vue.tic, corps: Uint8Array.from(avant, v => (v === JOUEUR ? JOUEUR : 0)), mortes }); if (rompus.length > ROMPUS_MAX) rompus.shift();
  }
  // un passage s'ouvre : ses cellules, sans les deux bouts, et le tic de ton ordre
  function ouvrir(vue, numero) {
    for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR, c = vue.epingles[b + EP_NUMERO] === numero ? cheminRelier(vue, r) : null; if (c !== null) passages.set(numero, { pose: vue.epingles[b + EP_T0], cellules: c.slice(1, -1) }); }
  }
}
