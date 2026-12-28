// Décision 266 (d) du cahier du J3 (§ 0.148, lot T2b-22) : l'écran de [Hâter]. Pas de bouton permanent : il est là où l'écran disait « Appel libre dans 10 s », tant qu'un de tes Appels revient, et il dit, avant
// d'être pressé, ce qu'il ôte et ce qu'il prend : « Hâter − 14 S », « Appel libre dans 18 s → 0 s » ; un Trésor qui n'en paie qu'une part le dit aussi, « − 7 S, tout ton Trésor », « → 9 s ». Ce qu'il dit est ce
// que la règle fait, au tic près ; le nombre du Trésor baisse de ce qu'il disait.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b22.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerSeance } from '../src/jeu/page.js';
import { avancerPartie, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import * as F from '../src/interface/lecteur-trame.js';
import { creerHud, modeleHud, disposition, laisserHater, STYLE } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerGain } from '../src/interface/gain.js';
import { offreHate } from '../src/interface/hater.js';
import { HATER, TRESOR_HATE } from '../src/interface/textes/hater.js';
import { texteGeste, tousLesTextesDeGeste } from '../src/interface/textes/ressenti.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { banc, AZUR, CORPS, TOUT } from './aides/ordres-s2c1.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), LIBRE = 0, PRIS = 1, IMMOBILISE = 2, VERROUILLE = 3;
const donnees = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe', 'dedale'].map(n => [n, donnees(n)]));

/** La trame `v` telle qu'elle serait si l'Appel de rang `r` revenait au tic `fin` ; `etat`, son état ; `pose`, où il se pose ; `taux`, la donnée du lieu. */
function revient(v, r, fin, { etat = IMMOBILISE, pose = null, taux = 75, tresor = null } = {}) {
  const b = F.JE_PREMIER + r * F.JE_LARGEUR, o = (F.JJ_PREMIERE + r) * F.EJ_LARGEUR; v.tauxHate[0] = taux; v.epinglesJetons[o + F.JJ_ETAT] = etat; v.epinglesJetons[o + F.JJ_FIN] = fin;
  if (etat === VERROUILLE) v.jetons[b + F.JE_FIN] = fin; if (pose !== null) { v.jetons[b + F.JE_X] = pose[0]; v.jetons[b + F.JE_Y] = pose[1]; }
  if (tresor !== null) { v.coeurs[F.CO_TRESOR] = tresor; v.coeurs[F.CO_PLAFOND] = 15; } return v;
}
const modele = (b, l = 1400, h = 966, o = {}) => modeleHud({ vue: b.vue, etat: b.ctl.etat(), camera: b.camera, disposition: disposition(l, h, { j2: true, u1: true, portraitU1: false }), notions: TOUT, ...o });
const dits = m => (m.hater === null ? null : [net(m.hater.prix), net(m.hater.texte), m.hater.inactif]);

/** Une vraie séance de Premier contact et son écran, sans navigateur. */
function page(nom = 'contact', { graine = 5001, tics = 60 } = {}) {
  const S = creerSeance({ lieux: LIEUX, graine, lieu: nom }), P = S.partie(), L = donnees(nom), lecteur = F.creerLecteur(), soumis = [], b = { S, P, L, soumis, vue: null }; let prise = null;
  const lire = () => { const q = prendreTrame(P); if (q === null) return; if (prise !== null) rendreTrame(P, prise.buffer); prise = q; b.vue = lecteur.lire(q.buffer); };
  avancerPartie(P, tics); lire(); const camera = b.camera = creerCamera({ largeur: b.vue.W, hauteur: b.vue.H, j2: true }); redimensionner(camera, 1400, 966); poserBoite(camera, { cx: b.vue.W / 2, cy: b.vue.H / 2, rayon: 50 });
  const notions = [...L.notions, ...(L.aides ?? [])];
  b.ctl = creerControle({ camera, notions, actes: L.actes, seuilPoussee: L.tresorMinJoueur, soumettre: c => { soumis.push(c); S.soumettre(c); }, juger: (c, sans) => S.juger(c, sans), retirer: c => S.retirer(c) }); b.ctl.trame(b.vue);
  b.jouer = n => { for (let k = 0; k < n; k++) { avancerPartie(P, 1); lire(); b.ctl.trame(b.vue); } return b; };
  b.modele = () => modeleHud({ vue: b.vue, etat: b.ctl.etat(), camera, disposition: disposition(1400, 966, { j2: true, u1: true }), notions, seuilPoussee: L.tresorMinJoueur }); b.ligne = () => net(b.modele().refus?.texte ?? null);
  b.org = () => mondeDe(P).organismes[1]; b.tresor = () => Math.round(b.vue.coeurs[F.CO_TRESOR]); b.mettre = x => { b.org().etat.coeurs[0].tresor[0] = x; };
  b.hates = () => { const l = []; for (let r = 0; r < F.EV_LIGNES; r++) { const e = r * F.EV_LARGEUR; if (b.vue.evenements[e + F.EV_TYPE] === F.EVENEMENTS.hate) l.push([b.vue.evenements[e + F.EV_A2], b.vue.evenements[e + F.EV_A3]]); } return l; };
  /** Bloque l'Appel de rang r comme la Lame, `tics` tics à partir du tic que la trame suivante joue. */
  b.bloquer = (r, tics) => { const M = mondeDe(P), J = b.org().etat.jetons[r], J2 = b.org().etatJ2.jetons[r]; J.etat = IMMOBILISE; J.fin = M.tic + tics; J.x = J.y = -1; J2.cause = 2; J2.fin = J.fin; return b; };
  return b;
}

