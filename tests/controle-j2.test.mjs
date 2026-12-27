// J2-56 Table état × geste (cahier du jalon 2, § 6.1 et § 6.2 ; lot I, tâche I1) : sur des suites d'entrées enregistrées,
// chaque case de la table du § 6.2 rend la commande, l'état ou le refus écrit, et chaque règle du § 6.1 tient : la Lame,
// le glisser droit, la Morsure au relâcher, le fantôme en attente, la pioche. Le contrôle ne lit que la trame (fabriquée
// ici, avec une rivale, Azur, organisme 2) et la caméra. Avec `notions`, le contrôle suit la table du J2 ; sans, celle du J1
// (tests/controle.test.mjs, inchangé).
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import * as CONTROLE from '../src/interface/controle.js';
import { SCALAIRES } from '../src/logique/parametres.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur, coderStructure, coderEtat, TYPES_STRUCTURE, VIDE } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const TOUTES = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'garde'];
const TRONC = { numero: 7, t: 'tronc', cellules: segment(55, 52, 64, 52) };   // sans la cellule du cœur : [Rétracter] permis
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(64, 50, 66, 50), ...segment(64, 54, 66, 54), [66, 51], [66, 53]];
// Azur : deux rangées de x 70 à 82, y 60 et 61 ; son pont, puce en (75, 60), normale (0, 1)
const AZUR = [...segment(70, 60, 82, 60), ...segment(70, 61, 82, 61)].map(([x, y]) => [x, y, 2]);
const PIOCHE_FERMEE = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, -1, -1];
const PIOCHE_OUVERTE = [1, 4, 0, 1, 0, 1, 2, 0, 2, 0, 0, 3, 1, 0, -1, 0, 0, -1, -1, -1];
const j2 = (o = {}) => ({
  souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0], [2, 2, 54, 0, 0, -1, o.merci ? 9 : 1, AZUR.length, 5000, 2000]],
  structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 75, 60, coderEtat(false, 6), 0, 1000, 0, 5]],
  mercisCicatrices: o.merci ? [[2, 0, 480, 1]] : [[VIDE, 0, 0, 0]],
  pioche: [o.pioche ? PIOCHE_OUVERTE : PIOCHE_FERMEE],
});
const MONDE = { corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, structures: [TRONC], tic: 300 };

function banc({ monde = {}, j2o = {}, notions = TOUTES, solidite = 2 } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, 823, 707);
  poserBoite(camera, { cx: 60, cy: 55, rayon: 30 });
  const soumis = [], reglages = [], lances = [], annules = [], confirmes = [], cartes = [];
  const ctl = creerControle({
    camera, notions, solidite, soumettre: c => soumis.push(c), regler: v => reglages.push(v),
    lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1), confirmerFantome: c => confirmes.push(c),
    choisirCarte: o => cartes.push(o),
  });
  const lecteur = creerLecteur();
  let t = 1000, tampon = null;
  const b = {
    ctl, camera, soumis, reglages, lances, annules, confirmes, cartes,
    trame(o = {}, jo = j2o) { tampon = trameEveil({ ...MONDE, ...monde, ...o, j2: j2(jo) }, tampon ?? undefined); ctl.trame(lecteur.lire(tampon)); return b; },
    ecran: (x, y) => versEcran(camera, x + 0.5, y + 0.5),
    p: (phase, p, genre = 'doigt', bouton = 0) => ctl.gestes.pointeur({ phase, id: 1, x: p.x, y: p.y, t, genre, bouton }),
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); },
    toucher(p) { b.p('bas', p); b.attendre(50); b.p('haut', p); b.attendre(50); },
    glisser(a, c, genre = 'doigt', bouton = 0) {
      b.p('bas', a, genre, bouton);
      for (let k = 1; k <= 5; k++) { b.attendre(30); b.p('bouge', { x: a.x + (c.x - a.x) * k / 5, y: a.y + (c.y - a.y) * k / 5 }, genre, genre === 'souris' ? bouton : 0); }
      b.p('haut', c, genre, bouton); b.attendre(20);
    },
    touche(code) { ctl.gestes.touche({ phase: 'bas', code, t, repete: false }); ctl.gestes.touche({ phase: 'haut', code, t, repete: false }); },
    etat: () => ctl.etat(),
  };
  return b.trame();
}

// (refondu au lot T3-2, décision 242 b : [Rétracter] part avec la cellule touchée, pour ne rendre que son côté du cœur. Forme d'avant : { type: 'rendre', structure: 7 })
const RENDRE = { type: 'rendre', structure: 7, x: 58, y: 52 };
// Les états de départ de la table, chacun ouvert par ses propres gestes.
const ouvrir = {
  rien: b => b,
  feuille: b => { b.toucher(b.ecran(60, 40)); assert.equal(b.etat().feuille?.genre, 'epingle'); return b; },
  lame: b => { assert.ok(b.ctl.bouton('lame')); assert.equal(b.etat().lame, true); return b; },
  fantome: b => {
    b.toucher(b.ecran(58, 52)); assert.equal(b.etat().feuille?.genre, 'structure');
    assert.ok(b.ctl.bouton('retracter')); assert.deepEqual(b.etat().fantome, RENDRE);
    b.lances.length = 0; return b;
  },
  pioche: b => { b.trame({}, { pioche: true }); assert.ok(b.etat().pioche); return b; },
};
const ETATS = Object.keys(ouvrir);
const sans = (b, etat) => {   // l'état de départ n'est plus là
  const e = b.etat();
  if (etat === 'feuille') assert.equal(e.feuille, null, 'feuille fermée');
  if (etat === 'lame') assert.equal(e.lame, false, 'Lame désarmée');
  if (etat === 'fantome') { assert.equal(e.fantome, null, 'fantôme annulé'); assert.equal(b.annules.length, 1, 'annulerFantome appelé'); }
};
// (refondu, décision 155 g, D6 : la Lame n'ouvre son aperçu chez une rivale que si un bout est à 2 cellules de ton corps, dans ton
// territoire ou dans le couloir d'une Morsure ; forme d'avant de ces essais : « banc() », sans cellule du joueur près d'Azur)
const PRES = { monde: { corps: [...CORPS, [78, 57], [81, 57]] } };
const SOL = [80, 40], CELLULE_AZUR = [72, 60], CORPS_DEPART = [55, 52];

