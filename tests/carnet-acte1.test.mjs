// I5 (cahier du jalon 2, J2-53 sous Node ; § 4.6, § 4.7, § 5.5 ; lot I) : le carnet de l'acte I. Les pages des jours 1,
// 2, 3 et 5, les deux variantes du jour 5 (porte.azur.sort ; Azur sans cellule vivante compte pour dévorée), les
// ancrages (chaque aparté et chaque conseil sort une fois par lieu, au premier de ses événements ; un nom de structure
// n'y paraît qu'après sa puce ; un conseil qui montre une grandeur attend qu'elle soit lue), et la source unique :
// CAMPAGNE dans src/interface/textes/campagne.js, dans l'ordre de LIEUX_ACTE_I, avec les questions du § 1, et aucun autre
// fichier de src/ n'écrit un nom de lieu de l'acte I.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CAMPAGNE, pageDuLieu, titreLieu } from '../src/interface/textes/campagne.js';
const TOUTE = CAMPAGNE;
import { LIGNES_ACTE_I, texteLigne, PAGES_ACTE_I } from '../src/interface/textes/acte1.js';
import { PAGE_JOUR_1 } from '../src/interface/textes/eveil.js';
import { creerCarnetActe1, dureeOuverture, DUREE_LIGNE } from '../src/interface/carnet.js';
import { LIEUX_ACTE_I } from '../src/jeu/campagne.js';
import { creerLecteur, coderStructure, TYPES_STRUCTURE, GENRES_ANNONCE, GENRES_INTENTION, GENRES, coderEtat } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';
import { creerPartie, avancerPartie, porteePartie, sortRivale, mondeDe } from '../src/jeu/partie.js';
import { mourir, nouveauCoeur } from '../src/logique/corps.js';
import { creerCampagne, ecrireBlocCampagne, lireBlocCampagne, TAILLE_BLOC_CAMPAGNE } from '../src/jeu/campagne.js';
import { carteFinActeModele } from '../src/interface/hud.js';
import { relever } from './aides/lexique.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const RACINE = new URL('..', import.meta.url).pathname;

// (Refondu au lot I5-dédale du J3 : CAMPAGNE gagne les six lieux de l'acte II, partie 5 § 4.2 ; l'essai lit les lieux de
// l'acte I, les quatre premiers, et vérifie qu'ils sont ceux de LIEUX_ACTE_I. Forme d'avant : « const CAMPAGNE » était la
// table entière, et « assert.deepEqual(CAMPAGNE.map(c => c.lieu), [...LIEUX_ACTE_I]) » ouvrait l'essai.)
test('I5 : CAMPAGNE, la source unique — ordre de LIEUX_ACTE_I, jours 1, 2, 3, 5, titres « Acte I · Jour n · Nom », questions du § 1', () => {
  assert.deepEqual(TOUTE.slice(0, LIEUX_ACTE_I.length).map(c => c.lieu), [...LIEUX_ACTE_I]);
  assert.ok(TOUTE.slice(LIEUX_ACTE_I.length).every(c => c.acte === 2), 'après l\'acte I, les lieux de l\'acte II');
  const CAMPAGNE = TOUTE.filter(c => c.acte === 1);
  assert.deepEqual(CAMPAGNE.map(c => c.lieu), [...LIEUX_ACTE_I]);
  assert.deepEqual(CAMPAGNE.map(c => c.jour), [1, 2, 3, 5]);
  assert.ok(CAMPAGNE.every(c => c.acte === 1));
  assert.deepEqual(CAMPAGNE.map(c => c.titre), CAMPAGNE.map(c => `Acte I · Jour ${c.jour} · ${c.nom}`));
  assert.deepEqual(CAMPAGNE.map(c => c.question), ['Où as-tu faim ?', 'Un chemin ou deux ?', 'Dévorer ou épargner ?', 'Quand avancer ?']);
  assert.deepEqual(CAMPAGNE.map((_, r) => titreLieu(r)), CAMPAGNE.map(c => c.titre));
  assert.ok(Object.isFrozen(TOUTE) && TOUTE.every(Object.isFrozen));
});

