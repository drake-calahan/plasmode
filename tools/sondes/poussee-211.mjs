// Décision 211 (d) du J3 (cahier, § 0.93, lot T2b-1d ; docs/v2/s1/lot-t2b-1d.md) : la Poussée contourne Azur, comme l'Appel. Que gagne le joueur, là où elle se refusait ? Et perd-il des
// parties ? Deux témoins : la même Poussée un tic plus tard (le bruit), et la même vers un point sans intérêt, à la même distance (décision 214 b).
//
//   nice -n 19 node tools/sondes/poussee-211.mjs copies <plan> <a-b> [--json]
//   nice -n 19 node tools/sondes/poussee-211.mjs parties <plan> <a-b> [--mode regle|tic|ailleurs] [--json]        <plan> : ceux de plans-contact.mjs ; « vivres+ » : le même, qui pousse
//
// copies : dans une partie du plan, toutes les PAUSE tics, chaque épingle d'Appel où la Poussée d'avant se refusait devant Azur et où celle d'aujourd'hui part (une « occasion »). La partie se
//   copie quatre fois, sans plus aucun ordre : la Poussée (`regle`), rien (`rien`), un tic plus tard (`bruit`), vers un point sans intérêt (`ailleurs`). Après 6, 12, 24 et 48 s : les cases du corps
//   à l'épingle, par le passage ouvert, ses cellules et ce qu'Azur en a coupé ou tué ; `flocon` : le tic où son flocon, s'il en vise un, est tenu (−1 : pas en 48 s). `n` : les cellules du chemin.
// parties : le plan joué en entier, à l'écran. Un joueur « + » pousse, au plus toutes les REPIT tics, vers l'épingle d'Appel qu'il a essayée il y a le plus longtemps, quand l'écran l'offre ;
//   refusé (l'aperçu ne coûte rien), il essaie la suivante au pouls d'après.
//   `regle` : la règle du dépôt (dans une archive d'avant, celle d'avant) ; `tic` : ses Poussées partent un tic plus tard ; `ailleurs` : celles que seule la règle neuve accepte vont vers un
//   point sans intérêt. `tours` : les Poussées que seule la règle neuve accepte ; `refaits` : les chemins refaits en route. Sans l'un ni l'autre, la partie est la même avant et après, au bit près :
//   l'autre règle et l'autre but ne se rejouent que là.
import { pathToFileURL } from 'node:url';
import { avancerJumelle, avancerPartie, copierDans, creerJumelle, creerPartie, mondeDe, evenements } from '../../src/jeu/partie.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { coeurPlusProche, jugerPoussee, tresorMinPoussee, poussee } from '../../src/logique/poussee.js';
import { CAUSES_POUSSEE } from '../../src/logique/chemin-poussee.js';
import { creerDistances, LOIN } from '../../src/logique/distances.js';
import { TYPES_EPINGLE } from '../../src/logique/trame-format.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_TYPE, PO_LIGNES, PO_LARGEUR, PO_ORG, PO_FIN, VIDE } from '../../src/interface/lecteur-trame.js';
import { refusPoussee } from '../../src/interface/offre.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDePlan } from './arret-183.mjs';
import { joueurDePlan } from './plans-contact.mjs';

/** Les secondes où l'on compare ; les tics entre deux occasions, entre deux Poussées d'un joueur « + », et après un refus. */
export const SECONDES = [6, 12, 24, 48], PAUSE = 300, REPIT = 600, POULS = 60;
const LOIN_DE_TOUT = 8, PRES_D_ELLE = 3, PRES_DU_CORPS = 20;
const APPELS = [TYPES_EPINGLE.gisement, TYPES_EPINGLE.etendue];

/** Ce que la règle dit d'une Poussée du joueur vers `e`, le tour permis ou non : { n, cause, chemin }. L'état ne change pas. */
export function juger(m, e, tour) {
  const org = m.organismes[1], h = coeurPlusProche(m, org, e.x, e.y), J = m.etatJ2, lieu = J.lieu, W = m.travail.cheminPoussee;
  if (h < 0 || org.etat.coeurs[h].tresor[0] < tresorMinPoussee(m, 1)) return { n: 0, cause: 0, chemin: [] };
  if (!tour) J.lieu = { ...lieu, appelDroit: 0 };
  const n = jugerPoussee(m, org, e, h); J.lieu = lieu;
  return { n, cause: n > 0 ? 0 : W.cause, chemin: n > 0 ? Array.from(W.cellules.slice(0, n)) : [] };
}
/** Une occasion : refusée devant une rivale sans le tour, acceptée avec. Ses cellules, 0 sinon. */
export function occasion(m, e) { const a = juger(m, e, false); if (a.n > 0 || a.cause !== CAUSES_POUSSEE.rivale) return 0; return juger(m, e, true).n; }

