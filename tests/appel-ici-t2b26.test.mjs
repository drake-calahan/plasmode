// Lot T2b-26 (docs/v2/s1/lot-t2b-20.md, § 17 ; décision 271 du cahier du J3, § 0.153) : [Appel ici] fait ce qu'aurait fait le doigt sur le sol nu, au même endroit, dans le même lieu.
// - à l'Éveil aussi, une fiche ouverte par un doigt posé sur le sol porte [Appel ici]. C'est le premier lieu : 51 Appels perdus sur 51 à moins de 4 px du corps. Le § 5.6 du cahier du J1 (« Aucun bouton » à la fiche du
//   cœur et à celle d'une structure) reçoit cette exception écrite : « sauf ouverte par un doigt posé sur le sol : [Appel ici] ». Une fiche ouverte sur le corps reste celle du J1.
// - sans Appel libre, partout, le bouton reste actif et ouvre « Remplacer quelle épingle ? », comme le sol nu. Forme d'avant (T2b-25) : il était grisé.
// - il n'est grisé que là où le sol nu refuse : tous tes Appels en train de partir, ou une case que la règle refuse. La fiche dit alors pourquoi, avec les mots du sol nu.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b26.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { refusPrevu } from '../src/jeu/fantome.js';
import { gisementDe, corpsTient } from '../src/interface/vue-ecran.js';
import { creerScripteLieu, lireLieu } from '../tools/automates/scriptes.mjs';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { ordresDans } from '../src/interface/trace-ordres.js';
import * as F from '../src/interface/lecteur-trame.js';
import { banc as bancNu, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { causeBouton } from '../src/interface/textes/ressenti.js';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerDocument, chercher, role, visible } from './aides/dom.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const TAILLES = [[1400, 966, 'souris'], [390, 844, 'doigt'], [360, 740, 'doigt'], [412, 915, 'doigt']], DOIGTS = TAILLES.slice(1);
const BRAS = segment(55, 52, 80, 52), F0 = { numero: 0, x: 81, y: 52, reste: 200, resteInitial: 200 };
const ARTERE = { numero: 7, t: 'tronc', x: 61, y: 52, cellules: segment(57, 52, 66, 52) };
const scene = (plus = {}) => ({ corps: [...goutte(52, 52), ...BRAS], etrangers: [], epingles: [], gisements: [F0], structures: [ARTERE], ...plus });
/** Le contrôle et son panneau : `notions` null, l'Éveil, la table du J1. */
function banc([largeur, hauteur, genre], plus = {}, notions = null, autres = {}) {
  const b = bancNu({ largeur, hauteur, genre, notions, monde: scene(plus), ...autres }), o = notions === null ? { j2: false } : { j2: true, u1: true };
  b.feuille = () => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(largeur, hauteur, o), ...(notions === null ? null : { notions }) }).feuille;
  b.boutons = () => { const f = b.feuille(); return (f.decisions ?? (f.decision ? [f.decision] : [])).map(d => (d.inactif ? `${d.nom} gris` : d.nom)); };
  b.marque = () => ordresDans({}, b.vue, b.etat(), b.camera, t => 7 * String(t).length).ici ?? null;
  return b;
}
const estLa = (b, c, m) => { const q = b.ecran(c), g = b.marque(); assert.ok(g !== null, `${m} : la carte marque l'endroit`); assert.ok(Math.hypot(g.x - q.x, g.y - q.y) <= 1, m); };
const sousLui = (b, [x, y], px) => [x, Math.floor(y + 1 + px / b.camera.echelle)];
const APPEL = ([x, y], typeAppel = 'etendue') => ({ type: 'appeler', x, y, typeAppel });
const MINCE = { corps: [...segment(50, 52, 80, 52)], structures: [] }, EP = [{ numero: 3, x: 30, y: 30, t0: 100 }];

