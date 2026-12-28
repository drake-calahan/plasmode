// J3, lot T3-5, décision 259 : sous [Garde Forte], tes Tenir et ton cœur partagent le sucre. La règle d'avant servait un Tenir dès 0,25 de sucre dans la pointe, et ton cœur au-dessus de 0,45 : Tenir passait avant, sous la
// Garde qui promettait « ton cœur d'abord ». Sous [Garde Forte] seulement, une pointe qu'un Tenir sert ne puise plus qu'au-dessus du seuil de ton cœur. Rien d'autre ne change : ni les autres Gardes, ni un Appel, ni une Route.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs (série C).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, creerPartie, evenements, instantanePartie, mondeDe, restaurerPartie, soumettreJoueur } from '../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { REGLAGES } from '../src/logique/parametres.js';
import { SERVIES_CASES, SERVIES_LARGEUR, SERVIES_TICS, TYPE_ETENDUE, TYPE_TENIR } from '../src/logique/intention.js';

const [FORTE, MOYENNE, FAIBLE] = REGLAGES.garde, LAMPE = lireLieu('lampe');
// La lampe au tic 840 : ton corps touche huit cellules du deuxième flocon, et un Appel pousse ailleurs
let photo = null; jouerScripte('lampe', { graine: 4601, duree: 900, suivre: P => { if (mondeDe(P).tic === 840) photo = structuredClone(instantanePartie(P)); } });
const reprendre = () => restaurerPartie(LAMPE, structuredClone(photo));
/** La partie de la photo, un Tenir sur ce flocon à côté de l'Appel qui pousse, six secondes plus tard, à Garde Moyenne ; puis la Garde `garde`, d'un coup : au même instant, seule la règle change. */
function poser(garde) {
  const P = reprendre(), G = LAMPE.gisements[1]; soumettreJoueur(P, { type: 'appeler', x: G.x, y: G.y, typeAppel: 'gisement', ordre: 'tenir' }); avancerPartie(P, 60);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus' && e.org === 1), []); mondeDe(P).organismes[1].P.phiCoeur[0] = garde; return P;
}
/** Les pointes que ses épingles servent en un tic, tout son corps à `phi` de sucre : [celles du Tenir, celles de l'Appel]. */
function servies(P, phi) {
  const m = mondeDe(P), org = m.organismes[1], types = org.etat.intentions.map(t => t.type); assert.equal(m.tic % SERVIES_TICS, 0); assert.deepEqual(types, [TYPE_ETENDUE, TYPE_TENIR]); for (let k = 0; k < org.n; k++) m.phi[0][org.liste[k]] = phi;
  const c = (Math.floor(m.tic / SERVIES_TICS) % SERVIES_CASES) * SERVIES_LARGEUR; avancerPartie(P, 1); return [org.serviesEpingles[c + 2], org.serviesEpingles[c + 1]];
}
const PHI = [0.2, 0.3, 0.44, 0.5], AVANT = [false, true, true, true];