/** La distance à (x, y) par le passage ouvert, ni mur ni rivale, un coin fermé fermant la diagonale (celle de la règle, 180-1), en cases ; et celle du corps relié, −1 si aucun n'y mène. */
let calcul = null, ferme = null;
function versPoint(m, x, y) {
  if (calcul === null || ferme.length !== m.N) { calcul = creerDistances(m.L, m.H); ferme = new Uint8Array(m.N); }
  for (let i = 0; i < m.N; i++) ferme[i] = m.mur[i] !== 0 || m.proprio[i] > 1 ? 1 : 0;
  ferme[y * m.L + x] = 0; calcul.calculer(ferme, [y * m.L + x], 1);
  let q = LOIN; for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1 && m.tDelie[i] < 0 && calcul.de[i] < q) q = calcul.de[i];
  return q >= LOIN ? -1 : q / 5;
}
const ecart = (L, a, b) => Math.max(Math.abs(a % L - b % L), Math.abs(Math.floor(a / L) - Math.floor(b / L)));

/** (214 b) Le point sans intérêt d'une Poussée de `n` cellules vers `e` : à la même distance du corps à vol d'oiseau (ou à PRES_DU_CORPS cases, si tout ce cercle est pris), le plus à l'opposé, où la même Poussée
 * part sans tour, avec autant de cellules. Son chemin finit à LOIN_DE_TOUT cases au moins de tout flocon où il reste à manger et de toute épingle, reste à PRES_D_ELLE cases de toute rivale, et ne
 * rapproche pas de `e` par le passage ouvert ; null sans lui. */
