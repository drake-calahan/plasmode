// Sprint S1, lot S1-1d, paire D, les gestes et les refus (docs/v2/s1/SPEC.md § 3.2, § 3.3 points 8 et 10, § 4.3 ; décisions
// 151 (g), 152, 153 (d) et 153 (e) ; S1-02, S1-04). La table état × geste de J1-17 étendue : à la souris, le glisser gauche
// dans le vide ne bouge plus la vue et dit pourquoi ; le bouton du milieu la bouge ; Tab passe aux épingles, V à la lentille,
// B tient le ralenti ; un clic sur la croix d'une bulle ne traverse pas ; une colonie couverte ouvre sa feuille ; une Morsure sans jeton
// demande quelle épingle remplacer ; chaque refus du joueur se lit en mots à la trame qui suit. Trames fabriquées.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran, animer } from '../src/interface/camera.js';
import { creerLecteur, RAISONS, COMMANDES } from '../src/interface/lecteur-trame.js';
import * as F from '../src/interface/lecteur-trame.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { modeleHud, disposition, panneauPouls, STYLE } from '../src/interface/hud.js';
import { readFileSync } from 'node:fs';
import { lireLieu } from './aides/s1.mjs';
import { seuilPoussee } from '../src/jeu/page.js';
import { tresorMinPoussee } from '../src/logique/poussee.js';
import { creerPartie, avancerPartie, soumettreJoueur, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import * as T from '../src/interface/textes/ressenti.js';
import { aideOrdre } from '../src/interface/textes/ordres.js';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
const AZUR = [...segment(72, 60, 84, 60)].map(([x, y]) => [x, y, 2]);
const SOL = [60, 34], VIDE_ECRAN = [80, 45];
const EPINGLES = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 5, x: 40, y: 60, t0: 160 }];
const J2 = codeAzur(CORPS.length, AZUR.length);
const ACTE_I = ['appel', 'cran', 'poussee', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir'];

function banc({ notions = ACTE_I, monde = {}, sansTrame = false, zoom = 30, ecran: [l, h] = zoom > 60 ? [823, 707] : [1400, 966] } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, l, h); poserBoite(camera, { cx: 60, cy: 52, rayon: zoom });
  const soumis = [], lances = [], ralentis = [], reglages = [];
  const ctl = creerControle({ camera, notions, priorite: true, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), ralentir: o => ralentis.push(o), regler: v => reglages.push(v) });
  const lecteur = creerLecteur();
  let t = 1000, tic = 300;
  const b = {
    ctl, camera, soumis, lances, ralentis, reglages,
    trame(o = {}) {
      tic += 1;
      b.vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: EPINGLES, jetons: { libres: 1 }, tic, j2: J2, ...monde, ...o }));
      ctl.trame(b.vue); return b;
    },
    refus: (a1, a2, a3 = 0) => b.trame({ evenements: [{ type: 'refus', a1, a2, a3 }] }),
    ecran: ([x, y]) => versEcran(camera, x + 0.5, y + 0.5),
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); return b; },
    p: (phase, q, genre, bouton) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre, bouton }),
    clic(c, genre = 'souris') { const q = b.ecran(c); b.p('bas', q, genre, 0); b.attendre(40); b.p('haut', q, genre, 0); b.attendre(40); return b; },
    glisser(de, a, genre = 'souris', bouton = 0) {
      const d = Array.isArray(de) ? b.ecran(de) : de, f = Array.isArray(a) ? b.ecran(a) : a;
      b.p('bas', d, genre, bouton);
      for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }, genre, bouton); }
      b.p('haut', f, genre, bouton); return b.attendre(10);
    },
    touche(code, { maj = false, phases = ['bas', 'haut'] } = {}) { let r = false; for (const phase of phases) r = ctl.gestes.touche({ phase, code, t, repete: false, maj }) || r; return r; },
    finir() { for (let k = 0; k < 200 && camera.cible; k++) animer(camera, 0.1); return b; },
    etat: () => ctl.etat(),
    // la ligne écrite sous le bandeau à l'image qui suit : un refus, ou ce qu'un geste raté dit
    ligne() {
      const m = modeleHud({ vue: b.vue ?? null, etat: ctl.etat(), camera, disposition: disposition(l, h), notions, actes: ['devorer', 'epargner'] });
      return (m.refus ?? null) === null ? null : m.refus.texte;
    },
  };
  return sansTrame ? b : b.trame();
}
const vueDe = c => [c.cx, c.cy, c.echelle];
const tableur = notions => (notions === null ? 'Éveil (table du J1)' : 'acte I (table du J2)');

