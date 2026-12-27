// J1-16 Textes (cahier du J1, § 5.2, § 5.3 ; B4) : tous les textes d'Éveil (page Jour 1, apartés, conseils, étiquettes,
// modèles de phrase, feuilles) passent le relevé du lexique (tests/aides/lexique.mjs, tel que le directeur l'a fourni ;
// { carnet: true } pour la voix du carnet) ; chaque aparté et chaque conseil sort une fois, à son événement ; chaque ligne
// reste affichée 6 s, et deux lignes qui tombent ensemble passent l'une après l'autre (la file du carnet, rejouée sur des
// trames fabriquées, puis sur les événements de la graine 1 de J1-01 dès que le lot A les aura enregistrés).
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { relever, decrireManques } from './aides/lexique.mjs';
import * as T from '../src/interface/textes/eveil.js';
import { creerCarnet, memoireLocale, DUREE_LIGNE, LECTURE_ATTENDUE, CONSEILS_DATES, CONSEILS_CARNET, FENETRE_TENU, SILENCE_TENU } from '../src/interface/carnet.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { trameEveil } from './aides/eveil-trame.mjs';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';

const conforme = (texte, options) => { const m = relever(texte, options); assert.equal(m.length, 0, decrireManques(texte, m)); };
const droit = s => s.replace(/’/g, '\'');

// Les textes du cahier, écrits ici à part du module (§ 5.2 et § 5.3), apostrophes droites.
const CAHIER = {
  page: 'Boîte 7, premier jour. Une goutte jaune sur un grain de flocon, quatre autres autour. Elle ne les voit pas encore.',
  apartes: {
    gisementRevele: 'Elle a senti un grain avant de le toucher.', coeurRepu: 'Le centre ne grossit plus. Le reste pousse.',
    coeurAffame: 'Le centre se met en marche vers ce qu\'elle mange.', premierTronc: 'Un de ses chemins épaissit. Tout passe par lui.',
    lieuGagne: 'Trois grains tenus à la fois. Elle ne lâche plus rien.', finDatee: 'Le soir est venu. Elle n\'a pas tenu ses grains.',
    inerte: 'Boîte 7 inerte ce matin. Je réensemence.',
  },
  conseils: {
    appel: 'Glisse depuis ton corps vers un flocon.',
    deuxJetons: 'Deux Appels au plus. Touche une épingle, puis [Lever], ou glisse encore pour en remplacer une.',
    // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « Ton Appel est atteint, son jeton revient. … »)
    atteint: 'Ton Appel est atteint : le voici libre. Glisse depuis ton corps pour le reposer.',
    lire: 'Appui long (au doigt) ou survol (à la souris) : lire ce qui est sous le pointeur.',
    // (refondu au lot S1-1d, SPEC § 3.2 : V pour la lentille ; forme d'avant : 'Tab ou le bouton Lentille : …')
    lentille: 'V ou le bouton Lentille : voir ce que portent les veines.',
    // arbitrages du directeur sur le second contrôle du lot C (point 3) : deux gestes, dans la voix du carnet
    tache: 'Plus un flocon net de libre. Une tache, ça s\'appelle aussi.',
    tenu: 'Ce flocon est déjà tenu. L\'épingle peut aller ailleurs.',
  },
};

// Tous les textes du module : ses chaînes (en profondeur), et ses modèles appelés sur des valeurs d'exemple.
function chaines(v, sortie = []) {
  if (typeof v === 'string') sortie.push(v);
  else if (Array.isArray(v)) v.forEach(x => chaines(x, sortie));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => chaines(x, sortie));
  return sortie;
}
function textesDesModeles() {
  const t = [];
  for (const a of [{ revenu: 74.4, entretien: -60.2, pertes: -12, echanges: 0, surplus: 2.2 }, { revenu: 0, entretien: -3, pertes: 0, echanges: 0, surplus: -3 }]) {
    t.push(T.addition(a), T.additionCourte(a));
  }
  t.push(T.tresor(60, 60), T.tresor(12.4, 60), T.delie(1, 3.2), T.delie(2, 14), T.duree(0), T.duree(4799), T.decompteVerrou(60), T.decompteVerrou(7));
  for (const [p, c, r] of [[0, 3, 4800], [1, 3, 2400], [3, 3, 0]]) t.push(...T.objectifAbrege({ progres: p, cible: c, resteTics: r }));
  for (const source of ['flocon', 'corps']) for (const calibre of [0, 1, 2, 3]) for (const pas of [0, 1, 12]) t.push(T.phraseCause({ source, pas, calibre }));
  t.push(T.phraseCause(null));
  for (let ty = 0; ty < 12; ty++) for (let c = 0; c < 2; c++) t.push(T.nomStructure(ty, c));
  const vus = [
    T.feuilleEpingle({ cible: 'flocon', classe: 2, age: 130, verrou: -1 }), T.feuilleEpingle({ cible: 'tache', classe: 1, age: 12, verrou: -1 }),
    T.feuilleEpingle({ cible: 'sol', age: 0, verrou: -1, leve: true }), T.feuilleCoeur({ tresor: 60, plafond: 60, repu: true, faim: 0, surplus: 2.4 }),
    T.feuilleCoeur({ tresor: 3, plafond: 60, repu: false, faim: 4, surplus: -7 }), T.feuilleStructure({ t: 0, c: 1, longueur: 23, debit: 14.4, cause: T.phraseCause({ source: 'flocon', pas: 4, calibre: 1 }) }),
    T.feuilleStructure({ t: 9, c: 0, longueur: 11, debit: null, cause: T.phraseCause(null) }),
    T.feuilleFlocon({ reste: 181.6, resteInitial: 234, debit: 4.4, tenu: true, distance: 0 }), T.feuilleFlocon({ reste: 481, resteInitial: 481, debit: 0, tenu: false, distance: 7.2 }),
    T.feuilleTache({ classe: 2, distance: 14.6 }),
  ];
  for (const f of vus) t.push(...chaines(f));
  t.push(...chaines(T.carteLecture({ biomasse: 0.63, concentration: 0.41, stock: 2.25, calibre: 1, debit: 3.7, reste: null, cache: false })));
  t.push(...chaines(T.carteLecture({ biomasse: 0, concentration: 0, stock: 0, calibre: -1, debit: 0, reste: 120, cache: false })));
  t.push(...chaines(T.carteLecture({ biomasse: 0, concentration: 0, stock: 0, calibre: -1, debit: 0, reste: null, cache: true })));
  for (const cause of ['objectif', 'finDatee', 'plusDeCellule', 'plusDeCoeur']) t.push(...chaines(T.carteFin({ cause, tics: 2380, pic: 812, tenus: 3, cible: 3 })));
  t.push(...chaines(T.carteTitre({ sauvegarde: true })), ...chaines(T.carteTitre({ sauvegarde: false })));
  t.push(T.vitesse(4, null), T.vitesse(4, 2.6), T.vitesse(0.5, 0.5), T.vitesse(0, null));
  t.push(...chaines(T.feuilleBilan({ revenu: 74, entretien: -60, pertes: -12, echanges: 0, surplus: 2, arrondi: 1, ecart: 0 }, [70.3, 4.1, -57.2, -2.9, -6, -3.5, 0, -2.5])));
  t.push(T.dixieme(-57.24), T.etiquetteFaim(true), T.etiquetteFaim(false));
  for (const nom of ['Tronc', 'Artère', 'Delta', 'Éventail', 'Étoile', 'Avancée', 'Fragment']) t.push(T.lignePlanche(nom, 1234));
  return t;
}

