// PLASMODE v2 — décision 189 (c) du cahier du J3 (§ 0.71) : suivre ce que l'écran propose aide-t-il, nuit-il, ou ne change-t-il rien ? Un joueur qui joue déjà
// (le plan `vivres` de plans-contact.mjs à Premier contact, l'automate à l'écran au Détour) donne en plus l'ordre de chaque proposition montrée
// (src/interface/propositions.js, lue vue par vue comme la page la lit), REACTION tics après qu'elle paraît, si elle est encore là. Ce qu'il fait :
//   route   : la Route jusqu'au même endroit, un jalon là où le chemin s'écarte le plus de la ligne droite ; l'Appel d'origine se lève (sans Appel libre, il se lève
//             d'abord, et la Route part quand son jeton revient, comme la question « Remplacer quelle épingle ? ») ;
//   relier  : les deux bras du plus court passage (le meilleur choix possible) ;   tenir : Tenir là où la bulle le montre ;
//   dabord : « d'abord » à l'épingle montrée ;   lever : l'épingle montrée, levée ;   lame : le trait montré, tracé d'un bout à l'autre (décision 221 b).
// [Cœur] ne se propose plus (décision 209). `coeur: true` : il envoie quand même son cœur affamé là où [Cœur] armé le marque (conseilCoeur), REACTION tics après, une fois par minute au plus.
// (avant le 26 décembre, la sonde l'envoyait à la cellule d'à côté, sur le flocon vide de sa naissance : les relevés d'avant ne disent rien de [Cœur])
// Sans Appel libre, Relier et Tenir lèvent l'épingle qu'un joueur lèverait (quiLever ; décision 209, lot T2b-6), et attendent son jeton ATTENTE tics au plus. Forme
// d'avant, `leve: 'vieille'` : la plus vieille sans « d'abord » ; les trois Appels de l'ouverture ont le même âge, c'était toujours le flocon riche. [Mordre] ne paraît jamais : elle
// répond à [Appel jusqu'ici], que ces joueurs ne pressent pas. L'ordre part par soumettreJoueur, comme le contrôle l'enverrait ; le joueur est supposé au
// repos, sans bulle de première rencontre : c'est la borne haute de ce que l'écran propose.
//
//   node tools/sondes/suivre-ecran.mjs [--lieu detour] [--graines 1-20] [--sans] [--sauf dabord,relier] [--leve vieille] [--coeur]     --sans : le même joueur, qui ne suit rien (le témoin) ;
//                                                                         --sauf : les propositions qu'il lit et ne suit pas
//   node tools/sondes/suivre-ecran.mjs --comparer f.jsonl [g.jsonl …]     les mêmes graines, qui suit contre qui ne suit pas (ces lignes, ou celles de plans-contact.mjs,
//                                                                         plans ordres et vivres) : issues, tics, revenu, coupure, et le sort des parties par ordre proposé
//
// Une ligne JSON par partie : l'issue, le tic de victoire, `propositions` [{ id, tic, suivi, fait }], les refus de ses ordres, `revenu` (le S de tous les pouls) et, au
// Détour, `coupure` : par prélèvement, les tics sans le flocon riche sur les 900 (90 s) où il doit être relié de nouveau ; puis un résumé.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { evenements, soumettreJoueur } from '../../src/jeu/partie.js';
import { creerPropositions, brasARelier, conseilCoeur, PAS_PROPOSITION } from '../../src/interface/propositions.js';
import { apercuRoute } from '../../src/interface/route.js';
import { traitQuiAffame, BRAS_TRAIT } from '../../src/interface/coupe-proposee.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { refusCoupe, surLaLame, traitALaPortee } from '../../src/interface/offre.js';
import { coeursMobiles } from '../../src/interface/ordres.js';
import { jetonsLibres } from '../../src/interface/automates/scripte.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, EP_T0, OR_LARGEUR, OR_DABORD, PL_BOUT, PL_TRAIT, BI_REVENU, GI_LIGNES, GI_LARGEUR, GI_NUMERO, GI_X, GI_Y, GI_RESTE, GI_TENU_RAYON, JOUEUR, VIDE } from '../../src/interface/lecteur-trame.js';

