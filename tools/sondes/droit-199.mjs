// Lot T2b-1c, critères 199-2 et 199-3 du J3 (cahier, § 0.81 ; docs/v2/s1/lot-t2b-1c.md ; sa fumée : tests/sondes-t2b1c.test.mjs) : le bras d'un Appel va-t-il droit ?
//
//   nice -n 19 node tools/sondes/droit-199.mjs <a-b> [--cas seul,deux,loin,eveil,detour] [--sans inertie,bruit,…] [--json]
//
// Le joueur clique au milieu de la tache d'un flocon, ce que l'écran lui montre, et ne fait rien d'autre. Un ordre se juge de sa pose au contact, la première cellule à lui sur le flocon :
// - passage : le plus court passage ouvert (ni mur ni corps d'une autre ; chanfrein 5-7) de son corps à l'épingle, au tic de l'ordre, tendu comme un fil : c'est la ligne que l'œil attend ;
// - bras : le plus court chemin dans son corps, du corps du tic de l'ordre à la cellule du contact ; `ratio`, bras sur passage (du même corps à ce flocon). 199-2 : médiane ≤ 1,15, 95 % ≤ 1,4 ;
// - lignee : le chemin de la pointe, de mère en fille ; `ratioLignee` ;
// - nees : les cellules nées d'une pointe servie pour lui ; `loin`, celles à plus de quatre cases du passage. 199-3 : 10 % au plus. `ecart`, la plus éloignée ; `debut`, ce que le bras
//   avait déjà fait de son passage (0 à 1) et le temps (s) quand la première est née ; `depasse`, de combien de cases une cellule va plus loin que l'épingle, dans le sens du passage.
// Pour savoir qui fait dévier, `--sans` ôte un volet au corps du joueur, et à lui seul : c'est un banc, le jeu n'en change rien.
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, mondeDe } from '../../src/jeu/partie.js';
import { creerDistances, DIAGONALE, LOIN, PAS } from '../../src/logique/distances.js';
import { ouverte } from '../../src/logique/monde.js';
import { tache } from '../../src/logique/sol.js';
import { APPELS_NEUTRES, installerAppels } from '../../src/logique/appels.js';
import { lireLieu } from '../automates/scriptes.mjs';

/** À plus de PRES cases du passage, une cellule est loin ; un ordre s'arrête d'être suivi après DUREE tics. */
export const PRES = 4, DUREE = 1800;
/** Les cas : le lieu, et ses parties : les ordres [tic, numéro du flocon], ceux qui se jugent (tous, sinon les derniers à partir du rang `juge`). */
export const CAS = Object.freeze({
  seul: { lieu: 'contact', parties: [1, 2, 4, 5].map(f => ({ ordres: [[10, f]] })) },
  deux: { lieu: 'contact', parties: [[2, 1], [2, 5], [4, 5]].map(l => ({ ordres: l.map(f => [10, f]) })) },
  loin: { lieu: 'contact', parties: [3, 4, 5].map(f => ({ ordres: [[10, 2], [10, 1], [610, f]], juge: 2 })) },
  eveil: { lieu: 'eveil', parties: [[1], [2], [3], [4], [1, 3]].map(l => ({ ordres: l.map(f => [10, f]) })) },
  detour: { lieu: 'detour', parties: [1, 2, 3, 4, 5].map(f => ({ ordres: [[10, f]] })) },
});
/** Les volets qu'on peut ôter : une fonction du monde, rejouée à chaque tic (un cran refait les paramètres). */
export const VOLETS = Object.freeze({
  inertie: m => { m.organismes[1].P.wInertie = 0; },
  bruit: m => { m.organismes[1].P.wBruit = 0; },
  odeur: m => { m.organismes[1].P.wOdeur = 0; },
  prime: m => { m.organismes[1].P.wNourriture = 0; },
  mucus: m => { m.organismes[1].P.wMucus = 0; },
  terrain: m => { m.bruitLongueur = 0; },                                   // le grain du sol dans la distance à l'épingle (les veines le gardent)
  territoire: m => { if (m.appels.pointsPointe !== APPELS_NEUTRES.pointsPointe && m.appels.pointsPointe.droit !== true) installerAppels(m, { ...m.appels, pointsPointe: APPELS_NEUTRES.pointsPointe }); },
  // un pas en diagonale approche de 7, un pas droit de 5 : ici, chacun vaut ce dont il approche par case parcourue
  diagonale: m => { const p = m.appels.pointsPointe; if (p.droit === true) return; const q = (n, o, j, d) => p(n, o, j, d) + (o === 1 && d >= 4 ? (n.organismes[1].attrait[j - n.voisin[d]] - n.organismes[1].attrait[j]) * (1 - PAS / DIAGONALE) : 0); q.droit = true; installerAppels(m, { ...m.appels, pointsPointe: q }); },
  droit: () => {},                                                          // (la règle de 199 b elle-même : le lieu sans sa donnée, lieuDe)
  front: m => { m.organismes[1].P.largeur0 = 0; m.organismes[1].P.largeur1 = 0; },   // la seule meilleure pointe est servie
});

