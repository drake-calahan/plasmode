// Décision 155 (c) du J3 (défaut D2 du joueur neuf de S1-1, docs/v2/s1/neuf-s1-1.md) : à l'acte I, le cœur du joueur ne marche
// plus seul là où la mesure le permet. `coeurFixe` est une donnée de lieu, comme celles du sprint S1 (docs/v2/s1/SPEC.md § 0.4 :
// « absentes : la règle d'avant ») ; seul le joueur la suit ; une partie sauvée avant elle garde la règle sous laquelle elle a
// été jouée. La mesure qui l'adopte lieu par lieu : tools/sondes/coeur-fixe-s1.mjs, relevés de docs/v2/s1/releves/.
// Mutations qui doivent faire échouer un essai : la règle lue sans la donnée ; lue aussi pour une rivale ; sansS1 garde la donnée ;
// la donnée fixe aussi le relais d'un cœur mort.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avancerPartie, creerPartie, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { coeurFixe } from '../src/logique/coeur.js';
import { chargerLieu, verifierLieu } from '../src/logique/lieux/charger.js';
import { creerLecteur, EC_EFFET, EC_ETAT, EC_GENRE, EC_LARGEUR, EC_LIGNES, GENRES_ECHEANCE } from '../src/interface/lecteur-trame.js';
import { sansS1 } from '../tools/moteurs/lieux-s1.js';
import { creerScripteLieu } from '../tools/automates/scriptes.mjs';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import { creerCarnet } from '../src/interface/carnet.js';
import { disposition, feuilleDe, modeleHud } from '../src/interface/hud.js';
import { scene } from '../src/interface/lentilles.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const lire = nom => JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8'));
const avec = (nom, v) => { const { coeurFixe, ...d } = lire(nom); return v === undefined ? d : { ...d, coeurFixe: v }; };

/** Joue `nom` avec son Scripté sur la donnée `v` : les pas de faim de chaque organisme, et les faims lues dans la trame. */
function jouer(nom, v, duree, graine = 1) {
  const P = creerPartie(avec(nom, v), { graine }), A = creerScripteLieu(nom), lecteur = creerLecteur(), pas = { 1: 0, 2: 0 }, faims = [];
  for (let t = 0; t < duree; t++) {
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P);
    for (const e of ev) if (e.type === 'coeurDeplace' && e.cause === 'faim') pas[e.org]++;
    if (t % 60 === 59) {
      const T = prendreTrame(P), E = lecteur.lire(T.buffer).echeances;
      for (let r = 0; r < EC_LIGNES; r++) if (E[r * EC_LARGEUR + EC_GENRE] === GENRES_ECHEANCE.faim) faims.push([E[r * EC_LARGEUR + EC_ETAT], E[r * EC_LARGEUR + EC_EFFET]]);
      rendreTrame(P, T.buffer);
    }
    A.apres(P, ev);
  }
  return { P, pas, faims };
}

test('155 c : coeurFixe est une donnée de lieu, 0 ou 1 ; absente, l\'état du lieu ne la porte pas (la règle d\'avant) ; sansS1 l\'ôte ; toute autre valeur est refusée en la nommant', () => {
  for (const nom of ['eveil', 'detour', 'contact', 'lampe']) {
    assert.equal('coeurFixe' in chargerLieu(avec(nom), { graine: 1 }).etatJ2.lieu, false, nom);
    assert.equal(chargerLieu(avec(nom, 1), { graine: 1 }).etatJ2.lieu.coeurFixe, 1, nom);
    assert.equal('coeurFixe' in sansS1(avec(nom, 1)), false, nom);
  }
  for (const v of [0, 1]) assert.equal(verifierLieu(avec('contact', v)), true, String(v));
  for (const v of [2, -1, 0.5, true, '1', null]) assert.throws(() => verifierLieu(avec('contact', v)), /coeurFixe/, String(v));
});

