// Tâche S1-2c2 : ce que les captures de la vraie page ont montré et que les essais ne voyaient pas (docs/v2/s1/captures/s1-2c2/, prises par
// VISER=captures166 de tools/sondes/viser-163.mjs). Relevé avant, à 1400 × 966 : l'aperçu d'une Morsure, trois lignes dans une bande de 48 px, la
// première écrite sur la carte, sans plaque ; « Tronc » posé sur le panneau Objectif, plus haut que la hauteur que le calcul lui croyait ; « Ton cœur
// ne reçoit rien » et « Sort d'Azur dans 5 s » l'un sur l'autre ; la cible de « Remplacer quelle épingle ? » cachée sous la question ; « Appels
// libres : 1 » quand cet Appel vient de partir, jeu en pause ; à 390 × 844, « 57 » puis « S » à la ligne. Et la seconde de la vraie partie où Azur
// tient ton cœur à sa merci : l'écran dit-il quoi faire ?
import './aides/contact-avant-266.mjs';   // (décision 266 : les parties qu'il rejoue ont été vues sur le lieu d'avant, sans [Hâter], le Trésor à 0)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import * as HUD from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { conditionBreve, voiesRivale } from '../src/interface/textes/acte1.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { pageDe, vueDe } from './aides/viser-163.mjs';
import { banc, CORPS, AZUR } from './aides/ordres-s2c1.mjs';
import { OBJECTIFS, OB_GISEMENT } from '../src/logique/trame-format.js';