test('266 (d) : l\'offre est celle de l\'Appel qui revient le plus tôt : ce qu\'elle ôte, ce qu\'elle prend, ce qui reste après ; aucune sans la donnée du lieu, sans compte qui court, ni quand il finit de lui-même', () => {
  const b = banc(), v = b.vue, t = v.tic, O = {}; assert.equal(offreHate(v, O), null, 'rien ne revient');
  const lu = () => { const o = offreHate(v, O); return o === null ? null : [o.jeton, o.fin - t, o.s, o.avant, o.apres, o.entier, o.pose]; };
  revient(v, 1, t + 180, { tresor: 15 }); assert.deepEqual(lu(), [1, 180, 13, 18, 0, true, false], '179 tics à la commande jouée au tic suivant : 13,4 S');
  revient(v, 2, t + 61, { etat: VERROUILLE }); assert.deepEqual(lu(), [2, 61, 5, 7, 0, true, false], 'le plus proche'); revient(v, 2, t + 61, { etat: VERROUILLE, pose: [30, 30] }); assert.deepEqual(lu(), [2, 61, 5, 7, 0, true, true], 'il se pose');
  revient(v, 2, t + 1, { etat: VERROUILLE, pose: [30, 30] }); assert.deepEqual(lu(), [1, 180, 13, 18, 0, true, false], 'il est libre au tic suivant : rien à hâter là');
  revient(v, 2, -1, { etat: LIBRE }); v.jetons[F.JE_PREMIER + 2 * F.JE_LARGEUR + F.JE_FIN] = -1; v.coeurs[F.CO_TRESOR] = 7.3; assert.deepEqual(lu(), [1, 180, 7, 18, 9, false, false], 'une part : 93 tics de moins, 86 qui restent');
  v.coeurs[F.CO_TRESOR] = 0.4; assert.deepEqual(lu(), [1, 180, 0, 18, 18, false, false], 'moins d\'un S : rien'); revient(v, 1, t + 181); assert.deepEqual(lu(), [1, 181, 0, 19, 19, false, false], 'le même compte, pas une seconde de moins'); revient(v, 1, t + 180); v.coeurs[F.CO_TRESOR] = 15;
  revient(v, 1, -1); assert.equal(lu(), null, 'bloqué sans terme (une Morsure)'); revient(v, 1, t + 180, { etat: PRIS }); assert.equal(lu(), null, 'une épingle posée'); revient(v, 1, t + 180, { taux: 0 }); assert.equal(lu(), null, 'un autre lieu');
  // ton premier cœur est mort, le second vit : c'est son Trésor qui s'écrit, et qui paie
  revient(v, 1, t + 180); for (let c = 0; c < F.CO_LARGEUR; c++) v.coeurs[F.CO_LARGEUR + c] = v.coeurs[c]; v.coeurs[F.CO_LARGEUR + F.CO_TRESOR] = 6; v.coeurs[F.CO_X] = -1; assert.deepEqual(lu(), [1, 180, 6, 18, 10, false, false]);
});

