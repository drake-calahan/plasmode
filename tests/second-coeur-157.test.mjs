// Décision 157 (m) du J3, défauts N7 et N8 du second joueur neuf (docs/v2/s1/neuf-s1-1-b.md) : au Détour, un second cœur naît seul
// dans la part coupée, puis s'en va, sans un mot ; « Cœur repu » parlait de lui pendant que l'étiquette de faim parlait du premier ;
// et sa part refusait l'Appel qui la recoud, « Ton corps y est déjà ». Il s'annonce, il porte son nom, un seul cœur parle au
// panneau, et toucher ou viser sa part pose l'Appel au milieu du passage qui la sépare du reste.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { creerRencontres } from '../src/interface/rencontres.js';
import * as T from '../src/interface/textes/ressenti.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerControle } from '../src/interface/controle.js';
import { creerCarnet, creerCarnetActe1 } from '../src/interface/carnet.js';
import { passageVersPart, coeurRepu, marcheDuCoeur } from '../src/interface/vue-ecran.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const L = 104, RELIE = [...goutte(52, 52), ...segment(55, 52, 62, 52)], PART = segment(69, 52, 80, 52);
const premier = { x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }, second = { x: 76, y: 52, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true };
const lire = (o = {}) => creerLecteur().lire(trameEveil({ corps: [...RELIE, ...PART], coeurs: [premier, second], gisements: [], taches: [], epingles: [], jetons: { libres: 2 }, tic: 300, delie: { n: 0, x: 0 }, ...o }));
const dit = r => r.annonces().map(a => a.texte);

// refondu à la décision 203 (d), cahier du J3, § 0.85, 203-5 : son nom se lit dix-huit secondes, le temps qu'a duré son compte à rebours, qui a pris cette place ; ensuite son
// disque le montre. Forme d'avant : il porte son nom tant qu'il bat (au tic 400, le nom reste)
test('157 (m), N8 : le second cœur s\'annonce à sa naissance, porte son nom, et sa fin est dite', () => {
  const r = creerRessenti();
  r.trame(lire({ tic: 200, coeurs: [premier] })); assert.deepEqual([dit(r), r.modele.coeurs], [[], []]);
  r.trame(lire({ tic: 201, evenements: [{ type: 'coeurProvisoire', a1: 1, a2: 52 * L + 76, a3: 1 }] }));
  assert.deepEqual(dit(r), [T.SECOND_NE]); assert.deepEqual(r.modele.coeurs.map(c => [c.x, c.y, c.texte]), [[76, 52, T.SECOND_COEUR]]);
  r.trame(lire({ tic: 381 })); assert.deepEqual([dit(r), r.modele.coeurs.length], [[], 1], 'le nom reste');
  r.trame(lire({ tic: 400 })); assert.deepEqual([dit(r), r.modele.coeurs.length], [[], 0], 'puis son disque suffit');
  r.trame(lire({ tic: 401, coeurs: [premier], evenements: [{ type: 'coeurFondu', a1: 1, a2: 0, a3: 1 }] }));
  assert.deepEqual([dit(r), r.modele.coeurs], [[T.SECOND_FONDU], []]);
  // il meurt : sa fin n'est pas celle du premier
  const m = creerRessenti(); m.trame(lire({ tic: 300 }));
  m.trame(lire({ tic: 301, coeurs: [premier], evenements: [{ type: 'coeurPerdu', a1: 1, a2: 52 * L + 76, a3: 1 }] }));
  assert.deepEqual(dit(m), [T.SECOND_PERDU]);
  // le premier meurt et le second prend le relais : la ligne du relais, pas celle-ci
  const p = creerRessenti(); p.trame(lire({ tic: 300 }));
  p.trame(lire({ tic: 301, coeurs: [{ ...second, provisoire: false }], evenements: [{ type: 'coeurPerdu', a1: 0, a2: 52 * L + 52, a3: 1 }, { type: 'coeurSuccede', a1: 0, a2: 52 * L + 76, a3: 1 }] }));
  assert.equal(dit(p).length, 1); assert.match(dit(p)[0], /prend le relais/);
  // le cœur provisoire d'une rivale : rien
  const a = creerRessenti(); a.trame(lire({ tic: 300, coeurs: [premier], evenements: [{ type: 'coeurProvisoire', a1: 1, a2: 9, a3: 2 }] })); assert.deepEqual(dit(a), []);
  for (const t of [T.SECOND_COEUR, T.SECOND_NE, T.SECOND_FONDU, T.SECOND_PERDU]) { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.ok(t.length <= 131, `${t.length} signes`); }
});

