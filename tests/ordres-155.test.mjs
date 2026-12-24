// Décision 155 (b) du cahier du J3, défaut D1 du joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1.md § 2.2) : un Appel donné pendant
// qu'une feuille est ouverte se perdait sans un mot. La règle : un geste d'ordre (glisser du corps, toucher d'un flocon ou d'une
// tache) ferme l'état ouvert et pose l'ordre ; un toucher qui ne vise rien ferme seulement ; aucun état ne perd un ordre sans un
// mot. Un cas par état de la table de src/interface/controle.js, à la table du J1 (Éveil) et à celle du J2. Trames fabriquées.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle, LOUPE_RAYON } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { MESSAGES_GESTE } from '../src/interface/textes/ressenti.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';

const TRONC = { numero: 7, t: 'tronc', cellules: segment(55, 52, 64, 52) };
const DELTA = { numero: 9, t: 'delta', cellules: [[64, 50], [65, 50], [66, 51], [66, 52], [66, 53], [65, 54], [64, 54]] };
const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(64, 50, 66, 50), ...segment(64, 54, 66, 54), [66, 51], [66, 53]];
const AZUR = [...segment(72, 70, 84, 70)].map(([x, y]) => [x, y, 2]);
const ACTE = ['appel', 'cran', 'poussee', 'rendre', 'coupe', 'morsure', 'traiter', 'curiosite', 'priorite', 'tenir', 'deplacerCoeur'];
const PIOCHE_OUVERTE = [1, 4, 0, 1, 0, 1, 2, 0, 2, 0, 0, 3, 1, 0, -1, 0, 0, -1, -1, -1];
// (décision 155 d : la Poussée n'ouvre son aperçu que si le trésor la paie ; forme d'avant : le trésor vide de la fabrique)
const COEUR = { x: 52, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] };
const EPINGLE = [60, 40], DEPART = [56, 52], FLOCON = [69, 52], TACHE = [72, 30], NU = [40, 30];

function banc({ notions = ACTE, monde = {}, genre = 'souris' } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 52, cy: 52, rayon: 50 });
  const soumis = [], lances = [], annules = [];
  const ctl = creerControle({ camera, notions, priorite: true, soumettre: c => soumis.push(c), lancerFantome: c => lances.push(c), annulerFantome: () => annules.push(1) });
  const lecteur = creerLecteur();
  let t = 1000, tic = 300;
  const b = {
    ctl, camera, soumis, lances, annules,
    trame(o = {}, pioche = null) {
      const j2 = codeAzur(CORPS.length, AZUR.length); if (pioche) j2.pioche = [pioche];
      tic++; b.vue = lecteur.lire(trameEveil({ corps: CORPS, etrangers: AZUR, epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }], jetons: { libres: 1 }, coeurs: [COEUR], structures: [TRONC, DELTA], tic, j2, ...monde, ...o }));
      ctl.trame(b.vue); return b;
    },
    ecran: ([x, y]) => versEcran(camera, Number.isInteger(x) ? x + 0.5 : x, Number.isInteger(y) ? y + 0.5 : y),
    p: (phase, q, bouton = 0) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre, bouton }),
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); return b; },
    clicEn(q) { b.p('bas', q); b.attendre(40); b.p('haut', q); return b.attendre(40); },
    clic: c => b.clicEn(b.ecran(c)),
    glisser(de, a, bouton = 0) {
      const d = b.ecran(de), f = b.ecran(a);
      b.p('bas', d, bouton);
      for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }, bouton); }
      b.p('haut', f, bouton); return b.attendre(10);
    },
    etat: () => ctl.etat(),
    ligne: () => modeleHud({ vue: b.vue, etat: ctl.etat(), camera, disposition: disposition(823, 707), notions }).refus?.texte ?? null,
  };
  return b.trame();
}
const appeler = ([x, y], typeAppel) => ({ type: 'appeler', x, y, typeAppel });

