// I5 (cahier du jalon 2, J2-54 ; § 4.7, § 5 ; lot I) : les textes de l'acte I passent le relevé du lexique — pages,
// apartés, conseils, boutons, étiquettes, feuilles, cartes —, la voix du carnet (pages, apartés) n'emploie aucun terme
// interdit, et le relevé refuse aussi les noms provisoires (§ 0.6, décision 24 c ; § 0.7, décision 26 g) : sur les
// libellés de bouton sans crochets, dans les phrases avec leurs crochets, « exploratrice » partout ; le verbe courant
// reste permis dans une phrase. Le relevé est éprouvé sur la liste entière ; les textes de l'écran le sont sur les noms
// dont le terme est arrêté (RENOMMAGES_ARRETES : tant que le directeur n'a pas tranché, l'écran garde le nom provisoire).
import test from 'node:test';
import assert from 'node:assert/strict';
import { relever, decrireManques } from './aides/lexique.mjs';
import { releverProvisoires } from './aides/provisoires.mjs';
import * as A from '../src/interface/textes/acte1.js';
import { ligneRelais } from '../src/interface/textes/ressenti.js';
import { CAMPAGNE, pageDuLieu } from '../src/interface/textes/campagne.js';
import { ANCRAGES_ACTE_I } from '../src/interface/carnet.js';

const ARRETES = A.NOMS_PROVISOIRES.filter(n => Object.hasOwn(A.RENOMMAGES_ARRETES, n.nom));
// (refondu par le lot U1b, U1-6 : le conseil de l'annonce du scalpel montre le temps qui lui reste, grandeur `scalpel`,
// en tics. Forme d'avant : « const GRANDEURS = { r80: 12, r60: 9, e2: 1.5 }; ».)
const GRANDEURS = { r80: 12, r60: 9, e2: 1.5, scalpel: 1799 };
const chaines = o => (typeof o === 'string' ? [o] : Array.isArray(o) ? o.flatMap(chaines) : o && typeof o === 'object' ? Object.values(o).flatMap(chaines) : []);
function conforme(texte, { carnet = false, bouton = false } = {}) {
  const m = [...relever(texte, { carnet }), ...releverProvisoires(texte, { bouton, noms: ARRETES })];
  assert.equal(m.length, 0, decrireManques(texte, m));
}

test('I5 : le relevé refuse les noms provisoires — bouton sans crochets, phrase avec crochets, « exploratrice » partout ; le verbe courant reste permis', () => {
  const refus = (t, o) => releverProvisoires(t, o).map(m => m.forme.toLowerCase());
  assert.deepEqual(refus('Prendre', { bouton: true }), ['prendre']);
  assert.deepEqual(refus('Fantôme 10 pouls', { bouton: true }), ['fantôme 10 pouls']);
  assert.deepEqual(refus("Rejouer l'acte", { bouton: true }), ["rejouer l'acte"]);
  assert.deepEqual(refus('Touche la carte, puis [Prendre].'), ['[prendre]']);
  assert.deepEqual(refus('Touche une épingle, puis [Poussée ici] : 40 S partent vers elle.'), ['[poussée ici]']);
  assert.deepEqual(refus('Elle va prendre ce flocon.'), [], 'le verbe courant, dans une phrase du carnet');
  assert.deepEqual(refus('Tes exploratrices voient plus loin.'), ['exploratrices']);
  assert.deepEqual(refus('Une Exploratrice', { bouton: true }), ['exploratrice']);
  assert.deepEqual(refus('Poussée', { bouton: true }), [], 'le terme proposé lui-même');
  // chaque nom de la liste a sa proposition, un terme du lexique (ou un mot courant) qui passe le relevé
  for (const n of A.NOMS_PROVISOIRES) {
    assert.ok(n.propose && n.ou, n.nom);
    assert.equal(relever(n.propose).length, 0, n.propose);
    assert.equal(releverProvisoires(n.propose, { bouton: true }).length, 0, n.propose);
  }
});

