// Lot T2b-4 du J3 (décisions 204, 206 et 208) : ce que carte-204.mjs ne dit pas des signes de la carte. Les mêmes quatre plans de Premier contact, joués à l'écran sans navigateur.
//
//   nice -n 10 node tools/sondes/signes-204.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--fin N] [--json]
//   node tools/sondes/signes-204.mjs --reunir f.jsonl [g.jsonl …]     les parties de --json, réunies en un résumé
//
// `sauts` (206 f) : un signe qui reste et change de place à l'écran, sans que ce qu'il nomme ait bougé d'autant ; par minute de jeu où il y a des signes. La caméra est fixe.
// `pres` (206 b, 3) : les images où plus de trois signes, la flèche à part, sont à moins de six cases d'un contact. `sur` (204 c) : celles où un signe est sur une cellule de contact.
// `muets` (208 b, 1) : la part des bras à dix secondes de leur fin qui n'ont que leur anneau, sans leur compte.
// `bras` (208) : les bras arrêtés (ni Morsure, ni bras qui avance), en secondes, et ceux que rien n'explique : un temps court ou « en attente », et ressenti.js n'en sait pas la cause (`arrets`, puis `causes` : 208).
// `passages` (208 b, 5) : les passages fermés, et ceux dont on sait par qui. `premieres` (206 b, 5) : la seconde où chaque signe se montre, et celle où sa phrase vient.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mesurerCarte, chargerEcran204, cellulesDeContact, presDuContact, PLANS_204 } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';
import { SIGNES_DITS } from '../../src/interface/premieres.js';
import { SIGNES_MAX } from '../../src/interface/signes.js';
import { passageFerme } from '../../src/interface/textes/ressenti.js';
import { TYPE_MORSURE } from '../../src/interface/lecteur-trame.js';