test('S1 § 3.2, S1-04 : à la souris, un glisser gauche parti hors du corps ne bouge pas la vue, ne pose rien et dit pourquoi au relâcher ; au doigt il bouge la vue comme avant', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions }), avant = vueDe(b.camera);
    b.glisser(VIDE_ECRAN, [90, 30]);
    assert.deepEqual(vueDe(b.camera), avant, `${tableur(notions)} : la vue n'a pas bougé`);
    assert.deepEqual(b.soumis, []);
    assert.equal(b.ligne(), 'Pars de ton corps pour appeler.');
    b.attendre(3500); assert.equal(b.ligne(), null, 'la ligne s\'efface seule');
    const d = banc({ notions }), x0 = d.camera.cx;
    d.glisser(VIDE_ECRAN, [90, 45], 'doigt');
    assert.ok(d.camera.cx < x0 - 1, 'au doigt, la vue suit'); assert.equal(d.ligne(), null);
  }
});

test('S1 § 3.2 : le bouton du milieu bouge la vue, d\'où que l\'on parte ; les flèches et WASD (la place des touches : ZQSD en AZERTY) aussi', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions }), x0 = b.camera.cx;
    b.glisser([56, 52], [50, 52], 'souris', 1);
    assert.ok(b.camera.cx > x0 + 1); assert.deepEqual(b.soumis, []); assert.equal(b.ligne(), null);
    for (const [code, sens] of [['KeyA', -1], ['ArrowLeft', -1], ['KeyD', 1], ['ArrowRight', 1]]) {
      const x = b.camera.cx;
      b.touche(code, { phases: ['bas'] }); b.attendre(100); b.touche(code, { phases: ['haut'] });
      assert.ok(Math.sign(b.camera.cx - x) === sens, code);
    }
  }
});

test('S1 § 3.2 : un glisser depuis le corps vers un mur, ou hors du lieu, dit pourquoi ; un état ouvert se ferme sans message', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions });
    b.glisser([52, 49], [52, 1]);   // (52, 1) : dans le mur de la boîte ronde
    assert.deepEqual(b.soumis, []); assert.equal(b.ligne(), 'Un mur : aucun bras n\'y passe.', '(décision 241 d) forme d\'avant : « Un mur : aucun chemin par là. »');
    b.glisser([56, 52], SOL);
    assert.equal(b.soumis.length, 1); assert.equal(b.ligne(), null, 'un geste réussi efface le message');
    const f = banc({ notions });
    f.clic([60, 40]); assert.equal(f.etat().feuille?.genre, 'epingle');
    const avant = vueDe(f.finir().camera);
    f.glisser(VIDE_ECRAN, [90, 30]);
    assert.equal(f.etat().feuille, null, 'la feuille se ferme : c\'est la réponse du geste');
    // refondu (décision 155 b : aucun ordre perdu sans un mot) ; ancienne forme : assert.equal(f.ligne(), null);
    assert.equal(f.ligne(), 'Pars de ton corps pour appeler.'); assert.deepEqual(vueDe(f.camera), avant);
  }
});

test('S1 § 3.2, audit M1 : avant la première trame, un glisser ou un clic répond « Un instant : le lieu s\'ouvre. », jamais rien', () => {
  for (const notions of [null, ACTE_I]) {
    for (const geste of [b => b.glisser([56, 52], SOL), b => b.clic(SOL)]) {
      const b = banc({ notions, sansTrame: true }), avant = vueDe(b.camera);
      geste(b);
      assert.deepEqual(b.etat().message?.cle, 'ouverture'); assert.equal(T.texteGeste(b.etat().message), 'Un instant : le lieu s\'ouvre.');
      assert.deepEqual(vueDe(b.camera), avant); assert.deepEqual(b.soumis, []);
    }
  }
});

test('153 (e), D7 du neuvième joueur neuf : un glisser commencé sur le corps, ou à 14 px de lui, part du corps à la souris, même au bord de l\'écran', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions }), q = b.ecran([62, 52]);
    b.glisser({ x: q.x, y: q.y + b.camera.echelle / 2 + 12 }, b.ecran([62, 70]));
    assert.equal(b.soumis.length, 1, 'à 12 px sous le bras : un Appel'); assert.equal(b.ligne(), null);
    // la goutte au bord de l'écran (moins de 58 px) : à la souris, aucun glisser gauche ne bouge la vue, donc le bord part aussi
    const g = banc({ notions }); g.camera.cy = 52 + (966 / 2 - 20) / g.camera.echelle; const h = g.ecran([61, 52]);
    assert.ok(h.y < 58 && h.y > 0, `au bord : ${h.y}`);
    g.glisser(h, { x: h.x + 60, y: h.y + 200 });
    assert.equal(g.soumis.length, 1, 'parti du corps au bord de l\'écran : un Appel');
  }
});