// (Refondu au lot I5-dédale du J3 : les noms lus sont ceux de l'acte I ; ceux de l'acte II sont vérifiés à l'I5 de chaque
// lieu, tests/carnet-acte2.test.mjs pour Le dédale. Forme d'avant : « const noms = CAMPAGNE.map(c => c.nom) ».)
test('I5 : aucun autre fichier de src/ n\'écrit un nom de lieu de l\'acte I (hors commentaires ; le lexique et la v1 exceptés)', () => {
  const noms = CAMPAGNE.filter(c => c.acte === 1).map(c => c.nom), fichiers = [];
  const parcourir = d => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) parcourir(p); else if (/\.(m?js|json)$/.test(f)) fichiers.push(p); } };
  for (const d of ['interface', 'jeu', 'logique', 'peau']) parcourir(join(RACINE, 'src', d));
  const exceptes = ['src/interface/textes/campagne.js', 'src/interface/textes/lexique.js'];
  // la lampe de l'observateur, nom commun en tête d'un aparté du § 4.7 (lampe.intervention), n'est pas le lieu
  // (décision 89 : la lampe brûle le grain riche ; avant, « La lampe chauffe ce côté. »)
  // (lot S1-1d : le conseil de l'annonce, « La lampe s'allumera sur le grain marqué », nomme la même lampe ; forme d'avant : la
  // première phrase seule)
  const communs = [['src/interface/textes/acte1.js', "La lampe chauffe le grain."], ['src/interface/textes/acte1.js', "La lampe s'allumera sur le grain marqué"]];
  const sansCommentaires = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
  const trouves = [];
  for (const f of fichiers) {
    const r = relative(RACINE, f);
    if (exceptes.includes(r)) continue;
    let s = sansCommentaires(readFileSync(f, 'utf8'));
    for (const [g, phrase] of communs) if (g === r) s = s.split(phrase).join('');
    for (const n of noms) if (new RegExp(`(?<![\\p{L}])${n.replace(/ /g, '\\s+')}(?![\\p{L}])`, 'u').test(s)) trouves.push(`${r} : ${n}`);
  }
  assert.deepEqual(trouves, []);
});

test('I5 : les pages des jours 1, 2, 3 et 5 ; le jour 5 selon le sort d\'Azur', () => {
  assert.deepEqual(pageDuLieu(0), { titre: PAGE_JOUR_1.titre, texte: PAGE_JOUR_1.texte });
  assert.equal(pageDuLieu(1).titre, 'Jour 2');
  assert.equal(pageDuLieu(1).texte, "J'ai posé un éclat de verre au milieu. Je prélèverai deux fois au scalpel, là où elle fait passer le plus.");
  assert.equal(pageDuLieu(2).titre, 'Jour 3');
  assert.equal(pageDuLieu(2).texte, "J'ai mis la bleue dans la même boîte, derrière un cercle de verre ouvert d'un côté. Ses fils ne se rejoignent jamais.");
  const devoree = 'Elle a dévoré la bleue. Dévoré.', epargnee = 'Elle a épargné la bleue. Elle la laisse vivre à côté d\'elle.';
  assert.equal(pageDuLieu(3, { sort: 'devoree' }).texte, devoree);
  assert.equal(pageDuLieu(3, { sort: 'epargnee' }).texte, epargnee);
  assert.equal(pageDuLieu(3, { sort: null, azurVivante: false }).texte, devoree, 'Azur sans cellule vivante à la fin de Premier contact');
  assert.equal(pageDuLieu(3, { sort: 'devoree' }).titre, 'Jour 5');
  // les pages viennent d'acte1.js, CAMPAGNE les porte
  assert.equal(CAMPAGNE[1].page, PAGES_ACTE_I[2]);
});

// ---------------------------------------------------------------- les ancrages