test('155 c : sous coeurFixe 1, le cœur du joueur affamé ne fait aucun pas (Premier contact, Scripté, graine 1) ; sans la donnée, il marche ; Azur garde sa règle ; 0 vaut absente au bit près', () => {
  const sans = jouer('contact', undefined, 2400), fixe = jouer('contact', 1, 2400), zero = jouer('contact', 0, 2400);
  assert.ok(sans.pas[1] > 0, `sans la donnée : ${sans.pas[1]} pas`);
  assert.equal(fixe.pas[1], 0);
  assert.equal(zero.pas[1], sans.pas[1]); assert.equal(zero.pas[2], sans.pas[2]);
  assert.equal(mondeDe(zero.P).organismes[1].n, mondeDe(sans.P).organismes[1].n);
  // une rivale suit la règle d'avant : la donnée ne la touche pas (le cœur d'Azur, seul au monde, ne dépend que d'elle)
  const A = chargerLieu(avec('contact', 1), { graine: 1 }), org = A.organismes[2];
  assert.equal(A.etatJ2.lieu.coeurFixe, 1); assert.equal(org.id, 2);
  assert.deepEqual([coeurFixe(A, A.organismes[1]), coeurFixe(A, org)], [true, false], 'le joueur seul');
});

test('155 c : l\'échéance de la faim (champ 48) garde son décompte k sur 3 et ne date aucune marche (EC_EFFET −1) sous coeurFixe ; sans la donnée, elle la date', () => {
  const sans = jouer('contact', undefined, 1800).faims, fixe = jouer('contact', 1, 1800).faims;
  assert.ok(sans.length > 0 && fixe.length > 0, `${sans.length} et ${fixe.length} faims`);
  // (décision 157 e) sans la donnée, elle ne la date que si le cœur va marcher : avant, chaque faim en portait une
  assert.ok(sans.some(f => f[1] > 0));
  assert.ok(fixe.every(f => f[1] === -1), JSON.stringify(fixe.slice(0, 4)));
  assert.ok(fixe.some(f => f[0] === 3));
});

test('155 c : sous coeurFixe, coeurAffame se publie encore, une fois par épisode, au pouls où la faim atteint 3, avec la cible −1 (aucune marche) ; sans la donnée, au premier pas, avec sa cible', () => {
  for (const [v, cible] of [[undefined, c => c >= 0], [1, c => c === -1]]) {
    const P = creerPartie(avec('detour', v), { graine: 1 }), A = creerScripteLieu('detour'), dits = [];
    let avant = 0, episodes = 0;
    for (let t = 0; t < 3000; t++) {
      avancerPartie(P, 1);
      const ev = evenements(P), f = mondeDe(P).organismes[1].etat.coeurs[0].faim;
      if (avant < 3 && f >= 3) episodes++;
      avant = f;
      for (const e of ev) if (e.type === 'coeurAffame' && e.org === 1) { dits.push(e); if (v === 1) assert.equal(f, 3); }
      A.apres(P, ev);
    }
    assert.ok(dits.length > 0 && dits.every(e => cible(e.cible)), JSON.stringify(dits));
    if (v === 1) assert.equal(dits.length, episodes);
  }
});

// ---------------------------------------------------------------- ce que l'écran dit de la faim, dans les deux cas

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], TIC = 300;
const COEUR = { x: 52, y: 52, tresor: [3, 0, 0], plafond: [60, 0, 0] };
const lireVue = (faim, effet, o = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, tic: TIC, bilan: { S: { surplus: 17 } }, ...o,
  coeurs: [{ ...COEUR, faim, ...(o.coeur ?? {}) }], ...(faim > 0 ? { s1: { echeances: [[4, 240, effet, 52, 52, Math.min(faim, 3)]] } } : {}) }));
const feuille = (v, options = null) => { const f = feuilleDe(v, { genre: 'coeur', rang: 0, puces: [] }, options); return [f.vu.join(' '), f.pourquoi.join(' ')]; };
// (décision 157 e : la faim d'un cœur qui ne bouge pas ne se dit que si ton corps perd. Second joueur neuf de S1-1 : « Le sucre n'arrive pas »
// 102 relevés sur 119 à l'Éveil, dont 61 pendant que le Trésor montait. Forme d'avant : /sucre n.arrive pas jusqu.à ton cœur.*Appel vers un flocon proche de lui/.)
const REMEDE = /Ton corps dépense plus qu.il ne gagne : ton cœur ne reçoit rien\. Pose un Appel vers un flocon/;
// (refait à la décision 199 a, 3 : « ne reçoit rien » du seul Trésor vide ; forme d'avant : REMEDE avec 3 S au Trésor, quand le cœur en prenait encore)
const PEU = /Ton corps dépense plus qu.il ne gagne : peu de sucre arrive à ton cœur\. Pose un Appel vers un flocon/;
const PERD = { bilan: { S: { surplus: -3 } } };
// (décision 163 k) « Cœur affamé » se dit d'un Trésor vide, et non plus de tout corps qui perd ; forme d'avant : /Cœur affamé/ avec les 3 S de COEUR
const SEC = { tresor: [0, 0, 0] };

