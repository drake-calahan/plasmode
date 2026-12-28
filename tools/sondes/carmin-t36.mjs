// PLASMODE v2 — lot T3-6, « Carmin vient », décision 256 (b) du J3 (docs/v2/s1/lot-t3-6.md ; sa fumée : tests/sondes-t36.test.mjs). Rien du jeu ne change : la partie est celle de carmin-t34.mjs, lue tic par tic.
// Question 1 : quand elle est plus près, que perd le joueur simulé, et sait-il parer ?
//
//   nice -n 19 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t36.mjs <a-b> [--places A,mi,…] [--jeux nom,…] [--joueurs ecran,scripte,attend] [--duree n]
//
// Une ligne par partie. gagne : le but de la place, colonies à 60 ; stock, n, tic ; prises, corps (carmin-t34.mjs) ;
//   coupes : une par coupe annoncée, { t, x, y, sort, libres, touches, refus, perdues, stock } ;
//     sort     'lame' : sa Lame l'a fait tomber ; 'seule' : tombée sans lui ; 'coupe' : elle est partie ; 'attend' : la partie finit avant ;
//     libres   ses Appels libres au tic de l'annonce ; touches : ce que l'écran répond à son toucher, [tic, raison], 0 si la Lame part ; refus : la Lame est partie et le jeu l'a refusée ;
//     vise     ce que la coupe annoncée séparerait de son cœur, au tic de l'annonce : 'colonie', 'flocon', 'pont' (deux des siens ou plus d'un coup), 'rien' (un bras qui ne tient rien), et combien de cellules ;
//     perdues  de combien baissent ses cellules reliées au cœur dans les trois pouls qui suivent (au plus bas) ; stock : de même pour le P que l'Objectif compte ;
//   approches : ses Appels d'approche (263 b), [tic, x, y, 1 s'il est déplacé, ses Appels libres ensuite, à combien de cases du joueur] ;
//   raids : les siens, [tic, issue] ; ruptures : par cause, [combien de tics avec rupture, cellules reliées perdues au tic même] ;
//   enDeux : une par fois où une colonie qu'il touche sort du corps que l'Objectif compte, [colonie, tic, tic du retour ou 0, cause] : 'coupe', la sienne à elle ; 'contact', usée ; 'faim', un arc sans sucre ;
//     'mort', aucun arc rompu, des cellules mortes ; seconds : les tics où un second cœur lui naît dans une part coupée ;
//   fil : tous les cinq pouls, [ses cellules reliées, toutes ses cellules, celles de Carmin, le stock compté, ses flocons, ceux de Carmin].
// Une place suivie de `+parfaite` : toute coupe annoncée tombe à son échéance, comme parée, sans que le joueur y mette un Appel (rustine en mémoire) : ce qu'il gagnerait s'il parait sans faute et sans frais.
// Suivie de `+seul` : la même place sans Carmin.
import { pathToFileURL } from 'node:url';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { LIBRE } from '../../src/logique/intention.js';
import * as T34 from './carmin-t34.mjs';

const P34 = T34.PLACE;
/** Les places essayées, en nombres : celle du lot T3-4, et Carmin plus près d'un ou deux de ses flocons de côté. */
export const PLACES = Object.freeze({ A: P34, mi: { ...P34, 5: { x: 76, y: 35 }, 6: { x: 76, y: 79 } }, unseul: { ...P34, 5: { x: 72, y: 40 } }, proches: { ...P34, 5: { x: 72, y: 40 }, 6: { x: 72, y: 74 } }, unmi: { ...P34, 5: { x: 76, y: 35 } }, ligne: { ligne: 1, but: 100 }, livre: { livre: 1, but: 75 }, juge264: { livre: 264, but: 90 } });   // (ligne : le lieu d'avant la décision 263 tel quel, 100 P à 12:00, son témoin ; livre : celui du dépôt ; juge264 : celui que la décision 264 a jugé, avant la 267, 90 P à 0:00)
/** Ce qui la fait agir plus tôt, une grandeur à la fois : ses Appels (`j4`, `j5`), sa Curiosité, ses cellules de départ, et les règles d'Azur pour ses Appels (rustines-t34.mjs). */
export const PLUS = Object.freeze({ parfaite: { parfaite: 1 }, seul: { seul: 1 }, j4: { jetons: 4 }, j5: { jetons: 5 }, eveil2: { eveil: 2 }, goutte60: { goutte: 60 }, ecarts: { ecarts: 1 }, garde: { garde: 1 }, approche: { approche: 1 }, prix10: { prix: 10 }, prix5: { prix: 5 }, prix0: { prix: 0 }, delai400: { delai: 400 }, delai600: { delai: 600 }, rendue: { rendue: 1 }, eveil0: { eveil: 0 }, pres2: { avance: 2 }, pres3: { avance: 3 }, pres5: { avance: 5 }, pres10: { avance: 10 }, conduite: { conduite: 1 },
  c2: { 8: { x: 36, y: 98 } } });   // (c2 : la colonie du bas, dix cases plus près du joueur)
