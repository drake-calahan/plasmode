// Décision 211-5 du J3 (cahier, § 0.93) : « Un bras arrêté devant une plaie dit la plaie et son temps, qu'une pointe la vise ou non ; jamais “il attend du sucre”. Jugé contre le livre du monde :
// la cause dite est la vraie 9 fois sur 10, graines jamais lues. » Et 213 (a) : une phrase se juge aussi chez les joueurs qui agissent, à part de ceux qui attendent.
// Un joueur neuf coupait un bras d'Azur devant le sien et appelait au-delà : sa plaie fermait le passage, aucune de ses pointes ne la visait plus, et l'écran accusait le sucre.
//
//   nice -n 19 node tools/sondes/plaie-211.mjs <plan>[,<plan>…] <a-b> [--module=<nom>=<arret.js>]… [--json]
//
//   <plan> : attendre, attendre3, vivres, assaut, trancher (plans-contact.mjs) ; `breche` : il tranche le bras d'Azur que touche le sien, puis appelle au-delà ; `detour`, `lampe`, `dedale` : le lieu, joué
//   par l'automate à l'écran (au Détour, le scalpel coupe le corps du joueur lui-même). --module : d'autres arret.js, qui lisent les mêmes trames : l'avant et l'après d'une même partie.
// La vérité est celle de creerVerite (arret-187.mjs), lue dans le monde sans le code de l'écran. À chaque tic et pour chaque Appel qui n'avance plus :
//   `mots` par cause : [écrits, vrais au tic où ils s'écrivent] ; `tics` par cause : [affichés, vrais] ; un mot est vrai si la cause est la première vraie du monde, ou l'est elle aussi, ou a le même remède (208 : une épingle mieux placée passe d'abord, ou le sucre manque) ;
//   `plaie` : les tics où la première cause vraie est une plaie, par ce que l'écran en dit ('rien' compris, passé les cinq secondes qu'il attend) ; `sansPointe` : ceux d'entre eux où aucune pointe ne vise la plaie, le cas de la décision ;
//   `temps` : [tics où le mot « plaie » est vrai, à plus d'une seconde du temps du monde].
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, journal, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur, JOUEUR } from '../../src/interface/lecteur-trame.js';
import { creerArrets, ARRETS, ARRET_DEBUT } from '../../src/interface/arret.js';
import { creerVueObservee } from '../../src/interface/automates/vue-observee.js';
import { decide, jetonsLibres } from '../../src/interface/automates/scripte.js';
import { refusCoupe } from '../../src/interface/offre.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { creerVerite, remedeDe } from './arret-187.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const LIEUX = Object.freeze(['detour', 'lampe', 'dedale']), AZUR = 2, REPIT_BRECHE = 300, OUVERTURE = 500, AU_DELA = 5;
/** Ceux qui agissent, et ceux qui attendent : ils se comptent à part (décision 213 a). */
export const ATTENDENT = Object.freeze(['attendre', 'attendre3']);

