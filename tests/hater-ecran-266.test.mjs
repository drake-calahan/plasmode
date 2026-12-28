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
import { creerHud, modeleHud, disposition } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerGain } from '../src/interface/gain.js';
import { offreHate } from '../src/interface/hater.js';
import { HATER, TRESOR_HATE } from '../src/interface/textes/hater.js';
import { texteGeste, tousLesTextesDeGeste } from '../src/interface/textes/ressenti.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { creerDocument, role } from './aides/dom.mjs';
import { banc, TOUT } from './aides/ordres-s2c1.mjs';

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
    for (let p = el.parentNode; p !== null && p !== undefined; p = p.parentNode) assert.equal(p.hidden, false, `${L} : ${p.getAttribute?.('data-role')} se voit`); assert.equal(el.parentNode.getAttribute('data-role'), portrait ? 'objectif' : 'economie', L);
    assert.ok(el.parentNode.children[el.parentNode.children.length - 1] === el, `${L} : le dernier du panneau ; quand il paraît, rien de ce que le doigt visait ne bouge`);
    for (const q of ['decompte', 'economie-decompte']) { const x = role(document.body, q); assert.ok(x.hidden || x.textContent === '', `${L} : ${q} ne le redit pas`); }
    let arrets = 0; for (const type of ['pointerdown', 'click']) el.declencher(type, { pointerType: 'mouse', stopPropagation() { arrets++; } }); assert.equal(arrets, 2, `${L} : ni le bilan, ni l'Objectif`); assert.deepEqual(presses, ['hater'], L);
    b.vue.coeurs[F.CO_TRESOR] = 0; el = peindre(); assert.equal(el.getAttribute('data-inactif'), '1'); assert.equal(el.getAttribute('aria-disabled'), 'true'); assert.equal(net(el.textContent), 'HâterTrésor videAppel libre dans 18 s');
    revient(b.vue, 1, -1); assert.equal(peindre().hidden, true, `${L} : il s'en va`);
  }
  const css = readFileSync(new URL('../src/interface/hud.js', import.meta.url), 'utf8'), regle = /\.hud button\.hater \{([^}]*)\}/.exec(css); assert.ok(regle !== null); assert.match(regle[1], /min-height: 44px/); assert.match(regle[1], /pointer-events: auto/);
});

test('266 (d) : le détail du gain dit que ton Trésor a payé, et le pouls d\'un [Hâter] ne se lit pas comme un corps qui garde du sucre', () => {
  assert.equal(net(TRESOR_HATE), 'Ton Trésor a payé pour hâter.'); const r = relever(net(TRESOR_HATE)); assert.deepEqual(r, [], decrireManques(net(TRESOR_HATE), r));
  const lire = hate => { const b = page('contact', { tics: 200 }), g = creerGain(); let texte = null, vu = [], eco = null, apres = null; for (let k = 0; k < 222; k++) { if (k === 95) { b.bloquer(1, 180); b.mettre(14); } if (hate && k === 100) assert.equal(b.ctl.bouton('hater'), true); b.jouer(1); g.trame(b.vue, true); if (Math.floor((b.vue.tic + 1) / 60) === 6 && texte === null) { texte = g.modele.texte; vu = g.modele.feuille.vu.map(net); const e = b.modele().bandeau.economie; eco = [e.surplus, e.addition].map(net); } if (Math.floor((b.vue.tic + 1) / 60) === 7 && apres === null) apres = g.modele.feuille.vu.map(net); } return { texte: net(texte), vu, eco, apres }; };
  const sans = lire(false), avec = lire(true); assert.ok(avec.vu.includes('Ton Trésor a payé pour hâter.'), avec.vu.join(' | ')); assert.ok(!sans.vu.includes('Ton Trésor a payé pour hâter.')); assert.ok(!avec.vu.some(t => t.includes('Poussée')), avec.vu.join(' | '));
  assert.equal(avec.texte, sans.texte, 'le corps fait la même chose'); assert.deepEqual(avec.eco, sans.eco, 'ni une perte, ni « Pris par Azur »'); assert.deepEqual(avec.vu.filter(t => t !== 'Ton Trésor a payé pour hâter.'), sans.vu);
  assert.ok(avec.apres.length > 0 && !avec.apres.includes('Ton Trésor a payé pour hâter.'), `au pouls d'après, il ne le redit pas : ${avec.apres.join(' | ')}`);
});