test('J1-16 : les textes sont ceux du cahier (page Jour 1, apartés, conseils), en apostrophes typographiques', () => {
  assert.equal(T.PAGE_JOUR_1.titre, 'Jour 1');
  assert.equal(droit(T.PAGE_JOUR_1.texte), CAHIER.page);
  assert.equal(T.pageJour1(), `Jour 1\n${T.PAGE_JOUR_1.texte}`, 'le titre et son texte, séparés par un retour à la ligne');
  assert.deepEqual(Object.fromEntries(Object.entries(T.APARTES).map(([k, v]) => [k, droit(v)])), CAHIER.apartes);
  assert.deepEqual(Object.fromEntries(Object.entries(T.CONSEILS).map(([k, v]) => [k, droit(v)])), CAHIER.conseils);
  for (const s of [...chaines(T), ...textesDesModeles()]) assert.ok(!s.includes('\''), `apostrophe droite dans « ${s} »`);
});

test('J1-16 : aucun terme hors du lexique dans les textes d\'Éveil, aucun terme interdit dans la voix du carnet', () => {
  conforme(T.pageJour1(), { carnet: true });
  for (const s of Object.values(T.APARTES)) conforme(s, { carnet: true });
  for (const s of Object.values(T.CONSEILS)) conforme(s);
  // les deux gestes du second contrôle (point 3) parlent dans la voix du carnet : ils passent son relevé
  assert.deepEqual([...CONSEILS_CARNET].sort(), ['tache', 'tenu']);
  for (const cle of CONSEILS_CARNET) conforme(T.CONSEILS[cle], { carnet: true });
  const tous = [...chaines(T), ...textesDesModeles()];
  assert.ok(tous.length > 150, `${tous.length} textes relevés`);
  for (const s of tous) conforme(s);
  // la voix du carnet est bien surveillée : un conseil y serait refusé (« jeton »)
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : T.CONSEILS.atteint, qui disait « son jeton revient »)
  assert.ok(relever('Ton Appel est atteint, son jeton revient.', { carnet: true }).some(m => m.regle === 'carnet'));
});

test('J1-16 : les modèles de phrase (addition, trésor, Délié, objectif, verrou, cause, vitesse)', () => {
  assert.equal(T.addition({ revenu: 74.4, entretien: -60.2, pertes: -12, echanges: 0, surplus: 2.2 }), '+ 74 − 60 − 12 ± 0 = + 2');
  assert.equal(T.additionCourte({ revenu: 15, entretien: -1.6, pertes: -0.4, echanges: 0, surplus: 13 }), '+ 15 − 2 = + 13');
  assert.equal(T.tresor(60, 60), '60 / 60 S');
  // (T2b-16, décision 244) Formes d'avant : « Délié : 2 corps déliés »
  assert.equal(T.delie(2, 14), '2 bras coupés, −14 S');
  assert.equal(T.delie(1, 3.2), '1 bras coupé, −3 S');
  // des pertes arrondies à zéro ne s'écrivent pas « −0 » (banc, j1-19-souris-360-flux), mais « ± 0 », comme l'addition
  assert.equal(T.delie(1, 0), '1 bras coupé, ± 0 S');
  assert.equal(T.delie(1, 0.4), '1 bras coupé, ± 0 S');
  assert.equal(T.delie(1, -0.2), '1 bras coupé, ± 0 S');
  // la carte de fin ne compte pas au-delà de la cible, jamais « 4/3 » (banc, ctr-souris, ctr-fin) ; elle compte le progrès
  // de l'objectif (floconsFin), borné à la cible : la branche « 4 flocons tenus » était morte (arbitrages du directeur sur
  // le second contrôle du lot C, point 4) ; un progrès qui saute la cible (deux flocons tenus à la même évaluation) s'y arrête
  assert.deepEqual(T.carteFin({ cause: 'objectif', tics: 1400, pic: 300, tenus: 4, cible: 3 }).lignes[2], 'Flocons tenus 3/3');
  assert.deepEqual(T.carteFin({ cause: 'objectif', tics: 1400, pic: 300, tenus: 3, cible: 3 }).lignes[2], 'Flocons tenus 3/3');
  assert.deepEqual(T.carteFin({ cause: 'finDatee', tics: 4800, pic: 300, tenus: 1, cible: 3 }).lignes[2], 'Flocons tenus 1/3');
  assert.deepEqual(T.objectifAbrege({ progres: 1, cible: 3, resteTics: 4800 }), ['Flocons tenus 1/3', 'hors le premier · 8:00']);
  for (const l of [T.objectifAbrege({ progres: 3, cible: 3, resteTics: 59 })]) assert.ok(l.join('\n').length <= 40);
  assert.deepEqual([T.duree(0), T.duree(599), T.duree(600), T.duree(4799)], ['0:00', '0:59', '1:00', '7:59']);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « jeton libre dans … »)
  assert.equal(T.decompteVerrou(60), 'Appel libre dans 6 s');
  assert.equal(T.decompteVerrou(7), 'Appel libre dans 1 s');
  assert.equal(T.phraseCause({ source: 'flocon', pas: 4, calibre: 1 }), 'Le débit vient d’un flocon ; il freine le plus à 4 cellules en amont, dans une veine.');
  assert.equal(T.phraseCause({ source: 'corps', pas: 1, calibre: 0 }), 'Le débit vient de ton corps ; il freine le plus à 1 cellule en amont, dans un capillaire.');
  assert.equal(T.vitesse(4, null), '× 4');
  assert.equal(T.vitesse(4, 2.6), '× 4 → × 2,6');
  assert.equal(T.nomStructure(0, 1), 'Artère');
  assert.equal(T.nomStructure(1, 1), 'Éventail');
  assert.equal(T.nomStructure(9, 0), 'Étoile');
});

// ---------------------------------------------------------------- la file du carnet

// Un essai de la file : des trames fabriquées (événements, épingles), le temps en secondes, l'écran (compteurs du contrôle).
function essai({ memoire = memoireMorte() } = {}) {
  const carnet = creerCarnet({ memoire }), lecteur = creerLecteur(), ecran = { lectures: 0, ouverturesFlux: 0, levees: 0, remplacements: 0 };
  let tampon;
  return {
    carnet, ecran,
    trame(temps, o = {}) { tampon = trameEveil({ tic: Math.round(temps * 10), ...o }, tampon); carnet.trame(lecteur.lire(tampon), temps, ecran); return carnet.avancer(temps); },
    a: temps => carnet.avancer(temps),
  };
}
function memoireMorte() { const m = new Map(); return { lire: k => (m.has(k) ? m.get(k) : null), ecrire: (k, v) => { m.set(k, v); }, m }; }
const ev = (type, a1 = 0, a2 = 0, a3 = 0) => ({ type, a1, a2, a3 });
const cles = carnet => carnet.historique().map(l => l.cle);

test('J1-16 : file du carnet — un aparté par événement, une seule fois ; 6 s chacun ; deux lignes ensemble passent l\'une après l\'autre', () => {
  const e = essai();
  e.trame(0, { evenements: [ev('gisementRevele', 0, 1), ev('gisementRevele', 1, 1)] });
  assert.equal(e.carnet.ligne(), null, 'les gisements révélés au tic 0 n\'ont pas d\'aparté');
  // au tic 50, deux événements tombent ensemble : l'aparté du flocon, puis celui du cœur repu, 6 s chacun
  assert.equal(e.trame(5, { evenements: [ev('gisementRevele', 2, 1), ev('coeurRepu', 0, 3, 1)] }).cle, 'gisementRevele');
  assert.equal(e.a(10.99).cle, 'gisementRevele');
  assert.equal(e.a(11).cle, 'coeurRepu');
  // le même événement plus tard : rien de neuf
  e.trame(12, { evenements: [ev('gisementRevele', 4, 1), ev('coeurRepu', 0, 2, 1)] });
  assert.equal(e.a(17), null);
  const h = e.carnet.historique();
  assert.deepEqual(h.map(l => [l.cle, l.voix, l.debut, l.fin]), [['gisementRevele', 'aparte', 5, 11], ['coeurRepu', 'aparte', 11, 17]]);
  assert.equal(h[0].texte, T.APARTES.gisementRevele);
  for (const l of h) assert.equal(l.fin - l.debut, DUREE_LIGNE);
});

