// Décision 155 (b) du cahier du J3, défaut D1 du joueur neuf de S1-1 (docs/v2/s1/neuf-s1-1.md § 2.2) : un Appel donné pendant
// qu'une feuille est ouverte se perdait sans un mot. La règle : un geste d'ordre (glisser du corps, toucher d'un flocon ; d'une tache
// aussi avant 254 b 2) ferme l'état ouvert et pose l'ordre ; un toucher qui ne vise rien ferme seulement ; aucun état ne perd un ordre sans un
// mot. Un cas par état de la table de src/interface/controle.js, à la table du J1 (Éveil) et à celle du J2. Trames fabriquées.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle, LOUPE_RAYON } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { COMMANDES, creerLecteur, EVENEMENTS, PL_BOUT, PL_BRAS, PL_TRAIT, RAISONS, TYPE_MORSURE } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { MESSAGES_GESTE } from '../src/interface/textes/ressenti.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { readFileSync } from 'node:fs';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame, soumettreJoueur } from '../src/jeu/partie.js';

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
    // (S1-2c1, décision 161 g) un jeton revenu entre-temps : l'Appel de la question part à la trame qui le rend, et l'écran le dit. Forme
    // d'avant : la question restait ouverte, le glisser suivant la fermait et posait son Appel, et celui de la question était perdu —
    // « b.trame({ jetons: { libres: 1 } }); b.glisser(DEPART, TACHE); assert.deepEqual(b.soumis, [appeler(TACHE, 'etendue')]) »
    b = ouvrir(); b.trame({ jetons: { libres: 1 } }); assert.deepEqual(b.soumis, [appeler(NU, 'etendue')]); assert.equal(b.etat().question, null); assert.equal(b.ligne(), MESSAGES_GESTE.ordreServi);
    // et le glisser qui suit, à un tic où un jeton est encore libre, pose le sien
    b.trame({ jetons: { libres: 1 } }); b.glisser(DEPART, TACHE); assert.deepEqual(b.soumis, [appeler(NU, 'etendue'), appeler(TACHE, 'etendue')]); assert.equal(b.etat().question, null);
  }
});

