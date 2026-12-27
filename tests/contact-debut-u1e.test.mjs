// Lot U1e du J3, décision 138 (b) : Premier contact lisible au début. Azur est montrée et nommée dès le tic 0 : tant
// qu'aucune de ses cellules n'est révélée, un repère (anneau bleu en pointillé, étiquette « Azur ») se pose là où elle vit
// (son départ, une donnée du lieu : contact.json, rivales[0].depart, que la page passe à l'écran par ecranDuLieu comme
// les dates du scalpel), ou au bord de l'écran, tourné vers elle, quand ce point est hors de l'écran ; la direction suffit.
// Une ligne de début du carnet dit ce qu'elle peut faire (mordre, délier) et les deux issues (son cœur à ta merci, puis
// Dévorer ou Épargner) ; le panneau Objectif dit ce qui arrive à 0:00 (le lieu est perdu : cause finDatee).
// Mutations qui doivent faire échouer ces essais : le repère montré quand une cellule d'Azur est révélée (deux marques) ;
// le repère gardé quand le champ 23 dit Azur morte ; le repère hors de l'écran ; la ligne de début ancrée à un événement ;
// l'issue de 0:00 écrite sur un autre objectif que celui d'Azur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { scene } from '../src/interface/lentilles.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { creerCarnetActe1 } from '../src/interface/carnet.js';
import { celluleAzur } from '../src/interface/vue-ecran.js';
import { SO_LARGEUR, SO_NUMERO, SO_SOUCHE, SO_ETAT, SOUCHE_AZUR } from '../src/logique/trame-format.js';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { ecranDuLieu } from '../src/jeu/page.js';

const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const LIEUX = Object.fromEntries(['eveil', 'detour', 'contact', 'lampe'].map(n => [n, lire(`../src/logique/lieux/${n}.json`)]));

// les vues de Premier contact joué sans commande (graine 2, celle du banc), aux tics demandés
// (refondu au lot S1-1f, décision 154 a : un corps sans Appel ne va plus jusqu'à Azur ; la vue où elle est révélée se joue sans la
// donnée pousseChoisie. Forme d'avant : « creerPartie(LIEUX.contact, { graine: 2 }) » ; décision 177 : Azur mange d'abord de son côté, elle se
// montre au tic 1 599. Forme d'avant : le tic 1 499)
function vuesContact(tics) {
  const { pousseChoisie, ...libre } = LIEUX.contact, P = creerPartie(libre, { graine: 2 }), lecteur = creerLecteur(), vues = {};
  let fait = 0;
  for (const t of tics) {
    avancerPartie(P, t + 1 - fait); fait = t + 1;
    const T = prendreTrame(P); vues[t] = lecteur.lire(T.buffer.slice(0)); rendreTrame(P, T.buffer);
  }
  return vues;
}
const VUES = vuesContact([0, 1599]);
function camera(v, L = 823, H = 707) {
  const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true });
  redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: Math.min(v.W, v.H) / 2 - 2 });
  return c;
}

test('U1e (b) : ecranDuLieu lit où vit Azur (Premier contact) ; aucun autre lieu de l\'acte I n\'en a', () => {
  const e = ecranDuLieu(LIEUX.contact);
  assert.deepEqual(e.azur, { x: 92, y: 57 });
  assert.ok(Object.isFrozen(e.azur));
  for (const n of ['eveil', 'detour', 'lampe']) assert.equal(ecranDuLieu(LIEUX[n]).azur, null, n);
  assert.equal(ecranDuLieu(null).azur, null);
});

test('U1e (b) : au tic 0 de Premier contact, Azur non révélée est montrée et nommée par un repère là où elle vit', () => {
  const v = VUES[0], c = camera(v), azur = ecranDuLieu(LIEUX.contact).azur;
  assert.equal(celluleAzur(v), -1, 'aucune cellule d\'Azur révélée au tic 0');
  assert.equal(scene(v, {}, c, { u1: true }).azur, null, 'sans le lieu, rien (comme avant)');
  const s = scene(v, {}, c, { u1: true, azur });
  assert.ok(s.azur, 'le repère d\'Azur');
  assert.equal(s.azur.repere, true, 'un repère (pointillé), pas l\'anneau d\'une cellule vue');
  assert.equal(s.azur.bord, false, 'son départ est dans l\'écran');
  assert.equal(s.azur.etiquette.texte, 'Azur');
  const p = versEcran(c, azur.x + 0.5, azur.y + 0.5);
  assert.ok(Math.abs(s.azur.x - p.x) < 0.5 && Math.abs(s.azur.y - p.y) < 0.5, `sur son départ (${s.azur.x}, ${s.azur.y}) contre (${p.x}, ${p.y})`);
  assert.ok(s.azur.x > 0 && s.azur.x < 823 && s.azur.y > 0 && s.azur.y < 707);
  // hors de la grammaire u1 : rien de neuf
  assert.equal(scene(v, {}, c, { u1: false, azur }).azur, null);
});

