// I7 (cahier du jalon 2, § 2.2, § 7.9, J2-36 et J2-52 ; décision 90 d) : l'automate à l'écran joue les lieux du J2. Chaque
// lieu (Détour, Premier contact, La lampe) joue la politique de son Scripté, réécrite sur la seule sortie d'observer(vue,
// { j2: true }) : la vue observée (automates/vue-observee.js) refait, depuis cette sortie, la vue que lit le Scripté. Ici :
// - observer() au J2 rend les structures que l'écran du J2 nomme par une puce (J2-58 : Boucle, Pont, Charnière, Fourche,
//   Empreinte, Isthme en plus de celles d'Éveil), pas la Veine en déclin, et la carte que l'écran dessine (carte) ;
// - sur la graine 1 de chaque lieu, la politique à l'écran prend, à chaque tic de décision, les décisions du Scripté ;
// - l'arène (tools/arene-ecran.mjs, partieEcranJ2) joue la graine 1 de chaque lieu par controle.js, gestes bruités de
//   ± 12 px, notions et aides du lieu seulement, et la gagne ; La lampe prend la pioche par la carte et [Prendre].
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { observer } from '../src/interface/observer.js';
import { creerLecteur, EVENEMENTS, COMMANDES, RAISONS, EV_LARGEUR, EV_LIGNES, ST_LARGEUR, ST_NUMERO, ST_TYPE, TYPES_STRUCTURE, typeDeCode } from '../src/interface/lecteur-trame.js';
import { creerVueObservee } from '../src/interface/automates/vue-observee.js';
import { creerPolitiqueEcran, LIEUX_ECRAN_J2 } from '../src/interface/automates/politiques-ecran.js';
import { jouerScripte, lireLieu } from '../tools/automates/scriptes.mjs';
import { partieEcranJ2, agreger36 } from '../tools/arene-ecran.mjs';
import { sansS1, avant253 } from '../tools/moteurs/lieux-s1.js';
import { donneesDe } from '../tools/sondes/usure-s1.mjs';
import { mondeDe } from '../src/jeu/partie.js';
import { pousseeUtile } from '../src/logique/poussee.js';
import { trameEveil, segment } from './aides/eveil-trame.mjs';

test('I7 (90 d) : observer() au J2 nomme les structures à puce du J2 (Boucle, Pont…), pas la Veine en déclin, et rend la carte', () => {
  const structures = [
    { numero: 10, t: 'tronc', cellules: segment(44, 52, 51, 52) },
    { numero: 11, t: 'boucle', cellules: segment(53, 50, 53, 56) },
    { numero: 12, t: 'pont', cellules: segment(56, 54, 60, 54) },
    { numero: 13, t: 'declin', cellules: segment(45, 55, 50, 55) },
  ];
  const vue = creerLecteur().lire(trameEveil({ tic: 600, structures }));
  // le J1 ne montre que les types d'Éveil (§ 1.5)
  assert.deepEqual(observer(vue, {}).structures.map(s => s.numero), [10]);
  const o = observer(vue, { j2: true });
  assert.deepEqual(o.structures.map(s => s.numero).sort(), [10, 11, 12]);
  assert.deepEqual(o.structures.map(s => s.type).sort(), ['boucle', 'pont', 'tronc']);
  // la carte : propriétaire (masqué par la pénombre dans la trame même), territoire, cœurs du joueur ; copiée
  assert.deepEqual([o.carte.W, o.carte.H], [vue.W, vue.H]);
  assert.deepEqual([...o.carte.proprio], [...vue.proprio]);
  assert.deepEqual([...o.carte.territoire], [...vue.territoire]);
  assert.deepEqual(o.carte.coeurs, [{ x: 52, y: 52 }]);
  vue.proprio[0] = 7;
  assert.notEqual(o.carte.proprio[0], 7);
  // la vue observée se refait de cette sortie seule, et refuse une sortie sans carte (observer du J1)
  const v = creerVueObservee().lire(o);
  assert.deepEqual([v.W, v.H, v.tic], [vue.W, vue.H, 600]);
  assert.throws(() => creerVueObservee().lire(observer(vue, {})), /sans carte/);
});

