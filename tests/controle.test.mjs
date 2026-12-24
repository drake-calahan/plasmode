// J1-17 Gestes (cahier du J1, § 6.1 à § 6.6 ; B1) : sur des suites d'entrées enregistrées (pointeurs, molette, touches),
// chaque case de la table état × geste (§ 6.4) et chaque règle du § 6.2 rend la commande ou le refus écrit ; un glisser au
// bouton droit déplace la vue sans commande ; un doigt qui bouge de plus de 10 px avant 0,35 s donne un ruban, jamais une
// loupe. Le contrôle ne lit que la trame (fabriquée ici) et la caméra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle, LOUPE_RAYON, LOUPE_FACTEUR, HAUTEUR_FEUILLE } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran, versMonde, echellePalier, animer } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

// Le monde des essais : la goutte au centre et un bras vers F1, une épingle sur le sol en (60, 40), le cœur en (52, 52),
// un Tronc le long du bras et un Delta au bout, F0 et F1 révélés, les taches de F2, F3 et F4.
const TRONC = { numero: 7, t: 'tronc', cellules: segment(52, 52, 64, 52) };
const DELTA = { numero: 9, t: 'delta', cellules: [[64, 50], [65, 50], [66, 51], [66, 52], [66, 53], [65, 54], [64, 54]] };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(64, 50, 66, 50), ...segment(64, 54, 66, 54), [66, 51], [66, 53]];
const MONDE = { corps: CORPS, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, structures: [TRONC, DELTA], tic: 300 };

function banc(monde = {}, { largeur = 823, hauteur = 707 } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, largeur, hauteur);
  poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], reglages = [], ralentis = [];
  const ctl = creerControle({ camera, soumettre: c => soumis.push(c), regler: v => reglages.push(v), ralentir: o => ralentis.push(o) });
  const lecteur = creerLecteur();
  let t = 1000, tampon = null;
  const b = {
    ctl, camera, soumis, reglages, ralentis,
    trame(o) { tampon = trameEveil({ ...MONDE, ...monde, ...o }, tampon ?? undefined); ctl.trame(lecteur.lire(tampon)); return b; },
    // le point de l'écran au centre de la cellule (x, y), ou à (x, y) cellules s'ils ne sont pas entiers
    ecran: (x, y) => versEcran(camera, Number.isInteger(x) ? x + 0.5 : x, Number.isInteger(y) ? y + 0.5 : y),
    p: (phase, p, genre = 'doigt', bouton = 0, id = 1) => ctl.gestes.pointeur({ phase, id, x: p.x, y: p.y, t, genre, bouton }),
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); },
    // un toucher bref (100 ms, immobile)
    toucher(p, genre = 'doigt') { b.p('bas', p, genre); b.attendre(50); b.p('haut', p, genre); b.attendre(50); },
    // un glisser de a vers b en cinq pas de 30 ms (moins de 0,35 s), levé sur b
    glisser(a, c, genre = 'doigt', bouton = 0) {
      b.p('bas', a, genre, bouton);
      for (let k = 1; k <= 5; k++) { b.attendre(30); b.p('bouge', { x: a.x + (c.x - a.x) * k / 5, y: a.y + (c.y - a.y) * k / 5 }, genre, genre === 'souris' ? bouton : 0); }
      b.p('haut', c, genre, bouton); b.attendre(20);
    },
    touche(code, phase = 'bas') { ctl.gestes.touche({ phase, code, t, repete: false }); },
    molette(p, dy) { ctl.gestes.molette({ x: p.x, y: p.y, dy, mode: 'pixel', t }); },
    etat: () => ctl.etat(),
    finir() { for (let k = 0; k < 100 && camera.cible; k++) animer(camera, 0.1); },
  };
  return b.trame({});
}
const appeler = (x, y, typeAppel) => ({ type: 'appeler', x, y, typeAppel });
const CORPS_DEPART = { x: 52, y: 52 };   // une cellule du corps, sous le cœur

