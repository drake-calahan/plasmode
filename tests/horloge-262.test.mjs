// Décision 262 (b) du cahier du J3 (lot T2b-23), la règle : à 0:00, une merci ouverte retient la fin du lieu.
// Tant que « Dévorer ou épargner ? » attend ta réponse, le lieu n'est pas perdu. Tu réponds, et il est gagné au tic même ; ou la merci se referme, et il est perdu aussitôt. Une réponse donnée dans la dernière
// seconde gagne aussi. Forme d'avant : la fin datée tombait au tic fin − 1 quoi qu'il arrive ; une réponse donnée dans les neuf tics d'avant ne se lisait qu'à l'évaluation d'après (tic ≡ 0), une fois perdu.
// Elle ne vaut que là où la réponse donne la victoire : l'objectif rivale, un cœur de la rivale visée, un acte encore permis, une merci ouverte à 0:00 au plus tard.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b23.mjs, H.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancer, instantane, restaurer } from '../src/logique/monde.js';
import { chargerLieu } from '../src/logique/lieux/charger.js';
import { creerCorps, mourir, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { placerCoeur } from '../src/logique/coeur.js';
import { MERCI } from '../src/logique/traiter.js';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')), FIN = 40, DERNIER = FIN - 1;
/** Premier contact, qui finit au tic 40 : 0:00 à la fin du tic 39, comme 5 999 au vrai lieu. Au tic `tic`, le joueur a le cœur d'Azur à sa merci, ouverte au tic `depuis`. */
function lieu({ nom = 'contact', fin = FIN, notions, actes, tic = 31, depuis = 31, org = 2, attaquant = 1, merci = true } = {}) {
  const monde = chargerLieu({ ...lire(nom), fin }, { graine: 1 }); if (notions) monde.notions = notions; if (actes) monde.etatJ2.lieu.actes = actes;
  while (monde.tic < tic) avancer(monde);
  if (merci) ouvrir(monde, { depuis, org, attaquant }); return monde;
}
function ouvrir(monde, { depuis, org = 2, attaquant = 1, coeur = 0 }) { const l = monde.etatJ2.mercis.find(m => m.org === 0); Object.assign(l, { org, coeur, attaquant, compte: MERCI.pas, siege: 0, redescend: 0, fin: depuis + MERCI.duree }); return l; }
/** Une seconde rivale, de la souche `s` : une goutte de cinq cellules sur la maille libre, et son cœur. */
function seconde(m, s) {
  const c = creerCorps(m, { nom: 'autre' }), W = m.L; c.etatJ2.souche = s; let i = 0; while (m.mur[i] || m.proprio[i] || ![1, W, -1, -W].every(d => i + d >= 0 && !m.mur[i + d] && !m.proprio[i + d])) i++;
  for (const d of [0, 1, W, -1, -W]) naitre(m, c, i + d, 3); placerCoeur(m, c, i); return c;
}
const issue = m => { const I = m.etat.lieu.issue; return [I.etat, I.cause, I.tic]; }, jusqua = (m, t) => { while (m.tic <= t) avancer(m); return issue(m); };
const repondre = (m, acte) => m.executeurs.traiter(m, { type: 'traiter', org: 1, cible: 2, acte }), EN_COURS = ['enCours', null, -1], PERDU = t => ['perdu', 'finDatee', t], GAGNE = t => ['gagne', 'objectif', t];

test('262 b : sans merci à 0:00, le lieu est perdu au tic fin − 1, comme avant', () => {
  assert.deepEqual(jusqua(lieu({ merci: false }), DERNIER), PERDU(DERNIER));
});

test('262 b : à 0:00, ta merci retient la fin ; ta réponse, à n\'importe quel tic d\'après, gagne au tic même', () => {
  for (const acte of ['devorer', 'epargner']) for (const t of [DERNIER + 1, DERNIER + 57]) {
    const m = lieu(); assert.deepEqual(jusqua(m, DERNIER), EN_COURS, 'rien n\'est perdu à 0:00'); assert.deepEqual(jusqua(m, t - 1), EN_COURS);
    repondre(m, acte); assert.deepEqual(jusqua(m, t), GAGNE(t), `${acte}, tic ${t}`);
    assert.equal(m.evenements.filter(e => e.type === 'lieuPerdu').length, 0);
  }
});

test('262 b : la merci qui se referme après 0:00 perd le lieu aussitôt', () => {
  const m = lieu(), fin = 31 + MERCI.duree; assert.deepEqual(jusqua(m, fin - 1), EN_COURS); assert.deepEqual(jusqua(m, fin), PERDU(fin), 'au tic même où elle se referme');
  assert.deepEqual(m.evenements.filter(e => e.type === 'merciLeve' || e.type === 'lieuPerdu').map(e => [e.type, e.tic]), [['merciLeve', fin], ['lieuPerdu', fin]]);
  assert.deepEqual(jusqua(m, fin + 20), PERDU(fin)); assert.equal(m.evenements.filter(e => e.type === 'lieuPerdu').length, 1);
});

test('262 b : une réponse donnée dans la dernière seconde, avant 0:00, gagne à 0:00', () => {
  for (const acte of ['devorer', 'epargner']) { const m = lieu({ tic: 34 }); repondre(m, acte); assert.deepEqual(jusqua(m, DERNIER), GAGNE(DERNIER), acte); }
});

test('262 b : une merci ouverte au tic de 0:00 le retient ; une merci ouverte après ne le prolonge pas', () => {
  const m = lieu({ tic: DERNIER, depuis: DERNIER }); assert.deepEqual(jusqua(m, DERNIER + MERCI.duree - 1), EN_COURS); assert.deepEqual(jusqua(m, DERNIER + MERCI.duree), PERDU(DERNIER + MERCI.duree));
  // elle a deux cœurs : la merci sur l'autre, ouverte à 0:00 passé, ne retient rien, sans quoi le lieu pourrait ne pas finir
  const d = lieu(), b = d.organismes[2], c = b.liste.slice(0, b.n).find(i => i !== b.etat.coeurs[0].cellule); b.etat.coeurs.push(nouveauCoeur(d.K, c, 0, 0)); d.tissu[c] = 1;
  jusqua(d, DERNIER + 20); ouvrir(d, { depuis: DERNIER + 20, coeur: 1 }); const fin = 31 + MERCI.duree; assert.deepEqual(jusqua(d, fin - 1), EN_COURS); assert.deepEqual(jusqua(d, fin), PERDU(fin));
});

test('262 b : rien ne retient la fin là où ta réponse ne donnerait pas la victoire', () => {
  const perd = (o, dit, avant = () => {}) => { const m = lieu(o); avant(m); assert.deepEqual(jusqua(m, DERNIER), PERDU(DERNIER), dit); };
  perd({ org: 1, attaquant: 2 }, 'la merci d\'Azur sur ton cœur'); perd({ notions: ['appel', 'morsure'] }, 'Traiter fermé'); perd({ nom: 'lampe' }, 'La lampe : la réponse n\'y gagne pas');
  perd({ actes: ['epargner'] }, 'déjà épargnée, et Dévorer fermé : plus de choix', m => { m.etat.lieu.objectif.souche = 3; const c = seconde(m, 3); c.etatJ2.epargnee = false; m.organismes[2].etatJ2.epargnee = true; });
  perd({ attaquant: 3 }, 'une autre rivale a son cœur à merci', m => seconde(m, 4)); perd({}, 'un compte qui monte n\'est pas une merci', m => { Object.assign(m.etatJ2.mercis[0], { compte: 3, fin: -1 }); });
  perd({}, 'une autre rivale que celle de l\'objectif', m => { seconde(m, 2); m.organismes[2].etatJ2.souche = 3; });
});

test('262 b : ce cœur meurt autrement avant ta réponse, et elle en a un autre : plus rien à choisir, perdu au tic même', () => {
  const deux = () => { const m = lieu(), b = m.organismes[2], c = b.liste.slice(0, b.n).find(i => i !== b.etat.coeurs[0].cellule); b.etat.coeurs.push(nouveauCoeur(m.K, c, 0, 0)); m.tissu[c] = 1; assert.deepEqual(jusqua(m, DERNIER + 10), EN_COURS); return [m, b]; };
  { const [m, b] = deux(); mourir(m, b, b.etat.coeurs[0].cellule); assert.deepEqual(jusqua(m, DERNIER + 11), PERDU(DERNIER + 11), 'mort entre deux tics'); }
  // mort dans le tic, avant la règle du lieu : la ligne de sa merci n'est levée qu'au tic suivant (finirMercis)
  const [m, b] = deux(), e = m.etapes.find(x => x.nom === 'enterrer'), f = e.fonction; e.fonction = M => { f(M); if (M.tic === DERNIER + 11) mourir(M, b, b.etat.coeurs[0].cellule); };
  assert.deepEqual(jusqua(m, DERNIER + 11), PERDU(DERNIER + 11), 'mort dans le tic');
});

test('262 b : tant que la fin est retenue, tu peux encore perdre ton dernier cœur', () => {
  const m = lieu(); jusqua(m, DERNIER + 10); const a = m.organismes[1]; m.succession = false; for (const c of [...a.etat.coeurs]) if (c.cellule >= 0) mourir(m, a, c.cellule);
  assert.deepEqual(jusqua(m, DERNIER + 11), ['perdu', 'plusDeCoeur', DERNIER + 11]);
});

test('262 b : une partie reprise pendant que la fin est retenue finit pareil', () => {
  const m = lieu(); jusqua(m, DERNIER + 30); const s = JSON.parse(JSON.stringify(instantane(m))), r = chargerLieu({ ...lire('contact'), fin: FIN }, { graine: 1 }); restaurer(r, s);
  const fin = 31 + MERCI.duree; assert.deepEqual(jusqua(r, fin), PERDU(fin)); restaurer(r, s); repondre(r, 'epargner'); assert.deepEqual(jusqua(r, DERNIER + 31), GAGNE(DERNIER + 31));
});