test('I7 (90 d) : sur la graine 1 de chaque lieu, la politique à l\'écran (observer seul) décide comme le Scripté à chaque tic', () => {
  assert.deepEqual(LIEUX_ECRAN_J2, ['detour', 'contact', 'lampe']);
  // (refondu à la tâche S1-2c3, décision 161 k : la partie de la graine 1 du Détour change, et le Scripté y rend une Veine en déclin que l'écran ne
  // nomme pas (vue-observee.js). Forme d'avant : la graine 1 de chaque lieu, l'égalité entière. Le Détour la garde aux graines 2, 3 et 4 ; à la
  // graine 1, il ne manque que cet ordre-là)
  // (décision 199 b : l'Appel va droit, les parties changent ; l'égalité entière tient aux graines 1, 3, 4 et 5, et c'est à la graine 2 qu'il ne manque que cet ordre-là, au tic 1 079)
  for (const [lieu, graine] of [...LIEUX_ECRAN_J2.map(l => [l, 1]), ['detour', 2], ['detour', 3], ['detour', 4], ['detour', 5]]) {
    const pe = creerPolitiqueEcran(lieu), sortie = [], ombre = new Map();
    const declins = new Set(), r = jouerScripte(lieu, { graine, options: { envelopper: (vue, tic) => {
      for (let b = 0; b < vue.structures.length; b += ST_LARGEUR) if (typeDeCode(vue.structures[b + ST_TYPE]) === TYPES_STRUCTURE.declin) declins.add(vue.structures[b + ST_NUMERO]);
      const n = pe.decider(observer(vue, { j2: true }), sortie);
      if (n > 0) ombre.set(tic, JSON.stringify(sortie.slice(0, n)));
      return vue;
    } } });
    assert.equal(r.issue.etat, 'gagne', lieu);
    const vrai = new Map(r.scripte.decisions.map(x => [x.tic, JSON.stringify(x.commandes)]));
    assert.ok(vrai.size > 0, lieu);
    if (lieu === 'detour' && graine === 2) for (const x of r.scripte.decisions) if (!ombre.has(x.tic) && x.commandes.every(c => c.type === 'rendre' && declins.has(c.structure))) vrai.delete(x.tic);
    assert.deepEqual([...ombre.entries()], [...vrai.entries()], `${lieu}, graine ${graine}`);
  }
});

/**
 * (lot T2b-1a, décision 182 a et b) Une partie à l'écran, et ses Poussées que l'écran refuse. Une Poussée fait son chemin ou se refuse avant tout paiement (« ton corps
 * est déjà là », ou l'épingle tient le corps) ; le Scripté choisit l'épingle la plus proche de la tache riche sans le savoir, et l'écran grise alors [Poussée].
 * Un tel ordre n'est pas un geste manqué : il est ôté de `decidees` et de `manques`, à la condition que la règle l'aurait refusé au même tic
 * (poussee.js, pousseeUtile). Forme d'avant : toute Poussée décidée était jouée, la règle ne refusant pas un bras déjà là.
 */
function partieSansPousseesRefusees(nom, { graine = 1, ...options } = {}) {
  const utiles = new Map(), r = partieEcranJ2(nom, graine, { ...options, suivre: P => {
    const m = mondeDe(P), org = m.organismes[1]; if (m.tic % 60 === 0) for (const e of org.etat.intentions) utiles.set(`${m.tic} ${e.n}`, pousseeUtile(m, org, e));
  } });
  const refusees = r.manquees.filter(q => q.type === 'pousser');
  for (const q of refusees) assert.equal(utiles.get(`${q.tic + 1} ${q.commande.epingle}`), false, `${nom}, tic ${q.tic} : la règle l'acceptait, l'écran devait la jouer`);
  const decidees = { ...r.decidees }; if (refusees.length > 0 && (decidees.pousser -= refusees.length) === 0) delete decidees.pousser;
  return { ...r, decidees, manques: r.manques - refusees.length };
}

