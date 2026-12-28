// La barre d'ordres, première moitié (tâche S1-2c1 ; docs/v2/s1/SPEC.md § 3.2 et § 3.3 ; décisions 158 et 161 a, b, c, e, f, g, j du cahier du
// J3). Le joueur a écrit : « on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie » ; « plus de control » ;
// « les appel ne marchent plus sans explication ». Ici, le contrôle : la table des cases, la table état × geste de l'en-tête de
// src/interface/controle.js (un essai par case), la Route, le clavier, la question qui se referme seule. La place : barre-s2c1.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CASES, casesBarre, caseDe, prendJeton } from '../src/interface/ordres.js';
import { TOUCHES_J1, TOUCHES_J2 } from '../src/interface/gestes.js';
import { COMMANDES, RAISONS } from '../src/interface/lecteur-trame.js';
import { MESSAGES_GESTE, texteGeste } from '../src/interface/textes/ressenti.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';
import { LIEUX_CAMPAGNE } from '../src/jeu/campagne.js';
import { banc, resume, ETATS, appeler, route, TOUT, EPINGLE, DEPART, FLOCON, TACHE, NU, CORPS_NU, VIDE_GLISSE, JALONS, LOIN, MUR, PIOCHE_OUVERTE } from './aides/ordres-s2c1.mjs';

const lieu = nom => { const l = JSON.parse(readFileSync(new URL(`../src/logique/lieux/${nom}.json`, import.meta.url), 'utf8')); return [...l.notions, ...(l.aides ?? [])]; };
const message = b => b.etat().message?.cle ?? (b.etat().refus ? `refus ${b.etat().refus.commande}/${b.etat().refus.raison}` : null);

// ---------------------------------------------------------------- la table des cases

test('161 (a) : sept cases dans l\'ordre fixe, une ligne de données par case — nom, mot, signe, touche, notion, prix, aide, visée', () => {
  assert.deepEqual(CASES.map(c => c.mot.replace('’', '\'')), ['Appel', 'D\'abord', 'Tenir', 'Route', 'Relier', 'Cœur', 'Lame']);
  assert.deepEqual(CASES.map(c => c.nom), ['appel', 'dabord', 'tenir', 'route', 'relier', 'coeur', 'lame']);
  assert.ok(Object.isFrozen(CASES));
  for (const c of CASES) {
    assert.ok(Object.isFrozen(c), c.nom);
    for (const champ of ['nom', 'mot', 'signe', 'code', 'lettre', 'notion', 'reserve', 'ecrite', 'prix', 'viser']) assert.ok(champ in c, `${c.nom} : ${champ}`);
    assert.equal(caseDe(c.nom), c);
  }
  // les touches de la décision 161 (e) ; R réservée à Relier ; la Route n'a pas de touche au cahier, J (jalons) est proposée
  // au directeur (forme d'avant, dans la même tâche : G, que le § 3.2 de docs/v2/s1/SPEC.md garde à « Échéance suivante »)
  assert.deepEqual(Object.fromEntries(CASES.filter(c => c.code).map(c => [c.nom, c.code])), { dabord: 'KeyF', tenir: 'KeyT', route: 'KeyJ', relier: 'KeyR', lame: 'KeyL' });
  for (const c of CASES) if (c.code) { assert.equal(c.code, `Key${c.lettre}`, c.nom); assert.ok(!(c.code in TOUCHES_J2) || ['KeyF', 'KeyT', 'KeyL'].includes(c.code), `${c.code} ne prend la place d'aucune autre touche`); }
  // (refondu, S1-2c3) Relier et Cœur ont leur règle : chaque case se vise. Forme d'avant : ['relier', 'coeur'], leur place seule
  assert.deepEqual(CASES.filter(c => !c.ecrite).map(c => c.nom), []);
});

test('161 (a) : les places d\'un lieu se réservent au chargement — la barre naît au Détour avec la Route, l\'Éveil n\'en a pas', () => {
  const places = nom => casesBarre(lieu(nom)).map(c => (c.ouverte ? c.nom : `(${c.nom})`)).join(' ');
  assert.equal(LIEUX_CAMPAGNE.length >= 6, true);
  assert.equal(places('eveil'), '');
  // (refondu, S1-2c3 : les deux cases sont écrites et leurs notions ouvertes. Forme d'avant : « (relier) (coeur) », vides, aux quatre lieux)
  assert.equal(places('detour'), 'appel dabord route relier');
  assert.equal(places('contact'), 'appel dabord tenir route relier coeur lame');
  assert.equal(places('lampe'), 'appel dabord tenir route relier coeur lame');
  // (refondu, décision 230 f : [D'abord] et [Tenir] s'ouvrent au Dédale, comme 158 b le voulait. Forme d'avant : « appel route relier coeur lame »)
  assert.equal(places('dedale'), 'appel dabord tenir route relier coeur lame');
  // une place réservée dont la notion n'est pas ouverte reste vide, et ne se rend pas aux autres
  assert.equal(casesBarre(['appel', 'priorite', 'tenir', 'route']).map(c => (c.ouverte ? c.nom : `(${c.nom})`)).join(' '), 'appel dabord tenir route (relier) (coeur)');
  assert.equal(places('carmin'), 'appel tenir relier coeur lame');   // (décision 256, lot T3-6 : [Tenir], [Relier] et [Cœur] ; avant, « appel lame »)
  assert.deepEqual(casesBarre(null), []); assert.deepEqual(casesBarre([]), []);
  // une notion de plus au même lieu n'ôte ni ne déplace une place : l'ordre reste celui de CASES
  const noms = casesBarre(TOUT).map(c => c.nom);
  assert.deepEqual(noms, CASES.map(c => c.nom).filter(n => noms.includes(n)));
});

test('160 (a), 161 : prendJeton compte tout ordre qui prend un jeton — Appel, Tenir, Route, Morsure, Poussée, coupe chez une rivale ; ni remplacer, ni prioriser, ni une coupe de son corps', () => {
  for (const c of [appeler(NU, 'etendue'), appeler(CORPS_NU, 'etendue', 'tenir'), route(JALONS), { type: 'mordre', cible: 2, x: 1, y: 1 }, { type: 'pousser', epingle: 3 }, { type: 'couper', x0: 0, y0: 0, x1: 1, y1: 1, cible: 2 }]) assert.equal(prendJeton(c), true, JSON.stringify(c));
  for (const c of [{ type: 'remplacer', epingle: 3, x: 1, y: 1 }, { type: 'prioriser', epingle: 3 }, { type: 'rappeler', epingle: 3 }, { type: 'couper', x0: 0, y0: 0, x1: 1, y1: 1 }, { type: 'couper', x0: 0, y0: 0, x1: 1, y1: 1, cible: 1 }, { type: 'regler', parametre: 'cran', valeur: 2 }]) assert.equal(prendJeton(c), false, JSON.stringify(c));
  // une Route partie au même tic que l'Appel suivant : l'écran ne compte plus le jeton qu'elle a pris, et pose la question
  const b = banc(); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); b.ordre('route');
  assert.deepEqual(b.soumis, [route(JALONS.slice(0, 2))]);
  b.glisser(DEPART, NU); assert.equal(b.soumis.length, 1); assert.equal(resume(b), 'question');
});