// (refondu, T2b-2, décision 260 a 3 : ce qui ne fait que fermer le dit. Forme d'avant, au corps, au mur et à sa propre épingle : aucune ligne, « la fermeture suffit »)
// (refondu, décision 254 b 2, lot T2b-20 : une tache ne se vise plus en fermant. Forme d'avant : « toucher un flocon ou une tache … ferme et pose l'Appel »)
test('155 (b), D1 : toucher un flocon, une feuille ouverte, ferme et pose l\'Appel ; une tache ou le sol nu ferme et dit comment appeler ; une autre épingle ouvre sa feuille (157 b) ; le corps ou un mur ferme, et le dit', () => {
  for (const [notions, etats] of [[null, FEUILLES], [ACTE, { ...FEUILLES, 'feuille d\'Azur': FEUILLES_J2['feuille d\'Azur'], 'panneau Pouls': FEUILLES_J2['panneau Pouls'] }]]) for (const [nom, ouvrir] of Object.entries(etats)) {
    const cas = `${notions ? 'J2' : 'J1'}, ${nom}`, loupe = nom.startsWith('loupe');
    if (!loupe) { const b = banc({ notions }); ouvrir(b); b.clic(FLOCON); assert.deepEqual(b.soumis, [appeler(FLOCON, 'gisement')], `${cas} : le flocon`); rienDOuvert(b, cas); }
    let b = banc({ notions }); ouvrir(b);
    if (loupe) { const l = b.etat().loupe, q = b.ecran(TACHE); assert.ok(Math.hypot(q.x - l.cx, q.y - l.cy) > LOUPE_RAYON, 'la tache est hors de la loupe'); }
    b.clic(TACHE); assert.deepEqual(b.soumis, [], `${cas} : la tache`); rienDOuvert(b, cas); assert.equal(b.ligne(), MESSAGES_GESTE.feuilleFermee, cas); b.clic(TACHE); assert.deepEqual(b.soumis, [appeler(TACHE, 'etendue')], `${cas} : la tache, touchée de nouveau`);
    b = banc({ notions }); ouvrir(b); b.clic(NU);
    assert.deepEqual(b.soumis, [], `${cas} : le sol nu ne pose rien`); rienDOuvert(b, cas); assert.equal(b.ligne(), MESSAGES_GESTE.feuilleFermee, cas);
    for (const c of [EPINGLE, [50, 54], [52, 1]]) {
      b = banc({ notions }); ouvrir(b); b.attendre(600);   // pas deux touchers rapides (« d'abord »)
      if (loupe && Math.hypot(b.ecran(c).x - b.etat().loupe.cx, b.ecran(c).y - b.etat().loupe.cy) <= LOUPE_RAYON) continue;
      const laSienne = b.etat().feuille?.genre === 'epingle';
      b.clic(c); assert.deepEqual(b.soumis, [], `${cas} : ${c}`); assert.equal(b.ligne(), c === EPINGLE && !laSienne ? null : c[1] === 1 ? MESSAGES_GESTE.mur : MESSAGES_GESTE.feuilleFermeeIci, `${cas} : ${c}, la fermeture se dit`);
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

// ---------------------------------------------------------------- 157 (h) : l'Appel qui suit un Lever
// Défaut N2 (bloquant) du second joueur neuf de S1-1 : à la pause, [Lever] puis un glisser ouvraient « Remplacer quelle épingle ? » avec
// l'épingle qu'on venait de lever ; la choisir perdait l'Appel (« Cette épingle n'est plus là »). La règle : un jeton qui revient tout
// seul (épingle levée à l'instant, verrou sans cible) prend l'Appel, qui part quand il est libre ; la question ne propose jamais une
// épingle déjà levée.
const DEUX = [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 4, x: 40, y: 60, t0: 200 }];
test('157 (h), N2 : un Appel donné juste après [Lever], à temps arrêté, attend le jeton levé et part dès qu\'il est libre ; aucune question ; la toile le montre et la ligne le dit', () => {
  for (const notions of [null, ACTE]) {
    const plein = { epingles: DEUX, jetons: { libres: 0 } }, b = banc({ notions, monde: plein });
    b.clic(EPINGLE); assert.ok(b.ctl.bouton('lever'));
    // sa feuille refermée puis rouverte au même tic : elle part déjà, [Lever] ne la lève pas deux fois
    b.ctl.bouton('fermer'); b.clic(EPINGLE); assert.equal(b.ctl.bouton('lever'), false); b.ctl.bouton('fermer');
    b.glisser(DEPART, NU);
    assert.deepEqual([b.soumis, b.etat().question], [[{ type: 'rappeler', epingle: 3 }], null]);
    assert.ok(b.etat().attendus.some(a => a.genre === 'appel' && a.x === 40 && a.y === 30), 'la toile montre l\'Appel noté');
    b.attendre(4000); assert.equal(b.ligne(), MESSAGES_GESTE.appelDu, 'la ligne le dit tant qu\'il attend');
    // la levée prise au tic : un jeton verrouillé, puis libre
    const verrou = { epingles: [DEUX[1]], jetons: { libres: 0, verrous: [{ fin: 340 }] } };
    for (let k = 0; k < 5; k++) b.trame(verrou);
    assert.equal(b.soumis.length, 1); assert.ok(b.etat().attendus.some(a => a.genre === 'appel'), 'encore montré, tic après tic');
    b.trame({ epingles: [DEUX[1]], jetons: { libres: 1 } });
    assert.deepEqual(b.soumis.slice(1), [appeler(NU, 'etendue')]);
    b.trame({ epingles: [DEUX[1], { numero: 5, x: 40, y: 30, t0: 300 }], jetons: { libres: 0 } });
    assert.equal(b.soumis.length, 2, 'une seule fois'); assert.deepEqual(b.etat().attendus, []); assert.equal(b.ligne(), null);
  }
});

test('157 (h), N2 : un verrou sans cible prend aussi l\'Appel ; un verrou déjà promis, non ; la question ne propose pas l\'épingle levée, et la toucher ne perd pas l\'Appel', () => {
  const v1 = { epingles: [DEUX[0]], jetons: { libres: 0, verrous: [{ fin: 340 }] } };
  let b = banc({ monde: v1 }); b.clic(TACHE);
  assert.deepEqual([b.soumis, b.etat().question], [[], null]); assert.equal(b.etat().message.cle, 'appelDu');
  // un second Appel : plus de jeton à venir, la question
  b.glisser(DEPART, NU); assert.deepEqual(b.etat().question, { x: 40, y: 30, typeAppel: 'etendue' });
  b = banc({ monde: { ...v1, jetons: { libres: 0, verrous: [{ fin: 340, x: 30, y: 30, type: 'etendue' }] } } });
  b.clic(TACHE); assert.deepEqual(b.etat().question, { x: 72, y: 30, typeAppel: 'etendue' });
  // trois jetons, une levée, deux Appels : le second ouvre la question, sans l'épingle levée
  b = banc({ monde: { epingles: DEUX, jetons: { libres: 0 } } }); b.clic(EPINGLE); b.ctl.bouton('lever');
  b.glisser(DEPART, NU); b.glisser(DEPART, TACHE); assert.ok(b.etat().question);
  const m = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707), notions: ACTE });
  assert.deepEqual(m.question.epingles.map(e => e.numero), [4]);
  assert.equal(b.ctl.bouton('remplacer', 3), false); assert.ok(b.etat().question, 'elle n\'est plus à remplacer : la question reste');
  b.clic(EPINGLE); assert.ok(b.etat().question, 'touchée sur la carte : la question reste');
  assert.ok(b.ctl.bouton('remplacer', 4)); assert.deepEqual(b.soumis.at(-1), { type: 'remplacer', epingle: 4, x: 72, y: 30 });
});