// Refonte (sprint S1, lot S1-1a) : forme d'avant, `partieEcranJ2(nom, 1)`, sur les données livrées. Sous les règles de S1 la
// partie de Premier contact, graine 1, tranche la brèche d'Azur six fois au lieu d'une, et l'un des six glissers bruités
// manque la cible aux trois essais. Ce manque du geste précède S1 (contre-i7.md : 156 manques sur les graines 1 à 100 ; à la
// graine 8 des données d'avant, 1 manque). L'égalité stricte (0 manque) garde donc les données d'avant S1, ici ; les données
// livrées ont l'essai qui suit, où seule la coupe à la Lame peut manquer.
test('I7 (90 d) : l\'arène joue la graine 1 de chaque lieu du J2 par le contrôle (gestes bruités, notions du lieu) et la gagne', () => {
  for (const nom of LIEUX_ECRAN_J2) {
    const lieu = lireLieu(nom), ouvertes = new Set([...lieu.notions, ...(lieu.aides || [])]);
    const r = partieSansPousseesRefusees(nom, { source: sansS1(lireLieu(nom)) });
    assert.equal(r.critere, 36);
    assert.equal(r.gagne, true, `${nom} : ${JSON.stringify(r.issue)}`);
    assert.equal(r.refus.notion, 0, nom);
    assert.equal(r.manques, 0, `${nom} : ${JSON.stringify([r.decidees, r.jouees])}`);
    assert.deepEqual(r.jouees, r.decidees, nom);
    // chaque commande soumise est d'une notion ouverte, ou le choix de la pioche
    const NOTION = { appeler: 'appel', remplacer: 'appel', rappeler: 'appel', couper: 'coupe', regler: 'cran', rendre: 'rendre', pousser: 'poussee',
      mordre: 'morsure', traiter: 'traiter' };
    for (const type of Object.keys(r.soumises)) assert.ok(type === 'pioche' || ouvertes.has(NOTION[type]), `${nom} : ${type}`);
    if (nom === 'lampe') assert.notEqual(r.pioche, null);
  }
});

// (sprint S1, lot S1-1a) les données livrées : la partie est gagnée, aucune notion n'est refusée, tout ordre décidé autre que la
// coupe à la Lame est joué, et chaque coupe manquée a bien été tracée trois fois (le bilan `coupes`).
test('S1 § 2, I7 : sous les règles de S1, l\'arène à l\'écran gagne la graine 1 du Détour et de La lampe et quatre au moins des graines 1 à 5 de Premier contact, sans notion refusée, et ne manque que des coupes à la Lame tracées trois fois', () => {
  // (refondu, lot T2b-27, décision 272 : un flocon que le corps tient n'attire plus l'Appel du doigt, et la partie de la graine 1 de Premier contact, gagnée avant à 3 840, est PERDUE au temps, à 5 999.
  // Forme d'avant : la graine 1 de chaque lieu, gagnée. Premier contact joue les graines 1 à 5 et en gagne quatre au moins ; toutes les autres conditions valent sur les cinq, graine 1 comprise)
  for (const [nom, graines] of LIEUX_ECRAN_J2.map(l => [l, l === 'contact' ? [1, 2, 3, 4, 5] : [1]])) {
    const parties = graines.map(graine => partieSansPousseesRefusees(nom, { graine })), perdues = parties.filter(r => r.gagne !== true).map(r => r.issue);
    assert.ok(perdues.length <= (nom === 'contact' ? 1 : 0), `${nom} : ${JSON.stringify(perdues)}`);
    for (const [k, r] of parties.entries()) conditions(`${nom}, graine ${graines[k]}`, nom, r);
  }
  function conditions(ou, nom, r) {
    assert.equal(lireLieu(nom).service, 'relatif', ou);
    assert.equal(r.refus.notion, 0, ou);
    const { couper: cd = 0, ...decidees } = r.decidees, { couper: cj = 0, ...jouees } = r.jouees;
    // (refondu, lot T2b-1a, décision 182 a : la partie du Détour change, et au tic 4 559 un Appel visé contre un mur y tombe trois fois, le manque que l'essai des
    // graines 3 et 7 admet depuis la décision 163 a : un seul, essayé trois fois, l'écran disant « mur » à chacune. Forme d'avant : « assert.deepEqual(jouees, decidees) »)
    // (refondu, lot T2b-17, décision 240 c : la loupe s'ouvre moins, la main de l'automate tire d'autres nombres, et la partie de Premier contact change : elle appelle un flocon contre une cellule
    // d'Azur. Le glisser y ouvre la feuille d'Azur, où [Appel] attend, ou l'aperçu d'une Morsure ; l'automate ne lit pas cette feuille-là. Un seul, essayé trois fois. Forme d'avant : aucun hors du Détour)
    const appels = r.manquees.filter(m => m.type === 'appeler'), dits = nom === 'detour' ? ['mur'] : nom === 'contact' ? ['rivale', 'mordre'] : []; assert.ok(appels.length <= (dits.length > 0 ? 1 : 0), `${ou} : ${JSON.stringify(appels)}`);
    for (const m of appels) assert.ok(m.mots.length === 3 && m.mots.every(q => dits.includes(q)), `${ou} : ${JSON.stringify(m)}`);
    // (décision 253 a : au dernier flocon d'Azur, le Scripté mord aussi ses cellules ; à la graine 1 de Premier contact, une Morsure sur dix, visée au bord, manque sa cellule. Forme d'avant : aucune)
    const morsures = r.manquees.filter(m => m.type === 'mordre').length, autres = appels.length + morsures; assert.ok(morsures <= (nom === 'contact' ? 1 : 0), `${ou} : ${morsures} Morsures manquées`);
    assert.deepEqual({ ...jouees, appeler: jouees.appeler + appels.length, ...(morsures > 0 ? { mordre: jouees.mordre + morsures } : {}) }, decidees, ou);
    const manquees = (r.coupes ?? []).filter(c => !c.jouee);
    assert.equal(r.manques - autres, cd - cj, ou);
    assert.equal(r.manques - autres, manquees.length, ou);
    assert.ok(manquees.every(c => c.traces === 3), `${ou} : ${JSON.stringify(manquees)}`);
    assert.ok(manquees.length < Math.max(1, cd), `${ou} : ${r.manques} coupes manquées sur ${cd}`);
  }
});

