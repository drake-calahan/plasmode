// État déclaré et instantané (cahier du jalon 1, § 7.3, tâche 9, part 0a ; § 7.4, tâche 9, reste), restes du contrôle
// du corps (restaurer, naitre et semer, ajouter, soumettre) et tri déterministe (trier, alea.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { creerMonde, avancer, soumettre, instantane, restaurer, empreinteMonde, ajouter, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre, nouveauCoeur } from '../src/logique/corps.js';
import { celluleCoeur, placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
import { semer } from '../src/logique/scenes.js';
import { trier } from '../src/logique/alea.js';
import { harnaisInstantane, harnaisPrises, mondeTrois, reference, sceneTousLesChamps } from './aides.mjs';
import { passeStructures } from '../src/logique/structures/index.js';
import { NE, NF, E_DEBORDE, E_DEBORDE_PASSE, DEBORDEMENTS } from '../src/logique/structures/etat.js';
import { REGLE_PAR } from '../src/logique/parametres.js';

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
    // décision 6 du J3 : plafondActeI n'est plus un interrupteur (ancienne forme : il était dans cette liste) ; le plafond
    // de l'acte I est la ligne PLAFONDS[1] de la table, et le paramètre ne doit plus paraître dans l'état
    for (const nom of ['retenueLobe', 'rendreTresor', 'preconditionneur', 'departExtrapole', 'coeurMorceau', 'pasFaim']) assert.equal(typeof o.P[nom], 'number', `interrupteur ${nom}`);
    assert.equal('plafondActeI' in o.P, false, 'plafondActeI retiré (décision 6 du J3)');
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

// ---------------------------------------------------------------------------------------------------------------------
// Lot 0b, tâche 9, reste : état déclaré complet et instantané étendu (cahier du jalon 1, § 7.4)

test('état déclaré du jalon 1 (lot 0b) : revele, intentions, jetons, ne, capX/capY/ecart, verrous, cran, curiosite, garde, debordements, masque des veines et suivi des structures sont dans l\'instantané', () => {
  const { monde, avantTic } = sceneTousLesChamps();
  for (let t = 0; t < 120; t++) { avantTic(monde, monde.tic); avancer(monde); }
  const s = instantane(monde), N = monde.N, K = monde.K;
  for (const nom of ['ne', 'capX', 'capY', 'ecart', 'masqueVeine']) assert.equal(s.champs[nom]?.length, N, `champ ${nom}`);
  const X = monde.travail.structures;
  for (const o of s.organismes) {
    const org = monde.organismes[o.id], E = o.etat;
    assert.equal(o.revele?.length, org.revele.length, 'revele');
    assert.equal(o.structEtat?.length, NE, 'structEtat (compteurs, records, débordements, tableau de bord)');
    assert.equal(o.structPistes?.length, X.P.maxPistes * NF, 'structPistes (le suivi)');
    assert.equal(o.structCellules?.length, X.P.cellulesPistes, 'structCellules (les empreintes du suivi)');
    assert.ok(Array.isArray(E.intentions) && Number.isInteger(E.numeroIntention) && Number.isInteger(E.visee), 'intentions, numeroIntention, visee');
    assert.equal(E.jetons.length, 2, 'deux jetons à l\'acte I');
    for (const j of E.jetons) assert.deepEqual(Object.keys(j).sort(), ['etat', 'fin', 'type', 'x', 'y']);
    for (const nom of ['cran', 'curiosite', 'garde']) assert.equal(typeof E[nom], 'number', nom);
    assert.deepEqual(Object.keys(E.verrous).sort(), ['cran', 'curiosite', 'garde', 'phaseRelais']);
    assert.equal(E.entretien1.length, K, 'entretien1');
    // les débordements : cumul depuis le début et nombre à la dernière passe, un par capacité (etat.js)
    assert.ok(E_DEBORDE + DEBORDEMENTS.length <= NE && E_DEBORDE_PASSE + DEBORDEMENTS.length <= NE, 'debordements dans structEtat');
  }
});

test('masque des veines : une cellule y entre quand sa plus forte arête atteint D 72 (d = D/Dmax ≥ 0,02 à Dmax 3 600), y reste tant qu\'elle tient D 36 (0,01) et en sort dessous ; le masque passe d\'une passe à la suivante par monde.masqueVeine', () => {
  const monde = creerMonde({ largeur: 16, hauteur: 8, graine: 1 });
  installerRegles(monde);
  const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } }), L = monde.L, i = 4 * L + 6, j = i + 1;
  naitre(monde, org, i, 1); naitre(monde, org, j, 1);
  assert.equal(org.P.Dmax, 3600);
  const X = monde.travail.structures, attendu = [];
  for (const [D, dans] of [[71.9, 0], [72, 1], [36, 1], [35.9, 0], [71.9, 0], [72, 1]]) {
    monde.D.fill(0); monde.D[4 * i] = D;                     // l'arête de i vers l'est, j
    passeStructures(monde);
    attendu.push([D, monde.masqueVeine[i], monde.masqueVeine[j]]);
    assert.deepEqual([monde.masqueVeine[i], monde.masqueVeine[j]], [dans, dans], `D ${D}`);
  }
  assert.equal(X.Thi, 72); assert.equal(X.Tlo, 36);
});