test('J2-56 : glisser depuis le corps — Appel ou Morsure ; ferme la feuille ; coupe Lame armée ; annule le fantôme ; rien en pioche', () => {
  let b = banc();
  b.glisser(b.ecran(...CORPS_DEPART), b.ecran(...SOL));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 80, y: 40, typeAppel: 'etendue' }]);
  // relâché sur une cellule étrangère : Morsure, par son fantôme (§ 6.1 : « le ruban écrit Morsure »)
  b = banc();
  b.p('bas', b.ecran(...CORPS_DEPART)); b.attendre(30); b.p('bouge', b.ecran(70, 58)); b.attendre(30); b.p('bouge', b.ecran(...CELLULE_AZUR));
  assert.equal(b.etat().ruban?.genre, 'morsure', 'le ruban dit Morsure au-dessus d\'Azur');
  b.p('haut', b.ecran(...CELLULE_AZUR));
  assert.deepEqual(b.soumis, []);
  assert.deepEqual(b.lances, [{ type: 'mordre', cible: 2, x: 72, y: 60 }]);
  assert.deepEqual(b.etat().fantome, { type: 'mordre', cible: 2, x: 72, y: 60 });
  // sans la notion morsure, le même glisser n'est pas une Morsure
  b = banc({ notions: ['appel', 'coupe'] });
  b.glisser(b.ecran(...CORPS_DEPART), b.ecran(...CELLULE_AZUR));
  assert.deepEqual(b.lances, []);
  // sans jeton libre : la question
  b = banc({ monde: { jetons: { libres: 0 } } });
  b.glisser(b.ecran(...CORPS_DEPART), b.ecran(...SOL));
  assert.deepEqual([b.soumis, b.etat().question], [[], { x: 80, y: 40, typeAppel: 'etendue' }]);
  // feuille : ferme, et pose l'Appel. Refondu (décision 155 b, D1) ; ancienne forme : « ferme, sans commande »,
  //   … sans(b, 'feuille'); assert.deepEqual(b.soumis, []);
  const APPEL_SOL = [{ type: 'appeler', x: 80, y: 40, typeAppel: 'etendue' }];
  b = ouvrir.feuille(banc());
  b.glisser(b.ecran(...CORPS_DEPART), b.ecran(...SOL)); sans(b, 'feuille'); assert.deepEqual(b.soumis, APPEL_SOL);
  // Lame armée : la coupe, segment du glisser, par son fantôme ; le trait ne croise que toi : ta coupe (décision 236 a ; forme d'avant : « la première cellule croisée est la tienne »)
  b = ouvrir.lame(banc());
  b.glisser(b.ecran(58, 51), b.ecran(58, 56));
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 58, y0: 51, x1: 58, y1: 56 }]); sans(b, 'lame'); assert.deepEqual(b.soumis, []);
  // fantôme en attente : annule, et pose l'Appel. Refondu (décision 155 b) ; ancienne forme : … assert.deepEqual(b.soumis, []);
  b = ouvrir.fantome(banc());
  b.glisser(b.ecran(...CORPS_DEPART), b.ecran(...SOL)); sans(b, 'fantome'); assert.deepEqual(b.soumis, APPEL_SOL);
  // pioche ouverte : rien
  b = ouvrir.pioche(banc());
  b.glisser(b.ecran(...CORPS_DEPART), b.ecran(...SOL)); assert.deepEqual([b.soumis, b.lances], [[], []]);
});

test('J2-56 : glisser depuis le vide — vue ; ferme la feuille ; Lame : coupe si le segment croise une veine, sinon reste armée ; annule ; défile', () => {
  let b = banc(); const cx = b.camera.cx;
  b.glisser(b.ecran(85, 70), b.ecran(70, 70));
  assert.ok(b.camera.cx > cx + 5, 'la vue a glissé'); assert.deepEqual(b.soumis, []);
  b = ouvrir.feuille(banc()); const cx2 = b.camera.cx;
  // (refondu, T2b-17 : un joueur au doigt glissait la vue, une feuille ouverte, et la vue ne bougeait pas. Forme d'avant : « assert.equal(b.camera.cx, cx2, 'le glisser ne fait que fermer') »)
  b.glisser(b.ecran(85, 70), b.ecran(70, 70)); sans(b, 'feuille'); assert.ok(b.camera.cx > cx2 + 5, 'elle se ferme, et la vue glisse'); assert.deepEqual(b.soumis, []);
  // Lame armée, en travers d'Azur depuis le vide : coupe étrangère sur Azur (décision 236 a : le trait la croise ; forme d'avant : « la première cellule vivante croisée est à elle »)
  b = ouvrir.lame(banc(PRES));
  b.glisser(b.ecran(76, 57), b.ecran(76, 64));
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 76, y0: 57, x1: 76, y1: 64, cible: 2 }]); sans(b, 'lame');
  // Lame armée, sans veine sous le segment : ni fantôme ni vue qui glisse, et la Lame reste armée (refondu, décision 157 k, défaut N9 :
  // un second joueur neuf, son trait refusé sans un mot, posait un Appel au trait suivant ; forme d'avant : « désarme »)
  b = ouvrir.lame(banc()); const cx3 = b.camera.cx;
  b.glisser(b.ecran(85, 30), b.ecran(85, 40));
  assert.deepEqual(b.lances, []); assert.equal(b.etat().lame, true, 'la Lame reste armée'); assert.equal(b.camera.cx, cx3);
  b = ouvrir.fantome(banc());
  b.glisser(b.ecran(85, 70), b.ecran(70, 70)); sans(b, 'fantome');
  // pioche : défile les cartes, la vue ne bouge pas
  b = ouvrir.pioche(banc()); const cx4 = b.camera.cx, cy4 = b.camera.cy;
  b.glisser(b.ecran(85, 70), b.ecran(85, 60));
  assert.ok(b.etat().pioche.defilement !== 0, 'les cartes défilent'); assert.deepEqual([b.camera.cx, b.camera.cy], [cx4, cy4]);
});