const W = 104;
const CORPS = [...segment(44, 52, 60, 52), ...segment(44, 53, 60, 53)];
function trame(o = {}) {
  return creerLecteur().lire(trameEveil({
    tic: o.tic ?? 100, corps: CORPS, structures: o.structures ?? [], evenements: o.evenements ?? [],
    j2: { territoire: (x, y) => (x <= 64 ? 1 : 2), annonces: o.annonces ?? [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], structuresAutres: o.structuresAutres ?? [], tableauBord: [o.tb ?? new Array(24).fill(0)] },
  }));
}
// (refondu par le lot U1b, U1-6 : le conseil de l'annonce du scalpel attend le temps qui lui reste, grandeur `scalpel`.
// Forme d'avant : « const GRANDEURS = () => ({ r80: 12, r60: 9, e2: 1.5 }); ».)
// (décision 155 g : `coups`, les prélèvements passés, que la ligne detour.intervention compte. Avant : sans lui, « Trois coups » écrit en dur)
// (décision 168 a : `morsure`, le temps qui reste à la Morsure annoncée d'Azur, que son conseil lit. Avant : sans lui, « dans 10 s » écrit en dur)
const GRANDEURS = () => ({ r80: 12, r60: 9, e2: 1.5, scalpel: 1799, coups: 1, morsure: 60 });
function jouer(lieu, suites, { grandeurs = GRANDEURS, notions = [] } = {}) {
  const c = creerCarnetActe1({ lieu, grandeurs });
  let temps = 0;
  for (const o of suites) { c.trame(trame(o), temps, { notions }); for (let k = 0; k < 3 * DUREE_LIGNE; k++) c.avancer(temps += 1); }
  for (let k = 0; k < 40 * DUREE_LIGNE; k++) c.avancer(temps += 1);
  return c;
}
const ids = c => c.historique.map(h => h.id);
const texte = id => texteLigne(LIGNES_ACTE_I.find(l => l.id === id), GRANDEURS());

test('I5 : Le détour — la première annonce du scalpel sort son aparté puis son conseil, une seule fois ; la Fourche et l\'Anneau à leur premier ; fin du lieu', () => {
  const annonce = { type: 'annonce', a1: GENRES_ANNONCE.prelevement, a2: 1000, a3: 5 };
  const premierPont = { type: 'structure', a1: GENRES.premier, a2: 4, a3: coderStructure(TYPES_STRUCTURE.pont, 0) };
  const c = jouer('detour', [
    { evenements: [premierPont] },
    { evenements: [annonce] }, { evenements: [annonce] },
    { evenements: [{ type: 'structure', a1: GENRES.premier, a2: 7, a3: coderStructure(TYPES_STRUCTURE.fourche, 0) }] },
    { evenements: [{ type: 'structure', a1: GENRES.premier, a2: 8, a3: coderStructure(TYPES_STRUCTURE.boucle, 1) }] },
    { evenements: [{ type: 'intervention', a1: GENRES_ANNONCE.prelevement, a2: 3, a3: 5000 }] },
    { evenements: [{ type: 'lieuGagne' }] },
  ]);
  // (refondu par le lot U1b, U1-6 : la première trame du Détour sort son conseil du tic 0, detour.debut, décision 125 c ;
  // les indices de l'historique suivent. Forme d'avant : la liste sans 'detour.debut' en tête, historique[0] l'aparté de
  // l'annonce, historique[4] le conseil de la Boucle.)
  assert.deepEqual(ids(c), ['detour.debut', 'detour.annonce.aparte', 'detour.annonce.conseil', 'detour.fourche', 'detour.anneau.aparte', 'detour.boucle.conseil', 'detour.intervention', 'detour.gagne']);
  assert.equal(c.historique[1].texte, 'Je note l\'endroit où elle fait passer le plus.');
  assert.equal(c.historique[1].voix, 'aparte'); assert.equal(c.historique[2].voix, 'conseil');
  assert.equal(c.historique[5].texte, texte('detour.boucle.conseil'));
  assert.ok(c.historique[5].texte.includes('+ 1,5 S'), c.historique[5].texte);
});