test('S1 § 3.2 : Tab passe à l\'épingle suivante, Maj et Tab à la précédente, la vue y va ; Entrée ouvre sa feuille ; Suppr la lève ; F la met d\'abord', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions, zoom: 13 });
    assert.equal(b.touche('Tab'), true); assert.equal(b.etat().epingle, 3);
    b.finir(); let q = b.ecran([60, 40]);
    assert.ok(q.x > 100 && q.x < 1300 && q.y > 100 && q.y < 760, `l'épingle 3 à l'écran : ${q.x}, ${q.y}`);
    b.touche('Tab'); assert.equal(b.etat().epingle, 5); b.finir(); q = b.ecran([40, 60]); assert.ok(q.x > 100 && q.x < 1300 && q.y > 100 && q.y < 760);
    b.touche('Tab'); assert.equal(b.etat().epingle, 3, 'le tour recommence');
    b.touche('Tab', { maj: true }); assert.equal(b.etat().epingle, 5);
    b.touche('KeyF'); assert.deepEqual(b.soumis.at(-1), { type: 'prioriser', epingle: 5 });
    b.touche('Enter'); assert.equal(b.etat().feuille?.genre, 'epingle'); assert.equal(b.etat().feuille?.numero, 5);
    b.touche('Escape'); b.touche('Delete'); assert.deepEqual(b.soumis.at(-1), { type: 'rappeler', epingle: 5 });
    // l'épingle survolée : F et Suppr sans rien choisir
    const s = banc({ notions }), h = s.ecran([60, 40]); s.p('bouge', h, 'souris', -1);
    s.touche('KeyF'); s.touche('Delete');
    assert.deepEqual(s.soumis, [{ type: 'prioriser', epingle: 3 }, { type: 'rappeler', epingle: 3 }]);
    // sans épingle visée, F et Suppr le disent
    // (S1-2c1, décision 161 e ; forme d'avant : au J2 aussi, F disait « Aucune épingle choisie ») là où la barre d'ordres existe, F sans
    // épingle visée arme [D'abord], dont la ligne d'aide dit de toucher une épingle ; à l'Éveil, sans barre, F le dit comme avant
    const n = banc({ notions }); n.touche('KeyF'); assert.deepEqual(n.soumis, []);
    if (notions === null) assert.match(n.ligne() ?? '', /épingle/); else { assert.equal(n.etat().arme, 'dabord'); assert.match(aideOrdre(n.etat()).texte, /touche une épingle/); }
    n.touche('Escape'); n.touche('Delete'); assert.deepEqual(n.soumis, []); assert.match(n.ligne() ?? '', /épingle/);
  }
});

test('S1 § 3.2, WCAG 2.1.1 et 2.1.2 : Tab revient au navigateur quand il n\'y a pas d\'épingle à parcourir, ou qu\'une feuille ouverte a ses boutons ; Entrée aussi, sans rien à valider', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions, monde: { epingles: [] } });
    assert.equal(b.touche('Tab'), false); assert.equal(b.touche('Enter'), false);
    const f = banc({ notions }); f.clic([60, 40]); assert.equal(f.etat().feuille?.genre, 'epingle');
    assert.equal(f.touche('Tab'), false, 'la feuille ouverte : Tab va à ses boutons');
  }
});

test('S1 § 3.2 : V change de lentille (Tab ne le fait plus) ; B tenue ralentit (Maj ne le fait plus)', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions });
    b.touche('Tab'); assert.equal(b.etat().lentille, 0); b.touche('KeyV'); assert.equal(b.etat().lentille, 1);
    b.touche('ShiftLeft', { phases: ['bas'] }); assert.equal(b.etat().lent, false); assert.deepEqual(b.ralentis, []);
    b.touche('KeyB', { phases: ['bas'] }); assert.equal(b.etat().lent, true); b.touche('KeyB', { phases: ['haut'] }); assert.equal(b.etat().lent, false);
    assert.deepEqual(b.ralentis, [true, false]);
  }
});

test('S1 § 3.2 : deux clics rapides sur une épingle la mettent d\'abord ; [D\'abord] de sa feuille aussi ; la feuille se ferme (§ 3.5)', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions });
    b.clic([60, 40]); b.clic([60, 40]);
    assert.deepEqual(b.soumis, [{ type: 'prioriser', epingle: 3 }]); assert.equal(b.etat().feuille, null);
    const f = banc({ notions }); f.clic([60, 40]); f.attendre(800);
    assert.equal(f.ctl.bouton('dabord'), true); assert.deepEqual(f.soumis, [{ type: 'prioriser', epingle: 3 }]); assert.equal(f.etat().feuille, null);
    // deux clics lents : ouvrir puis fermer, comme avant
    const l = banc({ notions }); l.clic([60, 40]); l.attendre(800); l.clic([60, 40]); assert.deepEqual(l.soumis, []); assert.equal(l.etat().feuille, null);
  }
});