test('J2-56 : glisser droit (souris) — coupe et fantôme ; ferme la feuille puis coupe ; Lame : coupe et désarme ; annule ; rien', () => {
  const droit = (b, a, c) => b.glisser(b.ecran(...a), b.ecran(...c), 'souris', 2);
  let b = banc(PRES); const cx = b.camera.cx, cy = b.camera.cy;
  droit(b, [76, 57], [76, 64]);
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 76, y0: 57, x1: 76, y1: 64, cible: 2 }]);
  assert.deepEqual([b.camera.cx, b.camera.cy], [cx, cy], 'le glisser droit ne bouge jamais la vue');
  b = ouvrir.feuille(banc());
  droit(b, [58, 49], [58, 56]); sans(b, 'feuille'); assert.deepEqual(b.lances, [{ type: 'couper', x0: 58, y0: 49, x1: 58, y1: 56 }]);
  b = ouvrir.lame(banc(PRES));
  droit(b, [76, 57], [76, 64]); sans(b, 'lame'); assert.equal(b.lances.length, 1);
  // refondu (décision 155 b) : la coupe tracée remplace l'aperçu ; ancienne forme : sans(b, 'fantome'); assert.deepEqual(b.lances, []);
  b = ouvrir.fantome(banc(PRES));
  droit(b, [76, 57], [76, 64]); assert.equal(b.annules.length, 1, 'l\'aperçu d\'avant annulé'); assert.deepEqual(b.soumis, []);
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 76, y0: 57, x1: 76, y1: 64, cible: 2 }]); assert.deepEqual(b.etat().fantome, b.lances[0]);
  b = ouvrir.pioche(banc());
  droit(b, [76, 57], [76, 64]); assert.deepEqual(b.lances, []);
  // le bouton du milieu bouge la vue ; sans la notion coupe (Éveil), le glisser droit reste la vue du J1
  b = banc(); const c0 = b.camera.cx;
  b.glisser(b.ecran(85, 70), b.ecran(70, 70), 'souris', 1); assert.ok(b.camera.cx > c0 + 5); assert.deepEqual(b.lances, []);
  b = banc({ notions: ['appel'] }); const c1 = b.camera.cx;
  droit(b, [85, 70], [70, 70]); assert.ok(b.camera.cx > c1 + 5); assert.deepEqual(b.lances, []);
});

test('J2-56 : toucher le sol ou une tache — Appel ; ferme ; désarme ; annule ; rien', () => {
  let b = banc();
  b.toucher(b.ecran(...SOL)); assert.deepEqual(b.soumis, [{ type: 'appeler', x: 80, y: 40, typeAppel: 'etendue' }]);
  for (const etat of ['feuille', 'lame', 'fantome', 'pioche']) {
    b = ouvrir[etat](banc());
    b.toucher(b.ecran(...SOL)); sans(b, etat);
    assert.deepEqual(b.soumis, [], etat); assert.deepEqual(b.lances, [], etat);
  }
});

test('J2-56 : toucher une épingle — sa feuille ; ferme ; désarme ; annule ; rien', () => {
  let b = banc();
  b.toucher(b.ecran(60, 40)); assert.equal(b.etat().feuille.genre, 'epingle');
  for (const etat of ['feuille', 'lame', 'fantome', 'pioche']) {
    b = ouvrir[etat](banc());
    b.toucher(b.ecran(60, 40)); sans(b, etat);
    if (etat !== 'feuille') assert.equal(b.etat().feuille, null, `${etat} : aucune feuille ne s'ouvre`);
  }
});

test('J2-56 : toucher une structure, un cœur, une cellule ou une structure d\'une rivale — sa feuille ; ferme ; désarme ; annule ; rien', () => {
  let b = banc();
  b.toucher(b.ecran(58, 52)); assert.deepEqual([b.etat().feuille.genre, b.etat().feuille.numero], ['structure', 7]);
  b = banc(); b.toucher(b.ecran(80, 61));
  assert.deepEqual([b.etat().feuille.genre, b.etat().feuille.org], ['rivale', 2], 'une cellule d\'Azur : la feuille de la rivale');
  // (refondu, décision 163 a : un toucher sur la peau d'Azur ouvre sa feuille, ses structures sont dans les puces ; ancienne forme : la
  // feuille ['structureAutre', 2, 9] dès le toucher)
  b = banc(); b.toucher(b.ecran(75, 60)); assert.deepEqual([b.etat().feuille.genre, b.etat().feuille.org], ['rivale', 2]);
  const pont = b.etat().feuille.puces.findIndex(q => q.genre === 'structureAutre'); assert.ok(b.ctl.bouton('puce', pont));
  assert.deepEqual([b.etat().feuille.genre, b.etat().feuille.org, b.etat().feuille.numero], ['structureAutre', 2, 9], 'le pont d\'Azur');
  for (const etat of ['feuille', 'lame', 'fantome', 'pioche']) {
    b = ouvrir[etat](banc());
    b.toucher(b.ecran(80, 61)); sans(b, etat);
    if (etat !== 'feuille') assert.equal(b.etat().feuille, null, etat);
  }
});