test('J1-16 : file du carnet — un saut de temps fait passer les lignes en file, sans en perdre ni en raccourcir', () => {
  const e = essai();
  e.trame(1, { evenements: [ev('coeurAffame', 0, 5000, 1), ev('premierTronc', 7, 52 * 104 + 60), ev('intentionAtteinte', 1, 1)] });
  e.a(100);
  const h = e.carnet.historique();
  assert.deepEqual(h.map(l => l.cle), ['coeurAffame', 'premierTronc', 'lentille', 'atteint']);
  for (let k = 0; k < h.length; k++) { assert.equal(h[k].fin - h[k].debut, DUREE_LIGNE); if (k) assert.equal(h[k].debut, h[k - 1].fin); }
  assert.deepEqual(h[1].puce, { identite: 7, cellule: 52 * 104 + 60 }, 'l\'aparté du premier Tronc porte sa puce');
  assert.equal(h[2].voix, 'conseil');
});

test('J1-16 : file du carnet — les conseils, leurs déclencheurs et leurs effacements (§ 5.3)', () => {
  // [Commencer] sans Appel : le premier conseil ; il s'efface au premier appeler accepté (§ 5.3, colonne « Effacé »),
  // même affiché : la ligne s'arrête à l'instant de l'effacement (banc : « Glisse depuis ton corps… » restait lu 5,4 s
  // après l'Appel accepté)
  let e = essai();
  e.carnet.commencer(0);
  assert.equal(e.a(0).cle, 'appel');
  e.trame(2, { epingles: [{ numero: 1, x: 68, y: 52 }] });
  assert.equal(e.carnet.ligne(), null, 'effacé à l\'Appel accepté');
  assert.equal(e.a(5.9), null);
  assert.deepEqual(e.carnet.historique().map(l => [l.cle, l.debut, l.fin, l.efface]), [['appel', 0, 2, true]]);
  // effacé pendant qu'il est affiché, il laisse passer la ligne suivante de la file aussitôt
  e = essai();
  e.carnet.commencer(0);
  e.trame(1, { evenements: [ev('coeurRepu', 0, 3, 1)] });
  assert.equal(e.carnet.ligne().cle, 'appel');
  e.trame(2, { epingles: [{ numero: 1, x: 68, y: 52 }] });
  assert.equal(e.carnet.ligne().cle, 'coeurRepu');
  assert.deepEqual(e.carnet.historique().map(l => [l.cle, l.debut, l.fin]), [['appel', 0, 2], ['coeurRepu', 2, 8]]);
  // le deuxième conseil, affiché, s'efface au premier [Lever] (banc : encore lu juste après [Lever])
  e = essai();
  e.trame(1, { epingles: [{ numero: 1, x: 68, y: 52 }, { numero: 2, x: 72, y: 30 }] });
  assert.equal(e.carnet.ligne().cle, 'deuxJetons');
  e.ecran.levees = 1;
  e.trame(3, { epingles: [{ numero: 2, x: 72, y: 30 }] });
  assert.equal(e.carnet.ligne(), null, 'effacé au [Lever]');
  // ... ou au premier remplacement
  e = essai();
  e.trame(1, { epingles: [{ numero: 1, x: 68, y: 52 }, { numero: 2, x: 72, y: 30 }] });
  e.ecran.remplacements = 1;
  e.trame(4, { epingles: [{ numero: 2, x: 72, y: 30 }] });
  assert.equal(e.carnet.ligne(), null, 'effacé au remplacement');
  // le conseil de l'Appel atteint ne s'efface qu'après ses 6 s
  e = essai();
  e.trame(1, { evenements: [ev('intentionAtteinte', 1, 1)] });
  e.trame(3, { epingles: [{ numero: 2, x: 72, y: 30 }] });
  assert.equal(e.a(6.9).cle, 'atteint');
  assert.equal(e.a(7), null);
  // les deux jetons pris : le deuxième ; effacé avant de sortir par un [Lever] (il attendait derrière un aparté)
  e = essai();
  e.carnet.commencer(0);
  e.trame(1, { epingles: [{ numero: 1, x: 68, y: 52 }] });
  e.trame(2, { epingles: [{ numero: 1, x: 68, y: 52 }, { numero: 2, x: 72, y: 30 }], evenements: [ev('coeurRepu', 0, 3, 1)] });
  e.ecran.levees = 1;
  e.trame(3, { epingles: [{ numero: 2, x: 72, y: 30 }] });
  e.a(60);
  assert.deepEqual(cles(e.carnet), ['appel', 'coeurRepu']);
  // sans [Lever], il sort après l'aparté
  e = essai();
  e.trame(2, { epingles: [{ numero: 1, x: 68, y: 52 }, { numero: 2, x: 72, y: 30 }], evenements: [ev('coeurRepu', 0, 3, 1)] });
  e.a(60);
  assert.deepEqual(cles(e.carnet), ['coeurRepu', 'deuxJetons']);
  // 60 s de jeu sans lecture : le conseil de lecture ; une lecture avant l'en dispense (aucune tache sur la carte : « lire »
  // attend le geste de « tache » dès qu'une tache existe, arbitrages du cinquième contrôle du lot C, point 2)
  e = essai();
  e.trame(59.9, { taches: [] }); assert.equal(e.carnet.ligne(), null);
  e.trame(LECTURE_ATTENDUE / 10, { taches: [] });
  assert.equal(e.carnet.ligne().cle, 'lire');
  e = essai();
  e.ecran.lectures = 1;
  e.trame(30); e.trame(LECTURE_ATTENDUE / 10 + 1);
  assert.equal(e.carnet.ligne(), null);
  // premierTronc : son aparté, puis le conseil de la lentille, sauf si Flux a déjà été ouvert
  e = essai();
  e.ecran.ouverturesFlux = 1;
  e.trame(1, { evenements: [ev('premierTronc', 7, 5000)] });
  e.a(60);
  assert.deepEqual(cles(e.carnet), ['premierTronc']);
});