test('266 (d) : le bouton prend la place de « Appel libre dans 18 s » et dit ce qu\'il ôte et ce qu\'il prend ; une part du prix, et rien du tout, se disent aussi', () => {
  const b = banc(), t = b.vue.tic, dit = o => { revient(b.vue, 1, t + 181, o); return dits(modele(b)); }; assert.equal(modele(b).hater, null); assert.equal(HATER, 'Hâter');
  assert.deepEqual(dit({ tresor: 15 }), ['− 14 S', 'Appel libre dans 19 s → 0 s', false]);
  assert.ok(modele(b).hater.texte.endsWith(' 19\u00a0s\u00a0→\u00a00\u00a0s'), 'au téléphone, la ligne se coupe avant les deux nombres, pas entre eux');
  b.vue.epinglesJetons[(F.JJ_PREMIERE + 1) * F.EJ_LARGEUR + F.JJ_FIN] = t + 180; assert.deepEqual(dits(modele(b)), ['− 13 S', 'Appel libre dans 18 s → 0 s', false]);
  b.vue.coeurs[F.CO_TRESOR] = 7; assert.deepEqual(dits(modele(b)), ['− 7 S, tout ton Trésor', 'Appel libre dans 18 s → 9 s', false]);
  b.vue.coeurs[F.CO_TRESOR] = 0; assert.deepEqual(dits(modele(b)), ['Trésor vide', 'Appel libre dans 18 s', true]);
  b.vue.coeurs[F.CO_TRESOR] = 15; b.vue.epinglesJetons[(F.JJ_PREMIERE + 1) * F.EJ_LARGEUR + F.JJ_ETAT] = VERROUILLE; b.vue.epinglesJetons[(F.JJ_PREMIERE + 1) * F.EJ_LARGEUR + F.JJ_FIN] = t + 60; b.vue.jetons[F.JE_PREMIER + F.JE_LARGEUR + F.JE_FIN] = t + 60; b.vue.jetons[F.JE_PREMIER + F.JE_LARGEUR + F.JE_X] = 30; b.vue.jetons[F.JE_PREMIER + F.JE_LARGEUR + F.JE_Y] = 30;
  assert.deepEqual(dits(modele(b)), ['− 4 S', 'Ton Appel se pose dans 6 s → 0 s', false]); assert.equal(modele(b).bandeau.decompte, null, 'le compte n\'est écrit qu\'une fois');
  assert.equal(net(modele(b).hater.dit), 'Hâter : ton Appel se pose dans 0 s au lieu de 6 s, pour 4 S.');
  for (const m of [modele(b), ...[15, 7, 0].map(x => { b.vue.coeurs[F.CO_TRESOR] = x; return modele(b); })]) for (const x of [m.hater.prix, m.hater.texte, m.hater.dit]) { const r = relever(net(x)); assert.deepEqual(r, [], decrireManques(net(x), r)); assert.ok(!/[—–]/.test(x)); }
  b.vue.tauxHate[0] = 0; const m = modele(b); assert.equal(m.hater, null, 'un lieu sans la donnée : l\'écran d\'avant'); assert.equal(net(m.bandeau.decompte), 'ton Appel se pose dans 6 s');
});

test('266 (d) : ce que le bouton dit est ce que la règle fait : l\'événement, le nombre du Trésor et le compte qui reste, à chaque reste et pour chaque Trésor', () => {
  let vus = 0, parts = 0;
  for (const tresor of [15, 8.4, 6.6, 2.5, 0.6]) for (const tics of [181, 137, 88, 61, 34, 12, 3]) {
    const [b, sans] = [0, 1].map(() => { const q = page('contact', { tics: 61 }).bloquer(1, tics); q.mettre(tresor); return q.jouer(1); });   // (la même partie, sans l'appui : ce que le Trésor prend de lui-même dans ce tic)
    const m = b.modele(), cas = `${tresor} S, ${tics} tics`; if (b.vue.epinglesJetons[(F.JJ_PREMIERE + 1) * F.EJ_LARGEUR + F.JJ_FIN] - b.vue.tic <= 1) { assert.equal(m.hater, null, cas); continue; }
    const { prix, texte, s, apres, avant } = m.hater, T = b.tresor(); assert.ok(s <= T, `${cas} : pas plus que ce qui s'écrit`); assert.equal(m.hater.inactif, false, cas); assert.ok(net(prix).startsWith(`− ${s} S`), cas); assert.ok(net(texte).endsWith(`dans ${avant} s → ${apres} s`), cas);
    assert.equal(b.ctl.bouton('hater'), true, cas); assert.deepEqual(b.soumis, [{ type: 'hater', jeton: 1, s }], cas); b.jouer(1); sans.jouer(1);
    assert.equal(b.hates().length, 1, cas); assert.equal(b.hates()[0][1], s, `${cas} : le prix`); assert.equal(b.tresor(), Math.max(0, sans.tresor() - s), `${cas} : le nombre écrit`);
    const J = b.org().etat.jetons[1]; if (apres === 0) { b.jouer(1); assert.equal(b.org().etat.jetons[1].etat, LIBRE, `${cas} : libre`); } else { parts++; assert.equal(Math.ceil((J.fin - b.vue.tic) / 10), apres, `${cas} : ce qui reste`); }
    vus++;
  }
  assert.ok(vus >= 28 && parts >= 8, `${vus} cas, ${parts} parts`);
});