test('J2-56 : boutons de la feuille — chaque acte à fantôme met en pause ; [Confirmer] soumet et reprend', () => {
  // [Rétracter] sur ta structure
  let b = banc();
  b.toucher(b.ecran(58, 52)); assert.ok(b.ctl.bouton('retracter'));
  assert.deepEqual(b.lances, [RENDRE]);
  assert.ok(b.ctl.bouton('confirmer'));
  assert.deepEqual(b.soumis, [RENDRE]); assert.deepEqual(b.confirmes, [RENDRE]);
  assert.equal(b.etat().fantome, null); assert.equal(b.etat().feuille, null, 'reprend l\'état d\'avant la pause');
  // [Trancher] sur ta structure : le segment perpendiculaire au squelette à la puce, de puce − 2·n à puce + 2·n
  b = banc(); b.toucher(b.ecran(58, 52)); assert.ok(b.ctl.bouton('trancher'));
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 59, y0: 50, x1: 59, y1: 54 }]);
  // [Trancher] sur le pont d'Azur : normale (0, 1), cible 2 (refondu, décision 155 d : le bouton lit le refus de la commande, un
  // bout de la coupe doit être chez toi ; ancienne forme : « b = banc(); … », sans cellule du joueur près du pont)
  b = banc({ monde: { corps: [...CORPS, [75, 57]] } }); b.toucher(b.ecran(75, 60));
  assert.ok(b.ctl.bouton('puce', b.etat().feuille.puces.findIndex(q => q.genre === 'structureAutre')));   // (refondu, décision 163 a ; ancienne forme : sans cette puce)
  assert.ok(b.ctl.bouton('trancher'));
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 75, y0: 58, x1: 75, y1: 62, cible: 2 }]);
  // [Poussée ici] et [Lever] sur ton épingle
  // (refondu, décision 155 d : un trésor qui paie la Poussée ; ancienne forme : « b = banc(); … », trésor vide)
  b = banc({ monde: { coeurs: [{ x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }] } }); b.toucher(b.ecran(60, 40)); assert.ok(b.ctl.bouton('poussee'));
  assert.deepEqual(b.lances, [{ type: 'pousser', epingle: 3 }]);
  // [Morsure] sur une cellule d'Azur
  b = banc(); b.toucher(b.ecran(80, 61)); assert.ok(b.ctl.bouton('morsure'));
  assert.deepEqual(b.lances, [{ type: 'mordre', cible: 2, x: 80, y: 61 }]);
  // [Traiter] : seulement quand son cœur est à merci de toi ; il ouvre la feuille Traiter, puis l'acte et son fantôme
  b = banc(); b.toucher(b.ecran(80, 61)); assert.equal(b.ctl.bouton('traiter'), false, 'pas à merci : aucun bouton');
  b = banc({ j2o: { merci: true } }); b.toucher(b.ecran(80, 61)); assert.ok(b.ctl.bouton('traiter'));
  assert.deepEqual([b.etat().feuille.genre, b.etat().feuille.org], ['traiter', 2]);
  assert.ok(b.ctl.bouton('devorer')); assert.deepEqual(b.lances, [{ type: 'traiter', cible: 2, acte: 'devorer' }]);
  assert.ok(b.ctl.bouton('confirmer')); assert.deepEqual(b.soumis, [{ type: 'traiter', cible: 2, acte: 'devorer' }]);
  // un bouton d'une notion fermée n'agit pas (il est absent de l'écran)
  b = banc({ notions: ['appel', 'coupe'] }); b.toucher(b.ecran(58, 52));
  assert.equal(b.ctl.bouton('retracter'), false); assert.deepEqual(b.lances, []);
  // [Confirmer] sans fantôme en attente : rien
  assert.equal(banc().ctl.bouton('confirmer'), false);
});

test('J2-56 : la feuille Traiter s\'ouvre seule, jeu en pause, à coeurAMerci quand l\'attaquante est le joueur', () => {
  const b = banc({ j2o: { merci: true } });
  b.trame({ evenements: [{ type: 'coeurAMerci', a1: 0, a2: 2, a3: 1 }] }, { merci: true });
  assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.org], ['traiter', 2]);
  assert.equal(b.etat().pause, true); assert.deepEqual(b.reglages, [0]);
  // une merci posée par une autre souche n'ouvre rien
  const c = banc();
  c.trame({ evenements: [{ type: 'coeurAMerci', a1: 0, a2: 1, a3: 2 }] });
  assert.equal(c.etat().feuille, null);
});