// (refondu à S1-2c2, décision 164 h : « une bulle de première rencontre ne prend le doigt que sur sa croix ». Forme d'avant : « un clic sur une
// bulle, sa croix ou son texte ne traverse jamais vers la carte », .hud .bulle à « auto » ; la raison d'alors, deux Appels non voulus au
// Détour, va au directeur avec le rapport : la bulle évite désormais les puces, la Route et les épingles)
test('S1 § 3.2, 164 (h) : un clic sur la croix d\'une bulle ne traverse jamais vers la carte ; son texte, lui, laisse passer le toucher', () => {
  const regle = s => new RegExp(`\\.hud ${s} \\{[^}]*pointer-events: (\\w+)`).exec(STYLE)?.[1];
  assert.equal(regle('\\.bulle \\.fermer'), 'auto', 'la croix prend le clic : la toile ne le reçoit pas'); assert.equal(regle('\\.bulle'), 'none');
});

test('S1 § 3.3 point 8, proposition 19 : toucher une colonie couverte ouvre la feuille gisement, sans Appel, à toute échelle ; un gisement sans colonie donne l\'Appel, comme avant (décision 90 a)', () => {
  const GIS = [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }, { numero: 5, x: 63, y: 52, reste: 500, resteInitial: 500, rayon: 3 }];
  const TRONC = { numero: 7, t: 'tronc', cellules: segment(55, 52, 66, 52) };
  const colonie = { retenue: [null, [2, -1, 80, 90, -1, 4, 110, 95, 40]] };
  // (zoom 80 : la fenêtre 823 × 707 au palier large, une cellule sous 8 px, où la loupe de sélection s'ouvrait sur la colonie et le
  // Tronc : le premier toucher ne rendait rien de clair, le second posait un Appel, ressenti.md § 3, écart 2)
  for (const zoom of [30, 80]) for (const genre of ['souris', 'doigt']) {
    const monde = { gisements: GIS, structures: [TRONC], epingles: [], jetons: { libres: 2 } };
    const b = banc({ notions: [...ACTE_I, 'retenue'], zoom, monde: { ...monde, j3: colonie } });
    b.clic([63, 52], genre);
    assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero, b.etat().loupe], ['gisement', 5, null], `échelle ${b.camera.echelle.toFixed(1)}, ${genre}`);
    assert.deepEqual(b.soumis, [], 'aucun Appel posé');
    // (refondu, lot T2b-27, décisions 272 et 274 c : le Tronc tient le centre de la colonie, le jeu y refuserait l'Appel ; il part de la case libre la plus proche. Forme d'avant : y: 52, son centre, 82 f)
    assert.equal(b.ctl.bouton('appel'), true); assert.deepEqual(b.soumis, [{ type: 'appeler', x: 63, y: 51, typeAppel: 'gisement' }], '[Appel] de la feuille');
    const g = banc({ zoom, monde }); g.clic([63, 52], genre);
    assert.deepEqual(g.soumis, [{ type: 'appeler', x: 63, y: 52, typeAppel: 'gisement' }]); assert.equal(g.etat().feuille, null);
  }
});

test('153 (d) : une Morsure sans jeton libre demande quelle épingle remplacer ; choisie, elle se lève, et l\'aperçu de la Morsure s\'ouvre dès qu\'un jeton se libère ; [Confirmer] la soumet', () => {
  const plein = { jetons: { libres: 0 } };
  for (const demander of [b => b.glisser([64, 52], [76, 60]), b => { b.clic([78, 60]); assert.equal(b.etat().feuille?.genre, 'rivale'); assert.equal(b.ctl.bouton('morsure'), true); }]) {
    const b = banc({ monde: plein });
    demander(b);
    assert.deepEqual([b.soumis, b.lances], [[], []], 'aucune commande perdue, aucun aperçu à confirmer pour rien');
    const q = b.etat().question; assert.equal(q?.type, 'mordre'); assert.equal(q.cible, 2);
    assert.equal(b.ctl.bouton('remplacer', 5), true);
    assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 5 }]); assert.equal(b.etat().question, null);
    assert.match(b.ligne() ?? '', /jeton|Appel/, 'l\'attente du jeton est dite');
    b.trame(plein); assert.deepEqual(b.lances, []);
    b.trame({ jetons: { libres: 1 }, epingles: [EPINGLES[0]] });
    assert.equal(b.lances.length, 1); assert.deepEqual([b.lances[0].type, b.lances[0].cible, b.lances[0].x, b.lances[0].y], ['mordre', 2, q.x, q.y]);
    assert.equal(b.ctl.bouton('confirmer'), true); assert.equal(b.soumis.at(-1).type, 'mordre');
  }
  // sans épingle à lever (jetons tous verrouillés) : la cause et le remède en mots
  const v = banc({ monde: { ...plein, epingles: [] } });
  v.glisser([64, 52], [76, 60]); assert.equal(v.etat().question, null); assert.match(v.ligne() ?? '', /^Aucun Appel libre : /);
});