/** Le lieu `nom` ; sans le volet `droit`, sans `appelDroit` : la règle d'avant 199 (b). */
function lieuDe(nom, sans) { const lieu = lireLieu(nom); if (sans.includes('droit')) delete lieu.appelDroit; return lieu; }
const X = (m, i) => i % m.L, Y = (m, i) => (i / m.L) | 0;
/** Ce que le corps du joueur ne traverse pas : les murs, les autres corps (`c`, sa cible, toujours ouverte). */
function fermees(m, c) { const f = new Uint8Array(m.N); for (let i = 0; i < m.N; i++) f[i] = m.mur[i] !== 0 || m.proprio[i] > 1 ? 1 : 0; f[c] = 0; return f; }
/** Rien ne ferme-t-il la ligne droite de a à b ? */
function voit(m, f, a, b) {
  const xa = X(m, a), ya = Y(m, a), dx = X(m, b) - xa, dy = Y(m, b) - ya, n = 4 * Math.max(Math.abs(dx), Math.abs(dy));
  for (let k = 1; k < n; k++) if (f[Math.round(ya + dy * k / n) * m.L + Math.round(xa + dx * k / n)] !== 0) return false;
  return true;
}
/** Le passage tendu de la cellule `s` à la cible dont `de` porte les distances : ses sommets. */
function tendre(m, f, de, s) {
  const chemin = [s];
  for (let i = s; de[i] > 0;) { let j = -1; for (let v = 0; v < 8 && j < 0; v++) if (de[i + m.voisin[v]] === de[i] - (v < 4 ? PAS : DIAGONALE) && f[i + m.pasX[v]] === 0 && f[i + m.pasY[v]] === 0) j = i + m.voisin[v]; if (j < 0) break; chemin.push(j); i = j; }
  const S = [s];
  for (let k = 0; k < chemin.length - 1;) { let q = chemin.length - 1; while (q > k + 1 && !voit(m, f, chemin[k], chemin[q])) q--; S.push(chemin[q]); k = q; }
  return S;
}
/** La distance de la cellule i à la ligne brisée S, et sa part du chemin (0 à 1). */
function ecartDe(m, S, i) {
  const x = X(m, i), y = Y(m, i); let mieux = Infinity, total = 0, a = 0;
  for (let k = 1; k < S.length; k++) {
    const x0 = X(m, S[k - 1]), y0 = Y(m, S[k - 1]), dx = X(m, S[k]) - x0, dy = Y(m, S[k]) - y0, l = Math.hypot(dx, dy), t = l === 0 ? 0 : Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (l * l)));
    const e = Math.hypot(x - x0 - t * dx, y - y0 - t * dy);
    if (e < mieux) { mieux = e; a = total + t * l; }
    total += l;
  }
  return { e: mieux, fait: total === 0 ? 1 : a / total };
}

/** Le plus court chemin dans le corps du joueur, de la cellule `c` à une cellule de `buts` (chanfrein, pas ouverts) ; null si aucun n'y mène. */
function dansLeCorps(m, c, buts) {
  const d = new Map([[c, 0]]), seaux = [[c]];
  for (let k = 0; k < seaux.length; k++) for (const i of seaux[k] ?? []) {
    if (d.get(i) !== k) continue;
    if (buts.has(i)) return k;
    for (let v = 0; v < 8; v++) { const j = i + m.voisin[v], q = k + (v < 4 ? PAS : DIAGONALE); if (m.proprio[j] === 1 && ouverte(m, i, v) && q < (d.get(j) ?? LOIN)) { d.set(j, q); (seaux[q] ??= []).push(j); } }
  }
  return null;
}