test('I7 (90 d) : agreger36 rend, par lieu et profil, la part de victoires, la règle D13 et le garde-fou des graines 1 à 10', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'i7-')), f = join(dossier, 'a.jsonl');
  const ligne = (lieu, graine, gagne) => JSON.stringify({ critere: 36, lieu, profil: 'paysage', graine, gagne, issue: { etat: gagne ? 'gagne' : 'perdu', cause: gagne ? 'objectif' : 'temps' }, manques: 0, refus: { notion: 0 }, temps: 10 });
  const lignes = [];
  for (let g = 1; g <= 12; g++) lignes.push(ligne('detour', g, g !== 3 && g !== 11));
  writeFileSync(f, lignes.join('\n') + '\n');
  try {
    const [a] = agreger36([f]);
    assert.equal(a.cle, 'detour paysage');
    assert.deepEqual([a.parties, a.victoires, a.gardeFou], [12, 10, { graines: 10, victoires: 9 }]);
    assert.deepEqual(a.perdues, [[3, 'temps'], [11, 'temps']]);
    assert.equal(a.d13.decision !== undefined, true);
  } finally { rmSync(dossier, { recursive: true, force: true }); }
});

// (refondu, décision 163 a) Une partie de Premier contact et ses coupes arrêtées au cœur. Une coupe qui atteint le cœur d'une rivale a lieu en
// deçà de lui et l'événement de refus le dit quand même (coupe.js, raison « cœur ») : la seule exception que l'essai 155 (d) admette. Elle est
// comptée à part, et seulement si la rivale a perdu des cellules à ce tic. Forme d'avant : r.refus lu tel quel, « autres » compris.
// (refondu à la réunion de T2a, décision 186 i) Un Appel vers un flocon que le corps tient déjà est refusé aussi, avec sa phrase (« Ton corps y est déjà »,
// décision 154 f) : ce n'est pas une coupe. Compté à part, un par partie au plus ; sous la conduite d'Azur de 171, la graine 7 du lieu livré en a un, au tic
// 2 940. Tout autre refus compte encore. Forme d'avant : celui-ci comptait comme « une coupe refusée ».
function partieAuCoeur(graine, donnees) {
  let coeur = 0, avant = 0, dejaLa = 0, bute = 0;
  // (décision 253 a : les données « libre », où les graines 3 et 7 ont été choisies, gardent aussi les flocons d'avant : 108 et 40 S par cellule)
  const source = donneesDe('contact', donnees), r = partieEcranJ2('contact', graine, { source: donnees === 'libre' ? avant253(source) : source, voir: vue => {
    let n = 0; for (let i = 0; i < vue.N; i++) if (vue.proprio[i] === 2) n++;
    for (let l = 0; l < EV_LIGNES; l++) { const b = l * EV_LARGEUR, E = vue.evenements; if (E[b] === EVENEMENTS.refus && E[b + 1] === COMMANDES.couper && E[b + 2] === RAISONS.coeur && n < avant) coeur++; else if (E[b] === EVENEMENTS.refus && E[b + 1] === COMMANDES.appeler && E[b + 2] === RAISONS.dejaLa) dejaLa++; else if (E[b] === EVENEMENTS.refus && E[b + 1] === COMMANDES.pousser && E[b + 2] === RAISONS.rivaleDevant) bute++; }
    avant = n;
  } });
  assert.ok(dejaLa <= 1, `graine ${graine} : ${dejaLa} Appels vers un flocon déjà tenu`);
  // (décision 253 a) Au dernier flocon d'Azur, le Scripté pousse vers son cœur ; quand ses cellules barrent la route, la règle refuse la Poussée avant de rien prendre, et l'écran dit
  // « son chemin bute sur Azur » : ce n'est pas une coupe non plus. Forme d'avant : comptée comme « une coupe refusée ».
  return { ...r, coeur, dejaLa, bute, refus: { ...r.refus, autres: r.refus.autres - coeur - dejaLa - bute } };
}