test('J2-56 : Lame — arme ; ferme la feuille et arme ; désarme ; annule ; rien. Échap désarme', () => {
  let b = banc();
  assert.ok(b.ctl.bouton('lame')); assert.equal(b.etat().lame, true);
  b = ouvrir.feuille(banc()); b.ctl.bouton('lame'); sans(b, 'feuille'); assert.equal(b.etat().lame, true);
  b = ouvrir.lame(banc()); b.ctl.bouton('lame'); sans(b, 'lame');
  b = ouvrir.fantome(banc()); b.ctl.bouton('lame'); sans(b, 'fantome'); assert.equal(b.etat().lame, false);
  b = ouvrir.pioche(banc()); assert.equal(b.ctl.bouton('lame'), false); assert.equal(b.etat().lame, false);
  // touche L : arme ; Échap : désarme
  b = banc(); b.touche('KeyL'); assert.equal(b.etat().lame, true); b.touche('Escape'); assert.equal(b.etat().lame, false);
  // sans la notion coupe, la Lame est absente
  assert.equal(banc({ notions: ['appel'] }).ctl.bouton('lame'), false);
});

test('J2-56 : Pouls — ouvre le panneau ; ferme la feuille et l\'ouvre ; désarme et l\'ouvre ; annule ; rien. Un cran règle', () => {
  let b = banc();
  assert.ok(b.ctl.bouton('pouls')); assert.equal(b.etat().feuille.genre, 'pouls');
  assert.ok(b.ctl.bouton('cran', 'cran', 2)); assert.deepEqual(b.soumis, [{ type: 'regler', parametre: 'cran', valeur: 2 }]);
  assert.ok(b.ctl.bouton('cran', 'garde', 0.8)); assert.deepEqual(b.soumis[1], { type: 'regler', parametre: 'garde', valeur: 0.8 });
  assert.equal(b.ctl.bouton('cran', 'cran', 3), false, 'une valeur hors de la rangée');
  b = ouvrir.feuille(banc()); b.ctl.bouton('pouls'); assert.equal(b.etat().feuille.genre, 'pouls');
  b = ouvrir.lame(banc()); b.ctl.bouton('pouls'); sans(b, 'lame'); assert.equal(b.etat().feuille.genre, 'pouls');
  b = ouvrir.fantome(banc()); b.ctl.bouton('pouls'); sans(b, 'fantome'); assert.equal(b.etat().feuille, null);
  b = ouvrir.pioche(banc()); assert.equal(b.ctl.bouton('pouls'), false);
  // P ouvre et ferme le panneau ; sans réglage ouvert (Éveil), le bouton est absent ; une rangée fermée ne règle pas
  b = banc(); b.touche('KeyP'); assert.equal(b.etat().feuille?.genre, 'pouls'); b.touche('KeyP'); assert.equal(b.etat().feuille, null);
  assert.equal(banc({ notions: ['appel'] }).ctl.bouton('pouls'), false);
  b = banc({ notions: ['appel', 'cran'] }); b.ctl.bouton('pouls');
  assert.equal(b.ctl.bouton('cran', 'curiosite', 1), false, 'la rangée Curiosité est fermée au Détour');
});

test('J2-56 : pioche — toucher une carte l\'ouvre en grand, [Prendre] la choisit ; hors pioche, rien', () => {
  let b = ouvrir.pioche(banc());
  assert.ok(b.ctl.bouton('carte', 2)); assert.deepEqual(b.cartes, [{ focus: 2 }]); assert.equal(b.etat().pioche.focus, 2);
  assert.ok(b.ctl.bouton('prendre')); assert.deepEqual(b.soumis, [{ type: 'pioche', carte: 2 }]);
  assert.equal(b.ctl.bouton('carte', 7), false, 'pas de carte 7');
  b = banc(); assert.equal(b.ctl.bouton('carte', 0), false); assert.equal(b.ctl.bouton('prendre'), false);
  // [Prendre] sans carte ouverte en grand : rien
  b = ouvrir.pioche(banc()); assert.equal(b.ctl.bouton('prendre'), false);
});

test('décision 92 (d), § 5.6 : la carte touchée s\'ouvre en grand, toucher la planche bascule A et B, [Fermer] (ou Échap) la referme ; [Prendre] la choisit', () => {
  let b = ouvrir.pioche(banc());
  assert.deepEqual([b.etat().pioche.grande, b.etat().pioche.planche], [false, 'A'], 'à l\'ouverture : aucune carte en grand, planche A');
  assert.equal(b.ctl.bouton('fermer'), false, 'rien à fermer');
  assert.ok(b.ctl.bouton('carte', 1));
  assert.deepEqual([b.etat().pioche.focus, b.etat().pioche.grande], [1, true]);
  assert.ok(b.ctl.bouton('planche')); assert.equal(b.etat().pioche.planche, 'B');
  assert.ok(b.ctl.bouton('planche')); assert.equal(b.etat().pioche.planche, 'A');
  assert.ok(b.ctl.bouton('planche')); assert.ok(b.ctl.bouton('fermer'));
  assert.deepEqual([b.etat().pioche.focus, b.etat().pioche.grande, b.etat().pioche.planche], [1, false, 'B'], 'refermée : le focus et la planche restent');
  assert.equal(b.ctl.bouton('fermer'), false);
  assert.ok(b.ctl.bouton('carte', 3)); b.touche('Escape');
  assert.equal(b.etat().pioche.grande, false, 'Échap referme la carte en grand');
  assert.ok(b.ctl.bouton('prendre')); assert.deepEqual(b.soumis, [{ type: 'pioche', carte: 3 }]);
  assert.deepEqual(b.lances, [], 'aucune commande lancée');
  // hors pioche : la planche ne fait rien
  b = banc(); assert.equal(b.ctl.bouton('planche'), false);
});