// Les états de départ de la table : chacun ouvert par ses propres gestes.
const ouvrir = {
  rien: b => b,
  feuille: b => { b.toucher(b.ecran(60, 40)); assert.equal(b.etat().feuille?.genre, 'epingle'); return b; },
  question: b => { b.trame({ jetons: { libres: 0 } }); b.glisser(b.ecran(55, 52), b.ecran(80, 40)); assert.ok(b.etat().question); return b; },
  loupe: b => { b.toucher(b.ecran(65.5, 52.5)); assert.ok(b.etat().loupe, 'loupe ouverte sur le Tronc et le Delta'); return b; },
};
const ferme = (b, quoi) => { const e = b.etat(); assert.equal(e[quoi], null, `${quoi} fermée`); };

test('J1-17 : glisser depuis le corps — Appel ; sans jeton libre, la question ; ailleurs, ferme sans commande', () => {
  // rien d'ouvert : Appel sur la cellule visée (sol : étendue ; flocon révélé : gisement)
  let b = banc();
  b.glisser(b.ecran(55, 52), b.ecran(80, 40));
  assert.deepEqual(b.soumis, [appeler(80, 40, 'etendue')]);
  b = banc();
  b.glisser(b.ecran(55, 52), b.ecran(68, 54));
  assert.deepEqual(b.soumis, [appeler(68, 54, 'gisement')]);
  // sans jeton libre : la question, rien n'est soumis
  b = banc({ jetons: { libres: 0 } });
  b.glisser(b.ecran(55, 52), b.ecran(80, 40));
  assert.deepEqual(b.soumis, []);
  assert.deepEqual(b.etat().question, { x: 80, y: 40, typeAppel: 'etendue' });
  // feuille, loupe : le glisser ferme l'état et pose son Appel ; question : il en change la cible. Refondu (décision 155 b,
  // D1 du joueur neuf : l'Appel se perdait en silence) ; ancienne forme, pour les trois états :
  //   ferme(b, etat);
  //   assert.deepEqual(b.soumis, [], etat);
  for (const etat of ['feuille', 'question', 'loupe']) {
    b = ouvrir[etat](banc());
    b.glisser(b.ecran(55, 52), b.ecran(80, 30));
    if (etat === 'question') assert.deepEqual(b.etat().question, { x: 80, y: 30, typeAppel: 'etendue' }); else ferme(b, etat);
    assert.deepEqual(b.soumis, etat === 'question' ? [] : [appeler(80, 30, 'etendue')], etat);
    assert.equal(b.etat().ruban, null);
  }
});

test('J1-17 : toucher le sol libre, une tache ou un flocon révélé — Appel par toucher ; ailleurs, ferme ou choisit dans la loupe', () => {
  let b = banc({ epingles: [], jetons: { libres: 2 } });
  b.toucher(b.ecran(80, 40)); b.toucher(b.ecran(72, 30));
  assert.deepEqual(b.soumis, [appeler(80, 40, 'etendue'), appeler(72, 30, 'etendue')]);
  b = banc();
  b.toucher(b.ecran(69, 52));
  assert.deepEqual(b.soumis, [appeler(69, 52, 'gisement')]);
  // l'aimant attire vers le flocon révélé : à 1 cellule de son bord, l'Appel se pose sur sa cellule la plus proche
  b = banc();
  b.toucher(b.ecran(71, 52));
  assert.deepEqual(b.soumis, [appeler(70, 52, 'gisement')]);
  // sans jeton libre : la question
  b = banc({ jetons: { libres: 0 } });
  b.toucher(b.ecran(80, 40));
  assert.deepEqual([b.soumis, b.etat().question], [[], { x: 80, y: 40, typeAppel: 'etendue' }]);
  // feuille et question : le toucher du sol nu ferme, sans commande. Refondu (décision 155 b : (80, 30) est dans la tache de F2,
  // une cible, que tests/ordres-155.test.mjs essaie) ; ancienne forme : b.toucher(b.ecran(80, 30));
  for (const etat of ['feuille', 'question']) {
    b = ouvrir[etat](banc());
    b.toucher(b.ecran(40, 30));
    ferme(b, etat); assert.deepEqual(b.soumis, [], etat);
  }
  // loupe : dehors, elle se ferme ; dedans, le toucher choisit sous le doigt, à la loupe (× 2) : ici le sol, donc un Appel
  b = ouvrir.loupe(banc());
  const l = b.etat().loupe;
  b.toucher({ x: l.cx + LOUPE_RAYON + 5, y: l.cy });
  ferme(b, 'loupe'); assert.deepEqual(b.soumis, []);
  b = ouvrir.loupe(banc());
  const m = b.etat().loupe, vise = { x: m.cx, y: m.cy - 60 };
  b.toucher(vise);
  ferme(b, 'loupe');
  const sous = versMonde(b.camera, m.x, m.y - 60 / LOUPE_FACTEUR);
  assert.deepEqual(b.soumis, [appeler(Math.floor(sous.x), Math.floor(sous.y), 'etendue')]);
});

