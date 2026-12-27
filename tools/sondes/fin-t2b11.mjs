// Les phrases neuves du lot T2b-11 au Détour (docs/v2/s1/lot-t2b-11.md), jugées contre le monde, chez ceux qui agissent et chez ceux qui attendent, à part (décision 213 a) : la carte de fin, une ligne par
// coupe du scalpel, et « Route finie : un autre bras est arrivé le premier. Celle-ci reste N cellules trop courte. »
//   nice -n 19 node tools/sondes/fin-t2b11.mjs <joueur>[,…] <a-b>
//   <joueur> : detour, l'automate à l'écran ; detour-relie, le même, qui relie ses bras ; detour-recoud, le même encore, qui pose un Appel dans la brèche d'une part détachée et le pousse ;
//   detour-routes, deux Routes au même flocon par deux côtés ; detour-regarde, l'automate sans aucun ordre après 3:00 ; neuf, la partie du huitième joueur neuf (graine 45).
// La vérité ne lit que le corps du monde, tic par tic, sans le code de l'écran. Une ligne par partie :
//   `coupes`, une par ligne de la carte : { genre, t, … , faux : ce qui n'est pas vrai dans la phrase, [] sinon } ; `tues` : les coupes qui ont détaché cinq cellules ou plus sans que la carte le dise ;
//   `routes`, une par Route finie : { t, dit : le nombre dit (−1 : la phrase sans nombre ; null : aucune phrase), manque : les cellules vides entre son bras et le flocon ou l'autre bras, flocon : entre lui
//   et le flocon seul (le nombre dit est entre les deux), autre : un autre bras est arrivé, pas le sien }.
// « Ta Poussée, ton passage, ton Appel l'a recousue » se juge en rejouant la partie sans ce geste : au même tic, la part ne tient pas. `Sans rien` : sans aucun ordre après la coupe, elle tient.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur, EVENEMENTS, EV_TYPE, EV_A1, EV_A2, EV_LARGEUR, EV_LIGNES, EP_NUMERO, EP_TYPE, EP_LARGEUR, EP_LIGNES, TYPES_EPINGLE, VIDE, OR_NB_JALONS, OR_JALON, OR_X1, OR_LARGEUR } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { decide, jetonsLibres } from '../../src/interface/automates/scripte.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDe } from './plaie-211.mjs';
import { joueurQuiRelie } from './boucles-211.mjs';
import { ORDRES } from '../../tests/aides/detour-45.mjs';