test('S1 § 3.2 et § 2.15, S1-02, 153 (d) : chaque refus du joueur est écrit à la trame qui suit, avec la cause et le remède ; celui d\'une rivale se tait', () => {
  const b = banc();
  b.ctl.bouton('pouls'); assert.equal(b.ctl.bouton('cran', 'cran', 4), true);
  b.refus(COMMANDES.regler, RAISONS.verrou);
  assert.match(b.ligne(), /^Réglage verrouillé/, 'le cran sous verrou, à l\'image qui suit');
  const p = banc(); p.clic([60, 40]); p.ctl.bouton('poussee'); p.ctl.bouton('confirmer');
  p.refus(COMMANDES.pousser, RAISONS.tresorVide, 3);
  assert.equal(p.ligne(), 'Trésor trop bas : il faut 5 S dans ce cœur pour pousser.');
  const m = banc(); m.glisser([64, 52], [76, 60]); m.ctl.bouton('confirmer'); m.refus(COMMANDES.mordre, RAISONS.aucunJeton);
  // (refondu à la tâche S1-2c2, décision 164 h : l'écran dit « Appel », plus « jeton » ; forme d'avant : « … son jeton revient en 1 pouls. »)
  assert.equal(m.ligne(), 'Aucun Appel libre : lève une épingle, son Appel revient en 6 s.');
  const s = banc({ monde: { j2: codeAzur(CORPS.length, AZUR.length, { merci: true }) } });
  s.clic([78, 60]); s.ctl.bouton('traiter'); s.ctl.bouton('devorer'); s.ctl.bouton('confirmer'); s.refus(COMMANDES.traiter, RAISONS.pasAMerci);
  assert.match(s.ligne(), /merci/); assert.match(s.ligne(), /cœur/, 'le remède : assiéger son cœur');
  const a = banc(); a.glisser([56, 52], SOL); a.refus(COMMANDES.appeler, RAISONS.horsDePortee);
  assert.equal(a.ligne(), 'Trop loin : pose d\'abord un Appel plus près.');
  // Éveil aussi (table du J1)
  const e = banc({ notions: null }); e.glisser([56, 52], SOL); e.refus(COMMANDES.appeler, RAISONS.horsDePortee);
  assert.equal(e.ligne(), 'Trop loin : pose d\'abord un Appel plus près.');
  // rien n'a été demandé : le refus vient d'une rivale
  const r = banc(); r.refus(COMMANDES.mordre, RAISONS.aucunJeton); assert.equal(r.ligne(), null);
  r.refus(COMMANDES.pousser, RAISONS.tresorVide, 9); assert.equal(r.ligne(), null);
});

test('153 (e) : l\'étiquette « Azur » et son anneau sont une cible ; une cellule d\'Azur sous le doigt passe avant ton propre corps', () => {
  for (const genre of ['souris', 'doigt']) {
    const b = banc(), q = b.ecran([78, 60]);
    b.ctl.etiquettes({ x: q.x, y: q.y, r: 20, repere: false, etiquette: { x: q.x + 60, y: q.y - 40, l: 50, h: 20, cachee: false } });
    const p = { x: q.x + 70, y: q.y - 44 }; b.p('bas', p, genre, 0); b.attendre(40); b.p('haut', p, genre, 0); b.attendre(40);
    assert.equal(b.etat().feuille?.genre, 'rivale', 'toucher le mot « Azur » choisit Azur'); assert.equal(b.etat().feuille.org, 2); assert.deepEqual(b.soumis, []);
    // Azur prise dans le corps : une cellule d'Azur au milieu d'un Tronc du joueur, au palier large
    const TRONC = { numero: 7, t: 'tronc', cellules: segment(55, 52, 66, 52) };
    const c = banc({ zoom: 80, monde: { structures: [TRONC], etrangers: [...AZUR, [61, 52, 2]] } });
    assert.ok(c.camera.echelle < 8, `palier large : ${c.camera.echelle}`);
    c.clic([61, 52], genre);
    assert.deepEqual([c.etat().loupe, c.etat().feuille?.genre], [null, 'rivale'], genre);
  }
});

test('S1-07 : chaque message de geste et chaque refus est dans le lexique, sans mot du code ni mot interdit', () => {
  const textes = T.tousLesTextesDeGeste();
  assert.ok(textes.length >= 20, `${textes.length} textes`);
  for (const t of textes) {
    const r = relever(t); assert.equal(r.length, 0, decrireManques(t, r));
    assert.doesNotMatch(t, /organisme|souche inconnue|jeton immobilisé|invalide|null|undefined|NaN/, t);
  }
});