test('J1-17 : toucher une épingle — sa feuille ; remplacer dans la question ; ferme une feuille ; choisie dans la loupe', () => {
  let b = banc();
  b.toucher(b.ecran(60, 40));
  assert.deepEqual(b.etat().feuille, { genre: 'epingle', numero: 3, rang: 0, x: 60, y: 40, leve: false, puces: [{ genre: 'epingle', numero: 3, rang: 0 }] });
  // une autre feuille ouverte (le cœur) : le toucher sur l'épingle la remplace par celle de l'épingle (décision 157 b ; il ne
  // faisait que la fermer) ; le toucher suivant, sur la même épingle, ferme
  b = banc();
  b.toucher(b.ecran(51, 50));
  assert.equal(b.etat().feuille?.genre, 'coeur');
  b.toucher(b.ecran(60, 40));
  assert.deepEqual([b.etat().feuille?.genre, b.etat().feuille?.numero, b.soumis], ['epingle', 3, []]);
  b.attendre(600); b.toucher(b.ecran(60, 40));
  ferme(b, 'feuille'); assert.deepEqual(b.soumis, []);
  // la question : remplacer cette épingle par la cible du glisser
  b = ouvrir.question(banc());
  b.toucher(b.ecran(60, 40));
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: 80, y: 40 }]);
  ferme(b, 'question');
  // la loupe : une épingle et le cœur dans l'aimant ouvrent la loupe ; le toucher sur l'épingle, dans la loupe, la choisit
  b = banc({ epingles: [{ numero: 3, x: 60, y: 40 }, { numero: 5, x: 50, y: 49 }] });
  b.toucher(b.ecran(51, 50.5));
  const l = b.etat().loupe;
  assert.ok(l, 'loupe ouverte');
  const epingle = b.ecran(50, 49);
  b.toucher({ x: l.cx + (epingle.x - l.x) * LOUPE_FACTEUR, y: l.cy + (epingle.y - l.y) * LOUPE_FACTEUR });
  ferme(b, 'loupe');
  assert.equal(b.etat().feuille?.genre, 'epingle'); assert.equal(b.etat().feuille.numero, 5);
});

