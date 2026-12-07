// État déclaré et instantané (cahier du jalon 1, § 7.3, tâche 9, part 0a), restes du contrôle du corps (restaurer,
// naitre et semer, ajouter, soumettre) et tri déterministe (trier, alea.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerMonde, avancer, soumettre, instantane, restaurer, empreinteMonde, ajouter, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { celluleCoeur } from '../src/logique/coeur.js';
import { semer } from '../src/logique/scenes.js';
import { trier } from '../src/logique/alea.js';
import { harnaisInstantane, mondeTrois, reference } from './aides.mjs';

const ICI = path.dirname(fileURLToPath(import.meta.url));

/** La partie de référence (graine 1) et ses commandes : une coupe près du cœur toutes les 20 s à partir de 30 s. */
function partieCoupee() {
  const { monde } = reference({ graine: 1 });
  const avantTic = (m, tic) => {
    if (tic >= 300 && tic % 200 === 100) {
      const org = m.organismes[1], c = celluleCoeur(org);
      if (c < 0) return;
      const L = m.L, x = c % L, y = (c / L) | 0;
      soumettre(m, { type: 'couper', org: org.id, x0: x - 6, y0: y + 3, x1: x + 6, y1: y + 5 });
    }
  };
  return { monde, avantTic };
}

test('état déclaré : l\'instantané garde coeurs[] (tous ses champs), corps, tDelie, bary, bilan { cumul, cumulDelie, cumulPouls, ecart, arrondi } et les interrupteurs des replis', () => {
  const { monde } = mondeTrois(1);
  for (let t = 0; t < 120; t++) avancer(monde);
  const s = instantane(monde), K = monde.K, N = monde.N;
  for (const nom of ['corps', 'tDelie']) assert.equal(s.champs[nom]?.length, N, `champ ${nom}`);
  const cles = Object.keys(nouveauCoeur(K)).sort();
  for (const o of s.organismes) {
    assert.ok(o.etat.coeurs.length >= 1, 'un cœur au moins');
    for (const H of o.etat.coeurs) {
      assert.deepEqual(Object.keys(H).sort(), cles, 'chaque champ du cœur');
      assert.equal(H.tresor.length, K); assert.equal(H.repu.length, K);
      assert.deepEqual(Object.keys(H.deplacement).sort(), ['actif', 'x', 'y']);
    }
    for (const nom of ['baryPoids', 'baryX', 'baryY']) assert.equal(typeof o.etat[nom], 'number', nom);
    const B = o.etat.bilan;
    for (const [nom, n] of [['cumul', 8 * K], ['cumulDelie', K], ['cumulPouls', 4 * K], ['ecart', K], ['arrondi', K]]) assert.equal(B[nom]?.length, n, `bilan.${nom}`);
    for (const nom of ['retenueLobe', 'rendreTresor', 'preconditionneur', 'departExtrapole', 'coeurMorceau', 'plafondActeI', 'pasFaim']) assert.equal(typeof o.P[nom], 'number', `interrupteur ${nom}`);
  }
});

test('instantané (harnais) : un instantané pris à chacun des 10 tics d\'une seconde, repris dans un monde neuf, donne 500 tics identiques à la partie continue (partie de référence avec coupes ; 3 organismes, K = 3)', () => {
  const a = harnaisInstantane(partieCoupee, { chauffe: 400, tics: 500 });
  assert.deepEqual(a.ecarts, [], 'partie de référence avec coupes');
  assert.equal(a.comparaisons, 10 * 10, 'dix reprises, comparées tous les 50 tics');
  const b = harnaisInstantane(() => ({ monde: mondeTrois(2, { nourri: true }).monde }), { chauffe: 300, tics: 500 });
  assert.deepEqual(b.ecarts, [], '3 organismes, K = 3');
  assert.equal(b.comparaisons, 10 * 10);
  // témoin : chaque reprise est abîmée de 1e-9 sur une concentration à son premier tic : le harnais le voit
  const c = harnaisInstantane(() => {
    const { monde } = mondeTrois(2, { nourri: true });
    let fait = false;
    return { monde, avantTic: m => { if (!fait) { fait = true; m.phi[0][m.organismes[1].liste[0]] += 1e-9; } } };
  }, { chauffe: 50, tics: 100 });
  assert.equal(c.ecarts.length, 10, 'témoin : les dix reprises abîmées divergent');
});

test('restaurer refuse un état d\'organisme faux (trésor NaN ou négatif, cœur hors de la maille) avec une erreur claire, et le monde reste intact', () => {
  const { monde } = mondeTrois(1);
  for (let t = 0; t < 60; t++) avancer(monde);
  const bon = instantane(monde), avant = empreinteMonde(monde);
  const fautes = [
    [s => { s.organismes[0].etat.coeurs[0].tresor[0] = NaN; }, /trésor/],
    [s => { s.organismes[1].etat.coeurs[0].tresor[2] = -1; }, /trésor/],
    [s => { s.organismes[2].etat.coeurs[0].cellule = monde.N + 5; }, /cœur/],
    [s => { s.organismes[0].etat.coeurs[0].cellule = -3; }, /cœur/],
    [s => { s.organismes[0].etat.coeurs[0].cellule = 1.5; }, /cœur/],
    [s => { s.organismes[1].etat.coeurs = 'deux'; }, /cœur/],
    [s => { s.organismes[1].etat.coeurs[0].tresor = [1]; }, /trésor/],
  ];
  for (const [abimer, motif] of fautes) {
    const s = structuredClone(bon); abimer(s);
    assert.throws(() => restaurer(monde, s), e => e instanceof Error && motif.test(e.message), `erreur claire (${motif})`);
    assert.equal(empreinteMonde(monde), avant, 'le monde n\'a pas changé');
  }
  restaurer(monde, structuredClone(bon));
  assert.equal(empreinteMonde(monde), avant, 'le bon instantané se restaure');
});