test('155 c, 157 e, sans marche : le corps perd — la feuille du cœur dit la cause et le remède ; le corps gagne — ni « affamé » ni alerte, mais où va ce qu\'il gagne', () => {
  for (const options of [null, { notions: ['appel'] }]) {
    assert.doesNotMatch(feuille(lireVue(3, -1, PERD), options)[0], /affamé/, 'il lui reste 3 S');
    const [vu, dit] = feuille(lireVue(3, -1, { ...PERD, coeur: SEC }), options);
    assert.match(vu, /Cœur affamé/); assert.match(dit, REMEDE); assert.match(dit, /− 3 S/); assert.doesNotMatch(dit, /march/);
    const [vuG, ditG] = feuille(lireVue(3, -1), options);
    assert.doesNotMatch(vuG, /affamé/); assert.match(ditG, /gagne 17 S ce pouls.*pousser.*Trésor/); assert.doesNotMatch(ditG, /n.arrive pas|ne reçoit rien|Surplus du pouls/);
  }
  // un surplus nul à l'arrondi ne gagne rien, et ne dépense pas plus qu'il ne gagne (refait à la décision 199 a, 3 ; forme d'avant : REMEDE entier, « Ton corps dépense plus qu'il ne gagne » à côté d'un ± 0)
  for (const [coeur, dit] of [[{}, /^Peu de sucre arrive à ton cœur\. Pose un Appel vers un flocon\./], [SEC, /^Ton cœur a faim : il ne reçoit rien\. Pose un Appel vers un flocon\./]]) { const t = feuille(lireVue(3, -1, { bilan: { S: { surplus: 0.4 } }, coeur }))[1]; assert.match(t, dit); assert.doesNotMatch(t, /dépense/); }
  // un cœur nourri, ou repu : la ligne d'avant
  assert.equal(feuille(lireVue(0, 0))[1], 'Surplus du pouls : + 17 S');
  assert.equal(feuille(lireVue(3, -1, { coeur: { repu: 1 } }))[1], 'Surplus du pouls : + 17 S');
  // la feuille gardée d'une image à l'autre (modeleHud) suit : la faim vient, puis s'en va
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const etat = { feuille: { genre: 'coeur', rang: 0, puces: [] } }; let m;
  const image = v => { m = modeleHud({ vue: v, etat, camera, disposition: disposition(823, 707) }, m); return [m.feuille.vu.join(' '), m.feuille.pourquoi.join(' ')]; };
  assert.equal(image(lireVue(0, 0))[1], 'Surplus du pouls : + 17 S');
  assert.match(image(lireVue(3, -1, { tic: 360, ...PERD }))[1], PEU); assert.match(image(lireVue(3, -1, { tic: 370, ...PERD, coeur: SEC }))[1], REMEDE);
  const gagne = image(lireVue(3, -1, { tic: 390 }));
  assert.match(gagne[1], /gagne 17 S/); assert.doesNotMatch(gagne[0], /affamé/);
  assert.equal(image(lireVue(0, 0, { tic: 420 }))[1], 'Surplus du pouls : + 17 S');
});

test('155 c, avec marche : la feuille dit la cause, le délai en pouls et la destination avant le premier pas, puis qu\'il y va', () => {
  // (refondu à la décision 181 (b), cahier du J3, § 0.63 : la première faim n'annonce aucun départ ; forme d'avant : « il part dans 2 pouls » dès la première)
  assert.match(feuille(lireVue(2, TIC + 119))[1], /Ton cœur va suivre ce qui te nourrit : il part dans 12 s\./); assert.doesNotMatch(feuille(lireVue(1, TIC + 119))[1], /part/);
  assert.match(feuille(lireVue(2, TIC + 59))[1], /il part dans 6 s\./);
  assert.match(feuille(lireVue(4, TIC + 29))[1], /il part dans 3 s\./, 'affamé depuis longtemps, il part dès que sa cible bouge');
  const [vu, dit] = feuille(lireVue(4, TIC, { coeur: { cible: [68, 52] } }));
  assert.match(dit, /Ton cœur marche vers ce qui te nourrit/); assert.doesNotMatch(vu, /affamé/, 'le corps gagne : il suit la nourriture, il ne manque de rien');
  assert.match(feuille(lireVue(4, TIC, { coeur: { cible: [68, 52], ...SEC }, ...PERD }))[0], /Cœur affamé/);
});