test('S1-01 : l\'ordre dont l\'effet n\'arrive qu\'au tic suivant se voit à l\'image qui suit (l\'Appel, « d\'abord », lever), même en pause ; la trame du tic suivant l\'efface', () => {
  for (const notions of [null, ACTE_I]) {
    const b = banc({ notions });
    assert.deepEqual(b.etat().attendus, []);
    b.clic(SOL);
    assert.deepEqual(b.etat().attendus, [{ genre: 'appel', x: SOL[0], y: SOL[1] }]);
    b.trame(); assert.deepEqual(b.etat().attendus, [], 'la trame du tic suivant montre l\'épingle');
    b.touche('Tab'); b.touche('KeyF');
    assert.deepEqual(b.etat().attendus, [{ genre: 'dabord', x: 60, y: 40 }]);
    b.trame(); b.touche('Delete');
    assert.deepEqual(b.etat().attendus, [{ genre: 'lever', x: 60, y: 40 }]);
    // la même trame relue (en pause, le tic n\'avance pas) : l\'ordre reste montré
    b.ctl.trame(b.vue); assert.equal(b.etat().attendus.length, 1);
    b.trame(); assert.deepEqual(b.etat().attendus, []);
  }
});

test('S1 § 3.2, S1-01 : avec trois épingles, Maj et Tab va à la précédente, non à la suivante ; deux ordres donnés dans la même image se voient tous les deux', () => {
  const trois = { epingles: [...EPINGLES, { numero: 8, x: 66, y: 66, t0: 200 }] }, b = banc({ monde: trois });
  b.touche('Tab'); assert.equal(b.etat().epingle, 3);
  b.touche('Tab', { maj: true }); assert.equal(b.etat().epingle, 8, 'avant la première, la dernière');
  b.touche('Tab', { maj: true }); assert.equal(b.etat().epingle, 5);
  b.touche('KeyF'); b.touche('Tab'); b.touche('KeyF');
  assert.deepEqual(b.etat().attendus, [{ genre: 'dabord', x: 40, y: 60 }, { genre: 'dabord', x: 66, y: 66 }]);
});

// ---------------------------------------------------------------- corrections après la contre-épreuve (contre-s1-1d.md, m1, m2, m4 et m3)

// (refondu, décision 182 b, lot T2b-1a : une Poussée fait trois cellules au moins, 2,25 S ; là où le lieu ne demande qu'1 S, l'écran en dit 3. Forme d'avant : « 1 S »)
// (refondu, lot T3-6, décision 279 a et b : La moisson et Le dédale prennent le seuil de Premier contact, 5 S. Forme d'avant : « 3 S » dans ces deux lieux, l'essai se disait « 1 S à Carmin et au Dédale »)
test('contre-s1-1d m1 : le refus d\'une Poussée dit le seuil du lieu, celui de la règle (5 S partout)', () => {
  const dit = {};
  for (const nom of ['eveil', 'detour', 'contact', 'lampe', 'carmin', 'dedale']) {
    const lieu = lireLieu(nom), seuil = seuilPoussee(lieu);
    assert.equal(seuil, tresorMinPoussee({ etatJ2: { lieu } }, 1), nom);
    const b = banc(); b.clic([60, 40]); b.ctl.bouton('poussee'); b.ctl.bouton('confirmer'); b.refus(COMMANDES.pousser, RAISONS.tresorVide, 3);
    dit[nom] = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(1400, 966), notions: ACTE_I, seuilPoussee: seuil }).refus.texte;
    assert.equal(dit[nom], `Trésor trop bas : il faut ${Math.max(3, seuil)} S dans ce cœur pour pousser.`);
  }
  for (const nom of ['carmin', 'dedale', 'lampe']) assert.match(dit[nom], / 5 S /);
  // la page le passe au HUD
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /seuilPoussee: seuilPoussee\(lieu\)/);
});

// le tableau de bord : les trois réglages et TB_VERROU, la plus lointaine des trois fins (trame.js)
const REGLAGES = ['cran', 'curiosite', 'garde'];
const tableau = ({ cran = 1, curiosite = 1, garde = 0.6, verrou = -1 } = {}) => {
  const t = new Array(F.TB_LARGEUR).fill(0);
  t[F.TB_CRAN] = cran; t[F.TB_CURIOSITE] = curiosite; t[F.TB_PHI_COEUR] = garde; t[F.TB_VERROU] = verrou;
  return { j2: { ...J2, tableauBord: [t] } };
};
const rangee = (b, k) => panneauPouls(b.vue, ACTE_II, b.etat().reglages, b.etat().verrous).rangees[k], courant = (b, k = 0) => rangee(b, k).crans.find(c => c.courant);
const ACTE_II = [...ACTE_I, 'garde'];
const bancReglages = o => { const b = banc({ notions: ACTE_II, monde: tableau(o) }); b.ctl.bouton('pouls'); return b; };