const { creerHud, disposition, modeleHud, zoneFantome, placesOuvertes = () => assert.fail('placesOuvertes : pas encore') } = HUD;
const TAILLES = [[1400, 966], [823, 707], [390, 844]], net = t => (t ?? '').replaceAll('\u00a0', ' ');
const lire = chemin => JSON.parse(readFileSync(new URL(chemin, import.meta.url), 'utf8'));
const place = e => ({ x: parseFloat(e.style.left), y: parseFloat(e.style.top), l: parseFloat(e.style.width), h: parseFloat(e.style.height) });
const coupent = (a, b) => Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
const centrees = (a, b) => coupent({ x: a.x - a.l / 2, y: a.y - a.h / 2, l: a.l, h: a.h }, { x: b.x - b.l / 2, y: b.y - b.h / 2, l: b.l, h: b.h });
const mesure = (e, nom, value) => Object.defineProperty(e, nom, { value, configurable: true });
/** La page (HUD et écran du J2) à cette taille, comme principal.js la pose. */
function page([L, H]) {
  const document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(L, H, { u1: true, j2: true }); const d = ecran.disposer(L, H, { u1: true, j2: true });
  const c = creerCamera({ largeur: 104, hauteur: 104, j2: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  return { document, hud, ecran, d, c, un: n => role(document.body, n) };
}
const VUE = plus => vueDe(descriptionEveil({ corps: CORPS, etrangers: AZUR, epingles: [], jetons: { libres: 1 }, coeurs: [{ x: 52, y: 52 }], gisements: [], taches: [], tic: 300, objectif: { id: OBJECTIFS.rivale, fin: 6000 }, ...plus }));

// (refondu, décision 254 b 1, lot T2b-20 : au portrait, l'aperçu est une fiche du bas, mesurée et posée par la page, et la feuille dont il vient se cache : tests/fiches-t2b20.test.mjs ; ici, il garde sa place tant que la page
// ne l'a pas mesuré. Forme d'avant : « au portrait, la feuille passe dessous », la bande en haut de la feuille, à la hauteur de son texte)
test('captures : la bande de l\'aperçu prend la hauteur de son texte, sans que [Confirmer] quitte sa place ; au portrait, la feuille se cache dessous', () => {
  for (const taille of TAILLES) {
    const { hud, ecran, d, c, un } = page(taille), v = VUE(), ou = taille.join(' × '), base = zoneFantome(d, { x: 0, y: 0, l: 0, h: 0 });
    const image = (texte, haut) => { mesure(un('fantome-texte'), 'offsetHeight', haut); const m = modeleHud({ vue: v, etat: { feuille: { genre: 'corps', x: 52, y: 52 } }, camera: c, disposition: d, notions: ['morsure'] }); hud.image(m); m.fantome = { nom: 'Morsure', texte, confirmer: 'Confirmer', inactif: false }; ecran.image(m, v, c, {}, {}); return place(un('fantome')); };
    assert.deepEqual(image('une ligne', 20), base, `${ou} : une ligne, la bande d'avant`);
    for (const haut of [68, 112, 150]) {
      const b = image(`de ${haut} px`, haut); if (d.portrait) { assert.deepEqual(b, base, ou); assert.equal(un('hud').getAttribute('data-devis'), '1', ou); continue; }
      assert.ok(b.h >= haut + 8, `${ou} : ${haut} px de texte dans ${b.h} px`); assert.equal(b.y + b.h, base.y + base.h, `${ou} : le bas de la bande, où est [Confirmer], ne bouge pas`);
    }
    assert.deepEqual(image('une ligne encore', 20), base, `${ou} : elle revient`);
  }
});

test('captures : le nom d\'une structure qui apparaît évite l\'Objectif et l\'Économie à leur taille vraie, dès l\'image qui suit', () => {
  let temoins = 0;
  for (const taille of TAILLES.slice(0, 2)) {
    const { hud, ecran, d, c, un } = page(taille), v = VUE(), e = d.e, P = d.places;
    const hauts = { objectif: Math.round(P.objectif.h + 90 * e), economie: Math.round(P.economie.h + 90 * e) };
    for (const n of ['objectif', 'economie']) { mesure(un(n), 'offsetHeight', hauts[n]); mesure(un(n), 'offsetWidth', P[n].l); }
    const vrais = ['objectif', 'economie'].map(n => ({ n, x: P[n].x, y: P[n].y, l: P[n].l, h: hauts[n] }));
    for (const q of vrais) for (const part of [0.2, 0.5, 0.8]) {
      const w = { x: q.x + q.l * part, y: q.y + q.h + 26 }, cx = c.cx + (w.x - versEcran(c, c.cx, c.cy).x) / c.echelle, cy = c.cy + (w.y - versEcran(c, c.cx, c.cy).y) / c.echelle;
      const nomme = [{ numero: 7, t: 1, rang: 0, nom: 'Tronc', x: cx - 0.5, y: cy - 0.5 }], sortie = {};
      const image = () => { const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, emergences: nomme, notions: ['appel'] }, sortie); hud.image(m); ecran.image(m, v, c, {}, {}); return m.emergences.map(p => ({ ...p.boite })); };
      d.vraies = null; if (image().some(b => coupent(b, q))) temoins++;
      for (const b of image()) assert.ok(!coupent(b, q), `${taille.join(' × ')} : « Tronc » (${Math.round(b.x)}, ${Math.round(b.y)}) sur ${q.n}`);
    }
  }
  assert.ok(temoins > 0, 'posé sur la hauteur estimée, il coupe un panneau (témoin)');
});