test('J2-56 : + et − changent de palier, feuille, Lame et fantôme gardés ; rien en pioche', () => {
  for (const etat of ['rien', 'feuille', 'lame', 'fantome']) {
    const b = ouvrir[etat](banc()), avant = b.camera.palier, e0 = b.etat();
    assert.ok(b.ctl.bouton('plus'), etat);
    assert.equal(b.camera.palier, avant + 1, etat);
    const e = b.etat();
    assert.deepEqual([e.feuille?.genre ?? null, e.lame, e.fantome], [e0.feuille?.genre ?? null, e0.lame, e0.fantome], `${etat} gardé`);
  }
  const b = ouvrir.pioche(banc()), avant = b.camera.palier;
  assert.equal(b.ctl.bouton('plus'), false); assert.equal(b.camera.palier, avant);
});

test('J2-56 : Temps — pause et vitesses ; rien pendant le fantôme (il tient la pause) ni en pioche', () => {
  for (const etat of ['rien', 'feuille', 'lame']) {
    const b = ouvrir[etat](banc());
    assert.ok(b.ctl.bouton('pause'), etat); assert.ok(b.ctl.bouton('vitesse'), etat);
    assert.deepEqual(b.reglages, [0, 1], etat);
  }
  for (const etat of ['fantome', 'pioche']) {
    const b = ouvrir[etat](banc());
    assert.equal(b.ctl.bouton('pause'), false, etat); assert.equal(b.ctl.bouton('vitesse'), false, etat); assert.deepEqual(b.reglages, [], etat);
  }
});

test('J2-56 : Lentille — Flux, Solidité, aucune ; dans chaque état sauf la pioche', () => {
  const b = banc();
  const suite = [];
  // (refondu, T2b-11 : allumée, elle s'éteint au premier coup, et le coup d'après ouvre la suivante. Forme d'avant : chaque coup passait à la suivante, l'extinction après la dernière, [1, 2, 0, 1])
  for (let k = 0; k < 5; k++) { b.ctl.bouton('lentille'); suite.push(b.etat().lentille); }
  assert.deepEqual(suite, [1, 0, 2, 0, 1], 'Flux, éteinte, Solidité, éteinte, Flux');
  const sansSolidite = banc({ solidite: 0 });
  sansSolidite.ctl.bouton('lentille'); sansSolidite.ctl.bouton('lentille'); assert.equal(sansSolidite.etat().lentille, 0, 'Éveil : Flux, aucune');
  for (const etat of ['feuille', 'lame', 'fantome']) { const c = ouvrir[etat](banc()); assert.ok(c.ctl.bouton('lentille'), etat); assert.equal(c.etat().lentille, 1); }
  const p = ouvrir.pioche(banc()); assert.equal(p.ctl.bouton('lentille'), false); assert.equal(p.etat().lentille, 0);
});

test('J2-56 : rang des états — pioche, loupe, question, fantôme, Lame, feuille ; Échap ferme le plus haut', () => {
  // fantôme en attente puis Lame : le fantôme passe avant (un toucher annule le fantôme, la Lame n'est pas armée par-dessus)
  const b = ouvrir.fantome(banc());
  b.touche('Escape'); sans(b, 'fantome');
  // Lame armée avec la feuille Pouls fermée : Échap désarme la Lame
  const c = ouvrir.lame(banc()); c.touche('Escape'); sans(c, 'lame');
  // la pioche ouverte passe avant tout : Échap ne ferme rien d'elle, et la Lame ne s'arme pas
  const d = ouvrir.pioche(banc()); d.touche('Escape'); assert.ok(d.etat().pioche); assert.equal(d.ctl.bouton('lame'), false);
  // la pause ne change que la date d'effet : Appel et acte à fantôme permis en pause
  const e = banc(); e.ctl.bouton('pause'); e.toucher(e.ecran(...SOL)); assert.equal(e.soumis.length, 1);
  e.toucher(e.ecran(58, 52)); assert.ok(e.ctl.bouton('retracter')); assert.equal(e.lances.length, 1);
});

// ---------------------------------------------------------------- décision 90 (a) et (b), § 0.25 du cahier

// Un gisement révélé sous le Tronc (empreinte y 52, x 55 à 64 ; sa puce en (59, 52)), loin de sa puce : (63, 52), rayon 2.
const GIS_CORPS = [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }, { numero: 5, x: 63, y: 52, reste: 500, resteInitial: 500 }];

