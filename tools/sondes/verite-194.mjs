// Sonde de la décision 194 du J3 (cahier § 0.76), point 4 : chaque phrase de la carte de fin de Premier contact est-elle vraie ? Un joueur à un plan (plans-contact.mjs) joue
// la partie entière ; l'écran lit chaque trame et écrit sa carte (carteFinLieuModele, ecran-j2.js), comme la page. Un autre code, sans rien de src/interface que ce texte, lit
// le monde à chaque pas de contact (une fois par seconde) et au dernier tic, puis juge la carte phrase par phrase (`juger`). Une phrase qu'il ne connaît pas est fausse.
//   - ce qui nourrit chaque cœur d'Azur, de proche en proche sur son corps ; ce que tu tiens, de même depuis tes cœurs (8 cellules reliées, tenue.js) ;
//   - ses faims (sous le corps d'un de ses cœurs, plus rien : la définition de la règle, refaite ici), ta pression (le compte de sa merci sans faim), ses mercis ; tes coupes et tes Morsures (coups-194.mjs) ;
//   - à la fin : la case de son cœur, si tu la vois, l'ombre autour de son corps, un trait de la Lame qui l'affamerait, essayé partout (cartes-194.mjs, brasTranchable).
// Une ligne JSON par partie : la carte, les faits, `fausses` (les phrases fausses, avec la raison).
// Les gestes conseillés (« Prends-le avant elle ») sont des ordres : ce qu'ils auraient changé se mesure dans le jeu même, par gestes-194.mjs.
//   node tools/sondes/verite-194.mjs [--graines 221-230] [--plans attendre,attendre3,vivres,trancher,assaut] [--dire]
import { pathToFileURL } from 'node:url';
import { creerSuiviAzur, suivreAzur } from '../../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../../src/interface/ecran-j2.js';
import { rangLieu } from '../../src/interface/textes/campagne.js';
import { mesurerCoups, coeursAzur } from './coups-194.mjs';
import { brasTranchable } from './cartes-194.mjs';
import { MERCI } from '../../src/logique/traiter.js';

const JOUEUR = 1, AZUR = 2, TENIR = 8, PAS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
let vues = null, file = null, tour = 0;
/** Le corps de `org` depuis la case `depart` ; `voir(i)` à chaque case. Une diagonale passe si aucun de ses deux coins n'est un mur ou à un autre. */
function corps(m, org, depart, voir) {
  const { L, N, mur, proprio } = m; if (vues === null || vues.length !== N) { vues = new Int32Array(N); file = new Int32Array(N); tour = 0; }
  if (proprio[depart] !== org) return;
  const clos = i => mur[i] !== 0 || (proprio[i] !== 0 && proprio[i] !== org); let n = 0; file[n++] = depart; vues[depart] = ++tour;
  for (let k = 0; k < n; k++) {
    const i = file[k]; voir(i);
    for (const [dx, dy] of PAS) { const j = i + dx + dy * L; if (mur[j] !== 0 || proprio[j] !== org || vues[j] === tour || (dx !== 0 && dy !== 0 && (clos(i + dx) || clos(i + dy * L)))) continue; vues[j] = tour; file[n++] = j; }
  }
}
/** Les flocons (numéros de la trame) que le cœur d'Azur posé sur `h` mange, un bit chacun. */
function mange(m, h) { let b = 0; corps(m, AZUR, h, i => { const g = m.gisement[i]; if (g > 0 && m.reserve.some(R => R[i] > 0)) b |= 1 << (g - 1); }); return b; }
/** Ceux que la règle compte à ce cœur : sous toute cellule de son corps, tel que composerCorps l'a étiqueté la dernière fois (une fois par seconde ; une cellule pas encore étiquetée compte). Un lien qui casse et se refait entre deux étiquettes n'y paraît pas. */
function mangeAuCorps(m, h) { const A = m.organismes[AZUR], lab = m.corps[h]; let b = 0; for (let a = 0; a < A.n; a++) { const i = A.liste[a], g = m.gisement[i]; if (g > 0 && (lab === 0 || m.corps[i] === 0 || m.corps[i] === lab) && m.reserve.some(R => R[i] > 0)) b |= 1 << (g - 1); } return b; }
/** Ceux que `org` tient, par ses cœurs vrais : 8 cellules reliées, sur un flocon qui n'est pas vide. */
function tient(m, org) {
  const n = new Map(), deja = new Set(); let b = 0;
  for (const c of m.organismes[org].etat.coeurs) if (c.cellule >= 0 && c.provisoire !== 1) corps(m, org, c.cellule, i => { if (m.gisement[i] > 0 && !deja.has(i)) { deja.add(i); n.set(m.gisement[i], (n.get(m.gisement[i]) ?? 0) + 1); } });
  for (const [g, k] of n) if (k >= TENIR && m.etat.gisements[g].reste > 0) b |= 1 << (g - 1);
  return b;
}
const bits = b => Array.from({ length: 31 }, (_, g) => g).filter(g => (b >> g) & 1), compte = b => bits(b).length;

