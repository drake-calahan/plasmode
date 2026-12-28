// Lot I4, décision 116 (e) (cahier du jalon 3, § 0.27) : « la page doit passer `contres` à creerCampagne ». La table des
// contre-allèles de J3-26 (partie 2 § 3.7 ; lot R5 ; assets/arene/contres.json, lot E7, pas encore écrit) est branchée de
// la page à la partie : creerSeance({ contres }) la donne à creerCampagne (campagne neuve et [Rejouer l'acte]) et à la
// campagne relue d'un bloc ; la partie du rang (nouvellePartie) la reçoit, comme partieDuLieu de campagne.js. principal.js
// la charge (assets/arene/contres.json s'il existe, null sinon).
// Mesure : les lieux factices de l'acte II de tests/campagne-rivales.test.mjs (copiés dans tests/aides/lieux-acte2.mjs) ;
// le Lichen de Trois cœurs (rang 7) revient de Mer de sel : avec la table, la partie de la séance porte son contre, comme
// partieDuLieu ; sans table, rien. Mutations qui doivent faire échouer l'essai : `contres` oublié à creerCampagne de la
// séance ; oublié à creerPartie de nouvellePartie ; oublié à la campagne relue d'un bloc.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerSeance, chargerContres } from '../src/jeu/page.js';
import { creerCampagne, partieDuLieu, ecrireBlocCampagneII, TAILLE_BLOC_CAMPAGNE_II } from '../src/jeu/campagne.js';
import { mondeDe } from '../src/jeu/partie.js';
import { LIEUX_FACTICES, porteFinLampe, rivaleDe, jouerJusqua } from './aides/lieux-acte2.mjs';

const CONTRES = { reseau: { locus: 0, allele: 1 }, predation: { locus: 1, allele: 1 }, alliance: { locus: 2, allele: 1 }, sobriete: { locus: 3, allele: 1 } };
const PROFIL = [4, 2, 1, 3, 5, 0, 4, 1, 0, 0, 1, 0];   // la famille dominante a un contre (campagne-rivales, J3-26 (3))

test('décision 116 (e) : creerSeance({ contres }) les passe à la campagne (neuve, [Rejouer l\'acte], relue d\'un bloc) et à la partie du rang', () => {
  const S = creerSeance({ lieux: LIEUX_FACTICES, graine: 24, campagne: true, contres: CONTRES });
  assert.equal(S.campagne().contres, CONTRES, 'campagne neuve');
  S.rejouerActe();
  assert.equal(S.campagne().contres, CONTRES, '[Rejouer l\'acte]');
  assert.equal(creerSeance({ lieux: LIEUX_FACTICES, graine: 24, campagne: true }).campagne().contres, null, 'sans table : null');
  // la campagne entrée à Trois cœurs (rang 7) par Carmin et Mer de sel, le Lichen rencontré : son bloc relu par la séance
  const c = creerCampagne({ graine: 24, lieux: LIEUX_FACTICES, contres: CONTRES });
  c.rang = 4; c.porte = { ...porteFinLampe(), profil: PROFIL };
  jouerJusqua(c, 7);
  const attendu = rivaleDe(mondeDe(partieDuLieu(c)), 4).genome;
  assert.ok(attendu.some(v => v !== 0), 'partieDuLieu pose le contre (J3-26 (3))');
  const b = new Uint8Array(TAILLE_BLOC_CAMPAGNE_II);
  ecrireBlocCampagneII(c, new DataView(b.buffer), 0);
  const avec = creerSeance({ lieux: LIEUX_FACTICES, bloc: b, contres: CONTRES }), sans = creerSeance({ lieux: LIEUX_FACTICES, bloc: b });
  assert.equal(avec.rang(), 7);
  assert.equal(avec.campagne().contres, CONTRES, 'campagne relue d\'un bloc');
  assert.deepEqual([...rivaleDe(mondeDe(avec.partie()), 4).genome], [...attendu], 'la partie de la séance porte le contre, comme partieDuLieu');
  assert.ok(rivaleDe(mondeDe(sans.partie()), 4).genome.every(v => v === 0), 'sans table : génome sauvage');
});

test('décision 116 (e) : chargerContres lit assets/arene/contres.json, et rend null quand il manque ou ne se lit pas', async () => {
  const lus = [];
  const ok = async u => { lus.push(String(u)); return { ok: true, json: async () => CONTRES }; };
  assert.deepEqual(await chargerContres(ok), CONTRES);
  assert.match(lus[0], /assets\/arene\/contres\.json$/);
  assert.equal(await chargerContres(async () => ({ ok: false, json: async () => ({}) })), null, '404 : null');
  assert.equal(await chargerContres(async () => { throw new Error('réseau'); }), null, 'erreur : null');
});