test('décision 90 (a) : un toucher sur une cellule de son corps qui porte un gisement donne l\'Appel « gisement » ; hors des gisements, la feuille du corps', () => {
  // sur le corps (le Tronc), sur le gisement, loin de la puce : l'Appel, aucune feuille
  let b = banc({ monde: { gisements: GIS_CORPS } });
  b.toucher(b.ecran(63, 52));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 63, y: 52, typeAppel: 'gisement' }]);
  assert.equal(b.etat().feuille, null, 'aucune feuille ne s\'ouvre');
  // sans jeton libre : la question (rien n'est remplacé en silence)
  b = banc({ monde: { gisements: GIS_CORPS, jetons: { libres: 0 } } });
  b.toucher(b.ecran(63, 52));
  assert.deepEqual(b.soumis, []); assert.deepEqual(b.etat().question, { x: 63, y: 52, typeAppel: 'gisement' });
  // sur le corps hors des gisements : la feuille du corps (la structure), comme avant
  b = banc({ monde: { gisements: GIS_CORPS } });
  b.toucher(b.ecran(57, 52));
  assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero], ['structure', 7]); assert.deepEqual(b.soumis, []);
  // un autre candidat sous le doigt passe avant : une épingle ; refondu (décision 91 a, J2-60 i : la puce de la structure du
  // corps ne passe plus avant l'Appel sur un gisement) ; ancienne forme :
  //   b = banc({ monde: { gisements: [GIS_CORPS[0], { numero: 5, x: 59, y: 52, reste: 500, resteInitial: 500 }] } });
  //   b.toucher(b.ecran(59, 52));
  //   assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero], ['structure', 7], 'la puce sous le doigt'); assert.deepEqual(b.soumis, []);
  b = banc({ monde: { gisements: [GIS_CORPS[0], { numero: 5, x: 59, y: 52, reste: 500, resteInitial: 500 }] } });
  b.toucher(b.ecran(59, 52));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 59, y: 52, typeAppel: 'gisement' }], 'la puce du corps sur un gisement : l\'Appel'); assert.equal(b.etat().feuille, null);
  b = banc({ monde: { gisements: GIS_CORPS, epingles: [{ numero: 4, x: 63, y: 52, t0: 100 }] } });
  b.toucher(b.ecran(63, 52));
  assert.equal(b.etat().feuille?.genre, 'epingle', 'l\'épingle sous le doigt'); assert.deepEqual(b.soumis, []);
  // le cœur (sur F0) garde sa feuille
  b = banc({ monde: { gisements: GIS_CORPS } });
  b.toucher(b.ecran(52, 52));
  assert.equal(b.etat().feuille?.genre, 'coeur'); assert.deepEqual(b.soumis, []);
  // le glisser vers un point du corps qui porte un gisement fait de même
  b = banc({ monde: { gisements: GIS_CORPS } });
  b.glisser(b.ecran(55, 52), b.ecran(63, 52));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 63, y: 52, typeAppel: 'gisement' }]);
  // états ouverts : le toucher ferme ou désarme, sans Appel (la table du § 6.2), sauf la feuille, qui se ferme et pose l'Appel du
  // flocon. Refondu (décision 155 b) ; ancienne forme, pour les quatre états : assert.deepEqual(b.soumis, [], etat);
  for (const etat of ['feuille', 'lame', 'fantome', 'pioche']) {
    b = ouvrir[etat](banc({ monde: { gisements: GIS_CORPS } }));
    b.toucher(b.ecran(63, 52)); sans(b, etat);
    assert.deepEqual(b.soumis, etat === 'feuille' ? [{ type: 'appeler', x: 63, y: 52, typeAppel: 'gisement' }] : [], etat);
  }
});

// ---------------------------------------------------------------- décision 91 (a), J2-60, § 0.26 du cahier

test('décision 91 a, J2-60 (i) : le toucher sur une cellule du corps qui porte un gisement donne l\'Appel même quand la feuille du corps est candidate ; la feuille du corps s\'ouvre par un toucher hors gisement ou un appui long (500 ms)', () => {
  const GIS_PUCE = [GIS_CORPS[0], { numero: 5, x: 59, y: 52, reste: 500, resteInitial: 500 }];
  // la puce du Tronc posée sur un gisement : le toucher appelle, aucune feuille
  let b = banc({ monde: { gisements: GIS_PUCE } });
  b.toucher(b.ecran(59, 52));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 59, y: 52, typeAppel: 'gisement' }]); assert.equal(b.etat().feuille, null);
  // l'appui long (500 ms) au même point : la feuille du corps (le Tronc), aucun Appel, ni à l'appui ni au relâchement
  for (const [x, y] of [[59, 52], [63, 52]]) {
    b = banc({ monde: { gisements: x === 59 ? GIS_PUCE : GIS_CORPS } });
    b.p('bas', b.ecran(x, y)); b.attendre(250); b.attendre(250);
    assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero], ['structure', 7], `appui long en (${x}, ${y})`);
    b.p('haut', b.ecran(x, y)); b.attendre(20);
    assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero], ['structure', 7], 'la feuille reste ouverte au relâchement');
    assert.deepEqual(b.soumis, [], 'aucun Appel');
  }
  // un appui de 400 ms (la lecture, sous les 500 ms) : ni feuille ni Appel
  b = banc({ monde: { gisements: GIS_CORPS } });
  b.p('bas', b.ecran(63, 52)); b.attendre(200); b.attendre(200); b.p('haut', b.ecran(63, 52)); b.attendre(20);
  assert.equal(b.etat().feuille, null); assert.deepEqual(b.soumis, []);
  // hors du corps, l'appui long reste une lecture (aucune feuille)
  b = banc({ monde: { gisements: GIS_CORPS } });
  b.p('bas', b.ecran(...SOL)); b.attendre(300); b.attendre(300); b.p('haut', b.ecran(...SOL)); b.attendre(20);
  assert.equal(b.etat().feuille, null); assert.deepEqual(b.soumis, []);
});

// Décision 92 (c) : deux règles de geste confirmées. La seconde (variante B, 851804e ; code 88d4f6c) : l'appui long
// (500 ms) ouvre la feuille de toute structure du joueur, sur un gisement ou non. L'essai J2-60 (i) ci-dessus ne la prend
// que sur des cellules qui portent un gisement ; J2-55 et J2-57 la jouent par tests/aides/touchers-j2.mjs. Ici, hors de
// tout gisement, sur le Tronc et sur une Avancée du joueur.
test('décision 92 (c) : l\'appui long (500 ms) ouvre la feuille de toute structure du joueur, hors de tout gisement aussi (le Tronc, une Avancée), sans commande', () => {
  const AVANCEE = { numero: 8, t: 'avancee', cellules: segment(64, 54, 66, 54) };
  for (const [x, y, numero] of [[58, 52, 7], [60, 52, 7], [65, 54, 8]]) {
    const b = banc({ monde: { gisements: [], structures: [TRONC, AVANCEE] } });
    b.p('bas', b.ecran(x, y)); b.attendre(250); b.attendre(250);
    assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero], ['structure', numero], `appui long en (${x}, ${y})`);
    b.p('haut', b.ecran(x, y)); b.attendre(20);
    assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero], ['structure', numero], 'la feuille reste ouverte au relâchement');
    assert.deepEqual([b.soumis, b.lances], [[], []], 'aucune commande');
  }
});