// Une scène qui fait changer chaque champ déclaré au moins une fois : chemins de l'instantané généralisés (organismes[]
// pour tous les organismes, liste[] pour tous les éléments d'une liste d'objets ; un tableau de nombres est une feuille).
// Un champ change en place si une de ses valeurs diffère de la précédente au même endroit (même organisme, même rang) ;
// il prend une valeur neuve si une valeur absente de l'instantané du départ apparaît (un cœur provisoire, une épingle).
// Un champ exigé doit faire l'un ou l'autre ; un exclu ne doit jamais changer en place.
const signer = v => {
  if (ArrayBuffer.isView(v) || Array.isArray(v)) {
    let h = 2166136261 >>> 0; const f = new Float64Array(1), u = new Uint32Array(f.buffer);
    for (let a = 0; a < v.length; a++) { f[0] = v[a]; h = Math.imul(h ^ u[0], 16777619) >>> 0; h = Math.imul(h ^ u[1], 16777619) >>> 0; }
    return `${v.length}:${h}`;
  }
  return JSON.stringify(v);
};
const objet = e => e !== null && typeof e === 'object' && !ArrayBuffer.isView(e) && !Array.isArray(e);
function aplatir(v, chemin, lieu, emettre) {
  if (Array.isArray(v) && v.length === 0) { emettre(chemin + '.length', lieu, '0'); return; }
  if (Array.isArray(v) && v.some(objet)) {
    emettre(chemin + '.length', lieu, String(v.length));
    v.forEach((e, a) => { if (e) aplatir(e, chemin + '[]', `${lieu}/${a}`, emettre); });
    return;
  }
  if (Array.isArray(v) && v.some(e => ArrayBuffer.isView(e) || Array.isArray(e))) { v.forEach((e, a) => emettre(`${chemin}[${a}]`, lieu, signer(e))); return; }
  if (objet(v)) { for (const c of Object.keys(v)) aplatir(v[c], chemin ? `${chemin}.${c}` : c, lieu, emettre); return; }
  emettre(chemin, lieu, signer(v));
}
function releverChamps(monde, emettre) {
  const s = instantane(monde, { tableaux: true }), { organismes } = s;
  delete s.organismes;
  aplatir(s, '', '', emettre);
  organismes.forEach((o, a) => {
    aplatir(o, 'organismes[]', `o${a}`, emettre);
    emettre('organismes[].debordements', `o${a}`, signer(o.structEtat.subarray(E_DEBORDE, E_DEBORDE + DEBORDEMENTS.length)));
  });
  emettre('organismes.length', '', String(organismes.length));
}
// Les exclus, et pourquoi : constantes du monde et du lieu, posées à la création (aucune règle du jalon 1 ne les récrit),
// soupape, catégorie sans écrivain, et les champs des notions d'après (le cahier les veut listés). poussee, des notions
// d'après, n'existe pas encore dans l'état.
const EXCLUS = [
  ['L', 'constante du monde'], ['H', 'constante du monde'], ['K', 'constante du monde'], ['dt', 'constante du monde'],
  ['graine', 'constante du monde'], ['bruitLongueur', 'constante du monde'],
  ['alea', 'aucune règle ne tire au hasard : le bruit des pointes est un hachage du tic (pointes.js)'],
  ['organismes.length', 'les organismes naissent avec la scène'],
  ['organismes[].id', 'identité de l\'organisme'], ['organismes[].nom', 'identité de l\'organisme'], ['organismes[].joueur', 'identité de l\'organisme'],
  ['etat.regles.', 'règles du lieu'], ['etat.acte', 'acte du lieu (I au jalon 1)'],
  ...['numero', 'k', 'x', 'y', 'rayon', 'richesse', 'odorat', 'initial'].map(c => [`etat.gisements[].${c}`, 'fiche d\'un gisement, posée par poserGisement']),
  ['organismes[].P.', 'paramètres du corps (ceux de REGLE_PAR, que regler pose, sont exigés)'],
  ['organismes[].etat.entretien1', 'entretien à la curiosité 1, posé par creerCorps'],
  ['organismes[].etat.reduction', 'soupape du transport : nulle tant que le solveur converge (tests/sorties.test.mjs la force)'],
  ['organismes[].etat.cumul.gaspille', 'aucune règle n\'y verse'],
  ['organismes[].etat.garde', 'notion d\'après : garde'], ['organismes[].etat.verrous.garde', 'notion d\'après : garde'],
  ['organismes[].etat.verrous.phaseRelais', 'notion d\'après : relais (J3)'],
  ['organismes[].etat.coeurs[].deplacement.', 'notion d\'après : deplacerCoeur (J3)'],
  ['organismes[].etat.coeurs[].phase', 'notion d\'après : la phase propre d\'un relais (J3) ; un cœur provisoire prend celle de coeurs[0]'],
  ['organismes[].etat.jetons.length', 'notion d\'après : deux jetons à l\'acte I, les relais en ajoutent dès le J3'],
  // l'état déclaré du J2 (cahier du jalon 2, § 3.7), posé à la tâche 1 du lot 0a : notions d'après au J1, que ses règles
  // (souches neutres à cette tâche) n'écrivent pas encore ; il est exigé dans l'instantané et l'empreinte par
  // tests/jumelle.test.mjs (chaque champ neuf, muté, change l'empreinte et passe par l'instantané et l'état creux)
  ['etatJ2.', 'notion d\'après : état du monde du J2'], ['organismes[].etatJ2.', 'notion d\'après : état d\'un organisme du J2'],
  // (le territoire, règle de la tâche 3 du lot 0a, joue dans la scène de tous les champs, acte I à quatre organismes : il
  // n'est plus une notion d'après, il doit changer)
  // (la cicatrice, règle de la tâche 4 du lot 0a, suit toute coupe, et la scène en fait : elle doit changer)
  ...['contactN', 'entaillee'].map(c => [`champs.${c}`, 'notion d\'après : champ du J2']),
  // (rendue, drapeau d'une branche rendue, § 3.10.5, lot 0a, tâche 6 : la scène ne Rétracte rien ; tests/rendre.test.mjs
  // le garde, et tests/jumelle.test.mjs l'exige dans l'instantané et l'empreinte)
  ['champs.rendue', 'notion d\'après : Rétracter, champ du J2'],
  // les champs de l'observateur du J2 (lot 0b, tâche 4) : la scène ne configure aucun observateur (configurerObservateur,
  // appelé par un lieu du J2) ; tests/observateur.test.mjs voit la lampe s'allumer et le couloir de la Poussée se figer
  ...['lampe', 'qmFige'].map(c => [`champs.${c}`, 'notion d\'après : champ de l\'observateur du J2']),
  ...['humeur', 'livre', 'couloir', 'pasContactSuite', 'genome', 'marques', 'profil'].map(c => [`organismes[].${c}`, 'notion d\'après : champ du J2']),
  // compteurs des types de structures du J2 (la Veine en déclin, lot 0b du J2, tâche 2) : la scène n'en confirme aucune ;
  // tests/structures-suivi.test.mjs les voit changer (J2-20 c)
  ['organismes[].structJ2', 'notion d\'après : compteurs des types de structures du J2'],
  // les champs de l'acte II (cahier du jalon 3, partie 1 § 5.2 ; lot C1, J3-02) : le type de tissu et l'écart de mt ne
  // changent que par un type posé (le changement de type payé au chantier est J3-03) ; la scène, à K = 1, n'en pose aucun.
  // tests/tissu-types.test.mjs les voit changer (lot C1 : liste étendue de ces deux champs neufs, rien d'autre)
  ['champs.typeTissu', 'notion d\'après : type de tissu de l\'acte II'], ['champs.mtEcart[0]', 'notion d\'après : matière de tissu de l\'acte II'],
  // la demande de changement de type (lot C1, seconde partie, J3-03) : posée par un tissu passif ou une vocation de l'acte
  // II, jamais à K = 1 ; tests/changement-type.test.mjs la voit changer (liste étendue de ce champ neuf, rien d'autre ;
  // forme d'avant : les deux champs typeTissu et mtEcart[0] seuls)
  ['champs.typeCible', 'notion d\'après : demande de changement de type de l\'acte II'],
  // les compteurs des tissus passifs (lot C1, seconde partie, J3-04) : ils n'avancent qu'à l'acte II, à K ≥ 2 ; la scène
  // est à l'acte I et K = 1. tests/tissus-passifs.test.mjs les voit changer (liste étendue de ces trois champs neufs, rien
  // d'autre ; forme d'avant : la liste close sur champs.typeCible)
  ...['stress', 'sansContact', 'grenierT'].map(c => [`champs.${c}`, 'notion d\'après : compteur des tissus passifs de l\'acte II']),
  // la Retenue (lot C2, J3-05 et J3-06) : le cran ne change que par la commande retenue sur une colonie, le suivi que sur
  // une colonie ; la scène n'en a aucune. tests/retenue.test.mjs et tests/retenue-apercu.test.mjs les voient changer (liste
  // étendue de ces deux champs neufs, rien d'autre ; forme d'avant : la liste close sur les compteurs des tissus passifs)
  ['organismes[].retenue', 'notion d\'après : cran de la Retenue de l\'acte II'], ['organismes[].retenueSuivi', 'notion d\'après : suivi de la Retenue de l\'acte II'],
  // l'attente d'un changement de type (correction de C2, J3-19, décision 73 f) : elle n'avance que sur une demande non
  // payée de l'acte II ; la scène est à l'acte I. tests/trame-j3.test.mjs la voit changer (liste étendue de ce champ neuf,
  // rien d'autre ; forme d'avant : la liste close sur organismes[].retenueSuivi)
  ['champs.attenteType', 'notion d\'après : attente d\'un changement de type de l\'acte II'],
  // les cases de greffe du génome (lot E1 du J3, partie 3 § 5.2) : elles ne changent qu'à l'expression d'une greffe (lot
  // E2) ; la scène n'en a aucune. tests/alleles-acte2.test.mjs les voit changer (liste étendue de ce champ neuf, rien
  // d'autre ; forme d'avant : la liste close sur champs.attenteType)
  ['organismes[].greffes', 'notion d\'après : cases de greffe du génome de l\'acte II'],
  // le sel et l'habituation (lot L1 du J3, partie 4 § 2.3, J3-61) : le sel n'est posé que par un lieu de l'acte II ou une
  // intervention du laborantin, l'habituation n'avance qu'à l'acte II ; la scène est à l'acte I et sans sel.
  // tests/sel-habituation.test.mjs les voit changer (liste étendue de ces deux champs neufs, rien d'autre ; forme d'avant :
  // la liste close sur organismes[].greffes)
  ['champs.sel', 'notion d\'après : sel de l\'acte II'], ['champs.hab', 'notion d\'après : habituation au sel de l\'acte II'],
  // l'acquis et les greffes offertes (lot E2 du J3, partie 3 § 2.3, § 2.4 et § 5.2) : l'acquis ne s'écrit qu'à l'acte II
  // (une carte choisie, l'état porté, une greffe offerte par la Fusion), le bit gratuit qu'à la Fusion ; la scène est à
  // l'acte I. tests/expression-acte2.test.mjs et tests/greffes.test.mjs les voient changer (liste étendue de ces deux
  // champs neufs, rien d'autre ; forme d'avant : la liste close sur champs.hab)
  ['organismes[].acquis', 'notion d\'après : cartes acquises de l\'acte II'], ['organismes[].greffeOfferte', 'notion d\'après : greffes offertes par la Fusion'],
  // les sites d'organe (lot E4 du J3, partie 3 § 2.8) : ils ne naissent qu'à l'acte II, sur une vocation ouverte ; la scène
  // est à l'acte I. tests/organes.test.mjs les voit changer (liste étendue de ces deux champs neufs, rien d'autre ; forme
  // d'avant : la liste close sur organismes[].greffeOfferte)
  ['organismes[].sitesOrgane', 'notion d\'après : sites d\'organe de l\'acte II'], ['organismes[].sitesOrganeCellules', 'notion d\'après : empreintes des sites d\'organe'],
  // la lumière du sol (lot R3 du J3, partie 2 § 2.3, J3-21) : elle n'est posée que par un lieu de l'acte II (Mer de sel,
  // Trois cœurs) ou une scène qui la demande ; la scène est à l'acte I et sans lumière. tests/lichen.test.mjs la voit
  // posée (liste étendue de ce champ neuf, rien d'autre ; forme d'avant : la liste close sur
  // organismes[].sitesOrganeCellules)
  ['champs.lumiere', 'notion d\'après : lumière du sol de l\'acte II'],
  // l'étiquette du Phage et son compte de tics (lot R4 du J3, partie 2 § 2.4, J3-22) : elles ne changent que dans un lieu
  // qui a un Phage (La fièvre) ou une scène qui en pose un ; la scène est à l'acte I et sans Phage. tests/phage.test.mjs
  // les voit changer (liste étendue de ces deux champs neufs, rien d'autre ; forme d'avant : la liste close sur
  // champs.lumiere)
  ['champs.iota', 'notion d\'après : étiquette du Phage de l\'acte II'], ['champs.tPhage', 'notion d\'après : tics du Phage au-dessus de 0,5'],
  // la tenue et la pression du contact (lot R9b du J3, décision 135 a) : travail gardé par contact.js (installerContacts),
  // comme sK ; elles ne changent qu'à l'acte II, au contact de deux organismes ; la scène est à l'acte I.
  // tests/rivales-instantane.test.mjs les voit passer par l'instantané (J3-38 c, décision 135 a) (liste étendue de ces deux
  // champs neufs, rien d'autre ; forme d'avant : la liste close sur champs.tPhage)
  ['travail.contactTenue', 'notion d\'après : tenue du contact de l\'acte II'], ['travail.contactPression', 'notion d\'après : pression du contact de l\'acte II'],
  // le facteur de capacité de la Citerne (lot E4c du J3, décision 100 c) : il ne quitte 1 que dans une cellule de Citerne
  // active, à l'acte II ; la scène est à l'acte I. tests/organes-e4c.test.mjs le voit passer à 4 et revenir à 1 (liste
  // étendue de ce champ neuf, rien d'autre ; forme d'avant : la liste close sur travail.contactPression)
  ['champs.facteurC', 'notion d\'après : facteur de capacité de la Citerne de l\'acte II'],
  // les champs des épingles du sprint S1 (docs/v2/s1/SPEC.md § 2.1 à § 2.4 et § 3.1, lot S1-1a) : ils ne changent que sous le
  // service relatif, une donnée de lieu ; la scène, sans lieu, garde la règle « max ». tests/appels-s1.test.mjs les voit
  // changer, passer par l'instantané et l'état creux (liste étendue de ces sept champs neufs, rien d'autre ; forme d'avant :
  // la liste close sur champs.facteurC)
  ...['epingleDabord', 'tenuesEpingles', 'sansProgres', 'meilleureDist', 'meilleuresTenues', 'epingleDe', 'serviesEpingles']
    .map(c => [`organismes[].${c}`, 'notion d\'après : service relatif des épingles (sprint S1)']),
];
const exclu = chemin => {
  // le drapeau sansTache d'un gisement : poserGisement (une règle du J1) en pose un par gisement, il est donc exigé
  if (chemin === 'etatJ2.sansTache') return null;
  // de même les entrées des colonies (lot C2, J3-05 : poserGisement en pose une par gisement, 0, il ne repousse pas) ;
  // ajout du lot C2, forme d'avant : sansTache seul
  if (chemin === 'etatJ2.colonieK' || chemin === 'etatJ2.colonieTaux' || chemin === 'etatJ2.sterile') return null;
  // les lignes de cicatrice (toute coupe, règle de la tâche 4 du lot 0a) : la scène coupe, elles sont donc exigées
  if (chemin.startsWith('etatJ2.cicatrices[].')) return null;
  // les accus du flux (J2-23, J2-24) : le prélèvement du cœur (crediterTresor) et le temps repu (evaluerRepu), règles du
  // jalon 1 dans la scène, y avancent depuis les corrections après contre-épreuve du lot 0a ; ils sont donc exigés (la
  // dépense, que seule la Poussée écrit, reste une notion d'après pour cette scène)
  if (chemin === 'organismes[].etatJ2.accusFlux.prelevement' || chemin === 'organismes[].etatJ2.accusFlux.tempsRepu') return null;
  // le budget du pouls (sprint S1, § 2.17, lot S1-1c) : écrit à chaque fin de pouls, dans la scène aussi (revenu, entretien,
  // surplus), il est donc exigé ; ajout du lot S1-1c, forme d'avant : la liste sans cette ligne
  if (chemin === 'organismes[].etatJ2.budget') return null;
  // de même les comptes du gain (décision 194 b, comptes.js) : versés à chaque transport et clos à chaque fin de pouls, dans la
  // scène aussi, ils sont donc exigés ; forme d'avant : la liste sans cette ligne
  if (chemin === 'organismes[].etatJ2.comptes') return null;
  if (chemin.startsWith('organismes[].P.') && Object.hasOwn(REGLE_PAR, chemin.slice('organismes[].P.'.length))) return null;
  const e = EXCLUS.find(([p]) => (p.endsWith('.') ? chemin.startsWith(p) : chemin === p));
  return e ? e[1] : null;
};
// les champs que le cahier nomme (§ 7.4, tâche 9, reste), à leur place dans l'instantané
const NOMMES = ['organismes[].revele', 'organismes[].etat.intentions.length', 'organismes[].etat.intentions[].x', 'organismes[].etat.jetons[].etat',
  'organismes[].etat.jetons[].fin', 'organismes[].etat.jetons[].x', 'champs.ne', 'champs.capX', 'champs.capY', 'champs.ecart',
  'organismes[].etat.verrous.cran', 'organismes[].etat.verrous.curiosite', 'organismes[].etat.cran', 'organismes[].etat.curiosite',
  'organismes[].debordements', 'champs.masqueVeine', 'organismes[].structEtat', 'organismes[].structPistes', 'organismes[].structCellules',
  'attente.length', 'journal.length'];