test('J1-17 : toucher une structure ou le cœur — sa feuille, ou la loupe ; ferme une feuille ; annule la question ; choisi dans la loupe', () => {
  let b = banc();
  b.toucher(b.ecran(58, 52));
  assert.deepEqual(b.etat().feuille, { genre: 'structure', numero: 7, t: 0, rang: 1, x: 58, y: 52, leve: false, puces: [{ genre: 'structure', numero: 7, t: 0, rang: 1 }] });
  b = banc();
  b.toucher(b.ecran(51, 50));
  assert.equal(b.etat().feuille.genre, 'coeur'); assert.equal(b.etat().feuille.rang, 0);
  // deux candidats et une cellule de moins de 8 px : la loupe, pas de feuille
  b = banc();
  b.toucher(b.ecran(65.5, 52.5));
  assert.equal(b.etat().feuille, null);
  assert.deepEqual(b.etat().loupe.candidats.map(c => c.numero), [9, 7]);
  // au palier × 1,5 (10,6 px), plus de loupe : la feuille du premier, et la rangée de puces nomme les deux
  b = banc();
  b.ctl.bouton('plus'); b.finir();
  b.toucher(b.ecran(65.5, 52.5));
  assert.equal(b.etat().loupe, null);
  assert.equal(b.etat().feuille.numero, 9);
  assert.deepEqual(b.etat().feuille.puces.map(c => c.numero), [9, 7]);
  // une puce ouvre son candidat, et la rangée reste ; un second toucher sur la puce ouverte passe au suivant, comme une
  // puce sans rang
  b.ctl.bouton('puce', 1);
  assert.equal(b.etat().feuille.numero, 7); assert.equal(b.etat().feuille.puces.length, 2);
  b.ctl.bouton('puce', 1);
  assert.equal(b.etat().feuille.numero, 9);
  b.ctl.bouton('puce');
  assert.equal(b.etat().feuille.numero, 7);
  assert.equal(b.ctl.bouton('puce', 5), false, 'une puce absente ne fait rien');
  assert.equal(b.etat().feuille.numero, 7);
  // feuille ouverte : ferme ; question : annule
  b = ouvrir.feuille(banc());
  b.toucher(b.ecran(58, 52)); ferme(b, 'feuille');
  b = ouvrir.question(banc());
  b.toucher(b.ecran(58, 52)); ferme(b, 'question'); assert.deepEqual(b.soumis, []);
  // la loupe : le toucher sous le doigt y choisit la structure
  b = ouvrir.loupe(banc());
  const l = b.etat().loupe, cible = b.ecran(60, 52);
  b.toucher({ x: l.cx + (cible.x - l.x) * LOUPE_FACTEUR, y: l.cy + (cible.y - l.y) * LOUPE_FACTEUR });
  ferme(b, 'loupe'); assert.equal(b.etat().feuille.numero, 7); assert.deepEqual(b.soumis, []);
  // toucher son propre corps hors de toute cible ne produit rien
  b = banc();
  b.toucher(b.ecran(50, 54));
  assert.deepEqual([b.soumis, b.etat().feuille, b.etat().loupe], [[], null, null]);
});

test('J1-17 : dans la loupe, le toucher choisit sous le doigt (la forme la plus proche dans l\'aimant), sinon le sol', () => {
  // la loupe ouverte sur le Delta et le Tronc ; dans la loupe, le doigt sur la cellule (64, 52) du Tronc, à 1,5 cellule du
  // Delta, qui passe avant le Tronc dans l'aimant : c'est le Tronc qui est sous le doigt
  let b = ouvrir.loupe(banc());
  const dansLoupe = (b, x, y) => { const l = b.etat().loupe, p = b.ecran(x, y); return { x: l.cx + (p.x - l.x) * LOUPE_FACTEUR, y: l.cy + (p.y - l.y) * LOUPE_FACTEUR }; };
  b.toucher(dansLoupe(b, 64, 52));
  ferme(b, 'loupe');
  assert.equal(b.etat().feuille.numero, 7);
  assert.deepEqual(b.etat().feuille.puces.map(c => c.numero), [7, 9], 'le choix d\'abord, puis les autres candidats de la loupe');
  // près du cœur : la loupe s'ouvre sur le cœur et le Tronc ; le doigt sur le Tronc, à une cellule du cœur, choisit le Tronc
  b = banc();
  b.toucher(b.ecran(53, 52));
  assert.deepEqual(b.etat().loupe.candidats.map(c => c.genre), ['coeur', 'structure']);
  b.toucher(dansLoupe(b, 53, 52));
  assert.equal(b.etat().feuille.genre, 'structure'); assert.equal(b.etat().feuille.numero, 7);
  // sur le centre du cœur, que le Tronc couvre aussi : la priorité départage, le cœur
  b = banc();
  b.toucher(b.ecran(53, 52));
  b.toucher(dansLoupe(b, 52, 52));
  assert.equal(b.etat().feuille.genre, 'coeur');
  assert.deepEqual(b.soumis, []);
});

test('J1-17 : toucher son corps sur un flocon révélé — l\'Appel sur le flocon ; à côté du flocon, rien (pas d\'aimant depuis le corps)', () => {
  const b = banc({ structures: [], coeurs: [{ x: 60, y: 70 }], epingles: [], jetons: { libres: 2 } });
  b.toucher(b.ecran(50, 52));   // une cellule de la goutte, dans le disque de F0
  assert.deepEqual(b.soumis, [appeler(50, 52, 'gisement')]);
  b.toucher(b.ecran(50, 54));   // une cellule de la goutte hors du disque de F0, à 0,7 cellule de lui
  assert.deepEqual(b.soumis, [appeler(50, 52, 'gisement')]);
  assert.deepEqual([b.etat().feuille, b.etat().loupe, b.etat().question], [null, null, null]);
});