// ---------------------------------------------------------------- la table état × geste (critère 1 de 161)

const C = COMMANDES, R = RAISONS;
const GESTES = {
  'glisser du corps à une cible': b => b.glisser(DEPART, TACHE),
  'toucher une tache': b => b.clic(TACHE),
  'toucher le sol nu': b => b.clic(NU),
  'toucher une épingle': b => b.clic(EPINGLE),
  'glisser gauche de la souris, hors du corps': b => b.glisser(VIDE_GLISSE, NU),
  '[Appel]': b => b.ordre('appel'),
  '[Tenir]': b => b.ordre('tenir'),
  '[Route]': b => b.ordre('route'),
  '[Lame]': b => b.ordre('lame'),
  // (S1-2c3) les deux cases neuves, et le corps touché, que Relier et Cœur visent
  '[Relier]': b => b.ordre('relier'),
  '[Cœur]': b => b.ordre('coeur'),
  'toucher son corps': b => b.clic(CORPS_NU),
  '[Pouls]': b => b.ctl.bouton('pouls'),
  'Échap': b => b.touche('Escape'),
  'C puis Entrée sur la tache': b => { b.touche('KeyC'); viserCroix(b, TACHE); b.touche('Enter'); },
  'un jeton se libère': b => b.trame({ jetons: { libres: 2 } }),
};
/** La croix menée du cœur à la cellule `c` par les flèches : de cinq en cinq, puis une à une. */
function viserCroix(b, [x, y]) {
  for (let k = 0; k < 200 && b.etat().croix && (b.etat().croix.x !== x || b.etat().croix.y !== y); k++) {
    const dx = x - b.etat().croix.x, dy = y - b.etat().croix.y, d = dx !== 0 ? dx : dy, code = dx !== 0 ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : dy > 0 ? 'ArrowDown' : 'ArrowUp';
    b.touche(Math.abs(d) >= 5 ? `Shift+${code}` : code);
  }
  assert.deepEqual(b.etat().croix, { x, y });
}
const A = c => appeler(c, 'etendue');
// chaque case : [les commandes soumises, ce qui est ouvert ou armé ensuite, ce que dit la ligne]
// (refondu, décision 230 a, lot T3-1 : tout sol qu'un passage relie au corps se vise, et ouvre l'aperçu du cœur. Forme d'avant : « [[], 'coeur', 'coeurCorps'] » à six gestes)
const AILLEURS = [[], 'apercu + feuille coeur', null];
const TABLE = {
  // (refondu, décision 164 h : la question que ce glisser remplace le dit. Forme d'avant : null)
  'glisser du corps à une cible': {
    repos: [[A(TACHE)], 'repos', null], feuille: [[A(TACHE)], 'repos', null], question: [[], 'question', 'questionRemplacee'], loupe: [[A(TACHE)], 'repos', null], apercu: [[A(TACHE)], 'repos', null],
    // la Lame garde sa règle : ce trait croise le bras, son aperçu s'ouvre (premier essai écrit : « refus horsTerritoire », à tort)
    lame: [[], 'apercu', null], tenir: [[], 'tenir', 'tenirCible'], dabord: [[A(TACHE)], 'repos', null], route: [[], 'route 1', null], jalons: [[], 'route 3', null], pioche: [[], 'pioche', 'piocheDabord'],
    relier: [[], 'relier 0', 'relierCorps'], bras: [[], 'relier 1', 'relierCorps'], coeur: AILLEURS,
  },
  // (refondu, décision 254 b 2, lot T2b-20 : le toucher qui ferme n'appelle que sur un flocon montré ; sur la tache il ferme et le dit. Forme d'avant : « feuille » et « loupe » posaient l'Appel sur la tache,
  // « question » y reprenait sa cible ; ici comme à la croix du clavier. Le flocon, lui : tests/fermer-t2b20.test.mjs)
  'toucher une tache': {
    repos: [[A(TACHE)], 'repos', null], feuille: [[], 'repos', 'feuilleFermee'], question: [[], 'repos', 'questionFermee'], loupe: [[], 'repos', 'feuilleFermee'], apercu: [[], 'repos', 'apercuFerme'],
    lame: [[], 'repos', 'lameRangee'], tenir: [[], 'tenir', 'tenirCible'], dabord: [[A(TACHE)], 'repos', null], route: [[], 'route 1', null], jalons: [[], 'route 3', null], pioche: [[], 'pioche', 'piocheDabord'],
    relier: [[], 'relier 0', 'relierCorps'], bras: [[], 'relier 1', 'relierCorps'], coeur: AILLEURS,
  },
  'toucher le sol nu': {
    repos: [[A(NU)], 'repos', null], feuille: [[], 'repos', 'feuilleFermee'], question: [[], 'repos', 'questionFermee'], loupe: [[], 'repos', 'feuilleFermee'], apercu: [[], 'repos', 'apercuFerme'],
    lame: [[], 'repos', 'lameRangee'], tenir: [[], 'tenir', 'tenirCible'], dabord: [[A(NU)], 'repos', null], route: [[], 'route 1', null], jalons: [[], 'route 3', null], pioche: [[], 'pioche', 'piocheDabord'],
    relier: [[], 'relier 0', 'relierCorps'], bras: [[], 'relier 1', 'relierCorps'], coeur: AILLEURS,
  },
  // (refondu, T2b-2, décision 260 a 3 : aucun toucher ne se perd sans un mot ; ce qui ne fait que fermer le dit. Forme d'avant, ici et à « toucher son corps » : null aux états feuille, apercu, lame et pioche)
  'toucher une épingle': {
    repos: [[], 'feuille epingle', null], feuille: [[], 'repos', 'feuilleFermeeIci'], question: [[{ type: 'remplacer', epingle: 3, x: 40, y: 30 }], 'repos', null], loupe: [[], 'feuille epingle', null], apercu: [[], 'repos', 'apercuFermeIci'],
    lame: [[], 'repos', 'lameRangeeIci'], tenir: [[], 'tenir', `refus ${C.remplacer}/${R.ordreInvalide}`], dabord: [[{ type: 'prioriser', epingle: 3 }], 'repos', null], route: [[], 'route 1', null], jalons: [[], 'route 3', null], pioche: [[], 'pioche', 'piocheDabord'],
    relier: [[], 'relier 0', 'relierCorps'], bras: [[], 'relier 1', 'relierCorps'], coeur: AILLEURS,
  },
  'glisser gauche de la souris, hors du corps': {
    repos: [[], 'repos', 'depart'], feuille: [[], 'repos', 'depart'], question: [[], 'repos', 'depart'], loupe: [[], 'repos', 'depart'], apercu: [[], 'repos', 'depart'],
    lame: [[], 'lame', `refus ${C.couper}/${R.invalide}`], tenir: [[], 'tenir', 'tenirCible'], dabord: [[A(NU)], 'repos', null], route: [[], 'route 1', null], jalons: [[], 'route 3', null], pioche: [[], 'pioche', null],
    relier: [[], 'relier 0', 'relierCorps'], bras: [[], 'relier 1', 'relierCorps'], coeur: AILLEURS,
  },
  '[Appel]': {
    repos: [[], 'repos', null], feuille: [[], 'repos', null], question: [[], 'repos', 'questionFermee'], loupe: [[], 'repos', null], apercu: [[], 'repos', null],
    lame: [[], 'repos', null], tenir: [[], 'repos', null], dabord: [[], 'repos', null], route: [[], 'repos', null], jalons: [[], 'repos', 'routeRangee'], pioche: [[], 'pioche', null],
    relier: [[], 'repos', null], bras: [[], 'repos', 'relierRange'], coeur: [[], 'repos', null],
  },
  '[Tenir]': {
    repos: [[], 'tenir', null], feuille: [[], 'tenir', null], question: [[], 'tenir', 'questionFermee'], loupe: [[], 'tenir', null], apercu: [[], 'tenir', null],
    lame: [[], 'tenir', null], tenir: [[], 'repos', null], dabord: [[], 'tenir', null], route: [[], 'tenir', null], jalons: [[], 'tenir', 'routeRangee'], pioche: [[], 'pioche', null],
    relier: [[], 'tenir', null], bras: [[], 'tenir', 'relierRange'], coeur: [[], 'tenir', null],
  },
  '[Route]': {
    repos: [[], 'route 0', null], feuille: [[], 'route 0', null], question: [[], 'route 0', 'questionFermee'], loupe: [[], 'route 0', null], apercu: [[], 'route 0', null],
    lame: [[], 'route 0', null], tenir: [[], 'route 0', null], dabord: [[], 'route 0', null], route: [[], 'repos', null], jalons: [[route(JALONS.slice(0, 2))], 'repos', null], pioche: [[], 'pioche', null],
    relier: [[], 'route 0', null], bras: [[], 'route 0', 'relierRange'], coeur: [[], 'route 0', null],
  },
  '[Lame]': {
    repos: [[], 'lame', null], feuille: [[], 'lame', null], question: [[], 'lame', 'questionFermee'], loupe: [[], 'lame', null],
    // sa règle n'a pas changé (161 a) : pendant un aperçu, [Lame] le ferme et ne s'arme pas (controle-j2.test.mjs, « bouton Lame » ;
    // premier essai écrit : « lame »)
    apercu: [[], 'repos', null],
    lame: [[], 'repos', null], tenir: [[], 'lame', null], dabord: [[], 'lame', null], route: [[], 'lame', null], jalons: [[], 'lame', 'routeRangee'], pioche: [[], 'pioche', null],
    relier: [[], 'lame', null], bras: [[], 'lame', 'relierRange'], coeur: [[], 'lame', null],
  },
  '[Relier]': {
    repos: [[], 'relier 0', null], feuille: [[], 'relier 0', null], question: [[], 'relier 0', 'questionFermee'], loupe: [[], 'relier 0', null], apercu: [[], 'relier 0', null],
    lame: [[], 'relier 0', null], tenir: [[], 'relier 0', null], dabord: [[], 'relier 0', null], route: [[], 'relier 0', null], jalons: [[], 'relier 0', 'routeRangee'], pioche: [[], 'pioche', null],
    // la case de l'ordre armé le désarme ; un bras marqué ne s'envoie pas, il se range et l'écran le dit
    relier: [[], 'repos', null], bras: [[], 'repos', 'relierRange'], coeur: [[], 'relier 0', null],
  },
  '[Cœur]': {
    repos: [[], 'coeur', null], feuille: [[], 'coeur', null], question: [[], 'coeur', 'questionFermee'], loupe: [[], 'coeur', null], apercu: [[], 'coeur', null],
    lame: [[], 'coeur', null], tenir: [[], 'coeur', null], dabord: [[], 'coeur', null], route: [[], 'coeur', null], jalons: [[], 'coeur', 'routeRangee'], pioche: [[], 'pioche', null],
    relier: [[], 'coeur', null], bras: [[], 'coeur', 'relierRange'], coeur: [[], 'repos', null],
  },
  'toucher son corps': {
    // dans la loupe, le toucher choisit la forme agrandie sous le doigt (cahier du J1, § 6.4)
    repos: [[], 'feuille structure', null], feuille: [[], 'repos', 'feuilleFermeeIci'], question: [[], 'repos', 'questionFermee'], loupe: [[], 'feuille structure', null], apercu: [[], 'repos', 'apercuFermeIci'],
    lame: [[], 'repos', 'lameRangeeIci'], tenir: [[appeler(CORPS_NU, 'etendue', 'tenir')], 'repos', null], dabord: [[], 'dabord', 'dabordCible'], route: [[], 'route 1', null], jalons: [[], 'route 3', null], pioche: [[], 'pioche', 'piocheDabord'],
    // le premier bras, puis le même, qui n'en fait pas deux ; Cœur ouvre l'aperçu, avec son prix
    relier: [[], 'relier 1', null], bras: [[], 'relier 1', 'relier'], coeur: [[], 'apercu + feuille coeur', null],
  },
  // (refondu, décision 164 h : la Lame se range et le dit. Forme d'avant : null)
  '[Pouls]': {
    repos: [[], 'feuille pouls', null], feuille: [[], 'feuille pouls', null], question: [[], 'question + feuille pouls', null], loupe: [[], 'loupe + feuille pouls', null], apercu: [[], 'repos', null],
    lame: [[], 'feuille pouls', 'lameRangee'], tenir: [[], 'tenir + feuille pouls', null], dabord: [[], 'dabord + feuille pouls', null], route: [[], 'route 0 + feuille pouls', null], jalons: [[], 'route 2 + feuille pouls', null], pioche: [[], 'pioche', null],
    relier: [[], 'relier 0 + feuille pouls', null], bras: [[], 'relier 1 + feuille pouls', null], coeur: [[], 'coeur + feuille pouls', null],
  },
  'Échap': {
    repos: [[], 'repos', null], feuille: [[], 'repos', null], question: [[], 'repos', null], loupe: [[], 'repos', null], apercu: [[], 'repos', null],
    lame: [[], 'repos', null], tenir: [[], 'repos', null], dabord: [[], 'repos', null], route: [[], 'repos', null], jalons: [[], 'repos', 'routeRangee'], pioche: [[], 'pioche', null],
    relier: [[], 'repos', null], bras: [[], 'repos', 'relierRange'], coeur: [[], 'repos', null],
  },
  'C puis Entrée sur la tache': {
    repos: [[A(TACHE)], 'repos', null], feuille: [[], 'repos', 'feuilleFermee'], question: [[], 'repos', 'questionFermee'], loupe: [[], 'repos', 'feuilleFermee'], apercu: [[{ type: 'pousser', epingle: 3 }], 'repos', null],
    lame: [[], 'lame', null], tenir: [[], 'tenir', 'tenirCible'], dabord: [[A(TACHE)], 'repos', null], route: [[], 'route 1', null], jalons: [[route([...JALONS.slice(0, 2), TACHE])], 'repos', null], pioche: [[], 'pioche', null],
    relier: [[], 'relier 0', 'relierCorps'], bras: [[], 'relier 1', 'relierCorps'], coeur: AILLEURS,
  },
  'un jeton se libère': {
    repos: [[], 'repos', null], feuille: [[], 'feuille epingle', null], question: [[A(NU)], 'repos', 'ordreServi'], loupe: [[], 'loupe', null], apercu: [[], 'apercu + feuille epingle', null],
    lame: [[], 'lame', null], tenir: [[], 'tenir', null], dabord: [[], 'dabord', null], route: [[], 'route 0', null], jalons: [[], 'route 2', null], pioche: [[], 'pioche', null],
    relier: [[], 'relier 0', null], bras: [[], 'relier 1', null], coeur: [[], 'coeur', null],
  },
};
for (const [geste, faire] of Object.entries(GESTES)) {
  test(`161, critère 1 : table état × geste — ${geste}, dans chacun des ${Object.keys(ETATS).length} états`, () => {
    assert.deepEqual(Object.keys(TABLE[geste]).sort(), Object.keys(ETATS).sort(), 'une case par état');
    const ecarts = [];
    for (const [etat, ouvrir] of Object.entries(ETATS)) {
      const b = ouvrir(), attendu = TABLE[geste][etat];
      if (geste === 'un jeton se libère' && etat === 'pioche') b.trame({}, PIOCHE_OUVERTE); else faire(b);
      const obtenu = [b.soumis, resume(b), message(b)];
      try { assert.deepEqual(obtenu, attendu); } catch { ecarts.push(`${etat} : ${JSON.stringify(obtenu)} au lieu de ${JSON.stringify(attendu)}`); }
    }
    assert.deepEqual(ecarts, []);
  });
}

