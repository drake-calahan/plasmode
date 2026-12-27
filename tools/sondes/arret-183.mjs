// Décision 183 du J3 (cahier, § 0.65) : un Appel qui n'avance plus dit-il ce qui l'arrête ? L'écran, qui ne lit que la trame (src/interface/arret.js), contre la
// logique, tic par tic. Reprise de la sonde du directeur (« pourquoi.mjs »), avec ce que l'écran dit au même tic.
//
//   nice -n 19 node tools/sondes/arret-183.mjs <plan | journal.json> <a-b> [--json]
//
//   <plan> : assaut, trancher, vivres… (tools/sondes/plans-contact.mjs), joué puis rejoué ; <journal.json> : { ordres: [[tic, commande], …] } (tests/donnees/neuf-*.json).
// 183-1 : une tranche est dix secondes de suite sans que le bras approche de l'Appel ; sa cause est l'état le plus fréquent de la tête, le bout du corps relié le
//   plus proche de l'Appel. Deux distances : `droite`, celle de la sonde du directeur, à vol d'oiseau, son code repris mot pour mot ; `regle`, celle de la règle
//   (distances.js), qui contourne les murs : c'est elle qui guide un bras et compte son progrès. « Neuve ou usée » y est séparé : « usure » si des cellules
//   du joueur sont mortes au contact près de la tête dans les dix dernières secondes ; sinon elle vient de naître, et attend du sucre comme les autres.
// (Décision 185 d) la vérité est `regle` : une plaie arrête le bras si une pointe de sa tête vise une cellule en plaie, même quand sa voisine est libre ; une
//   diagonale dont une rivale tient un coin est un passage barré.
// 183-2 : à chaque tic où un mot s'écrit (`neufs`) et à chaque tic où il est lu (`tics`), est-il vrai dans le monde ?
// 183-3 : les mots montrés moins d'un pouls quand leur Appel reste là (`courts`).
//   (Décision 187 a : un mot d'un autre remède que la cause vraie n'attend plus son pouls ; son plancher est de deux secondes, que lit arret-187.mjs.)
// (Décision 190 a et b, § 0.72) « Il attend du sucre » se dit après dix secondes, et non cinq : une tranche dont la cause est « sucre » se compte sur vingt secondes, les
//   autres sur dix comme avant. Septième cause, entre l'usure et le sucre : `dabord`, une autre épingle passe d'abord et celle-ci en reçoit moins qu'elle.
// (Décision 208, lot T2b-4) De même sans [D'abord], quand une autre reçoit dix fois plus de pointes ; cette cause attend dix secondes, comme le sucre : sa tranche en compte vingt.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, journal, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerDistances, LOIN } from '../../src/logique/distances.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { rendreAzur } from '../../tests/aides/rejeu-neuf.mjs';

export const CAUSES = Object.freeze(['coupe', 'plaie', 'rivale', 'mur', 'usure', 'dabord', 'sucre']);
const DEBUT = 50, MEMOIRE = 100, PRES = 10, ATTEINDRE = 1, PRENDRE = 2, ROUTE = 4, rivale = o => o > 1 && o < 5;
const plusFrequent = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
/** (Décision 190 a) Une tranche se ferme-t-elle au bout de `n` tics, quand sa cause la plus fréquente est `cause` ? Dix secondes, vingt pour « sucre ». */
export const trancheFermee = (n, cause) => n >= 200 || (n >= 100 && cause !== 'sucre');
/** (Décision 190 b) L'épingle de rang `r` de `org` passe-t-elle derrière celle qui porte « d'abord » ? Lu dans la règle : les pointes que chacune a servies depuis un pouls. */
export function passeApres(org, r) {
  const d = org.epingleDabord?.[0] ?? 0, I = org.etat.intentions, servie = k => { let s = 0; for (let c = 0; c < 6; c++) s += org.serviesEpingles[7 * c + k + 1]; return s; };
  if (d === 0) return I.some((e, k) => k !== r && 10 * servie(r) < servie(k));   // (208)
  if (I[r].n === d) return false; const p = I.findIndex(e => e.n === d);
  return p >= 0 && (servie(r) === 0 || servie(r) < servie(p));
}

