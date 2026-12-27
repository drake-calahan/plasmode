// J3, lot T3-5, décision 259 : sous [Garde Forte], tes Tenir et ton cœur partagent le sucre. La règle d'avant servait un Tenir dès 0,25 de sucre dans la pointe, et ton cœur au-dessus de 0,45 : Tenir passait avant, sous la
// Garde qui promettait « ton cœur d'abord ». Sous [Garde Forte] seulement, une pointe qu'un Tenir sert ne puise plus qu'au-dessus du seuil de ton cœur. Rien d'autre ne change : ni les autres Gardes, ni un Appel, ni une Route.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs (série C).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, evenements, instantanePartie, mondeDe, restaurerPartie, soumettreJoueur } from '../src/jeu/partie.js';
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
test('259 : un Appel ne partage pas, à toute Garde : à côté d\'un Tenir qui attend, ses pointes se servent dès 0,25, comme avant', () => {
  for (const garde of [FORTE, MOYENNE, FAIBLE]) assert.deepEqual(PHI.map(phi => servies(poser(garde), phi)[1] > 0), AVANT, `${garde}`);
});
test('259 : la règle suit ton Tenir et ta Garde : [Garde Forte] quittée, ou le Tenir levé, tout redevient comme avant', () => {
  const seuils = P => { avancerPartie(P, 10); const m = mondeDe(P), org = m.organismes[1]; return [[...m.travail.phiEpingle], org.etat.intentions.map(t => t.type), org.P.phiPointe]; };
  const P = poser(FORTE), p = 0.25; assert.deepEqual(seuils(P), [[p, p, FORTE, p, p, p, p], [TYPE_ETENDUE, TYPE_TENIR], p]);
  soumettreJoueur(P, { type: 'regler', parametre: 'garde', valeur: MOYENNE }); avancerPartie(P, 60); assert.deepEqual(seuils(P)[0], Array(7).fill(p));
  const Q = poser(FORTE); soumettreJoueur(Q, { type: 'rappeler', epingle: mondeDe(Q).organismes[1].etat.intentions[1].n }); const [s, types] = seuils(Q); assert.ok(!types.includes(TYPE_TENIR)); assert.deepEqual(s, Array(7).fill(p));
});