export const PART = 5, ATTENDENT = Object.freeze(['detour-regarde']);
const DX = [1, -1, 0, 0, 1, -1, 1, -1], DY = [0, 0, 1, -1, 1, 1, -1, -1], ANNEAU = 7, LONG = 10;
/** Les cellules de `P` (1 : au joueur) qu'on atteint depuis `de`, en pas ; −1 ailleurs. `non(i)` : celles qu'on ne passe pas. Aucune rivale au Détour : un coin ne se ferme jamais. */
export function pas(P, L, de, non = () => false) {
  const d = new Int32Array(P.length).fill(-1), f = []; for (const c of de) if (P[c] === 1 && d[c] < 0) { d[c] = 0; f.push(c); }
  for (const i of f) for (let v = 0; v < 8; v++) { const x = i % L + DX[v], y = Math.floor(i / L) + DY[v], j = y * L + x; if (x >= 0 && y >= 0 && x < L && j < P.length && P[j] === 1 && d[j] < 0 && !non(j)) { d[j] = d[i] + 1; f.push(j); } }
  return d;
}
/** Il joue comme `detour-relie` ; une part de PART cellules ou plus détachée, il pose un Appel sur la cellule vide la plus proche des deux bouts (sans jeton, il lève sa plus vieille épingle), puis pousse. */
export function joueurQuiRecoud() {
  const base = joueurQuiRelie(), vue = creerVueObservee(); let etat = 0, la = -1;
  return (o, sortie) => {
    if (!decide(o.tic)) return base(o, sortie);
    const v = vue.lire(o), b = breche(v); if (b < 0) { etat = 0; return base(o, sortie); }
    if (etat < 2 && jetonsLibres(v) === 0) { if (etat === 1) return 0; etat = 1; for (let r = 0; r < EP_LIGNES; r++) { const n = v.epingles[r * EP_LARGEUR + EP_NUMERO]; if (n !== VIDE) { sortie.push({ type: 'rappeler', epingle: n }); return 1; } } return 0; }
    if (etat < 2) { etat = 2; la = b; sortie.push({ type: 'appeler', x: b % v.W, y: Math.floor(b / v.W), typeAppel: 'etendue' }); return 1; }
    if (etat === 2) for (let r = 0; r < EP_LIGNES; r++) { const e = r * EP_LARGEUR; if (v.epingles[e + EP_NUMERO] !== VIDE && v.epingles[e + 2] * v.W + v.epingles[e + 1] === la) { etat = 3; sortie.push({ type: 'pousser', epingle: v.epingles[e + EP_NUMERO] }); return 1; } }
    return 0;
  };
}
function breche(v) {
  const { W, N } = v, P = Uint8Array.from(v.proprio, p => (p === 1 ? 1 : 0)), c = v.coeurs, d = pas(P, W, [c[1] * W + c[0]].filter(i => i >= 0)), loin = [], pres = [];
  for (let i = 0; i < N; i++) if (P[i] === 1) (d[i] < 0 ? loin : pres).push(i);
  if (loin.length < PART || pres.length === 0) return -1;
  let m = Infinity, a = 0, b = 0; for (const i of loin) for (const j of pres) { const e = Math.max(Math.abs(i % W - j % W), Math.abs(Math.floor(i / W) - Math.floor(j / W))); if (e < m) { m = e; a = i; b = j; } }
  return Math.round((Math.floor(a / W) + Math.floor(b / W)) / 2) * W + Math.round((a % W + b % W) / 2);
}
/** Deux Routes au même flocon, par la gauche et par la droite, comme le huitième joueur neuf ; la graine déplace les jalons et l'heure de la seconde. */
export function ordresRoutes(graine) {
  let s = graine * 2654435761 >>> 0; const au = n => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s % n; }, appel = (x, y) => ({ type: 'appeler', x, y, typeAppel: 'etendue' });
  const g = [35 + au(9) - 4, 54 + au(9) - 4], d = [78 + au(9) - 4, 56 + au(9) - 4], but = () => [56 + au(5), 73 + au(4)], A = [[331 + 10 * au(20), g], [331 + 10 * au(60), d]].sort((p, q) => p[0] - q[0]);
  return [[1, appel(37, 36)], [41, appel(84, 37)], ...A.map(([t, j]) => [t, { type: 'appeler', ordre: 'route', jalons: [j, but()] }]), [1291, appel(93, 62)]].map(([tic, commande]) => ({ tic, commande }));
}
const JOUEURS = { 'detour-relie': joueurQuiRelie, 'detour-recoud': joueurQuiRecoud }, FIN_ORDRES = 1800;
// (celui qui regarde : la partie de l'automate, sans ses ordres d'après trois minutes)
const ordresDe = (joueur, graine) => (joueur === 'detour-regarde' ? journalDe('detour', graine).ordres.filter(o => o.tic < FIN_ORDRES) : joueur === 'neuf' ? ORDRES.map(([tic, commande]) => ({ tic, commande })) : joueur === 'detour-routes' ? ordresRoutes(graine) : journalDe('detour', graine, JOUEURS[joueur] ? { lieu: 'detour', decider: JOUEURS[joueur]() } : null).ordres);
const coeurs = m => m.organismes[1].etat.coeurs.filter(c => c.provisoire !== 1).map(c => c.cellule), corps = m => Uint8Array.from(m.proprio, p => (p === 1 ? 1 : 0));