test('161, critère 1 : l\'en-tête de controle.js porte la table — ses gestes et ses états, et la forme d\'avant citée', () => {
  const src = readFileSync(new URL('../src/interface/controle.js', import.meta.url), 'utf8'), tete = src.slice(0, src.indexOf('\nimport '));
  for (const mot of ['ordre armé', 'glisser depuis le corps', 'toucher le sol nu', 'toucher une épingle', '[Appel]', 'Échap', 'Entrée', 'un jeton se libère', '[Pouls]']) assert.ok(tete.includes(mot), mot);
  assert.match(tete, /orme d'avant/);
});

// ---------------------------------------------------------------- (b) l'ordre armé vaut une fois

test('161 (b) : Tenir armé — une cible de son corps ou un flocon tenu, une fois ; la case touchée, [Appel] ou Échap désarment ; l\'état dit l\'aide et le prix', () => {
  for (const [cible, type] of [[CORPS_NU, 'etendue'], [FLOCON, 'gisement']]) for (const donner of [b => b.clic(cible), b => b.glisser(DEPART, cible), b => b.genre('doigt').clic(cible)]) {
    const b = banc(); b.ordre('tenir'); donner(b);
    assert.deepEqual(b.soumis, [appeler(cible, type, 'tenir')]); assert.equal(resume(b), 'repos', 'une fois');
    b.trame(); b.clic(NU); assert.deepEqual(b.soumis[1], A(NU), 'le toucher suivant est un Appel');
  }
  // sur une de ses épingles posée sur un flocon tenu : la même, qui devient Tenir, sans jeton de plus
  const b = banc({ monde: { epingles: [{ numero: 3, x: 68, y: 52, t0: 100 }] } }); b.ordre('tenir'); b.clic([68, 52]);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: 68, y: 52, ordre: 'tenir' }]); assert.equal(resume(b), 'repos');
  // de même au bord du flocon, loin de la tête de l'épingle : un flocon déjà appelé ne prend pas un second jeton
  const f = banc({ monde: { epingles: [{ numero: 3, x: 66, y: 52, t0: 100 }] } }); f.ordre('tenir'); f.clic([70, 52]);
  assert.deepEqual(f.soumis, [{ type: 'remplacer', epingle: 3, x: 66, y: 52, ordre: 'tenir' }]);
  // sans jeton libre : la question garde l'ordre, comme un Appel
  const q = banc({ monde: { jetons: { libres: 0 } } }); q.ordre('tenir'); q.clic(CORPS_NU);
  assert.equal(resume(q), 'question'); assert.equal(q.etat().question.ordre, 'tenir');
  q.clic(EPINGLE); assert.deepEqual(q.soumis, [{ type: 'remplacer', epingle: 3, x: CORPS_NU[0], y: CORPS_NU[1], ordre: 'tenir' }]);
});

