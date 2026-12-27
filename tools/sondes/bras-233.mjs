// Décision 233 du J3 (cahier, § 0.115), lot T2b-13 : ce que la carte dit d'un bras arrêté, contre le monde ; les quatre plans de Premier contact, joués à l'écran sans navigateur.
//
//   nice -n 10 node tools/sondes/bras-233.mjs [--plans assaut,trancher,vivres,attendre3] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--fin N] [--json]
//   node tools/sondes/bras-233.mjs --reunir f.jsonl [g.jsonl …]     les parties de --json, réunies en un résumé
//
// `barre` (233 a), une fois par seconde et par Appel : « Azur lui barre le passage » (`dits`) ; un pas était libre à cet instant dans le monde (`libres`), et le bras n'a rien gagné dans les dix secondes d'après (`faux`).
// `silences` (233 c), par taille : un bras qui n'avance pas depuis un pouls (ni plus près de son épingle, au chemin de la règle, cinq pour un pas droit et sept pour une diagonale, ni une cellule de plus sur son flocon), dont l'écran sait la cause (`causes` du ressenti, ce que dit
// la souris), et sans un signe sur son épingle ; un bras coupé a le sien, le trait qui va de l'épingle à sa croix. Un silence court du dernier progrès, ou du dernier signe, au signe suivant (`fin` : 'dit'), à la reprise du bras ('avance') ou au départ de l'épingle ('parti').
// `raison`, la plus fréquente de ses images passé le pouls : 'place' (l'écran a sa cause, son signe n'a pas trouvé de place), 'change' (sa cause a changé il y a moins de huit secondes), 'servie' et 'sucre'
// (il lui manque du sucre ou son tour, et le mot attend dix-huit secondes, une pointe servie, ou dix), 'autre'.
// `lents` (237 a, lot T2b-15) : chaque fois qu'un bras devient lent (« Ce bras a faim : il pousse lentement » ; avant 249, « Peu de sucre arrive : ce bras… ») : [tic, numero, cause, ce qui l'a servi, ce qu'il gagne dans le pouls qui suit, en cellules, plus près ou sur son
// flocon ; null, l'épingle est partie avant]. La phrase est démentie s'il en gagne trois. `gouttes`, par taille : les images où des bras portent une goutte ou une pause, et combien en tout ; `images`, toutes.
// (Décision 241 a) L'avance d'un bras se juge à sa tête vivante, reliée à un cœur. Forme d'avant : à la cellule la plus proche, même détachée ; un bras coupé qui repousse de quatre cellules par pouls y passait pour arrêté.
// (Décision 241 a) `mots` : chaque fois que l'état dit d'un bras change (`mot` de sa ligne de `causes`) : [tic, numero, état, servie, gain au pouls suivant, le même compté de sa tête d'alors et non de son record] ; `lents` compte alors « peu de sucre » et « une autre d'abord ».
// `traines`, par taille : les mots montrés plus d'un pouls après que leur cause a cessé dans le monde ([tic, numero, état, tics]) ; `vies` : combien de tics chaque mot est resté à l'écran, par état ; `melee` (carte-204.mjs) : les textes
// et les images de la carte quand une flèche de combat est là. Deux raisons de plus à un silence : 'combat', il s'use et le mot du combat le dit, à moins de six cases de son épingle ou de son bout, et il n'est pas arrêté depuis dix secondes ; 'entre', sa voie s'est fermée il y a moins d'un pouls.
// Une troisième, 'cede' : son mot a été lu un pouls, puis a laissé sa place à un bras qui n'avait pas parlé ; pour la même cause il ne revient pas, et `bornes` le compte à part (`cedes`, `longsCedes`). (T2b-18) 'combat' dure encore un pouls après la fin du mot du combat.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mesurerCarte, chargerEcran204, PLANS_204 } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';
import { morceaux, brasVers } from './verites-204.mjs';
import { distancesVers, INATTEIGNABLE } from '../../src/interface/route.js';
import { enPlaie } from '../../src/logique/coupe.js';
import { EP_LARGEUR, EP_LIGNES, EP_NUMERO, OR_LARGEUR, OR_SERVIE, OR_TENUES, OR_DABORD, TYPE_MORSURE, JOUEUR } from '../../src/interface/lecteur-trame.js';

