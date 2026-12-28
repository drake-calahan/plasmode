// Décision 194 (a, b) du J3 (cahier, § 0.76) : ce que le panneau Économie écrit est-il vrai ? À chaque fin de pouls, la phrase que lit le joueur (son texte, rien d'autre : ni la cause que
// l'écran a calculée, ni ses nombres) est comparée au livre de comptes tenu dans le monde par gain-194.mjs.
//   199-1 : à chaque pouls où le chiffre affiché perd un tiers, 4 S ou son signe d'un pouls à l'autre (`tombe`, ce que le joueur voit), la ligne de ce pouls-là nomme la perte la plus lourde du livre (`pertes`,
//           `nommees` ; `grosses`, `grossesNommees` : de 5 S ou plus). Le livre se lit entre ce pouls et celui d'avant (`nommeesUn` : lui seul), ou celui d'avant encore si la baisse y est plus forte (décision 199 a, 2).
//           `sansPerte` : aucune famille du livre n'a perdu 0,5 S, le chiffre est tombé d'un arrondi ; hors du compte. `vertes` : une ligne verte à un pouls où le chiffre baisse, si peu que ce soit.
//           (Forme d'avant, 194-1 : un épisode, une baisse de 3 S en deux pouls, avait sa cause à ce pouls ou à l'un des deux suivants, quelle qu'elle soit ; il comparait comme la ligne, et n'a pas vu
//           « maigrissent : − 2 S » quand Azur prenait 10 S, ni un vert à une chute de moitié : le septième joueur neuf, si.)
//   194-2 : la cause écrite au pouls d'une baisse où elle naît ou change est la perte la plus lourde ; sa part, à 1 S près ; et elle existe (son flocon est vide, coupé du cœur…) ; toutes trois dans le même livre,
//           d'un pouls ou de deux (forme d'avant : de deux) ;
//   les mots du gain et du Trésor (194 a) : le corps grandit, garde du sucre, maigrit… et où va un gain qui n'arrive pas au Trésor (228 e) ;
//   198 (c) : « Ton Trésor a payé ta Poussée. » se dit quand elle a payé dans ce pouls et qu'il a baissé (`poussees`, `pousseesJustes`), et se tait sinon (`pousseesTues` : elle devait le dire) ;
//   199 (a, 3) : la phrase d'un cœur affamé qui reste en place, au tic où le carnet la reçoit (`faims`, `faimsJustes`) : « dépense plus qu'il ne gagne » d'un gain négatif, « ne reçoit rien » d'un cœur qui n'a
//           pas pris un demi-S au dernier pouls, « a faim » d'un Trésor vide, « peu de sucre » de trois pouls de faim, « Pose un Appel » s'il en reste un ; lu dans le monde ;
//   198 (d) : sous une cause, la feuille ne dit l'état du corps que dans son sens (`sousCause` : les pouls qui ont une cause, `sousDites` : ceux où elle le dit, `contraires` : à contresens).
//
//   nice -n 10 node tools/sondes/juger-194.mjs <vivres | trancher | assaut | detour | …> <a-b> [--fin=6000] [--pousser] [--dire]        une ligne JSON par partie, puis le total ; --dire : chaque écart
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { livreDe, nomDuLieu } from './gain-194.mjs';
import { ecranDuLieu } from '../../src/jeu/page.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import { LIBRE } from '../../src/logique/intention.js';