/** La vraie partie où le joueur mène son cœur au front : la vue et le ressenti au tic `tic`. (Refaite à la tâche S1-2c3 par
 * tools/sondes/coeur-merci-s2c3.mjs : l'ancienne, s1-2c2-coeur-merci-g3.json, graine 3, annonce au tic 5272, n'y arrive plus depuis la décision 161 k.
 * Refaite à la décision 186 (i) : s1-2c3-coeur-merci-g5.json, graine 5, tic 2353, n'y arrive plus sous la conduite de 171, 175 à 179.
 * Refaite à la décision 191 (a) : s1-2f-coeur-merci-g10.json, plan « vivres », graine 10, tic 3893, n'y arrive plus, le cœur n'y marchant que sur ordre ; plan « assaut » maintenant.
 * Refaite aux décisions 197 (a) et (b), même plan : l'ordre gratuit le reste jusqu'au bout, une Poussée que le flanc d'une rivale bouche se refuse ;
 * avant, t2b1a-coeur-merci-g12.json, graine 12, tic 3623 ; elle n'y dure plus que huit tics.
 * Refaite à la décision 199 (b), même plan : l'Appel va droit ; avant, t2b1a-coeur-merci-g13.json, graine 13, tic 4233.
 * Refaite au lot T2b-7, décision 210, même graine et même plan : un compte pressé redescend sans repartir de zéro ; avant, t2b1c-coeur-merci-g6.json, tic 2123, lue au tic 2133.
 * Refaite au lot T2b-9, décision 215 (d), même graine et même plan : au tic 1461, une coupe d'Azur tombe avec la cellule qui la portait ; avant, t2b7-coeur-merci-g6.json, tic 2103, lue aux tics 2113 et 2133 ; celle-ci se lève au tic 3121.
 * Refaite au lot T3-1, décision 230 (b), même plan : un ordre du cœur ne tombe plus quand sa cible sort du corps ; avant, t2b9-coeur-merci-g6.json, tic 3093, lue aux tics 3103 et 3113.
 * Refaite au lot T2b-2, décision 253 (a), même plan : le nouveau lieu ; avant, t31-coeur-merci-g9.json, tic 3113 ; les tics se lisent dans le journal.) */
const MERCIS = new Map(), MERCI = lire('./donnees/t2b2-coeur-merci-g12.json');
function partieAMerci(tic) {
  if (MERCIS.has(tic)) return MERCIS.get(tic);   // (une seule partie par tic pour les essais qui la lisent)
  const j = MERCI, P = creerPartie(lire('../src/logique/lieux/contact.json'), { graine: j.graine, journal: j.journal }), r = creerRessenti(), lecteur = creerLecteur(); let v = null;
  for (let t = 0; t < tic; t++) { avancerPartie(P, 1); for (let q = prendreTrame(P); q; q = prendreTrame(P)) { if (t > tic - 200) r.trame(v = lecteur.lire(q.buffer.slice(0))); rendreTrame(P, q.buffer); } }
  MERCIS.set(tic, { v, r, j }); return MERCIS.get(tic);
}
/** Tous les mots que les deux toiles posent sur la carte, en boîtes centrées. */
const mots = s => [...s.scene.ressenti.etiquettes, ...s.mots.filter(m => m.l > 0), ...(s.scene.fleche?.texte ? [s.scene.fleche] : []), ...[s.scene.objectif, s.scene.azur].filter(o => o && !o.etiquette.cachee).map(o => o.etiquette)];

test('captures : ton cœur à la merci d\'Azur, dans une vraie partie : le panneau dit qui, dans combien et quoi faire, et aucun mot n\'en couvre un autre, aux trois tailles', () => {
  const { v, r, j } = partieAMerci(MERCI.ticMerci + 10); assert.equal(j.ticMerci, MERCI.ticMerci);
  // (refondu à S1-2c3, décision 173 a, 3 : les mots de la plaque) forme d'avant de l'annonce : /^Sort d.Azur dans/
  for (const [L, H] of TAILLES) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 50 });
    const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: ['coupe', 'deplacerCoeur', 'morsure'], sorts: r.modele.sorts }), ou = `${L} × ${H}`;
    assert.match(net(m.menace?.titre), /^Azur va dévorer ton cœur dans 0:0\d$/, ou); assert.equal(net(m.menace.ligne), 'Dégage-le : tranche à la Lame ce qui le presse, ou éloigne-le.', ou);
    const T = mots(pageDe(v, c)); assert.ok(T.some(e => /^Azur dévore ton cœur dans/.test(net(e.texte))), `${ou} : l'annonce est sur la carte`);
    for (let a = 0; a < T.length; a++) for (let b = a + 1; b < T.length; b++) assert.ok(!centrees(T[a], T[b]), `${ou} : « ${T[a].texte} » sur « ${T[b].texte} »`);
  }
});

