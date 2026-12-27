// Lot T2b-4 du J3 (décisions 204, 206 et 208) : ce que carte-204.mjs ne dit pas des signes de la carte. Les mêmes quatre plans de Premier contact, joués à l'écran sans navigateur.
//
//   nice -n 10 node tools/sondes/signes-204.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--fin N] [--json]
//   node tools/sondes/signes-204.mjs --reunir f.jsonl [g.jsonl …]     les parties de --json, réunies en un résumé
//
// `sauts` (206 f) : un signe qui reste et change de place à l'écran, sans que ce qu'il nomme ait bougé d'autant ; par minute de jeu où il y a des signes. La caméra est fixe. (216 a) Une flèche qui se retourne passe de l'autre côté
// du contact : ce n'est pas un saut, `tours` la compte à part, et dit les sauts avec elle.
// `sautent.parole` (249 a) : le mot d'un signe est venu, parti ou changé, et sa pastille est restée : ce n'est pas un saut. Forme d'avant : la sonde suivait le milieu du signe et de son mot, et le comptait.
// `fleches` (219 b) : les images où un combat a sa flèche (`muettes` : sans place pour elle) ; de celles qui se voient, celles dont la pointe est à douze pixels au plus d'une cellule du
// perdant au contact (`touche`), celles qu'un trait y relie (`trait`), et celles qui couvrent une cellule du perdant (`perdant`). (225) `motsMuets` : le combat
// qui a le mot ne le montre pas, sans place ; `motsLoin` : il est à plus de quatorze pixels de la queue de sa flèche, un trait l'y tient.
// `orphelines` (219 c) : les images où une phrase de première fois est écrite, et où son signe n'est plus là depuis une demi-seconde.
// `pres` (206 b, 3) : les images où plus de trois signes, la flèche à part, sont à moins de six cases d'un contact. `sur` (204 c) : celles où un signe est sur une cellule de contact.
// `muets` (208 b, 1) : la part des bras à dix secondes de leur fin qui n'ont que leur anneau, sans leur compte.
// `bras` (208) : les bras arrêtés (ni Morsure, ni bras qui avance), en secondes, et ceux que rien n'explique : un temps court ou « en attente », et ressenti.js n'en sait pas la cause (`arrets`, puis `causes` : 208).
// `passages` (208 b, 5) : les passages fermés, et ceux dont on sait par qui. `premieres` (206 b, 5) : la seconde où chaque signe se montre, et celle où sa phrase vient.
// `croix` (225, vu à L30) : les croix d'un bras coupé de ton cœur, une par bras et par image ; celles que le mot d'un combat couvre (`mot`), celles qu'un signe couvre (`couvertes`, et `signes`, lequel) ;
// les pastilles d'un bras coupé, et de celles-là, celles qui portent le signe d'un bras bloqué (`bloques`).
// `ruptures` (237 b, 238 d) : de même les croix d'une rupture, et le mot qu'elles portent (lireRuptures) ;
// `coupes` (228 a) : les images où un bras est coupé de ton cœur à ce tic (`la`) ; celles où la carte dit « Bras coupé » (`dits`), où elle le dit deux fois (`deux`), où le mot est loin de sa croix, au bout d'un trait
// (`loin`), où il couvre une croix (`sur`) ; et celles où le monde dit autre chose (`faux` : la part la plus proche de l'Appel est reliée à un cœur, verites-204.mjs).
// `noms` (228 c) : les noms de structures que cette image pouvait montrer (`actifs`), ceux qu'elle montre (`montres`), et parmi eux ceux qui couvrent un contact, un cœur, une croix, un mot ou un signe, ou qui ont Azur
// en vue à moins de six cases (`azur`).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mesurerCarte, chargerEcran204, presDuContact, PLANS_204 } from './carte-204.mjs';
import { TAILLES } from './bulles-190.mjs';
import { SIGNES_DITS } from '../../src/interface/premieres.js';
import { SIGNES_MAX } from '../../src/interface/signes.js';
import { passageFerme } from '../../src/interface/textes/ressenti.js';
import { morceaux, brasVers } from './verites-204.mjs';
import { estReste } from '../../src/interface/vue-ecran.js';
import { TYPE_MORSURE, JOUEUR, SO_LIGNES, CO_X, CO_Y, CO_LARGEUR, CO_LIGNES } from '../../src/interface/lecteur-trame.js';