test('I7 (90 d) : les gestes passent la loupe et les puces, refont un Appel manqué, et tranchent depuis le bout de la rivale (Premier contact, graines 3 et 7)', () => {
  // graine 3 : la coupe de la brèche d'Azur, Lame armée, tracée depuis le bout qui est à Azur (la coupe frappe la première
  // cellule vivante du tracé) ; graine 7 : deux épingles sous le doigt (la loupe, puis la puce de la feuille)
  for (const graine of [3, 7]) {
    // (refondu au lot S1-1f, décision 154 a : l'égalité stricte vaut pour les données d'avant la pousse choisie, celles où ces deux
    // graines ont été choisies ; sur le lieu livré la partie prend un autre cours et la graine 3 trace une coupe manquée trois
    // fois, le manque du geste que l'essai « S1 § 2, I7 » admet et compte. Forme d'avant : « partieEcranJ2('contact', graine) »)
    // (refondu, décision 155 g du J3, D6) La Lame est maintenant refusée au tracé là où la commande la refuserait. Forme d'avant :
    // « assert.equal(r.manques, 0) » et « assert.deepEqual(r.jouees, r.decidees) », coupes comprises. Elle comptait « jouée » toute coupe
    // confirmée, même refusée ensuite : à a74abd9 les quatre coupes « jouées » de la graine 7 étaient toutes refusées par la règle
    // (hors du territoire), et une sur deux à la graine 3. L'égalité reste stricte pour tout autre ordre ; une coupe comptée jouée
    // est maintenant acceptée par la règle (aucun refus, de rien) ; une coupe manquée a été tracée trois fois.
    const r = partieAuCoeur(graine, 'libre');
    const { couper: cd = 0, ...decidees } = r.decidees, { couper: cj = 0, ...jouees } = r.jouees;
    // (refondu, décision 163 a) Un flocon dont la cellule sous le doigt est libre passe avant Azur : à la graine 3, un toucher bruité qui
    // ouvrait sa feuille au tic 1 260 pose un Appel, la partie prend un autre cours, et au tic 2 939 un Appel visé contre un mur y tombe trois
    // fois. Forme d'avant : « assert.deepEqual(jouees, decidees) » et « r.manques === cd - cj », aux deux graines. L'égalité reste stricte à
    // la graine 7 ; à la graine 3, un seul Appel peut manquer, essayé trois fois, et l'écran a dit « mur » à chacune.
    const appels = r.manquees.filter(m => m.type !== 'couper');
    assert.ok(appels.length <= (graine === 3 ? 1 : 0), `graine ${graine} : ${JSON.stringify(appels)}`);
    for (const m of appels) assert.deepEqual([m.type, m.mots], ['appeler', ['mur', 'mur', 'mur']], `graine ${graine} : ${JSON.stringify(m)}`);
    assert.deepEqual({ ...jouees, appeler: jouees.appeler + appels.length }, decidees, `graine ${graine}`);
    assert.deepEqual(r.refus, { notion: 0, autres: 0 }, `graine ${graine} : un ordre compté joué est refusé par la règle`);
    assert.ok(r.coeur <= (graine === 3 ? 1 : 0), `graine ${graine} : ${r.coeur} coupes arrêtées au cœur`);
    const manquees = r.coupes.filter(c => !c.jouee);
    assert.equal(r.manques - appels.length, cd - cj, `graine ${graine}`); assert.equal(r.manques - appels.length, manquees.length, `graine ${graine}`);
    assert.ok(manquees.every(c => c.traces === 3), `graine ${graine} : ${JSON.stringify(manquees)}`);
    assert.ok(cj > 0, `graine ${graine} : au moins une coupe à la Lame aboutit`);
  }
});