test('T2b-26 : à l\'Éveil, le sol à côté d\'une forme ou de ton cœur ouvre sa fiche avec [Appel ici] ; l\'endroit est marqué, rien n\'est parti ; un toucher de plus l\'envoie là', () => {
  // (l'aimant d'une forme, au J1 : une cellule et demie ; celui du cœur, quatorze pixels)
  for (const t of DOIGTS) for (const [de, plus, genre, ecarts] of [[[61, 52], {}, 'structure', [0, 3]], [[52, 52], MINCE, 'coeur', [0, 3, 6, 11]]]) for (const px of ecarts) {
    const b = banc(t, plus), c = sousLui(b, de, px), m = `${t[0]}, ${genre}, ${px} px`; b.clic(c); assert.equal(resume(b), `feuille ${genre}`, m); assert.deepEqual(b.soumis, [], m);
    assert.deepEqual(b.boutons(), ['appel'], m); assert.equal(net(b.feuille().decisions[0].texte), 'Appel ici', m); estLa(b, c, m);
    assert.equal(b.ctl.bouton('appel'), true, m); assert.deepEqual([b.soumis, resume(b)], [[APPEL(c)], 'repos'], m); assert.equal(b.marque(), null, m);
  }
  // un flocon à l'aimant prend l'Appel, et le bouton le dit
  for (const t of DOIGTS) { const b = banc(t, { gisements: [F0, { numero: 1, x: 62, y: 57, reste: 200, resteInitial: 200, rayon: 1 }] }); b.clic([61, 54]); assert.equal(resume(b), 'feuille structure', t[0]); assert.deepEqual(b.boutons(), ['appelFlocon'], t[0]); const { x, y } = b.etat().feuille.sol.cible; assert.ok(b.ctl.bouton('appelFlocon')); assert.deepEqual(b.soumis, [APPEL([x, y], 'gisement')], t[0]); }
});

test('T2b-26 : à l\'Éveil, une fiche ouverte sur ton corps reste celle du J1, sans bouton ; une épingle garde [Lever] seul, et à côté d\'elle, sur le sol, [Appel ici] passe devant lui', () => {
  for (const t of TAILLES) for (const [c, genre] of [[[61, 52], 'structure'], [[52, 52], 'coeur']]) {
    const b = banc(t); b.clic(c); const m = `${t[0]}, ${genre}`; assert.equal(resume(b), `feuille ${genre}`, m); assert.deepEqual([b.boutons(), b.feuille().decision, b.marque()], [[], null, null], m);
    for (const nom of ['appel', 'appelFlocon']) assert.equal(b.ctl.bouton(nom), false, m); assert.deepEqual([b.soumis, resume(b)], [[], `feuille ${genre}`], m);
  }
  for (const t of DOIGTS) for (const [dy, noms] of [[0, ['lever']], [13, ['appel', 'lever']]]) for (const nom of noms) {
    const b = banc(t, { epingles: EP }), q = b.ecran([30, 30]), m = `${t[0]}, ${dy} px, ${nom}`; b.clicEn({ x: q.x, y: q.y + dy }); assert.equal(resume(b), 'feuille epingle', m); assert.deepEqual(b.boutons(), noms, m);
    assert.equal(b.ctl.bouton(nom), true, m); assert.deepEqual([b.soumis.map(c => c.type), resume(b)], [[nom === 'lever' ? 'rappeler' : 'appeler'], 'repos'], m);
  }
});