/** Tics : un pouls ; la suite que le monde donne à un bras ; une cause est neuve pendant huit secondes (arret.js, ARRET_COMPTE). */
const POULS = 60, SUITE = 100, NEUVE = 80, DEMENTIE = 3, PRES = 6, TAIT = 'combat', CEDE = 'cede';
const chemins = (vue, c) => { const D = new Int32Array(vue.N); distancesVers(vue, c, D); return D; };
const min = (P, D) => { let l = Infinity; for (let i = 0; i < P.length; i++) if (P[i] === JOUEUR && D[i] >= 0 && D[i] < l) l = D[i]; return l; };
const PAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], azur = o => o > JOUEUR && o < 100;
/**
 * (241 a) La voie d'un bras dans le monde, au chemin de la règle (`R`, cinq et sept), celui où il pousse : `coupe`, rien de vivant (un cœur, le grand ou un second) n'est aussi près de l'épingle qu'une part détachée ; `libre`,
 * les pas que sa tête peut faire ; `plaie`, ceux qu'une plaie ferme : une pointe qui la vise ne pousse pas ailleurs (185), et un bras qui n'avance pas depuis un pouls devant une plaie est bloqué. Forme d'avant, `brasVers` : des pas d'une case, une autre tête, et une part qui vit d'un second cœur y était coupée ; 45 des 52 mots qui traînaient venaient de là.
 */
export function voie(m, miens, R) {
  let tete = Infinity, detache = Infinity, libre = 0, plaie = 0; for (const p of miens) for (const i of p.cases) if (R[i] >= 0) { if (p.coeur || p.second) tete = Math.min(tete, R[i]); else detache = Math.min(detache, R[i]); }
  if (tete === Infinity || detache < tete) return { coupe: true, tete, libre: 0, plaie: 0 }; if (tete === 0 || tete >= INATTEIGNABLE) return { coupe: false, tete, libre: 0, plaie: 0 };
  for (const p of miens) if (p.coeur || p.second) for (const i of p.cases) if (R[i] === tete) for (const [dx, dy] of PAS) { const j = i + dx + dy * m.L; if (!(R[j] >= 0 && R[j] < tete)) continue; if (enPlaie(m.cicatrice[j], m.tic) === 1) plaie++; else if (m.proprio[j] === 0 && !(dx !== 0 && dy !== 0 && [i + dx, i + dy * m.L].some(c => azur(m.proprio[c]) || m.mur[c] !== 0))) libre++; }
  return { coupe: false, tete, libre, plaie };
}