/** Joue une partie et rend `{ carte, faits }`. */
export function jouer(plan, graine, { fin = null } = {}) {
  const s = creerSuiviAzur(), F = { pas: [], elle: [], entre: [], toi: [], faim: [], suite: [], mercis: [], leves: [], subi: 0, vises: 0, etat: null }, comptes = new Map(); let m = null, merci = false, entre = 0, mords = [];
  // à chaque pas de contact, juste avant lui : l'état que la règle de la merci lit (traiter.js). (Première forme : juste après ; une cellule morte à ce pas et née
  // de nouveau avant le suivant y passait pour une faim, et une cellule née à ce pas pour un repas : 14 phrases vraies jugées fausses sur 200 parties)
  const lire = M => {
    const A = M.organismes[AZUR], H = A.n > 0 ? coeursAzur(M) : [], corps = H.map(h => mangeAuCorps(M, h)), nue = corps.some(b => b === 0), T = tient(M, JOUEUR);
    F.pas.push(M.tic); F.entre.push(entre); entre = 0; F.elle.push(corps.reduce((a, b) => a | b, 0)); F.toi.push(T); F.faim.push(nue ? 1 : 0);
    // (260 d) ta Morsure presse-t-elle chacun de ses cœurs : une de tes cellules le touche, qu'elle mène vers Azur
    const cou = M.organismes[JOUEUR].couloir; mords = A.etat.coeurs.map(c => c.cellule >= 0 && PAS.some(([dx, dy]) => { const j = c.cellule + dx + dy * M.L; return M.proprio[j] === JOUEUR && ((cou[j] >> AZUR) & 1) === 1; }));
    // la merci tenue : ce que tu tiens tant que la faim dure
    if (M.etatJ2.mercis.some(x => x.org === AZUR && x.attaquant === JOUEUR && x.fin >= 0)) { if (nue && F.mercis.length > 0) F.mercis.at(-1)[1] = T; }
    if (A.n > 0) for (const e of A.etat.intentions) { const i = e.y * M.L + e.x, g = M.gisement[i]; if (g > 0 && (T >> (g - 1)) & 1) F.vises |= 1 << (g - 1); }
  };
  const relire = M => {
    for (const x of M.etatJ2.mercis) if (x.org === JOUEUR && x.attaquant === AZUR) F.subi = Math.max(F.subi, x.compte);
    const l = M.etatJ2.mercis.filter(x => x.org === AZUR && x.attaquant === JOUEUR), k = Math.max(0, ...l.map(x => x.compte)), la = l.some(x => x.fin >= 0);
    F.suite.push(k);
    // (260 d) les pas vus de chaque compte, un par lecture où il monte, mordu ou non ; il s'ouvre à ta merci avec moins de six : ce cœur a cédé
    for (const c of [...comptes.keys()]) if (!l.some(x => x.coeur === c)) comptes.delete(c);
    for (const x of l) { const c = comptes.get(x.coeur) ?? { k: 0, pas: [] }; if (x.compte > c.k) c.pas.push(mords[x.coeur] ? 1 : 0); else if (x.compte < c.k) c.pas.length = Math.min(c.pas.length, x.compte); c.k = x.compte; comptes.set(x.coeur, c); }
    if (la && !merci) { const { pas } = comptes.get(l.find(x => x.fin >= 0).coeur); F.mercis.push([M.tic, F.toi.at(-1), F.vises, pas.length < MERCI.pas, 2 * pas.reduce((a, b) => a + b, 0) >= pas.length]); }
    if (!la && merci) F.leves.push(M.tic); merci = la;
  };
  const r = mesurerCoups(plan, graine, { fin, voir: v => suivreAzur(v, s), suivre: (P, monde) => {
    // entre deux pas, ce qui l'a nourrie, ne serait-ce que quelques tics : la carte date un repas de sa première bouchée. (Forme d'avant : une lecture par seconde ; un repas de six tics, trois
    // secondes avant le suivant, assaut 208 à 5:06, passait inaperçu, et la phrase vraie pour fausse ; décision 205, la troisième réunion)
    // Au corps que la règle lit, et à lui seul : un lien d'un ou deux tics, cassé avant qu'elle ne relise le corps, ne nourrit pas son cœur ; sans autre flocon, sa merci compterait. (Forme d'avant : le
    // corps suivi de proche en proche comptait aussi ; attendre3 202 et trancher 273, sept et treize secondes sans ce flocon, passaient pour un seul repas, et deux cartes justes pour fausses)
    if (m !== null) { if (m.organismes[AZUR].n > 0) for (const h of coeursAzur(m)) entre |= mangeAuCorps(m, h); return; }
    m = monde;
    const pas = m.etapes.find(e => e.nom === 'contacts'), contacts = pas.fonction; pas.fonction = M => { lire(M); contacts(M); relire(M); };
  } });
  const J = m.organismes[JOUEUR], A = m.organismes[AZUR], H = A.n > 0 ? coeursAzur(m) : [], revele = J.revele;
  F.fin = H.map(h => { let ombre = false; corps(m, AZUR, h, i => { for (const [dx, dy] of PAS) { const j = i + dx + dy * m.L; if (m.mur[j] === 0 && revele[j] === 0) ombre = true; } });
    const g = m.gisement[h], b = mange(m, h); return { mange: b, dessus: g > 0 && ((b >> (g - 1)) & 1) === 1, vu: revele[h] !== 0, ombre, trait: r.issue.etat === 'gagne' ? null : brasTranchable(m, h) }; });
  Object.assign(F, { echeance: m.etat.lieu.fin, etat: r.issue.etat, cause: r.issue.cause, tic: r.issue.tic, coeurs: H.length, coeursToi: J.etat.coeurs.filter(c => c.cellule >= 0).length, cellules: [J.n, A.n], epargnee: A.etatJ2.epargnee === true, toiFin: tient(m, JOUEUR), coupes: r.coupes.filter(x => !x.paree), parades: r.coupes.filter(x => x.paree), mordues: r.compte.mordues, morsures: r.morsures.filter(x => x.pris > 0), vaines: r.morsures.filter(x => !(x.pris > 0)).map(x => x.tic), ecarts: r.ecarts.length });
  const carte = carteFinLieuModele({ rang: rangLieu('contact'), cause: r.issue.cause, tic: r.issue.tic, pic: 0, choix: s.choix, azur: s });
  return { plan, graine, titre: carte.titre, carte: carte.lignes.slice(3), faits: F };
}