test('T2b-26 : sans Appel libre, à l\'Éveil comme ailleurs, [Appel ici] reste actif et ouvre « Remplacer quelle épingle ? » ; l\'épingle touchée part là', () => {
  for (const notions of [null, TOUT]) for (const t of DOIGTS) for (const [c, plus, genre] of [[[61, 54], {}, 'structure'], [[52, 54], MINCE, 'coeur'], ...(notions === null ? [] : [[[72, 53], {}, 'branche']])]) {
    const b = banc(t, { ...plus, epingles: EP, jetons: { libres: 0 } }, notions), m = `${notions === null ? 'Éveil' : 'ailleurs'}, ${t[0]}, ${genre}`; b.clic(c); assert.equal(resume(b), `feuille ${genre}`, m); assert.equal(b.boutons()[0], 'appel', m); assert.doesNotMatch(net(b.feuille().pourquoi.join(' ')), /aucun Appel libre/i, m); estLa(b, c, m);
    assert.equal(b.ctl.bouton('appel'), true, m); assert.deepEqual([b.soumis, resume(b)], [[], 'question'], m); assert.deepEqual([b.etat().question.x, b.etat().question.y], c, m);
    assert.equal(b.ctl.bouton('remplacer', 3), true, m); assert.equal(b.soumis.length, 1, m); assert.deepEqual([b.soumis[0].type, b.soumis[0].epingle, b.soumis[0].x, b.soumis[0].y], ['remplacer', 3, ...c], m);
  }
});

test('T2b-26 : tous tes Appels en train de partir, le bouton est grisé et dit pourquoi, avec les mots du sol nu ; le presser garde la fiche', () => {
  for (const notions of [null, TOUT]) for (const t of DOIGTS) {
    // la seule épingle vient d'être levée, et l'Appel qu'elle rend est déjà pris par un autre, noté (157 h) : plus rien à remplacer
    const prets = () => { const b = banc(t, { epingles: EP, jetons: { libres: 0 } }, notions); b.clic([30, 30]); if (resume(b) === 'loupe') assert.fail('loupe'); assert.ok(b.ctl.bouton('lever')); b.clic([40, 84]); assert.equal(b.etat().message?.cle, 'appelDu'); b.soumis.length = 0; return b; };
    const nu = prets(); nu.clic([30, 74]); assert.deepEqual([nu.soumis, resume(nu)], [[], 'repos'], t[0]); const dit = net(nu.ligne()); assert.match(dit, /^Aucun Appel libre/); conforme(dit); assert.doesNotMatch(dit, /mords/, 'un Appel n\'est pas une Morsure');
    const b = prets(); b.clic([61, 54]); assert.equal(resume(b), 'feuille structure', t[0]); assert.equal(b.boutons()[0], 'appel gris', t[0]); const cause = net(b.feuille().pourquoi[0]); conforme(cause); assert.equal(cause, net(causeBouton('Appel ici', dit)), t[0]);
    b.ctl.bouton('appel'); assert.deepEqual([b.soumis, resume(b), net(b.ligne())], [[], 'feuille structure', dit], t[0]);
  }
});

test('T2b-26 : [Appel au flocon] d\'un flocon qu\'une épingle appelle déjà ouvre cette épingle, comme le sol nu', () => {
  for (const notions of [null, TOUT]) for (const t of DOIGTS) {
    const plus = { gisements: [F0, { numero: 1, x: 62, y: 44, reste: 200, resteInitial: 200, rayon: 4 }], epingles: [{ numero: 3, x: 62, y: 41, t0: 100, type: F.TYPES_EPINGLE.gisement }] }, m = `${notions === null ? 'Éveil' : 'ailleurs'}, ${t[0]}`;
    const b = banc(t, plus, notions); b.clic([61, 51]); assert.equal(resume(b), 'feuille structure', m); assert.equal(b.boutons()[0], 'appelFlocon', m); assert.ok(b.ctl.bouton('appelFlocon'), m); assert.deepEqual([b.soumis, resume(b), b.etat().feuille.numero], [[], 'feuille epingle', 3], m);
    const nu = banc(t, { ...plus, structures: [], corps: goutte(52, 52) }, notions); nu.clic([61, 51]); assert.deepEqual([nu.soumis, resume(nu)], [[], 'feuille epingle'], `${m}, le sol nu`);
  }
});