test('157 (h) : un Appel noté s\'abandonne en le disant si le jeton ne vient pas, s\'oublie dans une partie neuve ; une Morsure demandée après [Lever] attend de même', () => {
  const v1 = { epingles: [DEUX[0]], jetons: { libres: 0, verrous: [{ fin: 340 }] } };
  let b = banc({ monde: v1 }); b.clic(TACHE);
  for (let k = 0; k <= 120; k++) b.trame(k < 30 ? {} : { epingles: DEUX, jetons: { libres: 0 } });
  assert.deepEqual([b.soumis, b.etat().attendus], [[], []]); assert.equal(b.ligne(), MESSAGES_GESTE.appelAbandonne);
  b = banc({ monde: v1 }); b.clic(TACHE); b.trame({ tic: 5 }); assert.deepEqual([b.etat().attendus, b.etat().message], [[], null]);
  b = banc({ monde: { epingles: DEUX, jetons: { libres: 0 } } }); b.clic(EPINGLE); b.ctl.bouton('lever');
  b.glisser(DEPART, [78, 70]); assert.deepEqual([b.etat().question, b.etat().message?.cle], [null, 'morsureDue']);
  b.trame({ epingles: [DEUX[1]], jetons: { libres: 0, verrous: [{ fin: 340 }] } }); b.trame({ epingles: [DEUX[1]], jetons: { libres: 1 } });
  assert.deepEqual(b.lances, [{ type: 'mordre', cible: 2, x: 78, y: 70 }]);
});