test('266 (d) : pressé deux fois de suite, il ne prend qu\'une fois, et jamais pour l\'Appel d\'après sans que son prix se lise ; à l\'arrêt, la ligne dit ce qui part', () => {
  const b = page().bloquer(0, 90).bloquer(1, 180); b.mettre(15); b.jouer(1); const s = b.modele().hater.s;
  assert.equal(b.ctl.bouton('hater'), true); assert.equal(b.ctl.bouton('hater'), false); assert.equal(b.soumis.length, 1); assert.equal(b.modele().hater.inactif, true, 'grisé : il est parti');
  b.jouer(1); assert.equal(b.modele().hater?.jeton, 1, 'l\'Appel d\'après'); assert.equal(b.modele().hater.inactif, true); assert.equal(b.ctl.bouton('hater'), false); assert.equal(b.soumis.length, 1, 'un double appui ne prend pas deux prix');
  b.jouer(5); assert.equal(b.modele().hater.inactif, false); assert.equal(b.ctl.bouton('hater'), true); assert.equal(b.soumis.length, 2); assert.equal(b.soumis[1].jeton, 1); assert.ok(s > 0);
  const a = page().bloquer(1, 180); a.mettre(15); a.jouer(1); a.ctl.bouton('pause'); assert.equal(a.ctl.bouton('hater'), true); const dit = 'Ton Trésor paie dès que le temps avance.'; assert.equal(a.ligne(), dit); assert.equal(a.ctl.bouton('hater'), false); assert.equal(a.ligne(), dit); assert.equal(a.soumis.length, 1);
  assert.equal(net(texteGeste({ cle: 'acteDu', type: 'hater' })), dit); assert.deepEqual(relever(dit), []); assert.ok(tousLesTextesDeGeste().map(net).includes(dit)); a.ctl.bouton('pause'); a.jouer(1); assert.equal(a.ligne(), '');
});

test('266 (d) : le Trésor vide, il est grisé ; pressé, il dit pourquoi, et rien ne part ; sans compte qui court, il ne fait rien', () => {
  const b = page().bloquer(1, 180); b.mettre(0.2); b.jouer(1); assert.equal(b.modele().hater.inactif, true); assert.equal(b.ctl.bouton('hater'), false); assert.deepEqual(b.soumis, []);
  assert.equal(b.ligne(), 'Trésor vide : il faut 1 S au moins pour hâter.'); assert.deepEqual(relever(b.ligne()), []); assert.ok(tousLesTextesDeGeste().map(net).includes(b.ligne()));
  const c = page(); assert.equal(c.modele().hater, null); assert.equal(c.ctl.bouton('hater'), false); assert.deepEqual(c.soumis, []); assert.equal(c.ligne(), '');
  const d = page('dedale', { graine: 4501 }).bloquer(0, 180); d.jouer(1); assert.equal(d.modele().hater, null, 'un lieu sans la donnée'); assert.equal(d.ctl.bouton('hater'), false); assert.deepEqual(d.soumis, []);
});

test('266 (d) : un aperçu ouvert se ferme, son prix ne serait plus vrai ; la question d\'un Appel de trop reste, l\'Appel qui se libère la servira', () => {
  const e = banc(); e.clic([60, 40]); e.ctl.bouton('poussee'); assert.ok(e.etat().fantome !== null); revient(e.vue, 1, e.vue.tic + 180, { tresor: 15 }); assert.equal(e.ctl.bouton('hater'), true); assert.equal(e.etat().fantome, null); assert.equal(e.annules.length, 1); assert.deepEqual(e.soumis, [{ type: 'hater', jeton: 1, s: 13 }]);
  const q = banc({ monde: { jetons: { libres: 0 } } }); q.glisser([56, 52], [40, 30]); assert.ok(q.etat().question !== null); revient(q.vue, 1, q.vue.tic + 180, { tresor: 15 }); assert.equal(q.ctl.bouton('hater'), true); assert.ok(q.etat().question !== null, 'la question attend l\'Appel qui se libère');
});