test('161 (b) : D\'abord armé — une épingle passe d\'abord, gratuitement ; une cible neuve prend un Appel qui passe d\'abord dès que son épingle est posée', () => {
  let b = banc(); b.ordre('dabord'); b.clic(EPINGLE); assert.deepEqual(b.soumis, [{ type: 'prioriser', epingle: 3 }]); assert.equal(resume(b), 'repos');
  b = banc(); b.ordre('dabord'); b.clic(TACHE); assert.deepEqual(b.soumis, [A(TACHE)]);
  b.trame({ epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 4, x: 72, y: 30, t0: 301 }] });
  assert.deepEqual(b.soumis, [A(TACHE), { type: 'prioriser', epingle: 4 }]);
  b.trame({ epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 4, x: 72, y: 30, t0: 301 }] }); assert.equal(b.soumis.length, 2, 'une fois');
  // sans jeton : la question ; l'épingle remplacée passe d'abord à sa place neuve
  b = banc({ monde: { jetons: { libres: 0 } } }); b.ordre('dabord'); b.clic(TACHE); assert.equal(resume(b), 'question');
  b.clic(EPINGLE); assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: 72, y: 30 }]);
  b.trame({ epingles: [{ numero: 3, x: 72, y: 30, t0: 302 }], jetons: { libres: 0 } }); assert.deepEqual(b.soumis[1], { type: 'prioriser', epingle: 3 });
  // sur un mur, sur son corps : la cause, et l'ordre reste armé
  for (const [c, cle] of [[MUR, 'mur'], [CORPS_NU, 'dabordCible']]) { b = banc(); b.ordre('dabord'); b.clic(c); assert.deepEqual([b.soumis, resume(b), message(b)], [[], 'dabord', cle]); }
});