const BOUGE = 4, MINUTE = 600;
/** Une partie : `{ bilans, tailles: [{ taille, minutes: [sauts], images, pres, sur }], bras, passages, premieres }`. */
export function mesurerSignes(M, plan, graine, { tailles = TAILLES, fin = null } = {}) {
  const T = tailles.map(t => ({ taille: t.join('x'), minutes: {}, images: 0, pres: 0, sur: 0, comptes: 0, muets: 0, places: new Map(), sautent: {} })), bras = { arretes: 0, sans: 0, cas: [] }, courants = new Map(), passages = { tous: 0, dits: 0 }, vus = new Set(), premieres = {};
  const suivre = ({ k, vue, signes, ressenti, premieres: P, camera }) => {
    const t = T[k], m = Math.floor(vue.tic / MINUTE), avant = t.places; t.places = new Map(); t.images++; if (signes.pose.length > 0) t.minutes[m] ??= 0;
    const contacts = cellulesDeContact(vue); let n = 0, sur = false;
    for (const o of signes.pose) {
      if (o.genre === 'bras' && o.part >= 0) { t.comptes++; if (o.texte === null) t.muets++; }
      const q = avant.get(o.cle); t.places.set(o.cle, { x: o.x, y: o.y, dx: o.x - o.ax, dy: o.y - o.ay });
      // il a bougé à l'écran, et son écart à ce qu'il nomme a changé : il n'a pas seulement suivi son épingle
      if (q !== undefined && Math.hypot(q.x - o.x, q.y - o.y) > BOUGE && Math.hypot(q.dx - o.x + o.ax, q.dy - o.y + o.ay) > BOUGE) { t.minutes[m]++; t.sautent[o.genre] = (t.sautent[o.genre] ?? 0) + 1; }
      const b = { x: o.x - o.l / 2, y: o.y - o.h / 2, l: o.l, h: o.h }; if (o.genre !== 'combat' && contacts.length > 0 && presDuContact(vue, contacts, camera, b, M.versEcranDans)) n++;
      if (contacts.length > 0 && presDuContact(vue, contacts, camera, b, M.versEcranDans, 0.5)) sur = true;
    }
    if (n > SIGNES_MAX) t.pres++; if (sur) t.sur++;
    if (k !== 0) return;
    // les bras : une image tous les cinq tics
    const la = new Set();
    for (const q of ressenti.services) {
      if (q.type === TYPE_MORSURE) continue; const a = ressenti.arrets.find(o => o.numero === q.numero) ?? null; if (a === null && q.dans === null && q.etat !== 'attente') continue;
      bras.arretes += 0.5; if (a !== null || ressenti.causes.some(o => o.numero === q.numero)) continue; bras.sans += 0.5; la.add(q.numero);
      let c = courants.get(q.numero); if (c === undefined) { courants.set(q.numero, c = { numero: q.numero, tic: vue.tic, fin: vue.tic, etat: q.etat, dans: q.dans, dabord: q.dabord === true, route: q.route === true, garde: q.garde, x: q.x1, y: q.y1, loin: Math.round(Math.hypot(q.x1 - q.x0, q.y1 - q.y0)) }); bras.cas.push(c); } c.fin = vue.tic;
    }
    for (const n of [...courants.keys()]) if (!la.has(n)) courants.delete(n);
    for (const o of ressenti.ruptures) if (/^Passage fermé/.test(o.texte)) { const id = `${o.x},${o.y},${o.t0}`; if (vus.has(id)) continue; vus.add(id); passages.tous++; if (o.texte !== passageFerme(0)) passages.dits++; }
    for (let i = 0; i < SIGNES_DITS.length; i++) if (signes.premiers[i] !== null) (premieres[SIGNES_DITS[i]] ??= { montre: Math.round(vue.tic / 10), dit: null, fois: 0 });
    const b = P.bulle(); if (b !== null) { const p = premieres[SIGNES_DITS[b.signe]]; if (p.dit === null) p.dit = Math.round(vue.tic / 10); if (courante !== b.signe) p.fois++; } courante = b === null ? -1 : b.signe;
  };
  let courante = -1;
  const r = mesurerCarte(M, plan, graine, { tailles, fin, signes: true, suivre });
  return { plan, graine, issue: r.issue.etat, tic: r.issue.tic, bilans: r.bilans, tailles: T.map(({ places, minutes, ...o }) => ({ ...o, minutes: Object.values(minutes) })), bras, passages, premieres };
}
const quantile = (L, q) => (L.length === 0 ? null : [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(q * L.length))]), pc = (a, b) => (b > 0 ? Math.round(1000 * a / b) / 10 : null);
/** Les parties réunies. */
export function resumerSignes(L) {
  const R = { parties: L.length, tailles: {}, bras: null, passages: null, premieres: {} };
  for (const p of L) for (const t of p.tailles) { const r = R.tailles[t.taille] ??= { images: 0, pres: 0, sur: 0, comptes: 0, muets: 0, minutes: [], sautent: {} }; r.images += t.images; r.pres += t.pres; r.sur += t.sur; r.comptes += t.comptes; r.muets += t.muets; r.minutes.push(...t.minutes); for (const [g, n] of Object.entries(t.sautent)) r.sautent[g] = (r.sautent[g] ?? 0) + n; }
  for (const r of Object.values(R.tailles)) { const m = r.minutes; Object.assign(r, { pres: pc(r.pres, r.images), sur: pc(r.sur, r.images), muets: pc(r.muets, r.comptes), sauts: { mediane: quantile(m, 0.5), p95: quantile(m, 0.95), pire: Math.max(0, ...m), tenu: pc(m.filter(n => n <= 2).length, m.length) }, minutes: m.length }); }
  const cas = L.flatMap(p => p.bras.cas.map(c => ({ plan: p.plan, graine: p.graine, ...c }))), som = f => L.reduce((a, p) => a + f(p), 0);
  R.bras = { arretes: som(p => p.bras.arretes), sans: som(p => p.bras.sans), part: pc(som(p => p.bras.sans), som(p => p.bras.arretes)), cas: cas.length, longs: cas.filter(c => c.fin - c.tic >= 20).length, attente: cas.filter(c => c.etat === 'attente').length };
  R.passages = { tous: som(p => p.passages.tous), dits: som(p => p.passages.dits) };
  for (const cle of SIGNES_DITS) { const Q = L.map(p => p.premieres[cle]).filter(q => q !== undefined), d = Q.filter(q => q.dit !== null); R.premieres[cle] = { parties: Q.length, dites: d.length, attente: quantile(d.map(q => q.dit - q.montre), 0.5), attenteP95: quantile(d.map(q => q.dit - q.montre), 0.95), redites: d.filter(q => q.fois > 1).length }; }
  return { ...R, cas };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir');
  if (r >= 0) { const L = args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l))); console.log(JSON.stringify(resumerSignes(L), null, 1)); process.exit(0); }
  const [a, b = a] = opt('graines', '1-10').split('-').map(Number), tailles = opt('tailles', TAILLES.map(t => t.join('x')).join(',')).split(',').map(t => t.split('x').map(Number)), M = await chargerEcran204(), L = [];
  for (const plan of opt('plans', PLANS_204.join(',')).split(',')) for (let g = a; g <= b; g++) { const q = mesurerSignes(M, plan, g, { tailles, fin: opt('fin', null) === null ? null : Number(opt('fin')) }); L.push(q); if (args.includes('--json')) console.log(JSON.stringify(q)); else console.error(plan, g, q.issue, q.tic); }
  if (!args.includes('--json')) { const { cas, ...R } = resumerSignes(L); console.log(JSON.stringify(R, null, 1)); for (const c of cas) console.log(JSON.stringify(c)); }
}