const TAILLES = [[1400, 966, false], [823, 412, false], [823, 707, false], [390, 844, true], [360, 740, true]];
test('266 (d) : à toute taille, un seul bouton, de 44 px au moins, là où l\'écran compte tes Appels ; le presser n\'ouvre ni le bilan ni l\'Objectif ; sans compte qui court, il s\'en va', () => {
  for (const [L, H, portrait] of TAILLES) {
    const document = creerDocument(), presses = [], controle = { bouton: n => { presses.push(n); return true; }, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { u1: !portrait, portraitU1: false, barre: casesBarre(TOUT) };
    hud.disposer(L, H, o); const d = ecran.disposer(L, H, o), b = banc({ largeur: L, hauteur: H }), m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions: TOUT }), peindre = () => { modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions: TOUT }, m); hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); return role(document.body, 'hater'); };
    let el = peindre(); assert.ok(el !== null && el.hidden, `${L} : rien ne revient`); revient(b.vue, 1, b.vue.tic + 180, { tresor: 15 }); el = peindre();
    assert.equal(el.hidden, false, L); assert.equal(el.tagName, 'BUTTON'); assert.equal(net(el.textContent), 'Hâter− 13 SAppel libre dans 18 s → 0 s', `${L} : trois mots, deux lignes`); assert.equal(el.getAttribute('data-inactif'), '0'); assert.equal(el.getAttribute('aria-disabled'), 'false');
    assert.equal(net(el.getAttribute('aria-label')), 'Hâter : Appel libre dans 0 s au lieu de 18 s, pour 13 S.');
    for (let p = el.parentNode; p !== null && p !== undefined; p = p.parentNode) assert.equal(p.hidden, false, `${L} : ${p.getAttribute?.('data-role')} se voit`);
    // (refondu, décision 270 d ; forme d'avant : au téléphone debout, le dernier de l'Objectif, au coin le plus loin du pouce, sur le plat)
    assert.equal(el.parentNode.getAttribute('data-role'), portrait ? 'hud' : 'economie', L); const freres = el.parentNode.children;
    if (portrait) { const q = d.places.hater; assert.deepEqual(['left', 'top', 'width', 'height'].map(k => el.style[k]), [q.x, q.y, q.l, q.h].map(n => `${n}px`)); assert.equal(el.getAttribute('data-bande'), '1'); assert.ok(freres.indexOf(el) < freres.indexOf(role(document.body, 'feuille')), 'dessous une fiche, une carte de fin'); }
    else assert.ok(freres[freres.length - 1] === el, `${L} : le dernier du panneau ; quand il paraît, rien de ce que le doigt visait ne bouge`);
    for (const q of ['decompte', 'economie-decompte']) { const x = role(document.body, q); assert.ok(x.hidden || x.textContent === '', `${L} : ${q} ne le redit pas`); }
    let arrets = 0; for (const type of ['pointerdown', 'click']) el.declencher(type, { pointerType: 'mouse', stopPropagation() { arrets++; } }); assert.equal(arrets, 2, `${L} : ni le bilan, ni l'Objectif`); assert.deepEqual(presses, ['hater'], L);
    b.vue.coeurs[F.CO_TRESOR] = 0; el = peindre(); assert.equal(el.getAttribute('data-inactif'), '1'); assert.equal(el.getAttribute('aria-disabled'), 'true'); assert.equal(net(el.textContent), 'HâterTrésor videAppel libre dans 18 s');
    revient(b.vue, 1, -1); assert.equal(peindre().hidden, true, `${L} : il s'en va`);
  }
  const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'), regle = /\.hud button\.hater \{([^}]*)\}/.exec(css); assert.ok(regle !== null); assert.match(regle[1], /min-height: 44px/); assert.match(regle[1], /pointer-events: auto/);
});

// ---------------------------------------------------------------- au téléphone debout (décision 270 d, § 0.152)
const TELEPHONES = [[390, 844], [412, 915], [369, 905], [360, 740], [375, 667], [360, 640]], ETROITS = [[375, 667], [360, 640]];
const coupent = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h, bas = q => q.y + q.h;
/** Un téléphone, un Appel bloqué pour 18 s, un modèle gardé d'une image à l'autre ; `voir(etat, { pas, … })` : l'image, `pas` secondes plus tard. */
function telephone(L = 390, H = 844, monde = {}) {
  const b = banc({ largeur: L, hauteur: H, genre: 'doigt', monde }), d = disposition(L, H, { j2: true, barre: casesBarre(TOUT) }), m = {}; let temps = 10; revient(b.vue, 1, b.vue.tic + 180, { tresor: 15 });
  return { b, d, P: d.places, voir: (etat = {}, { pas = 0, ...o } = {}) => { temps += pas; return modeleHud({ vue: b.vue, etat: { ...b.etat(), ...etat }, camera: b.camera, disposition: d, notions: TOUT, temps, ...o }, m); } };
}
const ATTEND = 'Appel libre dans 18 s';

test('270 (d) : au téléphone debout, le bouton est dans la bande sous la carte, à la place des fiches : sous les boutons, au-dessus de la barre d\'ordres, hors du plat ; sans bande où le mettre, la ligne du Trésor garde le compte', () => {
  for (const [L, H] of TELEPHONES) {
    const { d, P, voir } = telephone(L, H), q = P.hater, m = voir(); assert.ok(q, `${L} × ${H}`); assert.ok(m.hater !== null, `${L} × ${H}`); assert.equal(m.bandeau.decompte, null);
    assert.ok(q.h >= 44 && q.x >= 0 && q.x + q.l <= L, `${L} : ${q.l} × ${q.h}`); assert.ok(q.y >= P.feuille.y && bas(q) <= P.barre.y, `${L} × ${H} : dans la bande`); assert.ok(q.y >= d.disque.cy + d.disque.rayon, 'hors du plat');
    for (const n of ['objectif', 'tresor', 'lentille', 'pouls', 'moins', 'plus', 'pause', 'vitesse', 'barre']) assert.ok(!coupent(q, P[n]), `${L} × ${H} : ${n}`);
  }
  const { P, voir } = telephone(320, 568), m = voir(); assert.equal(P.hater, undefined, 'onze pixels de bande'); assert.equal(m.hater, null); assert.equal(net(m.bandeau.decompte), ATTEND);
  for (const [L, H] of [[1400, 966], [823, 412]]) assert.equal(disposition(L, H, { j2: true, u1: true, barre: casesBarre(TOUT) }).places.hater, undefined, 'couché, il est dans l\'Économie');
});