/** Le temps de lire la bulle, et celui d'attendre un jeton levé (tics). */
export const REACTION = 20, ATTENTE = 120, MINUTE = 600;
const epingles = v => { const l = []; for (let r = 0; r < EP_LIGNES; r++) { const b = r * EP_LARGEUR; if (v.epingles[b + EP_NUMERO] !== VIDE) l.push({ n: v.epingles[b + EP_NUMERO], x: v.epingles[b + EP_X], y: v.epingles[b + EP_Y], t0: v.epingles[b + EP_T0], dabord: v.ordres?.[r * OR_LARGEUR + OR_DABORD] === 1 }); } return l; };
const tenu = (v, n) => { for (let r = 0; r < GI_LIGNES; r++) if (v.gisements[r * GI_LARGEUR + GI_NUMERO] === n) return (v.gisements[r * GI_LARGEUR + GI_TENU_RAYON] & 1) === 1; return false; };
/** La Route jusqu'à (x, y) : un jalon où le chemin s'écarte le plus de la ligne droite, au besoin un ou deux de plus ; null sans chemin. */
export function routeVers(vue, x, y) {
  const e = apercuRoute(vue, [[x, y]]).etapes[0]; if (e === undefined || e.cellules.length < 3) return null;
  const C = e.cellules.map(i => [i % vue.W, Math.floor(i / vue.W)]), [ax, ay] = C[0], [bx, by] = C.at(-1);
  let k = C.length >> 1, d = 0; C.forEach(([px, py], q) => { const ecart = Math.abs((bx - ax) * (py - ay) - (by - ay) * (px - ax)); if (ecart > d && q > 0 && q < C.length - 1) { d = ecart; k = q; } });
  for (const rangs of [[k], [k >> 1, k], [k, (k + C.length - 1) >> 1], [k >> 1, k, (k + C.length - 1) >> 1]]) { const jalons = [...rangs.map(q => C[q]), [bx, by]]; if (apercuRoute(vue, jalons).complete) return jalons; }
  return null;
}
/** Ce qu'un joueur voit de ses bras : à chaque épingle, la distance de son corps, relevée chaque seconde ; `quiLever` : celle qu'il lèverait (décision 209-2). D'abord
 * celle où son corps est déjà, sans flocon plein dessous, depuis le plus longtemps ; sinon celle dont le bras a le moins avancé en dix secondes (la plus loin, à égalité). */
export function creerMarche() {
  const H = new Map(), pleins = v => { const l = []; for (let r = 0; r < GI_LIGNES; r++) { const b = r * GI_LARGEUR; if (v.gisements[b + GI_NUMERO] >= 0 && v.gisements[b + GI_RESTE] > 0) l.push([v.gisements[b + GI_X], v.gisements[b + GI_Y]]); } return l; };
  return {
    voir(v) {
      if (v.tic % 10 !== 0) return;
      for (const e of epingles(v)) {
        let d = Infinity; for (let i = 0; i < v.N; i++) if (v.proprio[i] === JOUEUR) { const x = i % v.W, q = Math.hypot(x - e.x, (i - x) / v.W - e.y); if (q < d) d = q; }
        const h = H.get(e.n) ?? { d: [], arrivee: null }; H.set(e.n, h); h.d.push(d); if (h.d.length > 11) h.d.shift(); if (h.arrivee === null && d <= 2) h.arrivee = v.tic;
      }
    },
    quiLever(v) {
      const G = pleins(v), l = epingles(v).filter(e => !e.dabord).map(e => { const h = H.get(e.n) ?? { d: [0], arrivee: null }; return { n: e.n, arrivee: h.arrivee !== null && !G.some(([x, y]) => Math.hypot(x - e.x, y - e.y) <= 4) ? h.arrivee : null, avance: h.d[0] - h.d.at(-1), d: h.d.at(-1) }; });
      const vides = l.filter(e => e.arrivee !== null).sort((a, b) => a.arrivee - b.arrivee); if (vides.length > 0) return vides[0].n;
      return l.sort((a, b) => a.avance - b.avance || b.d - a.d)[0]?.n;
    },
  };
}
/** Le témoin de 217-3 (décision 218, lot T2b-10) : la Lame du même joueur, au même moment et au même prix, sans lire l'annonce. `ou` : « proche », en travers de la ligne qui va de son cœur à la cellule
 * d'Azur en vue la plus proche de lui, parmi celles à portée ; « hasard », une cellule d'Azur en vue et à portée, et une inclinaison, tirées de `des`. Aussi longue que la lumière le permet, comme le
 * trait proposé, et jamais refusée ; null sans une telle cellule. */