test('captures : « Remplacer quelle épingle ? » laisse voir sur la carte la cible demandée, au-dessus de la question', () => {
  for (const [largeur, hauteur] of TAILLES) for (const cible of [[40, 60], [44, 78], [30, 70]]) {
    const b = banc({ monde: { jetons: { libres: 0 } }, largeur, hauteur }), haut = disposition(largeur, hauteur, { j2: true }).places.feuille.y;
    b.clic(cible); const q = b.etat().question; if (q === null) continue;   // (au portrait, un toucher sous un bouton ne va pas à la carte)
    b.attendre(2000); const p = versEcran(b.camera, q.x + 0.5, q.y + 0.5);
    assert.ok(p.y < haut, `${largeur} × ${hauteur} : la cible (${q.x}, ${q.y}) à ${Math.round(p.y)} px, la question commence à ${haut}`);
  }
});

test('captures : les mots de la carte cèdent aussi à ce qui s\'ouvre dessus, la bande de l\'aperçu et la feuille', () => {
  for (const taille of TAILLES) {
    const { d } = page(taille), base = zoneFantome(d, { x: 0, y: 0, l: 0, h: 0 }), F = d.places.feuille, liste = [];
    placesOuvertes(d, {}, liste); assert.deepEqual(liste, []);
    placesOuvertes(d, { fantome: { type: 'mordre' } }, liste); assert.deepEqual(liste.map(q => ({ ...q })), [base]);
    for (const etat of [{ feuille: { genre: 'coeur' } }, { question: { x: 1, y: 1 } }]) { liste.length = 0; placesOuvertes(d, etat, liste); assert.deepEqual(liste.map(q => ({ ...q })), [{ ...F }]); }
  }
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /placesOuvertes\(d, etat, entreeLentilles\.eviterRessenti\)/);
});

test('captures : un Appel parti que la trame ne montre pas encore n\'est plus compté libre, jeu en pause compris', () => {
  const compte = b => { const d = disposition(1400, 966, { j2: true, u1: true }), m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: d, notions: ['appel'] }); return [net(m.bandeau.economie.appels), m.bandeau.jetons.filter(q => q === 'libre' || q?.etat === 'libre').length]; };
  const b = banc({ monde: { jetons: { libres: 2 } } }), avant = compte(b); assert.equal(avant[0], 'Appels libres : 2');
  b.clic([40, 60]); assert.equal(b.soumis.length, 1); assert.equal(compte(b)[0], 'Appels libres : 1', 'il est parti');
  b.trame({ jetons: { libres: 1 } }); assert.equal(compte(b)[0], 'Appels libres : 1', 'la trame le montre : compté une fois');
});

// (refondu, décision 253 d : le sucre a quitté l'objectif, le compte de ses flocons a pris sa place. Forme d'avant : « 57 S » insécable, dans les mêmes phrases)
test('captures : « 2 flocons » ne se coupe pas en deux lignes dans la condition vivante de l\'objectif', () => {
  for (const t of [conditionBreve(0, 6, false, 2), conditionBreve(0, 6, false, 2, 0, true), conditionBreve(0, 6, false, 2, 0, false, true, true), voiesRivale(0, 6, 80, 60, false, 2).condition, voiesRivale(0, 6, 80, 60, false, 2, 0, true).condition]) assert.match(t, /2\u00a0flocons/, t);
});