const net = t => (t ?? '').replaceAll('\u00a0', ' ');
/** La famille du livre que nomme une phrase du panneau : [motif, famille, vérification sur le flocon ou le pouls]. Écrite ici, sans lire textes/gain.js. */
const DITS = [
  [/^(?:Flocon|(?=Un flocon)) ?(.+?) (vide|coupé de toi|perdu|se vide|moins tenu|partagé|donne moins)$/, 'flocon'], [/^Moins de restes au sol$/, 'sol'], [/^Moins pris (à|aux) .+$/, 'pris'], [/^Usé (au contact|contre .+)$/, 'combat'],
  [/^\p{Lu}[\p{L} ]+ t'a coupé$/u, 'coupeElle'], [/^Ta coupe$/, 'coupe'], [/^Des cellules maigrissent$/, 'maigre'], [/^Fragment coupé de toi$/, 'delie'], [/^Bras rétracté$/, 'rendue'], [/^Le scalpel t'a pris$/, 'scalpel'],
  [/^Ton cœur s'est déplacé$/, 'coeur'], [/^Cellules isolées mortes$/, 'isolee'], [/^(Tes veines ont épaissi|Ton corps a grandi|Ton corps coûte plus)$/, 'entretien'], [/^Second cœur fondu$/, 'lobe'],
  [/^Brûlé par la lampe$/, 'lampe'], [/^Carte exprimée$/, 'gene'], [/^Le sel brûle tes cellules$/, 'sel'], [/^Un de tes cœurs est mort$/, 'coeurMort'],
];
const FAMILLE = { mordu: 'combat', combat: 'combat', abattue: 'combat', veines: 'entretien', tissu: 'entretien', pompe: 'entretien' };
export const familles = la => { const o = {}; for (const k in la.L) { const f = FAMILLE[k] ?? k; o[f] = (o[f] ?? 0) + la.L[k]; } return o; };
/** Ce qui a baissé de b à a, famille par famille, le plus gros d'abord. */
export function chutes(a, b) { const A = familles(a), B = familles(b); return [...new Set([...Object.keys(A), ...Object.keys(B)])].map(k => [k, (B[k] ?? 0) - (A[k] ?? 0)]).sort((p, q) => q[1] - p[1]); }

const COTES = { 'de droite': [1, 0], 'du bas à droite': [1, 1], 'du bas': [0, 1], 'du bas à gauche': [-1, 1], 'de gauche': [-1, 0], 'du haut à gauche': [-1, -1], 'du haut': [0, -1], 'du haut à droite': [1, -1] };
const AU_BORD = { 'tout à droite': 'de droite', 'tout en bas à droite': 'du bas à droite', 'tout en bas': 'du bas', 'tout en bas à gauche': 'du bas à gauche', 'tout à gauche': 'de gauche', 'tout en haut à gauche': 'du haut à gauche', 'tout en haut': 'du haut', 'tout en haut à droite': 'du haut à droite' };
/**
 * Le nom d'un flocon va-t-il au flocon g, et à lui seul dans son lieu ? `lieu` : { depart, W, H, G : [{ x, y, initial }] }. (Décision 245 b, lot T3-3) Vu du milieu de la boîte, parmi tous les flocons du lieu : une
 * direction va au plus proche du milieu de ceux qu'elle montre, « tout à gauche » au plus loin de deux. Forme d'avant : vu du cœur, parmi les flocons révélés ; le nom changeait quand le cœur marchait.
 * (T2b-2) « du milieu » : le seul à dix cases au plus du centre, en largeur et en hauteur ; il ne compte pas pour le côté des autres.
 * (249 c, 8) Celui du départ se nomme comme les autres, et compte parmi eux ; forme d'avant : il était à part.
 */
export function nomJuste(nom, g, { depart, W, H, G }) {
  if (nom === 'de départ') return g === depart; if (nom === 'Un flocon') return g !== depart; if (nom === 'Un flocon riche') return g !== depart && G[g].initial >= 1000;   // (sans nom à lui : on ne le confond pas, on ne le trouve pas non plus)
  if (nom === 'riche') return G[g].initial >= 1000 && G.every((f, k) => k === g || f.initial < 1000);
  const milieu = f => Math.abs(f.x - W / 2) <= 10 && Math.abs(f.y - H / 2) <= 10, seul = G.filter(milieu).length === 1; if (nom === 'du milieu') return seul && milieu(G[g]);   // (T2b-2)
  const bord = AU_BORD[nom] !== undefined, c = COTES[AU_BORD[nom] ?? nom]; if (c === undefined) return false;
  const loin = f => Math.hypot(f.x - W / 2, f.y - H / 2), angle = f => ((f.x - W / 2) * c[0] + (f.y - H / 2) * c[1]) / (loin(f) * Math.hypot(...c) || 1), moi = G[g], autres = G.filter((f, k) => k !== g && loin(f) >= 5 && !(seul && milieu(f)));
  if (angle(moi) < Math.cos(Math.PI / 3)) return false;
  return bord ? autres.some(f => angle(f) >= Math.cos(Math.PI / 8) && loin(moi) - loin(f) >= 8) : autres.every(f => angle(f) < angle(moi) || loin(f) - loin(moi) >= 8);
}
/** Les directions de la feuille, et la famille du livre dont chaque ligne des Pertes dit le côté. */
const VERS = { 'la droite': 0, 'le bas à droite': 1, 'le bas': 2, 'le bas à gauche': 3, 'la gauche': 4, 'le haut à gauche': 5, 'le haut': 6, 'le haut à droite': 7 };
const PERTES = [[/cellules qui maigrissent|cellules maigrissent/, ['maigre']], [/^· ta coupe|^Ta coupe/, ['coupe']], [/^· coupé par |^Une coupe d/, ['coupeElle']], [/usure au contact|cellules s'usent/, ['mordu', 'abattue']], [/scalpel/, ['scalpel']], [/lampe/, ['lampe']]];
const flEtat = (mot, q0, q1) => ({   // [mien, débit, reste, mes cellules reliées, rivales, mes cellules avec du sucre dessous, mes cellules coupées]
  vide: q1[2] <= 0.5, 'coupé de toi': q1[3] === 0 && q1[6] > 0, perdu: q1[3] === 0 && q1[6] === 0, 'se vide': q1[5] < q0[5] && q1[3] >= q0[3] && q1[2] >= 0.45, 'moins tenu': q1[3] < q0[3], partagé: q1[4] > q0[4],
  'donne moins': q1[2] >= 0.45 && q1[3] >= q0[3] && q1[5] >= q0[5] && q1[4] <= q0[4],
})[mot] === true;

/** La part écrite : au bout de la phrase ; d'un flocon vide, dont la phrase dit quoi faire (249 c, 8), à la première ligne de sa feuille. `index` : où finit ce que la phrase nomme. */
function ditDe(u) {
  const d = / : − (\d+) S$/.exec(u.texte); if (d !== null) return d; const v = /^(.+ vide) : vises-en un autre$/.exec(u.texte), p = v === null ? null : / : (\d+) S de moins$/.exec(u.feuille?.vu[0] ?? ''); if (p === null) return null; p.index = v[1].length; return p;
}

/** (199-1) Le chiffre affiché perd-il un tiers, 4 S ou son signe, d'un pouls à l'autre ? */
export const tombe = (avant, apres) => { const d = avant - apres; return d >= 4 || (d > 0 && (avant > 0 ? 3 * d >= avant : avant === 0)); };
/** Le corps d'une cause écrite (« Flocon riche vide », sans sa part) nomme-t-il la famille `f` du livre ? Un flocon par son nom (nomJuste). */
function nomme(corps, f, a, b, lieu) {
  const d = DITS.find(([m]) => m.test(corps)); if (d === undefined) return false; if (d[1] !== 'flocon') return d[1] === f;
  const g = /^f(\d+)$/.exec(f); return g !== null && nomJuste(d[0].exec(corps)[1], Number(g[1]), { ...lieu, G: a.G });
}
const NEUTRE = 0.5, GROSSE = 5, EN_PLACE = /dépense plus|ne reçoit rien|Peu de sucre arrive à/;   // la faim d'un cœur qui reste en place, et non son départ

/** Rien n'est arrivé au Trésor du premier cœur dans le pouls a : le livre ne compte que ce que tous les cœurs ont pris (`pris`) ; avec un second cœur, plein ou non, c'est la concentration de sa cellule, jamais
 *  au-dessus de 0,6 de tout le pouls, qui le dit (forme d'avant : ce que les autres ont gagné, ôté ; faux quand ils sont pleins : le Dédale 481, trois cœurs). */
const rienArrive = (a, b) => (a.coeur.autres > 0 || (b.coeur?.autres ?? 0) > 0 ? a.coeur.phiMax <= 0.602 : a.coeur.pris <= 0.3);
const vide = (p, g) => p !== undefined && p.fl[g][3] + p.fl[g][6] === 0;

// Avec `pousser`, le même joueur demande aussi une Poussée vers son dernier Appel, une fois tous les deux pouls au plus, dès que son Trésor a 5 S.
const pousserAussi = P => { const m = mondeDe(P), org = m.organismes[1], e = org?.etat.intentions.at(-1); if (m.tic % 120 === 40 && e !== undefined && (org.etat.coeurs[0]?.tresor[0] ?? 0) >= 5) soumettreJoueur(P, { type: 'pousser', epingle: e.n }); };
/** Une partie jugée : { chutes, ecrites, justes, … , ecarts : [phrases] }. */
export async function juger(quoi, graine, { fin = null, pousser = false } = {}) {
  const L = JSON.parse(readFileSync(new URL(`../../src/logique/lieux/${nomDuLieu(quoi)}.json`, import.meta.url), 'utf8')), r = creerRessenti(ecranDuLieu(L)), lus = new Map(), J = { quoi, graine, pertes: 0, nommees: 0, nommeesUn: 0, grosses: 0, grossesNommees: 0, petites: 0, petitesNommees: 0, sansPerte: 0, vertes: 0, coupures: 0, coupuresNommees: 0, dites: 0, justes: 0, parts: 0, existe: 0, nees: 0, hausses: 0, haussesJustes: 0, vagues: 0, etats: 0, etatsJustes: 0, sousCause: 0, sousDites: 0, contraires: 0, tresors: 0, tresorsJustes: 0, corps: 0, sucre: 0, restes: 0, lieux: 0, lieuxJustes: 0, poussees: 0, pousseesJustes: 0, pousseesTues: 0, faims: 0, faimsJustes: 0, carnet: 0, phrases: [], ecarts: [] };
  let lieu = null, vu = null, libres = 0; const faims = [];
  const q = await livreDe(quoi, graine, { fin, voir(v) {
    r.trame(v); for (const f of r.annonces()) if (f.cle === 'faim' && EN_PLACE.test(net(f.texte))) faims.push({ t: v.tic, texte: net(f.texte), libres }); J.carnet += r.annonces().filter(a => a.cle === 'gain').length; vu = v;
    if (v.tic % 60 === 59) lus.set(v.tic, { texte: net(r.modele.gain.texte), tresor: r.modele.gain.tresor, feuille: r.modele.gain.feuille === null ? null : { vu: r.modele.gain.feuille.vu.map(net), pourquoi: r.modele.gain.feuille.pourquoi.map(net) } });
  }, suivre(P) { libres = mondeDe(P).organismes[1].etat.jetons.filter(j => j.etat === LIBRE).length; if (pousser) pousserAussi(P); }, sur({ m, la }) {
    lieu ??= { depart: -1, W: L.largeur, H: L.hauteur }; la.G = m.etat.gisements.slice(1).map((g, k) => ({ x: g.x, y: g.y, initial: g.initial }));
    let mob = 0; const o = m.organismes[1]; for (let a = 0; a < o.n; a++) mob += m.m[o.liste[a]]; la.masse = mob;
  } });
  const P = q.pouls, dire = (la, t) => { if (J.ecarts.length < 400) J.ecarts.push(`${quoi} ${graine} ${la.t} : ${t}`); };
  if (P.length > 0) { const c = P[0].coeur; lieu.depart = P[0].G.findIndex(g => Math.hypot(g.x - c.x, g.y - c.y) <= 2); }
  const ordres = q.journal.map(o => ({ tic: o.tic, ...(o.commande ?? o) })).filter(o => /appel|route|tenir/i.test(o.type) && o.x !== undefined);
  let avant = '';
  for (let k = 1; k < P.length; k++) {
    const a = P[k], u = lus.get(a.t); if (!u) continue;
    const dit = ditDe(u), hausse = /^(?:Flocon|(?=Un flocon)) ?(.+?) te nourrit : \+ (\d+) S$/.exec(u.texte), neuf = u.texte !== avant; avant = u.texte;
    { const b = P[k - 1], c = P[k - 2], d = b.s - a.s; if (d > 0 && hausse) { J.vertes++; dire(a, `en vert à une baisse : ${b.s} → ${a.s}, « ${u.texte} »`); }
      if (tombe(b.s, a.s)) {
        const C = chutes(a, b), deux = c !== undefined && c.s - a.s > d ? chutes(a, c) : null, corps = dit ? u.texte.slice(0, dit.index) : '', un = dit !== null && nomme(corps, C[0][0], a, b, lieu), oui = un || (dit !== null && deux !== null && nomme(corps, deux[0][0], a, b, lieu));
        if (C[0][1] < NEUTRE && deux === null) J.sansPerte++;
        else { J.pertes++; if (oui) J.nommees++; if (un) J.nommeesUn++; if (d >= GROSSE) { J.grosses++; if (oui) J.grossesNommees++; } if (d < 2) { J.petites++; if (oui) J.petitesNommees++; } if (C[0][0] === 'coupeElle') { J.coupures++; if (oui) J.coupuresNommees++; }
          if (!oui) dire(a, `${b.s} → ${a.s}, « ${u.texte} », le livre dit ${JSON.stringify(C.slice(0, 3))}${deux === null ? '' : `, ou en deux pouls ${JSON.stringify(deux.slice(0, 2))}`}`); }
      } }
    if (k >= 2) {
      // la cause écrite, à chaque pouls où elle naît ou change : vraie de bout en bout depuis le pouls d'avant, ou depuis celui d'avant encore (le plus fort des deux d'abord), jamais un bout dans chacun
      if (dit && neuf) {
        const corps = u.texte.slice(0, dit.index), d = DITS.find(([m]) => m.test(corps)), s = Number(dit[1]), x = d && d[0].exec(corps);
        const lire = b => {
          const C = chutes(a, b); let cle = d?.[1] ?? null, g = -1;
          if (cle === 'flocon') { const l = C.filter(([f]) => /^f\d+$/.test(f)).map(([f]) => Number(f.slice(1))); g = l.find(n => nomJuste(x[1], n, { ...lieu, G: a.G })) ?? -1; cle = `f${g}`; }
          const part = C.find(([f]) => f === cle)?.[1] ?? 0, propre = corps === 'Tes veines ont épaissi' ? (b.L.veines ?? 0) - (a.L.veines ?? 0) : corps === 'Ton corps a grandi' ? (b.L.tissu ?? 0) - (a.L.tissu ?? 0) : part;
          return { b, C, g, part, propre, juste: b.s <= a.s || cle === C[0][0], sa: Math.abs(propre - s) <= 1,
            est: d !== undefined && part >= 0.5 && (g < 0 ? !/^f/.test(cle) : flEtat(x[2], b.fl[g], a.fl[g])) && (corps !== 'Ton corps a grandi' || a.n > b.n) };
        };
        const deux = [P[k - 1], P[k - 2]].sort((x, y) => y.s - x.s).map(lire), l = deux.find(q => q.juste && q.sa && q.est) ?? deux[0], { b, C, g, part, propre } = l;
        J.nees++; if (!J.phrases.includes(u.texte)) J.phrases.push(u.texte); if (x && d[1] === 'flocon' && /^Un /.test(x[1])) J.vagues++;
        if (b.s > a.s) { J.dites++; if (l.juste) J.justes++; else dire(a, `« ${u.texte} », le livre dit ${JSON.stringify(C.slice(0, 3))}`); }
        if (l.sa) J.parts++; else dire(a, `part : « ${u.texte} », le livre dit ${propre.toFixed(1)}`);
        if (l.est) J.existe++; else dire(a, `n'existe pas : « ${u.texte} » ${g >= 0 ? JSON.stringify([b.fl[g], a.fl[g]]) : ''} ${part.toFixed(1)}`);
      }
      if (hausse && neuf) {
        J.hausses++; const b = P[k - 2], D = chutes(b, a), g = Number((/^f(\d+)$/.exec(D[0][0]) ?? [0, -1])[1]);
        const ordre = g >= 0 && ordres.some(o => o.tic <= a.t && Math.hypot(o.x - a.G[g].x, o.y - a.G[g].y) <= 2.5 && (!P.some(p => p.t < o.tic && (p.L[`f${g}`] ?? 0) >= 0.5) || vide(P.findLast(p => p.t < o.tic), g)));   // (il ne l'avait jamais nourri, ou, brûlé ou coupé, il n'y avait plus une cellule)
        if (a.s - b.s >= 3 && g >= 0 && nomJuste(hausse[1], g, { ...lieu, G: a.G }) && ordre && Math.abs(D[0][1] - Number(hausse[2])) <= 1) J.haussesJustes++; else dire(a, `hausse : « ${u.texte} » ${JSON.stringify(D.slice(0, 2))} ordre ${ordre}`);
      }
    }
    // (a) où en est le corps, d'après ses cellules, son tissu et ses réserves : la rangée du panneau, ou, sous une cause, la feuille
    const ETAT = /^Ton corps (grandit|garde du sucre|épaissit|tient|maigrit|puise dans son sucre)(?: : ([+−]) (\d+) cellules?)?\.?$/, b = P[k - 1], e = ETAT.exec(u.texte) ?? u.feuille?.vu.map(t => ETAT.exec(t)).find(x => x !== null) ?? null;
    if (dit || hausse) {
      J.sousCause++; const sens = hausse ? /^(grandit|garde du sucre|épaissit)$/ : /^(Tes veines ont épaissi|Ton corps a grandi|Ton corps coûte plus) :/.test(u.texte) ? /^(grandit|épaissit)$/ : /^(maigrit|puise dans son sucre)$/;
      if (e) { J.sousDites++; if (!sens.test(e[1])) { J.contraires++; dire(a, `à contresens : « ${u.texte} », puis « ${e[0]} »`); } }
    }
    if (e && b.coeur && a.coeur) {
      const garde = q => q.stock.mobile + q.stock.prov + q.stock.chan, sucre = garde(a) - garde(b), tissu = a.masse - b.masse, n = e[3] === undefined ? 0 : (e[2] === '+' ? 1 : -1) * Number(e[3]);
      const vrai = { grandit: n > 0 && a.dn === n, 'garde du sucre': sucre > 0, 'épaissit': tissu > 0, tient: Math.abs(a.net) <= 2.6 || (a.dn >= 0 && tissu >= -1), maigrit: e[3] === undefined ? tissu < 0 : a.dn === n && n < 0, 'puise dans son sucre': sucre < 0 }[e[1]];
      J.etats++; if (vrai) J.etatsJustes++; else dire(a, `état : « ${e[0]} » net ${a.net} cellules ${a.dn} tissu ${tissu.toFixed(1)} sucre ${sucre.toFixed(1)}`);
    }
    if (u.tresor > 0 && b.coeur && a.coeur) {
      // (décision 228 e) « le gain va au corps », « le corps garde le sucre » : le Trésor ne bouge pas, le corps a pris au moins la moitié du gain, en cellules et en tissu, ou surtout en sucre. Forme d'avant : 4,
      // « rien n'y arrive », vrai quand le cœur n'avait rien pris
      const garde = q => q.stock.mobile + q.stock.prov + q.stock.chan, sucre = garde(a) - garde(b), tissu = a.stock.tissu - b.stock.tissu, reste = d => Math.abs(d) <= 0.3, corps = a.net > 0 && 2 * (sucre + tissu) >= a.net - 0.5;
      const d = a.coeur.tresor - b.coeur.tresor, vrai = { 1: d >= 0.2, 2: d <= -0.2, 3: reste(d), 4: reste(d) && corps && (a.dn > 0 || tissu > 0), 5: reste(d) && corps && sucre > 0 && sucre >= tissu - 0.5 }[u.tresor];
      if (u.tresor === 4) J.corps++; else if (u.tresor === 5) J.sucre++; else if (u.tresor === 3 && a.s >= 1) J.restes++;
      J.tresors++; if (vrai) J.tresorsJustes++; else dire(a, `Trésor : ${u.tresor}, il change de ${d.toFixed(2)}, il a pris ${a.coeur.pris}, net ${a.net.toFixed(1)}, tissu ${tissu.toFixed(1)}, sucre ${sucre.toFixed(1)}, cellules ${a.dn}`);
    }
    // (c) où : le côté que la feuille donne à une perte en porte la moitié au moins, avec ses deux voisins
    if (u.feuille !== null) for (const t of [...(neuf && dit ? u.feuille.vu.slice(0, 1) : []), ...u.feuille.pourquoi]) {
      const x = /, (?:surtout )?vers (l[ea] [a-zà ]+?)(?: : \d+ S de moins)?$/.exec(t); if (!x) continue;
      const cles = PERTES.find(([q]) => q.test(t))?.[1] ?? [], S = [0, 0, 0, 0, 0, 0, 0, 0]; for (const c of cles) (a.cotes[c] ?? []).forEach((q, n) => { S[n] += q; });
      const d = VERS[x[1]], tout = S.reduce((p, q) => p + q, 0); J.lieux++; if (tout > 0 && 2 * (S[d] + S[(d + 1) % 8] + S[(d + 7) % 8]) >= tout) J.lieuxJustes++; else dire(a, `lieu : « ${t} », le livre dit ${JSON.stringify(S.map(q => +q.toFixed(2)))}`);
    }
    if (u.feuille !== null && u.feuille.vu.some(t => t.startsWith('Rien n\'arrive à ton Trésor')) && !(rienArrive(a, b) && a.coeur.phi <= 0.6)) dire(a, `feuille : le Trésor a pris ${a.coeur.pris}, φ ${a.coeur.phi}`);
    // (198 c) « Ton Trésor a payé ta Poussée. » : elle a payé dans ce pouls, et il a baissé ; `pousseesTues` : 1 S payé ou plus, un Trésor en baisse, et la feuille se tait
    if (u.feuille !== null && a.coeur && b.coeur) {
      const dit = u.feuille.vu.includes('Ton Trésor a payé ta Poussée.'), d = a.coeur.tresor + a.coeur.autres - b.coeur.tresor - b.coeur.autres;
      if (dit) { J.poussees++; if (a.poussee > 0 && d < 0) J.pousseesJustes++; else dire(a, `Poussée : elle a payé ${a.poussee}, il change de ${d.toFixed(2)}`); } else if (a.poussee >= 1 && d <= -0.5) { J.pousseesTues++; dire(a, `Poussée tue : elle a payé ${a.poussee}, il change de ${d.toFixed(2)}`); }
    }
  }
  for (const f of faims) {
    const a = P.findLast(p => p.t <= f.t), t = f.texte, vrai = a?.coeur && (/dépense plus/.test(t) ? a.s < 0 : a.s <= 0) && (!/ne reçoit rien/.test(t) || a.coeur.pris < 0.5) && (!/a faim/.test(t) || a.coeur.tresor < 0.5) && a.coeur.faim >= 3 && (/Pose un Appel/.test(t) ? f.libres > 0 : f.libres === 0);
    J.faims++; if (vrai) J.faimsJustes++; else dire({ t: f.t }, `faim : « ${t} », gain ${a?.s}, il a pris ${a?.coeur?.pris}, Trésor ${a?.coeur?.tresor}, ${f.libres} Appels libres`);
  }
  return J;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [quoi, ab] = process.argv.slice(2), g = /^(\d+)(?:-(\d+))?$/.exec(ab ?? ''), fin = Number(process.argv.find(a => a.startsWith('--fin='))?.slice(6) ?? 0) || null, dire = process.argv.includes('--dire'), pousser = process.argv.includes('--pousser');
  if (!quoi || g === null) { console.error('usage : node tools/sondes/juger-194.mjs <plan | lieu> <a-b> [--fin=6000] [--pousser] [--dire]'); process.exit(2); }
  const T = {};
  for (let k = Number(g[1]); k <= Number(g[2] ?? g[1]); k++) {
    const { ecarts, phrases, ...J } = await juger(quoi, k, { fin, pousser }); console.log(JSON.stringify(J)); if (dire) for (const e of ecarts) console.log(`  ${e}`);
    for (const c in J) if (typeof J[c] === 'number' && c !== 'graine') T[c] = (T[c] ?? 0) + J[c];
  }
  console.log(JSON.stringify({ total: quoi, ...T }));
}