// les instantanés des deux fenêtres : les 60 tics qui précèdent le renouvellement du bruit des pointes (1 200 tics,
// epoqueBruit) et la fin de la ronde (1 800 tics, 3 min) ; tous les restes modulo 10, le dernier tic, et le tic où la
// scène soumet une commande (B − 50 : la file d'attente est dans l'instantané)
const FENETRES = [1200, 1800], ECARTS = [-60, -53, -50, -46, -39, -32, -25, -18, -11, -4, -1];
let partieChamps = null;
function jouerPartieChamps() {
  if (partieChamps) return partieChamps;
  const vus = new Set(), initial = new Map(), dernier = new Map(), enPlace = new Map(), neuf = new Map();
  let continu = null;
  const noter = (chemin, lieu, v) => {
    const cle = `${chemin}@${lieu}`, avant = dernier.get(cle);
    dernier.set(cle, v); vus.add(chemin);
    if (avant !== undefined && avant !== v && !enPlace.has(chemin)) enPlace.set(chemin, continu.tic);
    if (!initial.get(chemin)?.has(v) && !neuf.has(chemin)) neuf.set(chemin, continu.tic);
  };
  const harnais = harnaisPrises(() => {
    const s = sceneTousLesChamps();
    if (!continu) {   // le premier monde est la partie continue : son instantané du départ
      continu = s.monde;
      releverChamps(continu, (chemin, lieu, v) => {
        if (!initial.has(chemin)) initial.set(chemin, new Set());
        initial.get(chemin).add(v); dernier.set(`${chemin}@${lieu}`, v); vus.add(chemin);
      });
    }
    return s;
  }, {
    prises: FENETRES.flatMap(B => ECARTS.map(d => B + d)), duree: 200, pas: 20, apresCommandes: true,
    observer: m => { if (m.tic % 10 === 0 || m.attente.length > 0) releverChamps(m, noter); },
  });
  partieChamps = { harnais, vus, enPlace, neuf };
  return partieChamps;
}