test('161 (b) : une cible refusée garde sa bulle là où l\'on a touché, à la souris comme au doigt, tant que l\'écran en dit la cause ; le toucher suivant l\'ôte', () => {
  // vu sur la vraie page à Premier contact (capture 004) : la bulle « Rien à tenir ici » s'en allait au clic, et la cause ne se lisait
  // plus qu'en haut de l'écran, loin du doigt. (Un jalon refusé, lui, gardait déjà la sienne.)
  for (const genre of ['souris', 'doigt']) for (const [nom, c, mot] of [['tenir', NU, 'Rien à tenir ici'], ['dabord', CORPS_NU, 'Rien à servir ici']]) {
    const b = banc({ genre }), cas = `${nom} (${genre})`; b.ordre(nom); if (genre === 'souris') b.survol(c); b.clic(c);
    const v = b.etat().visee; assert.deepEqual([v?.mot, v?.refus, v?.x, v?.y], [mot, true, ...c], cas); assert.ok(b.ligne() !== null, cas);
    // la bonne cible part : plus de bulle
    b.clic(nom === 'tenir' ? CORPS_NU : EPINGLE); assert.deepEqual([b.soumis.length, b.etat().visee, resume(b)], [1, null, 'repos'], cas);
  }
  // au doigt, qui n'est plus là, elle s'en va avec la cause ; à la souris, qui y est encore, elle reste
  for (const [genre, reste] of [['doigt', false], ['souris', true]]) { const b = banc({ genre }); b.ordre('tenir'); b.clic(NU); b.attendre(20000); assert.deepEqual([b.etat().message, b.etat().visee !== null, resume(b)], [null, reste, 'tenir'], genre); }
  // l'ordre désarmé, elle s'en va aussitôt
  const d = banc({ genre: 'doigt' }); d.ordre('tenir'); d.clic(NU); d.ordre('tenir'); d.attendre(20); assert.equal(d.etat().visee, null);
});

test('161 (b), (e) : sous la pioche, ni une case ni une touche d\'ordre n\'arme rien, même après elle', () => {
  for (const faire of [...['tenir', 'dabord', 'route', 'appel'].map(n => b => b.ordre(n)), b => b.ctl.bouton('lame'), ...['KeyT', 'KeyF', 'KeyJ', 'KeyL', 'KeyC', 'Shift+KeyJ'].map(c => b => b.touche(c))]) {
    const b = ETATS.pioche(); faire(b); assert.equal(resume(b), 'pioche', String(faire));
    b.trame(); assert.equal(resume(b), 'repos', String(faire)); assert.deepEqual(b.soumis, []);
  }
});

test('161 (b), (j) : la ligne d\'aide ne se coupe jamais entre « 1 » et « Appel »', () => {
  // vu sur la vraie page à Premier contact (capture 003) : « Tenir : touche ton corps ou un flocon tenu · 1 / Appel »
  const lignes = [['dabord'], ['tenir'], ['route', []], ['route', JALONS.slice(0, 1)], ['route', JALONS.slice(0, 2)]].map(([arme, jalons = []]) => aideOrdre({ arme, lame: false, jalons }).texte);
  for (const t of [...lignes, aideOrdre({ arme: null, lame: true, jalons: [] }).texte]) { assert.match(t, /1\u00a0Appel/, t); assert.doesNotMatch(t, /1 Appel/, t); }
});

test('161 (b), (j) : une ligne de l\'aide ne commence jamais par « · »', () => {
  // vu sur la vraie page en portrait (la Lame à Premier contact) : « … en travers d'une veine / · gratuit chez toi, 1 Appel chez une rivale »
  for (const o of [{ arme: 'dabord' }, { arme: 'tenir' }, { arme: 'route' }, { arme: null, lame: true }]) assert.doesNotMatch(aideOrdre({ lame: false, jalons: [], ...o }).texte, / ·/);
});