test('captures : un nom de structure sans place hors des panneaux ne s\'écrit pas dessous', () => {
  let caches = 0, poses = 0;
  for (const taille of TAILLES.slice(0, 2)) {
    const { hud, ecran, d, c, un } = page(taille), v = VUE(), P = d.places;
    for (const n of ['objectif', 'economie']) { mesure(un(n), 'offsetHeight', P[n].h); mesure(un(n), 'offsetWidth', P[n].l); }
    for (const n of ['objectif', 'economie']) for (const [fx, fy] of [[0.5, 0.5], [0.4, 0.6], [0.5, 0.98], [0.02, 0.5], [0.98, 0.5]]) {
      const q = P[n], w = { x: q.x + q.l * fx, y: q.y + q.h * fy }, o = versEcran(c, c.cx, c.cy), nomme = [{ numero: 7, t: 1, rang: 0, nom: 'Tronc', x: c.cx + (w.x - o.x) / c.echelle - 0.5, y: c.cy + (w.y - o.y) / c.echelle - 0.5 }], sortie = {};
      const image = () => { const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, emergences: nomme, notions: ['appel'] }, sortie); hud.image(m); ecran.image(m, v, c, {}, {}); return m.emergences.map(p => ({ ...p.boite })); };
      image(); const B = image(); if (B.length === 0) caches++; else poses++;
      for (const b of B) assert.ok(!coupent(b, q), `${taille.join(' × ')} : « Tronc » (${Math.round(b.x)}, ${Math.round(b.y)}) sur ${n}`);
    }
  }
  assert.ok(caches > 0 && poses > 0, `au milieu d'un panneau il se cache, à son bord il se pose à côté : ${caches}, ${poses}`);
});

test('captures : les étiquettes de l\'objectif, du cœur affamé et d\'Azur ne restent pas à demi sous la feuille ouverte', () => {
  // (la vraie partie n'a pas d'anneau d'objectif : une seconde vue, fabriquée, en a un)
  const { v: merci } = partieAMerci(MERCI.ticMerci + 20), visee = VUE({ gisements: [{ numero: 0, x: 60, y: 60, reste: 60000 }] }), vues = { azur: 0, objectif: 0, sous: 0 }; visee.objectif[OB_GISEMENT] = 0;
  for (const v of [merci, visee]) for (const [L, H] of TAILLES) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 50 });
    const F = d.places.feuille, cx = c.cx, cy = c.cy;
    for (let dy = v === merci ? -30 : -80; dy <= 30; dy += 2) for (const dx of [-12, 0, 12]) {
      c.cx = cx + dx; c.cy = cy + dy; const s = pageDe(v, c, { ouvert: [F] }).scene;
      const E = [...(s.fleche?.texte ? [['cœur', s.fleche]] : []), ...(s.objectif && !s.objectif.etiquette.cachee ? [['objectif', s.objectif.etiquette]] : []), ...(s.azur && !s.azur.etiquette.cachee ? [['Azur', s.azur.etiquette]] : [])];
      for (const [n, e] of E) { if (n === 'Azur') vues.azur++; if (n === 'objectif') vues.objectif++; assert.ok(!coupent({ x: e.x - e.l / 2, y: e.y - e.h / 2, l: e.l, h: e.h }, F), `${L} × ${H}, vue (${dx}, ${dy}) : l'étiquette ${n} en (${Math.round(e.x)}, ${Math.round(e.y)}) sous la feuille`); }
      if (s.azur && s.azur.y > F.y) vues.sous++;
    }
  }
  assert.ok(vues.azur > 20 && vues.objectif > 20 && vues.sous > 5, JSON.stringify(vues));
});

test('captures : la rangée des puces d\'une feuille compte parmi ce qui est ouvert, tant qu\'elle en a', () => {
  for (const taille of TAILLES) {
    const { d } = page(taille), puces = [{ genre: 'coeur', rang: 0 }, { genre: 'structure', numero: 3 }], liste = q => placesOuvertes(d, { feuille: { genre: 'coeur', puces: q } }, []).map(o => ({ ...o }));
    assert.deepEqual(liste(puces), [{ ...d.places.feuille }, { ...d.places.puces }], `${taille.join(' × ')} : « Cœur » et « Tronc » s'écrivaient sur « 4 cellules usées au contact »`);
    for (const q of [[], undefined]) assert.deepEqual(liste(q), [{ ...d.places.feuille }], 'sans puce, pas de rangée');
  }
});

