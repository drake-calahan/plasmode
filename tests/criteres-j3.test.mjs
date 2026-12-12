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

// Décision 66 du J3 : la Poussée et le cran sortent de la nécessité de l'acte I (J2-33, J2-41) ; la Poussée est nécessaire à
// Carmin (contre-Poussée de la parade du raid, lot L3) et le cran à Trois cœurs (Franc dès 3 cœurs, lot L6), mesurés par
// J3-71 (ablation : privé, le Scripté perd dans au moins 80 % des graines, D13). Le registre l'inscrit sous J3-71, lieu par
// lieu ; la table rendue le montre ; aucun autre lieu ne porte de notion. Mutations : la notion ôtée d'un lieu, mise au
// mauvais lieu, ou non rendue dans la table.
test('décision 66 du J3 : J3-71 inscrit la Poussée nécessaire à Carmin (L3) et le cran à Trois cœurs (L6), rendus dans la table', () => {
  const r = registre(), c71 = r.criteres.find(c => c.id === 'J3-71');
  const seuil = n => `ablation : privé de ${n}, le Scripté perd dans au moins 80 % des graines (D13)`;
  assert.deepEqual(c71.lieux.carmin.notions, { poussee: { decision: '66 du J3', lot: 'L3', seuil: seuil('la Poussée'), etat: 'a faire' } });
  assert.deepEqual(c71.lieux.troiscoeurs.notions, { cran: { decision: '66 du J3', lot: 'L6', seuil: seuil('cran (Franc dès 3 cœurs)'), etat: 'a faire' } });
  for (const l of ['merdesel', 'fievre', 'dedale', 'etau']) assert.equal(c71.lieux[l].notions, undefined, l);
  const md = registreMd(r).split('\n').find(l => l.startsWith('| J3-71 '));
  assert.match(md, /carmin : a faire \[poussee : a faire\]/);
  assert.match(md, /troiscoeurs : a faire \[cran : a faire\]/);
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
// résumé de chaque tranche et « temps » sur chaque verdict.
// Refondu par la décision 62 (e) du J3 (J3-108, voie b ; défaut m3 de docs/v2/j3/contre-k1-b.md). Ancienne forme :
// « J3-108 n'est « passe » que si le journal de son run ne porte aucune durée, ou par une décision du directeur citée
// (D2) » : un champ « decision » qui contenait le mot « décision » suffisait, même sur un journal plein de durées. La
// décision 62 (e) ferme cette porte : le workflow n'écrit plus aucune durée et une nouvelle poussée ferme J3-108 ; il
// n'est donc « passe » que sur le journal d'un run, enregistré, où aucune ligne « @@ » ne porte de durée.
const DUREES = new Set(['temps', 'tempsCalcul', 'heures']);
const durees = (x, chemin = '') => (x === null || typeof x !== 'object' ? []
  : Object.entries(x).flatMap(([k, v]) => [...(DUREES.has(k) ? [chemin + k] : []), ...durees(v, chemin + k + '.')]));
// les durées du journal enregistré du run `run` (toutes ses tâches) ; null si le journal n'est pas enregistré
const dureesDuRun = run => {
  let jobs;
  try { jobs = JSON.parse(lire(`./donnees/releve-ci/jobs-${run}.json`)).jobs; } catch { return null; }
  const trouvees = [], lues = [];
  for (const j of jobs) {
    let texte;
    try { texte = lire(`./donnees/releve-ci/log-${j.id}.txt`); } catch { continue; }
    lues.push(j.id);
    for (const l of lignesArobase(texte)) for (const d of durees(l.objet)) trouvees.push(`${l.cle} : ${d}`);
  }
  return lues.length ? trouvees : null;
};
// pourquoi J3-108 ne peut pas être « passe » (vide : il peut l'être)
const refusJ3108 = c => {
  if (c.etat !== 'passe') return [];
  const t = dureesDuRun(c.run);
  if (t === null) return [`journal du run ${c.run} non enregistré dans tests/donnees/releve-ci/`];
  return t.length ? [`le journal du run ${c.run} porte des durées (${t.slice(0, 4).join(' ; ')}…)`] : [];
};

test('registre des critères : J3-108 n\'est « passe » que sur le journal enregistré d\'un run qui ne porte aucune durée, aucune décision citée n\'y supplée (décision 62 e ; m3)', () => {
  const c = registre().criteres.find(x => x.id === 'J3-108');
  assert.deepEqual(refusJ3108(c), [], `J3-108 « ${c.etat} » au registre`);
  // la mutation D2 bis de la contre-épreuve (m3) : « passe » sur le run 48759282472, dont le journal porte des durées,
  // avec une décision citée ; refusé
  const m3 = { ...c, etat: 'passe', run: 48759282472, decision: 'décision 62 (e)' };
  assert.equal(refusJ3108(m3).length, 1);
  assert.match(refusJ3108(m3)[0], /porte des durées/);
  assert.match(refusJ3108({ ...c, etat: 'passe', run: 1 })[0], /non enregistré/);
});