test('161 (b) : la ligne d\'aide dit le geste attendu et le prix ; rien au repos', () => {
  assert.equal(aideOrdre({ arme: null, lame: false, jalons: [] }), null);
  const t = (arme, jalons = []) => aideOrdre({ arme, lame: false, jalons }).texte.replaceAll('\u00a0', ' ');
  assert.equal(t('tenir'), 'Tenir : touche ton corps ou un flocon tenu · 1 Appel');
  assert.match(t('dabord'), /^D.abord : touche une épingle · gratuit, ou une cible · 1 Appel$/);
  assert.equal(t('route'), 'Route : touche le sol pour poser le jalon 1 · 1 Appel');
  assert.match(t('route', JALONS.slice(0, 1)), /^Jalon 1 posé : touche le sol pour le jalon 2 · 1 Appel$/);
  assert.match(t('route', JALONS.slice(0, 2)), /^Jalon 2 posé : touche pour le jalon 3, ou Envoyer · 1 Appel$/);
  assert.equal(t('route', JALONS), 'Route complète : Envoyer');
  assert.match(aideOrdre({ arme: null, lame: true, jalons: [] }).texte, /^Trace un trait en travers d'un bras\./);   // (refondu, décision 244 ; forme d'avant : « Lame : trace un trait en travers d'une veine »)
  assert.deepEqual([aideOrdre({ arme: 'route', jalons: [] }).annuler, aideOrdre({ arme: 'tenir', jalons: [] }).annuler], [true, false], '[Annuler] sur la ligne de la Route');
});

// (refondu, S1-2c3 : Relier et Cœur s'arment là où leur notion est ouverte. Forme d'avant : jamais, leur règle d'écran n'était pas écrite)
test('161 (b) : Tenir, Route, Lame, Relier ou Cœur fermés dans le lieu ne s\'arment pas ; Relier et Cœur, réservés et fermés, non plus', () => {
  const b = banc({ notions: ['appel', 'priorite'] });
  for (const nom of ['tenir', 'route', 'lame', 'relier', 'coeur', 'inconnu']) assert.equal(b.ordre(nom), false, nom);
  const t = banc({ notions: TOUT.filter(n => n !== 'relier' && n !== 'deplacerCoeur') }); for (const nom of ['relier', 'coeur']) assert.equal(t.ordre(nom), false, nom);
  assert.equal(resume(t), 'repos');
});

// ---------------------------------------------------------------- (c) la Route

test('161 (c) : une Route de trois jalons — un jalon par toucher, [Envoyer] ou le dernier jalon retouché l\'envoie ; un jeton ; [Appel] redevient l\'ordre', () => {
  for (const genre of ['souris', 'doigt']) for (const envoyer of [b => b.ordre('route'), b => b.ctl.bouton('envoyer'), b => b.clic(JALONS[2])]) {
    const b = banc({ genre }); b.ordre('route');
    for (let k = 0; k < 3; k++) { b.clic(JALONS[k]); assert.deepEqual([b.etat().jalons, b.soumis], [JALONS.slice(0, k + 1), []]); }
    envoyer(b); assert.deepEqual(b.soumis, [route(JALONS.slice(0, 3))]); assert.equal(resume(b), 'repos');
    // (refondu, S1-2c3 : l'Appel attendu dit son ordre, la toile y lit comment tracer ses points. Forme d'avant : sans `ordre`)
    assert.deepEqual(b.etat().attendus, [{ genre: 'appel', ordre: 'route', x: 76, y: 40, jalons: JALONS.slice(0, 3) }], 'dessinée dès l\'image qui suit');
  }
});

test('161 (c) : un jalon refusé se montre à sa place avec sa cause et ne compte pas ; la Route garde les autres et reste armée', () => {
  const b = banc(); b.ordre('route'); b.clic(JALONS[0]);
  b.clic(LOIN); assert.deepEqual([b.etat().jalons, b.etat().jalonRefuse], [JALONS.slice(0, 1), { rang: 2, x: LOIN[0], y: LOIN[1], cause: 'portee' }]);
  assert.equal(b.ligne().replaceAll('\u00a0', ' '), 'Jalon 2 trop loin : à 60 cellules au plus du jalon 1. Vise plus près.');
  b.clic(MUR); assert.equal(b.etat().jalonRefuse.cause, 'mur'); assert.match(b.ligne(), /^Jalon 2 dans un mur/);
  b.clicEn({ x: 12, y: 350 }); assert.equal(b.etat().jalonRefuse.cause, 'maille'); assert.match(b.ligne(), /^Jalon 2 hors du lieu/);
  assert.equal(resume(b), 'route 1'); assert.deepEqual(b.soumis, []);
  b.clic(JALONS[1]); assert.deepEqual([b.etat().jalons, b.etat().jalonRefuse], [JALONS.slice(0, 2), null], 'le jalon suivant l\'efface');
});

test('161 (c) : au quatrième jalon la Route est complète, rien ne part seul ; un cinquième toucher le dit et ne pose rien', () => {
  const b = banc(); b.ordre('route'); for (const j of JALONS) b.clic(j);
  b.attendre(5000); assert.deepEqual([b.etat().jalons.length, b.soumis], [4, []]);
  b.clic(NU); assert.deepEqual([b.etat().jalons.length, message(b), b.soumis], [4, 'routeComplete', []]);
  b.ordre('route'); assert.deepEqual(b.soumis, [route(JALONS)]);
});

test('161 (c) : Retour arrière ôte le dernier jalon ; [Annuler] range la Route et le dit ; un seul jalon ne s\'envoie pas, l\'écran dit pourquoi', () => {
  const b = banc(); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]);
  assert.equal(b.touche('Backspace'), true, 'Retour arrière est pris au navigateur'); assert.deepEqual(b.etat().jalons, JALONS.slice(0, 1));
  b.ordre('route'); assert.deepEqual([b.soumis, resume(b), message(b)], [[], 'route 1', 'routeCourte']);
  b.ctl.bouton('annulerOrdre'); assert.deepEqual([b.soumis, resume(b), message(b)], [[], 'repos', 'routeRangee']);
  assert.equal(b.touche('Backspace'), false, 'sans jalon, la touche reste au navigateur');
});

test('161 (c) : Maj tenue à la souris — chaque clic un jalon, sans la barre ; relâcher envoie ; un seul jalon reste armé', () => {
  let b = banc(); b.majBas(); for (let k = 0; k < 3; k++) b.clic(JALONS[k]);
  assert.deepEqual([b.soumis, b.etat().jalons], [[], JALONS.slice(0, 3)]);
  b.majHaut(); assert.deepEqual(b.soumis, [route(JALONS.slice(0, 3))]); assert.equal(resume(b), 'repos');
  b = banc(); b.majBas(); b.clic(JALONS[0]); b.majHaut(); assert.deepEqual([b.soumis, resume(b), message(b)], [[], 'route 1', 'routeCourte']);
  // Maj tenue sans un clic : rien ; là où la Route n'est pas ouverte, Maj + clic reste un Appel
  b = banc(); b.majBas(); b.majHaut(); assert.deepEqual([b.soumis, resume(b), message(b)], [[], 'repos', null]);
  b = banc({ notions: ['appel', 'priorite'] }); b.majBas(); b.clic(NU); b.majHaut(); assert.deepEqual(b.soumis, [A(NU)]);
});