// Arbitrages du directeur sur le second contrôle du lot C (point 3) : le carnet porte deux gestes que la mesure de
// difficulté a montrés décisifs (scratchpad difficulte/resultat.json : 0 victoire sur 50 sans Appel vers une tache ; 19
// défaites sur 20 en ré-épinglant le flocon déjà tenu). « tache » : aucun flocon net (révélé, non vide) n'est libre (non
// tenu) et une tache existe ; effacé au premier Appel vers une tache (une épingle ou une attente dans son disque).
// « tenu » : son déclencheur est celui du troisième contrôle (point 1), essayé plus bas. Comme les autres conseils, « tache »
// ne s'efface jamais par minuterie.
// (une lecture faite : le conseil de lecture ne vient pas remplacer ceux-ci après 60 s)
const geste = () => { const e = essai(); e.ecran.lectures = 1; return e; };
const TENUS = [{ numero: 0, x: 52, y: 52, reste: 299, tenu: 1, rayon: 3 }, { numero: 1, x: 68, y: 52, reste: 200, resteInitial: 234, tenu: 1, rayon: 3 }];
test('J1-16 : file du carnet — « une tache, ça s\'appelle » quand aucun flocon net n\'est libre et qu\'une tache existe', () => {
  // un flocon net libre (F1 non tenu) : rien
  let e = geste();
  e.trame(30, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] });
  assert.equal(e.carnet.ligne(), null);
  // F1 vide : il n'est plus libre (rien à prendre) ; F0 et F1 tenus : plus aucun libre ; une tache existe : le conseil
  e = geste();
  e.trame(30, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0, reste: 0 }] });
  assert.equal(e.carnet.ligne()?.cle, 'tache');
  e = geste();
  e.trame(30, { gisements: TENUS });
  const l = e.carnet.ligne();
  assert.equal(l?.cle, 'tache');
  assert.equal(l.voix, 'conseil');
  assert.equal(l.carnet, true, 'dans la voix du carnet');
  assert.equal(l.texte, T.CONSEILS.tache);
  // il reste (aucune minuterie), puis s'efface au premier Appel vers une tache (F2 floue, centre (72, 30), rayon 8)
  assert.equal(e.trame(90, { gisements: TENUS }).cle, 'tache');
  e.trame(91, { gisements: TENUS, epingles: [{ numero: 3, x: 74, y: 33 }] });
  assert.equal(e.carnet.ligne(), null, 'effacé à l\'Appel vers une tache');
  assert.deepEqual(e.carnet.historique().map(x => [x.cle, x.debut, x.fin, !!x.efface]), [['tache', 30, 91, true]]);
  // ... ou à un remplacement en attente vers une tache (jeton verrouillé, cible dans le disque)
  e = geste();
  e.trame(30, { gisements: TENUS, epingles: [{ numero: 1, x: 60, y: 60 }] });
  assert.equal(e.carnet.ligne()?.cle, 'tache');
  e.trame(31, { gisements: TENUS, jetons: { libres: 1, verrous: [{ fin: 900, x: 10, y: 50, type: 2 }] } });
  assert.equal(e.carnet.ligne(), null, 'effacé au remplacement vers une tache');
  // une épingle déjà posée sur une tache : le geste est connu, pas de conseil
  e = geste();
  e.trame(30, { gisements: TENUS, epingles: [{ numero: 1, x: 27, y: 77 }] });
  e.a(100);
  assert.deepEqual(cles(e.carnet), []);
  // aucune tache (toutes révélées) : rien
  e = geste();
  e.trame(30, { gisements: TENUS, taches: [] });
  e.a(100);
  assert.deepEqual(cles(e.carnet), []);
});

// Arbitrages du directeur sur le troisième contrôle du lot C (08/12, 3 h 30, point 3) : le conseil « tache » prime sur
// « lire » tant que son geste n'est pas fait (aucun Appel n'a visé une tache) ; s'il cède (à un autre conseil), il revient
// dès que le conseil suivant s'efface. Ici sans lecture (lectures 0) : le conseil de lecture arrive à 60 s.
test('J1-16 : file du carnet — « tache » prime sur « lire » tant qu\'aucun Appel n\'a visé une tache, et revient après le conseil qui l\'a remplacé (lectures 0)', () => {
  const sans = { gisements: TENUS };   // aucun flocon net libre, des taches : le conseil de la tache
  // « lire » attend derrière « tache » ; il sort quand le geste est fait
  let e = essai();
  assert.equal(e.ecran.lectures, 0);
  e.trame(30, sans);
  assert.equal(e.carnet.ligne()?.cle, 'tache');
  e.trame(LECTURE_ATTENDUE / 10, sans);
  assert.equal(e.trame(70, sans).cle, 'tache', '« lire » ne remplace pas « tache »');
  assert.equal(e.trame(200, sans).cle, 'tache', 'ni plus tard');
  e.trame(201, { ...sans, epingles: [{ numero: 3, x: 74, y: 33 }] });   // un Appel vers la tache F2
  assert.equal(e.carnet.ligne()?.cle, 'lire', 'le geste fait, « lire » sort');
  assert.deepEqual(e.carnet.historique().map(x => [x.cle, x.debut, x.fin, !!x.efface]), [['tache', 30, 201, true], ['lire', 201, Infinity, false]]);
  // « tache » cède à un autre conseil (deux jetons pris) ; il revient dès que ce conseil s'efface (une épingle levée),
  // et « lire », arrivé entre-temps, attend encore derrière lui
  e = essai();
  e.trame(30, sans);
  e.trame(40, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }, { numero: 2, x: 40, y: 60 }] });
  assert.equal(e.carnet.ligne()?.cle, 'deuxJetons', 'tache cède au conseil suivant');
  e.ecran.levees = 1;
  e.trame(50, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }] });
  let l = e.carnet.ligne();
  assert.equal(l?.cle, 'tache', 'il revient dès que deuxJetons s\'efface');
  assert.equal(l.reprise, true);
  e.trame(LECTURE_ATTENDUE / 10, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }] });
  assert.equal(e.trame(90, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }] }).cle, 'tache', '« lire » attend encore');
  e.trame(91, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }, { numero: 3, x: 74, y: 33 }] });
  assert.equal(e.carnet.ligne()?.cle, 'lire');
  assert.deepEqual(e.carnet.historique().map(x => x.cle), ['tache', 'deuxJetons', 'tache', 'lire']);
  // « lire » déjà affiché quand « tache » arrive : « tache » le remplace après ses 6 s (il prime). (Une trame fabriquée sans
  // tache à 60 s : depuis le cinquième contrôle, point 2, « lire » attend le geste dès qu'une tache existe.)
  e = essai();
  e.trame(LECTURE_ATTENDUE / 10, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }], taches: [] });
  assert.equal(e.carnet.ligne()?.cle, 'lire');
  e.trame(62, sans);
  assert.equal(e.trame(66, sans).cle, 'tache');
});