test('contre-s1-1d m2 : en pause, un cran cliqué sous le verrou est refusé à l\'image même du clic, avec sa cause ; le cran tenu reste « en cours », rien n\'est soumis ; le verrou fini, le clic passe', () => {
  const b = bancReglages(); b.ctl.bouton('cran', 'cran', 2);
  assert.deepEqual(b.soumis, [{ type: 'regler', parametre: 'cran', valeur: 2 }]); assert.equal(b.ligne(), null);
  b.trame(tableau({ cran: 2, verrou: 602 }));   // tic 302 : la commande jouée, le verrou jusqu'au tic 602
  b.ctl.bouton('cran', 'cran', 4);
  assert.equal(b.soumis.length, 1, 'aucune commande que la règle refuserait');
  assert.match(b.ligne() ?? '', /^Réglage verrouillé/, 'le refus à la même trame');
  assert.deepEqual([courant(b).valeur, courant(b).effet], [2, 'verrouillé · 30 s']);
  // le refus s'efface comme les autres, et le verrou fini, le choix passe
  while (b.vue.tic < 600) b.trame(tableau({ cran: 2, verrou: 602 }));
  assert.equal(b.ligne(), null);
  b.trame(tableau({ cran: 2, verrou: 602 })); b.ctl.bouton('cran', 'cran', 4);
  assert.deepEqual(b.soumis.at(-1), { type: 'regler', parametre: 'cran', valeur: 4 }, 'au tic 601, la commande joue au tic 602, libre');
  assert.deepEqual([courant(b).valeur, courant(b).effet], [4, 'au prochain pouls']);
});

test('contre-s1-1d m2 : le verrou est celui du réglage changé : les autres rangées ne se disent pas verrouillées et se règlent (la trame ne porte que la fin la plus lointaine des trois)', () => {
  const b = bancReglages(); b.ctl.bouton('cran', 'cran', 2); b.trame(tableau({ cran: 2, verrou: 602 }));
  assert.deepEqual([0, 1, 2].map(k => rangee(b, k).verrou), ['verrouillé · 30 s', null, null]);
  assert.deepEqual([0, 1, 2].map(k => rangee(b, k).etat), ['Franc en cours · verrouillé · 30 s', 'Curiosité 1 en cours', 'Garde Moyenne en cours']);
  b.ctl.bouton('cran', 'curiosite', 2); assert.equal(b.soumis.length, 2); assert.equal(b.ligne(), null);
  for (let k = 0; k < 99; k++) b.trame(tableau({ cran: 2, curiosite: k < 98 ? 1 : 2, verrou: k < 98 ? 602 : 701 }));   // tic 401 : la Curiosité prise
  assert.deepEqual([0, 1, 2].map(k => rangee(b, k).verrou), ['verrouillé · 21 s', 'verrouillé · 30 s', null]);
  // un réglage changé sans clic d'ici (un automate, un journal rejoué) : sa colonne a changé
  b.trame(tableau({ cran: 2, curiosite: 2, garde: 0.8, verrou: 702 })); assert.equal(rangee(b, 2).verrou, 'verrouillé · 30 s');
  assert.equal(rangee(b, 0).verrou, 'verrouillé · 20 s');
});

test('contre-s1-1d m2 : un second choix du même réglage, avant que la trame ait pris le premier, est refusé tout de suite (la règle le refuserait) ; le même cran recliqué ne soumet rien et ne se plaint pas', () => {
  const b = bancReglages(); b.ctl.bouton('cran', 'cran', 2);
  assert.equal(b.ctl.bouton('cran', 'cran', 2), true); assert.equal(b.soumis.length, 1); assert.equal(b.ligne(), null);
  b.ctl.bouton('cran', 'cran', 4); assert.equal(b.soumis.length, 1); assert.match(b.ligne() ?? '', /^Réglage verrouillé/); assert.equal(courant(b).valeur, 2);
  b.ctl.bouton('cran', 'garde', 0.8); assert.equal(b.soumis.length, 2, 'un autre réglage, lui, passe');
});

test('contre-s1-1d m2 et m3 (Y8) : une partie reprise sous un verrou, ou un tic qui recule : on ne sait pas lequel est verrouillé ; le choix part à la règle, et son refus ramène le cran tenu', () => {
  for (const reprise of [true, false]) {
    const b = bancReglages({ cran: 2, verrou: reprise ? 500 : -1 });
    if (!reprise) { b.ctl.bouton('cran', 'garde', 0.8); b.trame(tableau({ cran: 2, garde: 0.8, verrou: 602 })); b.trame({ ...tableau({ cran: 2, verrou: 200 }), tic: 100 }); }
    const n = b.soumis.length, tic = b.vue.tic;
    b.ctl.bouton('cran', 'cran', 4); assert.equal(b.soumis.length, n + 1, `reprise ${reprise}`);
    assert.deepEqual([courant(b).valeur, courant(b).effet], [4, 'au prochain pouls']);
    b.trame({ ...tableau({ cran: 2, verrou: reprise ? 500 : 200 }), tic: tic + 1, evenements: [{ type: 'refus', a1: COMMANDES.regler, a2: RAISONS.verrou, a3: 0 }] });
    assert.equal(courant(b).valeur, 2, 'le refus ramène le cran tenu'); assert.match(b.ligne() ?? '', /^Réglage verrouillé/);
    assert.match(courant(b).effet, /^verrouillé/);
  }
});

