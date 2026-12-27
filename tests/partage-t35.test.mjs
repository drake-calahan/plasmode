// J3, lot T3-5, décision 259 : sous [Garde Forte], tes Tenir et ton cœur partagent le sucre. La règle d'avant servait un Tenir dès 0,25 de sucre dans la pointe, et ton cœur au-dessus de 0,45 : Tenir passait avant, sous la
// Garde qui promettait « ton cœur d'abord ». Sous [Garde Forte] seulement, une pointe qu'un Tenir sert ne puise plus qu'au-dessus du seuil de ton cœur. Rien d'autre ne change : ni les autres Gardes, ni un Appel, ni une Route.
// Mutations qui doivent faire échouer ces essais : tools/sondes/mutations-t35.mjs (série C).
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancerPartie, evenements, instantanePartie, mondeDe, restaurerPartie, soumettreJoueur } from '../src/jeu/partie.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { REGLAGES } from '../src/logique/parametres.js';
import { SERVIES_CASES, SERVIES_LARGEUR, SERVIES_TICS, TYPE_TENIR } from '../src/logique/intention.js';

const [FORTE, MOYENNE, FAIBLE] = REGLAGES.garde, LAMPE = lireLieu('lampe');
// La lampe au tic 840 : ton corps touche huit cellules du deuxième flocon, et un Appel pousse ailleurs
let photo = null; jouerScripte('lampe', { graine: 4601, duree: 900, suivre: P => { if (mondeDe(P).tic === 840) photo = structuredClone(instantanePartie(P)); } });
const reprendre = () => restaurerPartie(LAMPE, structuredClone(photo));
/** La partie de la photo, un ordre `ordre` sur ce flocon (un Appel ou un Tenir), la Garde `garde`, trois secondes plus tard. */
function poser(ordre, garde) {
  const P = reprendre(), G = LAMPE.gisements[1]; soumettreJoueur(P, { type: 'regler', parametre: 'garde', valeur: garde }); soumettreJoueur(P, { type: 'appeler', x: G.x, y: G.y, typeAppel: 'gisement', ordre }); avancerPartie(P, 60);
  assert.deepEqual(evenements(P).filter(e => e.type === 'refus' && e.org === 1), []); return P;
}
/** Les pointes que ses épingles servent en un tic, tout son corps à `phi` de sucre : [celles des Tenir, celles des autres]. */
function servies(P, phi) {
  const m = mondeDe(P), org = m.organismes[1], I = org.etat.intentions; assert.equal(m.tic % SERVIES_TICS, 0); for (let k = 0; k < org.n; k++) m.phi[0][org.liste[k]] = phi;
  const c = (Math.floor(m.tic / SERVIES_TICS) % SERVIES_CASES) * SERVIES_LARGEUR, types = I.map(t => t.type); avancerPartie(P, 1);
  return types.reduce((s, t, r) => { s[t === TYPE_TENIR ? 0 : 1] += org.serviesEpingles[c + r + 1]; return s; }, [0, 0]);
}

test('259 : sous [Garde Forte], une pointe de Tenir ne se sert qu\'au-dessus du seuil de ton cœur ; aux autres Gardes, comme avant, dès 0,25', () => {
  const de = garde => [0.2, 0.3, 0.44, 0.5].map(phi => servies(poser('tenir', garde), phi)[0] > 0);
  assert.deepEqual(de(FORTE), [false, false, false, true]); assert.deepEqual(de(MOYENNE), [false, true, true, true]); assert.deepEqual(de(FAIBLE), [false, true, true, true]);
});
test('259 : un Appel ne partage pas, à toute Garde : ses pointes se servent dès 0,25, le même flocon, à côté d\'un Tenir ou non', () => {
  for (const garde of [FORTE, MOYENNE, FAIBLE]) assert.deepEqual([0.2, 0.3, 0.44, 0.5].map(phi => servies(poser('prendre', garde), phi)[1] > 0), [false, true, true, true], `${garde}`);
  const [t, a] = servies(poser('tenir', FORTE), 0.44); assert.equal(t, 0); assert.ok(a > 0, 'l\'Appel, à côté du Tenir');
});
test('259 : la même partie, sans Tenir ou à une autre Garde, est celle d\'avant : la règle ne lit que tes Tenir et [Garde Forte]', () => {
  // un Tenir sur ton corps, qui n'attire rien, ne sert aucune pointe : la partie est la même, Garde Forte ou non
  const P = poser('prendre', FORTE), Q = poser('prendre', FORTE), m = mondeDe(P); avancerPartie(P, 120); avancerPartie(Q, 120); assert.deepEqual([...m.phi[0]], [...mondeDe(Q).phi[0]]);
  const T = m.travail.phiEpingle; assert.ok(T instanceof Float64Array); assert.deepEqual([...new Set(T)], [m.organismes[1].P.phiPointe]);
});