test('157 (h), N2 : en vraie partie (Éveil, graine 4), deux Appels, [Lever], un glisser à la pause : la troisième épingle est posée un pouls plus tard, aucun refus', () => {
  const lieu = JSON.parse(readFileSync(new URL('../src/logique/lieux/eveil.json', import.meta.url), 'utf8')), P = creerPartie(lieu, { graine: 4 }), lecteur = creerLecteur();
  const M = mondeDe(P), camera = creerCamera({ largeur: M.L, hauteur: M.H }); redimensionner(camera, 823, 707); poserBoite(camera, { cx: M.L / 2, cy: M.H / 2, rayon: 50 });
  const ctl = creerControle({ camera, soumettre: c => soumettreJoueur(P, c) }); let t = 0;
  const voir = () => { const T = prendreTrame(P); if (!T) return; const v = lecteur.lire(T.buffer); ctl.trame(v); rendreTrame(P, T.buffer); return v; };
  const tirer = (x, y) => { const c = M.organismes[1].etat.coeurs[0].cellule, d = versEcran(camera, c % M.L + 0.5, Math.floor(c / M.L) + 0.5), f = versEcran(camera, x + 0.5, y + 0.5);
    for (const [phase, q] of [['bas', d], ['bouge', f], ['haut', f]]) { ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 20; ctl.image(t, 0.02); } };
  avancerPartie(P, 1); let v = voir(); assert.ok(v);
  tirer(70, 40); avancerPartie(P, 1); voir(); tirer(36, 62); avancerPartie(P, 1); v = voir();
  const posees = () => Array.from({ length: 6 }, (_, k) => Array.from(v.epingles.slice(k * 5, k * 5 + 5))).filter(l => l[0] >= 0);
  assert.equal(posees().length, 2, 'deux épingles');
  const n = posees().find(l => l[1] === 36)[0], q = versEcran(camera, 36.5, 62.5);
  ctl.gestes.pointeur({ phase: 'bas', id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }); t += 20; ctl.gestes.pointeur({ phase: 'haut', id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 });
  assert.equal(ctl.etat().feuille?.numero, n); assert.ok(ctl.bouton('lever'));
  tirer(60, 75); assert.equal(ctl.etat().question, null);
  for (let k = 0; k < 75; k++) { avancerPartie(P, 1); v = voir(); }
  assert.deepEqual(posees().map(l => [l[1], l[2]]), [[70, 40], [60, 75]]);
});

// ---------------------------------------------------------------- 160 : un ordre donné n'est jamais perdu
// Décision 160 du J3, trois ordres perdus du troisième joueur neuf (version en ligne 4cf15a4) : un Appel derrière une Poussée donnée à
// la pause (Détour, 2:50), un Appel derrière un [Lever] (Premier contact, 3:12), un Appel posé par une Lame que l'écran disait armée.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-160.mjs.
// (refondu à la décision 172 (c), point 2 : la trame dit où la Lame porte, champ 53 ; la Morsure posée au tic 200 a pris, et son bras, d'Azur, de x 72 à
// 84, est ouvert au trait. Forme d'avant : sans ce champ ; l'écran ne jugeait la place d'aucune coupe dès qu'une Morsure était posée)
const BRAS = (x, y) => (y === 70 && x >= 72 && x <= 84 ? PL_TRAIT | PL_BOUT | PL_BRAS : 0);
const AVEC_MORSURE = { epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }, { numero: 4, x: 72, y: 70, type: TYPE_MORSURE, t0: 200 }], s1: { porteeLame: BRAS } };
const pousserVers = b => { b.clic(EPINGLE); assert.ok(b.ctl.bouton('poussee')); assert.ok(b.ctl.bouton('confirmer')); };
const POUSSEE = { type: 'pousser', epingle: 3 };

test('160 (a) : à la pause, une Poussée confirmée prend le jeton libre ; l\'Appel qui suit est noté, montré, et part quand ce jeton revient', () => {
  const b = banc(); pousserVers(b); b.glisser(DEPART, NU);
  assert.deepEqual([b.soumis, b.etat().question, b.etat().message?.cle], [[POUSSEE], null, 'appelDu']);
  assert.ok(b.etat().attendus.some(a => a.genre === 'appel' && a.x === 40 && a.y === 30), 'la toile le montre');
  // la Poussée prise : son jeton immobilisé un pouls
  const prise = { jetons: { libres: 0, verrous: [{ fin: b.vue.tic + 61 }] } };
  for (let k = 0; k < 5; k++) b.trame(prise);
  assert.equal(b.soumis.length, 1); b.trame({ jetons: { libres: 1 } });
  assert.deepEqual(b.soumis.slice(1), [appeler(NU, 'etendue')]);
});