/** Une partie : `{ plan, graine, barre: { dits, libres, faux, cas }, tailles: [{ taille, silences }] }`. */
export function mesurerBras(M, plan, graine, { tailles = TAILLES, fin = null } = {}) {
  const T = tailles.map(t => ({ taille: t.join('x'), silences: [], courants: new Map(), gouttes: { images: 0, avec: 0, somme: 0, pire: 0 }, traines: [], vies: {}, montres: new Map(), coupes: 0, compte: { images: 0, dits: 0, trous: [], melees: [], par: {} } })), B = new Map(), barre = { dits: 0, libres: 0, faux: 0, cas: [] }, dus = [], lents = [], mots = [], attendus = []; let tic = -1, avant = null;
  // (241 a) à chaque tic, et non une fois par image : une cellule qui naît et meurt entre deux images compte ; `morte`, le tic où la dernière est tombée là, au contact d'Azur
  let morte = null; const chaque = vue => {
    const d8 = [1, -1, vue.W, -vue.W, vue.W + 1, vue.W - 1, 1 - vue.W, -1 - vue.W], P = vue.proprio; morte ??= new Int32Array(vue.N).fill(-1);
    if (avant !== null) for (let i = 0; i < vue.N; i++) if (avant[i] === JOUEUR && P[i] !== JOUEUR && d8.some(d => azur(avant[i + d]))) morte[i] = vue.tic; avant = P.slice();
  };
  const lire = (vue, w) => {   // une fois par image : où en est chaque bras dans le monde
    if (w.tic !== vue.tic + 1) return; const miens = morceaux(w, JOUEUR);
    while (dus.length > 0 && vue.tic >= dus[0].t + SUITE) { const q = dus.shift(); if (q.loin - min(vue.proprio, q.D) > 0) continue; barre.faux++; barre.cas.push([q.t, q.numero]); }
    for (const n of [...B.keys()]) B.get(n).la = false;
    for (let r = 0; r < EP_LIGNES; r++) {
      const numero = vue.epingles[r * EP_LARGEUR + EP_NUMERO], e = w.organismes[JOUEUR].etat.intentions.find(q => q.n === numero); if (e === undefined || e.type > 2) continue;
      const b = brasVers(w, miens, e), tenues = vue.ordres[r * OR_LARGEUR + OR_TENUES]; let q = B.get(numero);
      if (q === undefined || q.x !== e.x || q.y !== e.y) B.set(numero, q = { numero, x: e.x, y: e.y, record: Infinity, tenues: -1, depuis: vue.tic, cause: null, neuve: vue.tic, servie: 0, arrive: false, la: true, libre: 0, loin: Infinity, D: null, vrais: {}, mot: null, R: chemins(vue, e.y * vue.W + e.x) });
      q.la = true; q.servie = vue.ordres[r * OR_LARGEUR + OR_SERVIE]; q.loin = b.tete === null ? Infinity : b.loin; q.D = b.D ?? null; q.arrive = b.tete === null || b.loin === 0; q.libre = b.tete === null || b.cause === 'coupé' ? 0 : b.devant.libre;
      q.voie = voie(w, miens, q.R); const pas = q.voie.tete; if (pas < q.record || tenues > q.tenues) { q.record = Math.min(q.record, pas); q.tenues = Math.max(q.tenues, tenues); q.depuis = vue.tic; }
      // (241 a) ce qui est vrai de lui dans le monde, et quand ce l'a été en dernier
      for (const a of attendus) if (a.q === q) a.pres = Math.min(a.pres, pas); const T = vue.tic, bout = pas + 10; if (!q.arrive) for (let i = 0; i < vue.N; i++) if (morte[i] > (q.vrais.usure ?? -1) && q.R[i] >= 0 && q.R[i] <= bout) q.vrais.usure = morte[i]; const pousse = !q.arrive && !q.voie.coupe; if (pousse && (q.voie.libre === 0 || (q.voie.plaie > 0 && T - q.depuis >= POULS))) q.vrais.bloque = T; if (pousse && q.voie.libre > 0) q.vrais.sucre = T;
      let premiere = 0, part = 0, plus = 0; for (let k = 0; k < EP_LIGNES; k++) if (vue.epingles[k * EP_LARGEUR + EP_NUMERO] !== 65535 && vue.epingles[k * EP_LARGEUR + EP_NUMERO] >= 0) { const n = vue.ordres[k * OR_LARGEUR + OR_SERVIE]; if (vue.ordres[k * OR_LARGEUR + OR_DABORD] === 1) { premiere = k + 1; part = n; } plus = Math.max(plus, n); }
      if (pousse && (premiere === 0 ? 10 * q.servie < plus : premiere !== r + 1 && (q.servie === 0 || q.servie < part))) q.vrais.dabord = T;
    }
    while (attendus.length > 0 && vue.tic >= attendus[0].t + POULS) { const a = attendus.shift(), q = B.get(a.numero); if (q !== undefined && q.la && q === a.q) { a.cas[4] = Math.round((a.record - q.record) / 5) + q.tenues - a.tenues; a.cas[5] = Number.isFinite(a.tete) ? Math.round((a.tete - a.pres) / 5) : null; } }
    for (const [n, q] of B) if (!q.la) B.delete(n);
  };
  // (241 a) le mot d'un combat est-il à moins de six cases de l'épingle ou du bout de ce bras, lui ou le combat dont il parle
  const presDuMot = (M, o, camera, service) => { const p = M.versEcranDans(camera, 0, 0, {}), q = M.versEcranDans(camera, 1, 0, {}), c = q.x - p.x; return [[service.x1, service.y1], [service.x0, service.y0]].some(([x, y]) => { const X = p.x + (x + 0.5) * c, Y = p.y + (y + 0.5) * c; return Math.hypot(x - o.wx, y - o.wy) < PRES || Math.hypot(Math.max(0, Math.abs(X - o.x) - o.l / 2), Math.max(0, Math.abs(Y - o.y) - o.h / 2)) < PRES * c; }); };
  const suivre = ({ k, vue, signes, ressenti, monde, camera }) => {
    if (vue.tic !== tic) {
      tic = vue.tic; lire(vue, monde());
      for (const q of B.values()) { const c = ressenti.causes.find(o => o.numero === q.numero)?.cause ?? null; if (c !== q.cause) { q.cause = c; q.neuve = tic; } }
      for (const q of B.values()) { const c = ressenti.causes.find(o => o.numero === q.numero), l = c === undefined || c.mot === undefined ? c?.lent === true : c.mot === 'sucre' || c.mot === 'dabord'; if (l && !q.lent) { const cas = [tic, q.numero, c.cause, q.servie, null]; lents.push(cas); attendus.push({ t: tic, numero: q.numero, q, cas, record: q.record, tenues: q.tenues, tete: q.voie.tete, pres: q.voie.tete }); } q.lent = l; const m = c?.mot ?? null; if (m !== null && m !== q.mot) { const cas = [tic, q.numero, m, q.servie, null]; mots.push(cas); attendus.push({ t: tic, numero: q.numero, q, cas, record: q.record, tenues: q.tenues, tete: q.voie.tete, pres: q.voie.tete }); } q.mot = m; }
      if (tic % 10 === 0) for (const a of ressenti.arrets) if (a.cause === 'rivale') { const q = B.get(a.numero); if (q === undefined) continue; barre.dits++; if (q.libre > 0 && !q.arrive) { barre.libres++; dus.push({ t: tic, numero: q.numero, loin: q.loin, D: q.D }); } }
    }
    const t = T[k], g = signes.pose.filter(o => o.genre === 'bras' && (o.nom === 'goutte' || o.nom === 'pause')).length; t.gouttes.images++; if (g > 0) t.gouttes.avec++; t.gouttes.somme += g; t.gouttes.pire = Math.max(t.gouttes.pire, g); if (ressenti.services.filter(o => o.coupe != null && o.rompu === true).length > 1) t.coupes++;
    // (247) le compte du combat, tant qu'une flèche est là : combien d'images l'ont, combien de temps il manque de suite, qui tient alors les places ; et chaque mêlée, d'un trait : [début, tics, images avec le compte]
    { const c = t.compte, la = signes.pose.some(o => o.genre === 'combat'), dit = signes.pose.some(o => o.genre === 'perte'); if (la) { c.images++; if (dit) c.dits++; else for (const o of signes.pose) if (o.texte !== null) c.par[o.genre] = (c.par[o.genre] ?? 0) + 1; }
      if (la && !dit) c.trou ??= tic; else if (c.trou !== undefined) { c.trous.push(tic - c.trou); c.trou = undefined; } if (la) { c.melee ??= [tic, 0, 0]; c.melee[1] = tic - c.melee[0]; if (dit) c.melee[2]++; } else if (c.melee !== undefined) { c.melees.push(c.melee); c.melee = undefined; } }
    // les mots montrés : combien de temps chacun, et depuis quand leur cause a cessé
    const la = new Set(); for (const o of signes.pose) if (o.genre === 'bras' && o.nom === 'mot') { const cle = `${o.numero} ${o.etat}`, q = B.get(o.numero); la.add(cle); if (!t.montres.has(cle)) t.montres.set(cle, tic); if (q !== undefined && o.etat !== 'finit') { const depuis = tic - (q.vrais[o.etat] ?? t.montres.get(cle)); if (depuis > POULS) t.traines.push([tic, o.numero, o.etat, depuis]); } }
    for (const [cle, t0] of [...t.montres]) if (!la.has(cle)) { t.montres.delete(cle); (t.vies[cle.split(' ')[1]] ??= []).push(tic - t0); }
    const fermer = (s, quoi) => { t.courants.delete(s.numero); const { par, de, numero, plein } = s, duree = (tic - de) / 10; if (plein === 0) return; t.silences.push({ t: de, numero, duree, fin: quoi, cause: s.cause, raison: Object.entries(par).sort((a, b) => b[1] - a[1])[0][0] }); };
    for (const s of [...t.courants.values()]) { const q = B.get(s.numero); if (q === undefined || q.x !== s.x || q.y !== s.y) fermer(s, 'parti'); else if (q.depuis > s.depuis || q.arrive) fermer(s, 'avance'); }
    for (const q of B.values()) {
      if (q.arrive) continue; const service = ressenti.services.find(o => o.numero === q.numero); if (service === undefined || service.type === TYPE_MORSURE) continue;
      // à chaque image, avant le pouls aussi : le mot du combat a pu parler pour ce bras, puis finir, avant que son silence ne compte. Forme d'avant : noté passé le pouls seulement, et quatre silences du combat passaient pour une faute de place
      const mot = ressenti.causes.find(o => o.numero === q.numero)?.mot; t.combats ??= new Map(); if (mot === 'usure' && signes.pose.some(o => o.genre === 'perte' && presDuMot(M, o, camera, service))) t.combats.set(q.numero, tic);
      const dit = service.coupe != null || signes.pose.some(o => (o.genre === 'bras' || o.genre === 'brasCoupe') && o.numero === q.numero); let s = t.courants.get(q.numero);
      if (dit) { if (s !== undefined) fermer(s, 'dit'); continue; }
      if (s === undefined) t.courants.set(q.numero, s = { numero: q.numero, x: q.x, y: q.y, de: Math.max(q.depuis, t.dernier?.get(q.numero) ?? 0), depuis: q.depuis, par: {}, plein: 0, cause: null });
      if (tic - s.de < POULS || q.cause === null) continue;
      const a = ressenti.arrets.find(o => o.numero === q.numero) ?? null; const raison = mot === 'usure' && tic - q.depuis < 100 && tic - (t.combats.get(q.numero) ?? -POULS) < POULS ? TAIT : mot != null && signes.aCede?.(q.numero) ? CEDE : mot !== undefined ? (mot !== null ? 'place' : q.voie.libre === 0 ? 'entre' : tic - q.neuve < NEUVE && q.neuve > s.de ? 'change' : 'autre') : a !== null || service.dans !== null ? 'place' : tic - q.neuve < NEUVE && q.neuve > s.de ? 'change' : q.cause === 'sucre' || q.cause === 'dabord' ? (q.servie > 0 ? 'servie' : 'sucre') : 'autre'; s.par[raison] = (s.par[raison] ?? 0) + 1; s.plein++; s.cause = q.cause;
    }
    t.dernier ??= new Map(); for (const o of signes.pose) if (o.genre === 'bras' || o.genre === 'brasCoupe') t.dernier.set(o.numero, tic); for (const o of ressenti.services) if (o.coupe != null) t.dernier.set(o.numero, tic);
  };
  const r = mesurerCarte(M, plan, graine, { tailles, fin, signes: true, suivre, chaque });
  for (const t of T) for (const s of [...t.courants.values()]) if (s.plein > 0) t.silences.push({ t: s.de, numero: s.numero, duree: (tic - s.de) / 10, fin: 'parti', cause: s.cause, raison: Object.entries(s.par).sort((a, b) => b[1] - a[1])[0][0] });
  return { plan, graine, issue: r.issue.etat, tic: r.issue.tic, barre, lents, mots, tailles: T.map(({ taille, silences, gouttes, traines, vies, coupes, compte: c }, k) => ({ taille, silences, gouttes, traines, vies, coupes, compte: { images: c.images, dits: c.dits, par: c.par, trous: c.trou === undefined ? c.trous : [...c.trous, tic - c.trou], melees: c.melee === undefined ? c.melees : [...c.melees, c.melee] }, melee: r.bilans[k].melee })) };
}
const quantile = (L, q) => (L.length === 0 ? null : [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(q * L.length))]);
/** Les parties réunies : `barre`, et par taille les silences : combien par partie (médiane, et de plus de dix secondes), leur durée (médiane, p95, la plus longue), leurs raisons et leurs fins. */
export function resumerBras(L) {
  const R = { parties: L.length, barre: { dits: 0, libres: 0, faux: 0 }, tailles: {} }; for (const p of L) for (const k of ['dits', 'libres', 'faux']) R.barre[k] += p.barre[k];
  const nes = L.flatMap(p => p.lents ?? []), jugees = nes.filter(c => c[4] !== null), de = f => { const l = jugees.filter(f); return [l.length, l.filter(c => c[4] >= DEMENTIE).length, l.filter(c => c[4] >= 1).length]; };
  R.lents = { nes: nes.length, parPartie: quantile(L.map(p => (p.lents ?? []).length), 0.5), toutes: de(() => true), servis: de(c => c[3] > 0), sansService: de(c => c[3] === 0), sucre: de(c => c[2] === 'sucre'), dabord: de(c => c[2] === 'dabord') };   // [jugées, démenties : trois cellules ou plus, une ou plus]
  const M = L.flatMap(p => p.mots ?? []); R.mots = {}; for (const e of new Set(M.map(c => c[2]))) { const j = M.filter(c => c[2] === e && c[4] !== null); R.mots[e] = { nes: M.filter(c => c[2] === e).length, jugees: j.length, dementies: j.filter(c => c[4] >= DEMENTIE).length, uneCellule: j.filter(c => c[4] >= 1).length, repousse: j.filter(c => c[4] < DEMENTIE && c[5] >= DEMENTIE).length }; }
  const moyen = H => { let n = 0, s = 0, pire = 0; for (const [v, c] of Object.entries(H)) { n += c; s += v * c; pire = Math.max(pire, Number(v)); } return { moyenne: n === 0 ? null : Math.round(100 * s / n) / 100, pire, plusDeTrois: n === 0 ? null : Math.round(1000 * Object.entries(H).filter(([v]) => v > 3).reduce((a, [, c]) => a + c, 0) / n) / 10 }; };
  for (const { taille } of L[0].tailles) {
    const la = p => p.tailles.find(t => t.taille === taille), de = p => la(p).silences, S = L.flatMap(de), G = { images: 0, avec: 0, somme: 0, pire: 0 }; for (const p of L) { const g = la(p).gouttes; if (g === undefined) continue; for (const k of ['images', 'avec', 'somme']) G[k] += g[k]; G.pire = Math.max(G.pire, g.pire); }
    const par = f => { const o = {}; for (const s of S) { const q = o[f(s)] ??= { n: 0, longs: 0, secondes: 0 }; q.n++; if (s.duree > 10) q.longs++; q.secondes += s.duree; } for (const q of Object.values(o)) q.secondes = Math.round(q.secondes); return o; };
    const vies = {}, melee = { images: 0, textes: {}, marques: {}, bras: {}, genres: {} }; let traines = 0, coupes = 0; for (const p of L) { const q = la(p); traines += (q.traines ?? []).length; coupes += q.coupes ?? 0; for (const [e, V] of Object.entries(q.vies ?? {})) (vies[e] ??= []).push(...V); if (q.melee) { melee.images += q.melee.images; for (const k of ['textes', 'marques', 'bras', 'genres']) for (const [v, c] of Object.entries(q.melee[k])) melee[k][v] = (melee[k][v] ?? 0) + c; } }
    // (241 a) les bornes : les silences qu'aucun mot de combat n'explique et dont le bras n'a pas parlé ; à part, ceux qu'un combat explique, et ceux d'un bras dont le mot, lu, a laissé sa place ; de plus de dix secondes, combats compris
    const comptes = S.filter(s => s.raison !== TAIT && s.raison !== CEDE), cedes = S.filter(s => s.raison === CEDE), long = s => s.duree > 10 && s.raison !== CEDE, longs = S.filter(long);
    const C = L.map(p => la(p).compte).filter(c => c !== undefined), T0 = C.flatMap(c => c.trous), N0 = C.flatMap(c => c.melees), qui = {}; for (const c of C) for (const [g, n] of Object.entries(c.par)) qui[g] = (qui[g] ?? 0) + n;
    const compte = C.length === 0 ? null : { images: C.reduce((a, c) => a + c.images, 0), dits: C.reduce((a, c) => a + c.dits, 0), trous: { n: T0.length, mediane: quantile(T0, 0.5), p95: quantile(T0, 0.95), pire: quantile(T0, 1), plusDeCinq: T0.filter(t => t >= 50).length }, melees: N0.length, jamais: N0.filter(m => m[2] === 0).length, jamaisDUnPouls: N0.filter(m => m[2] === 0 && m[1] >= POULS).length, qui };
    R.tailles[taille] = { compte, bornes: { silences: comptes.length, combat: S.length - comptes.length - cedes.length, longs: longs.length, longsCombat: longs.filter(s => s.raison === TAIT).length, cedes: cedes.length, longsCedes: cedes.filter(s => s.duree > 10).length, deuxLongs: L.filter(p => de(p).filter(long).length > 1).length, deux: L.filter(p => de(p).filter(s => s.raison !== TAIT && s.raison !== CEDE).length > 1).length }, traines, coupes, vies: Object.fromEntries(Object.entries(vies).map(([e, V]) => [e, { n: V.length, mediane: quantile(V, 0.5), sousDeux: V.filter(v => v < 20).length, sousPouls: V.filter(v => v < POULS).length }])), melee: { images: melee.images, textes: moyen(melee.textes), marques: moyen(melee.marques), bras: moyen(melee.bras), genres: Object.fromEntries(Object.entries(melee.genres).sort((a, b) => b[1] - a[1]).map(([g, c]) => [g, Math.round(1000 * c / Math.max(1, melee.images)) / 1000])) }, gouttes: G, silences: S.length, parPartie: { mediane: quantile(L.map(p => de(p).length), 0.5), pire: Math.max(...L.map(p => de(p).length)) }, longsParPartie: { mediane: quantile(L.map(p => de(p).filter(s => s.duree > 10).length), 0.5), pire: Math.max(...L.map(p => de(p).filter(s => s.duree > 10).length)) }, duree: { mediane: quantile(S.map(s => s.duree), 0.5), p95: quantile(S.map(s => s.duree), 0.95), pire: Math.max(0, ...S.map(s => s.duree)) }, raisons: par(s => s.raison), causes: par(s => s.cause), fins: par(s => s.fin) };
  }
  return R;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir');
  if (r >= 0) { console.log(JSON.stringify(resumerBras(args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l)))), null, 1)); process.exit(0); }
  const [a, b = a] = opt('graines', '1-10').split('-').map(Number), tailles = opt('tailles', TAILLES.map(t => t.join('x')).join(',')).split(',').map(t => t.split('x').map(Number)), M = await chargerEcran204(), L = [];
  for (const plan of opt('plans', PLANS_204.join(',')).split(',')) for (let g = a; g <= b; g++) { const q = mesurerBras(M, plan, g, { tailles, fin: opt('fin', null) === null ? null : Number(opt('fin')) }); L.push(q); if (args.includes('--json')) console.log(JSON.stringify(q)); else console.error(plan, g, q.issue, q.tic); }
  if (!args.includes('--json')) console.log(JSON.stringify(resumerBras(L), null, 1));
}