// les feuilles et états que le joueur ouvre, chacun par ses gestes
const FEUILLES = {
  'feuille d\'une épingle': b => { b.clic(EPINGLE); assert.equal(b.etat().feuille?.genre, 'epingle'); },
  'feuille d\'une structure': b => { b.clic([59, 52]); assert.equal(b.etat().feuille?.genre, 'structure'); },
  'feuille du cœur': b => { b.clic([52, 52]); assert.equal(b.etat().feuille?.genre, 'coeur'); },
  'loupe de sélection': b => { b.clic([65.5, 52.5]); assert.ok(b.etat().loupe, 'loupe'); },
};
const FEUILLES_J2 = {
  'feuille d\'Azur': b => { b.clic([78, 70]); assert.equal(b.etat().feuille?.genre, 'rivale'); },
  'panneau Pouls': b => { b.ctl.bouton('pouls'); assert.equal(b.etat().feuille?.genre, 'pouls'); },
  '[Déplacer le cœur] en attente': b => { b.clic([52, 52]); assert.ok(b.ctl.bouton('deplacerCoeur')); assert.equal(b.etat().feuille.cible, 'attente'); },
  '[Remplacer] en attente': b => { b.clic(EPINGLE); assert.ok(b.ctl.bouton('remplacerEpingle')); assert.equal(b.etat().feuille.cible, 'attente'); },
  'aperçu d\'un acte': b => { b.clic(EPINGLE); assert.ok(b.ctl.bouton('poussee')); assert.ok(b.etat().fantome); },
};
const rienDOuvert = (b, nom) => { const e = b.etat(); assert.deepEqual([e.feuille, e.question, e.loupe, e.fantome, e.lame, e.ruban], [null, null, null, null, false, null], `${nom} : tout est fermé`); };
const tables = [[null, FEUILLES], [ACTE, { ...FEUILLES, ...FEUILLES_J2 }]];

test('155 (b), D1 : un glisser du corps donné pendant qu\'une feuille, une loupe ou un aperçu est ouvert le ferme ET pose l\'Appel, au doigt et à la souris', () => {
  for (const genre of ['souris', 'doigt']) for (const [notions, etats] of tables) for (const [nom, ouvrir] of Object.entries(etats)) {
    for (const [cible, type] of [[NU, 'etendue'], [TACHE, 'etendue'], [FLOCON, 'gisement']]) {
      const b = banc({ notions, genre }); ouvrir(b);
      b.glisser(DEPART, cible);
      assert.deepEqual(b.soumis, [appeler(cible, type)], `${genre}, ${notions ? 'J2' : 'J1'}, ${nom} : l'Appel est posé`);
      rienDOuvert(b, nom);
    }
  }
});

test('155 (b), D1 : le même glisser relâché sur Azur ouvre l\'aperçu de la Morsure ; sans jeton libre, il pose la question', () => {
  const b = banc(); FEUILLES['feuille d\'une épingle'](b);
  b.glisser(DEPART, [78, 70]); assert.deepEqual(b.lances, [{ type: 'mordre', cible: 2, x: 78, y: 70 }]); assert.equal(b.etat().feuille, null);
  const q = banc({ monde: { jetons: { libres: 0 } } }); FEUILLES['feuille d\'une épingle'](q);
  q.glisser(DEPART, NU); assert.deepEqual([q.soumis, q.etat().question, q.etat().feuille], [[], { x: 40, y: 30, typeAppel: 'etendue' }, null]);
});

test('155 (b), D1 : la question ouverte, un nouveau glisser ou un flocon touché devient la cible de la question ; un toucher ailleurs l\'annule et le dit', () => {
  for (const notions of [null, ACTE]) {
    const ouvrir = () => { const b = banc({ notions, monde: { jetons: { libres: 0 } } }); b.glisser(DEPART, NU); assert.ok(b.etat().question); return b; };
    let b = ouvrir(); b.glisser(DEPART, TACHE); assert.deepEqual(b.etat().question, { x: 72, y: 30, typeAppel: 'etendue' }); assert.deepEqual(b.soumis, []);
    b = ouvrir(); b.clic(FLOCON); assert.deepEqual(b.etat().question, { x: 69, y: 52, typeAppel: 'gisement' });
    b = ouvrir(); b.clic([30, 40]); assert.equal(b.etat().question, null); assert.deepEqual(b.soumis, []); assert.equal(b.ligne(), MESSAGES_GESTE.questionFermee);
    // un jeton revenu entre-temps : le nouveau glisser pose l'Appel
    b = ouvrir(); b.trame({ jetons: { libres: 1 } }); b.glisser(DEPART, TACHE); assert.deepEqual(b.soumis, [appeler(TACHE, 'etendue')]); assert.equal(b.etat().question, null);
  }
});