test('160 (a) : une Morsure ou une coupe chez Azur prend le jeton libre et le garde : l\'Appel qui suit ouvre la question ; avec deux jetons libres, il part ; une coupe de son corps n\'en prend pas', () => {
  const mordre = b => { b.glisser(DEPART, [78, 70]); assert.ok(b.ctl.bouton('confirmer')); assert.equal(b.soumis.at(-1).type, 'mordre'); };
  const couperAzur = b => { b.ctl.bouton('lame'); b.glisser([78, 67], [78, 73]); assert.ok(b.ctl.bouton('confirmer')); assert.equal(b.soumis.at(-1).cible, 2); };
  const couperMoi = b => { b.ctl.bouton('lame'); b.glisser([60, 49], [60, 55]); assert.ok(b.ctl.bouton('confirmer')); assert.equal(b.soumis.at(-1).type, 'couper'); };
  for (const [nom, ordre] of [['Morsure', mordre], ['coupe chez Azur', couperAzur]]) {
    let b = banc({ monde: AVEC_MORSURE }); ordre(b); b.glisser(DEPART, NU);
    assert.equal(b.soumis.length, 1, nom); assert.deepEqual(b.etat().question, { x: 40, y: 30, typeAppel: 'etendue' }, nom);
    b = banc({ monde: { ...AVEC_MORSURE, jetons: { libres: 2 } } }); ordre(b); b.glisser(DEPART, NU);
    assert.deepEqual(b.soumis.slice(1), [appeler(NU, 'etendue')], `${nom}, deux jetons`);
  }
  const b = banc(); couperMoi(b); b.glisser(DEPART, NU); assert.deepEqual(b.soumis.slice(1), [appeler(NU, 'etendue')]);
});

test('160 (a) : le dernier jeton parti avec un Appel, une Poussée et une Lame chez Azur sont refusées tout de suite, sans aperçu ; la trame qui montre l\'Appel remet le compte à elle', () => {
  const b = banc({ monde: AVEC_MORSURE }); b.glisser(DEPART, NU); assert.equal(b.soumis.length, 1);
  b.clic(EPINGLE); assert.equal(b.ctl.bouton('poussee'), false);
  assert.deepEqual([b.lances, b.etat().fantome, b.etat().refus?.commande, b.etat().refus?.raison], [[], null, COMMANDES.pousser, RAISONS.aucunJeton]);
  b.ctl.bouton('fermer'); b.ctl.bouton('lame'); b.glisser([78, 67], [78, 73]);
  assert.deepEqual([b.lances, b.etat().lame, b.etat().refus?.commande, b.etat().refus?.raison], [[], false, COMMANDES.couper, RAISONS.aucunJeton]);
  b.trame({ epingles: [...AVEC_MORSURE.epingles, { numero: 5, x: 40, y: 30, t0: 300 }], jetons: { libres: 1 } });
  b.clic(EPINGLE); assert.ok(b.ctl.bouton('poussee')); assert.equal(b.lances.length, 1);
});