// Contrôle final du lot C (graine 9 de J1-01, tic 720) : le flocon révélé est dessiné comme un cercle de rayon r + ½ autour
// du centre de sa cellule (lentilles.js) ; un doigt posé sur le corps dans ce cercle, sur une cellule que la règle du disque
// (centre de la cellule à r au plus) laisse dehors, est sur le flocon dessiné : l'Appel va à la cellule du disque la plus
// proche. Hors du cercle dessiné, toucher son corps ne produit toujours rien (essai précédent).
test('J1-17 : toucher son corps dans le cercle dessiné d\'un flocon révélé, hors du disque des cellules — l\'Appel sur le flocon', () => {
  const b = banc({ structures: [], coeurs: [{ x: 60, y: 70 }], epingles: [], jetons: { libres: 2 } });
  // F0 en (52, 52), rayon 2 : la cellule (51, 54) est hors du disque (√5 > 2), le point (51,66 ; 54,17) est à 1,87 cellule
  // du centre (52,5 ; 52,5), dans le cercle dessiné de rayon 2,5
  b.toucher(b.ecran(51.66, 54.17));
  assert.deepEqual(b.soumis, [appeler(51, 53, 'gisement')]);
  // juste hors du cercle dessiné (2,6 cellules du centre), toujours sur le corps : rien
  b.toucher(b.ecran(52.5 - 2.6 * Math.SQRT1_2, 52.5 + 2.6 * Math.SQRT1_2));
  assert.equal(b.soumis.length, 1);
  assert.deepEqual([b.etat().feuille, b.etat().loupe, b.etat().question], [null, null, null]);
});

test('J1-17 : bouton de la feuille — [Lever] soumet rappeler et annonce le jeton verrouillé ; sans feuille d\'épingle, rien', () => {
  let b = banc();
  b.ctl.bouton('lever');
  assert.deepEqual(b.soumis, []);
  b.toucher(b.ecran(60, 40));
  b.ctl.bouton('lever');
  assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 3 }]);
  assert.equal(b.etat().feuille.leve, true, 'la feuille dit « jeton libre dans 1 pouls »');
  b.ctl.bouton('lever');
  assert.equal(b.soumis.length, 1, 'une seule fois');
  // l'épingle disparue de la trame ne ferme pas la feuille d'une épingle levée ; un toucher la ferme
  b.trame({ epingles: [], jetons: { libres: 1, verrous: [{ fin: 360 }] } });
  assert.equal(b.etat().feuille.leve, true);
  // (décision 157 h) le pouls annoncé passé, elle se ferme : elle restait ouverte et vide
  { const c = banc(), T0 = c.ctl.etat() && MONDE.tic; c.toucher(c.ecran(60, 40)); c.ctl.bouton('lever'); const vide = { epingles: [], jetons: { libres: 1 } };
    c.trame({ ...vide, tic: T0 + 60 }); assert.equal(c.etat().feuille?.leve, true); c.trame({ ...vide, tic: T0 + 61 }); assert.equal(c.etat().feuille, null); }
  // (refondu, décision 155 b : un point du sol nu ; ancienne forme : b.ecran(80, 30), dans la tache de F2)
  b.toucher(b.ecran(40, 30)); ferme(b, 'feuille'); assert.equal(b.soumis.length, 1);
  // la feuille du cœur n'a pas de bouton
  b = banc(); b.toucher(b.ecran(51, 50)); b.ctl.bouton('lever'); assert.deepEqual(b.soumis, []);
});