test('I5 : un nom de structure n\'entre au carnet qu\'après sa puce ; une Boucle sans Anneau n\'a pas l\'aparté de l\'Anneau', () => {
  // le conseil de l'annonce nomme le pont : sans puce de Pont, il attend ; la puce vient, il sort
  const annonce = { type: 'annonce', a1: GENRES_ANNONCE.prelevement, a2: 1000, a3: 5 };
  // (refondu par le lot U1b, U1-6 : 'detour.debut' en tête, la ligne du tic 0. Formes d'avant : ['detour.annonce.aparte'],
  // ['detour.annonce.aparte', 'detour.annonce.conseil'] et ['detour.boucle.conseil'].)
  const sansPuce = jouer('detour', [{ evenements: [annonce] }]);
  assert.deepEqual(ids(sansPuce), ['detour.debut', 'detour.annonce.aparte']);
  const avecPuce = jouer('detour', [{ evenements: [annonce] }, { evenements: [{ type: 'structure', a1: GENRES.premier, a2: 4, a3: coderStructure(TYPES_STRUCTURE.pont, 0) }] }]);
  assert.deepEqual(ids(avecPuce), ['detour.debut', 'detour.annonce.aparte', 'detour.annonce.conseil']);
  const boucle = jouer('detour', [{ evenements: [{ type: 'structure', a1: GENRES.premier, a2: 8, a3: coderStructure(TYPES_STRUCTURE.boucle, 0) }] }]);
  assert.deepEqual(ids(boucle), ['detour.debut', 'detour.boucle.conseil']);
  // chaque ligne qui nomme une structure le déclare, et réciproquement
  for (const l of LIGNES_ACTE_I) {
    const t = texteLigne(l, GRANDEURS()).toLowerCase();
    for (const [nom, code] of Object.entries(TYPES_STRUCTURE)) {
      const nomme = new RegExp(`(?<![\\p{L}])${nom === 'charniere' ? 'charnière' : nom === 'avancee' ? 'avancée' : nom}s?(?![\\p{L}])`, 'u').test(t);
      assert.equal(nomme, l.structures.includes(code), `${l.id} : ${nom}`);
    }
  }
});

test('I5 : un conseil qui montre une grandeur attend qu\'elle soit lue ; le Cœur repu attend la Poussée ouverte', () => {
  const affame = { type: 'coeurAffame', a1: 0 };
  // (refondu par le lot U1b, U1-6 : la première trame du Détour sort detour.debut, qui ne montre aucune grandeur ; les
  // lignes lues ici viennent après elle. Formes d'avant : [], ['detour.affame'], historique[0], [] et ['detour.repu'].)
  const sans = jouer('detour', [{ evenements: [affame] }], { grandeurs: () => ({ r80: null, r60: null, e2: null }) });
  assert.deepEqual(ids(sans), ['detour.debut']);
  const avec = jouer('detour', [{ evenements: [affame] }]);
  assert.deepEqual(ids(avec), ['detour.debut', 'detour.affame']);
  assert.equal(avec.historique[1].texte, texte('detour.affame'));
  assert.ok(avec.historique[1].texte.includes('12 S') && avec.historique[1].texte.includes('9'), avec.historique[1].texte);
  assert.deepEqual(ids(jouer('detour', [{ evenements: [{ type: 'coeurRepu', a1: 0 }] }])), ['detour.debut']);
  assert.deepEqual(ids(jouer('detour', [{ evenements: [{ type: 'coeurRepu', a1: 0 }] }], { notions: ['poussee'] })), ['detour.debut', 'detour.repu']);
});

