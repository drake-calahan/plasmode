// Sonde de la décision 186, point (a) (cahier du J3, § 0.68, critère 186-1 ; docs/v2/s1/lot-s1-2f.md ; sa fumée : tests/sondes-s2f.test.mjs) : l'aperçu d'un
// déplacement du cœur dit « 31 pas · 62 S, tu en as 15 · environ 1 min 20 ». Le cœur met-il ce temps-là ?
//   node tools/sondes/duree-coeur-186.mjs [--lieux contact,lampe,dedale] [--graines 1-40] [--par 10] [--joue] [--json]
// Une partie de la politique d'écran (partieEcranJ2) par graine, jusqu'à un tic tiré au sort entre DEBUT et FIN ; là, une cellule du corps tirée au sort, à une
// distance elle-même tirée entre PRES et LOIN pas du cœur (dans le corps). Pour chacune :
// `annonce`, les tics que l'aperçu de la page donne (champ 45, une fois sa durée sue) ; `prix`, le S qu'il annonce ; `vecu`, les tics que le cœur met dans une copie de la
// partie où Azur décide et où le joueur ne donne plus d'ordre (ce que l'aperçu suppose) ; `fin` : « arrivé », « arrêté » (son bras s'est retiré), « long » (la borne).
// `juste` : arrivé, et l'annonce à PART près de ce qu'il a vécu. Un aperçu qui dit « il n'arrivera pas » (−1) ou « plus de 3 min » (la borne) n'annonce pas de durée : il
// est compté à part (`sansDuree`, avec ce que le cœur a fait), et la graine suivante vient. `--par` : autant de durées annoncées par lieu.
// `--joue` : la même, dans la partie même, l'automate donnant encore ses Appels, ses coupes et ses Morsures (`vecuJoue`) ; ni Poussée, ni organe, ni autre ordre au cœur.
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, creerJumelle, copierDans, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../../src/jeu/partie.js';
import { FANTOME, lancerFantome, avancerFantome, ecrireFantome, annulerFantome } from '../../src/jeu/fantome.js';
import { avancer, soumettre } from '../../src/logique/monde.js';
import { distanceDansCorps } from '../../src/logique/coeur.js';
import { AA_COUT, AA_RAISON, AA_Y } from '../../src/logique/trame-format.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { tirage } from './viser-163.mjs';

export const LIEUX_COEUR = Object.freeze(['contact', 'lampe', 'dedale']);
const DEBUT = 600, FIN = 2400, PRES = 8, LOIN = 45, PART = 0.2, BORNE = 2 * FANTOME.marche, MUETS = ['deplacerCoeur', 'pousser', 'exprimer', 'traiter'];

/** Un déplacement tiré au sort dans le corps : { pas, c } ; null si aucune cellule n'est à PRES pas. */
function tirer(m, alea, loin) {
  const org = m.organismes[1], H = org?.etat.coeurs[0]; if (H === undefined || !(H.cellule >= 0)) return null;
  const l = []; let max = 0;
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 1) { const d = distanceDansCorps(m, org, H.cellule, i); if (d >= PRES) { l.push([d, i]); max = Math.max(max, d); } }
  if (l.length === 0) return null;
  const pas = PRES + Math.floor(alea() * (Math.min(loin, max) - PRES + 1)), la = l.filter(q => q[0] === pas), i = la[Math.floor(alea() * la.length)][1];
  return { pas, c: { type: 'deplacerCoeur', coeur: 0, x: i % m.L, y: Math.floor(i / m.L) } };
}
/** Ce que l'aperçu de la page dit de l'ordre `c`, joué dans Q, une copie de P (P ne change pas) : [tics, S, refus]. */
function annoncer(Q, P, c) {
  const m = mondeDe(Q), lecteur = creerLecteur(); copierDans({ monde: m, region: new Uint8Array(m.N) }, P);
  const F = lancerFantome(Q, c, { mode: 'complet' }); do avancerFantome(F, 1e9); while (!F.fini || F.suite);
  for (let q = prendreTrame(Q); q; q = prendreTrame(Q)) rendreTrame(Q, q.buffer);
  ecrireFantome(Q, F); const q = prendreTrame(Q), A = lecteur.lire(q.buffer).apercuActe, r = [A[AA_Y], A[AA_COUT] / 1000, A[AA_RAISON]];
  rendreTrame(Q, q.buffer); annulerFantome(F); return r;
}
/** Suit la marche vers `cible`, depuis le tic `t0` : null tant qu'elle dure, sinon { tics, fin }. */
function suivre(m, cible, t0) {
  const H = m.organismes[1]?.etat.coeurs[0], tics = m.tic - t0;
  if (H !== undefined && H.cellule === cible) return { tics, fin: 'arrivé' };
  if (H === undefined || H.deplacement.actif === 0) return { tics, fin: 'arrêté' };
  return tics >= BORNE ? { tics, fin: 'long' } : null;
}
const juste = (annonce, r) => r !== null && r.fin === 'arrivé' && Math.abs(annonce - r.tics) <= PART * r.tics;