test('J1-17 : boutons de l\'écran — une épingle de la question la remplace ; la puce d\'une structure vaut un toucher sur elle', () => {
  // « Remplacer quelle épingle ? » : le bouton d'une épingle posée la remplace par la cible du glisser
  let b = ouvrir.question(banc());
  assert.equal(b.ctl.bouton('remplacer', 99), false, 'épingle inconnue : rien');
  assert.ok(b.etat().question, 'la question reste ouverte');
  assert.equal(b.ctl.bouton('remplacer', 3), true);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: 80, y: 40 }]);
  ferme(b, 'question');
  assert.equal(b.etat().remplacements, 1);
  assert.equal(b.ctl.bouton('remplacer', 3), false, 'sans question, rien');
  assert.equal(b.soumis.length, 1);
  // la puce qui nomme une structure : sa feuille quand rien n'est ouvert
  b = banc();
  assert.equal(b.ctl.bouton('structure', 7), true);
  assert.deepEqual(b.etat().feuille, { genre: 'structure', numero: 7, t: 0, rang: 1, x: 58, y: 52, leve: false, puces: [{ genre: 'structure', numero: 7, t: 0, rang: 1 }] });
  // feuille ouverte : la puce ne fait que la fermer ; question : l'annule ; loupe : la ferme ; jamais de commande
  b.ctl.bouton('structure', 9); ferme(b, 'feuille');
  b = ouvrir.question(banc()); b.ctl.bouton('structure', 7); ferme(b, 'question'); ferme(b, 'feuille');
  b = ouvrir.loupe(banc()); b.ctl.bouton('structure', 7); ferme(b, 'loupe'); ferme(b, 'feuille');
  assert.deepEqual(b.soumis, []);
  assert.equal(banc().ctl.bouton('structure', 99), false, 'structure disparue : rien');
});

test('J1-17 : + et − changent de palier dans chaque état ; la feuille et la question restent, la loupe se ferme', () => {
  for (const etat of ['rien', 'feuille', 'question', 'loupe']) {
    const b = ouvrir[etat](banc());
    const avant = b.etat();
    b.ctl.bouton('plus');
    assert.equal(b.camera.palier, 1, etat);
    b.ctl.bouton('moins'); b.ctl.bouton('plus'); b.ctl.bouton('plus');
    assert.equal(b.camera.palier, 2, etat);
    b.finir();
    assert.equal(b.camera.echelle, echellePalier(b.camera, 2));
    const apres = b.etat();
    if (etat === 'loupe') assert.equal(apres.loupe, null);
    else { assert.deepEqual(apres.feuille, avant.feuille, etat); assert.deepEqual(apres.question, avant.question, etat); }
    assert.deepEqual(b.soumis, [], etat);
    // les touches = et − de même
    b.touche('Minus'); b.touche('Minus', 'haut');
    assert.equal(b.camera.palier, 1);
    b.touche('Equal'); b.touche('Equal', 'haut');
    assert.equal(b.camera.palier, 2);
  }
});

test('J1-17 : Temps et Lentille agissent dans chaque état, sans rien fermer', () => {
  for (const etat of ['rien', 'feuille', 'question', 'loupe']) {
    const b = ouvrir[etat](banc());
    const avant = b.etat();
    b.ctl.bouton('pause');
    assert.equal(b.etat().pause, true);
    b.ctl.bouton('pause');
    assert.equal(b.etat().pause, false);
    b.ctl.bouton('vitesse'); b.ctl.bouton('vitesse'); b.ctl.bouton('vitesse');
    b.touche('Space'); b.touche('Space', 'haut'); b.touche('Space'); b.touche('Space', 'haut');
    b.touche('Digit2'); b.touche('Digit3'); b.touche('Digit1');
    assert.deepEqual(b.reglages, [0, 1, 2, 4, 1, 0, 1, 2, 4, 1], etat);
    b.ctl.bouton('lentille'); assert.equal(b.etat().lentille, 1);
    // (refondu au lot S1-1d, docs/v2/s1/SPEC.md § 3.2 et § 6.2 : la lentille passe de Tab à V ; forme d'avant :
    //     b.touche('Tab'); b.touche('Tab', 'haut'); assert.equal(b.etat().lentille, 0);)
    b.touche('KeyV'); b.touche('KeyV', 'haut'); assert.equal(b.etat().lentille, 0);
    const apres = b.etat();
    for (const quoi of ['feuille', 'question', 'loupe']) assert.deepEqual(apres[quoi], avant[quoi], `${etat} : ${quoi}`);
    assert.deepEqual(b.soumis, []);
  }
  // le bouton de vitesse reprend une partie en pause à sa vitesse d'avant
  const b = banc();
  b.touche('Digit2'); b.ctl.bouton('pause'); b.ctl.bouton('vitesse');
  assert.deepEqual(b.reglages, [2, 0, 2]);
});