export function coupeSansLire(vue, ou, des = () => 0.5) {
  const { W, H, proprio: P, porteeLame: Z } = vue, coeur = coeurAzur(vue); if (coeur < 0) return null;
  const hx = coeur % W, hy = (coeur - hx) / W, cible = P[coeur], eclairee = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (Z[y * W + x] & (PL_TRAIT | PL_BOUT)) !== 0, L = [];
  for (let i = 0; i < vue.N; i++) { const x = i % W, y = (i - x) / W; if (P[i] === cible && i !== coeur && eclairee(x, y)) L.push({ i, x, y, d: ou === 'proche' ? (x - hx) ** 2 + (y - hy) ** 2 : des() }); }
  for (const { x, y } of L.sort((a, b) => a.d - b.d || a.i - b.i)) {
    const a = ou === 'proche' ? Math.atan2(y - hy, x - hx) + Math.PI / 2 : des() * Math.PI, bout = s => { let u = x, w = y; for (let t = 1; t <= BRAS_TRAIT; t++) { const p = Math.round(x + s * t * Math.cos(a)), q = Math.round(y + s * t * Math.sin(a)); if (!eclairee(p, q)) break; u = p; w = q; } return [u, w]; };
    const [x0, y0] = bout(-1), [x1, y1] = bout(1), c = { type: 'couper', x0, y0, x1, y1, cible };
    if ((x0 !== x1 || y0 !== y1) && traitALaPortee(vue, c) === c && !surLaLame(c, hx, hy) && refusCoupe(vue, c, x, y) === 0) return c;
  }
  return null;
}
// un tirage par graine (mélange de 32 bits) : le témoin au hasard est le même à chaque rejeu
function des(graine) { let h = Math.imul(graine + 1, 0x9E3779B1) | 0; return () => { h = Math.imul(h ^ (h >>> 15), 0x85EBCA6B) + 0x6D2B79F5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }; }

/** Le joueur qui suit l'écran : à donner à partieEcranJ2 (`suivre`, `voir`) ; `suit` : false, il lit et ne fait rien ; `sauf` : les propositions qu'il lit et ne suit
 * pas ; `leve` : sans Appel libre, l'épingle qu'un « joueur » lèverait (quiLever), ou la plus « vieille » (forme d'avant) ; `coeur` : il mène aussi son cœur affamé là où [Cœur] armé le marque ;
 * `aveugle` : à la coupe proposée, il coupe au même moment sans la lire (coupeSansLire, « proche » ou « hasard », tiré de `graine`) ; `naif`, { coupes, repit } : le joueur naïf (décision 227), qui n'a
 * pas la proposition : dès que son cœur est en vue, qu'une cellule d'elle est à portée et qu'un Appel est libre, il coupe au plus près de son cœur (coupeSansLire, « proche »), `coupes` fois au plus,
 * `repit` tics au moins entre deux ; leurs tics dans `naives`. */