// Arbitrages du directeur sur le troisième contrôle du lot C (08/12, 3 h 30, point 1) : le déclencheur du 08/12 à 1 h 00
// (une épingle plus de 20 s sur un flocon tenu) ne pouvait pas se produire (une épingle posée sur le corps est atteinte à
// la pose). Il est remplacé : le conseil « tenu » sort au deuxième Appel (épingle ou jeton) posé en moins de 60 s sur un
// flocon déjà tenu par le corps ; il s'efface quand un Appel vise une cible non tenue, ou après 20 s sans nouvel Appel sur
// un flocon tenu ; il peut revenir. Un Appel atteint dès la pose ne laisse aucune épingle : le carnet le lit dans
// l'événement intentionAtteinte (a3 : la cible). Une cible en attente d'un jeton (remplacement) est un Appel ; l'épingle
// qui la pose à la fin du verrou n'en est pas un second.
const sur = (numero, x = 70, y = 53) => ({ numero, x, y });                  // dans le disque de F1, tenu
const atteinteSur = (numero, x = 69, y = 52) => ev('intentionAtteinte', numero, 1, y * 104 + x);   // Appel atteint à la pose
test('J1-16 : file du carnet — « ce flocon est tenu » au deuxième Appel en moins de 60 s sur un flocon tenu (point 1 du troisième contrôle)', () => {
  assert.equal(FENETRE_TENU, 600, '60 s de jeu');
  assert.equal(SILENCE_TENU, 200, '20 s de jeu');
  const taches = [{ numero: 2, cx: 72, cy: 30 }];   // une tache non épinglée : celui de la tache ne sort pas ici
  const gisements = [TENUS[0], TENUS[1], { numero: 4, x: 27, y: 77, reste: 481, tenu: 0, rayon: 3 }];
  const vu = { gisements, taches };
  const appris = () => { const m = memoireMorte(); m.ecrire('plasmode.v2.conseils', JSON.stringify(['atteint', 'deuxJetons'])); const e = essai({ memoire: m }); e.ecran.lectures = 1; return e; };
  // une épingle sur F1 tenu (premier Appel), atteinte peu après ; puis un Appel atteint dès la pose sur F1 : le conseil
  let e = appris();
  e.trame(10, { ...vu, epingles: [sur(1)] });
  e.trame(12, { ...vu, evenements: [ev('intentionAtteinte', 1, 1, 53 * 104 + 70)] });   // la même épingle, atteinte : pas un Appel
  assert.equal(e.carnet.ligne(), null, 'un seul Appel sur un flocon tenu');
  e.trame(40, { ...vu, evenements: [atteinteSur(2)] });
  let l = e.carnet.ligne();
  assert.equal(l?.cle, 'tenu', 'le deuxième, 30 s après le premier');
  assert.equal(l.carnet, true, 'dans la voix du carnet');
  assert.equal(l.texte, T.CONSEILS.tenu);
  // il reste tant que des Appels reviennent sur un flocon tenu (aucune minuterie de 6 s), puis s'efface au premier Appel
  // vers une cible non tenue (F4, libre)
  assert.equal(e.trame(55, { ...vu, evenements: [atteinteSur(3, 52, 52)] }).cle, 'tenu', 'F0, tenu lui aussi');
  assert.equal(e.trame(70, vu).cle, 'tenu', '15 s sans nouvel Appel');
  e.trame(71, { ...vu, epingles: [sur(4, 27, 77)] });
  assert.equal(e.carnet.ligne(), null, 'effacé par un Appel vers un flocon libre');
  assert.deepEqual(e.carnet.historique().map(x => [x.cle, x.debut, x.fin, !!x.efface]), [['tenu', 40, 71, true]]);
  // ... ou après 20 s sans nouvel Appel sur un flocon tenu ; puis il peut revenir, au deuxième Appel en moins de 60 s
  e = appris();
  e.trame(10, { ...vu, evenements: [atteinteSur(1)] });
  e.trame(20, { ...vu, evenements: [atteinteSur(2)] });
  assert.equal(e.carnet.ligne()?.cle, 'tenu');
  assert.equal(e.trame(39.9, vu).cle, 'tenu', '19,9 s');
  e.trame(40, vu);
  assert.equal(e.carnet.ligne(), null, 'effacé après 20 s sans nouvel Appel sur un flocon tenu');
  e.trame(100, { ...vu, evenements: [atteinteSur(3)] });
  assert.equal(e.carnet.ligne(), null, 'le précédent est à 80 s : un seul Appel dans la fenêtre');
  e.trame(130, { ...vu, epingles: [sur(4)] });
  assert.equal(e.carnet.ligne()?.cle, 'tenu', 'il revient');
  assert.deepEqual(e.carnet.historique().map(x => [x.cle, x.debut, x.fin, !!x.efface]), [['tenu', 20, 40, true], ['tenu', 130, Infinity, false]]);
  // 60 s ou plus entre deux Appels sur un flocon tenu : rien ; le troisième, 10 s après le deuxième : le conseil
  e = appris();
  e.trame(10, { ...vu, evenements: [atteinteSur(1)] });
  e.trame(70, { ...vu, evenements: [atteinteSur(2)] });
  assert.equal(e.carnet.ligne(), null, '60 s pile');
  e.trame(80, { ...vu, evenements: [atteinteSur(3)] });
  assert.equal(e.carnet.ligne()?.cle, 'tenu');
  // un Appel par un jeton (cible en attente d'un remplacement) compte ; l'épingle qui la pose à la fin du verrou, non
  e = appris();
  e.trame(10, { ...vu, epingles: [sur(1, 27, 77)], jetons: { libres: 0, verrous: [{ fin: 160, x: 69, y: 52, type: 1 }] } });
  e.trame(16, { ...vu, epingles: [sur(1, 27, 77), sur(2, 69, 52)] });
  assert.equal(e.carnet.ligne(), null, 'l\'attente puis son épingle : un seul Appel');
  e.trame(20, { ...vu, epingles: [sur(1, 27, 77)], evenements: [atteinteSur(3, 52, 52)] });
  assert.equal(e.carnet.ligne()?.cle, 'tenu', 'le deuxième Appel sur un flocon tenu');
  // deux Appels au même instant, l'un sur un flocon tenu, l'autre ailleurs : le conseil sort quand même (l'Appel non tenu
  // qui l'accompagne ne l'efface pas), et c'est l'Appel non tenu suivant qui l'efface
  e = appris();
  e.trame(10, { ...vu, evenements: [atteinteSur(1)] });
  e.trame(13, { ...vu, epingles: [sur(3, 27, 77)], evenements: [atteinteSur(2)] });
  assert.equal(e.carnet.ligne()?.cle, 'tenu');
  e.trame(16, { ...vu, epingles: [sur(3, 27, 77), sur(4, 74, 33)] });
  assert.equal(e.carnet.ligne(), null, 'effacé par l\'Appel vers la tache');
  // des Appels ailleurs que sur un flocon tenu (F1 pas encore tenu, flocon libre, tache) : rien
  e = appris();
  const pasTenu = { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }, gisements[2]], taches };
  e.trame(10, { ...pasTenu, evenements: [atteinteSur(1)] });
  e.trame(20, { ...pasTenu, epingles: [sur(2)] });
  e.trame(30, { ...vu, epingles: [sur(2), sur(3, 27, 77)] });
  e.trame(40, { ...vu, epingles: [sur(3, 27, 77), sur(4, 74, 33)] });
  e.a(300);
  assert.deepEqual(cles(e.carnet), []);
  // il peut revenir d'une partie à l'autre : sa sortie n'entre pas dans la préférence locale
  const m = memoireMorte();
  for (let partie = 0; partie < 2; partie++) {
    e = essai({ memoire: m }); e.ecran.lectures = 1;
    e.trame(10, { ...vu, evenements: [atteinteSur(1)] });
    e.trame(20, { ...vu, evenements: [atteinteSur(2)] });
    e.a(40);
    assert.ok(cles(e.carnet).includes('tenu'), `partie ${partie + 1}`);
  }
});