const BOUGE = 4, MINUTE = 600, TOUCHE = 12, SENS = 16, LOIN = 14;
/** Une flèche posée, à la fin de son chemin : de sa pointe à la cellule du perdant la plus proche au contact, en px ; et celles du perdant qu'elle couvre (sa tête, sa hampe). */
function pointeDe(M, vue, camera, contacts, o, toi) {
  const a = o.vise * 2 * Math.PI / SENS, u = Math.cos(a), w = Math.sin(a), p = { x: 0, y: 0 }; let loin = Infinity, couvre = 0;
  for (const i of contacts) { if ((vue.proprio[i] === JOUEUR) === toi) continue; const x = i % vue.W; M.versEcranDans(camera, 2 * x + 1, 2 * ((i - x) / vue.W) + 1, p, 0.5); loin = Math.min(loin, Math.hypot(p.x - o.x - o.r * u, p.y - o.y - o.r * w)); const s = (p.x - o.x) * u + (p.y - o.y) * w, t = Math.abs((p.y - o.y) * u - (p.x - o.x) * w); if (Math.abs(s) <= o.r && t <= (s > 0 ? 0.76 * (o.r - s) : 0.34 * o.r)) couvre++; }
  return { loin, couvre };
}
/** Où est cette marque, où elle est de ce qu'elle nomme, et où est sa pastille : le rond ou le losange, du côté de ce qu'elle nomme, son texte de l'autre (signes.js, milieu). */
export const placeDe = o => ({ x: o.x, y: o.y, dx: o.x - o.ax, dy: o.y - o.ay, azur: o.azur, pastille: o.large > 0 ? o.x + (o.x >= o.ax ? -1 : 1) * (o.l / 2 - o.large) : null });
/** (249 a) Son mot vient ou s'en va, à côté d'une pastille qui n'a pas bougé : le signe n'a pas sauté. `parole` les compte à part. */
export const parole = (q, o) => { const p = placeDe(o).pastille; return p !== null && q.pastille !== null && Math.abs(q.pastille - p) <= BOUGE && Math.abs(q.y - o.y) <= BOUGE; };
/** (225) Le mot d'un combat a suivi sa flèche, qui vient de changer de place : un seul saut, le sien. */
function saSuite(o, avant, pose) { const f = pose.find(q => q.genre === 'combat' && q.wx === o.wx && q.wy === o.wy), q = f === undefined ? undefined : avant.get(f.cle); return q !== undefined && Math.hypot(q.x - f.x, q.y - f.y) > BOUGE; }
/** La demi-largeur de la croix d'un bras coupé, son bord sombre compris (ressenti.js, tracerCoupe). */
const CROIX = 10;
/** Les croix d'un bras coupé à cette image, ce qui est posé dessus, et les pastilles de ces bras. */
export function lireCroix(M, camera, pose, modele, e = 1) {
  const r = { vues: 0, mot: 0, couvertes: 0, signes: {}, pastilles: 0, bloques: 0 }, p = { x: 0, y: 0 };
  for (const q of modele.services) {
    const f = q.coupe ?? null; if (f === null) continue; M.versEcranDans(camera, 2 * f.x + 1, 2 * f.y + 1, p, 0.5); r.vues++;
    const dessus = new Set(pose.filter(o => Math.abs(o.x - p.x) < o.l / 2 + CROIX * e && Math.abs(o.y - p.y) < o.h / 2 + CROIX * e).map(o => o.genre)); if (dessus.size > 0) r.couvertes++; if (dessus.has('perte')) r.mot++; for (const g of dessus) r.signes[g] = (r.signes[g] ?? 0) + 1;
  }
  const de = (L, n) => (L ?? []).find(a => a.numero === n);
  for (const o of pose) if (o.genre === 'bras' && (de(modele.arrets, o.numero) ?? de(modele.causes, o.numero))?.cause === 'coupe') { r.pastilles++; if (o.nom === 'barre') r.bloques++; }
  return r;
}
/** (228 a) « Bras coupé » à cette image, et ce qu'en dit le monde `m`, au même tic. */
export function lireCoupes(M, camera, pose, modele, m, e = 1) {
  const r = { la: 0, dits: 0, deux: 0, loin: 0, sur: 0, faux: 0, decale: 0 }, p = { x: 0, y: 0 }, L = pose.filter(o => o.genre === 'brasCoupe' && !(o.numero < 0)); if (modele.services.some(q => q.rompu === true && (q.coupe ?? null) !== null)) r.la = 1;
  if (L.length === 0) return r; r.dits = 1; if (L.length > 1) r.deux = 1;
  for (const o of L) {
    if (Math.hypot(Math.max(0, Math.abs(o.x - o.ax) - o.l / 2), Math.max(0, Math.abs(o.y - o.ay) - o.h / 2)) > (CROIX + LOIN) * e) r.loin = 1;
    for (const q of modele.services) { const f = q.coupe ?? null; if (f === null) continue; M.versEcranDans(camera, 2 * f.x + 1, 2 * f.y + 1, p, 0.5); if (Math.abs(o.x - p.x) < o.l / 2 + CROIX * e && Math.abs(o.y - p.y) < o.h / 2 + CROIX * e) r.sur = 1; }
    const w = m === null ? null : m(o.numero); if (w === null) r.decale = 1; else if (w.relie !== false) r.faux = 1;
  }
  return r;
}
/** (237 b, 238 d) Les croix d'une rupture (« Rompu ici », « Passage fermé », et non « un chemin de moins ») à cette image : combien (`vues`), combien qu'un signe couvre (`couvertes`, `signes` : lequel) ; `la` : il y en a, `dits` : l'une dit « Bras coupé », `deux` : ce mot s'y lit deux fois, croix d'un Appel comprise, `sur` : il couvre une croix. */
export function lireRuptures(M, camera, pose, modele, e = 1) {
  const r = { la: 0, vues: 0, couvertes: 0, signes: {}, dits: 0, deux: 0, sur: 0 }, p = { x: 0, y: 0 }, L = pose.filter(o => o.genre === 'brasCoupe'), sur = o => Math.abs(o.x - p.x) < o.l / 2 + CROIX * e && Math.abs(o.y - p.y) < o.h / 2 + CROIX * e;
  if (L.some(o => o.numero < 0)) r.dits = 1; if (L.length > 1) r.deux = 1;
  for (const q of modele.ruptures ?? []) {
    if (!/^(Rompu ici|Passage fermé)/.test(q.texte) || /un chemin de moins/.test(q.texte)) continue; M.versEcranDans(camera, 2 * q.x + 1, 2 * q.y + 1, p, 0.5); r.la = 1; r.vues++;
    const dessus = new Set(pose.filter(sur).map(o => o.genre)); if (dessus.size > 0) r.couvertes++; if (dessus.has('brasCoupe')) r.sur = 1; for (const g of dessus) r.signes[g] = (r.signes[g] ?? 0) + 1;
  }
  return r;
}
/** (228 c) Les noms de structures d'une image, et ce qu'ils couvrent. */
export function lireNoms(M, vue, camera, noms, actives, contacts, pose, modele, e = 1) {
  const r = { actifs: actives.length, montres: noms.length, contact: 0, coeur: 0, croix: 0, signe: 0, azur: 0 }, p = { x: 0, y: 0 }, c = camera.echelle, W = vue.W, ou = (x, y) => M.versEcranDans(camera, 2 * x + 1, 2 * y + 1, p, 0.5), sur = (b, x, y, l, h) => x + l / 2 > b.x && x - l / 2 < b.x + b.l && y + h / 2 > b.y && y - h / 2 < b.y + b.h;
  for (const { boite: b } of noms) {
    if (contacts.some(i => { ou(i % W, Math.floor(i / W)); return sur(b, p.x, p.y, c, c); })) r.contact++;
    let coeur = false; for (let k = 0; k < CO_LIGNES; k++) if (vue.coeurs[k * CO_LARGEUR + CO_X] >= 0) { ou(vue.coeurs[k * CO_LARGEUR + CO_X], vue.coeurs[k * CO_LARGEUR + CO_Y]); coeur ||= sur(b, p.x, p.y, 12 * e, 12 * e); } if (coeur) r.coeur++;
    if (modele.services.some(q => { const f = q.coupe ?? null; if (f === null) return false; ou(f.x, f.y); return sur(b, p.x, p.y, 2 * CROIX * e, 2 * CROIX * e); })) r.croix++;
    if (pose.some(o => sur(b, o.x, o.y, o.l, o.h))) r.signe++;
    let pres = false; for (let i = 0; i < vue.N && !pres; i++) { const o = vue.proprio[i]; if (o <= JOUEUR || o > SO_LIGNES || vue.revele[i] !== 1 || estReste(vue, i)) continue; ou(i % W, Math.floor(i / W)); pres = Math.hypot(Math.max(0, b.x - p.x, p.x - b.x - b.l), Math.max(0, b.y - p.y, p.y - b.y - b.h)) < 5.99 * c; } if (pres) r.azur++;
  }
  return r;
}
const unir = (a, b) => { for (const [k, n] of Object.entries(b)) if (typeof n === 'number') a[k] = (a[k] ?? 0) + n; else unir(a[k] ??= {}, n); return a; };
/** Une partie : `{ bilans, tailles: [{ taille, minutes: [sauts], images, pres, sur }], bras, passages, premieres }`. */
export function mesurerSignes(M, plan, graine, { tailles = TAILLES, fin = null } = {}) {
  const T = tailles.map(t => ({ taille: t.join('x'), minutes: {}, tours: {}, fleches: { vives: 0, montrees: 0, touche: 0, trait: 0, perdant: 0, mots: 0, dits: 0, loin: 0 }, images: 0, pres: 0, sur: 0, comptes: 0, muets: 0, croix: {}, ruptures: {}, coupes: {}, noms: {}, places: new Map(), sautent: {} })), bras = { arretes: 0, sans: 0, cas: [] }, courants = new Map(), passages = { tous: 0, dits: 0 }, vus = new Set(), premieres = {};
  const jugee = new Map(); let ticJuge = -1;
  // le bras de cette épingle, dans le monde qui vient de jouer ce tic (il compte déjà le suivant) ; null, s'il est ailleurs, ou si l'épingle n'y est plus
  const juger = (vue, monde) => n => { const w = monde(); if (w.tic !== vue.tic + 1) return null; if (ticJuge !== vue.tic) { ticJuge = vue.tic; jugee.clear(); } if (!jugee.has(n)) { const q = w.organismes[JOUEUR].etat.intentions.find(q => q.n === n); jugee.set(n, q === undefined ? null : brasVers(w, morceaux(w, JOUEUR), q)); } return jugee.get(n); };
  const suivre = ({ k, vue, signes, ressenti, premieres: P, camera, d, noms, actives, contacts, monde }) => {
    const t = T[k], m = Math.floor(vue.tic / MINUTE), avant = t.places; t.places = new Map(); t.images++; if (signes.pose.length > 0) { t.minutes[m] ??= 0; t.tours[m] ??= 0; }
    unir(t.croix, lireCroix(M, camera, signes.pose, ressenti, Math.max(1, d.e)));
    unir(t.ruptures, lireRuptures(M, camera, signes.pose, ressenti, Math.max(1, d.e)));
    unir(t.coupes, lireCoupes(M, camera, signes.pose, ressenti, juger(vue, monde), Math.max(1, d.e))); unir(t.noms, lireNoms(M, vue, camera, noms, actives, contacts, signes.pose, ressenti, Math.max(1, d.e)));
    let n = 0, sur = false; const vives = signes.front.fleches.filter(f => f.vive); t.fleches.vives += vives.length; if (vives.some(f => f.mot)) t.fleches.mots++;
    for (const o of signes.pose) {
      if (o.genre === 'bras' && (o.part >= 0 || o.etat === 'finit')) { t.comptes++; if (o.texte === null) t.muets++; }
      const q = avant.get(o.cle); t.places.set(o.cle, placeDe(o));
      // il a bougé à l'écran, et son écart à ce qu'il nomme a changé : il n'a pas seulement suivi son épingle
      if (q !== undefined && Math.hypot(q.x - o.x, q.y - o.y) > BOUGE && Math.hypot(q.dx - o.x + o.ax, q.dy - o.y + o.ay) > BOUGE) if (parole(q, o)) t.sautent.parole = (t.sautent.parole ?? 0) + 1; else if ((o.genre === 'combat' || o.genre === 'perte') && q.azur !== o.azur) t.tours[m] += o.genre === 'combat' ? 1 : 0; else if (o.genre === 'perte' && saSuite(o, avant, signes.pose)) t.sautent.suite = (t.sautent.suite ?? 0) + 1; else { t.minutes[m]++; t.sautent[o.genre] = (t.sautent[o.genre] ?? 0) + 1; }
      const b = { x: o.x - o.l / 2, y: o.y - o.h / 2, l: o.l, h: o.h }; if (o.genre !== 'combat' && o.nom !== 'mot' && contacts.length > 0 && presDuContact(vue, contacts, camera, b, M.versEcranDans)) n++;
      if (o.genre === 'combat') { const l = pointeDe(M, vue, camera, contacts, o, !o.azur), F = t.fleches; F.montrees++; if (o.relie) F.trait++; else if (l.loin <= TOUCHE + 0.01 || contacts.length === 0) F.touche++; if (l.couvre > 0) F.perdant++; continue; }
      if (o.genre === 'perte') { t.fleches.dits++; if (Math.hypot(Math.max(0, Math.abs(o.x - o.ax) - o.l / 2), Math.max(0, Math.abs(o.y - o.ay) - o.h / 2)) > LOIN * Math.max(1, d.e)) t.fleches.loin++; }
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
    const b = P.bulle(); if (b !== null) { const p = premieres[SIGNES_DITS[b.signe]]; if (p.dit === null) p.dit = Math.round(vue.tic / 10); if (courante !== b.signe) p.fois++; if (signes.premiers[b.signe] === null && absent === b.signe) orphelines++; absent = signes.premiers[b.signe] === null ? b.signe : -1; } else absent = -1; courante = b === null ? -1 : b.signe;
  };
  let courante = -1, absent = -1, orphelines = 0;
  const r = mesurerCarte(M, plan, graine, { tailles, fin, signes: true, suivre });
  return { plan, graine, issue: r.issue.etat, tic: r.issue.tic, bilans: r.bilans, tailles: T.map(({ places, minutes, tours, ...o }) => ({ ...o, minutes: Object.values(minutes), tours: Object.values(tours) })), orphelines, bras, passages, premieres };
}
const quantile = (L, q) => (L.length === 0 ? null : [...L].sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(q * L.length))]), pc = (a, b) => (b > 0 ? Math.round(1000 * a / b) / 10 : null);
/** Les parties réunies. */
export function resumerSignes(L) {
  const R = { parties: L.length, orphelines: L.reduce((a, p) => a + p.orphelines, 0), tailles: {}, bras: null, passages: null, premieres: {} };
  for (const p of L) for (const t of p.tailles) { const r = R.tailles[t.taille] ??= { images: 0, pres: 0, sur: 0, comptes: 0, muets: 0, minutes: [], tours: [], sautent: {}, croix: { vues: 0, mot: 0, couvertes: 0, signes: {}, pastilles: 0, bloques: 0 }, ruptures: { la: 0, vues: 0, couvertes: 0, signes: {}, dits: 0, deux: 0, sur: 0 }, coupes: { la: 0, dits: 0, deux: 0, loin: 0, sur: 0, faux: 0, decale: 0, parPlan: {} }, noms: { actifs: 0, montres: 0, contact: 0, coeur: 0, croix: 0, signe: 0, azur: 0 }, fleches: { vives: 0, montrees: 0, touche: 0, trait: 0, perdant: 0, mots: 0, dits: 0, loin: 0 } }; unir(r.croix, t.croix ?? {}); unir(r.ruptures, t.ruptures ?? {}); unir(r.coupes, t.coupes ?? {}); unir(r.coupes.parPlan, { [p.plan]: { dits: t.coupes?.dits ?? 0, faux: t.coupes?.faux ?? 0 } }); unir(r.noms, t.noms ?? {}); r.images += t.images; r.pres += t.pres; r.sur += t.sur; r.comptes += t.comptes; r.muets += t.muets; r.minutes.push(...t.minutes); r.tours.push(...t.tours); for (const k of Object.keys(r.fleches)) r.fleches[k] += t.fleches[k]; for (const [g, n] of Object.entries(t.sautent)) r.sautent[g] = (r.sautent[g] ?? 0) + n; }
  for (const r of Object.values(R.tailles)) { const m = r.minutes, avec = m.map((n, k) => n + r.tours[k]), F = r.fleches; Object.assign(r, { tours: { parMinute: Math.round(100 * r.tours.reduce((a, b) => a + b, 0) / Math.max(1, m.length)) / 100, avec: { mediane: quantile(avec, 0.5), p95: quantile(avec, 0.95), pire: Math.max(0, ...avec) } }, fleches: { muettes: pc(F.vives - F.montrees, F.vives), touche: pc(F.touche, F.montrees), trait: pc(F.trait, F.montrees), perdant: pc(F.perdant, F.montrees), motsMuets: pc(F.mots - F.dits, F.mots), motsLoin: pc(F.loin, F.dits) }, pres: pc(r.pres, r.images), sur: pc(r.sur, r.images), muets: pc(r.muets, r.comptes), croix: { ...r.croix, mot: pc(r.croix.mot, r.croix.vues), couvertes: pc(r.croix.couvertes, r.croix.vues), bloques: pc(r.croix.bloques, r.croix.pastilles) }, ruptures: { ...r.ruptures, couvertes: pc(r.ruptures.couvertes, r.ruptures.vues), dits: pc(r.ruptures.dits, r.ruptures.la) }, sauts: { mediane: quantile(m, 0.5), p95: quantile(m, 0.95), pire: Math.max(0, ...m), tenu: pc(m.filter(n => n <= 2).length, m.length) }, minutes: m.length }); }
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