// Contre-épreuve d'I7 (docs/v2/j2/contre-i7.md, défaut 1) : l'essai qui précède ne retient que l'issue, et les 3 tracés
// d'une coupe à la Lame alternent les deux bouts ; une coupe partie d'abord du mauvais bout passait donc inaperçue
// (graines 1 à 20 : 21 manques au lieu de 14). Celui-ci retient, pour chaque coupe à la Lame, le bout de départ de son
// premier tracé (bilan de l'automate, `coupes`) : le bout qui est à la cible sur la carte quand l'autre ne l'est pas, sinon
// (x0, y0), l'ordre du segment du Scripté (aux deux bouts de la brèche d'Azur, les murs : 255).
test('I7 (90 d) : chaque coupe à la Lame trace d\'abord depuis le bout de la cible, sinon depuis (x0, y0) (Premier contact, graines 3 et 7, et 3 et 4 au lieu livré)', () => {
  // (refondu au lot S1-1f, décision 154 a : les données d'avant la pousse choisie gardent « chaque coupe est jouée » ; le lieu livré,
  // joué en plus, garde le bout de départ, et une coupe n'y manque qu'après trois tracés. Forme d'avant : « partieEcranJ2('contact',
  // graine) », une passe par graine)
  // (décisions 171 et 177 du J3 : les graines 3 et 7, comme avant 171 ; entre les deux, la 2, où le joueur automatique n'a plus de coupe à portée au lieu livré ; mêmes exigences)
  // (décision 199 b : l'Appel va droit, et la graine 7 du lieu livré n'a plus de coupe à la Lame ; la graine 4 en a deux, mêmes exigences. Forme d'avant : les graines 3 et 7, sur les deux données)
  for (const [donnees, graine] of [['libre', 3], ['libre', 7], ['lieu', 3], ['lieu', 4]]) {
    const r = partieAuCoeur(graine, donnees);   // (refondu, décision 163 a ; ancienne forme : partieEcranJ2, une coupe arrêtée au cœur comptée refusée)
    assert.ok(Array.isArray(r.coupes) && r.coupes.length > 0, `graine ${graine} : aucune coupe à la Lame au bilan`);
    for (const c of r.coupes) {
      const [x0, y0, x1, y1] = c.segment;
      const depuisX1 = c.bouts[1] === c.cible && c.bouts[0] !== c.cible;
      assert.deepEqual(c.premier, depuisX1 ? { x: x1, y: y1 } : { x: x0, y: y0 }, `graine ${graine}, tic ${c.tic} : ${JSON.stringify(c)}`);
      assert.ok(c.traces >= 1 && c.traces <= 3, `graine ${graine}, tic ${c.tic} : ${c.traces} tracés`);
      // (refondu, décision 155 g du J3, D6 : voir l'essai qui précède. Forme d'avant : « c.jouee === true || (donnees === 'lieu' &&
      // c.traces === 3) » ; sur les données d'avant la pousse choisie, « jouée » valait aussi pour une coupe refusée par la règle)
      assert.ok(c.jouee === true || c.traces === 3, `${donnees}, graine ${graine}, tic ${c.tic}`);
    }
    assert.equal(r.refus.autres, 0, `${donnees}, graine ${graine} : une coupe comptée jouée est refusée par la règle`);
  }
});