test('157 (m), N8 : un seul cœur parle ; le second, repu ou affamé, ne dit rien à la place du premier', () => {
  const panneau = coeurs => modeleHud({ vue: lire({ coeurs }), etat: {}, camera: creerCamera({ largeur: L, hauteur: L }), disposition: disposition(1400, 966, { j2: true, u1: true }), notions: ['appel', 'poussee'] }).bandeau.economie.puces.repu;
  // (refondu, décision 249 c, 5, T2b-19 : « Cœur repu » n'est plus au panneau, ni pour l'un ni pour l'autre ; formes d'avant : faux pour le second, vrai pour le premier ; T2b-12, 4 : à neuf dixièmes du plafond)
  const repu = { ...second, repu: 1 }, plein = { ...premier, tresor: [14, 0, 0], repu: 1 };
  assert.deepEqual([panneau([premier, repu]), panneau([plein, second])], [undefined, undefined]);
  assert.deepEqual([coeurRepu(lire({ coeurs: [plein, repu] }), 0), coeurRepu(lire({ coeurs: [plein, repu] }), 1)], [true, false]);
  // la bulle « Cœur repu » non plus
  const o = { lieu: 'detour', notions: ['poussee'], vues: 0b111 }, epingles = [{ numero: 4, x: 60, y: 40, t0: 100 }];
  const R = creerRencontres(o); R.trame(lire({ coeurs: [premier, repu], epingles }), 0, {}); assert.equal(R.bulle(), null);
  const S = creerRencontres(o); S.trame(lire({ coeurs: [plein, second], epingles }), 0, {}); assert.equal(S.bulle()?.id, 'repu');
  // sa faim n'a ni étiquette, ni flèche, ni ligne au carnet
  const faim = c => [[F.GENRES_ECHEANCE.faim, 0, -1, c.x, 52, 3]], bilan = { S: { surplus: -3 } };
  const v = lire({ coeurs: [premier, { ...second, faim: 4 }], s1: { echeances: faim(second) }, bilan });
  assert.equal(marcheDuCoeur(v, 1), null); assert.equal(marcheDuCoeur(lire({ coeurs: [{ ...premier, faim: 4 }, second], s1: { echeances: faim(premier) }, bilan }), 0), -1);
  const r = creerRessenti(); r.trame(v); assert.deepEqual([r.modele.coeurs.map(c => c.texte), dit(r)], [[T.SECOND_COEUR], []]);
});

test('157 (m), N8 : le carnet non plus ne parle pas du second cœur, repu ou affamé, comme du premier', () => {
  const lignes = (rang, type, a2) => { const c = creerCarnetActe1({ lieu: 'detour', grandeurs: () => ({ r80: 9, r60: 12, e2: 12 }) }); c.trame(lire({ tic: 1 }), 0, { notions: ['poussee'] });
    c.trame(lire({ tic: 2, evenements: [{ type, a1: rang, a2, a3: 1 }] }), 1, { notions: ['poussee'] }); c.trame(lire({ tic: 400 }), 60, { notions: ['poussee'] }); return c.historique.map(l => l.id).filter(id => id !== 'detour.debut'); };
  assert.deepEqual([lignes(0, 'coeurRepu', 0), lignes(1, 'coeurRepu', 0)], [['detour.repu'], []]);
  assert.deepEqual([lignes(0, 'coeurAffame', 9), lignes(1, 'coeurAffame', 9)], [['detour.affame'], []]);
  // l'Éveil : la même règle
  const eveil = rang => { const c = creerCarnet({ memoire: null }), n = []; c.trame(lire({ tic: 2, evenements: [{ type: 'coeurRepu', a1: rang, a2: 0, a3: 1 }] }), 0); n.push(c.ligne(1)?.texte ?? null); return n[0]; };
  assert.notEqual(eveil(0), eveil(1));
});

function banc(o = {}, notions = ['appel', 'cran', 'poussee', 'coupe']) {
  const camera = creerCamera({ largeur: L, hauteur: L }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c), lancerFantome() {}, ralentir() {}, regler() {} });
  let t = 1000; ctl.trame(lire(o));
  const p = (phase, [x, y]) => { const q = versEcran(camera, x, y); ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 30; ctl.image(t, 0.03); };
  return { ctl, soumis, toucher(a) { p('bas', a); p('haut', a); t += 400; ctl.image(t, 0.4); return ctl.etat(); }, tirer(a, b) { p('bas', a); p('bouge', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); p('bouge', b); p('haut', b); return ctl.etat(); } };
}
const MILIEU = { type: 'appeler', x: 65, y: 52, typeAppel: 'etendue' };

test('157 (m), N7 : toucher la part du second cœur, ou y tirer un Appel, le pose au milieu du passage libre ; un second toucher ouvre sa feuille', () => {
  const g = passageVersPart(lire(), 52 * L + 72); assert.ok((g.x === 65 || g.x === 66) && g.y === 52 && g.n === 6, JSON.stringify(g));
  const cible = { ...MILIEU, x: g.x };
  let b = banc(); b.toucher([72.5, 52.5]); assert.deepEqual(b.soumis, [cible]);
  b = banc({ structures: [{ numero: 7, t: 'tronc', cellules: PART }], delie: { n: 0, x: 0 } }); b.toucher([72.5, 52.5]); assert.deepEqual([b.soumis, b.ctl.etat().feuille], [[cible], null], 'même sur une structure de la part');
  b = banc(); b.tirer([60.5, 52.5], [72.5, 52.5]); assert.deepEqual(b.soumis, [cible]);
  b = banc({ epingles: [{ numero: 4, x: cible.x, y: 52, t0: 200 }] }); const e = b.toucher([72.5, 52.5]);
  assert.deepEqual([b.soumis, e.feuille?.genre, e.feuille?.numero], [[], 'epingle', 4]);
  // le corps du premier cœur ne se recoud pas à lui-même ; un second cœur qui n'est pas provisoire vit seul
  assert.equal(passageVersPart(lire(), 52 * L + 58), null);
  assert.equal(passageVersPart(lire({ coeurs: [premier, { ...second, provisoire: false }] }), 52 * L + 72), null);
  assert.equal(passageVersPart(lire({ coeurs: [premier] }), 52 * L + 72), null);
});

test('157 (m) : le passage contourne un mur et une rivale ; sans passage, rien', () => {
  // une colonne de murs (255) ou d'Azur (2) en x = 65, ouverte à la rangée y
  const de = (y, code) => { const v = lire(); for (let q = 0; q < L; q++) if (q !== y) v.proprio[q * L + 65] = code; return passageVersPart(v, 52 * L + 72); };
  for (const code of [255, 2]) {
    const g = de(44, code); assert.ok(g !== null && g.n > 6, JSON.stringify(g)); assert.ok(g.x !== 65 || g.y === 44, 'jamais dans la colonne');
    assert.equal(de(-1, code), null);
  }
});