test('155 c, h, 157 e : au cœur, l\'étiquette dit la cause — sans marche, « Ton cœur ne reçoit rien » dès 3 pouls si le corps perd, rien s\'il gagne ; avec, le départ en pouls avant le premier pas, puis la flèche vers sa vraie cible', () => {
  const camera = creerCamera({ largeur: 104, hauteur: 104 }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const dire = v => { const r = creerRessenti(); r.trame(v); const f = scene(v, { lentille: 0 }, camera).fleche; return [r.modele.coeurs.map(c => c.texte), f && [f.texte, f.trait]]; };
  const FLOCONS = { gisements: [{ numero: 1, x: 68, y: 52, reste: 200, resteInitial: 299, debit: 10 }] };
  assert.deepEqual(dire(lireVue(3, -1, { ...FLOCONS, ...PERD, coeur: SEC })), [[], ['Ton cœur ne reçoit rien', false]]); assert.deepEqual(dire(lireVue(3, -1, { ...FLOCONS, ...PERD })), [[], ['Peu de sucre arrive ici', false]]);   // (refait à la décision 199 a, 3 ; forme d'avant : le premier avec 3 S au Trésor)
  assert.deepEqual(dire(lireVue(3, -1, FLOCONS)), [[], null], 'ton corps gagne : rien à dire');
  assert.deepEqual(dire(lireVue(2, -1, { ...FLOCONS, ...PERD })), [[], null], 'deux pouls sans sucre n\'y changent rien : rien à dire');
  // (refondu à la décision 181 (a, b), cahier du J3, § 0.63, puis à 183 (d), § 0.65, qui remplace « Plus rien à manger ici », faux un pouls sur trois : dès la deuxième faim, et « a faim » du Trésor vide seulement ; formes d'avant : « Ton cœur a faim : il part dans 2 pouls » à la première, et « Ton cœur a faim : il part vers ce qui te nourrit » avec 3 S)
  assert.deepEqual(dire(lireVue(1, TIC + 119, FLOCONS)), [[], null], 'à la première faim, rien');
  assert.deepEqual(dire(lireVue(2, TIC + 119, { ...FLOCONS, ...PERD, coeur: SEC })), [['Ton cœur a faim : il part dans 12 s'], null]);
  assert.deepEqual(dire(lireVue(2, TIC + 119, FLOCONS)), [['Peu de sucre arrive ici : ton cœur part dans 12 s'], null]);   // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; forme d'avant : « 'Ton cœur part dans 2 pouls' »
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; formes d'avant : « 'Ton cœur → flocon' » et « 'Ton cœur → ce qui te nourrit' »
  assert.deepEqual(dire(lireVue(3, TIC, { ...FLOCONS, coeur: { cible: [68, 52] } })), [[], ['Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit', true]]);
  assert.deepEqual(dire(lireVue(3, TIC, { ...FLOCONS, coeur: { cible: [60, 52] } })), [[], ['Peu de sucre arrive ici : ton cœur part vers ce qui te nourrit', true]]);
});

test('155 c, 157 e : l\'annonce au carnet — sans marche, la cause et le remède au troisième pouls si le corps perd, rien s\'il gagne ; avec, la cause, le délai et la destination un pouls avant le premier pas ; une fois par minute au plus ; rien pour un cœur repu', () => {
  const suite = (...vues) => { const r = creerRessenti(), l = []; for (const v of vues) { r.trame(v); l.push(...r.annonces().map(a => a.texte)); } return l; };
  const p = (faim, tic) => lireVue(faim, faim > 0 ? -1 : 0, { tic, ...PERD });
  const fixe = suite(p(1, 300), p(2, 360), p(3, 420), p(4, 480), p(0, 540), p(3, 780));
  assert.equal(fixe.length, 1, JSON.stringify(fixe)); assert.match(fixe[0], PEU);
  assert.equal(suite(p(3, 420), p(0, 480), p(3, 1020)).length, 2, 'une minute plus tard, elle se redit');
  assert.deepEqual(suite(lireVue(3, -1, { tic: 420 }), lireVue(9, -1, { tic: 780 })), [], 'ton corps gagne : aucune alerte');
  const marche = suite(lireVue(1, 419, { tic: 300 }), lireVue(2, 419, { tic: 360 }), lireVue(3, 420, { tic: 420 }));
  assert.equal(marche.length, 1, JSON.stringify(marche)); assert.match(marche[0], /Ton cœur va suivre ce qui te nourrit : il part dans 6 s/);
  assert.deepEqual(suite(lireVue(3, -1, { coeur: { repu: 1 }, ...PERD })), []);
  // Éveil : « Le centre se met en marche » ne se dit que s'il marche
  const e = creerCarnet(); e.commencer(0);
  e.trame(lireVue(3, -1, { evenements: [{ type: 'coeurAffame', a1: 0, a2: -1, a3: 1 }] }), 1);
  assert.ok(!(e.historique ? e.historique() : [e.ligne()]).some(l => l && l.cle === 'coeurAffame'));
});

// (157 e) l'annonce « il part dans 1 pouls » sur un cœur qui n'a nulle part où aller, déjà à sa cible ou au contact d'une autre, était fausse
// (refondu à la réunion de T2a, décision 186 i : la partie de la graine 7 change sous la conduite d'Azur de 171, où deux annonces sur dix-sept tombent parce que le
// cœur mange entre-temps. Forme d'avant : la graine 7 seule, une annonce non suivie au plus, sans dire pourquoi. Désormais une annonce que la faim ne quitte
// pas est toujours suivie d'un pas, sans exception, sur trois graines ; celles d'un cœur renourri avant l'heure sont comptées à part : il n'a plus faim)
test('157 e : une marche ne se date (champ 48, EC_EFFET) que si le cœur va marcher : jamais à sa cible, ni à 6 cellules d\'Azur ; et un cœur daté marche, sauf s\'il a mangé avant l\'heure', () => {
  let dates = 0, tenus = 0, renourris = 0;
  for (const graine of [7, 3, 5]) {
    const P = creerPartie(avec('contact'), { graine }), A = creerScripteLieu('contact'), lecteur = creerLecteur();
    let attendu = null; const faux = [];
    for (let t = 0; t < 2400; t++) {
      avancerPartie(P, 1);
      const ev = evenements(P);
      if (t === attendu && !ev.some(e => e.type === 'coeurDeplace' && e.org === 1 && e.cause === 'faim')) { if (mondeDe(P).organismes[1].etat.coeurs[0].faim === 0) renourris++; else faux.push(t); }
      if (t % 60 === 29) {   // une demi-pulsation avant l'heure des pas
        const T = prendreTrame(P), v = lecteur.lire(T.buffer), E = v.echeances;
        for (let r = 0; r < EC_LIGNES; r++) if (E[r * EC_LARGEUR + EC_GENRE] === GENRES_ECHEANCE.faim) { if (E[r * EC_LARGEUR + EC_EFFET] < 0) tenus++; else { dates++; attendu = E[r * EC_LARGEUR + EC_EFFET]; } }
        rendreTrame(P, T.buffer);
      }
      A.apres(P, ev);
    }
    assert.deepEqual(faux, [], `graine ${graine} : annoncées, le cœur a encore faim, et jamais faites`);
  }
  assert.ok(dates > 0 && tenus > 0, `${dates} dates, ${tenus} cœurs tenus`);
  assert.ok(dates - renourris > 2 * renourris, `${dates} dates, ${renourris} d'un cœur renourri avant l'heure`);
});

test('155 c : la règle écrite, lue sur la mesure (docs/v2/s1/releves/155-coeur-fixe.jsonl) : le cœur reste en place à l\'Éveil, au Détour et à La lampe ; 191 a et 256 : à Premier contact, au Dédale et à Carmin aussi, son ordre du Cœur y étant ouvert', () => {
  // (refondu, décision 191 a ; forme d'avant : Premier contact, où le Scripté perdait la graine 3, gardait la marche ; rejugé sur 200 graines, à part, sans perte ;
  // Le dédale, sur docs/v2/s1/releves/191-coeur-acte2.jsonl. Carmin gardait la marche tant que [Cœur] n'y était pas ouvert ; la décision 256, lot T3-6, l'ouvre, et la mesure y est celle du jugement, t36-jugement.jsonl)
  // (première écriture, avant la reprise de l'épingle sur la part déliée, 155 f : posée aux quatre lieux)
  const releve = readFileSync(new URL('../docs/v2/s1/releves/155-coeur-fixe.jsonl', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const verdicts = Object.fromEntries(releve.filter(l => l.verdict).map(l => [l.lieu, l.adoptee]));
  assert.deepEqual(verdicts, { eveil: true, detour: true, contact: false, lampe: true });
  for (const nom of ['eveil', 'detour', 'contact', 'lampe', 'dedale', 'carmin']) assert.equal(lire(nom).coeurFixe === 1, verdicts[nom] === true || nom === 'contact' || nom === 'dedale' || nom === 'carmin', nom);
});
