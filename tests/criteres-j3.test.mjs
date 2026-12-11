// PLASMODE v2 — le registre des critères du J3 (cahier du J3, lot K1 : « registre des critères » ; J3-111 pour la part
// outils, J3-114 pour le contrôle final). docs/v2/j3/criteres.json liste chaque critère J3-xx du cahier avec sa partie,
// son lot, la commande qui le rejoue et son état ; docs/v2/j3/criteres.md en est la table lisible, rendue par
// `node tools/verif-j3.mjs --criteres-md`. La liste de référence est celle du cahier (§ 2, numérotation définitive du
// § 2.7 : J3-01 à J3-114, une seule suite sans trou ; un critère ajouté par le directeur prend J3-115 et la suite),
// relevée dans tests/donnees/criteres-cahier-j3.tsv par `node tools/verif-j3.mjs --cahier <cahier> --liste`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ETATS, verifierRegistre, criteresDuCahier, registreMd } from '../tools/verif-j3.mjs';
import { lignesArobase } from '../tools/releve-ci.mjs';

const lire = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const registre = () => JSON.parse(lire('../docs/v2/j3/criteres.json'));
const cahier = () => lire('./donnees/criteres-cahier-j3.tsv').split('\n').filter(l => l && !l.startsWith('#')).map(l => { const [id, titre] = l.split('\t'); return { id, titre }; });

test('registre des critères : la liste du cahier compte J3-01 à J3-114, sans trou ni doublon (§ 2.7)', () => {
  const c = cahier();
  assert.equal(c.length, 114);
  assert.deepEqual(c.map(x => x.id), Array.from({ length: 114 }, (_, k) => `J3-${String(k + 1).padStart(2, '0')}`));
});

test('registre des critères : chaque critère du cahier est au registre, sous son titre, avec sa partie, son lot, sa commande et son état', () => {
  const r = verifierRegistre(registre(), { cahier: cahier() });
  assert.deepEqual(r.manquants, []);
  assert.deepEqual(r.titres, []);
  assert.deepEqual(r.incomplets, []);
  assert.deepEqual(r.doublons, []);
  assert.deepEqual(r.horsCahier, []);
  assert.equal(r.ok, true);
  for (const c of registre().criteres) assert.ok(ETATS.includes(c.etat), `${c.id} : état ${c.etat}`);
});

test('registre des critères : un critère du cahier absent du registre est refusé, comme un titre changé, un champ vide ou un critère inventé', () => {
  const sans = registre(); sans.criteres = sans.criteres.filter(c => c.id !== 'J3-57');
  const a = verifierRegistre(sans, { cahier: cahier() });
  assert.equal(a.ok, false);
  assert.deepEqual(a.manquants, ['J3-57']);
  const titre = registre(); titre.criteres[9].titre = 'Matière à peu près exacte';
  assert.deepEqual(verifierRegistre(titre, { cahier: cahier() }).titres, ['J3-10']);
  const vide = registre(); vide.criteres[107].commande = '';
  assert.deepEqual(verifierRegistre(vide, { cahier: cahier() }).incomplets, ['J3-108']);
  const etat = registre(); etat.criteres[0].etat = 'presque';
  assert.deepEqual(verifierRegistre(etat, { cahier: cahier() }).incomplets, ['J3-01']);
  const double = registre(); double.criteres.push({ ...double.criteres[3] });
  assert.deepEqual(verifierRegistre(double, { cahier: cahier() }).doublons, ['J3-04']);
  const ajoute = registre(); ajoute.criteres.push({ id: 'J3-116', titre: 'Inventé', partie: 5, lots: 'K1', commande: 'npm test', etat: 'a faire' });
  assert.deepEqual(verifierRegistre(ajoute, { cahier: cahier() }).horsCahier, ['J3-116']);
});

test('registre des critères : les livraisons des six lieux (J3-64 à J3-69) et J3-71 portent leur lieu, lus par J3-110', () => {
  const r = registre(), de = id => r.criteres.find(c => c.id === id);
  assert.deepEqual(['J3-64', 'J3-65', 'J3-66', 'J3-67', 'J3-68', 'J3-69'].map(id => de(id).lieu), ['carmin', 'merdesel', 'fievre', 'troiscoeurs', 'dedale', 'etau']);
  for (const id of ['J3-64', 'J3-65', 'J3-66', 'J3-67', 'J3-68', 'J3-69']) assert.ok(Array.isArray(de(id).releves), id);
  assert.deepEqual(Object.keys(de('J3-71').lieux).sort(), ['carmin', 'dedale', 'etau', 'fievre', 'merdesel', 'troiscoeurs']);
});

test('registre des critères : la liste se relève dans le texte du cahier (titres « **J3-nn Titre** »)', () => {
  const texte = ['### 2.2', '', '**J3-01 Le second nutriment P et le périssable hors tissu** (§ 2.1)', '', '- **Mesure** : x', '**J3-02 mt[k] par cellule et types de tissu**', 'Le **J3-03 pas un titre**'].join('\n');
  assert.deepEqual(criteresDuCahier(texte), [{ id: 'J3-01', titre: 'Le second nutriment P et le périssable hors tissu' }, { id: 'J3-02', titre: 'mt[k] par cellule et types de tissu' }]);
});

test('registre des critères : docs/v2/j3/criteres.md est la table rendue du registre (à jour)', () => {
  assert.equal(lire('../docs/v2/j3/criteres.md'), registreMd(registre()));
});

// Ajouté après la contre-épreuve de K1-1 (docs/v2/j3/contre-k1.md, D2). Seuil 3 de J3-108 : « aucune mesure de temps
// n'est écrite par le workflow ». Le journal du run cité par le registre (enregistré dans tests/donnees/releve-ci/) porte,
// sur chaque ligne, le temps de calcul de la partie mesuré en CI (performance.now de l'outil), « tempsCalcul » sur le
// résumé de chaque tranche et « temps » sur chaque verdict. J3-108 ne se dit donc « passe » que si ce journal ne porte
// aucune durée, ou si une décision du directeur citée au registre (champ « decision ») a tranché la lecture de ce seuil.
const DUREES = new Set(['temps', 'tempsCalcul', 'heures']);
const durees = (x, chemin = '') => (x === null || typeof x !== 'object' ? []
  : Object.entries(x).flatMap(([k, v]) => [...(DUREES.has(k) ? [chemin + k] : []), ...durees(v, chemin + k + '.')]));

test('registre des critères : J3-108 n\'est « passe » que si le journal de son run ne porte aucune durée, ou par une décision du directeur citée (D2)', () => {
  const c = registre().criteres.find(x => x.id === 'J3-108');
  if (c.etat !== 'passe') return;
  const jobs = JSON.parse(lire(`./donnees/releve-ci/jobs-${c.run}.json`)).jobs;
  const trouvees = new Set();
  for (const j of jobs) for (const l of lignesArobase(lire(`./donnees/releve-ci/log-${j.id}.txt`))) for (const d of durees(l.objet)) trouvees.add(`${l.cle} : ${d}`);
  assert.ok(!trouvees.size || (typeof c.decision === 'string' && /décision/.test(c.decision)),
    `J3-108 « passe » au registre, mais le journal du run ${c.run} porte des durées (${[...trouvees].slice(0, 4).join(' ; ')}…) et aucune décision du directeur n'est citée`);
});