const NOMBRES = { un: 1, aucun: 0 }, nombre = t => NOMBRES[t] ?? Number(t), sec = t => { const [a, b] = t.split(':'); return 60 * Number(a) + Number(b); }, seconde = tic => Math.floor((tic + 1) / 10), pres = (a, b, d = 1) => Math.abs(a - b) <= d;
/** La plus longue suite de `l` non nuls, et celle qui court à la fin. */
function suites(l) { let max = 0, n = 0; for (const x of l) { n = x > 0 ? n + 1 : 0; if (n > max) max = n; } return { max, fin: n }; }
/**
 * Depuis quand chaque flocon de `b` la nourrit : { flocon: seconde }. Une faim que la règle a comptée efface tout ; un trou de plus de six secondes aussi. Lu une fois par seconde,
 * un trou de six lectures dure de cinq à sept secondes : `trou` à 5 ou à 6 rend l'une ou l'autre date, les deux sont vraies.
 */
function debuts(F, b, trou) {
  const r = {};
  for (const g of bits(b)) {
    let k = F.pas.length - 1, d = k, sans = 0;
    for (; k >= 0 && sans <= trou && (F.faim[k] === 0 || F.suite[k] === 0); k--) if (((F.elle[k] | F.entre[k]) >> g) & 1) { d = k; sans = 0; } else sans++;
    r[g] = d <= 1 ? 0 : seconde(F.pas[d]);
  }
  return r;
}
/** (T3-3, retouche de la décision 250) Une carte perdue : ce qui s'est passé, une cause (« Ce qui a manqué : … »), un geste (« Pour gagner : … »). Formes d'avant : un geste sur la première ligne, puis le but, « Pour gagner : mets Azur
 *  à ta merci, 6 s de suite sans flocon, ou le cœur pressé 6 s. », ou les trois façons ; et « À la fin, elle mangeait sur … ». Le geste et sa cause vont ensemble : [geste, cause]. */