test('captures : deux noms de structures voisines ne s\'écrivent pas l\'un sur l\'autre : le second se pose ailleurs, ou attend', () => {
  let deux = 0, un1 = 0;
  for (const taille of TAILLES) {
    const { hud, ecran, d, c } = page(taille), v = VUE();
    for (const [dx, dy] of [[0, 0], [1, 1], [2, 0], [4, 3], [8, 2]]) {
      const nomme = [{ numero: 7, t: 1, rang: 0, nom: 'Tronc', x: 50, y: 52 }, { numero: 8, t: 2, rang: 1, nom: 'Pont', x: 50 + dx, y: 52 + dy }, { numero: 9, t: 3, rang: 2, nom: 'Charnière', x: 51, y: 51 }];
      const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, emergences: nomme, notions: ['appel'] }, {}); hud.image(m); ecran.image(m, v, c, {}, {});
      const B = m.emergences.map(p => p.boite); if (B.length > 1) deux++; else un1++;
      for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) assert.ok(!coupent(B[a], B[b]), `${taille.join(' × ')}, à (${dx}, ${dy}) : « ${m.emergences[a].nom} » sur « ${m.emergences[b].nom} »`);
      assert.ok(B.length >= 1);
    }
  }
  assert.ok(deux > 0, `${deux}, ${un1}`);
});

test('captures : deux noms voisins tiennent tous les deux : un nom laisse libre la pointe de l\'autre, et se pose au coin quand les quatre côtés sont pris', () => {
  // (sans quoi la règle d'au-dessus en taisait un : « Veine en déclin » 2,92 s au lieu de 3 à J2-58, au Détour, graine 2, × 4)
  const T = { numero: 7, t: 1, rang: 0, nom: 'Tronc', x: 50, y: 52 }, V = { numero: 8, t: 2, rang: 1, nom: 'Veine en déclin' }, C = { numero: 9, t: 3, rang: 2, nom: 'Charnière' };
  const compter = (c, A) => { const P = HUD.pucesEcran({}, A, c), B = P.map(p => ({ ...p.boite })); for (let a = 0; a < B.length; a++) for (let b = a + 1; b < B.length; b++) assert.ok(!coupent(B[a], B[b]), JSON.stringify(P)); return P; };
  let coins = 0;
  for (const taille of TAILLES) {
    const { c } = page(taille); let tus = 0, n = 0;
    for (let dx = -12; dx <= 12; dx++) for (let dy = -10; dy <= 10; dy++) { n++; if (compter(c, [T, { ...V, x: 50 + dx, y: 52 + dy }]).length < 2) tus++; }
    assert.ok(tus <= (taille[0] > 400 ? 0 : 0.05 * n), `${taille.join(' × ')} : ${tus} noms tus sur ${n}`);
    for (let k = 0; k < 169; k++) for (const p of compter(c, [T, { ...V, x: 38 + 2 * (k % 13), y: 40 + 2 * Math.floor(k / 13) }, { ...C, x: 50 + (k % 7), y: 50 + (k % 5) }])) {
      if (!p.place.includes('-')) continue;
      coins++; const b = p.boite, h = p.place.startsWith('dessus') ? b.y + b.h + 6 : b.y - 6, x = p.place.endsWith('droite') ? b.x - 6 : b.x + b.l + 6;
      assert.ok(Math.abs(h - p.y) < 1e-6 && Math.abs(x - p.x) < 1e-6, `sa pointe est au coin : ${JSON.stringify(p)}`);
      assert.ok(HUD.STYLE.includes(`.puce[data-place="${p.place}"]`), `le style pose ${p.place}`);
    }
  }
  assert.ok(coins > 0);
});