test('155 (b), D1 : toucher un flocon ou une tache, une feuille ouverte, ferme et pose l\'Appel ; le sol nu ferme et dit comment appeler ; une autre épingle ouvre sa feuille (157 b) ; le corps ou un mur ferme seulement', () => {
  for (const [notions, etats] of [[null, FEUILLES], [ACTE, { ...FEUILLES, 'feuille d\'Azur': FEUILLES_J2['feuille d\'Azur'], 'panneau Pouls': FEUILLES_J2['panneau Pouls'] }]]) for (const [nom, ouvrir] of Object.entries(etats)) {
    const cas = `${notions ? 'J2' : 'J1'}, ${nom}`, loupe = nom.startsWith('loupe');
    if (!loupe) { const b = banc({ notions }); ouvrir(b); b.clic(FLOCON); assert.deepEqual(b.soumis, [appeler(FLOCON, 'gisement')], `${cas} : le flocon`); rienDOuvert(b, cas); }
    let b = banc({ notions }); ouvrir(b);
    if (loupe) { const l = b.etat().loupe, q = b.ecran(TACHE); assert.ok(Math.hypot(q.x - l.cx, q.y - l.cy) > LOUPE_RAYON, 'la tache est hors de la loupe'); }
    b.clic(TACHE); assert.deepEqual(b.soumis, [appeler(TACHE, 'etendue')], `${cas} : la tache`); rienDOuvert(b, cas);
    b = banc({ notions }); ouvrir(b); b.clic(NU);
    assert.deepEqual(b.soumis, [], `${cas} : le sol nu ne pose rien`); rienDOuvert(b, cas); assert.equal(b.ligne(), MESSAGES_GESTE.feuilleFermee, cas);
    for (const c of [EPINGLE, [50, 54], [52, 1]]) {
      b = banc({ notions }); ouvrir(b); b.attendre(600);   // pas deux touchers rapides (« d'abord »)
      if (loupe && Math.hypot(b.ecran(c).x - b.etat().loupe.cx, b.ecran(c).y - b.etat().loupe.cy) <= LOUPE_RAYON) continue;
      const laSienne = b.etat().feuille?.genre === 'epingle';
      b.clic(c); assert.deepEqual(b.soumis, [], `${cas} : ${c}`); assert.equal(b.ligne(), null, `${cas} : ${c}, la fermeture suffit`);
      if (c === EPINGLE && !laSienne) assert.deepEqual([b.etat().feuille?.genre, b.etat().loupe], ['epingle', null], `${cas} : la feuille de l'épingle touchée`);
      else rienDOuvert(b, cas);
    }
  }
});

test('155 (b) : aucun état ne perd un ordre sans un mot : aperçu, Lame armée, pioche, lecture, cible refusée', () => {
  let b = banc(); FEUILLES_J2['aperçu d\'un acte'](b);
  b.clic(FLOCON); assert.equal(b.annules.length, 1); assert.deepEqual(b.soumis, []); rienDOuvert(b, 'aperçu'); assert.equal(b.ligne(), MESSAGES_GESTE.apercuFerme);
  b = banc(); b.ctl.bouton('lame'); b.clic(TACHE); assert.deepEqual([b.soumis, b.etat().lame], [[], false]); assert.equal(b.ligne(), MESSAGES_GESTE.lameRangee);
  // la pioche ouverte : l'ordre attend, et l'écran le dit
  for (const geste of [c => c.glisser(DEPART, TACHE), c => c.clic(FLOCON)]) {
    b = banc(); b.trame({}, PIOCHE_OUVERTE); assert.ok(b.etat().pioche);
    geste(b); assert.deepEqual(b.soumis, []); assert.ok(b.etat().pioche); assert.equal(b.etat().message?.cle, 'piocheDabord');
  }
  // un doigt posé sur le corps plus de 0,35 s lit ; s'il glisse ensuite vers une cible, l'écran dit pourquoi rien n'est parti
  b = banc({ genre: 'doigt' }); b.p('bas', b.ecran([50, 54])); b.attendre(200); b.attendre(200); assert.ok(b.etat().lecture);
  b.p('bouge', b.ecran(TACHE)); b.attendre(20); b.p('haut', b.ecran(TACHE)); b.attendre(10);
  assert.deepEqual([b.soumis, b.etat().lecture], [[], null]); assert.equal(b.ligne(), MESSAGES_GESTE.lecture);
  // une simple lecture ne dit rien
  b = banc({ genre: 'doigt' }); b.p('bas', b.ecran(TACHE)); b.attendre(200); b.attendre(200); b.p('haut', b.ecran(TACHE)); b.attendre(10); assert.equal(b.ligne(), null);
  // [Remplacer] attend sa cible : sur un mur, la cause
  b = banc(); FEUILLES_J2['[Remplacer] en attente'](b); b.clic([52, 1]); assert.deepEqual(b.soumis, []); assert.equal(b.ligne(), MESSAGES_GESTE.mur);
  // le glisser parti hors du corps ferme et dit d'où partir
  b = banc(); FEUILLES['feuille d\'une épingle'](b); b.glisser([85, 40], [90, 30]); assert.equal(b.etat().feuille, null); assert.equal(b.ligne(), MESSAGES_GESTE.depart);
  // une coupe au bouton droit donnée pendant un aperçu : l'aperçu se ferme et celui de la coupe s'ouvre
  b = banc(); FEUILLES_J2['aperçu d\'un acte'](b); b.lances.length = 0; b.glisser([59, 48], [59, 56], 2);
  assert.equal(b.annules.length, 1); assert.deepEqual(b.lances, [{ type: 'couper', x0: 59, y0: 48, x1: 59, y1: 56 }]);
});