test('T2b-26 : ce que la règle refuse se relit une fois par seconde de jeu, et dès qu\'un Appel se libère ; pas à chaque image', () => {
  const LA = { raison: F.RAISONS.dejaLa, detail: 0 }, AUCUN = { raison: F.RAISONS.aucunJeton, detail: 0 };
  for (const notions of [null, TOUT]) {
    const vus = []; let reponse = null; const monde = { epingles: EP, jetons: { libres: 1 } }, b = banc(DOIGTS[0], monde, notions, { juger: (c, sans) => { vus.push([c.type, c.x, c.y, sans]); return reponse; } }), gris = () => b.boutons()[0] === 'appel gris', dit = () => net(b.feuille().pourquoi[0]);
    b.trame({}, null, 100 - (b.vue.tic % 10)); b.clic([61, 54]); assert.equal(resume(b), 'feuille structure'); vus.length = 0; b.trame({}, null, 10); for (let k = 0; k < 20; k++) b.boutons(); assert.deepEqual(vus, [['appeler', 61, 54, null]], 'vingt images, une lecture');
    reponse = LA; b.trame({}, null, 3); assert.ok(!gris(), 'pas encore'); b.trame({}, null, 7); assert.ok(gris(), 'une seconde après'); conforme(dit()); assert.match(dit(), /^Appel ici : ton corps y est déjà/);
    // la fiche se tient à jour toute seule, à l'image gardée de la page aussi
    const o = { vue: b.vue, camera: b.camera, disposition: disposition(390, 844, notions === null ? { j2: false } : { j2: true, u1: true }), ...(notions === null ? null : { notions }) }, premier = () => { const f = modeleHud({ ...o, vue: b.vue, etat: b.etat() }, garde).feuille; return (f.decisions ?? [f.decision])[0].inactif === true; }, garde = modeleHud({ ...o, etat: b.etat() }); assert.ok(premier());
    reponse = null; b.trame({}, null, 10); assert.ok(!premier(), 'le corps est parti de là');
    // sans Appel libre, « aucun Appel » de la règle ne grise rien : le doigt sur le sol nu demanderait quelle épingle remplacer ; les autres refus, si
    reponse = AUCUN; b.trame({ jetons: { libres: 0 } }, null, 1); assert.ok(!gris()); reponse = LA; b.trame({ jetons: { libres: 0 } }, null, 10); assert.ok(gris()); b.trame({ jetons: { libres: 1 } }, null, 1); assert.ok(gris()); reponse = null; b.trame({ jetons: { libres: 0 } }, null, 1); assert.ok(!gris(), 'un Appel de plus ou de moins : relu aussitôt');
  }
});

test('T2b-26 : à l\'Éveil, la page montre chaque bouton une seule fois, [Appel ici] d\'abord, et chacun répond ; sur l\'épingle même, le [Lever] du J1 seul', () => {
  for (const t of DOIGTS) for (const [dy, noms] of [[0, ['Lever']], [13, ['Appel ici', 'Lever']]]) {
    const b = banc(t, { epingles: EP }), document = creerDocument(), presses = [], controle = { bouton: (...a) => { presses.push(a[0]); return true; }, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), q = b.ecran([30, 30]), m = `${t[0]}, ${dy} px`;
    hud.disposer(t[0], t[1], { j2: false }); b.clicEn({ x: q.x, y: q.y + dy }); assert.equal(resume(b), 'feuille epingle', m); const montrer = () => { const etat = b.etat(), M = modeleHud({ vue: b.vue, etat, camera: b.camera, disposition: disposition(t[0], t[1], { j2: false }) }); hud.image(M); ecran.image(M, b.vue, b.camera, etat, {}); }; montrer();
    const vus = chercher(role(document.body, 'feuille'), e => e.tagName === 'BUTTON' && visible(e) && /^(Appel|Lever)/.test(net(e.textContent))); assert.deepEqual(vus.map(e => net(e.textContent)), noms, m);
    for (const e of vus) e.declencher('click'); assert.deepEqual(presses, noms.map(n => (n === 'Lever' ? 'lever' : 'appel')), m);
    b.ctl.bouton('fermer'); montrer(); assert.equal(chercher(document.body, e => e.tagName === 'BUTTON' && visible(e) && noms.includes(net(e.textContent))).length, 0, `${m} : fermée`);
  }
});