test('270 (d) : une fiche ouverte la prend : la feuille, la question, l\'aperçu, le panneau Pouls ; la ligne du Trésor dit alors le compte ; fermée, il attend une seconde : le second toucher d\'un doigt pressé ne paie rien', () => {
  const ouvre = { feuille: b => { b.clic([60, 40]); }, question: b => { b.glisser([56, 52], [40, 30]); }, fantome: b => { b.clic([60, 40]); b.ctl.bouton('poussee'); }, pouls: b => { b.ctl.bouton('pouls'); } };
  for (const [quoi, geste] of Object.entries(ouvre)) {
    const { b, voir } = telephone(390, 844, quoi === 'question' ? { jetons: { libres: 0 } } : {}); assert.ok(voir().hater !== null, quoi); geste(b); const e = b.etat(), libre = { feuille: null, question: null, fantome: null };
    assert.ok(quoi === 'pouls' ? e.feuille?.genre === 'pouls' : e[quoi] !== null, `témoin : ${quoi}`); let m = voir({}, { pas: 0.1 }); assert.equal(m.hater, null, quoi); assert.equal(net(m.bandeau.decompte), ATTEND, quoi);
    if (quoi === 'fantome') assert.equal(voir({ feuille: null }, { pas: 2 }).hater, null, 'un aperçu sans feuille dessous, son [Confirmer] au même endroit');
    m = voir(libre, { pas: 0.1 }); assert.equal(m.hater, null, `${quoi} : à peine fermée`); m = voir(libre, { pas: 0.7 }); assert.equal(m.hater, null, `${quoi} : 0,8 s`); assert.equal(net(m.bandeau.decompte), ATTEND); m = voir(libre, { pas: 0.4 }); assert.ok(m.hater !== null, `${quoi} : 1,2 s`); assert.equal(m.bandeau.decompte, null);
  }
  // couché, il est dans l'Économie : une feuille ouverte ne lui prend rien
  const b = banc(); revient(b.vue, 1, b.vue.tic + 180, { tresor: 15 }); b.ctl.bouton('bilan'); assert.ok(b.etat().feuille !== null); assert.ok(modele(b).hater !== null);
});

test('270 (d) : rien ne se pose sur lui : une bulle se met dessous si elle y tient, sinon au-dessus des boutons ; la ligne du carnet, un refus et la consigne d\'un ordre armé non plus', () => {
  const COURT = 'Ton cœur est repu.', LONG = 'Ton corps dépense plus qu\'il ne gagne : peu de sucre arrive à ton cœur. Pose un Appel vers un flocon, ou coupe le bras qui te coûte le plus cher, puis regarde ton Trésor. '.repeat(2);
  const bulle = texte => ({ id: texte, titre: 'Première fois', texte, ancre: { genre: 'place' } });
  for (const [L, H] of TELEPHONES) for (const texte of [COURT, LONG]) {
    const { P, voir } = telephone(L, H), m = voir({}, { bulle: bulle(texte) }), q = P.hater, cas = `${L} × ${H}, ${texte.length} lettres`; assert.ok(m.hater !== null && m.bulle !== null, cas); assert.ok(!coupent(m.bulle, q), cas);
    for (const n of ['lentille', 'pouls', 'moins', 'plus', 'pause', 'barre']) assert.ok(!coupent(m.bulle, P[n]), `${cas} : ${n}`); if (L === 390) assert.equal(m.bulle.y >= bas(q), texte === COURT, cas);
  }
  const ligne = { carnet: true, texte: 'Ton corps dépense plus qu\'il ne gagne : peu de sucre arrive à ton cœur.' };
  for (const [L, H] of TELEPHONES) {
    const { d, P, voir } = telephone(L, H), m = voir({}, { ligne }), c = m.carnet.place, serre = ETROITS.some(q => q[0] === L && q[1] === H); assert.ok(!coupent(c, P.hater), `${L} × ${H} : la ligne du carnet`); assert.ok(!coupent(c, P.pouls) && !coupent(c, P.barre), `${L} × ${H}`); assert.equal(c.y === P.carnet.y, !serre, `${L} × ${H}`);
    // la page cède la même place aux mots de la carte
    const q = { ...P.carnet }; assert.equal(laisserHater(d, m, q).y, c.y); q.y = P.carnet.y; assert.equal(laisserHater(d, { hater: null }, q).y, P.carnet.y);
  }
  const page = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'); assert.match(page, /laisserHater\(d, mImage, entreeLentilles\.carnet\)/);
  // un ordre armé a sa consigne à la place de la ligne du carnet : sur les petits écrans, le bouton la laisse lire, et revient une seconde après
  for (const [L, H] of TELEPHONES) { const { b, P, voir } = telephone(L, H), serre = coupent(P.hater, P.aide); assert.equal(serre, ETROITS.some(q => q[0] === L && q[1] === H)); voir(); b.ctl.bouton('lame'); assert.equal(b.etat().lame, true); assert.equal(voir({}, { pas: 0.1 }).hater === null, serre, `${L} × ${H}`); assert.equal(voir({ lame: false }, { pas: 0.5 }).hater === null, serre); assert.ok(voir({ lame: false }, { pas: 0.7 }).hater !== null); }
  // un refus chassé de sa place par une menace datée allait au haut de la bande
  const menace = [{ x: 0, y: 90, l: 390, h: 60 }], refus = { message: { cle: 'acteDu', type: 'hater' } }, avec = telephone(), m = avec.voir(refus, { datees: menace }); assert.ok(m.refus !== null && m.hater !== null);
  assert.ok(m.refusEcarte === null || m.refusEcarte + 44 <= avec.P.hater.y, `${m.refusEcarte}`); revient(avec.b.vue, 1, -1); assert.equal(avec.voir(refus, { datees: menace }).refusEcarte, avec.P.feuille.y + 8, 'sans lui, la place d\'avant');
});

