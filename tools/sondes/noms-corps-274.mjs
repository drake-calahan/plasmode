// Décision 274 (d) (cahier du J3, § 0.156 ; lot T2b-29) : au téléphone, le nom d'une forme neuve (« Artère ») couvre-t-il ton corps ? Chaque partie est jouée par le joueur scripté de son lieu, ou par un plan de
// Premier contact ; l'écran est refait sans navigateur (ecranSansPage, carte-204.mjs) tous les cinq tics, et chaque nom posé est relevé avec sa boîte.
//
//   nice -n 10 node tools/sondes/noms-corps-274.mjs [--lieux eveil,detour,contact,lampe,dedale,carmin] [--plans vivres,trancher] [--graines 1-5] [--tailles 390x844,360x740,412x915] [--fin N]
//   node tools/sondes/noms-corps-274.mjs --resumer f.jsonl [g.jsonl …]
//
// Une ligne par nom et par taille : `images` où il devait être là (il est jeune, actives() le rend), `vus` où il l'est, `corps` où sa boîte passe sur une cellule de ton corps que tu vois, `flocon` sur un flocon révélé,
// `pire` le plus de cellules de ton corps sous lui, `loin` le plus grand écart, en px, entre sa boîte et la cellule qu'il nomme, `sauts` les fois où sa place a changé autour de sa forme, `premier` les images avant qu'il paraisse.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { ecranSansPage, chargerEcran204 } from './carte-204.mjs';
import { JOUEUR } from '../../src/interface/lecteur-trame.js';
import { gisementDe } from '../../src/interface/vue-ecran.js';
export const TELEPHONES = Object.freeze([[390, 844], [360, 740], [412, 915]].map(Object.freeze));

/** Les cellules de ton corps, et celles d'un flocon révélé, sous la boîte `b` (coin haut gauche), de plus d'un pixel de chaque côté. */
export function sousBoite(M, vue, camera, b) {
  const p = { x: 0.5, y: 0.5 }, c = camera.echelle, W = vue.W; let corps = 0, flocon = 0; M.versEcranDans(camera, 0, 0, p, 0.5);
  const i0 = Math.max(0, Math.floor((b.x + 1 - p.x) / c)), i1 = Math.min(W - 1, Math.ceil((b.x + b.l - 1 - p.x) / c) - 1), j0 = Math.max(0, Math.floor((b.y + 1 - p.y) / c)), j1 = Math.min(vue.H - 1, Math.ceil((b.y + b.h - 1 - p.y) / c) - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * W + i; if (vue.revele !== undefined && vue.revele[k] !== 1) continue; if (vue.proprio[k] === JOUEUR) corps++; if (gisementDe(vue, k) >= 0) flocon++; }
  return { corps, flocon };
}
/** L'écart, en px, entre la boîte et le point (x, y). */
export const ecartBoite = (b, x, y) => Math.hypot(Math.max(0, b.x - x, x - b.x - b.l), Math.max(0, b.y - y, y - b.y - b.h));
/** Une partie : une ligne par nom et par taille. */
export function mesurerNoms(M, { lieu, plan = null, graine, tailles = TELEPHONES, fin = null }) {
  const N = tailles.map(() => new Map());
  const voir = ecranSansPage(M, { lieu, tailles, pas: 10, signes: true, rendre() {}, suivre({ k, vue, camera, noms, actives }) {
    for (const a of actives) {
      let o = N[k].get(a.nom); if (o === undefined) N[k].set(a.nom, o = { nom: a.nom, images: 0, vus: 0, corps: 0, flocon: 0, pire: 0, loin: 0, sauts: 0, premier: -1, place: null });
      const q = noms.find(n => n.nom === a.nom); o.images++; if (q === undefined) continue; if (o.premier < 0) o.premier = o.images - 1; o.vus++;
      const s = sousBoite(M, vue, camera, q.boite); if (s.corps > 0) o.corps++; if (s.flocon > 0) o.flocon++; o.pire = Math.max(o.pire, s.corps); o.loin = Math.max(o.loin, Math.round(ecartBoite(q.boite, q.x, q.y)));
      const ou = `${Math.round(q.boite.x - q.x)} ${Math.round(q.boite.y - q.y)}`; if (o.place !== null && o.place !== ou) o.sauts++; o.place = ou;
    }
  } });
  const p = partieEcranJ2(lieu, graine, { duree: fin, decider: plan === null ? null : joueurDePlan(plan), voir });
  return { issue: p.issue, lignes: N.flatMap((m, k) => [...m.values()].map(o => { delete o.place; return { lieu, plan, graine, taille: tailles[k].join('x'), ...o }; })) };
}
export function resumer(L) {
  const T = {}; for (const o of L) { const r = T[o.taille] ??= { noms: 0, images: 0, vus: 0, corps: 0, flocon: 0, jamais: 0, court: 0, pire: 0, loin: 0, sauts: 0, tard: 0 }; r.noms++; for (const k of ['images', 'vus', 'corps', 'flocon', 'sauts']) r[k] += o[k]; r.pire = Math.max(r.pire, o.pire); r.loin = Math.max(r.loin, o.loin); if (o.vus === 0) r.jamais++; else if (o.vus < 6) r.court++; if (o.premier > 0) r.tard++; }
  return T;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--resumer');
  if (r >= 0) { console.log(JSON.stringify(resumer(args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"lieu"')).map(l => JSON.parse(l)))), null, 1)); process.exit(0); }
  const [a, b = a] = opt('graines', '1-5').split('-').map(Number), tailles = opt('tailles', TELEPHONES.map(t => t.join('x')).join(',')).split(',').map(t => t.split('x').map(Number)), M = await chargerEcran204(), fin = opt('fin', null);
  const suites = opt('plans', null) !== null ? opt('plans').split(',').map(plan => ({ lieu: 'contact', plan })) : opt('lieux', 'eveil,detour,contact,lampe,dedale,carmin').split(',').map(lieu => ({ lieu, plan: null }));
  for (const s of suites) for (let g = a; g <= b; g++) { const q = mesurerNoms(M, { ...s, graine: g, tailles, fin: fin === null ? null : Number(fin) }); for (const l of q.lignes) console.log(JSON.stringify(l)); console.error(s.lieu, s.plan, g, q.issue.etat, q.issue.tic); }
}