test('I5 : pages et apartés de l\'acte I — aucun terme hors du lexique, aucun terme interdit du carnet', () => {
  // (lot I5-dédale du J3 : CAMPAGNE gagne l'acte II ; ses pages sont relevées par tests/carnet-acte2.test.mjs. Forme
  // d'avant : « for (let r = 0; r < CAMPAGNE.length; r++) », la table n'avait que l'acte I.)
  for (let r = 0; r < CAMPAGNE.filter(c => c.acte === 1).length; r++) {
    for (const porte of [{ sort: 'devoree' }, { sort: 'epargnee' }]) {
      const p = pageDuLieu(r, porte);
      conforme(`${p.titre}\n${p.texte}`, { carnet: true });
    }
  }
  const apartes = A.LIGNES_ACTE_I.filter(l => l.voix === 'aparte');
  // (refondu par la décision 74 (b) du J3, qui ajoute un aparté de succession par lieu : les 15 du § 4.7 se comptent hors
  // d'elles. Forme d'avant : « assert.equal(apartes.length, 15, …) ».)
  assert.equal(apartes.filter(l => !/\.succession$/.test(l.id)).length, 17, 'les apartés du § 4.7 : 6 du Détour, 5 de Premier contact, 4 de La lampe ; et les deux de 226 c');
  // (refondu au lot S1-1d, SPEC S1 § 3.4 : la ligne du relais passe à textes/ressenti.js ; forme d'avant : « apartes.length, 18 »)
  // (refondu, décision 226 c, T2b-12 : au Détour gagné, trois lignes au lieu d'une, detour.gagne.relie et detour.gagne.perdu en plus. Forme d'avant, ici et au-dessus : 15)
  assert.equal(apartes.length, 17, 'aucun aparté de succession');
  for (const l of apartes) conforme(A.texteLigne(l, GRANDEURS), { carnet: true });
});