/** La partie de `joueur` à la graine `graine`, et chaque phrase jugée. */
export function phrases(joueur, graine) {
  const lieu = lireLieu('detour'), ordres = ordresDe(joueur, graine), P = creerPartie(lieu, { graine, journal: ordres }), m = mondeDe(P), L = m.L, lecteur = creerLecteur(), R = creerRessenti(), C = new Map(), H = new Map(), routes = [], coupees = [];
  let avantRoutes = new Map();
  while (avancerPartie(P, 1) !== 0 && m.organismes[1]?.n > 0) {
    const t = prendreTrame(P); if (t === null) break;
    const v = lecteur.lire(t.buffer), E = v.evenements; R.trame(v); C.set(v.tic, corps(m)); H.set(v.tic, coeurs(m)); const dites = R.annonces().filter(a => a.cle === 'route');
    const finies = [];
    for (let b = 0; b < EV_LIGNES * EV_LARGEUR; b += EV_LARGEUR) {
      if (E[b + EV_TYPE] === EVENEMENTS.intervention && E[b + EV_A1] === 1 && E[b + EV_A2] > 0) coupees.push(v.tic);
      if (E[b + EV_TYPE] === EVENEMENTS.intentionAtteinte && E[b + EV_A2] === 1 && avantRoutes.has(E[b + EV_A1])) finies.push({ t: v.tic, ...jugerRoute(C.get(v.tic), m, H.get(v.tic), avantRoutes.get(E[b + EV_A1])) });
    }
    // plusieurs Routes finies au même tic : une phrase va d'abord à celles qu'un autre bras a finies
    finies.sort((a, b) => b.autre - a.autre).forEach((r, k) => routes.push({ ...r, dit: k < dites.length ? Number(/reste\s(\d+)/.exec(dites[k].texte)?.[1] ?? -1) : null }));
    avantRoutes = new Map(); for (let r = 0; r < EP_LIGNES; r++) { const o = r * OR_LARGEUR, n = v.ordres[o + OR_NB_JALONS], q = o + OR_X1 + 2 * n; if (v.epingles[r * EP_LARGEUR + EP_NUMERO] !== VIDE && v.epingles[r * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.route && n > 1 && v.ordres[o + OR_JALON] === n) avantRoutes.set(v.epingles[r * EP_LARGEUR + EP_NUMERO], [v.ordres[q - 3] * L + v.ordres[q - 4], v.ordres[q - 1] * L + v.ordres[q - 2]]); }
    rendreTrame(P, t.buffer);
  }
  const dits = R.modele.detour.coupes, riche = i => m.gisement[i] === lieu.objectif.gisement + 1, coupes = dits.map(c => jugerCoupe(c, { C, H, L, ordres, lieu, graine, riche }));
  const tues = coupees.filter(t => !dits.some(c => c.t === t && c.genre === 'detache')).map(t => [t, detachees({ C, H, L }, t).length]).filter(q => q[1] >= PART);
  return { joueur, graine, coupes, tues, routes };
}
/** Les cellules vivantes au tic `t` qui tenaient au cœur au tic d'avant et n'y tiennent plus. */
function detachees({ C, H, L }, t) { const a = pas(C.get(t - 1), L, H.get(t - 1)), b = pas(C.get(t), L, H.get(t)), s = []; for (let i = 0; i < b.length; i++) if (a[i] >= 0 && b[i] < 0 && C.get(t)[i] === 1) s.push(i); return s; }
function jugerCoupe(c, J) {
  const { C, H, L, ordres, lieu, graine, riche } = J, t = c.t, faux = [], part = detachees(J, t), prises = new Set(); for (let i = 0; i < C.get(t).length; i++) if (C.get(t - 1)[i] === 1 && C.get(t)[i] === 0) prises.add(i);
  const o = { genre: c.genre, t }; if (prises.size === 0) faux.push('rien de coupé');
  if (c.genre !== 'detache') {
    o.n = part.length; if (part.length >= PART) faux.push('une part détachée'); if (c.entier === true && part.length > 0) faux.push('rien ne s\'est détaché');
    // les deux côtés de la coupe tiennent ensemble par un autre chemin, long d'au moins LONG pas
    const bords = []; for (const p of prises) for (let v = 0; v < 8; v++) { const j = p + DX[v] + DY[v] * L; if (C.get(t)[j] === 1 && !bords.includes(j)) bords.push(j); }
    o.tour = Math.max(...bords.map(b => { const d = pas(C.get(t), L, [b]); return Math.max(...bords.map(q => d[q])); })); if (o.tour < LONG) faux.push('l\'autre chemin');
    if (c.genre === 'contourne') { o.pose = c.pose; if (!ordres.some(q => Math.abs(q.tic - c.pose) <= 1 && q.commande.ordre === 'relier')) faux.push('l\'heure du passage'); }
    return { ...o, faux };
  }
  o.n = c.n; if (part.length !== c.n) faux.push(`détachées : ${part.length}`);
  const tient = (P, h) => { const d = pas(P, L, h); return part.filter(i => P[i] === 1).map(i => d[i] >= 0); }, sansPrises = q => Uint8Array.from(C.get(q), (v, i) => (prises.has(i) ? 0 : v));
  const flocon = [...C.get(t - 1).keys()].filter(i => riche(i)), avantF = pas(C.get(t - 1), L, H.get(t - 1)), apresF = pas(C.get(t), L, H.get(t));
  if (c.flocon !== (flocon.some(i => avantF[i] >= 0 && part.includes(i)) && !flocon.some(i => apresF[i] >= 0))) faux.push('le flocon');
  if (c.rompu >= 0) {   // juste avant la rupture, sans les cellules que le scalpel prendra, la part tient au cœur ; juste après, non
    o.rompu = c.rompu; const a = tient(sansPrises(c.rompu - 1), H.get(c.rompu - 1)), b = tient(sansPrises(c.rompu), H.get(c.rompu)); o.la = [a.length, a.filter(x => x).length, b.filter(x => x).length];
    if (!(o.la[1] > 0 && o.la[2] === 0)) faux.push('le second chemin');
  }
  let r = -1; for (let q = t + 1; C.has(q) && r < 0; q++) { const l = tient(C.get(q), H.get(q)); if (l.length === 0) break; if (l.every(x => x)) r = q; }
  if (r !== c.recousue) faux.push(`recousue : ${r}`);
  if (c.recousue >= 0 && r === c.recousue) {
    o.recousue = r; o.par = c.par; if (part.filter(i => C.get(r)[i] === 1).length !== c.reste) faux.push('ce qui restait');
    const sans = garder => { const P = creerPartie(lieu, { graine, journal: ordres.filter(garder) }), m = mondeDe(P); while (m.tic <= r && avancerPartie(P, 1) !== 0 && m.organismes[1]?.n > 0); return m.organismes[1]?.n > 0 && m.tic > r ? tient(corps(m), coeurs(m)).every(x => x) : false; };
    const geste = { poussee: q => q.type === 'pousser', relier: q => q.ordre === 'relier', appel: q => q.type === 'appeler' && q.ordre !== 'relier' }[c.par];
    if (geste !== undefined) { o.sansLui = sans(q => q.tic <= t || !geste(q.commande)); if (o.sansLui) faux.push('sans ce geste, recousue aussi'); } else o.sansRien = sans(q => q.tic <= t);
  }
  return { ...o, faux };
}
// son bras : ce que ton corps atteint depuis son jalon d'avant (à deux cases près) sans passer à ANNEAU cases du cœur ; `autre` : ce qui touche le flocon n'en est pas ; `manque` : les cellules vides entre lui
// et le flocon, ou le bras arrivé, le plus court des deux ; `flocon` : jusqu'au flocon, sans l'aide de l'autre bras
function jugerRoute(P, m, H, [p, c]) {
  const L = m.L, g = m.gisement[c], loin = i => H.some(h => Math.max(Math.abs(h % L - i % L), Math.abs(Math.floor(h / L) - Math.floor(i / L))) <= ANNEAU), la = i => i === c || (g > 0 && m.gisement[i] === g), de = [];
  for (let e = 0; e <= 2 && de.length === 0; e++) for (let y = -e; y <= e; y++) for (let x = -e; x <= e; x++) if (P[p + y * L + x] === 1) de.push(p + y * L + x);
  if (de.length === 0) return { manque: -1, autre: true };
  const bras = pas(P, L, de.slice(0, 1), loin), arrivees = [...P.keys()].filter(i => P[i] === 1 && la(i)), autre = arrivees.length > 0 && !arrivees.some(i => bras[i] >= 0), bout = pas(P, L, arrivees, loin);
  if (!autre) return { manque: 0, autre };
  // de proche en proche depuis son bras, hors de ton corps, jusqu'à toucher le but ; un coin de mur ferme la diagonale, comme pour un bras
  const vers = but => { let file = [...P.keys()].filter(i => bras[i] >= 0); const vu = new Set(file); for (let n = 0; file.length > 0; n++) { const suite = []; for (const i of file) for (let v = 0; v < 8; v++) { const j = i + DX[v] + DY[v] * L; if (vu.has(j) || m.mur[j] || (v >= 4 && (m.mur[i + DX[v]] || m.mur[i + DY[v] * L]))) continue; if (but(j)) return P[j] === 1 ? n : n + 1; if (P[j] === 1) continue; vu.add(j); suite.push(j); } file = suite; } return -1; };
  return { manque: vers(j => la(j) || bout[j] >= 0), flocon: vers(la), autre };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [joueurs, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), NOMS = ['detour', 'neuf', 'detour-routes', 'detour-regarde', ...Object.keys(JOUEURS)];
  if (!joueurs || g === null || joueurs.split(',').some(j => !NOMS.includes(j))) { console.error('usage : node tools/sondes/fin-t2b11.mjs <joueur>[,…] <a-b>'); process.exit(2); }
  for (const j of joueurs.split(',')) for (let k = Number(g[1]); k <= (j === 'neuf' ? Number(g[1]) : Number(g[2])); k++) console.log(JSON.stringify(phrases(j, j === 'neuf' ? 45 : k)));
}