/** Une place par son nom : `mi`, `mi+parfaite`, `mi+ecarts+garde` ; null si elle n'est pas connue. */
export function placeDe(nom) {
  const [n, ...plus] = nom.split('+'); if (!Object.hasOwn(PLACES, n) || plus.some(q => !Object.hasOwn(PLUS, q))) return null;
  return Object.assign({ ...PLACES[n] }, ...plus.map(q => PLUS[q]));
}
export const PLEIN = 'sud-phrase-relais-t78-d30-l70-pare-coud-fuit-juste-s90';
const APRES = 180, JOUEUR = 1, r1 = x => Math.round(10 * x) / 10;
const reliees = m => { let n = 0; const O = m.organismes[JOUEUR]; if (!O) return 0; for (let a = 0; a < O.n; a++) if (m.tDelie[O.liste[a]] < 0) n++; return n; };
// (ses flocons de sucre : ceux dont il touche trois cases et où il reste du sucre)
const tenus = (m, o) => { const n = new Array(7).fill(0); for (const i of m.organismes[o]?.liste.subarray(0, m.organismes[o].n) ?? []) { const g = m.gisement[i]; if (g > 0 && g <= 7 && m.reserve[0][i] > 0) n[g - 1]++; } return n.filter(q => q >= 3).length; };
// (ce que perdrait le joueur si le trait x, y → x1, y1 partait maintenant : ses cases reliées à son premier cœur, sans celles du trait)
function viser(m, l) {
  const O = m.organismes[JOUEUR], L = m.L, u = l.x1 - l.x, v = l.y1 - l.y, d = u * u + v * v, sous = i => { const x = i % L, y = (i - x) / L, t = d > 0 ? Math.max(0, Math.min(1, ((x - l.x) * u + (y - l.y) * v) / d)) : 0; return (x - l.x - t * u) ** 2 + (y - l.y - t * v) ** 2 <= 2.25; };
  const marche = sauf => { const h = O.etat.coeurs[0]?.cellule ?? -1, vu = new Set(); if (h < 0 || (sauf && sous(h))) return vu; const f = [h]; vu.add(h); for (const i of f) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * L + a; if (m.proprio[j] === JOUEUR && !vu.has(j) && !(sauf && sous(j))) { vu.add(j); f.push(j); } } return vu; };
  const avant = marche(false), apres = marche(true), n = new Map(); for (const i of avant) { const g = m.gisement[i]; if (g > 0 && m.etat.gisements[g].reste > 0) { const q = n.get(g) ?? [0, 0]; q[0]++; if (apres.has(i)) q[1]++; n.set(g, q); } }
  const perdus = [...n].filter(([, q]) => q[0] >= 3 && q[1] < 3).map(([g]) => g - 1), C = perdus.filter(g => g >= T34.C1);
  return [perdus.length >= 2 ? 'pont' : C.length > 0 ? 'colonie' : perdus.length > 0 ? 'flocon' : 'rien', avant.size - apres.size];
}
const compte = m => (m.organismes[JOUEUR] ? stockCompte(m, m.organismes[JOUEUR], T34.P_) : 0);
const vises = (m, e) => { const l = m.organismes[2].etatJ2.telegraphes.find(q => q.genre === 6 && q.x === e.x && q.y === e.y); return l === undefined ? null : viser(m, l); };
/** Une partie, lue tic par tic : sa ligne. */
export function lirePartie(joueur, place, jeu, graine, { duree = null } = {}) {
  const p = placeDe(place), coupes = [], ruptures = {}, fil = [], enDeux = [], seconds = [], hors = new Map(); let avant = 0, derniere = ['mort', -999];
  const voirChaque = (P, m, ev) => {
    const n = reliees(m), s = ev.length > 0 || coupes.length > 0 || m.tic % 300 === 0 ? compte(m) : 0, vives = coupes.filter(c => c.sort === 'attend');
    for (const e of ev) {
      if (e.type === 'telegraphe' && e.org === 2 && e.genre === 6 && e.cible === JOUEUR) coupes.push({ t: e.tic, x: e.x, y: e.y, fin: e.tEffet, sort: 'attend', libres: m.organismes[JOUEUR].etat.jetons.filter(j => j.etat === LIBRE).length, touches: [], refus: 0, vise: vises(m, e), n0: n, s0: s, bas: n, basS: s });
      else if (e.type === 'coupe' && e.attaquant === JOUEUR && e.org === 2) { for (const c of vives) c.lame = e.tic; }
      else if (e.type === 'annonceTombee' && e.org === 2 && e.genre === 6 && vives.length > 0) { const c = vives.reduce((a, b) => (Math.abs(a.x - e.x) + Math.abs(a.y - e.y) <= Math.abs(b.x - e.x) + Math.abs(b.y - e.y) ? a : b)); c.sort = c.lame !== undefined && e.tic - c.lame <= 1 ? 'lame' : 'seule'; c.issue = e.tic; }
      else if (e.type === 'coupe' && e.attaquant === 2 && e.org === JOUEUR) { const c = vives.find(q => q.sort === 'attend' && e.tic >= q.fin - 1 && e.tic <= q.fin + 1); if (c !== undefined) { c.sort = 'coupe'; c.issue = e.tic; c.n0 = avant; } else coupes.push({ t: e.tic, x: e.x0, y: e.y0, fin: e.tic, sort: 'muette', libres: -1, touches: [], refus: 0, n0: avant, s0: s, bas: n, basS: s, issue: e.tic }); }
      else if (e.type === 'refus' && e.commande === 'couper' && e.org === JOUEUR) { for (const c of vives) c.refus++; }
      if (e.type === 'coupe' && e.attaquant === 2 && e.org === JOUEUR) derniere = ['coupe', e.tic]; else if (e.type === 'rupture' && e.org === JOUEUR && !(derniere[0] === 'coupe' && derniere[1] >= e.tic - 60)) derniere = [e.cause === 3 ? 'coupe' : e.cause === 7 || e.cause === 5 || e.cause === 6 ? 'contact' : 'faim', e.tic];
      if (e.type === 'coeurProvisoire' && e.org === JOUEUR) seconds.push(e.tic);
      if (e.type === 'rupture' && e.org === JOUEUR) { const r = ruptures[e.cause] ??= [0, 0, -1]; if (r[2] !== e.tic) { r[0]++; r[1] += Math.max(0, avant - n); r[2] = e.tic; } }
    }
    for (const c of coupes) if (m.tic <= (c.issue ?? c.fin) + APRES) { if (n < c.bas) c.bas = n; if (s < c.basS) c.basS = s; }
    if (m.tic % 30 === 0 && m.organismes[JOUEUR]) {   // (stockCompte vient de marquer le corps que l'Objectif compte : monde.travail.acte2)
      compte(m); const { vu, gen } = m.travail.acte2, O = m.organismes[JOUEUR], n = { [T34.C1 + 1]: [0, 0], [T34.C2 + 1]: [0, 0] }; for (let a = 0; a < O.n; a++) { const i = O.liste[a], q = n[m.gisement[i]]; if (q !== undefined) { q[0]++; if (vu[i] === gen) q[1]++; } }
      for (const g in n) { const c = hors.get(g); if (n[g][0] >= 3 && n[g][1] === 0) { if (c === undefined) { const l = [g - 1, m.tic, 0, m.tic - derniere[1] <= 90 ? derniere[0] : 'mort']; hors.set(g, l); enDeux.push(l); } } else if (c !== undefined) { c[2] = m.tic; hors.delete(g); } }
    }
    if (m.tic % 300 === 0) { fil.push([n, m.organismes[JOUEUR]?.n ?? 0, m.organismes[2]?.n ?? 0, r1(s), tenus(m, JOUEUR), tenus(m, 2)]); }
    avant = n;
  };
  const deja = process.env.PLACES; process.env.PLACES = JSON.stringify(p); let r;
  try { r = T34.jouer(joueur, p.ligne === 1 ? 'base' : p.livre === 1 ? 'livre' : p.livre === 264 ? 'juge264' : 'course', graine, { jeu, duree, voirChaque }); } finally { if (deja === undefined) delete process.env.PLACES; else process.env.PLACES = deja; }
  for (const c of coupes) { c.touches = r.pares.filter(q => q[0] >= c.t - 1 && q[0] <= (c.issue ?? c.fin)); c.perdues = c.n0 - c.bas; c.stock = r1(c.s0 - c.basS); for (const k of ['n0', 'bas', 's0', 'basS', 'lame', 'fin']) delete c[k]; }
  const but = p.but ?? 100, n = r.n ?? [0, 0];
  return { place, joueur, jeu, graine, gagne: r.stock >= but && Math.min(...n) >= 60 ? 1 : 0, stock: r1(r.stock), n: n.map(r1), tic: r.tic, prises: r.prises, corps: r.corps, coupes, approches: globalThis.T34?.approches ?? [], raids: r.raids, ruptures: Object.fromEntries(Object.entries(ruptures).map(([k, v]) => [k, v.slice(0, 2)])), couds: r.couds, ...(r.regard === undefined ? {} : { regard: r.regard }), enDeux, seconds, fil, empreinte: r.empreinte };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1].split(','); }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), places = opt('--places', ['A']), jeux = opt('--jeux', [PLEIN]), joueurs = opt('--joueurs', ['ecran']), duree = opt('--duree', null) === null ? null : Number(opt('--duree')[0]);
  if (g === null || globalThis.T34 === undefined || places.some(p => placeDe(p) === null) || jeux.some(j => T34.jeuDe(j) === null) || joueurs.some(j => !T34.JOUEURS.includes(j))) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t36.mjs <a-b> [--places A,mi,…] [--jeux …] [--joueurs …]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const p of places) for (const j of joueurs) for (const v of jeux) console.log(JSON.stringify(lirePartie(j, p, v, k, { duree })));
}