test('captures : au portrait, « Azur va dévorer ton cœur » se lit en entier, avec le décompte et quoi faire, et rien ne s\'écrit dessous', () => {
  const { v, r } = partieAMerci(MERCI.ticMerci + 20), { hud, ecran, d, c, un } = page([390, 844]); poserBoite(c, { cx: 60, cy: 52, rayon: 50 });
  const image = sorts => { const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: ['coupe', 'deplacerCoeur', 'morsure'], sorts }); hud.image(m); ecran.image(m, v, c, {}, {}); return un('menace'); };
  const avant = image([]); assert.equal(avant.hidden, true); assert.deepEqual(placesOuvertes(d, {}, []), []);
  mesure(un('menace'), 'offsetHeight', 118);
  const e = image(r.modele.sorts), q = place(e), dit = net(e.textContent);
  assert.match(dit, /Azur va dévorer ton cœur dans 0:0\d/); assert.match(dit, /Dégage-le : tranche à la Lame ce qui le presse, ou éloigne-le\./);
  assert.ok(e.className.includes('u1') && q.l >= 0.9 * 390 && q.x >= 0 && q.x + q.l <= 390, `la plaque de la Menace, sur toute la largeur : ${e.className}, ${JSON.stringify(q)}`);
  for (const n of ['addition', 'tresor', 'objectif']) assert.ok(!coupent({ ...q, h: 118 }, d.places[n]), `elle ne couvre pas ${n}`);
  assert.ok(placesOuvertes(d, {}, []).some(p => p.y === q.y && p.h === 118), 'les mots de la carte l\'évitent');
  assert.ok(HUD.placeRefus(d, 390).y >= q.y + 118, 'un refus s\'écrit dessous');
  const apres = image([]); assert.equal(apres.hidden, true); assert.deepEqual(placesOuvertes(d, {}, []), []); assert.equal(HUD.placeRefus(d, 390).y, 100);
});

test('captures : les mots de la carte évitent l\'Objectif et la Menace à leur taille vraie, dès qu\'il y en a à écrire', () => {
  for (const taille of TAILLES.slice(0, 2)) {
    const { hud, ecran, d, c, un } = page(taille), v = VUE(), P = d.places, ou = taille.join(' × ');
    mesure(un('objectif'), 'offsetHeight', 306); mesure(un('objectif'), 'offsetWidth', P.objectif.l);
    const image = etiquettes => { const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: ['appel'], etiquettes }); hud.image(m); ecran.image(m, v, c, {}, {}); };
    image([]); assert.deepEqual(placesOuvertes(d, {}, []), [], `${ou} : sans mot, rien n'est mesuré`);
    image([{ x: 200, y: 300, l: 100, h: 18 }]); const L = placesOuvertes(d, {}, []).map(o => ({ ...o }));
    assert.ok(L.some(o => o.x === P.objectif.x && o.y === P.objectif.y && o.h === 306), `${ou} : ${JSON.stringify(L)}`);
  }
});