const MANQUE = 'Ce qui a manqué : ', GAGNER = 'Pour gagner : ';
const PAIRES = [['tranche à la Lame le bras qui la nourrit.', /^une coupe\. /], ['pose un Appel sur les flocons avant qu\'elle les prenne.', /^lui prendre (?:son dernier flocon|ses \d+ flocons)\.$/], ['dès que tu perds un flocon, repose un Appel dessus.', /^lui prendre (?:son dernier flocon|ses \d+ flocons)\. Tu /],
  ['pose un Appel sur son cœur, et presse-le jusqu\'à ce qu\'elle soit à ta merci.', /^presser son cœur assez longtemps\.|^\d s de plus\.$/], ['pose un Appel vers elle, puis coupe ce qui la nourrit.', /^tu ne voyais pas /], ['presse son cœur plus tôt.', /^\d s de plus\.$/], ['fais la même chose plus tôt.', /^\d s de plus\.$/],
  ['tranche à la Lame ce qui presse ton cœur, sans attendre.', null], ['choisis Dévorer ou Épargner tant que le temps est arrêté.', null], ['coupe ce qui nourrit Azur, ou presse son cœur, jusqu\'à ce qu\'elle soit à ta merci.', null]];
// (T2b-4, décision 199 d) une date est le temps qui restait, celui du compteur de l'écran ; forme d'avant : le temps écoulé, « de 3:24 »
const QUAND = ', quand il restait (\\d+:\\d\\d)';
const TEMPS = '\\d+:\\d\\d', QUOI = '(un flocon|\\d+ flocons)', combien = t => (t === 'un flocon' ? 1 : parseInt(t, 10));