test('161 (c) et (g) : une Route sans Appel libre pose la question ; l\'épingle choisie se lève et la Route part au jeton rendu ; un jeton libéré la fait partir ; la question refusée rend la Route', () => {
  const ouvrir = () => { const b = banc({ monde: { jetons: { libres: 0 } } }); b.ordre('route'); b.clic(JALONS[0]).clic(JALONS[1]); b.ordre('route'); assert.deepEqual([resume(b), b.soumis], ['question', []]); return b; };
  let b = ouvrir(); b.clic(EPINGLE);
  assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 3 }], 'remplacer ne pose pas de Route : l\'épingle se lève'); assert.equal(message(b), 'appelDu');
  b.trame({ jetons: { libres: 0 }, epingles: [] }); b.trame({ jetons: { libres: 1 }, epingles: [] }, null, 60); assert.deepEqual(b.soumis[1], route(JALONS.slice(0, 2)));
  b = ouvrir(); b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [route(JALONS.slice(0, 2))]); assert.deepEqual([resume(b), message(b)], ['repos', 'ordreServi']);
  b = ouvrir(); b.touche('Escape'); assert.deepEqual([resume(b), b.etat().jalons, message(b)], ['route 2', JALONS.slice(0, 2), 'routeGardee']);
});

test('161 (c) : le flocon sous le doigt attire le jalon ; le corps d\'une rivale ou le sien en porte un (la règle les accepte)', () => {
  const b = banc(); b.ordre('route'); b.clic([78, 70]); assert.deepEqual(b.etat().jalons, [[78, 70]]);
  b.clic([69, 53]); assert.deepEqual(b.etat().jalons[1], [69, 53]);
});

// ---------------------------------------------------------------- (e) le clavier donne tout

test('161 (e) : C pose la croix sur le cœur ; flèches une cellule, Maj cinq ; la vue ne bouge plus ; Échap désarme puis range la croix', () => {
  const b = banc(); assert.equal(b.etat().croix, null); assert.equal(b.etat().clavier, false);
  b.touche('KeyC'); assert.deepEqual(b.etat().croix, { x: 52, y: 52 }); assert.equal(b.etat().clavier, true, 'un clavier a servi : la lettre des cases se lit');
  const vue0 = { x: b.camera.cx, y: b.camera.cy };
  b.touche('ArrowRight'); b.touche('ArrowDown'); b.touche('Shift+ArrowLeft'); assert.deepEqual(b.etat().croix, { x: 48, y: 53 });
  b.touche('ArrowUp', { repete: true }); assert.deepEqual(b.etat().croix, { x: 48, y: 52 }, 'la répétition avance aussi');
  assert.deepEqual({ x: b.camera.cx, y: b.camera.cy }, vue0);
  b.ordre('tenir'); b.touche('Escape'); assert.deepEqual([resume(b), b.etat().croix], ['repos', { x: 48, y: 52 }]);
  b.touche('Escape'); assert.equal(b.etat().croix, null);
  // sans croix, les flèches bougent la vue comme avant
  const c = banc(); c.ctl.bouton('plus'); for (let k = 0; k < 40; k++) c.attendre(50);
  const x0 = c.camera.cx; c.ctl.gestes.touche({ phase: 'bas', code: 'ArrowRight', t: 9000, repete: false }); c.attendre(100); c.ctl.gestes.touche({ phase: 'haut', code: 'ArrowRight', t: 9100 });
  assert.ok(c.camera.cx > x0, 'la vue bouge'); assert.equal(c.etat().croix, null);
  // un doigt posé : la lettre se cache
  b.genre('doigt').clic(NU); assert.equal(b.etat().clavier, false);
});

test('161 (e) : la croix reste dans le lieu, et la vue la suit quand elle sort de l\'écran', () => {
  const b = banc(); b.touche('KeyC'); for (let k = 0; k < 30; k++) b.touche('Shift+ArrowLeft'); assert.equal(b.etat().croix.x, 0);
  const c = banc(); c.ctl.bouton('plus'); c.ctl.bouton('plus'); for (let k = 0; k < 60; k++) c.attendre(50);
  c.touche('KeyC'); for (let k = 0; k < 7; k++) c.touche('Shift+ArrowLeft'); for (let k = 0; k < 60; k++) c.attendre(50);
  const q = c.ecran([c.etat().croix.x, c.etat().croix.y]); assert.ok(q.x > 40 && q.x < 783 && q.y > 40 && q.y < 667, `la croix se voit : ${JSON.stringify(q)}`);
});

// (forme d'avant, dans la même tâche : « T, F, G et L arment leur case » ; G rendue à « Échéance suivante », § 3.2 de docs/v2/s1/SPEC.md)
test('161 (e) : T, F, J et L arment leur case, la même touche désarme ; Entrée donne l\'ordre à la croix ; Maj + Entrée pose un jalon', () => {
  const b = banc(); for (const [code, arme] of [['KeyT', 'tenir'], ['KeyJ', 'route 0'], ['KeyF', 'dabord'], ['KeyL', 'lame']]) { b.touche(code); assert.equal(resume(b), arme, code); }
  b.touche('KeyL'); assert.equal(resume(b), 'repos');
  for (const code of ['KeyT', 'KeyJ', 'KeyF']) { b.touche(code); b.touche(code); assert.equal(resume(b), 'repos', `${code} deux fois`); }
  // Tenir, la croix sur son cœur : C, T, Entrée
  const t = banc(); t.touche('KeyC'); t.touche('KeyT'); t.touche('Enter'); assert.deepEqual(t.soumis, [appeler([52, 52], 'gisement', 'tenir')]); assert.equal(resume(t), 'repos');
  // la Route : Maj + Entrée pose, Entrée pose le dernier et envoie
  const r = banc(); r.touche('KeyC'); r.touche('KeyJ');
  viserCroix(r, JALONS[0]); r.touche('Shift+Enter'); viserCroix(r, JALONS[1]); r.touche('Shift+Enter'); assert.deepEqual([r.soumis, r.etat().jalons.length], [[], 2]);
  viserCroix(r, JALONS[2]); r.touche('Enter'); assert.deepEqual(r.soumis, [route(JALONS.slice(0, 3))]);
  // Entrée sur le dernier jalon l'envoie sans le doubler
  const s = banc(); s.touche('KeyC'); s.touche('KeyJ'); for (const j of JALONS.slice(0, 2)) { viserCroix(s, j); s.touche('Shift+Enter'); } s.touche('Enter'); assert.deepEqual(s.soumis, [route(JALONS.slice(0, 2))]);
});

test('161 (e) : au clavier, F et Suppr agissent sur l\'épingle sous la croix ; Tab y mène la croix ; un ordre armé sans croix ni épingle dit quoi faire', () => {
  const b = banc(); b.touche('KeyC'); assert.equal(b.touche('Tab'), true); assert.deepEqual(b.etat().croix, { x: 60, y: 40 });
  b.touche('KeyF'); assert.deepEqual(b.soumis, [{ type: 'prioriser', epingle: 3 }]);
  b.touche('Delete'); assert.deepEqual(b.soumis[1], { type: 'rappeler', epingle: 3 });
  const c = banc(); c.touche('KeyT'); c.touche('Enter'); assert.deepEqual([c.soumis, resume(c), message(c)], [[], 'tenir', 'croixDabord']);
  // Entrée au repos, la croix sur une épingle : sa feuille, comme un toucher
  const d = banc(); d.touche('KeyC'); d.touche('Tab'); d.touche('Enter'); assert.equal(resume(d), 'feuille epingle');
});