export function ailleurs(m, e, n) {
  const org = m.organismes[1], L = m.L, c = e.y * L + e.x, corps = Array.from(org.liste.subarray(0, org.n)).filter(i => m.tDelie[i] < 0), d0 = versPoint(m, e.x, e.y), rivales = [], fuir = [];
  let s = corps[0]; for (const i of corps) if (ecart(L, i, c) < ecart(L, s, c)) s = i;
  const X = s % L, Y = Math.floor(s / L), a = Math.atan2(e.y - Y, e.x - X), D = Math.hypot(e.x - X, e.y - Y), d = Int32Array.from(calcul.de);
  for (let i = 0; i < m.N; i++) if (m.proprio[i] > 1) rivales.push(i);
  for (const g of m.etat.gisements) if (g !== null && g.reste > 0) fuir.push(g.y * L + g.x);
  for (const q of org.etat.intentions) fuir.push(q.y * L + q.x);
  for (const R of [D, PRES_DU_CORPS]) for (let k = 0; k < 32; k++) {
    const t = a + Math.PI + (k % 2 === 0 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 16, x = Math.round(X + R * Math.cos(t)), y = Math.round(Y + R * Math.sin(t));
    if (x < 1 || y < 1 || x >= L - 1 || y >= m.H - 1 || m.mur[y * L + x] || m.proprio[y * L + x] !== 0) continue;
    const j = juger(m, { ...e, x, y, passage: null }, false);
    if (j.n !== n || d[j.chemin[n - 1]] / 5 < d0 || fuir.some(i => ecart(L, i, j.chemin[n - 1]) < LOIN_DE_TOUT) || rivales.some(i => j.chemin.some(q => ecart(L, i, q) < PRES_D_ELLE))) continue;
    return { x, y };
  }
  return null;
}
/** Pousse l'épingle `numero` du monde m tout de suite, entre deux tics ; `vers` : vers ce point, l'épingle restant où elle est. */
export function pousserVers(m, numero, vers = null) {
  const e = m.organismes[1].etat.intentions.find(i => i.n === numero); if (e === undefined) return false;
  const { x, y } = e, c = { type: 'pousser', org: 1, epingle: numero }, f = m.executeurs.pousser211 ?? m.executeurs.pousser;
  if (vers !== null) { e.x = vers.x; e.y = vers.y; }
  f(m, c); e.x = x; e.y = y;
  const p = poussee(m, 1); if (p === null || p.epingle !== numero) return false;
  p.but = y * m.L + x;   // (son chemin est tracé ; s'il se refaisait, il irait à l'épingle)
  return true;
}

/** Les occasions d'une partie de `plan`, à la graine `graine`, et leurs quatre suites. */
export async function copies(plan, graine, { fin = Infinity } = {}) {
  const P = creerPartie(lireLieu('contact'), { graine, journal: await journalDePlan(plan, graine) }), J = creerJumelle(P), m = mondeDe(P), L = [];
  let essais = 0, refusees = 0;
  while (m.tic < fin && m.organismes[1]) {
    if (m.tic % PAUSE === 0 && m.tic > 0) for (const e of m.organismes[1].etat.intentions) {
      if (!APPELS.includes(e.type) || poussee(m, 1) !== null) continue;
      essais++; if (juger(m, e, false).cause === CAUSES_POUSSEE.rivale) refusees++;
      const n = occasion(m, e); if (n === 0) continue;
      const g = m.gisement[e.y * m.L + e.x], u = ailleurs(m, e, n), avant = new Set(Array.from(m.organismes[1].liste.subarray(0, m.organismes[1].n))), r = { plan, graine, tic: m.tic, epingle: e.n, n, depart: versPoint(m, e.x, e.y), ailleurs: u !== null, vise: g > 0 && m.etat.lieu.gisements.tenu[g] === 0 };
      for (const mode of ['regle', 'rien', 'bruit', 'ailleurs']) {
        if (mode === 'ailleurs' && u === null) continue;
        copierDans(J, P); const M = J.monde, o = r[mode === 'ailleurs' ? 'vers' : mode] = { pas: [], cellules: [], azur: [], tenues: 0, neuves: 0, flocon: -1 }, neuves = new Set();
        if (mode === 'regle') o.part = pousserVers(M, e.n); else if (mode === 'ailleurs') o.part = pousserVers(M, e.n, u);
        for (let t = 1; t <= 10 * SECONDES.at(-1); t++) {
          avancerJumelle(J, 1); if (mode === 'bruit' && t === 1) o.part = pousserVers(M, e.n);
          if (g > 0 && o.flocon < 0 && M.etat.lieu.gisements.tenu[g] === 1) o.flocon = t;
          M.evenements.length = 0;
          if (!M.organismes[1]) break;
          if (t === 60) for (let i = 0; i < M.N; i++) if (M.proprio[i] === 1 && !avant.has(i)) neuves.add(i);
          if (SECONDES.includes(t / 10)) { o.pas.push(versPoint(M, e.x, e.y)); o.cellules.push(M.organismes[1].n); o.azur.push(M.organismes[2]?.n ?? 0); }
        }
        for (const i of neuves) if (M.proprio[i] === 1 && M.tDelie[i] < 0) o.tenues++; o.neuves = neuves.size;
      }
      L.push(r);
    }
    if (avancerPartie(P, 1) === 0) break;
  }
  return { plan, graine, essais, refusees, occasions: L };
}

/** Un joueur « + » : le plan, et ses Poussées. `voir` : la vue de la trame, pour l'offre de l'écran. */
function joueurPlus(nom) {
  const plus = nom.endsWith('+'), J = joueurDePlan(plus ? nom.slice(0, -1) : nom), m = { t: -Infinity, le: {}, partie: false }; let vue = null;
  return {
    voir: v => { vue = v; for (let r = 0; r < PO_LIGNES; r++) if (v.poussees[r * PO_LARGEUR + PO_ORG] === 1 && v.poussees[r * PO_LARGEUR + PO_FIN] > v.tic) m.partie = true; },
    decider: (o, sortie) => {
      let k = J(o, sortie); if (!plus || vue === null || vue.tic < 500 || vue.tic - m.t < (m.partie ? REPIT : POULS)) return k;
      let b = -1; for (let r = 0; r < EP_LIGNES; r++) { const n = vue.epingles[r * EP_LARGEUR + EP_NUMERO]; if (n !== VIDE && APPELS.includes(vue.epingles[r * EP_LARGEUR + EP_TYPE]) && refusPoussee(vue, n, 5) === 0 && (b < 0 || (m.le[n] ?? -1) < (m.le[b] ?? -1))) b = n; }
      if (b >= 0 && k === 0) { m.t = m.le[b] = vue.tic; m.partie = false; sortie.push({ type: 'pousser', epingle: b }); k++; }
      return k;
    },
  };
}
/** Une partie du plan, à l'écran, au mode `mode`. */
export function partie(plan, graine, { mode = 'regle', duree = null } = {}) {
  const J = joueurPlus(plan), r = { plan, graine, mode, poussees: 0, refus: {}, tours: 0, refaits: 0, sansPoint: 0 }, attente = [];
  let pose = false, debut = 0;
  const p = partieEcranJ2('contact', graine, { duree, decider: J.decider, voir: J.voir, suivre: P => {
    const m = mondeDe(P);
    if (!pose) {
      pose = true; const f = m.executeurs.pousser211 = m.executeurs.pousser;
      m.executeurs.pousser = (M, c) => {
        if (c.org !== 1) { f(M, c); return; }
        const e = M.organismes[1].etat.intentions.find(i => i.n === c.epingle), tour = e !== undefined && APPELS.includes(e.type) && poussee(M, 1) === null ? occasion(M, e) : 0;
        if (tour > 0) r.tours++;
        if (mode === 'tic') { attente.push([M.tic, c]); return; }
        if (mode === 'ailleurs' && tour > 0) { const u = ailleurs(M, e, tour); if (u !== null) pousserVers(M, c.epingle, u); else r.sansPoint++; return; }
        f(M, c);
      };
    }
    while (attente.length > 0 && attente[0][0] < m.tic) m.executeurs.pousser211(m, attente.shift()[1]);
    const l = poussee(m, 1); if (l !== null && l.debut !== debut && l.debut > 0) r.refaits++; debut = l === null ? 0 : l.debut;
    for (const e of evenements(P)) {
      if (e.type === 'poussee' && e.org === 1) r.poussees++;
      if (e.type === 'refus' && e.org === 1 && e.commande === 'pousser') r.refus[e.raison] = (r.refus[e.raison] ?? 0) + 1;
    }
  } });
  return { ...r, ...p.issue, cellules: p.cellules };
}
const mediane = l => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? null : (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
/** Le résumé des copies : pour chaque suite, les cases gagnées de plus que sans rien, les cellules de plus, celles qui restent des neuves. */
export function resumer(R) {
  const O = R.flatMap(r => r.occasions), T = O.filter(o => o.ailleurs), S = {};
  for (const [nom, L, k] of [['regle', O, 'regle'], ['bruit', O, 'bruit'], ['regleT', T, 'regle'], ['ailleurs', T, 'vers']]) S[nom] = {
    n: L.length, pas: SECONDES.map((_, q) => mediane(L.filter(o => o[k].pas[q] >= 0 && o.rien.pas[q] >= 0).map(o => o.rien.pas[q] - o[k].pas[q]))),
    trois: SECONDES.map((_, q) => L.filter(o => o[k].pas[q] >= 0 && o.rien.pas[q] >= 0 && o.rien.pas[q] - o[k].pas[q] >= 3).length), arrive: SECONDES.map((_, q) => [L.filter(o => o[k].pas[q] >= 0 && o[k].pas[q] <= 1).length, L.filter(o => o.rien.pas[q] >= 0 && o.rien.pas[q] <= 1).length]),
    cellules: SECONDES.map((_, q) => mediane(L.map(o => o[k].cellules[q] - o.rien.cellules[q]))), azur: SECONDES.map((_, q) => mediane(L.map(o => o[k].azur[q] - o.rien.azur[q]))), tenues: [L.reduce((a, o) => a + o[k].tenues, 0), L.reduce((a, o) => a + o[k].neuves, 0)],
    flocon: [L.filter(o => o.vise).length, L.filter(o => o.vise && o[k].flocon >= 0).length, L.filter(o => o.vise && o.rien.flocon >= 0).length],
  };
  return { parties: R.length, essais: R.reduce((a, r) => a + r.essais, 0), refusees: R.reduce((a, r) => a + r.refusees, 0), occasions: O.length, avec: R.filter(r => r.occasions.length > 0).length, ...S };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [quoi, plan, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = process.argv.includes('--json'), i = process.argv.indexOf('--mode'), mode = i < 0 ? 'regle' : process.argv[i + 1], R = [];
  if (!['copies', 'parties'].includes(quoi) || !plan || g === null) { console.error('usage : node tools/sondes/poussee-211.mjs copies|parties <plan> <a-b> [--mode regle|tic|ailleurs] [--json]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) { const r = quoi === 'copies' ? await copies(plan, k) : partie(plan, k, { mode }); R.push(r); if (json) console.log(JSON.stringify(r)); }
  console.log(JSON.stringify(quoi === 'copies' ? { resume: true, quoi, plan, graines: ab, ...resumer(R) } : { resume: true, quoi, plan, mode, graines: ab, parties: R.length, gagnees: R.filter(r => r.etat === 'gagne').length, poussees: R.reduce((a, r) => a + r.poussees, 0), tours: R.reduce((a, r) => a + r.tours, 0) }));
}
