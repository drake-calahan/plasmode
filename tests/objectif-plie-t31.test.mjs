// J3, lot T3-1 (décision 230, vu à 390 × 844) : au dédale, l'Objectif ouvert couvre le haut gauche du disque au téléphone (de 124 à 318 px, le disque commence à 262).
//   (1) dès ton premier ordre, il se plie à son titre et à une ligne, « Encore 151 pas · 11:40 » ; un toucher le rouvre, un autre le replie ; un ordre de plus le replie ;
//   (2) une partie reprise, où un ordre est déjà posé, le montre plié ; un réglage n'est pas un ordre ;
//   (3) il ne se plie qu'au portrait, et au dédale : ailleurs, le toucher ouvre sa feuille, comme avant.
// Mutations qui doivent faire échouer ces essais : jamais plié, ou plié au départ ; le toucher sans effet ; il reste ouvert après l'ordre d'après ; plié au paysage ; la ligne sans les pas, ou sans le temps ;
// ses lignes d'avant qui restent sous la sienne. (tools/sondes/mutations-t31.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerDocument, role, visible } from './aides/dom.mjs';
import { creerHud, modeleHud } from '../src/interface/hud.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import { creerSortie } from '../src/interface/reperes.js';
import { avancerPartie, creerPartie, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { lireLieu } from './aides/s1.mjs';
import { banc } from './aides/ordres-s2c1.mjs';
import { decrireManques, relever } from './aides/lexique.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\''), conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
/** Un début de partie : aucun Appel posé, trois libres. */
const nu = () => banc({ monde: { epingles: [], jetons: { libres: 3 } } });
const LIGNES = ['objectif-but', 'objectif-condition', 'objectif-etapes', 'objectif-temps', 'objectif-issue', 'objectif-barre'];
function vueDu(nom) {
  const P = creerPartie(lireLieu(nom), { graine: 1 }), l = F.creerLecteur(); let v = null; avancerPartie(P, 200);
  for (let q = prendreTrame(P); q; q = prendreTrame(P)) { v = l.lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); } return v;
}
function ecran(nom, [L, H], etat = {}) {
  const document = creerDocument(), boutons = [], hud = creerHud({ document, racine: document.body, controle: { bouton: n => { boutons.push(n); return true; } } });
  const vue = vueDu(nom), lieuEcran = ecranDuLieu(lireLieu(nom)), d = hud.disposer(L, H, { u1: true, portraitU1: true }), camera = creerCamera({ largeur: vue.W, hauteur: vue.H, j2: true }); redimensionner(camera, L, H, d.marges);
  const S = lieuEcran.sortie ? creerSortie(lieuEcran.sortie) : null; let m;
  const poser = e => { m = modeleHud({ vue, etat: e, camera, disposition: d, notions: ['appel', 'coeur'], lieuEcran, versSortie: S && S.lire(vue) }, m); hud.image(m); }; poser(etat);
  const o = role(document.body, 'objectif');
  return { o, boutons, poser, pas: S && S.lire(vue).pas, vues: () => LIGNES.filter(n => visible(role(o, n))), ligne: () => { const c = role(o, 'objectif-court'); return c && visible(c) ? net(c.textContent) : null; }, titre: () => visible(role(o, 'objectif-titre')) };
}

test('230 : au téléphone, l\'Objectif du dédale se plie à son titre et à une ligne, « Encore 151 pas · 11:40 » ; ouvert, rien ne change', () => {
  for (const t of [[390, 844], [393, 873], [412, 915], [369, 905]]) {
    const e = ecran('dedale', t, { objectifPlie: true }); assert.ok(e.pas > 100);
    assert.deepEqual([e.titre(), e.vues(), e.ligne()], [true, [], `Encore ${e.pas} pas · 11:40`], t.join(' × ')); conforme(e.ligne());
    assert.equal(e.o.getAttribute('data-plie'), '1');
    e.poser({ objectifPlie: false }); assert.deepEqual([e.titre(), e.vues(), e.ligne()], [true, ['objectif-but', 'objectif-condition', 'objectif-etapes', 'objectif-temps', 'objectif-barre'], null]); assert.equal(e.o.getAttribute('data-plie'), '0');
    e.o.declencher('click'); assert.deepEqual(e.boutons, ['plierObjectif'], 'le toucher le plie ou le rouvre');
  }
});

test('230 : au paysage, et à Carmin, il ne se plie pas : le toucher ouvre sa feuille, comme avant', () => {
  for (const [nom, t] of [['dedale', [1400, 966]], ['dedale', [823, 707]], ['carmin', [390, 844]]]) {
    const e = ecran(nom, t, { objectifPlie: true }); assert.ok(e.vues().includes('objectif-but') && e.vues().includes('objectif-barre'), `${nom} ${t}`); assert.equal(e.ligne(), null);
    assert.equal(e.o.getAttribute('data-plie'), ''); e.o.declencher('click'); assert.deepEqual(e.boutons, ['objectif']);
  }
});

test('230 : ouvert au départ, il se plie au premier ordre ; un toucher le rouvre, un autre le replie, et l\'ordre d\'après le replie ; un réglage n\'est pas un ordre', () => {
  const b = nu(), plie = () => b.etat().objectifPlie; assert.equal(plie(), false, 'ouvert au départ');
  const v = b.ctl.version(); assert.equal(b.ctl.bouton('plierObjectif'), true); assert.equal(plie(), true, 'le joueur le plie lui-même'); assert.notEqual(b.ctl.version(), v, 'l\'écran se refait'); b.ctl.bouton('plierObjectif'); assert.equal(plie(), false);
  b.ctl.bouton('pouls'); b.ctl.bouton('cran', 'cran', 2); assert.deepEqual([b.soumis.map(c => c.type), plie()], [['regler'], false], 'un réglage'); b.ctl.bouton('pouls'); b.soumis.length = 0;
  b.ordre('appel'); b.clic([60, 58]); assert.equal(b.soumis.length, 1, JSON.stringify(b.soumis)); assert.equal(plie(), true, 'plié au premier ordre');
  assert.equal(b.ctl.bouton('plierObjectif'), true); assert.equal(plie(), false, 'un toucher le rouvre'); b.attendre(20); assert.equal(plie(), false, 'il reste ouvert');
  b.ordre('appel'); b.clic([60, 46]); assert.equal(b.soumis.length, 2, JSON.stringify(b.soumis)); assert.equal(plie(), true, 'l\'ordre d\'après le replie');
});

test('230 : une partie reprise où un Appel est posé, ou un cœur envoyé, le montre plié', () => {
  assert.equal(nu().etat().objectifPlie, false);
  assert.equal(banc().etat().objectifPlie, true, 'un Appel');
  const b = nu(); b.vue.trajets[F.TJ_ETAT] = F.ETATS_TRAJET.attend; b.ctl.trame(b.vue); assert.equal(b.etat().objectifPlie, true, 'un cœur envoyé');
});