test('contre-s1-1d m2 : au Dédale joué, le verrou que l\'écran suit pour chaque réglage est celui de la logique, à chaque tic', () => {
  const P = creerPartie(lireLieu('dedale'), { graine: 1 }), lecteur = creerLecteur(), ctl = creerControle({ camera: creerCamera({ largeur: 124, hauteur: 124 }), notions: ACTE_II, soumettre: c => soumettreJoueur(P, c) });
  const choix = { 5: ['cran', 2], 90: ['garde', 0.8], 91: ['curiosite', 2], 200: ['cran', 4], 306: ['cran', 1], 700: ['garde', 0.45] };
  let ouverts = 0;
  for (let k = 0; k < 760; k++) {
    if (avancerPartie(P, 1) === 0) break;
    const p = prendreTrame(P); ctl.trame(lecteur.lire(p.buffer));
    if (k === 0) ctl.bouton('pouls');
    const V = mondeDe(P).organismes[1].etat.verrous, tic = mondeDe(P).tic;
    for (const r of REGLAGES) {
      const libre = Math.max(0, V[r] - tic), dit = Math.max(0, ctl.etat().verrous[r] - tic);
      assert.ok(Math.abs(libre - dit) <= 1, `tic ${tic}, ${r} : ${V[r]} à la logique, ${ctl.etat().verrous[r]} à l'écran`); if (dit > 1) ouverts++;
    }
    if (choix[k]) ctl.bouton('cran', ...choix[k]);
    rendreTrame(P, p.buffer);
  }
  assert.ok(ouverts > 900, `${ouverts}`);
});

const due = o => { const b = banc({ monde: { jetons: { libres: 0 } }, ...o }); b.glisser([64, 52], [76, 60]); b.ctl.bouton('remplacer', 5); return b; };
const PLEIN = { jetons: { libres: 0 } }, LIBRE = { jetons: { libres: 1 }, epingles: [EPINGLES[0]] };

test('contre-s1-1d m4 : une Morsure due s\'abandonne, et le dit, quand le joueur ouvre autre chose ; l\'aperçu ne s\'ouvre pas plus tard à la fermeture', () => {
  for (const ouvrir of [b => b.ctl.bouton('pouls'), b => b.ctl.bouton('bilan'), b => b.clic([60, 40])]) {
    const b = due(); ouvrir(b); assert.ok(b.etat().feuille, 'une feuille ouverte');
    b.trame(PLEIN); assert.equal(b.ligne(), 'Morsure annulée : autre chose s\'est ouvert. Touche la rivale pour recommencer.');
    b.ctl.bouton('fermer'); for (let k = 0; k < 5; k++) b.trame(LIBRE);
    assert.deepEqual(b.lances, [], 'aucun aperçu surprise');
  }
});

test('contre-s1-1d m4 : sans jeton libéré au bout de 2 pouls, elle s\'abandonne et dit pourquoi ; d\'ici là son message reste écrit, même après un zoom ou la pause', () => {
  const b = due(); assert.match(b.ligne() ?? '', /^Épingle levée/);
  b.trame(PLEIN); b.ctl.bouton('plus'); assert.match(b.ligne() ?? '', /^Épingle levée/, 'après un zoom');
  b.ctl.bouton('pause'); assert.match(b.ligne() ?? '', /^Épingle levée/, 'en pause'); b.ctl.bouton('pause');
  for (let k = 0; k < 118; k++) b.trame(PLEIN);
  assert.match(b.ligne() ?? '', /^Épingle levée/, 'à 119 tics');
  b.trame(PLEIN); b.trame(PLEIN); assert.match(b.ligne() ?? '', /^Aucun Appel libre/, 'la cause et le remède');
  b.trame(LIBRE); assert.deepEqual(b.lances, []);
});

test('contre-s1-1d m3 (Y18) et m4 : Échap lâche une Morsure due ; un tic qui recule aussi', () => {
  const b = due(); b.trame(PLEIN); assert.equal(b.touche('Escape'), true);
  assert.equal(b.ligne(), null); b.trame(LIBRE); assert.deepEqual(b.lances, []);
  const c = due(); c.trame({ ...PLEIN, tic: 5 }); assert.equal(c.ligne(), null); c.trame({ ...LIBRE, tic: 6 }); assert.deepEqual(c.lances, []);
  // témoin : sans rien de cela, elle s'ouvre
  const d = due(); d.trame(PLEIN); d.trame(LIBRE); assert.equal(d.lances.length, 1);
});