test('J1-17 : Échap ferme l\'état le plus haut (loupe, puis question, puis feuille)', () => {
  for (const etat of ['feuille', 'question', 'loupe']) {
    const b = ouvrir[etat](banc());
    b.touche('Escape'); b.touche('Escape', 'haut');
    ferme(b, etat); assert.deepEqual(b.soumis, []);
  }
  const b = banc();
  b.ctl.bouton('bilan');
  assert.equal(b.etat().feuille.genre, 'bilan');
  b.ctl.bouton('fermer'); ferme(b, 'feuille');
});

// (refondu au lot S1-1d, docs/v2/s1/SPEC.md § 3.2 et § 6.2 : le ralenti passe de Maj à B ; forme d'avant : « Maj tenue ralentit,
// la relâcher rend la vitesse ; deux Maj comptent ensemble », les mêmes suites avec ShiftLeft et ShiftRight ; le compte de deux
// touches tenues reste celui du contrôle, joué ici par deux actions « lent » de la même touche après une perte de focus)
test('J1-17 : B tenue ralentit, la relâcher rend la vitesse ; Maj n\'y fait plus rien', () => {
  const b = banc();
  b.touche('ShiftLeft'); b.touche('ShiftRight'); assert.deepEqual(b.ralentis, []); assert.equal(b.etat().lent, false);
  b.touche('ShiftLeft', 'haut'); b.touche('ShiftRight', 'haut');
  b.touche('KeyB'); b.touche('KeyB');
  assert.deepEqual(b.ralentis, [true]);
  assert.equal(b.etat().lent, true);
  b.touche('KeyB', 'haut');
  assert.deepEqual(b.ralentis, [true, false]);
  b.touche('KeyB'); b.ctl.gestes.annuler(0);
  assert.deepEqual(b.ralentis, [true, false, true, false], 'une perte de focus relâche B');
});

test('J1-17 : règle — un doigt qui bouge de plus de 10 px avant 0,35 s donne un ruban, jamais une loupe', () => {
  const b = banc(), a = b.ecran(55, 52);
  b.p('bas', a); b.attendre(100);
  b.p('bouge', { x: a.x + 11, y: a.y });
  assert.ok(b.etat().ruban, 'le ruban suit le doigt');
  assert.equal(b.etat().ruban.valide, true);
  b.attendre(400); b.attendre(400);
  assert.deepEqual([b.etat().lecture, b.etat().loupe], [null, null]);
  // sur un mur, le ruban le montre ; relâché là, rien
  const mur = b.ecran(3, 20);
  b.p('bouge', mur);
  assert.equal(b.etat().ruban.valide, false);
  b.p('haut', mur);
  assert.deepEqual(b.soumis, []); assert.equal(b.etat().ruban, null);
  // immobile 0,35 s : la lecture (loupe de lecture et carte), jamais un Appel
  b.p('bas', a); b.attendre(200); b.attendre(200);
  assert.deepEqual(b.etat().lecture, { x: a.x, y: a.y, doigt: true });
  b.p('haut', a);
  assert.deepEqual(b.soumis, []); assert.equal(b.etat().lecture, null);
  assert.equal(b.etat().lectures, 1);
});

test('J1-17 : règle — un glisser qui part dans les marges de 58 px est une vue, même sur le corps', () => {
  // un corps qui monte jusqu'au bord haut de la boîte : au palier × 1, ses cellules du haut sont sous la marge du haut
  const b = banc({ corps: [...goutte(52, 52), ...segment(52, 4, 52, 48)] });
  const depart = b.ecran(52, 5);
  assert.ok(depart.y < 58);
  const cy = b.camera.cy;
  b.glisser(depart, { x: depart.x, y: depart.y + 100 });
  assert.deepEqual(b.soumis, []);
  assert.ok(b.camera.cy < cy, 'la vue a suivi le doigt');
  // le même corps, hors des marges : un Appel
  b.glisser(b.ecran(52, 20), b.ecran(70, 20));
  assert.equal(b.soumis.length, 1);
});