/** Juge une carte : la liste des phrases fausses, [phrase, raison]. */
export function juger({ carte, faits: F }) {
  const faux = [], dire = (phrase, vrai, raison) => { if (!vrai) faux.push([phrase, raison]); }, perdue = F.etat !== 'gagne', faim = suites(F.faim), cause = F.cause;
  // `t` secondes restaient : la seconde écoulée `x` est-elle celle-là, à une seconde de lecture près ? (Une seconde du compteur est à cheval sur deux secondes écoulées.)
  const ecoule = (t, x) => { const e = F.echeance / 10 - t; return pres(e, x) || pres(e - 1, x); };
  // le cœur le moins nourri, puis tout autre : celui dont la carte parle
  const H = F.fin; let parle = null, D = b => debuts(F, b, 6);
  const mangeait = (phrase, quoi, dates) => {
    const n = combien(quoi), c = H.filter(h => compte(h.mange) === n); dire(phrase, c.length > 0, `elle mange sur ${H.map(h => compte(h.mange))} flocons`); if (c.length === 0) return;
    parle = c[0]; if (dates === null) return;
    const dit = dates.split(/, | et /).map(t => t.replace(/^depuis /, '').replace(/^qu'il restait /, '')).map(t => (t === 'le début' ? null : sec(t))), vrais = [6, 5].map(trou => debuts(F, parle.mange, trou));
    const meme = (t, x) => (t === null ? x <= 1 : ecoule(t, x)), k = vrais.findIndex(v => { const l = Object.values(v); return dit.every(t => l.some(x => meme(t, x))) && l.every(x => dit.some(t => meme(t, x))); });
    dire(phrase, k >= 0, `depuis ${Object.values(vrais[0])} s, lu dans le monde`); if (k >= 0) D = () => vrais[k];
  };
  const dernier = () => { parle ??= H.find(h => h.mange !== 0) ?? null; const d = D(parle?.mange ?? 0), l = Object.entries(d).sort((a, b) => b[1] - a[1]); return l.length === 0 ? null : { g: Number(l[0][0]), depuis: l[0][1], pareils: l.filter(x => pres(x[1], l[0][1])).map(x => Number(x[0])) }; };
  // tes tenues d'un flocon : [première, dernière seconde], de six secondes ou plus. Lue une fois par seconde, une tenue de `min` secondes en dure de `min` à `min` + 2 : `min` à 5 ou
  // à 6 rend l'une ou l'autre date, les deux sont vraies, comme pour un trou (`debuts`). (Forme d'avant : 5 seulement ; une tenue de 50 à 60 tics passait pour une de six secondes, vivres 298)
  const tenues = (g, min = 5) => { const l = []; F.toi.forEach((b, k) => { if (!((b >> g) & 1)) return; const t = seconde(F.pas[k]), d = l.at(-1); if (d !== undefined && t - d[1] <= 7) d[1] = t; else l.push([t, t]); }); return l.filter(([a, b]) => b - a >= min); };
  const restait = tic => Math.floor((F.echeance - tic) / 10), coupA = coups => (T, S) => coups.find(c => restait(c.tic) === sec(T) && pres(c.pris, Number(S))), coupeA = coupA(F.coupes), paradeA = coupA(F.parades), morsureA = coupA(F.morsures);
  const n = F.coupes.length, tuees = F.coupes.reduce((a, c) => a + c.tuees, 0), utiles = F.coupes.filter(c => c.pris > 0), forte = Math.max(0, ...utiles.map(c => c.pris)), M = F.mercis.at(-1);
  const total = (phrase, k, t) => { dire(phrase, k === n, `${n} coupes`); dire(phrase, nombre(t) === tuees, `${tuees} cellules tuées`); };
  // les pas que le compte tient à chaque lecture, dans l'ordre : 1, elle était sans flocon ; 0, son cœur pressé. Un pas compté s'ajoute, un pas perdu retire les derniers (décision 210-1 :
  // un compte pressé redescend d'un pas ; un pas de siège n'en laisse aucun des siens). (Forme d'avant : le compte retombait à zéro, et ses pas étaient les derniers lus, tous de suite)
  const tenus = []; F.suite.forEach((k, a) => { const l = (tenus[a - 1] ?? []).slice(0, k); while (l.length < k) l.push(F.faim[a]); tenus.push(l); });
  const faims = l => l.reduce((a, x) => a + x, 0), sixPas = F.mercis.filter(x => !x[3]).map(([t]) => tenus[F.pas.indexOf(t)]).filter(l => l.length >= 6);   // (260 d : un cœur qui a cédé n'a pas eu ses six pas)
  // chaque compte lu, [pas, sans flocon] ; le plus haut, et celui de la fin
  const comptes = tenus.filter(l => l.length > 0).map(l => [l.length, faims(l)]);
  const long = Math.max(0, ...F.suite), encore = [F.suite.at(-1), faims(tenus.at(-1))], hauts = JSON.stringify(comptes.filter(c => c[0] === long));
  const mordue = (p, T, S) => { const c = morsureA(T, S); dire(p, c !== undefined, 'aucune Morsure pareille'); if (c !== undefined) dire(p, Number(S) >= 3 || (c.reste === 0 && F.pas.every((t, k) => t <= c.tic + 10 || (M !== undefined && t > M[0]) || F.faim[k] === 1)), 'moins de 3 S, et pas ses derniers (195 b)'); };
  const REGLES = [
    [/^Azur est restée 6 s sans flocon : à ta merci, tu l'as (épargnée|dévorée)\.$/, (p, c) => { dire(p, sixPas.some(l => l.every(x => x === 1)) && F.mercis.some(([t]) => { const k = F.pas.indexOf(t); return k >= 5 && F.faim.slice(k - 5, k + 1).every(x => x === 1); }), `les six pas de sa merci, 1 sans flocon : ${JSON.stringify(sixPas)}`); dire(p, (c === 'épargnée') === F.epargnee, 'l\'autre choix'); }],
    [/^Azur est restée 6 s sans flocon ou le cœur pressé : à ta merci, tu l'as (épargnée|dévorée)\.$/, (p, c) => { dire(p, sixPas.some(l => l.includes(1) && l.includes(0)), `les six pas de sa merci, 1 sans flocon : ${JSON.stringify(sixPas)}`); dire(p, (c === 'épargnée') === F.epargnee, 'l\'autre choix'); }],
    [/^Tu as pressé le cœur d'Azur 6 s( avec ta Morsure)? : à ta merci, tu l'as (épargnée|dévorée)\.$/, (p, avec, c) => { dire(p, sixPas.some(l => l.every(x => x === 0)), `les six pas de sa merci, 1 sans flocon : ${JSON.stringify(sixPas)}`); if (avec !== undefined) dire(p, M?.[4] === true, 'ta Morsure ne le pressait pas'); dire(p, (c === 'épargnée') === F.epargnee, 'l\'autre choix'); }],
    [/^Le cœur d'Azur a cédé à (ta pression|la pression de ta Morsure) : à ta merci, tu l'as (épargnée|dévorée)\.$/, (p, a, c) => { dire(p, M?.[3] === true, 'son compte est allé à six'); if (a !== 'ta pression') dire(p, M?.[4] === true, 'ta Morsure ne le pressait pas'); dire(p, (c === 'épargnée') === F.epargnee, 'l\'autre choix'); }],
    [/^Azur n'a plus de cellule\.$/, p => dire(p, F.cellules[1] === 0, `${F.cellules[1]} cellules`)],
    [/^Le dernier cœur d'Azur est mort\.$/, p => dire(p, F.coeurs === 0, `${F.coeurs} cœurs`)],
    [new RegExp(`^Ce qui a compté : ta (coupe|parade|Morsure)${QUAND} \\(− (\\d+) S pour Azur\\)\\.$`), (p, q, T, S) => { const c = (q === 'coupe' ? coupeA : q === 'parade' ? paradeA : morsureA)(T, S); dire(p, c !== undefined && c.reste === 0, c === undefined ? 'aucun coup pareil à cette heure' : 'il lui restait de quoi manger');
      if (c !== undefined && M !== undefined) dire(p, F.pas.every((t, k) => t <= c.tic + 10 || t > M[0] || F.faim[k] === 1), 'elle a remangé entre ce coup et ta merci'); }],
    [/^Ce qui a compté : tu tenais (un flocon|\d+ flocons) qu'elle visait\.$/, (p, q) => dire(p, M !== undefined && compte(M[2]) >= combien(q), `avant ta merci, elle en a visé ${M && compte(M[2])} que tu tenais`)],   // (la réunion de T2b : un flocon pris une fois sa faim comptée n'y est pour rien)
    [/^Ce qui a compté : Azur n'a plus trouvé de quoi manger\.$/, p => dire(p, faim.max >= 6, `faim ${faim.max} s`)],
    [/^Ce qui a compté : tu tenais (un flocon|\d+ flocons), et Azur ne mangeait plus sur aucun\.$/, (p, q) => { dire(p, M !== undefined && compte(M[1]) === combien(q), `toi ${M && compte(M[1])}`); dire(p, faim.max >= 6, `faim ${faim.max} s`); }],
    // tes coupes
    [/^Ta coupe(?:, quand il restait (\d+:\d\d),)? (?:n')?a tué (aucune|\d+) cellules? d'Azur(, sans rien lui ôter à manger| et lui a ôté de quoi manger(?: \(− (\d+) S\))?)?\.$/, (p, T, k, suite, S) => { total(p, 1, k === 'aucune' ? 0 : k);
      if (suite?.startsWith(',')) dire(p, utiles.length === 0, 'elle lui a ôté du S'); if (suite?.startsWith(' et')) dire(p, utiles.length === 1, 'elle ne lui a rien ôté'); if (S !== undefined) dire(p, coupeA(T, S) !== undefined, 'aucune coupe pareille'); }],
    [/^Tes (\d+) coupes (?:n')?ont tué (aucune|\d+) cellules? d'Azur(, sans rien lui ôter à manger)?\.$/, (p, k, t, rien) => { total(p, Number(k), t === 'aucune' ? 0 : t); if (rien !== undefined) dire(p, utiles.length === 0, `${utiles.length} lui ont ôté du S`); }],
    [/^Une seule lui a ôté de quoi manger(?:, quand il restait (\d+:\d\d) \(− (\d+) S\))?\.$/, (p, T, S) => { dire(p, utiles.length === 1, `${utiles.length} coupes`); if (S !== undefined) dire(p, coupeA(T, S) !== undefined, 'aucune coupe pareille'); }],
    [/^(Toutes|\d+) lui ont ôté de quoi manger(?:, la plus forte quand il restait (\d+:\d\d) \(− (\d+) S\))?\.$/, (p, k, T, S) => { dire(p, utiles.length === (k === 'Toutes' ? n : Number(k)), `${utiles.length} coupes`); if (S !== undefined) dire(p, coupeA(T, S) !== undefined && pres(Number(S), forte), `la plus forte : ${forte} S`); }],
    [/^Ta Morsure, quand il restait (\d+:\d\d), (?:aussi|lui a ôté de quoi manger) \(− (\d+) S\)\.$/, (p, T, S) => mordue(p, T, S)],
    // (260 d) ta Morsure et tes parades : le nombre, la plus forte, et une parade ne se compte pas parmi tes coupes
    [/^Ta Morsure a tué (\d+) cellules?(?: d'Azur)?(?: et, quand il restait (\d+:\d\d), lui a (?:aussi )?ôté de quoi manger \(− (\d+) S\))?\.$/, (p, k, T, S) => { dire(p, Number(k) === F.mordues, `${F.mordues} cellules mordues`); if (S !== undefined) mordue(p, T, S); }],
    [/^Tu as (?:aussi )?paré (une coupe|\d+ coupes) d'Azur(, et lui as ôté de quoi manger(?:, quand il restait (\d+:\d\d) \(− (\d+) S\))?)?\.$/, (p, k, ote, T, S) => { const u = F.parades.filter(c => c.pris > 0).length; dire(p, (k === 'une coupe' ? 1 : parseInt(k, 10)) === F.parades.length, `${F.parades.length} parades`); dire(p, (ote !== undefined) === (u > 0), `${u} lui ont ôté du S`); if (S !== undefined) dire(p, paradeA(T, S) !== undefined, 'aucune parade pareille'); }],
    // perdue
    [/^À 0:00, Azur était à ta merci, mais (la merci s'est refermée avant ta réponse|son cœur est mort avant ton choix)\.$/, (p, q) => { dire(p, M !== undefined && M[0] < F.echeance && F.leves.length > 0 && F.leves.at(-1) >= F.echeance - 1 && !F.epargnee, `ta dernière merci : du tic ${M?.[0]} au tic ${F.leves.at(-1)}`); if (M !== undefined && q.startsWith('la merci')) dire(p, F.leves.at(-1) - M[0] >= MERCI.duree, 'elle ne s\'est pas refermée, son cœur est mort'); }],
    [/^Azur a pressé ton cœur 6 s, puis l'a dévoré, et ton corps avec\.$/, p => { dire(p, F.cellules[0] === 0, `${F.cellules[0]} cellules à toi`); dire(p, F.subi >= 6, `son compte sur ton cœur : ${F.subi}`); }],
    [new RegExp(`^Azur mangeait encore sur ${QUOI}(?:, depuis (.+))?\\.$`), (p, q, d) => { mangeait(p, q, d ?? null); dire(p, long === 0, `${long} pas de sa merci comptés : la carte devait le dire`); }],
    [/^Azur n'a été privée de flocons que (\d+) s : il en faut 6 de suite\.$/, (p, k) => { dire(p, Number(k) === long && comptes.some(c => c[0] === long && c[1] === long), `ses comptes les plus hauts [pas, sans flocon] : ${hauts}`); dire(p, F.mercis.length === 0, 'elle a été à ta merci'); }],
    [/^Sans flocon ou le cœur pressé, le compte d'Azur n'est monté qu'à (\d+) s : il en faut 6\.$/, (p, k) => { dire(p, Number(k) === long && comptes.some(c => c[0] === long && c[1] > 0 && c[1] < long), `ses comptes les plus hauts [pas, sans flocon] : ${hauts}`); dire(p, F.mercis.length === 0, 'elle a été à ta merci'); }],
    [/^Tu as pressé le cœur d'Azur jusqu'à (\d+) s : il en faut 6\.$/, (p, k) => { dire(p, Number(k) === long && comptes.some(c => c[0] === long && c[1] === 0), `ses comptes les plus hauts [pas, sans flocon] : ${hauts}`); dire(p, F.mercis.length === 0, 'elle a été à ta merci'); }],
    [/^Au temps écoulé, Azur n'avait plus de flocon depuis (\d+) s : il en faut 6\.$/, (p, k) => dire(p, encore[0] === Number(k) && encore[1] === encore[0] && H.some(h => h.mange === 0), `la suite qui court : ${encore}`)],
    [/^Au temps écoulé, le compte de son cœur était à (\d+) s : il en faut 6\.$/, (p, k) => dire(p, encore[0] === Number(k) && encore[1] < encore[0], `le compte de la fin : ${encore}`)],
    [/^Au temps écoulé, Azur venait de perdre son dernier flocon : elle doit en manquer 6 s de suite\.$/, p => dire(p, H.some(h => h.mange === 0) && faim.fin <= 1, `${faim.fin} s`)],
    [/^Azur a été à ta merci, mais tu n'as pas choisi à temps\.$/, p => dire(p, F.mercis.length > 0 && !F.epargnee, 'jamais à ta merci')],
    [/^Azur a été à ta merci, mais son cœur est mort avant ton choix\.$/, p => dire(p, F.mercis.length > 0 && F.leves.length > 0, 'jamais à ta merci')],
    [/^Ton dernier cœur est mort\.$/, p => dire(p, F.coeursToi === 0, `${F.coeursToi} cœurs à toi`)],
    [/^Ton organisme n'a plus de cellule\.$/, p => dire(p, F.cellules[0] === 0, `${F.cellules[0]} cellules à toi`)],
    // ce qui a manqué
    [/^Ce qui a manqué : une coupe\.$/, p => dire(p, H.some(h => h.trait > 0), `aucun trait n'affame son cœur (${H.map(h => h.trait)})`)], [/^Un seul trait l'affamait à la fin\.$/, p => dire(p, H.some(h => h.trait > 0), `ses traits : ${H.map(h => h.trait)}`)],
    [/^Ce qui a manqué : lui prendre (son dernier flocon|ses \d+ flocons)\.$/, (p, q) => { const d = dernier(), tenu = carte.some(l => /Tu (le tenais encore|tenais encore le dernier)/.test(l)), n = q === 'son dernier flocon' ? 1 : parseInt(q.slice(4), 10); dire(p, H.some(h => compte(h.mange) === n), `elle mange sur ${H.map(h => compte(h.mange))} flocons`); dire(p, d !== null && d.depuis >= 179 && d.pareils.some(g => (tenu || tenues(g).length === 0) && !((F.toiFin >> g) & 1)), `gagné à ${d?.depuis} s, tes tenues : ${JSON.stringify(d && tenues(d.g))}`); }],
    [new RegExp(`^Tu (?:le tenais encore|tenais encore le dernier) quand il restait (${TEMPS})\\.$`), (p, T) => { const d = dernier(); dire(p, d !== null && d.pareils.some(g => [5, 6].some(min => { const l = tenues(g, min); return l.length > 0 && ecoule(sec(T), l.at(-1)[1]); }) && !((F.toiFin >> g) & 1)), `tes tenues : ${JSON.stringify(d && tenues(d.g))}`); }],
    [/^Ce qui a manqué : presser son cœur assez longtemps\.$/, p => dire(p, H.some(h => h.vu) && (long === 0 || carte.some(l => /Il était posé sur un flocon\.$/.test(l))), `son cœur est caché, ou la carte devait dire ses ${long} pas`)], [/^Il était posé sur un flocon\.$/, p => dire(p, H.some(h => h.dessus && h.vu), 'son cœur n\'est sur aucun flocon')],
    [/^Ce qui a manqué : tu ne voyais pas son cœur\.$/, p => dire(p, H.some(h => !h.vu), 'son cœur est montré')], [/^Ce qui a manqué : tu ne voyais pas tout autour d'elle\.$/, p => dire(p, H.some(h => h.vu && h.ombre), 'tout est montré autour d\'elle')],
    [/^Ce qui a manqué : (\d+) s de plus\.$/, (p, k) => dire(p, Number(k) === MERCI.pas - long && long > 0, `son plus long compte : ${long} pas sur ${MERCI.pas}`)],
  ];
  const nette = l => l.replaceAll('\u00a0', ' '), manques = carte.filter(l => l.startsWith(MANQUE)).map(nette), gestes = carte.filter(l => l.startsWith(GAGNER)).map(nette);
  for (const ligne of carte.map(nette).filter(l => !l.startsWith(GAGNER))) for (const p of ligne.split(/(?<=\.) (?=[A-ZÀ]|\d+ lui )/)) {
    const r = REGLES.find(([re]) => re.test(p)); if (r === undefined) faux.push([p, 'phrase inconnue du juge']); else r[1](p, ...r[0].exec(p).slice(1));
  }
  // le geste : un seul, connu, celui de la cause écrite au-dessus, sans nombre ni nom de flocon
  for (const g of gestes) {
    const x = PAIRES.find(([t]) => g === GAGNER + t); dire(g, perdue, 'gagnée'); if (x === undefined) { faux.push([g, 'phrase inconnue du juge']); continue; }
    dire(g, x[1] === null ? manques.length === 0 : manques.length === 1 && x[1].test(manques[0].slice(MANQUE.length)), `sa cause : ${manques}`); dire(g, !/\d|riche/.test(g), 'un nombre, ou un nom de flocon');
    if (/fais la même chose/.test(g)) dire(g, encore[0] >= 3, `la suite qui court : ${encore}`); if (/presse son cœur plus tôt/.test(g)) dire(g, encore[0] > 0 && encore[1] === 0, 'tu ne le pressais pas');
    if (/choisis Dévorer/.test(g)) dire(g, F.mercis.length > 0, 'jamais à ta merci'); if (/presse ton cœur/.test(g)) dire(g, F.subi >= 6, `son compte sur ton cœur : ${F.subi}`);
  }
  // la carte dit la bonne sorte de fin
  // (privée de flocons à la fin aussi, mais moins longtemps qu'avant, la carte dit sa plus longue faim, vivres 241 ; forme d'avant : refusée)
  if (cause === 'finDatee' && !/mangeait|^Au temps écoulé|^À 0:00|^Azur a été à ta merci|il en faut 6/.test(nette(carte[0]))) faux.push([carte[0], 'perdue au temps, sans ce qui a manqué']);
  // et un seul geste ; une seule cause au plus, et une au moins quand elle est perdue au temps sans avoir été à ta merci (T3-3 ; formes d'avant : le but une fois, les 6 s ou sa merci, 195 c)
  if (perdue && gestes.length !== 1) faux.push([carte.at(-1), `perdue, ${gestes.length} gestes`]); if (manques.length > 1 || (cause === 'finDatee' && F.mercis.length === 0 && manques.length === 0)) faux.push([carte[0], `${manques.length} causes`]);
  return faux;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '221-230').split('-').map(Number), sur = process.argv.includes('--dire');
  for (const plan of lire('plans', 'attendre,attendre3,vivres,trancher,assaut').split(',')) for (let g = a; g <= b; g++) {
    const p = jouer(plan, g), F = p.faits;
    console.log(JSON.stringify({ plan, graine: g, etat: F.etat, cause: F.cause, tic: F.tic, carte: p.carte, fausses: juger(p), ...(sur ? { faits: { ...F, pas: F.pas.length, elle: 0, toi: 0, faim: suites(F.faim), suite: suites(F.suite) } } : null) }));
  }
}
