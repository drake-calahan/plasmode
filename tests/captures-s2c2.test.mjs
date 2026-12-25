// Tâche S1-2c2 : ce que les captures de la vraie page ont montré et que les essais ne voyaient pas (docs/v2/s1/captures/s1-2c2/, prises par
// VISER=captures166 de tools/sondes/viser-163.mjs). Relevé avant, à 1400 × 966 : l'aperçu d'une Morsure, trois lignes dans une bande de 48 px, la
// première écrite sur la carte, sans plaque ; « Tronc » posé sur le panneau Objectif, plus haut que la hauteur que le calcul lui croyait ; « Ton cœur
// ne reçoit rien » et « Sort d'Azur dans 5 s » l'un sur l'autre ; la cible de « Remplacer quelle épingle ? » cachée sous la question ; « Appels
// libres : 1 » quand cet Appel vient de partir, jeu en pause ; à 390 × 844, « 57 » puis « S » à la ligne. Et la seconde de la vraie partie où Azur
// tient ton cœur à sa merci : l'écran dit-il quoi faire ?
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerDocument, role } from './aides/dom.mjs';
import * as HUD from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { conditionBreve, FLOCON_DE_PLUS, voiesRivale } from '../src/interface/textes/acte1.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { descriptionEveil } from './aides/eveil-trame.mjs';
import { pageDe, vueDe } from './aides/viser-163.mjs';
import { banc, CORPS, AZUR } from './aides/ordres-s2c1.mjs';
import { OBJECTIFS } from '../src/logique/trame-format.js';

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

test('captures : la bande de l\'aperçu prend la hauteur de son texte, sans que [Confirmer] quitte sa place ; au portrait, la feuille passe dessous', () => {
  for (const taille of TAILLES) {
    const { hud, ecran, d, c, un } = page(taille), v = VUE(), ou = taille.join(' × '), base = zoneFantome(d, { x: 0, y: 0, l: 0, h: 0 }), F = d.places.feuille;
    const image = (texte, haut) => { mesure(un('fantome-texte'), 'offsetHeight', haut); const m = modeleHud({ vue: v, etat: { feuille: { genre: 'corps', x: 52, y: 52 } }, camera: c, disposition: d, notions: ['morsure'] }); hud.image(m); m.fantome = { nom: 'Morsure', texte, confirmer: 'Confirmer', inactif: false }; ecran.image(m, v, c, {}, {}); return place(un('fantome')); };
    assert.deepEqual(image('une ligne', 20), base, `${ou} : une ligne, la bande d'avant`);
    for (const haut of [68, 112, 150]) {
      const b = image(`de ${haut} px`, haut); assert.ok(b.h >= haut + 8, `${ou} : ${haut} px de texte dans ${b.h} px`);
      if (d.portrait) { assert.equal(b.y, base.y, ou); const f = place(un('feuille')); assert.ok(f.y >= b.y + b.h && Math.abs(f.y + f.h - (F.y + F.h)) <= 1, `${ou} : la feuille de ${f.y} à ${f.y + f.h}, la bande jusqu'à ${b.y + b.h}`); }
      else assert.equal(b.y + b.h, base.y + base.h, `${ou} : le bas de la bande, où est [Confirmer], ne bouge pas`);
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

/** La vraie partie où le joueur mène son cœur au front : la vue et le ressenti au tic `tic`. */
function partieAMerci(tic) {
  const j = lire('./donnees/s1-2c2-coeur-merci-g3.json'), P = creerPartie(lire('../src/logique/lieux/contact.json'), { graine: j.graine, journal: j.journal }), r = creerRessenti(), lecteur = creerLecteur(); let v = null;
  for (let t = 0; t < tic; t++) { avancerPartie(P, 1); for (let q = prendreTrame(P); q; q = prendreTrame(P)) { if (t > tic - 200) r.trame(v = lecteur.lire(q.buffer.slice(0))); rendreTrame(P, q.buffer); } }
  return { v, r, j };
}
/** Tous les mots que les deux toiles posent sur la carte, en boîtes centrées. */
const mots = s => [...s.scene.ressenti.etiquettes, ...s.mots.filter(m => m.l > 0), ...(s.scene.fleche?.texte ? [s.scene.fleche] : []), ...[s.scene.objectif, s.scene.azur].filter(o => o && !o.etiquette.cachee).map(o => o.etiquette)];

test('captures : ton cœur à la merci d\'Azur, dans une vraie partie : le panneau dit qui, dans combien et quoi faire, et aucun mot n\'en couvre un autre, aux trois tailles', () => {
  const { v, r, j } = partieAMerci(5282); assert.equal(j.ticMerci, 5272);
  for (const [L, H] of TAILLES) {
    const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }), d = disposition(L, H, { j2: true, u1: true }); redimensionner(c, L, H, d.marges); poserBoite(c, { cx: 60, cy: 52, rayon: 50 });
    const m = modeleHud({ vue: v, etat: {}, camera: c, disposition: d, notions: ['coupe', 'deplacerCoeur', 'morsure'], sorts: r.modele.sorts }), ou = `${L} × ${H}`;
    assert.match(net(m.menace?.titre), /^Azur va dévorer ton cœur dans 0:0\d$/, ou); assert.equal(net(m.menace.ligne), 'Dégage-le : tranche à la Lame ce qui le presse, ou éloigne-le.', ou);
    const T = mots(pageDe(v, c)); assert.ok(T.some(e => /^Sort d.Azur dans/.test(net(e.texte))), `${ou} : l'annonce est sur la carte`);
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

test('captures : « 57 S » ne se coupe pas en deux lignes dans la condition vivante de l\'objectif', () => {
  for (const t of [conditionBreve(0, 6, false, 57, true), conditionBreve(0, 6, false, 57, false), FLOCON_DE_PLUS(57), voiesRivale(0, 6, 80, 60, false, 57, true).condition, voiesRivale(0, 6, 80, 60, false, 57, false).condition]) assert.match(t, /57\u00a0S/, t);
});