/**
 * Le juge d'un monde : `suivre()`, après chaque tic, rend une Map numéro → { sans, cause, droite, avance, avanceDroite, fin, vrai } de ses Appels et de ses Routes
 * qui ne sont pas arrivés. `cause` : par la distance de la règle ; `droite` : par la distance droite ; `avance`, `avanceDroite` : le bras vient de battre son
 * record ; `fin` : les tics avant que la plaie se ferme ; `vrai` : ce qui est vrai à ce tic, cause par cause, une autre l'étant aussi ou non.
 */
export function creerJuge(m) {
  const L = m.L, N = m.N, V = m.voisin, calcul = creerDistances(L, m.H), avant = new Uint8Array(N), corps = new Int32Array(N), A = new Map();
  const plaie = i => { const c = m.cicatrice[i]; if (c === 0) return 0; const r = (c - m.tic) & 0xffff; return r > 0 && r <= 1800 ? r : 0; };
  // un pas ouvert à une naissance : ni mur ni cellule dessus, et en diagonale aucun des deux coins à un autre (croissance.js, demander)
  const coins = (i, v) => { const j = i + V[v], x = j % L - i % L; if (Math.abs(x) + Math.abs(((j / L) | 0) - ((i / L) | 0)) < 2) return 0; let pire = 0; for (const c of [i + x, j - x]) { if (rivale(m.proprio[c])) pire = 2; else if (m.mur[c] && pire === 0) pire = 1; } return pire; };
  /** Les cellules du joueur reliées à un de ses cœurs à cet instant (la règle les recompte tous les dix tics : tDelie). */
  function relies(org) {
    const vu = new Set(), file = org.etat.coeurs.map(c => c.cellule).filter(i => i >= 0 && m.proprio[i] === 1); for (const i of file) vu.add(i);
    for (const i of file) for (let v = 0; v < 8; v++) { const j = i + V[v]; if (m.proprio[j] === 1 && !vu.has(j) && coins(i, v) === 0) { vu.add(j); file.push(j); } }
    return vu;
  }
  // l'état de la tête `t`, à la distance `d` de l'Appel, par la distance `loin`
  function etat(org, loin, r) {
    let tete = -1, d = 1e9, dd = 1e9;
    for (let k = 0; k < org.n; k++) { const i = org.liste[k], q = loin(i); if (m.tDelie[i] >= 0) { if (q < dd) dd = q; continue; } if (q < d) { d = q; tete = i; } }
    return { tete, d, dd, morts: r.filter(x => x[1] > m.tic - MEMOIRE && loin(x[0]) <= d + PRES).length };
  }
  const morts = [];
  return { suivre() {
    const org = m.organismes[1], S = new Map(); if (!org) return S;
    for (let i = 0; i < N; i++) { if (avant[i] === 1 && m.proprio[i] !== 1) { let c = false; for (let v = 0; v < 8; v++) c = c || rivale(avant[i + V[v]]); if (c) morts.push([i, m.tic]); } avant[i] = m.proprio[i]; }
    while (morts.length > 0 && morts[0][1] <= m.tic - MEMOIRE) morts.shift();
    let reliees = null, rang = -1;
    for (const e of org.etat.intentions) {
      rang++; if (e.type !== ATTEINDRE && e.type !== PRENDRE && e.type !== ROUTE) continue;
      let r = A.get(e.n); if (!r || r.x !== e.x || r.y !== e.y) { calcul.calculer(m.mur, [e.y * L + e.x], 1); r = { x: e.x, y: e.y, G: Float64Array.from(calcul.dist), regle: 1e9, droite: 1e9, t: m.tic }; A.set(e.n, r); }
      const G = i => r.G[i], O = i => { const x = Math.abs(i % L - e.x), y = Math.abs(((i / L) | 0) - e.y); return 5 * Math.max(x, y) + 2 * Math.min(x, y); };
      const g = etat(org, G, morts), o = etat(org, O, morts); if (g.tete < 0 || g.d === 0) continue;
      const s = { type: e.type, place: (org.epingleDabord?.[0] ?? 0) === 0, sans: org.sansProgres[rang], avance: g.d < r.regle, avanceDroite: o.d < r.droite, atteinte: o.d === 0 }; if (s.avance) r.t = m.tic; r.regle = Math.min(r.regle, g.d); r.droite = Math.min(r.droite, o.d); S.set(e.n, s);
      // par la règle : toutes les têtes à égale distance, les pas fermés par un coin compris
      let libres = 0, plaies = 0, barrees = 0, vise = false; s.fin = 0;
      for (let k = 0; k < org.n; k++) {
        const i = org.liste[k]; if (m.tDelie[i] >= 0 || r.G[i] !== g.d) continue;
        if (m.front[i] === 1 && m.bdir[i] < 8) { const f = plaie(i + V[m.bdir[i]]); if (f > 0) { vise = true; s.fin = Math.max(s.fin, f); } }
        for (let v = 0; v < 8; v++) { const j = i + V[v]; if (!(r.G[j] < g.d)) continue; const c = coins(i, v); if (rivale(m.proprio[j]) || c === 2) barrees++; else if (c === 1 || m.proprio[j] !== 0) continue; else if (plaie(j)) { plaies++; s.fin = Math.max(s.fin, plaie(j)); } else libres++; }
      }
      const ferme = vise || (plaies > 0 && libres === 0), barre = libres === 0 && barrees > 0, mure = g.d >= LOIN, apres = passeApres(org, rang);
      s.cause = mure ? 'mur' : g.dd < g.d ? 'coupe' : ferme ? 'plaie' : barre ? 'rivale' : g.morts > 0 ? 'usure' : apres ? 'dabord' : 'sucre';
      // dès trois secondes sans avancer (l'écran compte aussi quand la règle attend). « Coupé » : à cet instant, une part détachée est plus près que tout le corps relié
      // (T2b-4, 208 b 3 : un bras coupé le dit après deux secondes, qu'il avance ou non ; forme d'avant : `vrai` seulement près de cinq secondes sans progrès)
      { reliees ??= relies(org); let pres = 1e9, detache = 1e9; for (let i = 0; i < N; i++) if (m.proprio[i] === 1) { if (reliees.has(i)) pres = Math.min(pres, r.G[i]); else detache = Math.min(detache, r.G[i]); } s.vrai = { coupe: detache < pres, plaie: ferme, rivale: barre, mur: mure, usure: g.morts > 0, dabord: apres, sucre: !ferme && !barre && !mure && !apres }; }
      // par la distance droite : la cascade du directeur
      { const t = o.tete, dt = o.d; let c = 0, mur = 0, pl = 0, lib = 0; for (let v = 0; v < 8; v++) { const q = t + V[v]; if (O(q) >= dt) continue; if (m.mur[q]) mur++; else if (m.proprio[q] !== 0 && m.proprio[q] !== 1) c++; else if (plaie(q)) pl++; else if (m.proprio[q] === 0) lib++; }
        s.droite = o.dd < dt ? 'coupe' : m.front[t] === 1 && plaie(t + V[m.bdir[t] & 7]) ? 'plaie' : lib === 0 && pl > 0 ? 'plaie' : lib === 0 && c > 0 ? 'rivale' : lib === 0 && mur > 0 ? 'mur' : o.morts > 0 ? 'usure' : apres ? 'dabord' : 'sucre'; }
    }
    return S;
  } };
}

