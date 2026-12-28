// Décision 204 du J3 (cahier, § 0.86) : la carte se lit-elle d'un coup d'œil ? Quatre plans de Premier contact (plans-contact.mjs) sont joués à l'écran ; à chaque
// seconde, la page est refaite sans navigateur, comme principal.js la fait (ressenti, carnet, rencontres, propositions, puces, toiles, HUD), à trois tailles, et chaque
// texte écrit sur la carte est relevé par genre, avec sa boîte. Le joueur est au repos : il ne survole rien et ne ferme aucune bulle.
//
//   nice -n 10 node tools/sondes/carte-204.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--tailles 1400x966,823x707,390x844] [--fin N] [--pas 10] [--json]
//   node tools/sondes/carte-204.mjs --reunir f.jsonl [g.jsonl …]     les parties de --json, réunies en un résumé
//   --signes : la carte en signes (T2b-4, décisions 206 et 208), comme la page la fait ; sans lui, les mots d'avant. Le reste d'un signe (ses sauts, ses bras, ses premières fois) : signes-204.mjs
//
// Un genre est une sorte de phrase, pas un module : « bras.attend » (« il attend du sucre »), « combat.soi » (« une cellule à toi tombe dans 3 pouls »)…
// Critère 204-1 (`textes`) : par image, les textes de la carte et ceux dont la boîte passe à moins de six cases d'une cellule de contact. La ligne du carnet, en bas du
// disque, se compte à part (`carnet`). Critère 204-2 (`couvert`) : la zone de contact est faite des cellules révélées des deux corps qui se touchent (8 voisines),
// chacune élargie d'une cellule ; sa part sous l'union des boîtes, échantillonnée à 3 × 3 points par cellule, aux images où il y a contact.
// Par genre : la part des images où il est là, les secondes de suite qu'il reste, ses signes, la part de la zone qu'il couvre, et `redit` : la part de ses images où un
// autre texte de l'écran (carte, carnet, bulle, panneaux) dit la même chose, ou le même temps (sujetsDe).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { journal, mondeDe } from '../../src/jeu/partie.js';
import { chargerEcran, TAILLES } from './bulles-190.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerCarnetActe1, avecAnnonces } from '../../src/interface/carnet.js';
import { avecAttente, ligneDuBas, bulleQuiReste } from '../../src/interface/ligne-bas.js';
import { EP_LIGNES, EP_LARGEUR, EP_NUMERO, EP_X, EP_Y, OR_LARGEUR, OR_ORDRE, TYPE_MORSURE, GENRES_INTENTION, JOUEUR, SO_LIGNES, VIDE } from '../../src/interface/lecteur-trame.js';

export const PLANS_204 = Object.freeze(['attendre3', 'vivres', 'trancher', 'assaut']), PRES = 6, TEXTES_MAX = 3, PRES_MAX = 1, COUVERT_MAX = 0.05;
const REPOS = Object.freeze({ jusquici: null }), PAR_CELLULE = 3;