const LIEUX = ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin'];
/** Une vraie partie du lieu `nom`, jouée `tics` tics par son joueur scripté, et une main au doigt, à 390 × 844, comme la page les branche. */
function page(nom, tics, graine = 4601) {
  const L = lireLieu(nom), P = creerPartie(L, { graine }), joueur = creerScripteLieu(nom), lecteur = F.creerLecteur(), b = { L, vue: null, juger: (c, sans = null) => refusPrevu(P, c, sans), soumettre: c => soumettreJoueur(P, c) }; let prise = null;
  b.jouer = n => { for (let k = 0; k < n; k++) avancerPartie(P, 1); const q = prendreTrame(P); assert.ok(q !== null, nom); if (prise !== null) rendreTrame(P, prise.buffer); prise = q; b.vue = lecteur.lire(q.buffer); };
  for (let k = 1; k < tics; k++) { avancerPartie(P, 1); joueur.apres(P, []); } b.jouer(1);
  b.main = vue => {
    const camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: nom !== 'eveil' }); redimensionner(camera, 390, 844, disposition(390, 844, { j2: nom !== 'eveil' }).marges); const B = L.murs.boiteRonde; poserBoite(camera, { cx: B.cx, cy: B.cy, rayon: B.rayon });
    const soumis = [], notions = nom === 'eveil' ? null : [...L.notions, ...(L.aides ?? [])]; let t = 1000;
    const ctl = creerControle({ camera, notions, actes: L.actes, seuilPoussee: L.tresorMinJoueur, appelDroit: L.appelDroit === 1, coeurFixe: L.coeurFixe === 1, coeurCourt: L.coeurCourt === 1, soumettre: c => soumis.push(c), juger: b.juger }); ctl.trame(vue);
    return { ctl, camera, soumis, notions, toucher([x, y]) { const q = versEcran(camera, x + 0.5, y + 0.5); for (const phase of ['bas', 'haut']) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'doigt', bouton: 0 }); t += 40; ctl.image(t, 0.04); } },
      feuille: () => modeleHud({ vue, etat: ctl.etat(), camera, disposition: disposition(390, 844, { j2: nom !== 'eveil', u1: nom !== 'eveil' }), ...(notions === null ? null : { notions }) }).feuille,
      /** Ce que le toucher a donné : une commande, la question et sa cible, la fiche d'une épingle, un refus ou un message. */
      sort() { const e = ctl.etat(); return JSON.stringify({ soumis, question: e.question ? [e.question.x, e.question.y, e.question.typeAppel] : null, epingle: e.feuille?.genre === 'epingle' ? e.feuille.numero : null, refus: e.refus ? [e.refus.commande, e.refus.raison] : null, dit: e.message?.cle ?? null }); } };
  };
  return b;
}
/** La même image, sans ce qui prend le doigt autour de la case visée : le sol nu. (T2b-27, décision 272) Un flocon que tu tiens n'attire plus l'Appel : ôté, sauf sous le doigt. Forme d'avant : il restait. */
function solNu(vue, [x0, y0], echelle) {
  const R = Math.ceil(24 / echelle), nue = { ...vue, proprio: vue.proprio.slice(), structure: vue.structure.slice(), structures: vue.structures.slice().fill(0), coeurs: vue.coeurs.slice(), gisements: vue.gisements.slice(), sitesOrgane: null };
  for (let r = 0; r < F.GI_LIGNES; r++) if (vue.gisements[r * F.GI_LARGEUR + F.GI_NUMERO] >= 0 && gisementDe(vue, y0 * vue.W + x0) !== r && corpsTient(vue, r)) nue.gisements[r * F.GI_LARGEUR + F.GI_NUMERO] = F.VIDE;
  for (let k = 0; k < F.CO_LIGNES; k++) nue.coeurs[k * F.CO_LARGEUR + F.CO_X] = -1;
  for (let y = Math.max(0, y0 - R); y <= Math.min(vue.H - 1, y0 + R); y++) for (let x = Math.max(0, x0 - R); x <= Math.min(vue.W - 1, x0 + R); x++) { const i = y * vue.W + x; if (nue.proprio[i] === F.JOUEUR) nue.proprio[i] = F.PROPRIO_LIBRE; nue.structure[i] = 0; }
  return nue;
}
/** Les cases de sol libre et vues à moins de 14 px de ton corps ou de ton cœur, loin de toute épingle, bien réparties : ce qu'un doigt vise à côté de toi. */
function solsPres(vue, camera, combien) {
  const W = vue.W, e = camera.echelle, R = Math.ceil(14 / e), l = [], loin = []; for (let b = 0; b < F.EP_LIGNES * F.EP_LARGEUR; b += F.EP_LARGEUR) if (vue.epingles[b + F.EP_NUMERO] !== F.VIDE) loin.push([vue.epingles[b + F.EP_X], vue.epingles[b + F.EP_Y] - 9 / e]);
  const [cx, cy] = [vue.coeurs[F.CO_X], vue.coeurs[F.CO_Y]];
  for (let y = 2; y < vue.H - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (vue.proprio[y * W + x] !== F.PROPRIO_LIBRE || vue.revele[y * W + x] !== 1 || loin.some(q => Math.hypot(q[0] - x, q[1] - y) * e < 28)) continue;
    let pres = Math.hypot(x - cx, y - cy) * e < 26; for (let v = -R; v <= R && !pres; v++) for (let u = -R; u <= R && !pres; u++) pres = Math.hypot(u, v) * e < 14 && vue.proprio[(y + v) * W + x + u] === F.JOUEUR; if (pres) l.push([x, y]);
  }
  const choisir = t => { const n = Math.min(t.length, combien); return Array.from({ length: n }, (_, k) => t[Math.floor(k * t.length / n)]); }, loinDuCoeur = ([x, y]) => Math.hypot(x - cx, y - cy) * e >= 26; return [...choisir(l.filter(loinDuCoeur)), ...choisir(l.filter(q => !loinDuCoeur(q)))];
}
for (const nom of LIEUX) test(`T2b-26, ${nom} : [Appel ici] et le sol nu, au même endroit : la même commande, la même question ou le même refus ; grisé là où le sol nu refuse, et là seulement`, () => {
  let fiches = 0, envois = 0, questions = 0, deRivale = 0;   // (forme d'avant : cinq refus au moins ; ils étaient tous « ton corps y est déjà », vers un flocon tenu, que la décision 272 supprime)
  const genres = new Set();
  for (const [tics, plein] of nom === 'eveil' ? [[800, false], [1000, true]] : [...(nom === 'carmin' ? [[1200, null]] : []), [1200, false], [2400, true]]) {   // `plein` : aucun Appel libre ; faux, un au moins ; null, la partie telle quelle. (Le Scripté gagne l'Éveil au tic 1 160)
    const b = page(nom, tics);
    if (plein === false && b.vue.jetons[F.JE_LIBRES] === 0) { b.soumettre({ type: 'rappeler', epingle: b.vue.epingles[F.EP_NUMERO] }); b.jouer(80); }   // un Appel libre
    assert.ok(plein !== false || b.vue.jetons[F.JE_LIBRES] > 0, `${nom} : un Appel libre`);
    if (plein) {   // le reste des Appels, posés loin d'ici, là où la règle les prend
      const { W, H, proprio } = b.vue, l = []; for (let y = 4; y < H - 4; y += 3) for (let x = 4; x < W - 4; x += 3) if (proprio[y * W + x] === F.PROPRIO_LIBRE) l.push([x, y, Math.hypot(x - b.vue.coeurs[F.CO_X], y - b.vue.coeurs[F.CO_Y])]); l.sort((p, q) => q[2] - p[2]);
      for (const [x, y] of l) { if (b.vue.jetons[F.JE_LIBRES] === 0) break; const c = { type: 'appeler', x, y, typeAppel: 'etendue' }; if (b.juger(c) === null) { b.soumettre(c); b.jouer(2); } } assert.equal(b.vue.jetons[F.JE_LIBRES], 0, `${nom} : aucun Appel libre`);
    }
    const { camera } = b.main(b.vue);
    // (T2b-27) un flocon que tu touches sans le tenir attire vers sa case libre : l'image nue, qui n'a plus tes cases, ne peut pas le montrer ; flocon-tenu-t2b27 en juge, sur la vraie règle
    const touches = []; for (let i = 0; i < b.vue.N; i++) { const r = b.vue.proprio[i] === F.JOUEUR ? gisementDe(b.vue, i) : -1; if (r >= 0 && !touches.includes(r) && !corpsTient(b.vue, r)) touches.push(r); }
    const presDeTouche = ([x, y]) => touches.some(r => Math.hypot(b.vue.gisements[r * F.GI_LARGEUR + F.GI_X] - x, b.vue.gisements[r * F.GI_LARGEUR + F.GI_Y] - y) - 3 < 14 / camera.echelle);
    for (const c of solsPres(b.vue, camera, 40).filter(q => !presDeTouche(q))) {
      const a = b.main(b.vue), m = `${nom}, ${plein ? 'aucun libre, ' : ''}${c}`; a.toucher(c); const e = a.ctl.etat(), genre = e.feuille?.genre ?? null;
      if (genre === null || genre === 'gisement' || e.loupe || e.feuille.sol?.premier !== true) { if (genre !== null && !['gisement', 'rivale', 'epingleRivale'].includes(genre) && !e.loupe) assert.fail(`${m} : la fiche ${genre} n'a pas d'Appel`); continue; }
      const f = a.feuille(), d = (f.decisions ?? [f.decision])[0]; assert.match(d.nom, /^appel(Flocon)?$/, m); const n = b.main(solNu(b.vue, c, camera.echelle)); n.toucher(c); if (n.ctl.etat().feuille?.genre === 'gisement') { n.ctl.bouton('appel'); }   // une colonie à toi, à l'aimant : le sol nu ouvre sa fiche, et son [Appel ici]
      // (T2b-28, décision 278 a) la partie du Scripté va plus loin, Azur est à côté : ton corps ôté, l'aimant du sol nu prend Azur ou son épingle, et ne dit rien de l'Appel. Forme d'avant : aucun cas, Azur était loin
      { const z = n.ctl.etat(), azur = q => q?.genre === 'rivale' || q?.genre === 'epingleRivale'; if (azur(z.feuille) || (z.loupe?.candidats ?? []).some(azur)) { deRivale++; continue; } }
      assert.ok(n.ctl.etat().loupe === null || n.ctl.etat().loupe === undefined, m); const nu = n.sort(), refuse = JSON.parse(nu).refus !== null || JSON.parse(nu).dit !== null;
      assert.equal(d.inactif === true, refuse, `${m} : ${nu}`); a.ctl.bouton(d.nom); assert.equal(a.sort(), nu, m); fiches++; genres.add(genre); if (JSON.parse(nu).soumis.length > 0) envois++; else if (JSON.parse(nu).question !== null) questions++; 
    }
  }
  assert.ok(deRivale * 10 <= fiches, `${nom} : ${deRivale} cas où Azur prend le sol nu, pour ${fiches} fiches`);
  for (const [quoi, n, min] of [['fiches', fiches, 40], ['Appels partis', envois, 5], ['questions', questions, 10]]) assert.ok(n >= min, `${nom} : ${n} ${quoi}`); assert.ok(genres.has('structure') && genres.has('coeur'), `${nom} : ${[...genres]}`);
});