/** Une partie rejouée, jusqu'au tic `fin` au plus : { tranches: [{ n, t, regle|droite, juge, ecran }], neufs, tics, courts, montres }. */
/** La partie jugée, jusqu'au tic `fin` ; `azur` (décision 186 i) : les ordres d'Azur relevés du fichier d'un joueur neuf, rendus au même tic, les odeurs muettes comme en son jour (rejeu-neuf.mjs) ; sinon sa conduite décide. */
export function jugerPartie(graine, ordres, fin = Infinity, azur = null) {
  const P = creerPartie(lireLieu('contact'), { graine, journal: ordres }), m = mondeDe(P); if (azur !== null) { m.etapes.find(e => e.nom === 'odeurs').periode = 1 << 30; rendreAzur(m, azur); }
  const J = creerJuge(m), lecteur = creerLecteur(), r = creerRessenti();
  const R = { tranches: [], neufs: {}, tics: {}, courts: [], montres: 0 }, T = new Map(), M = new Map(), vu = (o, c, v) => { const q = o[c] ??= [0, 0]; q[0]++; if (!v) q[1]++; };
  while (m.tic <= fin && avancerPartie(P, 1) !== 0) {
    if (!m.organismes[1]) break;
    const S = J.suivre(), t = prendreTrame(P), v = lecteur.lire(t.buffer); r.trame(v); const E = new Map((r.modele.arrets ?? []).map(a => [a.numero, a])); rendreTrame(P, t.buffer);
    for (const [n, s] of S) {
      const dit = E.get(n) ?? null, a = T.get(n) ?? { regle: { n: 0, J: {}, E: {} }, droite: { n: 0, J: {}, E: {} } }; T.set(n, a);
      for (const d of ['regle', 'droite']) {
        const q = a[d]; if (s.type === ROUTE) continue; if (d === 'droite' && s.atteinte) continue;
        if (d === 'regle' ? s.avance : s.avanceDroite) { q.n = 0; q.J = {}; q.E = {}; continue; }
        const c = d === 'regle' ? s.cause : s.droite; q.J[c] = (q.J[c] ?? 0) + 1; if (dit !== null) q.E[dit.cause] = (q.E[dit.cause] ?? 0) + 1;
        q.n++; const c1 = plusFrequent(q.J); if (q.n >= 100 && trancheFermee(q.n, c1 === 'dabord' && s.place ? 'sucre' : c1)) { R.tranches.push({ n, t: v.tic, d, juge: plusFrequent(q.J), ecran: plusFrequent(q.E) }); q.n = 0; q.J = {}; q.E = {}; }
      }
      if (dit !== null && s.vrai) { vu(R.tics, dit.cause, s.vrai[dit.cause]); if (dit.t0 === v.tic) vu(R.neufs, dit.cause, s.vrai[dit.cause]); }
    }
    for (const [n, a] of E) { const q = M.get(n); if (q && q.t0 !== a.t0 && a.t0 - q.t0 < 60) R.courts.push([n, q.cause, a.t0 - q.t0]); if (!q || q.t0 !== a.t0) R.montres++; M.set(n, { t0: a.t0, cause: a.cause }); }
    for (const [n, q] of M) if (!E.has(n)) { if (v.tic - q.t0 < 60 && m.organismes[1].etat.intentions.some(e => e.n === n)) R.courts.push([n, q.cause, v.tic - q.t0]); M.delete(n); }
  }
  return R;
}