/** Les cellules révélées des deux corps qui se touchent, dans `sortie` : ton corps et une rivale, à une des 8 voisines près. */
export function cellulesDeContact(vue, sortie = []) {
  const P = vue.proprio, W = vue.W, R = vue.revele, rivale = o => o > JOUEUR && o <= SO_LIGNES; sortie.length = 0;
  for (let i = 0; i < vue.N; i++) {
    const o = P[i], moi = o === JOUEUR; if ((!moi && !rivale(o)) || R[i] !== 1) continue;
    const x = i % W; let touche = false;
    for (let dy = -1; dy <= 1 && !touche; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * W + dx; if (x + dx < 0 || x + dx >= W || j < 0 || j >= vue.N || R[j] !== 1) continue; if (moi ? rivale(P[j]) : P[j] === JOUEUR) { touche = true; break; } }
    if (touche) sortie.push(i);
  }
  return sortie;
}
/** La zone de contact : ces cellules, élargies d'une cellule. */
export function zoneDeContact(vue, contacts) {
  const Z = new Set(), W = vue.W;
  for (const i of contacts) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = i % W + dx, j = i + dy * W + dx; if (x >= 0 && x < W && j >= 0 && j < vue.N) Z.add(j); }
  return Z;
}
/** Le genre d'un mot du ressenti : le module dit « tombe », « service » ou « usure » ; la sonde, la sorte de phrase. Un numéro seul est un chiffre, pas un texte. */
export function genreDe(genre, texte) {
  if (genre === 'tombe') return /toi s'use|à toi et|^Ta cellule/.test(texte) ? 'combat.soi' : 'combat.elle';
  if (genre !== 'service' && genre !== 'usure') return genre;
  if (/^\d+$/.test(texte)) return 'chiffre';
  return /attend|attente/.test(texte) ? 'bras.attend' : /plaie/.test(texte) ? 'bras.plaie' : /coupé de ton cœur/.test(texte) ? 'bras.coupe' : /barre|mur/.test(texte) ? 'bras.barre' : /bras s'use/.test(texte) ? 'bras.use' : /s'éteint|s'use/.test(texte) ? 'bras.eteint' : /ouvert|passage/i.test(texte) ? 'bras.relier' : /sur \d/.test(texte) ? 'bras.avance' : /abord/.test(texte) ? 'bras.dabord' : 'bras.autre';
}
/** Ce dont parle un texte : `sujets`, des mots clés ; `temps`, ses durées écrites (« 3 s », « 2 pouls »). */
export function sujetsDe(texte) {
  const t = texte.toLowerCase(), S = [];
  if (/attend du sucre|en attente|n'avance plus|manque de sucre/.test(t)) S.push('attente'); if (/abord/.test(t)) S.push('dabord');
  if (/coupe d'azur|azur coupe|te couper|va couper/.test(t)) S.push('coupe'); if (/tombe/.test(t)) S.push('tombe'); if (/reste d'azur|un reste|bras coupé d['’](?:azur|une rivale)|coupé de son cœur|coupé du cœur/.test(t)) S.push('reste');
  if (/manger ici|vient manger/.test(t)) S.push('mange'); if (/humeur/.test(t)) S.push('humeur'); if (/faim|affam/.test(t)) S.push('faim'); if (/s'use|usé/.test(t)) S.push('use'); if (/vide/.test(t)) S.push('vide');
  if (/cœur va|ton cœur (part|marche|avance)/.test(t)) S.push('marche'); if (/sur \d+/.test(t)) S.push('avance'); if (/mord/.test(t)) S.push('mord');
  return S;
}
const chaines = (o, L = [], fond = 0) => { if (typeof o === 'string') { if (/[a-zà-ÿ]{3}/i.test(o)) L.push(o); } else if (o !== null && typeof o === 'object' && fond < 5) for (const v of Object.values(o)) chaines(v, L, fond + 1); return L; };

/** L'écran de Premier contact, refait une trame après l'autre : `voir(vue)` à chaque trame ; à celles que `pas` retient, `rendre({ k, vue, textes, panneaux, zone, contacts, camera, d, m })` pour chaque taille. */
// (T2b-4) `signes` : la carte en signes ; elle est refaite tous les `serre` tics, une place se garde et s'attend d'une image à l'autre, et `suivre({ k, vue, signes, ressenti, premieres, ligne, bulle, scene })` est appelé à chacune
// (244) `etat` : ce que tient le joueur (« la Lame en main »), au repos sans lui ; le filet de son cœur s'y montre alors comme sur la page, le bout de chaque filet gardé (`garde`), et le trait proposé a son mot ; `ctx` : le contexte où la toile trace
export function ecranSansPage(M, { lieu = 'contact', tailles = TAILLES, pas = 10, rendre, signes = false, serre = 5, suivre = null, etat: tenu = null, garde = true, ctx: pinceau = null }) {
  const L = lireLieu(lieu), notions = [...L.notions, ...(L.aides ?? [])], ressenti = M.creerRessenti(), rencontres = M.creerRencontres({ lieu, notions }), propositions = M.creerPropositions({ notions }), lieuEcran = M.ecranDuLieu(L), b = L.murs.boiteRonde;
  const cl = creerCarnetActe1({ lieu }), cx = { notions }, carnet = avecAttente(avecAnnonces({ commencer: t => cl.avancer(t), trame: (v, t) => cl.trame(v, t, cx), avancer: t => cl.avancer(t), reprendre: t => cl.reprendre(t), ligne: () => cl.ligne(), fin() {} })), azur = M.creerSuiviAzur(), emergences = M.creerEmergences({ j2: true, capturer: () => null });
  const ETAT = tenu ?? REPOS, ctx = { etat: ETAT, rencontre: false, carte: false }; let commence = false;
  const E = tailles.map(([l, h]) => {
    const barre = M.casesBarre(notions), d = M.disposition(l, h, { j2: true, u1: l > h, portraitU1: l <= h, barre }), camera = M.creerCamera({ largeur: L.largeur, hauteur: L.hauteur, j2: true });
    M.redimensionner(camera, l, h, d.marges); M.poserBoite(camera, { cx: b.cx + 0.5, cy: b.cy + 0.5, rayon: b.rayon + 0.5 });
    const eviter = ['addition', 'alterne', 'tresor', 'objectif', 'menace', 'economie'].map(k => d.places[k]).filter(Boolean), coins = ['lentille', 'temps', 'plus', 'moins', 'pouls', 'lame', 'barre', 'carnetPage'].map(k => d.places[k]).filter(Boolean);
    return { d, camera, eviter, coins, toile: M.creerLentilles({ toile: { getContext: () => pinceau, width: 0, height: 0 }, densite: () => 1 }), bouts: [], sortie: {}, etiquettes: [], menaces: [], datees: [], flocons: [], placeLigne: { x: 0, y: 0, l: 0, h: 0, ligne: null, d: null }, m: null, coeur: { x: 0.5, y: 0.5, l: 0.5, h: 0.5 }, signes: signes ? M.creerSignes() : null };
  });
  const premieres = signes ? M.creerPremieres() : null, cede = b => b !== null && bulleQuiReste(carnet, b) === null;   // (215 d) comme la page
  return vue => {
    const t = vue.tic / 10; if (!commence) { commence = true; carnet.commencer?.(t); }
    M.suivreAzur(vue, azur); carnet.trame(vue, t, ETAT); emergences.trame(vue, t); ressenti.trame(vue); for (const a of ressenti.annonces()) carnet.annoncer(a, t); carnet.avancer(t);
    rencontres.trame(vue, t, ETAT, ressenti.modele.arrets); ctx.rencontre = rencontres.montree(); propositions.trame(vue, t, ctx); propositions.avancer(t, ctx); rencontres.avancer(t, propositions.proposition() !== null || cede(rencontres.bulle()));
    if (premieres !== null) { if (E[0].m !== null) premieres.trame(vue.tic, t, E[0].signes); premieres.avancer(t, rencontres.montree() || propositions.proposition() !== null || cede(premieres.bulle())); }
    const bulle = propositions.proposition() ?? bulleQuiReste(carnet, rencontres.bulle() ?? (premieres === null ? null : premieres.bulle())), ligne = ligneDuBas(carnet, bulle, t), actives = emergences.actives(vue, t, ligne, false);
    const image = vue.tic % pas === 0; if (!image && !(signes && vue.tic % serre === 0)) return;
    const contacts = cellulesDeContact(vue), zone = zoneDeContact(vue, contacts);
    E.forEach((e, k) => {
      const coeur = signes && M.ecarterDuCoeur !== undefined && M.ecarterDuCoeur(e.camera, vue, ETAT, ressenti.modele, azur.perdu.ou, e.d.e, e.coeur);   // (260 a, 4)
      const place = ligne && e.d.places.carnet ? M.placeLigneLibre(e.d, vue, e.camera, ressenti.modele.ruptures, null, ligne, e.placeLigne) : bulle !== null ? e.m?.bulle ?? e.d.places.carnet : null, eviterRessenti = [...(coeur ? [e.coeur] : []), ...e.eviter, ...e.coins, ...(place ? [place] : [])];
      const montre = tenu !== null && M.filetUtile(vue, tenu, M.filetAvecBulle(bulle)); e.bouts.length = 0; if (montre) { M.boutsDuFilet(e.bouts, vue, e.camera, e.d.e); if (garde) eviterRessenti.push(...e.bouts); }
      const trait = tenu === null ? null : propositions.trait(vue, tenu, e.camera.echelle), eviterRuban = trait === null ? [] : [...eviterRessenti, ...(signes ? e.signes.prises([]) : [])], eviterFilet = trait === null || !montre ? [] : M.prisesDuFilet([...eviterRuban], e.d.e);
      const avantTrace = s => {
        e.etiquettes = M.etiquettesScene(s, e.etiquettes, true); e.menaces = M.zonesMenace(s, e.menaces); e.flocons = s.flocons ?? e.flocons;
        e.m = M.modeleHud({ vue, etat: ETAT, ligne, temps: t, camera: e.camera, disposition: e.d, emergences: actives, etiquettes: e.etiquettes, menaces: e.menaces, notions, actes: L.actes, lieuEcran, bulle, sorts: ressenti.modele.sorts, gain: ressenti.modele.gain, arrets: ressenti.modele.arrets, suiviAzur: azur, flocons: e.flocons, placeLigne: place, seuilPoussee: M.seuilPoussee(L), datees: bulle === null ? [] : M.placesDatees(vue, e.camera, e.d.e, e.datees), signes: e.signes }, e.sortie);
        return e.m.emergences;
      };
      const s = e.toile.dessiner(vue, ETAT, e.camera, { trait, eviterRuban, eviterFilet, largeur: e.camera.largeurEcran, hauteur: e.camera.hauteurEcran, emergences: actives, echelle: e.d.e, u1: e.d.u1 === true, azur: lieuEcran !== null ? M.repereAzur(vue, azur, lieuEcran.azur) : null, coeurPerdu: azur.perdu.ou, ressenti: ressenti.modele, eviter: e.eviter, eviterRessenti, carnet: place, avantTrace, muets: signes ? e.signes.muets : null });
      if (signes) { e.signes.image(null, { vue, camera: e.camera, d: e.d, m: e.m, s, modele: ressenti.modele, mots: motsJ2(M, vue, e), bouts: garde ? e.bouts : [], vuAu: azur.perdu.au }); suivre?.({ k, vue, signes: e.signes, ressenti: ressenti.modele, premieres, camera: e.camera, d: e.d, ligne, bulle, noms: e.m.emergences, actives, contacts, scene: s, bouts: e.bouts, trait }); if (!image) return; }
      rendre({ k, vue, pose: e.signes === null ? null : e.signes.pose, textes: textesDeCarte(M, vue, s, e), panneaux: chaines([e.m.bandeau, e.m.menace, e.m.etatCorps, e.m.refus]), zone, contacts, camera: e.camera, d: e.d, m: e.m, s, ressenti: ressenti.modele, bouts: e.bouts, trait });
    });
  };
}
/** Les mots de l'écran du J2 à cette image, boîtes centrées : ce qu'une rivale annonce, une Poussée, un scalpel ; en signes, ceux que ses signes ne disent pas (ecran-j2.js, etiquette). */
function motsJ2(M, vue, e) {
  const L = [], B = M.boitesAnnonces(vue, e.camera, e.d.e, M.largeurTexte, M.soucheDe, []), C = M.couchesJ2(vue, REPOS, e.camera, { solidite: 0, echelle: e.d.e }), muets = e.signes === null ? null : e.signes.muets; let n = 0;
  const poser = (genre, texte, b) => { L.push({ genre, texte, x: b.x, y: b.y, l: b.l, h: b.h }); };
  for (const o of C.epinglesRivales) {
    if (!o.texte) continue; const b = B[n++]; if (muets !== null && muets.has(o.genre) && ((o.genre !== 'sort' && o.genre !== 'morsure') || o.cible === JOUEUR)) continue;
    poser(/manger/.test(o.texte) ? 'intention.mange' : `intention.${/coupe/i.test(o.texte) ? 'coupe' : /pouss/i.test(o.texte) ? 'poussee' : /mors|mord/i.test(o.texte) ? 'morsure' : 'autre'}`, o.texte, b);
  }
  for (const o of C.poussees) { const b = B[n++]; if (muets === null || !muets.has('poussee')) poser('poussee', o.texte, b); }
  for (const m of C.menaces) poser('scalpel', m.etiquette, m.plaque);
  return L;
}
/** Les textes écrits sur la carte à cette image : `{ genre, texte, x, y, l, h }`, coin haut gauche ; `horsCarte` : la ligne du carnet. */
export function textesDeCarte(M, vue, s, e) {
  const L = [], c = (genre, texte, o) => { if (texte) L.push({ genre, texte: texte.replace(/\u00a0/g, ' '), x: o.x - o.l / 2, y: o.y - o.h / 2, l: o.l, h: o.h }); };
  for (const m of s.menaces ?? []) c('menace', m.etiquette, m.plaque);
  if (s.objectif && s.objectif.etiquette && !s.objectif.etiquette.cachee) c('objectif', s.objectif.texte, s.objectif.etiquette);
  if (s.fleche && s.fleche.texte !== '') c('coeur', s.fleche.texte, s.fleche);
  if (s.azur && s.azur.muette !== true && !s.azur.etiquette.cachee) c('azur', s.azur.texte, s.azur.etiquette);
  if (s.ressenti) for (const q of s.ressenti.etiquettes) c(genreDe(q.genre, q.texte), q.texte, q);
  for (const v of s.vides ?? []) c('vide', v.texte, v);
  for (const q of motsJ2(M, vue, e)) c(q.genre, q.texte, q);
  const m = e.m; if (m.bulle) L.push({ genre: 'bulle', texte: m.bulle.texte ?? '', x: m.bulle.x, y: m.bulle.y, l: m.bulle.l, h: m.bulle.h, ...(m.bulle.y + m.bulle.h > e.d.places.carnet.y ? { horsCarte: true } : {}) });   // (208 b 4) à la ligne du bas, elle n'est plus sur la carte
  for (const q of m.emergences) L.push({ genre: 'puce', texte: q.nom, x: q.boite.x, y: q.boite.y, l: q.boite.l, h: q.boite.h });
  if (m.carnet) { const w = Math.min(m.carnet.place.l, M.largeurTexte(m.carnet.texte) * e.d.e); L.push({ genre: 'carnet', texte: m.carnet.texte, x: m.carnet.place.x + (m.carnet.place.l - w) / 2, y: m.carnet.place.y, l: w, h: m.carnet.place.h, horsCarte: true }); }
  if (e.signes !== null) for (const q of e.signes.pose) if (q.texte !== null) c(`signe.${q.genre}`, q.texte, q);
  return L;
}
/** La part de la zone sous l'union des boîtes `T`, et sous chacune. */
export function partCouverte(vue, zone, camera, T, versEcranDans) {
  const p = { x: 0, y: 0 }, seules = T.map(() => 0); let vus = 0, sous = 0;
  for (const i of zone) {
    const x = i % vue.W, y = (i - x) / vue.W; versEcranDans(camera, x, y, p); const X = p.x, Y = p.y, c = camera.echelle; if (T.every(q => q.x > X + c || q.x + q.l < X || q.y > Y + c || q.y + q.h < Y)) { vus += PAR_CELLULE ** 2; continue; }
    for (let a = 0; a < PAR_CELLULE; a++) for (let b = 0; b < PAR_CELLULE; b++) { const u = X + (a + 0.5) * c / PAR_CELLULE, v = Y + (b + 0.5) * c / PAR_CELLULE; let dedans = false; vus++; T.forEach((q, k) => { if (u >= q.x && u < q.x + q.l && v >= q.y && v < q.y + q.h) { seules[k]++; dedans = true; } }); if (dedans) sous++; }
  }
  return { part: vus > 0 ? sous / vus : 0, seules: seules.map(n => (vus > 0 ? n / vus : 0)) };
}
/** La boîte `q` passe-t-elle à moins de `n` cases d'une cellule de contact ? */
export function presDuContact(vue, contacts, camera, q, versEcranDans, n = PRES) {
  const p = { x: 0, y: 0 }, c = camera.echelle, r = n * c;
  for (const i of contacts) { const x = i % vue.W; versEcranDans(camera, 2 * x + 1, 2 * ((i - x) / vue.W) + 1, p, 0.5); const dx = Math.max(0, q.x - p.x, p.x - q.x - q.l), dy = Math.max(0, q.y - p.y, p.y - q.y - q.h); if (dx * dx + dy * dy < r * r) return true; }
  return false;
}

const quantile = (H, n, q) => { let k = 0; for (const [v, c] of [...H].sort((a, b) => a[0] - b[0])) { k += c; if (k >= q * n) return v; } return 0; };
const plus = (o, k, n = 1) => { o[k] = (o[k] ?? 0) + n; };
/** Une partie du plan `plan` : par taille, les comptes ; et ses instants les plus chargés, à la première taille. */
export function mesurerCarte(M, plan, graine, { tailles = TAILLES, fin = null, pas = 10, signes: enSignes = false, suivre = null, chaque = null } = {}) {
  const bilans = tailles.map(t => ({ plan, graine, taille: t.join('x'), images: 0, contact: 0, n: {}, pres: {}, nSansVide: {}, presSansVide: {}, signes: {}, couvert: {}, carnet: 0, genres: {}, melee: { images: 0, textes: {}, marques: {}, bras: {}, genres: {} } })), suites = tailles.map(() => ({})), instants = []; let P = null;
  const fermer = (g, n) => { plus(g.suites, n); };
  const voir = ecranSansPage(M, { tailles, pas, signes: enSignes, suivre: suivre === null ? null : o => suivre({ ...o, monde: () => mondeDe(P) }), rendre({ k, vue, pose, textes, panneaux, zone, contacts, camera }) {
    const B = bilans[k], T = textes.filter(q => !q.horsCarte && q.genre !== 'chiffre'), ligne = textes.find(q => q.horsCarte) ?? null; B.images++; if (ligne) B.carnet++;
    const C = partCouverte(vue, zone, camera, T, M.versEcranDans), pres = T.map(q => contacts.length > 0 && presDuContact(vue, contacts, camera, q, M.versEcranDans)), nPres = pres.filter(Boolean).length, signes = T.reduce((a, q) => a + q.texte.length, 0);
    // (228 b) « vide » est revenu : le compte des trois textes se lit aussi sans lui
    plus(B.n, T.length); plus(B.nSansVide, T.filter(q => q.genre !== 'vide').length); plus(B.signes, signes); if (contacts.length > 0) { B.contact++; plus(B.pres, nPres); plus(B.presSansVide, T.filter((q, r) => q.genre !== 'vide' && pres[r]).length); plus(B.couvert, Math.round(100 * C.part)); }
    // (241 a) en mêlée, une flèche de combat à l'écran : les textes de la carte, les marques sans mot (les flèches à part), et ce qui parle de tes bras, mot ou image
    if (pose !== null && pose.some(o => o.genre === 'combat')) { const m = B.melee, I = pose.filter(o => o.genre !== 'combat' && o.texte === null); m.images++; plus(m.textes, T.length); plus(m.marques, I.length); plus(m.bras, pose.filter(o => o.genre === 'bras').length); for (const q of T) plus(m.genres, q.genre); for (const o of I) plus(m.genres, `image.${o.genre}`); }
    const vus = new Set();
    T.forEach((q, r) => {
      const g = B.genres[q.genre] ??= { images: 0, textes: 0, signes: 0, pres: 0, part: 0, pire: 0, redit: 0, reditOu: {}, suites: {}, mots: {} }; g.textes++; g.signes += q.texte.length; g.part += C.seules[r]; g.pire = Math.max(g.pire, Math.round(100 * C.seules[r])); if (pres[r]) g.pres++;
      const S = sujetsDe(q.texte), ailleurs = [...textes.filter(o => o !== q).map(o => [o.genre, o.texte]), ...panneaux.map(o => ['panneau', o])].filter(([, o]) => sujetsDe(o).some(x => S.includes(x))); if (ailleurs.length > 0) { g.redit++; for (const o of new Set(ailleurs.map(a => a[0]))) plus(g.reditOu, o); }
      const mot = q.texte.replace(/\d+/g, 'N'); if (Object.keys(g.mots).length < 40 || g.mots[mot]) plus(g.mots, mot);
      if (!vus.has(q.genre)) { vus.add(q.genre); g.images++; }
    });
    const Su = suites[k]; for (const g of vus) plus(Su, g); for (const g of Object.keys(Su)) if (!vus.has(g)) { fermer(B.genres[g], Su[g]); delete Su[g]; }
    if (k === 0) {
      const E = vue.epingles, morsures = []; let coupe = -1;
      for (let r = 0; r < EP_LIGNES; r++) { const e = r * EP_LARGEUR; if (E[e + EP_NUMERO] !== VIDE && vue.ordres[r * OR_LARGEUR + OR_ORDRE] === TYPE_MORSURE) morsures.push([E[e + EP_X], E[e + EP_Y]]); }
      const R = { n: 0, lignes: [] }; M.epinglesRivales(vue, R); for (let r = 0; r < R.n; r++) if (R.lignes[r].genre === GENRES_INTENTION.coupeEtrangere && R.lignes[r].decompte >= 0) coupe = R.lignes[r].decompte;
      const X = contacts.map(i => i % vue.W), Y = contacts.map(i => Math.floor(i / vue.W));
      instants.push({ tic: vue.tic, n: T.length, pres: nPres, signes, part: Math.round(100 * C.part), contacts: contacts.length, boite: contacts.length ? [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] : null, coupe, morsures, genres: T.map(q => q.genre).sort().join(' ') });
    }
  } });
  const p = partieEcranJ2('contact', graine, { duree: fin, decider: joueurDePlan(plan), suivre: q => { P = q; }, voir: chaque === null ? voir : v => { chaque(v); voir(v); } });
  bilans.forEach((B, k) => { for (const g of Object.keys(suites[k])) fermer(B.genres[g], suites[k][g]); });
  return { bilans, instants, issue: p.issue, ordres: () => journal(P) };
}
/** Les bilans réunis, par taille : les critères 204-1 et 204-2, puis chaque genre, du plus couvrant au moins. */
export function resumer(L) {
  const T = {}; const joindre = (a, b) => { for (const k in b) a[k] = (a[k] ?? 0) + b[k]; }, H = o => Object.entries(o).map(([v, c]) => [Number(v), c]);
  for (const b of L) {
    const r = T[b.taille] ??= { parties: 0, images: 0, contact: 0, carnet: 0, n: {}, pres: {}, nSansVide: {}, presSansVide: {}, signes: {}, couvert: {}, genres: {} }; r.parties++; r.images += b.images; r.contact += b.contact; r.carnet += b.carnet; for (const k of ['n', 'pres', 'nSansVide', 'presSansVide', 'signes', 'couvert']) joindre(r[k], b[k] ?? {});
    for (const [k, g] of Object.entries(b.genres)) { const q = r.genres[k] ??= { images: 0, textes: 0, signes: 0, pres: 0, part: 0, pire: 0, redit: 0, reditOu: {}, suites: {}, mots: {} }; for (const c of ['images', 'textes', 'signes', 'pres', 'part', 'redit']) q[c] += g[c]; q.pire = Math.max(q.pire, g.pire); for (const c of ['reditOu', 'suites', 'mots']) joindre(q[c], g[c]); }
  }
  const pc = (a, b) => (b > 0 ? Math.round(1000 * a / b) / 10 : null), som = (h, f) => H(h).reduce((a, [v, c]) => a + (f(v) ? c : 0), 0);
  return Object.entries(T).map(([taille, r]) => {
    const total = Object.values(r.genres).reduce((a, g) => a + g.part, 0);
    return { taille, parties: r.parties, images: r.images, contact: r.contact, carnet: pc(r.carnet, r.images),
      '204-1': { tenu: pc(som(r.n, v => v <= TEXTES_MAX), r.images), sansVide: pc(som(r.nSansVide, v => v <= TEXTES_MAX), r.images), presSansVide: pc(som(r.presSansVide, v => v <= PRES_MAX), r.contact), mediane: quantile(H(r.n), r.images, 0.5), p95: quantile(H(r.n), r.images, 0.95), pire: Math.max(...H(r.n).map(q => q[0])), presTenu: pc(som(r.pres, v => v <= PRES_MAX), r.contact), presMediane: quantile(H(r.pres), r.contact, 0.5), presP95: quantile(H(r.pres), r.contact, 0.95), presPire: Math.max(0, ...H(r.pres).map(q => q[0])), signesMediane: quantile(H(r.signes), r.images, 0.5), signesP95: quantile(H(r.signes), r.images, 0.95) },
      '204-2': { mediane: quantile(H(r.couvert), r.contact, 0.5), sous5: pc(som(r.couvert, v => v < 100 * COUVERT_MAX), r.contact), p95: quantile(H(r.couvert), r.contact, 0.95), pire: Math.max(0, ...H(r.couvert).map(q => q[0])) },
      genres: Object.entries(r.genres).sort((a, b) => b[1].part - a[1].part).map(([genre, g]) => { const S = H(g.suites), nS = S.reduce((a, [, c]) => a + c, 0); return { genre, images: pc(g.images, r.images), duree: quantile(S, nS, 0.5), dureeP95: quantile(S, nS, 0.95), signes: Math.round(g.signes / g.textes), pres: pc(g.pres, g.textes), couvre: pc(g.part, total), pire: g.pire, redit: pc(g.redit, g.textes), ou: Object.entries(g.reditOu).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} ${Math.round(100 * n / g.textes)}`).join(', '), mots: Object.entries(g.mots).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m, n]) => `${m} (${n})`) }; }) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir');
  if (r >= 0) { const L = args.slice(r + 1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(l => l.startsWith('{"plan"')).map(l => JSON.parse(l))); console.log(JSON.stringify(resumer(L), null, 1)); process.exit(0); }
  const [a, b = a] = opt('graines', '1-10').split('-').map(Number), tailles = opt('tailles', TAILLES.map(t => t.join('x')).join(',')).split(',').map(t => t.split('x').map(Number)), json = args.includes('--json'), M = await chargerEcran204(), L = [];
  for (const plan of opt('plans', PLANS_204.join(',')).split(',')) for (let g = a; g <= b; g++) {
    const q = mesurerCarte(M, plan, g, { tailles, fin: opt('fin', null) === null ? null : Number(opt('fin')), pas: Number(opt('pas', 10)), signes: args.includes('--signes') }); L.push(...q.bilans);
    if (json) { for (const c of q.bilans) console.log(JSON.stringify(c)); console.log(JSON.stringify({ instants: choisirInstants(q.instants), plan, graine: g, issue: q.issue.etat, tic: q.issue.tic })); } else console.error(plan, g, q.issue.etat, q.issue.tic);
  }
  if (!json) console.log(JSON.stringify(resumer(L), null, 1));
}
/** Les modules de l'écran (bulles-190.mjs), la caméra et la page. */
export async function chargerEcran204() { return Object.assign(await chargerEcran(), await import('../../src/interface/lentilles.js'), await import('../../src/interface/signes.js'), await import('../../src/interface/premieres.js'), await import('../../src/interface/filet-coeur.js')); }
/** D'une partie, les images qui comptent pour les maquettes : les plus écrites près d'un contact, les plus longs fronts, une coupe pendant une Morsure, un bras qui attend loin de tout. */
export function choisirInstants(I, n = 3) {
  const tete = (f, v) => { const L = []; for (const i of I.filter(f).sort((a, b) => v(b) - v(a))) { if (L.length >= n) break; if (L.every(o => Math.abs(o.tic - i.tic) > 300)) L.push(i); } return L; }, porte = i => i.boite !== null && i.boite[2] >= 74 && i.boite[0] <= 88;
  return { porte: tete(porte, i => 100 * i.pres + i.part), front: tete(i => i.contacts >= 12, i => i.contacts + 10 * i.pres), coupe: tete(i => i.coupe >= 0 && i.morsures.length > 0, i => 100 * i.pres + i.part), faim: tete(i => /bras\.attend/.test(i.genres) && i.pres < i.n, i => i.n - i.pres) };
}