test('I5 : Premier contact — contact noué, télégraphe d\'une Morsure, Pont d\'Azur dans ton territoire, entaille, cœur à merci, dévorée ; chaque ligne une fois', () => {
  const pontAzur = [2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 62, 52, coderEtat(false, 6), 0, 1000, 1, 5];
  const c = jouer('contact', [
    { evenements: [{ type: 'contactNoue', a1: 1, a2: 2 }] }, { evenements: [{ type: 'contactNoue', a1: 1, a2: 2 }] },
    { evenements: [{ type: 'telegraphe', a1: 2, a2: GENRES_INTENTION.morsure, a3: 300 }] },
    { structuresAutres: [pontAzur] },
    { structuresAutres: [pontAzur], evenements: [{ type: 'entaille', a1: 2, a2: 52 * W + 66 }] },
    { evenements: [{ type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }] },
    { evenements: [{ type: 'devore', a1: 2, a2: 1 }, { type: 'lieuGagne' }] },
  ]);
  // (refondu par le lot U1e, décision 138 b : la première trame de Premier contact sort son conseil du tic 0,
  // contact.debut. Formes d'avant : la liste sans 'contact.debut' en tête ; [] pour le Pont lointain ; ['contact.epargne',
  // 'contact.perdu'] pour épargnée puis perdu.)
  assert.deepEqual(ids(c), ['contact.debut', 'contact.noue.aparte', 'contact.noue.conseil', 'contact.telegraphe', 'contact.pont', 'contact.entaille', 'contact.merci', 'contact.devore']);
  // un Pont d'Azur hors de ton territoire ne dit rien (seule la ligne du début sort)
  const loin = [2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 80, 52, coderEtat(false, 6), 0, 1000, 1, 5];
  assert.deepEqual(ids(jouer('contact', [{ structuresAutres: [loin] }])), ['contact.debut']);
  // épargnée ; lieu perdu
  assert.deepEqual(ids(jouer('contact', [{ evenements: [{ type: 'epargne', a1: 2, a2: 1 }] }, { evenements: [{ type: 'lieuPerdu', a1: 4 }] }])), ['contact.debut', 'contact.epargne', 'contact.perdu']);
});

test('I5 : La lampe — le conseil du tic 0, l\'annonce de la lampe, son intervention, la fin de la première lampe ; les lignes d\'un autre lieu ne sortent pas', () => {
  const lampe = (etat) => [GENRES_ANNONCE.lampe, 0, 1000, 1600, 0, 0, 0, 0, -1, -1, -1, etat];
  const c = jouer('lampe', [
    { tic: 0 },
    { evenements: [{ type: 'annonce', a1: GENRES_ANNONCE.lampe, a2: 1000 }], annonces: [lampe(0)] },
    { evenements: [{ type: 'intervention', a1: GENRES_ANNONCE.lampe, a2: 30, a3: 9000 }], annonces: [lampe(1)] },
    { annonces: [lampe(2)] },
    { evenements: [{ type: 'annonce', a1: GENRES_ANNONCE.prelevement, a2: 1000 }, { type: 'contactNoue', a1: 1, a2: 2 }, { type: 'lieuPerdu', a1: 1 }] },
  ]);
  assert.deepEqual(ids(c), ['lampe.debut', 'lampe.annonce.aparte', 'lampe.annonce.conseil', 'lampe.intervention', 'lampe.finLampe', 'lampe.perdu']);
});

test('I5 : une ligne à la fois, 6 s chacune, dans l\'ordre de leurs événements', () => {
  const c = creerCarnetActe1({ lieu: 'contact', grandeurs: GRANDEURS });
  // (refondu par le lot U1e, décision 138 b : la première trame sort d'abord contact.debut, 6 s, puis les lignes de ses
  // événements. Forme d'avant : sans la ligne du début, « assert.equal(c.ligne().id, 'contact.noue.aparte') » d'emblée.)
  c.trame(trame({ evenements: [{ type: 'contactNoue', a1: 1, a2: 2 }, { type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }] }), 0, { notions: [] });
  assert.equal(c.ligne().id, 'contact.debut');
  // (refondu, lot T3-6, règle du directeur : une ouverture suit ses mots ; les 27 de contact.debut restent 9 s. Forme d'avant : 6 s, « O = DUREE_LIGNE », et la suite 3 s plus tôt)
  const O = dureeOuverture(c.ligne().texte); assert.equal(O, 9);
  c.avancer(O - 0.1); assert.equal(c.ligne().id, 'contact.debut');
  // (la suite d'avant, décalée de la ligne du début : « avancer(D − 0,1) noue.aparte ; avancer(D + 0,1) noue.conseil ;
  // avancer(2 D + 0,2) merci ; avancer(3 D + 0,3) aucune »)
  c.avancer(O + 0.1); assert.equal(c.ligne().id, 'contact.noue.aparte');
  c.avancer(O + DUREE_LIGNE - 0.1); assert.equal(c.ligne().id, 'contact.noue.aparte');
  c.avancer(O + DUREE_LIGNE + 0.1); assert.equal(c.ligne().id, 'contact.noue.conseil');
  c.avancer(O + 2 * DUREE_LIGNE + 0.2); assert.equal(c.ligne().id, 'contact.merci');
  c.avancer(O + 3 * DUREE_LIGNE + 0.3); assert.equal(c.ligne(), null);
});