test('captures : le trait qui relie Azur à son étiquette passe sous les mots de la carte, jamais en travers', () => {
  // (T2b-16, décision 241 c) son cœur en vue n'a plus d'anneau, son losange est un signe ; forme d'avant : « l'anneau d'Azur et le trait… »
  // (relevé à 1400 × 966 : « 4 cellules usées au contact, dont 1 à toi, la pre|mière tombe », barré de bleu ; il se traçait en dernier. À 823 × 707,
  // l'anneau cerclait « première »)
  // (refondu à la décision 186 (i), la partie refaite : ses deux côtés pris sur 24 px de haut, l'étiquette d'Azur s'y pose encore contre son anneau, sans trait ;
  // sur 80 px, elle s'éloigne. Forme d'avant : `cote`, 24 px de haut)
  // (refondu, lot T2b-1a, décision 191 a : la partie refaite n'écrit plus de mot sur sa carte quand Azur va dévorer le cœur ; l'essai la lit pendant sa mêlée,
  // au tic 1 601, « 2 cellules d'Azur s'usent contre toi… ». Forme d'avant : au tic de l'annonce)
  // (décision 199 b, la partie refaite : au même tic, « Rompu ici : coupe d'une rivale » et « Ce bras est coupé de ton cœur »)
  // (lot T3-1, décision 230 b, la partie refaite : au tic de l'annonce, de nouveau, « Rompu ici : usé au contact d'Azur » et « Azur lui barre le passage »)
  const { v, r } = partieAMerci(MERCI.ticMerci + 20), trouve = [];
  for (const [L, H] of TAILLES.slice(0, 2)) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 50 });
    const toile = creerDocument().createElement('canvas'), ctx = toile.getContext('2d'); ctx.measureText = t => ({ width: 8 * t.length });
    const L2 = creerLentilles({ toile, densite: () => 1 }), dessiner = eviterRessenti => { ctx.appels.length = 0; return L2.dessiner(v, { lentille: 0 }, c, { largeur: L, hauteur: H, echelle: d.e, u1: true, ressenti: r.modele, eviterRessenti }); };
    const a = { ...dessiner([]).azur }, cote = signe => ({ x: a.x + (signe > 0 ? 20 : -320), y: a.y - 40, l: 300, h: 80 }), s = dessiner([cote(1), cote(-1)]);   // ses deux côtés pris : elle s'éloigne
    if (!s.azur || s.azur.etiquette.cachee) continue;
    const E = s.azur.etiquette, trait = ctx.appels.findLastIndex(q => q[0] === 'lineTo' && q[1] === E.x && q[2] === E.y);
    assert.equal(ctx.appels.findLastIndex(q => q[0] === 'arc' && q[1] === s.azur.x && q[2] === s.azur.y && q[3] === s.azur.r), -1, 'plus d\'anneau');
    if (trait < 0) continue;
    for (const e of s.ressenti.etiquettes) { const k = ctx.appels.findIndex(q => q[0] === 'fillText' && net(q[1]) === net(e.texte)); if (k >= 0) { trouve.push(e.texte); assert.ok(k > trait, `${L} × ${H} : le trait se trace après « ${e.texte} »`); } }
  }
  assert.ok(trouve.length > 0, 'un trait et des mots à cette image');
});

test('captures : la puce choisie d\'une feuille (« Azur », « Cœur ») et un bouton enfoncé se lisent sur n\'importe quel corps : 4,5:1 au moins, et un bord doré, pas la couleur du fond seule (WCAG 1.4.1 et 1.4.3)', () => {
  // relevé aux captures : de 2,0 à 3,8:1, le fond doré à demi transparent prenait la couleur du corps dessous
  const lin = v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }, lum = ([r, v, b]) => 0.2126 * lin(r) + 0.7152 * lin(v) + 0.0722 * lin(b);
  const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const couleur = t => { const h = /#([0-9a-f]{6})/.exec(t); if (h) return [0, 2, 4].map(k => parseInt(h[1].slice(k, k + 2), 16)).concat(1); return /rgba?\(([^)]*)\)/.exec(t)[1].split(',').map(Number).concat(1).slice(0, 4); };
  const regle = s => { const m = [...HUD.STYLE.matchAll(/([^{}]*)\{([^{}]*)\}/g)].find(x => x[1].split(',').some(y => y.trim() === s)); assert.ok(m, `la règle ${s}`); return Object.fromEntries(m[2].split(';').filter(x => x.includes(':')).map(x => [x.slice(0, x.indexOf(':')).trim(), x.slice(x.indexOf(':') + 1).trim()])); };
  const texte = regle('.hud').color;
  for (const s of ['.puce', '.coin', '.u1b']) {
    const r = regle(`.hud ${s}[aria-pressed="true"]`), [R, V, B, a] = couleur(r.background);
    for (const [nom, dessous] of [['ton corps', [248, 214, 86]], ['un flocon', [170, 235, 160]], ['la nuit', [8, 14, 20]]]) {
      const vu = [R, V, B].map((c, k) => c * a + dessous[k] * (1 - a)), c = contraste(couleur(r.color ?? texte), vu);
      assert.ok(c >= 4.5, `${s} enfoncé, sur ${nom} : ${c.toFixed(1)}:1`);
    }
    assert.ok(r['border-color'] && contraste(couleur(r['border-color']), [R, V, B]) >= 3, `${s} enfoncé : un bord doré le distingue`);
  }
});
