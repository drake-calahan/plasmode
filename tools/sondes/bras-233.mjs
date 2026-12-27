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
// `lents` (237 a, lot T2b-15) : chaque fois qu'un bras devient lent (« Peu de sucre arrive : ce bras pousse lentement ») : [tic, numero, cause, ce qui l'a servi, ce qu'il gagne dans le pouls qui suit, en cellules, plus près ou sur son
// flocon ; null, l'épingle est partie avant]. La phrase est démentie s'il en gagne trois. `gouttes`, par taille : les images où des bras portent une goutte ou une pause, et combien en tout ; `images`, toutes.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mesurerCarte, chargerEcran204, PLANS_204 } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';
import { morceaux, brasVers } from './verites-204.mjs';
import { distancesVers } from '../../src/interface/route.js';
import { EP_LARGEUR, EP_LIGNES, EP_NUMERO, OR_LARGEUR, OR_SERVIE, OR_TENUES, TYPE_MORSURE, JOUEUR } from '../../src/interface/lecteur-trame.js';

/** Tics : un pouls ; la suite que le monde donne à un bras ; une cause est neuve pendant huit secondes (arret.js, ARRET_COMPTE). */
const POULS = 60, SUITE = 100, NEUVE = 80, DEMENTIE = 3;
const chemins = (vue, c) => { const D = new Int32Array(vue.N); distancesVers(vue, c, D); return D; };
const min = (P, D) => { let l = Infinity; for (let i = 0; i < P.length; i++) if (P[i] === JOUEUR && D[i] >= 0 && D[i] < l) l = D[i]; return l; };
/** Une partie : `{ plan, graine, barre: { dits, libres, faux, cas }, tailles: [{ taille, silences }] }`. */
export function mesurerBras(M, plan, graine, { tailles = TAILLES, fin = null } = {}) {
  const T = tailles.map(t => ({ taille: t.join('x'), silences: [], courants: new Map(), gouttes: { images: 0, avec: 0, somme: 0, pire: 0 } })), B = new Map(), barre = { dits: 0, libres: 0, faux: 0, cas: [] }, dus = [], lents = [], attendus = []; let tic = -1;
  const lire = (vue, w) => {   // une fois par image : où en est chaque bras dans le monde
    if (w.tic !== vue.tic + 1) return; const miens = morceaux(w, JOUEUR);
    while (dus.length > 0 && vue.tic >= dus[0].t + SUITE) { const q = dus.shift(); if (q.loin - min(vue.proprio, q.D) > 0) continue; barre.faux++; barre.cas.push([q.t, q.numero]); }
    for (const n of [...B.keys()]) B.get(n).la = false;
    for (let r = 0; r < EP_LIGNES; r++) {
      const numero = vue.epingles[r * EP_LARGEUR + EP_NUMERO], e = w.organismes[JOUEUR].etat.intentions.find(q => q.n === numero); if (e === undefined || e.type > 2) continue;
      const b = brasVers(w, miens, e), tenues = vue.ordres[r * OR_LARGEUR + OR_TENUES]; let q = B.get(numero);
      if (q === undefined || q.x !== e.x || q.y !== e.y) B.set(numero, q = { numero, x: e.x, y: e.y, record: Infinity, tenues: -1, depuis: vue.tic, cause: null, neuve: vue.tic, servie: 0, arrive: false, la: true, libre: 0, loin: Infinity, D: null, R: chemins(vue, e.y * vue.W + e.x) });
      q.la = true; q.servie = vue.ordres[r * OR_LARGEUR + OR_SERVIE]; q.loin = b.tete === null ? Infinity : b.loin; q.D = b.D ?? null; q.arrive = b.tete === null || b.loin === 0; q.libre = b.tete === null || b.cause === 'coupé' ? 0 : b.devant.libre;
      const pas = min(vue.proprio, q.R); if (pas < q.record || tenues > q.tenues) { q.record = Math.min(q.record, pas); q.tenues = Math.max(q.tenues, tenues); q.depuis = vue.tic; }
    }
    while (attendus.length > 0 && vue.tic >= attendus[0].t + POULS) { const a = attendus.shift(), q = B.get(a.numero); if (q !== undefined && q.la && q === a.q) a.cas[4] = Math.round((a.record - q.record) / 5) + q.tenues - a.tenues; }
    for (const [n, q] of B) if (!q.la) B.delete(n);
  };
  const suivre = ({ k, vue, signes, ressenti, monde }) => {
    if (vue.tic !== tic) {
      tic = vue.tic; lire(vue, monde());
      for (const q of B.values()) { const c = ressenti.causes.find(o => o.numero === q.numero)?.cause ?? null; if (c !== q.cause) { q.cause = c; q.neuve = tic; } }
      for (const q of B.values()) { const c = ressenti.causes.find(o => o.numero === q.numero), l = c?.lent === true; if (l && !q.lent) { const cas = [tic, q.numero, c.cause, q.servie, null]; lents.push(cas); attendus.push({ t: tic, numero: q.numero, q, cas, record: q.record, tenues: q.tenues }); } q.lent = l; }
      if (tic % 10 === 0) for (const a of ressenti.arrets) if (a.cause === 'rivale') { const q = B.get(a.numero); if (q === undefined) continue; barre.dits++; if (q.libre > 0 && !q.arrive) { barre.libres++; dus.push({ t: tic, numero: q.numero, loin: q.loin, D: q.D }); } }
    }
    const t = T[k], g = signes.pose.filter(o => o.genre === 'bras' && (o.nom === 'goutte' || o.nom === 'pause')).length; t.gouttes.images++; if (g > 0) t.gouttes.avec++; t.gouttes.somme += g; t.gouttes.pire = Math.max(t.gouttes.pire, g);
    const fermer = (s, quoi) => { t.courants.delete(s.numero); const { par, de, numero, plein } = s, duree = (tic - de) / 10; if (plein === 0) return; t.silences.push({ t: de, numero, duree, fin: quoi, cause: s.cause, raison: Object.entries(par).sort((a, b) => b[1] - a[1])[0][0] }); };
    for (const s of [...t.courants.values()]) { const q = B.get(s.numero); if (q === undefined || q.x !== s.x || q.y !== s.y) fermer(s, 'parti'); else if (q.depuis > s.depuis || q.arrive) fermer(s, 'avance'); }
    for (const q of B.values()) {
      if (q.arrive) continue; const service = ressenti.services.find(o => o.numero === q.numero); if (service === undefined || service.type === TYPE_MORSURE) continue;
      const dit = service.coupe != null || signes.pose.some(o => (o.genre === 'bras' || o.genre === 'brasCoupe') && o.numero === q.numero); let s = t.courants.get(q.numero);
      if (dit) { if (s !== undefined) fermer(s, 'dit'); continue; }
      if (s === undefined) t.courants.set(q.numero, s = { numero: q.numero, x: q.x, y: q.y, de: Math.max(q.depuis, t.dernier?.get(q.numero) ?? 0), depuis: q.depuis, par: {}, plein: 0, cause: null });
      if (tic - s.de < POULS || q.cause === null) continue;
      const a = ressenti.arrets.find(o => o.numero === q.numero) ?? null, raison = a !== null || service.dans !== null ? 'place' : tic - q.neuve < NEUVE && q.neuve > s.de ? 'change' : q.cause === 'sucre' || q.cause === 'dabord' ? (q.servie > 0 ? 'servie' : 'sucre') : 'autre'; s.par[raison] = (s.par[raison] ?? 0) + 1; s.plein++; s.cause = q.cause;
    }
    t.dernier ??= new Map(); for (const o of signes.pose) if (o.genre === 'bras' || o.genre === 'brasCoupe') t.dernier.set(o.numero, tic); for (const o of ressenti.services) if (o.coupe != null) t.dernier.set(o.numero, tic);
  };
  const r = mesurerCarte(M, plan, graine, { tailles, fin, signes: true, suivre });
  for (const t of T) for (const s of [...t.courants.values()]) if (s.plein > 0) t.silences.push({ t: s.de, numero: s.numero, duree: (tic - s.de) / 10, fin: 'parti', cause: s.cause, raison: Object.entries(s.par).sort((a, b) => b[1] - a[1])[0][0] });
  return { plan, graine, issue: r.issue.etat, tic: r.issue.tic, barre, lents, tailles: T.map(({ taille, silences, gouttes }) => ({ taille, silences, gouttes })) };
}
const quantile = (L, q) => (L.length === 0 ? null : [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(q * L.length))]);
/** Les parties réunies : `barre`, et par taille les silences : combien par partie (médiane, et de plus de dix secondes), leur durée (médiane, p95, la plus longue), leurs raisons et leurs fins. */
export function resumerBras(L) {
  const R = { parties: L.length, barre: { dits: 0, libres: 0, faux: 0 }, tailles: {} }; for (const p of L) for (const k of ['dits', 'libres', 'faux']) R.barre[k] += p.barre[k];
  const nes = L.flatMap(p => p.lents ?? []), jugees = nes.filter(c => c[4] !== null), de = f => { const l = jugees.filter(f); return [l.length, l.filter(c => c[4] >= DEMENTIE).length, l.filter(c => c[4] >= 1).length]; };
  R.lents = { nes: nes.length, parPartie: quantile(L.map(p => (p.lents ?? []).length), 0.5), toutes: de(() => true), servis: de(c => c[3] > 0), sansService: de(c => c[3] === 0), sucre: de(c => c[2] === 'sucre'), dabord: de(c => c[2] === 'dabord') };   // [jugées, démenties : trois cellules ou plus, une ou plus]
  for (const { taille } of L[0].tailles) {
    const la = p => p.tailles.find(t => t.taille === taille), de = p => la(p).silences, S = L.flatMap(de), G = { images: 0, avec: 0, somme: 0, pire: 0 }; for (const p of L) { const g = la(p).gouttes; if (g === undefined) continue; for (const k of ['images', 'avec', 'somme']) G[k] += g[k]; G.pire = Math.max(G.pire, g.pire); }
    const par = f => { const o = {}; for (const s of S) { const q = o[f(s)] ??= { n: 0, longs: 0, secondes: 0 }; q.n++; if (s.duree > 10) q.longs++; q.secondes += s.duree; } for (const q of Object.values(o)) q.secondes = Math.round(q.secondes); return o; };
    R.tailles[taille] = { gouttes: G, silences: S.length, parPartie: { mediane: quantile(L.map(p => de(p).length), 0.5), pire: Math.max(...L.map(p => de(p).length)) }, longsParPartie: { mediane: quantile(L.map(p => de(p).filter(s => s.duree > 10).length), 0.5), pire: Math.max(...L.map(p => de(p).filter(s => s.duree > 10).length)) }, duree: { mediane: quantile(S.map(s => s.duree), 0.5), p95: quantile(S.map(s => s.duree), 0.95), pire: Math.max(0, ...S.map(s => s.duree)) }, raisons: par(s => s.raison), causes: par(s => s.cause), fins: par(s => s.fin) };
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