/** Il attend comme `trancher` au départ, puis, toutes les trente secondes, coupe un bras d'Azur que le sien touche et appelle au-delà de la coupe. */
export function joueurDeBreche() {
  const base = joueurDePlan('attendre'), vue = creerVueObservee(), m = { coupe: -Infinity, suite: null };
  return (o, sortie) => {
    const n = base(o, sortie);
    if (n > 0 || !decide(o.tic) || o.tic < OUVERTURE) return n;
    const v = vue.lire(o), { W, H, N, proprio: P } = v;
    if (m.suite !== null) { const c = m.suite; m.suite = null; if (jetonsLibres(v) > 0 && P[c.y * W + c.x] === 0) sortie.push({ type: 'appeler', ...c, typeAppel: 'etendue' }); return sortie.length; }
    if (o.tic - m.coupe < REPIT_BRECHE || jetonsLibres(v) < 2) return 0;
    for (let i = 0; i < N; i++) if (P[i] === JOUEUR) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i % W, y = (i - x) / W; if (P[(y + dy) * W + x + dx] !== AZUR) continue;
      const cx = x + 2 * dx, cy = y + 2 * dy, c = { type: 'couper', x0: cx - 2 * dy, y0: cy - 2 * dx, x1: cx + 2 * dy, y1: cy + 2 * dx, cible: AZUR }, a = { x: cx + AU_DELA * dx, y: cy + AU_DELA * dy };
      if (a.x < 0 || a.y < 0 || a.x >= W || a.y >= H || refusCoupe(v, c) !== 0) continue;
      m.coupe = o.tic; m.suite = a; sortie.push(c); return 1;
    }
    return 0;
  };
}
/** Le journal d'une partie jusqu'au tic `fin` : { lieu, ordres } ; `joueur` : un autre joueur que celui du plan, `{ lieu, decider }`. */
export function journalDe(quoi, graine, joueur = null, fin = Infinity) {
  let P0; const suivre = P => { P0 = P; }, lieu = joueur !== null ? joueur.lieu : LIEUX.includes(quoi) ? quoi : 'contact';
  const decider = joueur !== null ? joueur.decider : lieu === quoi ? null : quoi === 'breche' ? joueurDeBreche() : joueurDePlan(quoi);
  partieEcranJ2(lieu, graine, { suivre, duree: fin === Infinity ? null : fin, ...(decider === null ? {} : { decider }) }); return { lieu, ordres: journal(P0) };
}
const neuf = () => ({ mots: {}, tics: {}, plaie: {}, sansPointe: {}, temps: [0, 0] });
/** Une partie jugée : [nom, compte] par module. */
export function juger(quoi, graine, modules = [['écran', creerArrets]], fin = Infinity) {
  const { lieu, ordres } = journalDe(quoi, graine, null, fin), P = creerPartie(lireLieu(lieu), { graine, journal: ordres }), m = mondeDe(P), verite = creerVerite(m), lecteur = creerLecteur(), M = modules.map(([nom, creer]) => ({ nom, ecran: creer(), R: neuf() })), arrete = new Map();
  while (m.tic < fin && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    const S = verite.suivre(), t = prendreTrame(P); if (!t) break;
    const v = lecteur.lire(t.buffer);
    for (const [n, w] of S) arrete.set(n, w === null || w.arrive || w.marche ? 0 : (arrete.get(n) ?? 0) + 1);
    for (const { ecran, R } of M) {
      ecran.suivre(v); const dits = new Map(ecran.dits.map(d => [d.numero, d]));
      for (const [n, w] of S) {
        if (w === null) continue;
        const d = dits.get(n) ?? null;
        if (d !== null) { const vrai = w.cause === d.cause || w.vrai[d.cause] === true || remedeDe(d) === remedeDe(w), c = R.tics[d.cause] ??= [0, 0]; c[0]++; if (vrai) c[1]++; if (d.neuf) { const q = R.mots[d.cause] ??= [0, 0]; q[0]++; if (vrai) q[1]++; } }
        if (d !== null && d.cause === 'plaie' && w.vrai.plaie) { R.temps[0]++; const reste = w.fin > 0 ? w.fin : w.ouvre; if (Math.abs(d.fin - v.tic - reste) > 10) R.temps[1]++; }
        if (w.cause === 'plaie' && !w.arrive && !w.marche && (d !== null || arrete.get(n) > ARRET_DEBUT)) { const k = d === null ? 'rien' : d.cause; R.plaie[k] = (R.plaie[k] ?? 0) + 1; if (w.fin === 0) R.sansPointe[k] = (R.sansPointe[k] ?? 0) + 1; }
      }
    }
    rendreTrame(P, t.buffer);
  }
  return M.map(({ nom, R }) => [nom, R]);
}
/** Ajoute le compte `b` à `a`. */
export function ajouter(a, b) {
  for (const k of ['mots', 'tics']) for (const [c, [x, y]] of Object.entries(b[k])) { const q = a[k][c] ??= [0, 0]; q[0] += x; q[1] += y; }
  for (const k of ['plaie', 'sansPointe']) for (const [c, x] of Object.entries(b[k])) a[k][c] = (a[k][c] ?? 0) + x;
  for (const k of [0, 1]) a.temps[k] += b.temps[k]; return a;
}
/** Le résumé : mots et tics de toutes causes, [combien, vrais], puis les détails. */
export function resumer(R) { const somme = o => ARRETS.reduce((s, c) => [s[0] + (o[c]?.[0] ?? 0), s[1] + (o[c]?.[1] ?? 0)], [0, 0]); return { mots: somme(R.mots), tics: somme(R.tics), plaie: R.plaie, sansPointe: R.sansPointe, temps: R.temps, parCause: { mots: R.mots, tics: R.tics } }; }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), [plans, ab] = args.filter(a => !a.startsWith('--')), bornes = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = args.includes('--json');
  if (!plans || !bornes) { console.error('usage : node tools/sondes/plaie-211.mjs <plan>[,<plan>…] <a-b> [--module=<nom>=<arret.js>]… [--json]'); process.exit(2); }
  const modules = [['écran', creerArrets]], T = new Map();
  for (const a of args.filter(x => x.startsWith('--module='))) { const i = a.indexOf('=', 9); modules.push([a.slice(9, i), (await import(pathToFileURL(a.slice(i + 1)).href)).creerArrets]); }
  for (const plan of plans.split(',')) for (let g = Number(bornes[1]); g <= Number(bornes[2]); g++) for (const [nom, R] of juger(plan, g, modules)) {
    if (json) console.log(JSON.stringify({ plan, graine: g, module: nom, ...resumer(R) }));
    for (const cle of [plan, ATTENDENT.includes(plan) ? 'ceux qui attendent' : 'ceux qui agissent']) { const k = `${nom} | ${cle}`; T.set(k, ajouter(T.get(k) ?? neuf(), R)); }
  }
  for (const [k, R] of T) { const [module, cle] = k.split(' | '); console.log(JSON.stringify({ resume: cle, graines: ab, module, ...resumer(R) })); }
}