test('161 (e) : la Lame au clavier — Entrée pose un bout du trait, puis l\'autre ; Échap le reprend', () => {
  const b = banc(); b.touche('KeyC'); b.touche('KeyL'); viserCroix(b, [60, 50]); b.touche('Enter'); assert.deepEqual([resume(b), b.lances], ['lame', []]);
  viserCroix(b, [60, 54]); b.touche('Enter'); assert.deepEqual(b.lances, [{ type: 'couper', x0: 60, y0: 50, x1: 60, y1: 54 }]);
});

test('161 (e) : la croix marche à l\'Éveil aussi (table du J1), sans barre ni ordre armé', () => {
  const b = banc({ notions: null }); b.touche('KeyC'); viserCroix(b, TACHE); b.touche('Enter'); assert.deepEqual(b.soumis, [A(TACHE)]);
  for (const code of ['KeyT', 'KeyJ', 'KeyL']) b.touche(code); assert.equal(resume(b), 'repos'); assert.equal(b.ordre('route'), false);
  assert.equal(TOUCHES_J1.KeyC, 'croix'); assert.equal(TOUCHES_J2.KeyC, 'croix');
});

test('S1-1b et 161 (d) : T pendant le glisser et juste après garde son sens ; plus tard, il arme Tenir', () => {
  const b = banc(); b.glisser(DEPART, FLOCON); b.touche('KeyT'); assert.equal(b.etat().arme, null, 'dans la seconde et demie : l\'Appel qui vient de partir devient Tenir');
  const c = banc(); c.glisser(DEPART, NU); c.trame(); c.attendre(1600); c.touche('KeyT'); assert.equal(resume(c), 'tenir');
});

// ---------------------------------------------------------------- (f) et (g)

test('161 (f) : feuille ouverte au repos, le sol touché ferme et ne pose rien ; armer une case la ferme, et l\'ordre part au premier toucher', () => {
  for (const [nom, cible, attendu] of [['appel', NU, A(NU)], ['tenir', CORPS_NU, appeler(CORPS_NU, 'etendue', 'tenir')], ['dabord', EPINGLE, { type: 'prioriser', epingle: 3 }]]) {
    const b = ETATS.feuille(); b.ordre(nom); assert.equal(b.etat().feuille, null, nom); b.clic(cible); assert.deepEqual(b.soumis, [attendu], nom);
  }
});

test('161 (g) : une Morsure en question part aussi quand un jeton se libère — son aperçu s\'ouvre, et l\'écran le dit', () => {
  const b = banc({ monde: { jetons: { libres: 0 } } }); b.glisser(DEPART, [78, 70]); assert.equal(b.etat().question?.type, 'mordre');
  b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.lances, [{ type: 'mordre', cible: 2, x: 78, y: 70 }]); assert.equal(b.etat().question, null); assert.equal(message(b), 'morsureServie');
});

test('161 : chaque message neuf a son texte, avec sa cause et son remède', () => {
  for (const cle of ['ordreServi', 'morsureServie', 'routeRangee', 'routeCourte', 'routeComplete', 'routeGardee', 'tenirCible', 'dabordCible', 'croixDabord']) assert.equal(typeof MESSAGES_GESTE[cle], 'string', cle);
  assert.match(MESSAGES_GESTE.ordreServi, /^Un Appel s.est libéré\s: le tien est parti\.$/);
  assert.match(texteGeste({ cle: 'jalon', cause: 'portee', rang: 1 }), /^Jalon 1 trop loin\s: à 60 cellules au plus de ton corps\. Vise plus près\.$/);
});

// ---------------------------------------------------------------- (b) et (j) l'aperçu et la bulle de visée

test('161 (b) et (j) : l\'aperçu suit la souris, la croix et le glisser, et la bulle nomme l\'ordre — « Prendre ce flocon », « Explorer jusqu\'ici »', () => {
  const mot = b => b.etat().visee?.mot?.replaceAll('\u00a0', ' ').replaceAll('’', '\'') ?? null;
  let b = banc(); b.survol(NU); assert.equal(b.etat().visee, null, 'au repos, la souris seule ne montre pas de bulle : la carte de lecture y vient');
  const glisse = (b, a) => { const d = b.ecran(DEPART), f = b.ecran(a); b.p('bas', d); b.attendre(20); b.p('bouge', { x: (d.x + f.x) / 2, y: (d.y + f.y) / 2 }); b.attendre(20); b.p('bouge', f); b.attendre(20); };
  b = banc(); glisse(b, FLOCON); assert.equal(mot(b), 'Prendre ce flocon');
  b = banc(); glisse(b, NU); assert.equal(mot(b), 'Explorer jusqu\'ici');
  b = banc(); b.touche('KeyC'); viserCroix(b, NU); assert.equal(mot(b), 'Explorer jusqu\'ici');
  b = banc(); b.ordre('tenir'); b.survol(CORPS_NU); assert.equal(mot(b), 'Tenir ce bras'); assert.deepEqual([b.etat().visee.x, b.etat().visee.y, b.etat().visee.refus], [...CORPS_NU, false]);
  b.survol(FLOCON); assert.equal(mot(b), 'Tenir ce flocon'); b.survol(NU); assert.equal(mot(b), 'Rien à tenir ici'); assert.equal(b.etat().visee.refus, true);
  b = banc(); b.ordre('dabord'); b.survol(EPINGLE); assert.equal(mot(b), 'Servir d\'abord');
  b = banc(); b.ordre('route'); b.survol(JALONS[0]); assert.match(mot(b), /^Jalon 1 · \d+ cellules$/); assert.ok(b.etat().visee.chemin.length > 5, 'le chemin entier');
  b.clic(JALONS[0]); b.survol(LOIN); assert.equal(mot(b), 'Jalon 2 : trop loin'); assert.equal(b.etat().visee.refus, true);
  b.survol(JALONS[1]); const n = b.etat().visee.chemin.length; b.clic(JALONS[1]); b.survol(JALONS[1]); assert.equal(mot(b), 'Envoyer la Route'); assert.equal(b.etat().visee.chemin.length, n, 'le chemin des jalons posés');
});