test('160 (b) : une Morsure posée, un trait de Lame que l\'aperçu ou la règle refuse pour sa place laisse la Lame armée, comme la ligne le dit : le trait suivant coupe, et le bouton la range', () => {
  const tracer = b => b.glisser([78, 67], [78, 73]);
  for (const raison of [RAISONS.horsTerritoire, RAISONS.invalide]) {
    // l'aperçu (champ 45)
    let b = banc({ monde: AVEC_MORSURE }); b.ctl.bouton('lame'); tracer(b); assert.equal(b.lances.length, 1); assert.equal(b.etat().lame, false);
    b.trame({ j3: { apercuActe: [COMMANDES.couper, 2, 0, 0, 0, 0, 0, raison] } });
    assert.deepEqual([b.etat().fantome, b.etat().lame, b.etat().refus?.raison], [null, true, raison]); assert.match(b.ligne(), /La Lame reste armée/);
    tracer(b); assert.deepEqual([b.lances.length, b.lances.at(-1).type, b.soumis], [2, 'couper', []], 'le trait suivant coupe : aucun Appel');
    // la règle, après [Confirmer]
    b = banc({ monde: AVEC_MORSURE }); b.ctl.bouton('lame'); tracer(b); assert.ok(b.ctl.bouton('confirmer'));
    b.trame({ evenements: [{ type: EVENEMENTS.refus, a1: COMMANDES.couper, a2: raison, a3: 0 }] });
    assert.deepEqual([b.etat().lame, b.etat().refus?.raison], [true, raison]); assert.match(b.ligne(), /La Lame reste armée/);
    b.ctl.bouton('lame'); assert.equal(b.etat().lame, false, 'le bouton la range'); b.glisser(DEPART, NU); assert.deepEqual(b.soumis.slice(1), [appeler(NU, 'etendue')]);
  }
  // un refus sans rapport avec la place ne l'arme pas
  const b = banc({ monde: AVEC_MORSURE }); b.ctl.bouton('lame'); tracer(b); b.trame({ j3: { apercuActe: [COMMANDES.couper, 2, 0, 0, 0, 0, 0, RAISONS.coeur] } }); assert.equal(b.etat().lame, false);
});

test('160 (b) : un [Trancher] de feuille refusé pour sa place n\'arme pas la Lame, et sa ligne ne dit pas qu\'elle reste armée', () => {
  const b = banc({ monde: AVEC_MORSURE }); b.clic([59, 52]); assert.ok(b.ctl.bouton('trancher')); assert.equal(b.lances.length, 1);
  b.trame({ j3: { apercuActe: [COMMANDES.couper, 1, 0, 0, 0, 0, 0, RAISONS.invalide] } });
  assert.deepEqual([b.etat().fantome, b.etat().lame, b.etat().refus?.raison], [null, false, RAISONS.invalide]);
  assert.ok(b.ligne()); assert.doesNotMatch(b.ligne(), /Lame/);
  // la règle, après [Confirmer] : la feuille est fermée, un trait de Lame l'a précédé
  const c = banc({ monde: AVEC_MORSURE }); c.ctl.bouton('lame'); c.glisser([78, 67], [78, 73]); assert.ok(c.ctl.bouton('confirmer'));
  c.trame(); c.clic([59, 52]); assert.ok(c.ctl.bouton('trancher')); assert.ok(c.ctl.bouton('confirmer')); assert.equal(c.etat().feuille, null);
  c.trame({ evenements: [{ type: EVENEMENTS.refus, a1: COMMANDES.couper, a2: RAISONS.invalide, a3: 0 }] });
  assert.deepEqual([c.etat().lame, c.etat().refus?.raison], [false, RAISONS.invalide]); assert.doesNotMatch(c.ligne(), /Lame/);
});

test('160 (c) : [Lever] ferme la feuille de l\'épingle : le toucher suivant du sol nu pose l\'Appel, au lieu de la fermer', () => {
  for (const notions of [null, ACTE]) {
    const b = banc({ notions, monde: { jetons: { libres: 1 } } }); b.clic(EPINGLE); assert.ok(b.ctl.bouton('lever'));
    assert.equal(b.etat().feuille, null); b.clic(NU);
    assert.deepEqual(b.soumis, [{ type: 'rappeler', epingle: 3 }, appeler(NU, 'etendue')]);
    // Suppr sur la feuille ouverte fait de même
    const c = banc({ notions }); c.clic(EPINGLE); c.ctl.gestes.touche({ phase: 'bas', code: 'Delete', t: 2000, repete: false }); assert.equal(c.etat().feuille, null);
  }
});