test('J1-17 : un glisser au bouton droit déplace la vue sans commande, même depuis le corps', () => {
  const b = banc(), a = b.ecran(55, 52), cx = b.camera.cx;
  b.glisser(a, { x: a.x - 120, y: a.y }, 'souris', 2);
  assert.deepEqual(b.soumis, []);
  assert.ok(b.camera.cx > cx + 10, `la vue a glissé : ${b.camera.cx}`);
  assert.equal(b.etat().ruban, null);
  // au bouton du milieu de même ; au bouton gauche, depuis le corps, c'est un Appel
  const c = banc(), cx2 = c.camera.cx;
  c.glisser(a, { x: a.x - 120, y: a.y }, 'souris', 1);
  assert.deepEqual(c.soumis, []); assert.ok(c.camera.cx > cx2 + 10);
  c.glisser(c.ecran(55, 52), c.ecran(80, 40), 'souris', 0);
  assert.deepEqual(c.soumis, [appeler(80, 40, 'etendue')]);
});

test('J1-17 : la molette et le pincement passent d\'un palier à l\'autre', () => {
  const b = banc(), p = b.ecran(60, 50);
  // un cran de 100 px ou plus vaut un palier ; de petits pas s'additionnent jusqu'à 100 px
  b.molette(p, -100); assert.equal(b.camera.palier, 1);
  b.molette(p, -400); assert.equal(b.camera.palier, 2);
  b.molette(p, 40); b.molette(p, 40); assert.equal(b.camera.palier, 2);
  b.molette(p, 40); assert.equal(b.camera.palier, 1);
  // le pincement zoome librement, puis garde le palier le plus proche en échelle logarithmique
  const c = banc(), m = c.ecran(52, 52);
  c.p('bas', { x: m.x - 50, y: m.y }, 'doigt', 0, 1); c.p('bas', { x: m.x + 50, y: m.y }, 'doigt', 0, 2);
  c.attendre(30);
  c.p('bouge', { x: m.x - 65, y: m.y }, 'doigt', 0, 1);   // écart 100 → 115 : × 1,15
  assert.ok(Math.abs(c.camera.echelle / echellePalier(c.camera, 0) - 1.15) < 1e-9);
  c.p('bouge', { x: m.x + 65, y: m.y }, 'doigt', 0, 2);   // 115 → 130 : × 1,3 en tout
  c.p('haut', { x: m.x - 65, y: m.y }, 'doigt', 0, 1); c.p('haut', { x: m.x + 65, y: m.y }, 'doigt', 0, 2);
  c.finir();
  assert.equal(c.camera.palier, 1); assert.equal(c.camera.echelle, echellePalier(c.camera, 1));
  assert.deepEqual(c.soumis, []);
});

test('J1-17 : règle — la pause ne change que la date d\'effet : Appel, remplacement et [Lever] sont permis en pause', () => {
  const b = banc();
  b.ctl.bouton('pause');
  b.toucher(b.ecran(80, 40));
  b.toucher(b.ecran(60, 40)); b.ctl.bouton('lever');
  assert.deepEqual(b.soumis, [appeler(80, 40, 'etendue'), { type: 'rappeler', epingle: 3 }]);
  // deux Appels dans la même image ne prennent qu'un jeton chacun : le troisième, sans jeton libre, ouvre la question
  const c = banc({ epingles: [], jetons: { libres: 2 } });
  c.ctl.bouton('pause');
  c.toucher(c.ecran(80, 40)); c.toucher(c.ecran(80, 60)); c.toucher(c.ecran(30, 40));
  assert.equal(c.soumis.length, 2);
  assert.deepEqual(c.etat().question, { x: 30, y: 40, typeAppel: 'etendue' });
});

test('J1-17 : une sélection garde sa cible au-dessus de la feuille du bas', () => {
  const b = banc({ epingles: [{ numero: 3, x: 52, y: 96 }] });
  b.toucher(b.ecran(52, 96)); b.finir();
  assert.equal(b.etat().feuille.numero, 3);
  assert.ok(b.ecran(52, 96).y <= 707 - HAUTEUR_FEUILLE - 24 + 1e-6);
});