/** Joue une partie du cas `nom` à la graine `graine`, les volets `sans` ôtés ; une ligne par ordre jugé. */
export function essayer(nom, k, graine, sans = [], { duree = DUREE, voir = null } = {}) {
  const { lieu, parties } = CAS[nom], { ordres, juge = 0 } = parties[k], donnees = lieuDe(lieu, sans), g = n => donnees.gisements.find(q => q.numero === n);
  const vues = mondeDe(creerPartie(donnees, { graine })), ou = Object.fromEntries(ordres.map(([, f]) => { const t = { cx: 0, cy: 0, rayon: 0, classe: 0 }; tache(vues, f + 1, t); return [f, { x: Math.round(t.cx), y: Math.round(t.cy) }]; }));
  const journal = ordres.map(([tic, f]) => ({ tic, commande: { type: 'appeler', org: 1, ...ou[f], typeAppel: 'etendue' } }));
  const P = creerPartie(donnees, { graine, journal }), m = mondeDe(P), calc = creerDistances(m.L, m.H), cible = new Int32Array(1);
  const suivis = [], mere = new Int32Array(m.N).fill(-1), rangs = new Uint8Array(m.N), avant = new Uint8Array(m.N);
  // le passage de `s` à la cible `c`, du corps de cet instant
  function viser(s, c) {
    const F = fermees(m, c); cible[0] = c; calc.calculer(F, cible, 1);
    const de = calc.de, prox = i => (X(m, i) - X(m, c)) ** 2 + (Y(m, i) - Y(m, c)) ** 2; let mieux = -1;
    for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && m.tDelie[i] < 0 && de[i] < LOIN && (mieux < 0 || de[i] < de[mieux] || (de[i] === de[mieux] && prox(i) < prox(mieux)))) mieux = i;
    s.c = c; s.S = mieux < 0 ? null : tendre(m, F, de, mieux); s.reste = mieux < 0 ? LOIN : de[mieux]; s.entier ??= s.reste;
  }
  const finDernier = Math.max(...ordres.map(o => o[0])) + duree;
  while (m.tic < finDernier && (suivis.length < ordres.length || suivis.some(s => !s.fini || s.attend))) {
    for (const v of sans) VOLETS[v](m);
    rangs.set(m.organismes[1].epingleDe); for (let i = 0; i < m.N; i++) avant[i] = m.proprio[i];
    const poses = ordres.map((o, r) => r).filter(r => ordres[r][0] === m.tic), epingles = m.organismes[1].etat.intentions.map(e => e.n);
    for (const r of poses) {
      const [t0, f] = ordres[r], s = { r, f, t0, fini: false, corps: new Set(), n: 0, nees: 0, loin: 0, ecart: 0, depasse: 0, debut: null, tDebut: null, S: null, c: -1, fait: 0 };
      for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && m.tDelie[i] < 0) s.corps.add(i);
      viser(s, ou[f].y * m.L + ou[f].x);
      // (le passage jusqu'au bord du flocon : le corps le touche avant son centre)
      s.flocon = new Set(); for (let i = 0; i < m.N; i++) if (m.gisement[i] === f + 1) s.flocon.add(i);
      calc.calculer(fermees(m, s.c), Int32Array.from(s.flocon), s.flocon.size); s.passage = Infinity; for (const i of s.corps) s.passage = Math.min(s.passage, calc.de[i]);
      if (s.passage >= LOIN) { s.S = null; s.passage = undefined; }
      suivis.push(s);
    }
    if (avancerPartie(P, 1) === 0) break;
    const org = m.organismes[1]; if (!org || org.n === 0) break;
    for (const s of suivis) if (s.n === 0 && !s.fini) { const e = org.etat.intentions.find(q => !epingles.includes(q.n) && q.x === ou[s.f].x && q.y === ou[s.f].y); if (e) { s.n = e.n; epingles.push(e.n); } else { s.fini = true; s.refus = true; } }
    const liste = org.etat.intentions;
    // (l'épingle a suivi un flocon qui s'est montré : le passage est celui de sa cible neuve)
    for (const s of suivis) { const e = liste.find(q => q.n === s.n); if (!s.fini && e !== undefined && e.y * m.L + e.x !== s.c) viser(s, e.y * m.L + e.x); }
    for (let a = 0; a < org.n; a++) {
      const j = org.liste[a]; if (avant[j] === 1) continue;
      const i = j - m.voisin[m.dir[j]]; mere[j] = i;
      const rang = m.dirige[i] !== 0 ? (rangs[j] || m.organismes[1].epingleDe[j]) : 0;
      for (const s of suivis) {
        if (s.fini || s.S === null) continue;
        if (rang > 0 && liste[rang - 1]?.n === s.n) {
          const { e, fait } = ecartDe(m, s.S, j), f = 1 - (1 - fait) * s.reste / s.entier; s.nees++;
          if (e > PRES) { s.loin++; if (s.debut === null) { s.debut = Math.round(100 * s.fait) / 100; s.tDebut = (m.tic - s.t0) / 10; } }
          if (f > s.fait) s.fait = f;
          if (e > s.ecart) s.ecart = e;
          const A = s.S[s.S.length - 2], l = Math.hypot(X(m, s.c) - X(m, A), Y(m, s.c) - Y(m, A)), dep = ((X(m, j) - X(m, s.c)) * (X(m, s.c) - X(m, A)) + (Y(m, j) - Y(m, s.c)) * (Y(m, s.c) - Y(m, A))) / l;
          if (dep > s.depasse) s.depasse = dep;
        }
        if (s.contact === undefined && s.flocon.has(j)) { s.contact = j; s.tContact = (m.tic - s.t0) / 10; }
      }
    }
    if (voir) voir(m, suivis);
    // (après le contact : le flocon est pris, et l'épingle part)
    for (const s of suivis) if (s.attend) { if (m.evenements.some(e => e.type === 'intentionAtteinte' && e.epingle === s.n && e.org === 1)) { s.attend = false; s.pris = (m.tic - s.t0) / 10; } else if (m.tic - s.t0 >= duree || !liste.some(e => e.n === s.n)) s.attend = false; }
    for (const s of suivis) {
      if (s.fini) continue;
      if (s.contact !== undefined) {
        // le bras, dans le corps, du corps du tic de l'ordre à la cellule du contact ; la lignée, de mère en fille
        s.bras = dansLeCorps(m, s.contact, s.corps);
        let l = 0, i = s.contact, garde = 0; while (i >= 0 && !s.corps.has(i) && garde++ < 2000) { const q = mere[i]; if (q < 0) break; l += X(m, i) !== X(m, q) && Y(m, i) !== Y(m, q) ? DIAGONALE : PAS; i = q; }
        s.lignee = l; s.fini = true; s.attend = true;
      } else if (m.tic - s.t0 >= duree) s.fini = true;
      else if (!liste.some(e => e.n === s.n)) { s.fini = true; s.tombe = (m.tic - s.t0) / 10; }
    }
  }
  return suivis.filter(s => s.r >= juge).map(s => ({ cas: nom, k, flocon: s.f, graine, sans: sans.join('+') || undefined, refus: s.refus, passage: s.passage === undefined ? null : s.passage / PAS, bras: s.bras == null ? null : s.bras / PAS,
    ratio: s.bras == null ? null : s.bras / s.passage, ratioLignee: s.contact === undefined ? null : s.lignee / s.passage, contact: s.tContact ?? null, pris: s.pris > 0 ? s.pris : null, tombe: s.tombe, nees: s.nees, loin: s.loin, ecart: Math.round(s.ecart * 10) / 10, depasse: Math.round(s.depasse * 10) / 10, debut: s.debut, tDebut: s.tDebut }));
}
const rang = (l, p) => { const s = l.filter(x => x !== null).sort((a, b) => a - b); return s.length === 0 ? null : s[Math.min(s.length - 1, Math.ceil(p * s.length) - 1)]; };
/** Le résumé d'une liste de lignes : 199-2 et 199-3, le temps du contact, les écarts. */
export function resumer(L) {
  const J = L.filter(r => r.refus !== true && r.passage !== null), C = J.filter(r => r.ratio !== null), a = x => x === null ? null : Math.round(x * 100) / 100, nees = J.reduce((s, r) => s + r.nees, 0), loin = J.reduce((s, r) => s + r.loin, 0);
  return { ordres: J.length, contacts: C.length, ratio: [a(rang(C.map(r => r.ratio), 0.5)), a(rang(C.map(r => r.ratio), 0.95))], lignee: [a(rang(C.map(r => r.ratioLignee), 0.5)), a(rang(C.map(r => r.ratioLignee), 0.95))],
    contact: [rang(C.map(r => r.contact), 0.5), rang(C.map(r => r.contact), 0.95)], parCase: a(rang(C.map(r => r.contact / r.passage), 0.5)), loin: nees === 0 ? null : a(100 * loin / nees), dévies: J.filter(r => r.loin > 0.1 * r.nees).length,
    ecart: [rang(J.map(r => r.ecart), 0.5), rang(J.map(r => r.ecart), 0.95)], depasse: J.filter(r => r.depasse > 4).length, debut: a(rang(J.map(r => r.debut), 0.5)) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = n => { const k = A.indexOf(n); return k < 0 ? null : A[k + 1]; }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), json = A.includes('--json');
  const cas = (opt('--cas') ?? 'seul').split(','), sans = opt('--sans') === null ? [] : opt('--sans').split(',');
  if (g === null || cas.some(c => !CAS[c]) || sans.some(v => !VOLETS[v])) { console.error('usage : node tools/sondes/droit-199.mjs <a-b> [--cas seul,deux,loin,eveil,detour] [--sans inertie,bruit,…] [--json]'); process.exit(2); }
  for (const c of cas) {
    const L = [];
    for (let s = Number(g[1]); s <= Number(g[2]); s++) for (let k = 0; k < CAS[c].parties.length; k++) for (const l of essayer(c, k, s, sans)) { L.push(l); if (json) console.log(JSON.stringify(l)); }
    if (!json) { console.log(c, sans.join('+'), JSON.stringify(resumer(L))); for (const f of new Set(L.map(l => l.flocon))) console.log('   flocon', f, JSON.stringify(resumer(L.filter(l => l.flocon === f)))); }
  }
}