// Arbitrages du directeur sur le quatrième contrôle du lot C (08/12, 4 h 15, point 1) : règle simple qui remplace la file.
// Tant que la condition du conseil « tache » tient (aucun flocon net libre, une tache existe) et qu'aucun Appel n'a visé une
// tache, « tache » est le conseil par défaut de la ligne du carnet. Un autre conseil (« tenu », un aparté) peut prendre la
// ligne pendant sa durée propre, puis « tache » revient, quel que soit l'enchaînement ; « lire » n'est jamais montré avant
// que ce geste soit fait. Les deux chemins relevés par le contrôle (lectures 0) : (a) un aparté suspend « tache », puis un
// conseil nouveau entre ; (b) tache → tenu → lire.
test('J1-16 : file du carnet — « tache » est le conseil par défaut tant que sa condition tient et que son geste n\'est pas fait (point 1 du quatrième contrôle, lectures 0)', () => {
  const sans = { gisements: TENUS };   // aucun flocon net libre, des taches : la condition de « tache » tient
  // (a) un aparté suspend « tache », puis « lire » (conseil nouveau) entre pendant l'aparté : « tache » revient après lui
  let e = essai();
  assert.equal(e.ecran.lectures, 0);
  e.trame(48, sans);
  assert.equal(e.carnet.ligne()?.cle, 'tache');
  e.trame(54, { ...sans, evenements: [ev('coeurRepu', 0, 3, 1)] });
  assert.equal(e.carnet.ligne()?.cle, 'coeurRepu', 'l\'aparté prend la ligne');
  e.trame(LECTURE_ATTENDUE / 10, sans);
  let l = e.trame(LECTURE_ATTENDUE / 10, sans);
  assert.equal(l?.cle, 'tache', '« tache » revient après l\'aparté, « lire » ne passe pas');
  assert.equal(l.reprise, true);
  assert.equal(e.trame(100, sans).cle, 'tache', 'et reste');
  assert.deepEqual(e.carnet.historique().map(x => x.cle), ['tache', 'coeurRepu', 'tache']);
  // (a') un aparté, puis un conseil nouveau qui a sa propre durée (deux jetons pris, puis l'Appel atteint) : chacun passe,
  // puis « tache » revient ; jamais « lire »
  e = essai();
  e.trame(30, sans);
  e.trame(40, { ...sans, evenements: [ev('coeurAffame', 0, 5000, 1)] });
  e.trame(42, { ...sans, evenements: [ev('intentionAtteinte', 1, 1)] });
  assert.equal(e.trame(45.9, sans).cle, 'coeurAffame');
  assert.equal(e.trame(47, sans).cle, 'atteint', 'le conseil de l\'Appel atteint, 6 s');
  assert.equal(e.trame(52, sans).cle, 'tache', 'puis « tache »');
  e.trame(LECTURE_ATTENDUE / 10, sans);
  assert.equal(e.trame(120, sans).cle, 'tache');
  assert.ok(!cles(e.carnet).includes('lire'));
  // (b) tache → tenu → lire : « tenu » prend la ligne ses 6 s (la durée d'une ligne : un conseil sans fin cède au conseil
  // suivant après elles, et « tache » est toujours le suivant), puis « tache » revient, même si le joueur continue
  // d'appeler le flocon tenu (« tenu » reste en cours sans reprendre la ligne) ; « lire », arrivé entre-temps, ne passe pas
  const vu = { gisements: TENUS, taches: [{ numero: 2, cx: 72, cy: 30 }] };
  const appris = memoireMorte(); appris.ecrire('plasmode.v2.conseils', JSON.stringify(['atteint']));   // l'aparté de l'Appel atteint ne s'en mêle pas
  e = essai({ memoire: appris });
  e.trame(30, vu);
  assert.equal(e.carnet.ligne()?.cle, 'tache');
  e.trame(40, { ...vu, evenements: [atteinteSur(1)] });
  e.trame(45, { ...vu, evenements: [atteinteSur(2)] });
  assert.equal(e.carnet.ligne()?.cle, 'tenu', '« tenu » prend la ligne');
  assert.equal(e.trame(48, { ...vu, evenements: [atteinteSur(3)] }).cle, 'tenu');
  l = e.trame(51, { ...vu, evenements: [atteinteSur(4)] });
  assert.equal(l?.cle, 'tache', 'après ses 6 s, « tache » revient');
  for (let s = 54, n = 5; s <= 99; s += 3, n++) assert.equal(e.trame(s, { ...vu, evenements: [atteinteSur(n)] })?.cle, 'tache', `à ${s} s, des Appels sur le flocon tenu continuent`);
  assert.equal(e.trame(200, vu).cle, 'tache');
  assert.deepEqual(e.carnet.historique().map(x => [x.cle, x.debut, x.fin]), [['tache', 30, 45], ['tenu', 45, 51], ['tache', 51, Infinity]]);
  // le geste fait (un Appel vers une tache), « lire » sort enfin
  e.trame(201, { ...vu, epingles: [{ numero: 3, x: 74, y: 33 }] });
  assert.equal(e.carnet.ligne()?.cle, 'lire');
  // un conseil sans durée propre (deux jetons pris, effacé seulement par un geste) prend la ligne ses 6 s, puis « tache »
  // revient : sinon un joueur qui ne lève jamais d'épingle ne reverrait jamais « tache »
  e = essai();
  e.trame(30, sans);
  e.trame(40, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }, { numero: 2, x: 40, y: 60 }] });
  assert.equal(e.carnet.ligne()?.cle, 'deuxJetons');
  assert.equal(e.trame(45.9, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }, { numero: 2, x: 40, y: 60 }] }).cle, 'deuxJetons');
  assert.equal(e.trame(46, { ...sans, epingles: [{ numero: 1, x: 60, y: 60 }, { numero: 2, x: 40, y: 60 }] }).cle, 'tache');
  // la condition ne tient plus (un flocon net redevient libre) pendant un aparté : « tache » n'est plus le défaut et ne
  // revient pas ; « lire » attend toujours le geste
  e = essai();
  e.trame(30, sans);
  e.trame(40, { ...sans, evenements: [ev('coeurRepu', 0, 3, 1)] });
  e.trame(43, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] });
  assert.equal(e.trame(46, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] }), null);
  e.trame(LECTURE_ATTENDUE / 10, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] });
  assert.equal(e.trame(70, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] }), null, '« lire » n\'est pas montré avant le geste');
  // elle tient de nouveau : « tache » revient
  assert.equal(e.trame(71, sans)?.cle, 'tache');
  // la ligne vide, « lire » retenu : le geste fait, il sort à cet instant (pas à son arrivée dans la file, à 60 s)
  e = essai();
  e.trame(30, sans);
  e.trame(40, { ...sans, evenements: [ev('coeurRepu', 0, 3, 1)] });
  e.trame(43, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] });
  e.trame(LECTURE_ATTENDUE / 10, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] });
  e.trame(70, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] });
  l = e.trame(80, { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }], epingles: [{ numero: 3, x: 74, y: 33 }] });
  assert.deepEqual([l?.cle, l?.debut], ['lire', 80]);
  // le geste de « tache » déjà fait dans une partie précédente (préférence locale, `gesteTache` : cinquième contrôle du lot
  // C, point 1) : il n'est plus le défaut, « lire » sort comme avant
  const m = memoireMorte(); m.ecrire('plasmode.v2.conseils', JSON.stringify(['gesteTache']));
  e = essai({ memoire: m });
  e.trame(30, sans);
  assert.equal(e.carnet.ligne(), null);
  assert.equal(e.trame(LECTURE_ATTENDUE / 10, sans)?.cle, 'lire');
});