test('U1e (b) : le repère passe au bord de l\'écran, tourné vers Azur, quand son départ est hors de l\'écran', () => {
  const v = VUES[0], c = camera(v), azur = ecranDuLieu(LIEUX.contact).azur;
  // la caméra au plus près, sur le bord gauche de la boîte : le départ d'Azur (x = 92) sort de l'écran à droite
  c.echelle = 40; c.cx = 20; c.cy = 57;
  const p = versEcran(c, azur.x + 0.5, azur.y + 0.5);
  assert.ok(p.x > 823, 'le départ hors de l\'écran');
  const s = scene(v, {}, c, { u1: true, azur });
  assert.ok(s.azur && s.azur.repere && s.azur.bord, 'un repère de bord');
  assert.ok(s.azur.x > 0 && s.azur.x < 823 && s.azur.y > 0 && s.azur.y < 707, `dans l'écran (${s.azur.x}, ${s.azur.y})`);
  assert.ok(s.azur.x > 823 / 2, 'du côté d\'Azur');
  assert.ok(Math.cos(s.azur.angle) > 0.9, `tourné vers elle (angle ${s.azur.angle})`);
  const E = s.azur.etiquette;
  assert.ok(E.x - E.l / 2 >= 0 && E.x + E.l / 2 <= 823, 'son étiquette tient dans l\'écran');
});

test('U1e (b) : une cellule d\'Azur révélée garde l\'anneau d\'avant (pas de repère) ; Azur morte au champ 23 n\'a ni l\'un ni l\'autre', () => {
  const v = VUES[1599], c = camera(v), azur = ecranDuLieu(LIEUX.contact).azur;
  assert.ok(celluleAzur(v) >= 0, 'Azur révélée au tic 1 599');
  const s = scene(v, {}, c, { u1: true, azur });
  assert.ok(s.azur && s.azur.repere === false, 'l\'anneau de la cellule vue');
  // Azur morte : sa ligne du champ 23 sans le bit vivant, aucune cellule révélée
  const m = { ...VUES[0], souches: VUES[0].souches.slice() };
  m.souches[SO_LARGEUR + SO_NUMERO] = 2; m.souches[SO_LARGEUR + SO_SOUCHE] = SOUCHE_AZUR; m.souches[SO_LARGEUR + SO_ETAT] = 4;
  assert.equal(scene(m, {}, camera(m), { u1: true, azur }).azur, null, 'Azur dévorée : plus de repère');
  // Azur vue vivante mais cachée de nouveau : le repère revient sur son départ
  m.souches[SO_LARGEUR + SO_ETAT] = 1;
  assert.equal(scene(m, {}, camera(m), { u1: true, azur }).azur.repere, true);
});

test('U1e (b) : la ligne de début de Premier contact dit qui est Azur, ce qu\'elle peut faire et les deux issues', () => {
  const c = creerCarnetActe1({ lieu: 'contact', grandeurs: () => ({}) });
  const v = VUES[0];
  c.trame(v, 0, { notions: LIEUX.contact.notions });
  const l = c.ligne();
  assert.ok(l, 'une ligne dès la première trame');
  assert.equal(l.id, 'contact.debut');
  assert.equal(l.voix, 'conseil');
  // (T2b-16, décision 244) forme d'avant : « te mordre et te délier »
  for (const r of [/Azur/, /mordre/, /te couper/, /à ta merci/, /Dévorer/, /Épargner/]) assert.match(l.texte, r);
  const m = relever(l.texte);
  assert.deepEqual(m, [], decrireManques(l.texte, m));
});

test('U1e (b) : le panneau Objectif de Premier contact dit ce qui arrive à 0:00 ; ceux des autres lieux n\'en disent rien de neuf', () => {
  const d = disposition(823, 707, { j2: true, u1: true });
  const pan = v => modeleHud({ vue: v, etat: {}, camera: camera(v), disposition: d }, {}).bandeau.panneau;
  const p = pan(VUES[0]);
  assert.equal(p.temps, 'Temps restant 10:00');
  assert.equal(p.issue, 'À 0:00, le lieu est perdu.');
  const m = relever(p.issue);
  assert.deepEqual(m, [], decrireManques(p.issue, m));
  const P = creerPartie(LIEUX.lampe, { graine: 3 }); avancerPartie(P, 1);
  const T = prendreTrame(P), vl = creerLecteur().lire(T.buffer.slice(0)); rendreTrame(P, T.buffer);
  assert.equal(pan(vl).issue, '', 'La lampe : rien de neuf');
});