test('décision 91 a, J2-53 : campagne g1, Azur éteinte sans merci à Premier contact (aucun Dévorer) — porte « eteinte », page du jour 5 et carte de fin « éteinte », jamais « dévorée »', () => {
  // le bloc de Premier contact de tests/donnees/j2-campagne-g1.json, rejoué : Azur meurt au tic 6 379 sans être à merci
  // (aucun événement devore) ; le relevé de la nuit 3 (batteries.md, J2-53) lisait « Elle a dévoré la bleue » sur une telle fin
  // Refondu par la décision 72 du J3 : la fin datée de Premier contact passe à 6 000 et le Scripté porte P1 ; la campagne g1
  // réenregistrée gagne Premier contact à 3 840, et Azur ne s'y éteint plus. Le bloc d'avant est gardé tel quel dans
  // tests/donnees/j2-campagne-g1-contact-7200.json et rejoué sous la fin de 7 200 qu'il porte (celle de contact.json avant la
  // décision 72). Ancienne forme : `J = JSON.parse(… 'tests/donnees/j2-campagne-g1.json' …), b = J.lieux[2]`, joué sous
  // contact.json tel quel.
  const b = JSON.parse(readFileSync(join(RACINE, 'tests/donnees/j2-campagne-g1-contact-7200.json'), 'utf8'));
  assert.equal(b.lieu, 'contact'); assert.equal(b.fin, 7200);
  // (S1 § 0.4 : et sans les données S1 du lieu, que ce journal n'a pas connues ; ancienne forme : contact.json et la fin)
  const P = creerPartie({ ...sansS1(JSON.parse(readFileSync(join(RACINE, 'src/logique/lieux/contact.json'), 'utf8'))), fin: b.fin }, { graine: b.graine, porte: b.porte, journal: b.journal });
  const m = mondeDe(P);
  let devore = 0;
  for (let t = 0; t < b.duree; t++) { avancerPartie(P, 1); for (const e of m.evenements) if (e.type === 'devore' && e.tic === m.tic - 1) devore++; }
  assert.equal(m.organismes[2].n, 0, 'Azur sans cellule'); assert.equal(devore, 0, 'aucun Dévorer');
  const porte = porteePartie(P);
  assert.equal(porte.azur.sort, 'eteinte');
  // la page du jour 5 (comme page.js : azurVivante faux) et la carte de fin de l'acte (sort porté par La lampe, sans Azur)
  const page = pageDuLieu(3, { sort: porte.azur.sort, azurVivante: false });
  assert.equal(page.titre, 'Jour 5');
  assert.ok(/éteinte/.test(page.texte) && !/dévor/i.test(page.texte) && !/épargn/i.test(page.texte), page.texte);
  assert.deepEqual(relever(page.texte, { carnet: true }), [], 'la voix du carnet, dans le lexique');
  const carte = carteFinActeModele({ sort: porte.azur.sort });
  assert.equal(carte.lignes[0], 'Azur éteinte');
  assert.ok(!carte.lignes.some(l => /dévor/i.test(l)));
  // la sauvegarde entre les deux lieux garde le sort
  const c = creerCampagne({ graine: 1 }); c.rang = 3; c.porte = porte;
  const vue = new DataView(new ArrayBuffer(TAILLE_BLOC_CAMPAGNE));
  ecrireBlocCampagne(c, vue, 0);
  assert.equal(lireBlocCampagne(vue, 0).porte.azur.sort, 'eteinte');
});