test('scène de tous les champs : chaque champ déclaré du jalon 1 change au moins une fois en 2 000 tics ; les exclus (constantes du monde et du lieu, paramètres non réglables, soupape, notions d\'après) sont listés, existent et ne changent pas', () => {
  const { vus, enPlace, neuf } = jouerPartieChamps(), change = c => enPlace.has(c) || neuf.has(c);
  const jamais = [...vus].filter(c => !change(c) && exclu(c) === null);
  assert.deepEqual(jamais, [], 'des champs déclarés ne changent jamais dans la scène');
  const exclusChanges = [...enPlace.keys()].filter(c => exclu(c) !== null);
  assert.deepEqual(exclusChanges, [], 'des champs exclus changent en place');
  const absents = EXCLUS.filter(([p]) => ![...vus].some(c => (p.endsWith('.') ? c.startsWith(p) : c === p))).map(([p]) => p);
  assert.deepEqual(absents, [], 'des exclus ne sont pas dans l\'instantané');
  for (const nom of NOMMES) assert.ok(change(nom), `${nom} change`);
  for (const nom of Object.keys(REGLE_PAR)) assert.ok(enPlace.has(`organismes[].P.${nom}`), `P.${nom} (regler) change en place`);
});

test('instantané aux 60 tics qui précèdent un renouvellement du bruit (1 200 tics) et une fin de ronde (1 800 tics), sur la scène de tous les champs : chaque reprise joue 200 tics identiques à la partie continue', () => {
  const { harnais } = jouerPartieChamps();
  assert.equal(harnais.prises, FENETRES.length * ECARTS.length);
  assert.deepEqual(harnais.ecarts, []);
  assert.ok(harnais.comparaisons >= harnais.prises * 9, `${harnais.comparaisons} comparaisons`);
  // témoin : chaque reprise est abîmée de 1e-9 sur une concentration à son deuxième tic : le harnais le voit
  let mondes = 0;
  const t = harnaisPrises(() => {
    const s = sceneTousLesChamps(), reprise = mondes++ > 0;
    let fait = false;
    return { monde: s.monde, avantTic: (m, tic) => { s.avantTic(m, tic); if (reprise && !fait) { fait = true; m.phi[0][m.organismes[2].liste[0]] += 1e-9; } } };
  }, { prises: [1150, 1199], duree: 30, pas: 20, apresCommandes: true });
  assert.equal(t.ecarts.length, 2, 'témoin : les deux reprises abîmées divergent');
});