/** Le déplacement de la graine `graine` au lieu `lieu` ; null si la partie finit avant, ou si le corps n'a pas de cellule assez loin. */
export function mesurerDeplacement(lieu, graine, { joue = false, fin = FIN, loin = LOIN } = {}) {
  const alea = tirage(18610 + graine), T = DEBUT + Math.floor(alea() * (fin - DEBUT)), Q = creerPartie(lireLieu(lieu), { graine }); avancerPartie(Q, 1);
  let o = null, cible = -1, r = null;
  class Assez extends Error {}
  try {
    partieEcranJ2(lieu, graine, { duree: joue ? T + BORNE + 1 : T, suivre: P => {
      const m = mondeDe(P);
      if (m.tic === T) {
        const d = tirer(m, alea, loin); if (d === null) throw new Assez(); const { c } = d; cible = c.y * m.L + c.x;
        const [annonce, prix, refus] = annoncer(Q, P, c), H = m.organismes[1].etat.coeurs[0];
        o = { lieu, graine, tic: T, pas: d.pas, cible: [c.x, c.y], tresor: +H.tresor[0].toFixed(1), faim: H.faim, annonce, prix, refus };
        const J = creerJumelle(P), w = J.monde; copierDans(J, P); soumettre(w, { ...c, org: 1 });
        let v = null; do { avancer(w); w.evenements.length = 0; v = suivre(w, cible, T); } while (v === null);
        Object.assign(o, { vecu: v.tics, fin: v.fin, juste: datee(o) && juste(annonce, v) });
        if (!joue) throw new Assez();
        soumettreJoueur(P, c);
      } else if (o !== null) {
        if (m.tic === T + 1) for (const q of MUETS) m.executeurs[q] = () => {};
        r = suivre(m, cible, T); if (r !== null) throw new Assez();
      }
    } });
  } catch (e) { if (!(e instanceof Assez)) throw e; }
  if (o !== null && joue) Object.assign(o, { vecuJoue: r?.tics ?? null, finJoue: r?.fin ?? 'partie finie', justeJoue: datee(o) && juste(o.annonce, r) });
  return o;
}
/** L'aperçu annonce-t-il une durée ? (ni refus, ni « il n'arrivera pas », ni « plus de 3 min ») */
export const datee = o => o.refus === 0 && o.annonce > 0 && o.annonce < FANTOME.marche;
/** Le résumé d'un lieu, ou de tous. */
export function resumer(l, lieu = 'tous') {
  const d = l.filter(datee), s = l.filter(o => !datee(o)), r = { resume: true, lieu, dates: d.length, justes: d.filter(o => o.juste).length, sansDuree: s.length, sansDureeArrives: s.filter(o => o.fin === 'arrivé' && o.vecu < FANTOME.marche).length };
  if (d.some(o => 'justeJoue' in o)) r.justesJoue = d.filter(o => o.justeJoue).length; return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (nom, def) => { const k = args.indexOf(nom); return k >= 0 ? args[k + 1] : def; }, json = args.includes('--json'), joue = args.includes('--joue');
  const lieux = opt('--lieux', LIEUX_COEUR.join(',')).split(','), [a, b] = opt('--graines', '1-40').split('-').map(Number), par = Number(opt('--par', 10)), tout = [];
  if (!lieux.every(l => LIEUX_COEUR.includes(l)) || ![a, b ?? a, par].every(n => Number.isInteger(n) && n > 0)) { console.error('usage : node tools/sondes/duree-coeur-186.mjs [--lieux contact,lampe,dedale] [--graines 1-40] [--par 10] [--joue] [--json]'); process.exit(2); }
  for (const lieu of lieux) {
    const l = [];
    for (let g = a; g <= (b ?? a) && l.filter(datee).length < par; g++) { const o = mesurerDeplacement(lieu, g, { joue }); if (o === null) continue; l.push(o); if (json) console.log(JSON.stringify(o)); }
    tout.push(...l); console.log(JSON.stringify(resumer(l, lieu)));
  }
  if (lieux.length > 1) console.log(JSON.stringify(resumer(tout)));
}