test('259 : sous [Garde Forte], une pointe de Tenir ne se sert qu\'au-dessus du seuil de ton cœur ; aux autres Gardes, comme avant, dès 0,25', () => {
  const de = garde => PHI.map(phi => servies(poser(garde), phi)[0] > 0);
  assert.deepEqual(de(FORTE), [false, false, false, true]); assert.deepEqual(de(MOYENNE), AVANT); assert.deepEqual(de(FAIBLE), AVANT);
});
test('259 : servie, elle ne prend que ce qui dépasse ce seuil : à 0,5 de sucre, cinq fois moins qu\'avant ; l\'Appel d\'à côté, autant qu\'avant', () => {
  const pris = garde => { const P = poser(garde), m = mondeDe(P), org = m.organismes[1], chantier = () => { let t = 0; for (let k = 0; k < org.n; k++) t += m.chantier[0][org.liste[k]]; return t; }, avant = chantier(); assert.deepEqual(servies(P, 0.5), [3, 1]); return chantier() - avant; };
  // trois pointes de Tenir à 0,5 − 0,45 et une d'Appel à 0,5 − 0,25, contre quatre à 0,5 − 0,25
  assert.ok(Math.abs(pris(FORTE) / pris(MOYENNE) - (3 * 0.05 + 0.25) / (4 * 0.25)) < 0.01); assert.equal(pris(FAIBLE), pris(MOYENNE));
});
test('259 : un Appel ne partage pas, à toute Garde : à côté d\'un Tenir qui attend, ses pointes se servent dès 0,25, comme avant', () => {
  for (const garde of [FORTE, MOYENNE, FAIBLE]) assert.deepEqual(PHI.map(phi => servies(poser(garde), phi)[1] > 0), AVANT, `${garde}`);
});
test('259 : la règle suit ton Tenir et ta Garde : [Garde Forte] quittée, ou le Tenir levé, tout redevient comme avant', () => {
  const seuils = P => { avancerPartie(P, 10); const m = mondeDe(P), org = m.organismes[1]; return [[...m.travail.phiEpingle], org.etat.intentions.map(t => t.type), org.P.phiPointe]; };
  const P = poser(FORTE), p = 0.25; assert.deepEqual(seuils(P), [[p, p, FORTE, p, p, p, p], [TYPE_ETENDUE, TYPE_TENIR], p]);
  soumettreJoueur(P, { type: 'regler', parametre: 'garde', valeur: MOYENNE }); avancerPartie(P, 60); assert.deepEqual(seuils(P)[0], Array(7).fill(p));
  const Q = poser(FORTE); soumettreJoueur(Q, { type: 'rappeler', epingle: mondeDe(Q).organismes[1].etat.intentions[1].n }); const [s, types] = seuils(Q); assert.ok(!types.includes(TYPE_TENIR)); assert.deepEqual(s, Array(7).fill(p));
});
// (docs/v2/s1/lot-t3-5.md, § 6) Un Carmin d'essai, Tenir ouvert et service relatif, y perdait 5 P sur 33 à deux Tenir sous [Garde Forte]. Le lieu ouvre Tenir depuis la décision 256 et a le service relatif depuis la décision 279 (a) (lot T3-6) :
// la règle y vaut donc, comme à Premier contact. Forme d'avant : « à Carmin, rien ne change : (…) sa règle de service ne donne d'épingle à aucune pointe », `[L.aides.includes('tenir'), L.service]` = [true, undefined], et aucun rang.
test('259, 279 (a) : à Carmin, la règle vaut comme à Premier contact : sous [Garde Forte], les deux Tenir attendent le seuil du cœur, l\'Appel d\'à côté non', () => {
  let lus = 0, rangs = 0; const lire = m => { const org = m.organismes[1]; if (m.tic % 60 !== 0 || org.etat.intentions.length === 0) return; lus++; for (let k = 0; k < org.epingleDe.length; k++) rangs += org.epingleDe[k]; };
  const L = lireLieu('carmin'), P = creerPartie(L, { graine: 4601 }), m = mondeDe(P); assert.deepEqual([L.aides.includes('tenir'), L.service], [true, 'relatif']);
  soumettreJoueur(P, { type: 'regler', parametre: 'garde', valeur: FORTE }); soumettreJoueur(P, { type: 'appeler', x: L.gisements[7].x, y: L.gisements[7].y, typeAppel: 'etendue' }); for (const dx of [0, 3]) soumettreJoueur(P, { type: 'appeler', x: L.depart.x + dx, y: L.depart.y, typeAppel: 'etendue', ordre: 'tenir' });
  for (let t = 0; t < 1200; t++) { avancerPartie(P, 1); lire(m); }
  const types = m.organismes[1].etat.intentions.map(t => t.type), seuils = [...m.travail.phiEpingle].slice(1, types.length + 1); assert.equal(types.filter(t => t === TYPE_TENIR).length, 2); assert.equal(m.organismes[1].P.phiCoeur[0], FORTE);
  assert.ok(lus >= 15 && rangs > 0, `${lus}, ${rangs}`); assert.deepEqual(seuils, types.map(t => t === TYPE_TENIR ? FORTE : 0.25));
});
