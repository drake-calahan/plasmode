// Lot T3-6, décision 276 (b) du J3 (cahier, § 0.158 ; docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet ») : les trois joueurs neufs ont perdu 8 à 16 P en un pouls sans un mot, le prix de la chair de leurs Citernes. La fiche
// le dit avant de confirmer, avec ce que le stock perdra ensuite ; elle dit ensuite ce que la Citerne garde. Mutations : tools/sondes/mutations-t36.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { apercuCiterne } from '../src/logique/organes/vouer.js';
import { SO_LARGEUR, S_ETAT, S_N, ETATS_SITE, CELLULES_SITE } from '../src/logique/organes/sites-organe.js';
import { COMMANDES } from '../src/logique/commandes.js';
import { empreinteMonde } from '../src/logique/monde.js';
import { lancerFantome, avancerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { creerLecteur, AA_CODE, AA_COUT, AA_K2, AA_Y, BP_STOCK_P, SG_LIGNES, SG_LARGEUR, SG_VOCATION } from '../src/interface/lecteur-trame.js';
import { texteFantome } from '../src/interface/hud.js';
import { organeCompte } from '../src/interface/vue-ecran.js';
import { feuilleOrgane, prixCiterne } from '../src/interface/textes/acte2.js';
import { prendreTrame, rendreTrame, instantanePartie, restaurerPartie, avancerPartie, soumettreJoueur, mondeDe } from '../src/jeu/partie.js';
import { lireLieu } from '../tools/automates/scriptes.mjs';
import * as T34 from '../tools/sondes/carmin-t34.mjs';

const JEU = 'sud-f60h75b65k-relais-t78-d30-pare-coud-fuit-s90-relie-va-tranche', net = t => t.replace(/ /g, ' ');
// une partie du joueur à l'écran, à la seconde où il voue sa Citerne : la partie d'avant l'ordre, et le site
let AVANT = null;
function avant() {
  if (AVANT !== null) return AVANT; let photo = null, site = -1;
  T34.jouer('ecran', 'livre', 5202, { jeu: JEU, duree: 3000, voirChaque: (P, m, ev) => { if (site >= 0) return; const v = ev.find(e => e.type === 'voeu' && e.org === 1); if (v !== undefined) { site = v.site; return; } if (m.tic % 10 === 0) photo = structuredClone(instantanePartie(P)); } });
  assert.ok(site >= 0, 'il voue une Citerne'); AVANT = { photo, site }; return AVANT;
}
const refaire = () => restaurerPartie(lireLieu('carmin'), structuredClone(avant().photo));

test('276 (b) : le prix annoncé est celui que le stock paie, à 10 % près ; ce qu\'il perd ensuite par pouls aussi ; le lire ne change rien', () => {
  const { site } = avant(), P = refaire(), m = mondeDe(P), J = m.organismes[1], q = new Float64Array(3), e = empreinteMonde(m); assert.ok(apercuCiterne(m, J, site, q)); assert.equal(empreinteMonde(m), e);
  const [prix, perd, perdra] = q, paye0 = J.etat.cumul.construit[1]; soumettreJoueur(P, { type: 'vouer', site, carte: 'citerne' });
  let t = 0; while (t++ < 600 && J.sitesOrgane[site * SO_LARGEUR + S_ETAT] !== ETATS_SITE.actif) avancerPartie(P, 1); avancerPartie(P, 60);
  const paye = J.etat.cumul.construit[1] - paye0; assert.ok(prix > 2 && Math.abs(prix - paye) <= 0.1 * paye, `annoncé ${prix}, payé ${paye}`);
  // cinq pouls plus tard : la part du stock perdue par pouls, pourriture et entretien des organes, contre celle annoncée
  avancerPartie(P, 300 + (60 - m.tic % 60) % 60); const c = J.etat.cumul, l = () => c.perissable[1] + c.entretien[1], l0 = l(), s0 = J.etatJ2.budget[BP_STOCK_P]; avancerPartie(P, 60); const vrai = (l() - l0) / ((s0 + J.etatJ2.budget[BP_STOCK_P]) / 2), dit = perdra / refaireStock();
  assert.ok(Math.abs(dit - vrai) <= 0.1 * vrai, `annoncé ${dit}, vrai ${vrai}`); assert.ok(perdra < perd && perdra > 0.8 * perd, `${perd} puis ${perdra}`);
});
const refaireStock = () => mondeDe(refaire()).organismes[1].etatJ2.budget[BP_STOCK_P];

test('276 (b) : l\'aperçu d\'un vœu porte ces trois nombres au champ 45, et l\'écran les dit avant [Confirmer] ; un autre organe n\'en promet aucun', () => {
  const { site } = avant(), P = refaire(), q = new Float64Array(3); apercuCiterne(mondeDe(P), mondeDe(P).organismes[1], site, q);
  const c = { type: 'vouer', site, carte: 'citerne' }, F = lancerFantome(P, c); while (!avancerFantome(F, 1e9).fini); ecrireFantome(P, F); const t = prendreTrame(P), v = creerLecteur().lire(t.buffer), A = v.apercuActe;
  assert.deepEqual([A[AA_CODE], A[AA_COUT], A[AA_K2], A[AA_Y]], [COMMANDES.vouer, ...[...q].map(x => Math.round(1000 * x))]);
  const dit = net(texteFantome(v, c)); assert.ok(dit.includes(net(prixCiterne(q[0], q[1], q[2]))), dit); assert.doesNotMatch(dit, /ton sucre ne change pas/); rendreTrame(P, t.buffer);
});

test('276 (b), 279 (d) : les mots, en P, une décimale ; en construction, des cellules et non des millièmes ; active, ce qu\'elle garde et ce que cela perdrait ailleurs', () => {
  assert.equal(net(prixCiterne(4.12, 5.24, 5.08)), 'prend environ 4 P à ton stock ; il en perd ensuite 5,1 par pouls au lieu de 5,2');
  assert.equal(net(prixCiterne(8.3, 7.1, 6.62)), 'prend environ 8 P à ton stock ; il en perd ensuite 6,6 par pouls au lieu de 7,1');
  const f = o => { const g = feuilleOrgane({ vocation: 1, etat: 2, construit: 222, ...o }); return [g.vu, g.pourquoi].map(l => l.map(net)); };
  assert.deepEqual(f({ faites: 2, cellules: 9, garde: 0 })[0], ['Citerne · en construction', '2 cellules sur 9']);
  const [vu, pourquoi] = f({ etat: 3, construit: 1000, faites: 9, cellules: 9, garde: 10.2 }); assert.deepEqual(vu, ['Citerne · actif', '9 cellules sur 9']);
  assert.deepEqual(pourquoi, ['Elle garde 10 P. Il en pourrit 0,5 par pouls ; hors d\'elle, ce serait 1,1.']);
});

test('279 (d), 276 (b) : sur une vraie partie, la fiche compte les cellules de la Citerne, en construction puis active, et le P qu\'elles gardent', () => {
  const { site } = avant(), P = refaire(), J = mondeDe(P).organismes[1], rang = v => { for (let r = 0; r < SG_LIGNES; r++) if (v.sitesOrgane[r * SG_LARGEUR + SG_VOCATION] === 1) return r; return -1; };
  const voir = f => { const t = prendreTrame(P), v = creerLecteur().lire(t.buffer), r = rang(v), q = r < 0 ? null : f(organeCompte(v, r)); rendreTrame(P, t.buffer); return q; }, etat = () => J.sitesOrgane[site * SO_LARGEUR + S_ETAT];
  soumettreJoueur(P, { type: 'vouer', site, carte: 'citerne' }); let milieu = null, t = 0;
  while (t++ < 600 && etat() !== ETATS_SITE.actif) { avancerPartie(P, 1); if (t % 10 === 0) { const q = voir(x => x); if (q !== null && q.faites < q.cellules && etat() === ETATS_SITE.construction) milieu = q; } }
  assert.ok(milieu !== null && milieu.cellules >= 5, 'en construction'); avancerPartie(P, 300); const fin = voir(x => x), m = mondeDe(P), n = J.sitesOrgane[site * SO_LARGEUR + S_N]; let vraies = 0, garde = 0;
  for (let k = 0; k < n; k++) { const i = J.sitesOrganeCellules[site * CELLULES_SITE + k]; if (m.proprio[i] !== 1 || m.typeTissu[i] !== 1) continue; vraies++; garde += (J.P.capacite[1] * m.m[i] + J.P.capaciteVeine[1] * m.vol[i]) * m.facteurC[i] * m.phi[1][i] + m.provision[1][i]; }
  assert.deepEqual([fin.faites, fin.cellules], [vraies, vraies]); assert.ok(garde > 1 && Math.abs(fin.garde - garde) < 1e-3, `${fin.garde} P gardés, ${garde} vrais`);
});