// Reprise d'un instantané pris pendant qu'un corps est délié et attend son cœur provisoire (tDelie ≥ 0) : un restaurer qui
// oublierait tDelie redaterait le corps délié au calcul suivant des corps (nouvelle annonce delie, cœur provisoire 100 tics
// plus tard). Les reprises du harnais n'en prennent aucune dans cet état (contradicteur du corps, défaut mineur).
test('instantané : une reprise prise pendant qu\'un corps délié attend son cœur provisoire (tDelie ≥ 0) continue à l\'identique, cœur provisoire compris', () => {
  const construire = () => {
    const monde = creerMonde({ largeur: 44, hauteur: 14, graine: 4 });
    installerRegles(monde, { structures: false });
    monde.etat.acte = 1;
    const L = monde.L;
    for (let y = 0; y < monde.H; y++) monde.mur[y * L + 15] = 1;   // un mur sépare les deux corps
    const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } });
    return { monde, org, L };
  };
  const preparer = () => {
    const { monde, org, L } = construire();
    for (const x of [6, 24]) poserGisement(monde, { k: 0, x, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
    for (const [x0, x1] of [[3, 9], [20, 25]]) for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) {
      const i = y * L + x; naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.provision[0][i] = org.P.capaciteReserve[0];
    }
    placerCoeur(monde, org, 6 * L + 6);
    return monde;
  };
  const a = preparer();
  for (let t = 0; t < 100; t++) avancer(a);
  const delies = Array.from(a.tDelie).filter(v => v >= 0);
  assert.ok(delies.length >= 30 && delies.every(v => v === 9), `un corps délié depuis le tic 9 (${delies.length} cellules)`);
  const s = JSON.parse(JSON.stringify(instantane(a))), b = preparer();
  restaurer(b, s);
  const n0a = a.evenements.length, n0b = b.evenements.length;
  for (let t = 0; t < 200; t++) {
    avancer(a); avancer(b);
    assert.equal(empreinteMonde(b), empreinteMonde(a), `tic ${a.tic}`);
  }
  const ev = m => m.evenements.slice(m === a ? n0a : n0b).map(e => JSON.stringify(e));
  assert.deepEqual(ev(b), ev(a), 'mêmes événements');
  assert.ok(a.evenements.some(e => e.type === 'coeurProvisoire' && e.tic === 189), 'le cœur provisoire naît au tic 189 (180 tics après le tic 9)');
});