test('I5 : conseils, titres, questions, boutons, bandeau, feuilles, Pouls, pioche, cartes et étiquettes — aucun terme hors du lexique', () => {
  const conseils = A.LIGNES_ACTE_I.filter(l => l.voix === 'conseil');
  // (refondu par le lot U1b, U1-6 : la ligne neuve detour.debut, le conseil du tic 0 du Détour, décision 125 c. Forme
  // d'avant : « assert.equal(conseils.length, 12, 'les conseils du § 4.7 : 5 du Détour, 4 de Premier contact, 3 de La lampe') ».)
  // (refondu par le lot U1e, décision 138 b : la ligne neuve contact.debut, le conseil du tic 0 de Premier contact. Forme
  // d'avant : « assert.equal(conseils.length, 13, '… ; et detour.debut (125 c)') ».)
  // (refondu à la décision 162 (g) : la ligne neuve contact.faim, la première faim d'Azur. Forme d'avant : « assert.equal(conseils.length, 14, '…
  // ; et detour.debut (125 c), contact.debut (138 b)') ».)
  // (refondu à la décision 163 (h) : la ligne neuve contact.flocon, le premier flocon de plus d'Azur. Forme d'avant : « assert.equal(conseils.length,
  // 15, '… ; et detour.debut (125 c), contact.debut (138 b), contact.faim (162 g)') ».)
  assert.equal(conseils.length, 16, 'les conseils du § 4.7 : 5 du Détour, 4 de Premier contact, 3 de La lampe ; et detour.debut (125 c), contact.debut (138 b), contact.faim (162 g), contact.flocon (163 h)');
  for (const l of conseils) {
    const t = A.texteLigne(l, GRANDEURS);
    assert.ok(!/\{|undefined|NaN/.test(t), t);
    conforme(t);
  }
  // « Acte I » : le chiffre romain n'est pas un terme du lexique (relevé : hors-lexique) ; le titre est imposé par le § 4.6,
  // la question est soumise au directeur (rapport du lot I) ; le reste du titre passe le relevé
  // (lot I5-dédale du J3 : les lieux de l'acte I seuls, CAMPAGNE gagnant l'acte II, dont les titres commencent par
  // « Acte II · » ; forme d'avant : « for (const c of CAMPAGNE) ».)
  for (const c of CAMPAGNE.filter(x => x.acte === 1)) { assert.ok(c.titre.startsWith('Acte I · ')); conforme(c.titre.slice('Acte I · '.length)); conforme(c.question); }
  for (const c of CAMPAGNE.filter(x => x.acte === 2)) { assert.ok(c.titre.startsWith('Acte II · ')); conforme(c.titre.slice('Acte II · '.length)); conforme(c.question); }
  for (const nom of Object.keys(A.BOUTONS)) conforme(A.bouton(nom), { bouton: true });
  const textes = [
    A.menaceScalpel(400), A.menaceLampe(1200), A.menaceVigilance(3), A.decompteImmobilise(55),
    ...chaines(A.feuilleRivale({ souche: 2, pulsions: [1, 2, 3, 4, 5], genre: 4, U: 2.5, prix: 1.25, aMerci: true })),
    ...chaines(A.feuilleStructureAutre({ souche: 2, t: 3, longueur: 6, gisements: 1, cellules: 12 })),
    ...chaines(A.feuilleEpingleRivale({ souche: 2, genre: 4, x: 10, y: 12, decompte: 100 })),
    ...chaines(A.feuilleTraiter({ souche: 2, reste: 30, cellules: 40, tresor: 12, humeur: -3 })),
    ...chaines(A.feuilleObservateur({ points: 3, niveau: 1, plafond: 6, gains: 4, part: 0.3, extraction: 2.5 })),
    A.apercuCran(1, 3.2, 2.5), A.apercuCuriosite(2, 1.5, 3), A.apercuGarde(2, 0.8), A.verrouReglage(300),
    A.PIOCHE.titre, ...A.CATEGORIES_PROFIL.map((_, k) => A.ligneProfil(k, 250)), A.nomCarte(0, 2), A.attenteCarte(),
    ...chaines({ ...A.FIN_ACTE, titre: A.FIN_ACTE.titre.replace(/ I$/, '') }), A.ligneAttenteFin(1, 1),
    A.tombeDans(3), A.fragiliteDe(0.42), A.dansSecondes(100), A.avancePoussee(3, 8), A.decompteMenace(400),
  ];
  for (const t of textes) conforme(t);
  assert.equal(A.FIN_ACTE.titre, "Fin de l'acte I", 'le titre du § 4.6, « I » au directeur comme celui des titres');
});

test('I5 : chaque ligne de l\'acte I a son ancrage, une seule fois, et sa grandeur nommée', () => {
  const ids = A.LIGNES_ACTE_I.map(l => l.id);
  assert.equal(new Set(ids).size, ids.length, 'un identifiant par ligne');
  for (const l of A.LIGNES_ACTE_I) {
    assert.ok(['detour', 'contact', 'lampe'].includes(l.lieu), l.id);
    assert.ok(ANCRAGES_ACTE_I[l.id], `l'ancrage de ${l.id}`);
    // une grandeur entre accolades est nommée par la ligne, et la ligne ne s'écrit pas sans elle
    // (refondu par le lot U1b, U1-6 : la grandeur `scalpel` du conseil de l'annonce. Forme d'avant :
    // « assert.ok(['r80', 'r60', 'e2'].includes(g), … ) ».)
    // (refondu, décision 155 g du J3, D8 : la grandeur `coups` de detour.intervention, les coups de scalpel passés. Forme d'avant :
    // « ['r80', 'r60', 'e2', 'scalpel'] ».)
    // (refondu, décision 168 a : la grandeur `morsure` de contact.telegraphe, le délai d'une Morsure d'Azur. Forme d'avant :
    // « ['r80', 'r60', 'e2', 'scalpel', 'coups'] ».)
    for (const g of l.grandeurs) assert.ok(['r80', 'r60', 'e2', 'scalpel', 'coups', 'morsure'].includes(g), `${l.id} : ${g}`);
  }
  for (const id of Object.keys(ANCRAGES_ACTE_I)) assert.ok(ids.includes(id), `ancrage sans ligne : ${id}`);
  // les lignes du § 4.7 : 11 du Détour, 9 de Premier contact, 7 de La lampe ; (refondu par la décision 74 (b) du J3) plus
  // une ligne de succession par lieu. Forme d'avant : « parLieu = l => A.LIGNES_ACTE_I.filter(x => x.lieu === l).length »
  // égal à [11, 9, 7].
  const parLieu = l => A.LIGNES_ACTE_I.filter(x => x.lieu === l && x.id !== `${l}.succession`).length;
  // (refondu par le lot U1b, U1-6 : la ligne neuve detour.debut, décision 125 c. Formes d'avant : [11, 9, 7] et
  // [12, 10, 8].)
  // (refondu par le lot U1e, décision 138 b : la ligne neuve contact.debut. Formes d'avant : [12, 9, 7] et [13, 10, 8].)
  // (refondu à la décision 162 (g) : la ligne neuve contact.faim. Forme d'avant, ici et plus bas : [12, 10, 7].)
  // (refondu à la décision 163 (h) : la ligne neuve contact.flocon. Forme d'avant, ici et plus bas : [12, 11, 7].)
  // (refondu, décision 226 c, T2b-12 : les lignes neuves detour.gagne.relie et detour.gagne.perdu. Forme d'avant, ici et plus bas : [12, 12, 7].)
  assert.deepEqual([parLieu('detour'), parLieu('contact'), parLieu('lampe')], [14, 12, 7]);
  // (refondu au lot S1-1d : plus de ligne de succession ; forme d'avant : [13, 11, 8])
  assert.deepEqual(['detour', 'contact', 'lampe'].map(l => A.LIGNES_ACTE_I.filter(x => x.lieu === l).length), [14, 12, 7]);
});

// Décision 92 (c) : les deux règles de geste confirmées (2c96fc3, 851804e) s'écrivent dans l'aide des gestes de l'acte I
// (AIDE_GESTES, voix de l'instinct), avec les gestes du § 6.1 ; chaque texte passe le relevé du lexique.
test('décision 92 (c) : l\'aide des gestes de l\'acte I écrit les gestes du § 6.1 et les deux règles confirmées ; chaque texte passe le relevé', () => {
  assert.ok(A.AIDE_GESTES && Object.isFrozen(A.AIDE_GESTES), 'AIDE_GESTES, gelée');
  for (const cle of ['appel', 'appelFlocon', 'feuille', 'morsure', 'lame', 'pouls', 'pioche']) assert.equal(typeof A.AIDE_GESTES[cle], 'string', cle);
  for (const t of Object.values(A.AIDE_GESTES)) conforme(t);
  // 2c96fc3 : le toucher sur un flocon senti, sous le corps ou à son bord, appelle même quand seules tes structures sont là
  assert.match(A.AIDE_GESTES.appelFlocon, /Appel/); assert.match(A.AIDE_GESTES.appelFlocon, /bord/);
  // 851804e : l'appui long ouvre la feuille de toute structure du joueur
  assert.match(A.AIDE_GESTES.feuille, /^Appui long sur une de tes structures : sa feuille/);
  assert.match(A.AIDE_GESTES.pioche, /carte/);
});

test('décision 93 c (contre-d92, mineur) : l\'aperçu de la Largeur s\'accorde — 0 et 1 au singulier, 2 et plus au pluriel', () => {
  assert.equal(A.apercuCarte(2, 1, 1), 'bord : 1 cellule gagnée, 1 perdue');
  assert.equal(A.apercuCarte(2, 0, 0), 'bord : 0 cellule gagnée, 0 perdue');
  assert.equal(A.apercuCarte(2, 4, 2), 'bord : 4 cellules gagnées, 2 perdues');
  assert.equal(A.apercuCarte(2, 1.4, 2.4), 'bord : 1 cellule gagnée, 2 perdues');
});

test('décision 93 b : la décision 49 est appliquée — chaque nom provisoire a son terme arrêté, et les boutons l\'écrivent', () => {
  assert.deepEqual(A.RENOMMAGES_ARRETES, { Prendre: 'Exprimer', 'Fantôme 10 pouls': 'Lire', exploratrice: 'Avancée', 'Poussée ici': 'Poussée', "Rejouer l'acte": 'Rejouer' });
  assert.deepEqual(['prendre', 'fantomeCarte', 'poussee', 'rejouerActe'].map(A.bouton), ['Exprimer', 'Lire', 'Poussée', 'Rejouer']);
});

// Décision 68 (c) du J3 : les lignes du carnet de La lampe sous S8S (décision 63) — lampe.debut (conseil du tic 0) et
// lampe.gagne (aparté de la victoire) — prennent le texte exact de la décision ; chacune passe le relevé du lexique (dans
// sa voix) et « exploratrice » reste refusé (décision 93 b du J2). Avant : « Curiosité : tu vois plus loin, et lui te voit
// mieux. Bouton Pouls. » et « Elle a atteint le grain d'en face. ». Mutation : remettre l'un des textes d'avant.
test('décision 68 (c) du J3 : lampe.debut et lampe.gagne au texte de la décision, au relevé du lexique, sans « exploratrice »', () => {
  const ligne = id => A.LIGNES_ACTE_I.find(l => l.id === id);
  const debut = ligne('lampe.debut'), gagne = ligne('lampe.gagne');
  // (refondu au lot S1-1f, décision 154 c : le conseil dit les crans ; forme de la décision 68 c : « 'Curiosité : tes cellules en
  // quête trouvent ce qui ne sent rien. Bouton Pouls.' »)
  assert.equal(A.texteLigne(debut, GRANDEURS), 'Curiosité 1 : ton corps suit l\'odeur des flocons. À 2, il explore partout. Bouton Pouls.');
  assert.equal(debut.voix, 'conseil');
  assert.equal(A.texteLigne(gagne, GRANDEURS), 'Elle a trouvé le garde-manger, puis tenu le grain riche.');
  assert.equal(gagne.voix, 'aparte');
  conforme(A.texteLigne(debut, GRANDEURS));
  conforme(A.texteLigne(gagne, GRANDEURS), { carnet: true });
  for (const l of [debut, gagne]) assert.equal(releverProvisoires(A.texteLigne(l, GRANDEURS)).length, 0, `${l.id} : aucun nom provisoire, « exploratrice » compris`);
});

// Décision 74 (b) du J3 : la ligne du carnet de l'acte I pour coeurSuccede (décision 68 a), « Un autre cœur a pris le
// relais. », dans chaque lieu du carnet de l'acte I (Le détour, Premier contact, La lampe) ; aparté (la voix du laborantin,
// qui constate ; Choix de T5) ; elle passe le relevé du lexique dans la voix du carnet, sans nom provisoire. Avant : aucune
// ligne (décision 68 a, « sans ligne »). Mutation : un autre texte, une autre voix, un lieu sans la ligne.
// (refondu au lot S1-1d, SPEC S1 § 3.4 : la ligne dit quel cœur est mort, de quoi, et lequel prend le relais, à chaque relais ;
// son texte est dans textes/ressenti.js. Forme d'avant, titre « décision 74 (b) du J3 : la ligne de coeurSuccede, « Un autre cœur
// a pris le relais. », aparté, dans les trois lieux du carnet de l'acte I, au relevé du lexique » : pour chaque lieu, la ligne
// `${lieu}.succession` trouvée, « A.texteLigne(l, GRANDEURS) === 'Un autre cœur a pris le relais.' », « l.voix === 'aparte' », sans
// structure ni grandeur, conforme au lexique ; trois lignes en tout.)
// (Décision 186 e : les côtés se disent comme on les voit. Forme d'avant : « Ton cœur de l'est… Celui de l'ouest », « du sud », « du nord ».)
test('décision 74 (b) du J3, refondue par S1 § 3.4 : la ligne du relais nomme le cœur mort et celui qui le relaie, dans les quatre directions, au relevé du lexique', () => {
  for (const [dx, dy, faim, texte] of [
    [30, 2, true, 'Ton cœur de droite est mort de faim ici. Celui de gauche prend le relais.'],
    [-30, 2, false, 'Ton cœur de gauche est mort ici. Celui de droite prend le relais.'],
    [2, 30, false, 'Ton cœur du bas est mort ici. Celui du haut prend le relais.'],
    [2, -30, true, 'Ton cœur du haut est mort de faim ici. Celui du bas prend le relais.'],
  ]) {
    assert.equal(ligneRelais(dx, dy, faim), texte);
    conforme(texte, { carnet: true });
    assert.equal(releverProvisoires(texte).length, 0);
  }
  assert.equal(A.LIGNES_ACTE_I.filter(x => /\.succession$/.test(x.id)).length, 0);
});