/** Le journal d'un plan à cette graine. */
export async function journalDePlan(plan, graine) {
  const { joueurDePlan } = await import('./plans-contact.mjs'), { partieEcranJ2 } = await import('../arene-ecran.mjs'), J = joueurDePlan(plan); let P0;
  partieEcranJ2('contact', graine, { decider: (o, s) => J(o, s), suivre: P => { P0 = P; } }); return journal(P0);
}
const lireOrdres = f => { const j = JSON.parse(readFileSync(f, 'utf8')); return Array.isArray(j) ? { ordres: j, azur: null } : { ordres: j.ordres.map(([tic, commande]) => ({ tic, commande })), azur: j.azur ?? null }; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [plan, ab] = process.argv.slice(2), bornes = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = process.argv.includes('--json');
  if (!plan || !bornes) { console.error('usage : node tools/sondes/arret-183.mjs <plan | journal.json> <a-b> [--json]'); process.exit(2); }
  const total = { regle: [0, 0], droite: [0, 0] }, par = {}, neufs = {}, tics = {}; let courts = 0, montres = 0;
  const ajouter = (o, p) => { for (const [c, [a, b]] of Object.entries(p)) { const q = o[c] ??= [0, 0]; q[0] += a; q[1] += b; } };
  for (let g = Number(bornes[1]); g <= Number(bornes[2]); g++) {
    const j = plan.endsWith('.json') ? lireOrdres(plan) : { ordres: await journalDePlan(plan, g), azur: null }, R = jugerPartie(g, j.ordres, Infinity, j.azur);
    for (const x of R.tranches) { total[x.d][0]++; if (x.juge === x.ecran) total[x.d][1]++; else { const k = `${x.d} : ${x.juge} → ${x.ecran}`; par[k] = (par[k] ?? 0) + 1; } }
    ajouter(neufs, R.neufs); ajouter(tics, R.tics); courts += R.courts.length; montres += R.montres;
    if (json) console.log(JSON.stringify({ plan, graine: g, ...R }));
    else console.log(`${plan} ${g} : ${['regle', 'droite'].map(d => { const l = R.tranches.filter(x => x.d === d); return `${d} ${l.filter(x => x.juge === x.ecran).length} sur ${l.length}`; }).join(', ')} ; ${R.montres} mots, ${R.courts.length} de moins d'un pouls`);
  }
  if (!json) console.log(JSON.stringify({ regle: total.regle, droite: total.droite, ecarts: par, neufs, tics, montres, courts }));
}