test('270 (d) : le téléphone couché, puis debout, le même bouton change de place, et n\'emporte rien de l\'autre', () => {
  const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true, etat: () => ({}) } }), el = role(document.body, 'hater'), barre = casesBarre(TOUT), lieu = () => [el.parentNode.getAttribute('data-role'), el.getAttribute('data-bande'), el.style.left, el.style.top, el.style.width, el.style.height];
  const debout = () => { hud.disposer(412, 915, { u1: false, barre }); const q = disposition(412, 915, { j2: true, barre }).places.hater; assert.deepEqual(lieu(), ['hud', '1', `${q.x}px`, `${q.y}px`, `${q.l}px`, `${q.h}px`]); }, couche = () => { hud.disposer(915, 412, { u1: true, barre }); assert.deepEqual(lieu(), ['economie', '0', '', '', '', '']); };
  debout(); couche(); debout(); couche();
  const regle = /\.hud button\.hater\[data-bande="1"\] \{([^}]*)\}/.exec(STYLE); assert.ok(regle !== null); assert.match(regle[1], /position: absolute/); assert.match(regle[1], /margin: 0/);
});

// (mesuré dans la page à 390 px, 14 px système) la ligne la plus longue, « Trésor monte à 12 / 15 S », et ses trois gouttes, avec leurs écarts ; « Dépensé − 116 », ses marges et son « › »
const LIGNE_TRESOR = 158, GOUTTES = 53, DEPENSE = 10 + 96 + 22;
test('270 (d) : au téléphone, les trois gouttes des Appels se voient entières, « Trésor monte à 12 / 15 S » aussi, et rien ne couvre « Dépensé » ; faute de place, la ligne perd son verbe, jamais une goutte', () => {
  const nombre = (sel, prop) => { const r = new RegExp(`${sel} \\{[^}]*?${prop}: calc\\((-?\\d+)px`).exec(STYLE); assert.ok(r !== null, `${sel} ${prop}`); return Number(r[1]); };
  const marge = nombre('\\.hud \\.tresor\\[data-sens="1"\\]', 'margin-left'), large = nombre('\\.hud \\.tresor\\[data-sens="1"\\]', 'min-width'), addition = nombre('\\.hud \\.addition\\[data-etroit="1"\\]', 'width'); assert.ok(addition >= DEPENSE, `${addition}`);
  const gain = o => ({ texte: '', ton: 'etat', cause: null, tresor: 1, feuille: null, version: 1, ...o });
  for (const [L, H] of [...TELEPHONES, [320, 568]]) {
    const { document, hud, ecran, d, b } = page390(L, H), voir = o => { const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions: TOUT, gain: gain(o) }); hud.image(m); ecran.image(m, b.vue, b.camera, b.etat(), {}); return [net(role(document.body, 'tresor-texte').textContent), role(document.body, 'tresor').getAttribute('data-sens'), role(document.body, 'addition').getAttribute('data-etroit')]; };
    b.vue.coeurs[F.CO_TRESOR] = 12; b.vue.coeurs[F.CO_PLAFOND] = 15; const long = L >= 360, T = d.places.tresor;
    assert.deepEqual(voir({}), long ? ['Trésor monte à 12 / 15 S', '1', '1'] : ['Trésor 12 / 15 S', '0', '1'], `${L}`);
    if (long) { const gauche = T.x + marge, droite = gauche + Math.max(T.l, large); assert.equal(droite, L, 'jusqu\'au bord'); assert.ok(gauche >= addition, `${L} : la ligne commence à ${gauche}, « Dépensé » finit à ${addition}`); assert.ok(large - 10 >= LIGNE_TRESOR + GOUTTES, `${large}`); }
    else assert.ok(L - addition - 10 >= 101 + GOUTTES);
    // le compte le plus long, « ton Appel se pose dans 12 s », tient sur sa ligne
    if (long) { b.vue.jetons[F.JE_PREMIER + F.JE_FIN] = -1; revient(b.vue, 1, b.vue.tic + 120, { etat: VERROUILLE, pose: [30, 30], taux: 0 }); assert.equal(voir({ tresor: 0 })[1], '1', 'forme d\'avant : à la ligne, sur l\'Objectif'); assert.ok(large - 10 >= 185); }
  }
  // une menace prend l'étage du gain : sa cause s'écrit à la place de l'addition, entière, et la ligne perd son verbe le temps qu'elle se lise
  const { document, hud, ecran, d, b } = page390(390, 844, { j2: { ...codeAzur(CORPS.length, AZUR.length), mercisCicatrices: [[2, 0, 480, 1]] } }), v = b.vue; v.coeurs[F.CO_TRESOR] = 12; v.coeurs[F.CO_PLAFOND] = 15;
  const m = modeleHud({ vue: v, etat: b.etat(), camera: b.camera, disposition: d, notions: TOUT, gain: gain({ texte: 'Flocon de départ vide : − 12 S', ton: 'perte' }) }); assert.ok(m.menace && m.gain?.dansAddition === true, 'témoin'); hud.image(m); ecran.image(m, v, b.camera, b.etat(), {});
  assert.equal(role(document.body, 'addition').getAttribute('data-etroit'), '0'); assert.equal(net(role(document.body, 'tresor-texte').textContent), 'Trésor 12 / 15 S'); assert.equal(role(document.body, 'tresor').getAttribute('data-sens'), '0'); assert.ok(d.places.tresor.l - 20 >= 101 + GOUTTES);
});
/** La page d'un téléphone, son hud et son écran, sans navigateur. */
function page390(L, H, monde = {}) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }), o = { u1: false, portraitU1: false, barre: casesBarre(TOUT) };
  hud.disposer(L, H, o); return { document, hud, ecran, d: ecran.disposer(L, H, o), b: banc({ largeur: L, hauteur: H, genre: 'doigt', monde }) };
}