// Décision 176 du J3 : Azur vaincue par la mort de son dernier cœur garde ses cellules ; la campagne la croyait vivante (« Elle a épargné la
// bleue », « Azur jamais rencontrée ») juste après la carte « Le dernier cœur d'Azur est mort. » (contre-épreuve de 171, J2-38 graine 5).
test('carnet : Azur sans cœur est éteinte, même s\'il lui reste des cellules ; son cœur vivant ou provisoire la garde sans sort', () => {
  const lieu = JSON.parse(readFileSync(join(RACINE, 'src/logique/lieux/contact.json'), 'utf8'));
  const scene = () => { const P = creerPartie(lieu, { graine: 5 }), m = mondeDe(P); return { P, m, az: m.organismes[2] }; };
  let { P, m, az } = scene();
  assert.equal(porteePartie(P).azur.sort, null, 'témoin : son cœur bat');
  const autre = az.liste[az.n - 1];
  mourir(m, az, az.etat.coeurs[0].cellule);
  assert.ok(az.n > 20, 'il lui reste ses cellules');
  const sort = porteePartie(P).azur.sort;
  assert.equal(sort, 'eteinte');
  assert.ok(/éteinte/.test(pageDuLieu(3, { sort, azurVivante: sort !== 'eteinte' }).texte));
  assert.equal(carteFinActeModele({ sort }).lignes[0], 'Azur éteinte');
  assert.equal(sortRivale(m, az), 'eteinte', "l'acte II lit la même règle");
  az.etat.coeurs.push(nouveauCoeur(m.K, autre, 0, 1));
  assert.equal(porteePartie(P).azur.sort, null, 'un cœur provisoire lui reste : elle vit');
  az.etat.coeurs.pop(); az.etatJ2.epargnee = true;
  assert.equal(porteePartie(P).azur.sort, 'epargnee', 'épargnée avant tout');
});

// Décision 68 (a) du J3 : coeurSuccede (code 59 du champ 17 ; a1 le cœur, a2 la cellule, a3 l'organisme) est lu par le
// carnet de l'acte I. Aucune ligne ne lui est attachée (la décision n'en écrit pas, et aucun texte ne s'invente : le
// rapport de T3 en propose une au directeur) : le carnet relève les successions du joueur, dans l'ordre, avec leur
// instant (successions()), et ignore celles d'un autre organisme ; ses lignes ne changent pas. Mutation : un carnet qui
// ne lit pas le code 59 (ou qui lit celui d'une rivale) fait échouer cet essai.
// (renommé par la décision 76 (d) du J3 : la ligne de la décision 74 (b) existe, l'essai la met à part. Titre d'avant :
// « décision 68 (a) du J3 : le carnet de l'acte I lit coeurSuccede (code 59) du joueur — cœur, cellule, instant — sans
// ligne neuve ».)
test('décision 68 (a) du J3 : le carnet de l\'acte I lit coeurSuccede (code 59) du joueur — cœur, cellule, instant — ; aucune ligne neuve hors celle de la décision 74 (b)', () => {
  for (const lieu of ['detour', 'contact', 'lampe']) {
    const c = creerCarnetActe1({ lieu, grandeurs: GRANDEURS });
    assert.equal(typeof c.successions, 'function', 'le carnet de l\'acte I rend ses successions lues');
    assert.deepEqual(c.successions(), []);
    c.trame(trame({ evenements: [{ type: 59, a1: 1, a2: 52 * W + 50, a3: 2 }] }), 1, { notions: [] });
    assert.deepEqual(c.successions(), [], 'la succession d\'un autre organisme n\'est pas celle du joueur');
    c.trame(trame({ tic: 110, evenements: [{ type: 59, a1: 1, a2: 52 * W + 50, a3: 1 }] }), 2, { notions: [] });
    c.trame(trame({ tic: 120, evenements: [{ type: 59, a1: 0, a2: 53 * W + 48, a3: 1 }] }), 3, { notions: [] });
    assert.deepEqual(c.successions(), [{ coeur: 1, cellule: 52 * W + 50, temps: 2 }, { coeur: 0, cellule: 53 * W + 48, temps: 3 }], lieu);
    const vide = creerCarnetActe1({ lieu, grandeurs: GRANDEURS });
    vide.trame(trame({}), 1, { notions: [] }); vide.trame(trame({ tic: 110 }), 2, { notions: [] }); vide.trame(trame({ tic: 120 }), 3, { notions: [] });
    for (let k = 0; k < 40 * DUREE_LIGNE; k++) { c.avancer(3 + k); vide.avancer(3 + k); }
    // (refondu par la décision 74 (b) du J3, qui attache à la première succession du joueur la ligne `<lieu>.succession` :
    // hors d'elle, les lignes ne changent pas. Forme d'avant : « assert.deepEqual(ids(c), ids(vide), `${lieu} : les lignes
    // ne changent pas`) ».)
    assert.deepEqual(ids(c).filter(id => id !== `${lieu}.succession`), ids(vide), `${lieu} : les autres lignes ne changent pas`);
  }
});