export function suivreEcran(lieu, { suit = true, sauf = [], leve = 'joueur', coeur = false, aveugle = null, graine = 0, naif = null } = {}) {
  const L = lireLieu(lieu), Q = creerPropositions({ notions: [...L.notions, ...(L.aides ?? [])] }), propositions = [], refus = {}, envois = [], naives = [], ob = L.objectif?.type === 'relie' ? L.objectif : null, mesures = { revenu: 0, ...(ob ? { coupure: ob.prelevements.map(() => 0) } : {}) };
  const marche = creerMarche(), hasard = des(graine); let P = null, courante = null, attente = null, marquee = null, repos = 0;
  const ctx = arme => ({ etat: { jusquici: null, ...(arme ? { arme } : {}) }, rencontre: false, carte: false });
  const donner = c => { envois.push(c.type); soumettreJoueur(P, c); };
  // l'ordre `c` avec un Appel libre, ou celui que rend l'épingle `aLever` (celle que choisit `leve`, sinon)
  function poser(vue, o, faire, aLever = null) {
    if (jetonsLibres(vue) > 0) { const c = faire(vue); o.fait = c === null ? 'impossible' : 'fait'; if (c !== null) { donner(c); if (aLever !== null) donner({ type: 'rappeler', epingle: aLever }); } return; }
    const e = aLever ?? (leve === 'joueur' ? marche.quiLever(vue) : epingles(vue).filter(q => !q.dabord).sort((a, b) => a.t0 - b.t0)[0]?.n); if (e === undefined) { o.fait = 'aucun jeton'; return; }
    donner({ type: 'rappeler', epingle: e }); attente = { o, faire, fin: vue.tic + ATTENTE }; o.fait = 'attend un jeton';
  }
  function executer(vue, p, o) {
    const { x, y } = p.ancre;
    if (p.id === 'dabord') { const e = epingles(vue).find(q => q.x === x && q.y === y); o.fait = e ? 'fait' : 'impossible'; if (e) donner({ type: 'prioriser', epingle: e.n }); return; }
    if (p.id === 'lever') { o.fait = epingles(vue).some(q => q.n === p.numero) ? 'fait' : 'impossible'; if (o.fait === 'fait') donner({ type: 'rappeler', epingle: p.numero }); return; }
    if (p.id === 'lame') { const t = traitQuiAffame(vue); o.fait = t === null ? 'impossible' : 'fait'; if (t === null) return; const c = aveugle === null ? t.coupe : coupeSansLire(vue, aveugle, hasard); if (c === null) o.fait = 'impossible'; else donner(c); return; }
    if (p.id === 'relier') { poser(vue, o, v => { const b = brasARelier(v); return b === null ? null : { type: 'appeler', ordre: 'relier', x: b.a[0], y: b.a[1], x2: b.b[0], y2: b.b[1] }; }); return; }
    if (p.id === 'tenir') { poser(vue, o, v => (v.proprio[y * v.W + x] === JOUEUR ? { type: 'appeler', x, y, ordre: 'tenir' } : null)); return; }
    if (p.id === 'route') { const e = epingles(vue).find(q => q.x === x && q.y === y); poser(vue, o, v => { const jalons = routeVers(v, x, y); return jalons === null ? null : { type: 'appeler', ordre: 'route', jalons }; }, e?.n ?? null); }
  }
  // [Cœur] armé marque un endroit : il l'y envoie, le temps de le voir
  function menerCoeur(vue) {
    const q = conseilCoeur(vue); if (q === null) { marquee = null; return; }
    if (marquee === null) { const c = coeursMobiles(vue)[q.coeur], x = c % vue.W; propositions.push(marquee = { id: 'coeur', tic: vue.tic, suivi: null, fait: null, x, y: (c - x) / vue.W }); }
    if (vue.tic - marquee.tic < REACTION) return;
    marquee.suivi = vue.tic; marquee.fait = 'fait'; marquee.vers = [q.x, q.y]; donner({ type: 'deplacerCoeur', coeur: q.coeur, x: q.x, y: q.y }); marquee = null; repos = vue.tic + MINUTE;
  }
  function couperNaif(vue) {
    if (naives.length >= naif.coupes || vue.tic % PAS_PROPOSITION !== 0 || vue.tic - (naives.at(-1) ?? -Infinity) < naif.repit || jetonsLibres(vue) <= 0) return;
    const c = coupeSansLire(vue, 'proche'); if (c !== null) { naives.push(vue.tic); donner(c); }
  }
  return {
    propositions, refus, mesures, naives,
    // (`ev` : les événements déjà lus par qui joue aussi la partie ; `evenements` ne les rend qu'une fois)
    suivre(p, ev = evenements(p)) { P = p; for (const e of ev) if (e.type === 'refus' && e.org === JOUEUR && envois.includes(e.commande)) { const k = `${e.commande} : ${e.raison}`; refus[k] = (refus[k] ?? 0) + 1; } envois.length = 0; },
    voir(vue) {
      if (vue.tic % 60 === 59) mesures.revenu = Math.round(mesures.revenu + vue.bilan[BI_REVENU]);
      if (ob !== null) for (let k = 0; k < ob.prelevements.length; k++) if (vue.tic > ob.prelevements[k] && vue.tic <= ob.prelevements[k] + ob.duree && !tenu(vue, ob.gisement)) mesures.coupure[k]++;
      marche.voir(vue);
      const t = vue.tic / 10; Q.avancer(t, ctx()); Q.trame(vue, t, ctx());
      if (attente !== null) {
        if (jetonsLibres(vue) > 0) { const c = attente.faire(vue); attente.o.fait = c === null ? 'impossible' : 'fait'; if (c !== null) donner(c); attente = null; } else if (vue.tic > attente.fin) { attente.o.fait = 'jeton jamais revenu'; attente = null; }
      }
      if (naif !== null) couperNaif(vue);
      if (coeur && suit && vue.tic >= repos && vue.tic % PAS_PROPOSITION === 0) menerCoeur(vue);
      const p = Q.proposition();
      if (p === null) { courante = null; return; }
      if (courante === null || courante.id !== p.id) propositions.push(courante = { id: p.id, tic: vue.tic, suivi: null, fait: null, x: p.ancre.x, y: p.ancre.y });
      if (suit && !sauf.includes(p.id) && courante.suivi === null && vue.tic - courante.tic >= REACTION) { courante.suivi = vue.tic; executer(vue, p, courante); Q.avancer(t, ctx(p.ordre)); Q.avancer(t, ctx()); }
    },
  };
}
/** Une partie de `lieu`, jouée par l'automate à l'écran qui suit l'écran, ou non. */
export function partieSuivie(lieu, graine, { suit = true, sauf = [], leve = 'joueur', coeur = false, duree = null } = {}) {
  const S = suivreEcran(lieu, { suit, sauf, leve, coeur }), p = partieEcranJ2(lieu, graine, { duree, suivre: S.suivre, voir: S.voir });
  return { lieu, graine, suit, ...p.issue, ticGagne: p.ticGagne, avancement: +p.avancement.toFixed(3), ...S.mesures, propositions: S.propositions, refus: S.refus };
}
/** Par ordre proposé : dans combien de parties, combien de fois suivi, fait, et ce que ces parties deviennent. */
export function resumer(l) {
  const r = { resume: true, parties: l.length, gagnees: l.filter(p => p.etat === 'gagne').length, ordres: {} }, tics = l.filter(p => p.etat === 'gagne').map(p => p.tic).sort((a, b) => a - b); r.medianeGagne = tics.length ? tics[tics.length >> 1] : null;
  for (const p of l) for (const id of new Set(p.propositions.map(q => q.id))) {
    const o = r.ordres[id] ??= { parties: 0, proposees: 0, suivies: 0, faites: 0, gagnees: 0 }, q = p.propositions.filter(x => x.id === id);
    o.parties++; o.proposees += q.length; o.suivies += q.filter(x => x.suivi !== null).length; o.faites += q.filter(x => x.fait === 'fait').length; if (p.etat === 'gagne') o.gagnees++;
  }
  return r;
}