test('naitre et semer refusent une biomasse non finie ou négative ; ajouter(1n) rend false', () => {
  for (const m of [NaN, Infinity, -Infinity, -0.5, '1', null]) {   // (semer sans m prend sa valeur par défaut, 1)
    const monde = creerMonde({ largeur: 16, hauteur: 16, graine: 1 });
    installerRegles(monde);
    const org = creerCorps(monde), i = 8 * 16 + 8, avant = empreinteMonde(monde);
    assert.equal(naitre(monde, org, i, m), false, `naitre, biomasse ${String(m)}`);
    assert.equal(org.n, 0); assert.equal(empreinteMonde(monde), avant, 'rien ne change');
    assert.throws(() => semer(monde, org, 8, 8, 1, { m }), RangeError, `semer, biomasse ${String(m)}`);
    assert.equal(org.n, 0, 'rien n\'est semé'); assert.equal(empreinteMonde(monde), avant, 'rien ne change');
  }
  const monde = creerMonde({ largeur: 16, hauteur: 16, graine: 1 });
  installerRegles(monde);
  const org = creerCorps(monde);
  for (const i of [1n, 136n, Symbol('i'), {}, null]) assert.equal(ajouter(monde, org, i), false, `ajouter(${String(i)})`);
  assert.equal(org.n, 0);
  assert.equal(naitre(monde, org, 8 * 16 + 8, 0.7), true, 'une biomasse finie et positive est acceptée');
  assert.equal(naitre(monde, org, 8 * 16 + 9, 0), true, 'une biomasse nulle est acceptée');
});

test('soumettre lit le type sur les propriétés propres et énumérables de la commande, celles que garde la copie en données simples', () => {
  const monde = creerMonde({ largeur: 16, hauteur: 16, graine: 1 });
  installerRegles(monde);
  creerCorps(monde);
  // (soumettre ne lève plus : une commande sans type entre dans la file et sera refusée « commande inconnue », cahier du
  // jalon 1, § 7.4, tâche 10)
  const herite = Object.create({ type: 'couper' }); herite.org = 1;
  soumettre(monde, herite);
  assert.equal(monde.attente.at(-1).type, undefined, 'un type hérité n\'est pas un type : la copie n\'en a pas');
  const cache = { org: 1 }; Object.defineProperty(cache, 'type', { value: 'rappeler', enumerable: false });
  soumettre(monde, cache);
  assert.equal(monde.attente.at(-1).type, undefined, 'un type non énumérable n\'est pas un type');
  const accesseur = { org: 1, get type() { return 'rappeler'; } };
  soumettre(monde, accesseur);
  assert.equal(monde.attente.at(-1).type, 'rappeler', 'un accesseur propre et énumérable est lu une fois, et copié');
  assert.equal(monde.attente.length, 3, 'rien d\'autre n\'est entré dans la file');
  const n = monde.evenements.length; avancer(monde);
  assert.deepEqual(monde.evenements.slice(n).filter(e => e.type === 'refus').map(e => [e.commande, e.raison]),
    [[null, 'commande inconnue'], [null, 'commande inconnue'], ['rappeler', 'organisme mort']], 'le type hérité n\'est pas joué : couper n\'est pas appliqué');
});

test('trier : tri par clé, départage par indice (le même résultat quel que soit le moteur) ; creerJoueurIntentions passe par lui', () => {
  const t = [5, 3, 9, 3, 1, 9, 0];
  assert.deepEqual(trier(t, x => x), [0, 1, 3, 3, 5, 9, 9]);
  const o = [{ c: 2, n: 'a' }, { c: 1, n: 'b' }, { c: 2, n: 'c' }, { c: 1, n: 'd' }, { c: NaN, n: 'e' }];
  assert.equal(trier(o, x => x.c).map(x => x.n).join(''), 'bdace', 'clés égales dans l\'ordre des indices ; une clé NaN après toutes les autres');
  assert.deepEqual(t, [5, 3, 9, 3, 1, 9, 0], 'le tableau d\'origine ne change pas');
  assert.deepEqual(trier([], x => x), []);
  const scenes = fs.readFileSync(path.join(ICI, '../src/logique/scenes.js'), 'utf8');
  assert.match(scenes, /trier\(/, 'creerJoueurIntentions passe par trier');
});

test('tri déterministe : la recherche de « .sort( » dans src/logique/ ne trouve que trier et empreinte, dans alea.js', () => {
  const racine = path.join(ICI, '../src/logique'), trouves = [];
  const parcourir = d => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) parcourir(p);
      else if (/\.(m?js)$/.test(e.name)) {
        const lignes = fs.readFileSync(p, 'utf8').split('\n');
        let fonction = '';
        lignes.forEach(l => {
          const f = l.match(/^\s*(?:export\s+)?function\s+(\w+)/); if (f) fonction = f[1];
          if (l.includes('.sort(')) trouves.push(`${path.relative(racine, p)}:${fonction}`);
        });
      }
    }
  };
  parcourir(racine);
  assert.ok(trouves.length >= 1, 'empreinte trie les clés');
  for (const t of trouves) assert.ok(t === 'alea.js:trier' || t === 'alea.js:empreinte', `.sort( hors de trier et d'empreinte : ${t}`);
});
