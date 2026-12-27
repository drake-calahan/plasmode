// J3, lot T3-1 (décision 230 f) : rien ne part seul au Dédale. La Curiosité y est au plus bas au départ : sans Appel, ton corps attend ; tu la montes si tu veux explorer. [D'abord] et [Tenir] s'ouvrent,
// comme à Premier contact (158 b), avec le service relatif et l'usure à 300 dont ils dépendent. L'Appel droit, que la décision demandait aussi, n'y est pas : il fait perdre les quatre joueurs mesurés
// (docs/v2/s1/releves/t31-regles.jsonl, 120 graines par paires ; docs/v2/s1/lot-t3-1.md).
// Mutations qui doivent faire échouer ces essais : la Curiosité à 1 ; [Tenir] ou [D'abord] fermé ; le service « max » ; l'usure ôtée ; l'Appel droit posé. (tools/sondes/mutations-t31.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';
import { creerCamera, redimensionner } from '../src/interface/camera.js';
import { casesBarre } from '../src/interface/ordres.js';
import { disposition, modeleHud } from '../src/interface/hud.js';
import { ecranDuLieu } from '../src/jeu/page.js';
import { compter } from '../tools/sondes/regles-t30.mjs';
import { lieuDe } from '../tools/sondes/regles-t31.mjs';
import { lireLieu } from './aides/s1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' ').replaceAll('’', '\'');
/** `n` tics du lieu `d` sans un ordre : [cellules parties seules, la dernière vue]. */
function sansOrdre(d, n) {
  const P = creerPartie(d, { graine: 1 }), l = F.creerLecteur(), c = compter(P); evenements(P); let v = null;
  for (let k = 0; k < n; k++) { avancerPartie(P, 1); c.voir(evenements(P)); }
  for (let q = prendreTrame(P); q; q = prendreTrame(P)) { v = l.lire(q.buffer.slice(0)); rendreTrame(P, q.buffer); }
  return { seules: c.rendre().seules, v, P };
}

test('230 (f) : au Dédale, sans un ordre, aucune cellule ne part ; l\'écran dit que ton corps attend ; la Curiosité se monte, et il explore', () => {
  const { seules, v, P } = sansOrdre(lireLieu('dedale'), 600); assert.equal(seules, 0, 'rien ne part seul'); assert.ok(sansOrdre(lieuDe('base'), 600).seules > 0, 'la contre-épreuve : la Curiosité à 1');
  const camera = creerCamera({ largeur: 124, hauteur: 124, j2: true }), D = disposition(1400, 966, { j2: true, u1: true }); redimensionner(camera, 1400, 966, D.marges);
  const m = modeleHud({ vue: v, etat: {}, camera, disposition: D, notions: [], lieuEcran: ecranDuLieu(lireLieu('dedale')) }); assert.match(net(m.etatCorps?.texte), /^Aucun Appel : ton corps attend/);
  const c = compter(P); soumettreJoueur(P, { type: 'regler', parametre: 'curiosite', valeur: 1 }); for (let k = 0; k < 600; k++) { avancerPartie(P, 1); c.voir(evenements(P)); } assert.ok(c.rendre().seules > 0, 'le joueur la monte');
});

test('230 (f) et 158 (b) : [D\'abord] et [Tenir] sont ouverts au Dédale, dans la barre de Premier contact, aux trois tailles', () => {
  const d = lireLieu('dedale'), contact = lireLieu('contact'); assert.deepEqual(d.ordres, contact.ordres, 'les mêmes ordres'); assert.ok(d.notions.includes('priorite') && d.aides.includes('tenir')); assert.equal(d.service, 'relatif'); assert.equal(d.usure, 300);
  const barre = casesBarre([...d.notions, ...d.aides]), noms = ['appel', 'dabord', 'tenir', 'route', 'relier', 'coeur', 'lame']; assert.deepEqual(barre.map(c => c.nom), noms);
  for (const [L, H] of [[1400, 966], [823, 707], [390, 844]]) { const D = disposition(L, H, { j2: true, u1: true, portraitU1: false, barre, carnetPage: true }); for (const n of noms) { const p = D.places.cases[n]; assert.ok(p && Math.min(p.l, p.h) >= 48 && p.x >= 0 && p.x + p.l <= L, `${L} : ${n} ${JSON.stringify(p)}`); } }
  // un Tenir s'y pose
  const P = creerPartie(d, { graine: 1 }); avancerPartie(P, 60); const tenir = () => { evenements(P); soumettreJoueur(P, { type: 'appeler', x: 62, y: 62, ordre: 'tenir' }); avancerPartie(P, 1); return evenements(P).filter(e => e.type === 'commandeRefusee').length; }; assert.equal(tenir(), 0); assert.ok(mondeDe(P).organismes[1].etat.intentions.some(e => e.x === 62 && e.y === 62), 'posé');
});

test('230 (f) : ce que les paires disent : sans l\'Appel droit, aucun des quatre joueurs n\'y perd ; avec lui, ils perdent, et le lieu ne l\'a pas', () => {
  assert.equal(lireLieu('dedale').appelDroit, undefined);
  const L = readFileSync(new URL('../docs/v2/s1/releves/t31-regles.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l)), de = (j, r) => L.find(l => l.joueur === j && l.regle === r);
  for (const j of ['scripte', 'route', 'ecran', 'laroute']) {
    const s = de(j, 'sansDroit'), t = de(j, 'toutes'); assert.equal(s.parties, 120); assert.ok(s.p >= 0.05 && s.gagnees >= de(j, 'base').gagnees - 1, `${j} : ${s.gagnees}`); assert.equal(s.seules, 0);
    assert.ok(t.moins > t.plus && t.p < 0.05, `${j} : toutes, ${t.gagnees}`); assert.ok(de(j, 'droit').gagnees < de(j, 'base').gagnees, `${j} : droit`);
  }
});