test('266 (d) : le détail du gain dit que ton Trésor a payé, et le pouls d\'un [Hâter] ne se lit pas comme un corps qui garde du sucre', () => {
  assert.equal(net(TRESOR_HATE), 'Ton Trésor a payé pour hâter.'); const r = relever(net(TRESOR_HATE)); assert.deepEqual(r, [], decrireManques(net(TRESOR_HATE), r));
  // (277 a : le Trésor part de 0 ; ces 8 S posés au premier tic font puiser le corps dans son sucre, sans quoi le pouls ne dit rien)
  const lire = hate => { const b = page('contact', { tics: 1 }), g = creerGain(); b.mettre(8); b.jouer(199); let texte = null, vu = [], eco = null, apres = null; for (let k = 0; k < 222; k++) { if (k === 95) { b.bloquer(1, 180); b.mettre(14); } if (hate && k === 100) assert.equal(b.ctl.bouton('hater'), true); b.jouer(1); g.trame(b.vue, true); if (Math.floor((b.vue.tic + 1) / 60) === 6 && texte === null) { texte = g.modele.texte; vu = g.modele.feuille.vu.map(net); const e = b.modele().bandeau.economie; eco = [e.surplus, e.addition].map(net); } if (Math.floor((b.vue.tic + 1) / 60) === 7 && apres === null) apres = g.modele.feuille.vu.map(net); } return { texte: net(texte), vu, eco, apres }; };
  const sans = lire(false), avec = lire(true); assert.ok(avec.vu.includes('Ton Trésor a payé pour hâter.'), avec.vu.join(' | ')); assert.ok(!sans.vu.includes('Ton Trésor a payé pour hâter.')); assert.ok(!avec.vu.some(t => t.includes('Poussée')), avec.vu.join(' | '));
  assert.ok(sans.vu.includes('Ton corps puise dans son sucre.'), `témoin : ${sans.vu.join(' | ')}`); assert.equal(avec.texte, sans.texte, 'le corps fait la même chose'); assert.deepEqual(avec.eco, sans.eco, 'ni une perte, ni « Pris par Azur »'); assert.deepEqual(avec.vu.filter(t => t !== 'Ton Trésor a payé pour hâter.'), sans.vu);
  assert.ok(avec.apres.length > 0 && !avec.apres.includes('Ton Trésor a payé pour hâter.'), `au pouls d'après, il ne le redit pas : ${avec.apres.join(' | ')}`);
});