// Décision 91 a, J2-60 (i), suite (rejeu au conteneur, portrait, Le détour, tics 419 à 839 et 5 219 à 5 939) : à
// l'échelle du portrait (3,3 px par cellule), le doigt bruité de 3 px tombe une fois sur deux sur une cellule du sol voisine
// du corps, dans le disque du gisement visé ; la feuille du corps, seule candidate, s'y ouvrait au lieu de l'Appel. La
// décision dit « la feuille du corps s'ouvrant par un toucher hors gisement » : sur le sol d'un gisement révélé, quand
// seules tes structures sont candidates, le toucher donne l'Appel « gisement » lui aussi.
test('décision 91 a, J2-60 (i) : sur une cellule du sol d\'un gisement révélé, au bord du corps, le toucher donne l\'Appel même quand la feuille du corps est seule candidate', () => {
  const v = creerLecteur().lire(trameEveil({ ...MONDE, gisements: GIS_CORPS, j2: j2({}) })), W = v.W;
  // (63, 51) : sol, dans le disque du gisement 5, à une cellule du Tronc (sa feuille est candidate)
  assert.equal(v.proprio[51 * W + 63], 0, 'la cellule (63, 51) est du sol');
  let b = banc({ monde: { gisements: GIS_CORPS } });
  b.toucher(b.ecran(63, 51));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: 63, y: 51, typeAppel: 'gisement' }]); assert.equal(b.etat().feuille, null);
  // hors du gisement, au bord du corps : la feuille du corps, comme avant
  b = banc({ monde: { gisements: GIS_CORPS } });
  b.toucher(b.ecran(58, 51));
  assert.deepEqual(b.soumis, []); assert.equal(b.etat().feuille?.genre, 'structure');
});

test('décision 91 a, J2-60 (ii) : Lame armée, un tracé qui ne croise aucune veine mais passe à moins de P.rayonCoupe d\'une cellule d\'Azur ouvre le fantôme de sa coupe, cible Azur ; au-delà, rien n\'est coupé et la Lame reste armée (157 k)', () => {
  assert.equal(CONTROLE.RAYON_COUPE, SCALAIRES.rayonCoupe[0], 'le rayon de coupe du joueur (parametres.js)');
  // x = 83 : à 1 cellule de la rangée d'Azur (x 70 à 82, y 60 et 61), sans la croiser
  let b = ouvrir.lame(banc(PRES));
  b.glisser(b.ecran(83, 57), b.ecran(83, 64));
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 83, y0: 57, x1: 83, y1: 64, cible: 2 }]); sans(b, 'lame');
  // x = 85 : à 3 cellules, au-delà de 1,5 : rien
  b = ouvrir.lame(banc());
  b.glisser(b.ecran(85, 57), b.ecran(85, 64));
  assert.deepEqual(b.lances, []); assert.equal(b.etat().lame, true);   // forme d'avant : désarmée (sans(b, 'lame'))
});

// Décision 92 (f), défaut 1 de contre-d91a : la mutation de signe de procheVivante (`d2 > r2` devenu `d2 < r2`) passait les
// essais du fichier, car le tracé en x = 85 tombe hors de la boîte de recherche (R = ⌈1,5⌉ = 2 cellules). Un tracé en
// x = 84 met Azur à 2 cellules : dans la boîte, au-delà de P.rayonCoupe (1,5) ; il ne lance aucune coupe.
test('décision 92 (f), J2-60 (ii) : Lame armée, un tracé à 2 cellules d\'Azur (x = 84, dans la boîte de recherche, au-delà de P.rayonCoupe) ne lance aucune coupe', () => {
  const b = ouvrir.lame(banc());
  b.glisser(b.ecran(84, 57), b.ecran(84, 64));
  assert.deepEqual(b.lances, []); assert.equal(b.etat().lame, true);   // (157 k) forme d'avant : désarmée
});

test('décision 90 (b) : Lame armée, le jeu du doigt est de 4 px (une coupe courte ouvre son fantôme) ; sans Lame, 10 px', () => {
  // un glisser de 7 px (sous 10, au-dessus de 4) à travers le Tronc, depuis le bas de la cellule (58, 51)
  const court = b => { const a = versEcran(b.camera, 58.5, 51.8); return [a, { x: a.x, y: a.y + 7 }]; };
  let b = ouvrir.lame(banc());
  assert.ok(b.camera.echelle > 7, `échelle ${b.camera.echelle}`);
  let [a, c] = court(b);
  b.glisser(a, c);
  assert.deepEqual(b.lances, [{ type: 'couper', x0: 58, y0: 51, x1: 58, y1: 52 }], 'la coupe courte ouvre son fantôme');
  sans(b, 'lame');
  // 3 px : sous le jeu de la Lame, c'est un toucher (il désarme)
  b = ouvrir.lame(banc()); [a] = court(b);
  b.glisser(a, { x: a.x, y: a.y + 3 });
  assert.deepEqual(b.lances, []); sans(b, 'lame');
  // sans Lame : 7 px restent sous le jeu du doigt (10 px) : un toucher, pas un glisser (aucun Appel, aucune vue bougée)
  b = banc(); [a, c] = court(b); const cy = b.camera.cy;
  b.glisser(a, c);
  assert.deepEqual([b.soumis, b.lances], [[], []]); assert.equal(b.camera.cy, cy);
});