// Arbitrages du directeur sur le cinquième contrôle du lot C (08/12, 4 h 45). Point 1 : le conseil « tache » n'est retenu
// (connu d'une partie à l'autre) qu'une fois son geste fait ; tant que le joueur n'a jamais appelé de tache, il reste le
// conseil par défaut dans les parties suivantes. Point 2 : « lire » attend le geste dès qu'une tache existe sur la carte,
// et non seulement quand la condition de « tache » tient (graine 14 du contrôle : « lire » à 60 s pendant 6 s, puis
// « tache » à 66 s, geste à 246 s).
test('J1-16 : file du carnet — « tache » retenu seulement au geste : deux parties qui partagent la mémoire (point 1 du cinquième contrôle, lectures 0)', () => {
  const sans = { gisements: TENUS };   // aucun flocon net libre, des taches : la condition de « tache » tient
  const memoire = memoireMorte();
  // partie 1 : « tache » sort, aucun Appel vers une tache, la partie finit
  let e = essai({ memoire });
  e.carnet.commencer(0);
  e.trame(2, { ...sans, epingles: [{ numero: 1, x: 68, y: 52 }] });
  assert.equal(e.trame(48, sans)?.cle, 'tache');
  for (let s = 60; s <= 240; s += 10) assert.equal(e.trame(s, sans)?.cle, 'tache', `partie 1, ${s} s`);
  assert.equal(e.carnet.gesteTache(), null);
  assert.ok(!JSON.parse(memoire.lire('plasmode.v2.conseils')).some(c => c === 'tache' || c === 'gesteTache'), 'rien de retenu sans le geste');
  // partie 2, même mémoire : « tache » est encore le défaut, « lire » ne sort jamais avant le geste
  e = essai({ memoire });
  e.carnet.commencer(0);
  e.trame(2, { ...sans, epingles: [{ numero: 1, x: 68, y: 52 }] });
  assert.equal(e.trame(48, sans)?.cle, 'tache', 'partie 2 : « tache » sort encore');
  for (let s = 60; s <= 240; s += 10) assert.equal(e.trame(s, sans)?.cle, 'tache', `partie 2, ${s} s : « tache », pas « lire »`);
  assert.ok(!cles(e.carnet).includes('lire'));
  // le geste fait dans la partie 2 : « lire » sort, et le geste est retenu
  e.trame(241, { ...sans, epingles: [{ numero: 3, x: 74, y: 33 }] });
  assert.equal(e.carnet.ligne()?.cle, 'lire');
  assert.ok(JSON.parse(memoire.lire('plasmode.v2.conseils')).includes('gesteTache'), 'le geste est retenu');
  // partie 3 : le geste est connu, « tache » ne sort plus ; « lire » non plus (il est sorti, donc connu)
  e = essai({ memoire });
  for (let s = 30; s <= 120; s += 10) e.trame(s, sans);
  assert.ok(!cles(e.carnet).includes('tache'), 'partie 3 : « tache » connu');
  // une préférence d'une version précédente, qui retenait « tache » dès qu'il était affiché : elle ne vaut pas geste
  const ancienne = memoireMorte(); ancienne.ecrire('plasmode.v2.conseils', JSON.stringify(['appel', 'tache']));
  e = essai({ memoire: ancienne });
  assert.equal(e.trame(48, sans)?.cle, 'tache', 'l\'ancienne entrée « tache » ne vaut pas geste');
  assert.equal(e.trame(LECTURE_ATTENDUE / 10 + 10, sans)?.cle, 'tache');
});

test('J1-16 : file du carnet — « lire » attend le geste dès qu\'une tache existe, même quand la condition de « tache » ne tient pas (point 2 du cinquième contrôle, lectures 0)', () => {
  const libre = { gisements: [TENUS[0], { ...TENUS[1], tenu: 0 }] };   // F1 libre : la condition de « tache » ne tient pas ; des taches existent
  const sans = { gisements: TENUS };
  // le chemin de la graine 14 : à 60 s, un flocon net est encore libre, puis il est tenu à 66 s
  let e = essai();
  for (let s = 30; s < 66; s += 1) assert.equal(e.trame(s, libre), null, `${s} s : ni « tache » ni « lire »`);
  assert.equal(e.trame(66, sans)?.cle, 'tache', 'la condition tient : « tache »');
  // la condition va et vient (F1 tenu, puis lâché) : « lire » ne passe jamais tant qu'une tache existe
  for (let s = 70; s <= 240; s += 10) assert.notEqual(e.trame(s, s % 20 ? sans : libre)?.cle, 'lire', `${s} s`);
  assert.ok(!cles(e.carnet).includes('lire'), '« lire » n\'a jamais été montré avant le geste');
  const l = e.trame(246, { ...libre, epingles: [{ numero: 3, x: 74, y: 33 }] });
  assert.deepEqual([l?.cle, l?.debut], ['lire', 246], 'le geste fait : « lire »');
  // aucune tache sur la carte (toutes révélées) : « lire » n'a rien à attendre
  e = essai();
  e.trame(30, { ...libre, taches: [] });
  assert.equal(e.trame(LECTURE_ATTENDUE / 10, { ...libre, taches: [] })?.cle, 'lire');
  // « lire » retenu tant qu'une tache existe, puis libéré quand il n'en reste plus : il sort à cet instant
  e = essai();
  e.trame(LECTURE_ATTENDUE / 10, libre);
  assert.equal(e.carnet.ligne(), null, 'une tache existe : « lire » attend');
  assert.deepEqual([e.trame(90, { ...libre, taches: [] })?.cle, e.carnet.ligne()?.debut], ['lire', 90], 'plus aucune tache : il sort à cet instant');
});

// Arbitrage du directeur sur le contrôle final du lot C (point 4) : le § 5.3 est confirmé (un conseil s'efface à son
// événement), et un conseil ne s'efface jamais par minuterie : il reste jusqu'à son événement ou jusqu'au conseil suivant.
// Le premier conseil ne disparaît donc plus après 6 s sans Appel. Un aparté qui tombe pendant un conseil passe à son tour
// (6 s, une ligne à la fois), puis le conseil reprend (`reprise`), puisque ni son événement ni un autre conseil n'est venu.
// Seul le conseil de l'Appel atteint garde sa colonne « Effacé » du § 5.3 : « Après 6 s ».
test('J1-16 : file du carnet — un conseil ne s\'efface jamais par minuterie : il reste jusqu\'à son événement ou jusqu\'au conseil suivant', () => {
  // sans Appel, le premier conseil reste affiché bien après 6 s, puis s'efface à l'Appel accepté
  let e = essai();
  e.carnet.commencer(0);
  assert.equal(e.a(6).cle, 'appel');
  assert.equal(e.trame(30).cle, 'appel', 'toujours là à 30 s sans Appel');
  e.trame(42, { epingles: [{ numero: 1, x: 68, y: 52 }] });
  assert.equal(e.carnet.ligne(), null);
  assert.deepEqual(e.carnet.historique().map(l => [l.cle, l.debut, l.fin, !!l.efface]), [['appel', 0, 42, true]]);
  // un aparté pendant le conseil : le conseil tient ses 6 s, l'aparté passe 6 s, puis le conseil reprend jusqu'à l'Appel
  e = essai();
  e.carnet.commencer(0);
  e.trame(3, { evenements: [ev('coeurRepu', 0, 3, 1)] });
  assert.equal(e.carnet.ligne().cle, 'appel');
  assert.equal(e.a(6).cle, 'coeurRepu');
  assert.equal(e.a(12).cle, 'appel');
  assert.equal(e.a(12).reprise, true);
  assert.equal(e.trame(50).cle, 'appel');
  e.trame(51, { epingles: [{ numero: 1, x: 68, y: 52 }] });
  assert.equal(e.carnet.ligne(), null);
  assert.deepEqual(e.carnet.historique().map(l => [l.cle, l.debut, l.fin]), [['appel', 0, 6], ['coeurRepu', 6, 12], ['appel', 12, 51]]);
  // un conseil effacé pendant qu'un aparté le suspend ne reprend pas
  e = essai();
  e.carnet.commencer(0);
  e.trame(3, { evenements: [ev('coeurRepu', 0, 3, 1)] });
  e.a(7);
  e.trame(8, { epingles: [{ numero: 1, x: 68, y: 52 }] });
  e.a(100);
  assert.deepEqual(e.carnet.historique().map(l => l.cle), ['appel', 'coeurRepu']);
  // le conseil suivant le remplace, après ses 6 s ; il ne reprend pas
  e = essai();
  e.ecran.lectures = 0;
  e.carnet.commencer(0);
  e.trame(LECTURE_ATTENDUE / 10, { taches: [] });   // aucune tache : « lire » n'attend pas son geste (cinquième contrôle, point 2)
  assert.equal(e.carnet.ligne().cle, 'lire', 'le conseil de lecture remplace celui de l\'Appel');
  assert.equal(e.trame(200, { taches: [] }).cle, 'lire', 'et reste lui aussi');
  const h = e.carnet.historique();
  assert.deepEqual(h.map(l => [l.cle, l.debut, l.fin, !!l.remplace]), [['appel', 0, 60, true], ['lire', 60, Infinity, false]]);
  // le conseil de l'Appel atteint garde « Après 6 s »
  e = essai();
  e.trame(1, { evenements: [ev('intentionAtteinte', 1, 1)] });
  assert.equal(e.a(6.9).cle, 'atteint');
  assert.equal(e.a(7), null);
});