const mediane = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n === 0 ? null : n % 2 === 1 ? b[n >> 1] : (b[(n >> 1) - 1] + b[n >> 1]) / 2; };
/** Les parties qui suivent l'écran contre les mêmes graines sans : ce qui change, graine par graine. */
export function comparer(l) {
  const de = suit => new Map(l.filter(p => !p.resume && (p.suit ?? p.plan === 'ordres') === suit).map(p => [p.graine, p])), A = de(true), B = de(false), G = [...A.keys()].filter(g => B.has(g)).sort((x, y) => x - y);
  const gagne = (m, g) => m.get(g).etat === 'gagne', deux = G.filter(g => gagne(A, g) && gagne(B, g)), ecarts = deux.map(g => A.get(g).tic - B.get(g).tic), coupe = m => G.map(g => m.get(g).coupure?.reduce((x, y) => x + y, 0)).filter(x => x !== undefined), ordres = {};
  for (const g of G) for (const id of new Set(A.get(g).propositions.map(q => q.id))) { const o = ordres[id] ??= { parties: 0, suivies: 0, gagnees: 0, memesGrainesSans: 0, tic: [] }, q = A.get(g).propositions.filter(x => x.id === id); o.parties++; o.suivies += q.some(x => x.fait === 'fait') ? 1 : 0; o.gagnees += gagne(A, g) ? 1 : 0; o.memesGrainesSans += gagne(B, g) ? 1 : 0; o.tic.push(q[0].tic); }
  for (const o of Object.values(ordres)) o.tic = mediane(o.tic);
  return { graines: G.length, gagnees: { suit: G.filter(g => gagne(A, g)).length, sans: G.filter(g => gagne(B, g)).length }, seulement: { suit: G.filter(g => gagne(A, g) && !gagne(B, g)), sans: G.filter(g => !gagne(A, g) && gagne(B, g)) },
    tic: { suit: mediane(deux.map(g => A.get(g).tic)), sans: mediane(deux.map(g => B.get(g).tic)), ecart: mediane(ecarts), plusTot: ecarts.filter(e => e < 0).length, plusTard: ecarts.filter(e => e > 0).length },
    revenu: { suit: mediane(G.map(g => A.get(g).revenu)), sans: mediane(G.map(g => B.get(g).revenu)) }, coupure: { suit: mediane(coupe(A)), sans: mediane(coupe(B)) }, ordres };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.includes('--comparer')) {
  console.log(JSON.stringify(comparer(process.argv.slice(process.argv.indexOf('--comparer') + 1).flatMap(f => readFileSync(f, 'utf8').trim().split('\n').map(x => JSON.parse(x))))));
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-20').split('-').map(Number), l = [];
  for (let g = a; g <= b; g++) { l.push(partieSuivie(lire('lieu', 'detour'), g, { suit: !process.argv.includes('--sans'), sauf: lire('sauf', '').split(',').filter(Boolean), leve: lire('leve', 'joueur'), coeur: process.argv.includes('--coeur') })); console.log(JSON.stringify(l.at(-1))); }
  console.log(JSON.stringify(resumer(l)));
}