// Décision 74 (b) du J3 : la ligne du carnet pour coeurSuccede, « Un autre cœur a pris le relais. », au relevé du lexique
// d'abord (tests/textes-j2.test.mjs). Elle sort à la première succession du joueur (code 59, a3 = 1), une fois par lieu
// (Le détour, Premier contact, La lampe : les lieux du carnet de l'acte I, Éveil ayant le carnet du J1) ; la succession
// d'une rivale ne la sort pas. Mutations : l'ancrage sur toute succession (a3 ignoré) ; la ligne à chaque succession ; une
// autre voix.
// (refondu au lot S1-1d, SPEC S1 § 3.4 : la ligne dit quel cœur est mort, de quoi, et lequel prend le relais ; elle vient de
// ressenti.js à chaque relais (tests/ressenti-s1.test.mjs), et le carnet de l'acte I n'a plus la sienne. Forme d'avant, au
// joueur : « assert.deepEqual(sansDebut(c), [`${lieu}.succession`], lieu); const h = c.historique.find(x => x.id ===
// `${lieu}.succession`); assert.equal(h.texte, 'Un autre cœur a pris le relais.'); assert.equal(h.voix, 'aparte');
// assert.ok(h.debut >= 3 * DUREE_LIGNE, …) » ; titre : « décision 74 (b) du J3 : la première succession du joueur sort « Un
// autre cœur a pris le relais. », une fois par lieu ; celle d'une rivale, non ».)
test('décision 74 (b) du J3, refondue par S1 § 3.4 : une succession, du joueur ou d\'une rivale, ne sort plus aucune ligne sans cause du carnet de l\'acte I', () => {
  for (const lieu of ['detour', 'contact', 'lampe']) {
    // (corrigé avant son code : la première trame de La lampe sort son conseil du tic 0, lampe.debut, qui n'est pas lu ici)
    // (refondu par le lot U1b, U1-6 : le Détour a aussi sa ligne du tic 0, detour.debut. Forme d'avant :
    // « ids(c).filter(id => id !== 'lampe.debut') ».)
    const sansDebut = c => ids(c).filter(id => id !== `${lieu}.debut`);
    const rivale = { evenements: [{ type: 59, a1: 1, a2: 52 * W + 50, a3: 2 }] };
    assert.deepEqual(sansDebut(jouer(lieu, [rivale, rivale])), [], `${lieu} : la succession d'une rivale ne dit rien`);
    const c = jouer(lieu, [rivale, { evenements: [{ type: 59, a1: 1, a2: 52 * W + 50, a3: 1 }] }, { evenements: [{ type: 59, a1: 0, a2: 53 * W + 48, a3: 1 }] }]);
    assert.deepEqual(sansDebut(c), [], lieu);
    assert.ok(!c.historique.some(x => /a pris le relais/.test(x.texte)), `${lieu} : plus de relais sans cœur nommé`);
  }
});