test('J1-16 : file du carnet — un conseil ne revient pas dans les parties suivantes (préférence locale, gardée)', () => {
  const memoire = memoireMorte();
  let e = essai({ memoire });
  e.carnet.commencer(0); e.trame(1, { evenements: [ev('intentionAtteinte', 1, 1)] }); e.a(60);
  assert.deepEqual(cles(e.carnet), ['appel', 'atteint']);
  e = essai({ memoire });
  e.carnet.commencer(0); e.trame(1, { evenements: [ev('intentionAtteinte', 1, 1), ev('coeurRepu', 0, 3, 1)] }); e.a(60);
  assert.deepEqual(cles(e.carnet), ['coeurRepu'], 'les apartés reviennent à chaque partie, pas les conseils');
  // une mémoire qui lève (stockage refusé) ne casse rien : les conseils sortent, sans souvenir
  const casse = { lire() { throw new Error('refusé'); }, ecrire() { throw new Error('refusé'); } };
  e = essai({ memoire: casse });
  e.carnet.commencer(0); e.a(60);
  assert.deepEqual(cles(e.carnet), ['appel']);
  // sous Node, la mémoire locale par défaut ne trouve pas de localStorage et se tait
  const m = memoireLocale();
  assert.equal(m.lire('x'), null);
  assert.doesNotThrow(() => m.ecrire('x', '1'));
});

test('J1-16 : file du carnet — la fin : l\'aparté de l\'issue (gagné, fin datée, plus de cellule ou de cœur)', () => {
  for (const [evenement, cle] of [[ev('lieuGagne'), 'lieuGagne'], [ev('lieuPerdu', 1), 'finDatee'], [ev('lieuPerdu', 2), 'inerte'], [ev('lieuPerdu', 3), 'inerte']]) {
    const e = essai();
    e.trame(10, { evenements: [evenement] });
    assert.equal(e.carnet.ligne().cle, cle);
    assert.deepEqual(e.carnet.fin(), { cle, texte: T.APARTES[cle] });
  }
  assert.equal(essai().carnet.fin(), null);
});

// La file rejouée sur les événements de la graine 1 de J1-01 (§ 2.1), au temps de jeu (× 1 : 10 tics par seconde).
const FICHIERS_A = ['../src/jeu/partie.js', '../src/logique/lieux/eveil.json', process.env.J1_JOURNAL || './donnees/j1-01-g1.json'].map(f => new URL(f, import.meta.url));
// (l'arène des passages finaux, tools/arene-ecran.mjs, rejoue ces essais sur d'autres graines : J1_GRAINE et J1_JOURNAL)
const GRAINE_J1 = Number(process.env.J1_GRAINE || 1);
const manquant = FICHIERS_A.find(u => !existsSync(u));
test('J1-16 : file du carnet rejouée sur les événements de la graine 1 de J1-01', { skip: manquant ? `les trames de J1-01 ne sont pas encore là (${manquant.pathname.split('/').slice(-2).join('/')} manque, lot A)` : false }, async () => {
  const partie = await import(FICHIERS_A[0]);
  // (S1 § 0.4 : le journal gelé du dépôt se rejoue sans les données S1 du lieu, un journal neuf de l'arène (J1_JOURNAL) sur le lieu
  // livré ; ancienne forme : le lieu livré dans les deux cas)
  const livre = JSON.parse(readFileSync(FICHIERS_A[1], 'utf8')), lieu = process.env.J1_JOURNAL ? livre : sansS1(livre), donnees = JSON.parse(readFileSync(FICHIERS_A[2], 'utf8'));
  const journal = Array.isArray(donnees) ? donnees : donnees.journal;
  const p = partie.creerPartie(lieu, { graine: GRAINE_J1, journal }), lecteur = creerLecteur(), carnet = creerCarnet({ memoire: memoireMorte() });
  const ecran = { lectures: 1, ouverturesFlux: 0, levees: 0, remplacements: 0 };
  carnet.commencer(0);
  for (let tic = 0; tic < 4800 && partie.etatPartie(p).etat === 'enCours'; tic++) {
    partie.avancerPartie(p, 1);
    for (let pris = partie.prendreTrame(p); pris; pris = partie.prendreTrame(p)) {
      const vue = lecteur.lire(pris.buffer);
      carnet.trame(vue, vue.tic / 10, ecran); carnet.avancer(vue.tic / 10);
      partie.rendreTrame(p, pris.buffer);
    }
  }
  carnet.avancer(1e6);
  const h = carnet.historique();
  assert.ok(h.length > 0);
  const premieres = h.filter(l => !l.reprise);
  assert.equal(new Set(premieres.map(l => l.cle)).size, premieres.length, 'chaque ligne sort une fois (un conseil peut reprendre après un aparté)');
  // les durées se comparent en tics entiers (le rejeu passe tic / 10, que le calcul flottant de fin − début arrondit à
  // 10⁻¹⁵ s près). Un aparté : 60 tics. Un conseil (arbitrage du directeur sur le contrôle final du lot C, point 4) ne
  // s'efface jamais par minuterie : il finit à son événement (efface, seule tolérance : la colonne « Effacé » du § 5.3,
  // à tout instant), remplacé par le conseil suivant ou suspendu par un aparté après 60 tics au moins, ou il est encore
  // affiché à la fin ; le conseil de l'Appel atteint (« Après 6 s ») dure 60 tics.
  const tics = t => Math.round(t * 10);
  for (let k = 0; k < h.length; k++) {
    const l = h[k], d = tics(l.fin) - tics(l.debut), suivante = h[k + 1];
    if (l.voix === 'aparte') { assert.ok(!l.efface && !l.remplace && !l.reprise, l.cle); assert.equal(d, DUREE_LIGNE * 10, `${l.cle} : ${d} tics`); }
    else if (l.efface) assert.ok(d >= 0, `${l.cle} : ${d} tics`);
    else if (CONSEILS_DATES.includes(l.cle)) assert.equal(d, DUREE_LIGNE * 10, `${l.cle} : ${d} tics`);
    else if (l.fin === Infinity) assert.equal(k, h.length - 1, `${l.cle} : sans fin, la dernière ligne`);
    else {
      assert.ok(d >= DUREE_LIGNE * 10, `${l.cle} : ${d} tics avant de céder`);
      assert.ok(suivante && suivante.debut === l.fin, `${l.cle} : cède à la ligne suivante`);
      assert.equal(suivante.voix === 'conseil', !!l.remplace, `${l.cle} : remplacé par un conseil, sinon suspendu par un aparté`);
    }
    if (k) assert.ok(l.debut >= h[k - 1].fin, 'l\'une après l\'autre');
    conforme(l.texte, l.voix === 'aparte' || l.carnet ? { carnet: true } : {});
  }
});
