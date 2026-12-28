// Sprint S1, lot S1-1b, paire T à l'écran (docs/v2/s1/SPEC.md § 3.2, § 3.3 point 1 et § 4.3, paire T ; décision 151 a et f) :
// la touche T pendant le glisser ou dans les 1,5 s après le relâcher, [Tenir] sur la feuille d'épingle, le disque de Z
// dessiné, le refus 34 dit en mots, la commande dans la table des notions (décision 90 e). Trames fabriquées, sans logique.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerControle } from '../src/interface/controle.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { creerLecteur, TYPES_EPINGLE, RAISONS, COMMANDES } from '../src/interface/lecteur-trame.js';
import { scene } from '../src/interface/lentilles.js';
import { feuilleDe } from '../src/interface/hud.js';
import { annonceRefus, RAISONS_ANNONCEES } from '../src/interface/textes/acte2.js';
import * as AUTOMATE from '../src/interface/automates/ecran.js';
import { RAYON_TENIR } from '../src/logique/tenir.js';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)];
const NOTIONS = ['appel', 'poussee', 'tenir'];
// le sol libre, sans rien ; une cellule du corps hors des flocons ; le flocon du départ, sous le corps
const SOL = [60, 34], MOI = [61, 52], FLOCON = [52, 52];
const j2 = { souches: [[1, 1, 60, 0, 0, 0, 1, CORPS.length, 0, 0]] };

function banc({ notions = NOTIONS, monde = {} } = {}) {
  const camera = creerCamera({ largeur: 104, hauteur: 104 });
  redimensionner(camera, 823, 707); poserBoite(camera, { cx: 58, cy: 50, rayon: 30 });
  const soumis = [], ctl = creerControle({ camera, notions, soumettre: c => soumis.push(c) }), lecteur = creerLecteur();
  let t = 1000, tic = 300;
  const b = {
    ctl, camera, soumis,
    trame(o = {}) { tic += o.memeTic ? 0 : 1; const v = lecteur.lire(trameEveil({ corps: CORPS, epingles: [], jetons: { libres: 2 }, tic, j2, ...monde, ...o })); ctl.trame(v); b.vue = v; return b; },
    ecran: ([x, y]) => versEcran(camera, x + 0.5, y + 0.5),
    attendre(ms) { t += ms; ctl.image(t, ms / 1000); return b; },
    p: (phase, q) => ctl.gestes.pointeur({ phase, id: 1, x: q.x, y: q.y, t, genre: 'souris', bouton: 0 }),
    glisser(de, a, avantLevee = () => {}) {
      const d = b.ecran(de), f = b.ecran(a);
      b.p('bas', d); for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }); }
      avantLevee(); b.p('haut', f); return b;
    },
    touche(code) { ctl.gestes.touche({ phase: 'bas', code, t, repete: false }); ctl.gestes.touche({ phase: 'haut', code, t, repete: false }); return b; },
  };
  return b.trame();
}

test('S1 § 3.2 : T pendant le glisser — l\'Appel part avec l\'ordre « tenir », sur son corps comme ailleurs ; T deux fois : l\'ordre par défaut ; notion fermée : T ne fait rien', () => {
  let b = banc(), r = null;
  b.glisser([56, 52], SOL, () => { b.touche('KeyT'); r = b.ctl.etat().ruban; });
  assert.equal(r.genre, 'tenir', 'le ruban le dit');
  assert.equal(r.valide, false, 'et dit que le sol ne convient pas');
  assert.deepEqual(b.soumis.map(c => [c.type, c.ordre]), [['appeler', 'tenir']], 'la logique tranche et refuse en mots');
  b = banc(); b.glisser([54, 50], MOI, () => { b.touche('KeyT'); r = b.ctl.etat().ruban; });
  assert.equal(r.valide, true);
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: MOI[0], y: MOI[1], typeAppel: 'etendue', ordre: 'tenir' }], 'relâché sur son corps');
  b = banc(); b.glisser([60, 52], FLOCON, () => b.touche('KeyT'));
  assert.deepEqual(b.soumis, [{ type: 'appeler', x: FLOCON[0], y: FLOCON[1], typeAppel: 'gisement', ordre: 'tenir' }], 'relâché sur le flocon couvert');
  b = banc(); b.glisser([56, 52], SOL, () => { b.touche('KeyT'); b.touche('KeyT'); });
  assert.equal(b.soumis.length, 1); assert.equal(b.soumis[0].ordre, undefined);
  b = banc({ notions: ['appel'] }); b.glisser([56, 52], SOL, () => b.touche('KeyT')); b.touche('KeyT');
  assert.equal(b.soumis.length, 1); assert.equal(b.soumis[0].ordre, undefined);
  // un ordre armé ne passe pas au glisser suivant
  b = banc(); b.glisser([54, 50], MOI, () => b.touche('KeyT')); b.trame(); b.attendre(3000); b.glisser([56, 52], SOL);
  assert.equal(b.soumis.at(-1).ordre, undefined);
});

test('S1 § 3.2 : T dans les 1,5 s après le relâcher — l\'épingle posée devient Tenir (remplacer, au même point), sans second jeton ; après 1,5 s, rien', () => {
  let b = banc(); b.glisser([56, 52], SOL);
  const [{ x, y }] = b.soumis, posee = { epingles: [{ numero: 7, x, y, t0: 301 }], jetons: { libres: 1 } };
  b.attendre(400).trame(posee); b.touche('KeyT');
  assert.deepEqual(b.soumis.slice(1), [{ type: 'remplacer', epingle: 7, x, y, ordre: 'tenir' }]);
  // l'épingle pas encore dans la trame : l'ordre attend la trame qui la montre
  b = banc(); b.glisser([56, 52], SOL); b.touche('KeyT');
  assert.equal(b.soumis.length, 1, 'rien avant la trame');
  b.trame(posee); assert.deepEqual(b.soumis.slice(1), [{ type: 'remplacer', epingle: 7, x, y, ordre: 'tenir' }]);
  b.trame(posee); assert.equal(b.soumis.length, 2, 'une fois');
  // relâché sur son corps, l'Appel est atteint aussitôt et son jeton rendu : l'épingle n'est plus là, T y pose Tenir. (Corrigé
  // avec le code : l'essai disait qu'un relâcher sur son corps ne pose aucun Appel ; cibleAppel n'est nul que sur un mur.)
  // (refondu, S1-2c3, décision 161 d : d'un point de ton corps à un autre, le glisser tient déjà le second ; T n'ajoute rien. Forme d'avant :
  // l'Appel du relâcher, puis T posait Tenir en second)
  b = banc(); b.glisser([54, 50], MOI); assert.deepEqual(b.soumis, [{ type: 'appeler', x: MOI[0], y: MOI[1], typeAppel: 'etendue', ordre: 'tenir' }]);
  b.attendre(1400).trame(); b.touche('KeyT'); assert.equal(b.soumis.length, 1);
  for (const cible of [SOL, MOI]) {
    b = banc(); b.glisser([54, 50], cible); const n = b.soumis.length;
    b.attendre(1600).trame(posee); b.touche('KeyT'); assert.equal(b.soumis.length, n, 'après 1,5 s');
  }
});

test('S1 § 3.2 : sans jeton libre, la question garde l\'ordre ; choisir une épingle la remplace par Tenir', () => {
  const b = banc({ monde: { epingles: [{ numero: 4, x: 72, y: 30, t0: 10 }], jetons: { libres: 0 } } });
  b.glisser([54, 50], MOI, () => b.touche('KeyT'));
  assert.deepEqual(b.soumis, []); assert.ok(b.ctl.etat().question);
  assert.equal(b.ctl.bouton('remplacer', 4), true);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 4, x: MOI[0], y: MOI[1], ordre: 'tenir' }]);
});

test('S1 § 3.2 : [Tenir] sur la feuille d\'une épingle posée — remplacer au même point avec l\'ordre ; absent d\'une épingle Tenir et sans la notion ; la feuille se ferme', () => {
  // (refondu, décision 155 d : la feuille lit le refus de la commande ; [Tenir] n'y est vif que sur ton corps ou un flocon, et une
  // épingle sur le sol le montre grisé, avec sa cause. Forme d'avant : l'épingle en (60, 40), sur le sol, où la commande est refusée 34)
  const sol = { numero: 3, x: 60, y: 40, t0: 100 }, e = { numero: 3, x: MOI[0], y: MOI[1], t0: 100 }, b = banc({ monde: { epingles: [e] } }), g = banc({ monde: { epingles: [sol] } });
  assert.equal(feuilleDe(g.vue, { genre: 'epingle', numero: 3, rang: 0 }, { notions: NOTIONS }).decisions.find(d => d.nom === 'tenir').inactif, true);
  const ouvrir = (c, q) => { const p = c.ecran([q.x, q.y]); c.p('bas', p); c.attendre(30); c.p('haut', p); assert.equal(c.ctl.etat().feuille?.genre, 'epingle'); };
  ouvrir(b, e);
  const f = feuilleDe(b.vue, { genre: 'epingle', numero: 3, rang: 0 }, { notions: NOTIONS });
  assert.deepEqual(f.decisions.map(d => [d.nom, d.texte]), [['lever', 'Lever'], ['remplacerEpingle', 'Remplacer'], ['tenir', 'Tenir'], ['poussee', 'Poussée']]);
  assert.equal(b.ctl.bouton('tenir'), true);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: MOI[0], y: MOI[1], ordre: 'tenir' }]);
  assert.equal(b.ctl.etat().feuille, null, 'la feuille se ferme après l\'action (§ 3.5)');
  // une épingle Tenir : sa feuille dit ce qu'elle garde ; ni [Tenir], ni [Poussée] sur le corps
  const t = banc({ monde: { epingles: [{ numero: 3, x: MOI[0], y: MOI[1], type: TYPES_EPINGLE.tenir, t0: 100 }, { numero: 5, x: 52, y: 52, type: TYPES_EPINGLE.tenir, t0: 100 }] } });
  const corps = feuilleDe(t.vue, { genre: 'epingle', numero: 3, rang: 0 }, { notions: NOTIONS }), flocon = feuilleDe(t.vue, { genre: 'epingle', numero: 5, rang: 1 }, { notions: NOTIONS });
  assert.deepEqual(corps.decisions.map(d => d.nom), ['lever', 'remplacerEpingle']);
  assert.deepEqual(flocon.decisions.map(d => d.nom), ['lever', 'remplacerEpingle', 'poussee']);
  assert.match(corps.vu[0], /^Tenir : ton corps · âge /); assert.match(flocon.vu[0], /^Tenir : flocon de classe \S+ · âge /);
  assert.match(corps.pourquoi.join(' '), /4 fois moins vite/); assert.match(flocon.pourquoi.join(' '), /après l.avoir atteint/);
  for (const x of [...corps.vu, ...corps.pourquoi, ...flocon.vu, ...flocon.pourquoi]) { const m = relever(x); assert.equal(m.length, 0, decrireManques(x, m)); }
  const s = banc({ notions: ['appel', 'poussee'], monde: { epingles: [e] } }); ouvrir(s, e);
  assert.equal(s.ctl.bouton('tenir'), false); assert.deepEqual(s.soumis, []);
  assert.deepEqual(feuilleDe(s.vue, { genre: 'epingle', numero: 3, rang: 0 }, { notions: ['appel', 'poussee'] }).decisions.map(d => d.nom), ['lever', 'remplacerEpingle', 'poussee']);
});

test('S1 § 3.3 : le disque de Z est dessiné autour d\'une épingle Tenir du corps (rayon 6 et une demi-cellule), pas autour des autres ni sur un flocon ; pendant le glisser avec T, sous le doigt', () => {
  const b = banc({ monde: { epingles: [{ numero: 3, x: MOI[0], y: MOI[1], type: TYPES_EPINGLE.tenir }, { numero: 5, x: 52, y: 52, type: TYPES_EPINGLE.tenir }, { numero: 6, x: 60, y: 40, type: TYPES_EPINGLE.etendue }] } });
  const s = scene(b.vue, b.ctl.etat(), b.camera), c = versEcran(b.camera, MOI[0] + 0.5, MOI[1] + 0.5);
  assert.deepEqual(s.epingles.map(e => e.type).sort(), ['etendue', 'tenir', 'tenir']);
  assert.equal(s.zones.length, 1, 'une seule zone : le flocon attire, il n\'a pas de Z');
  assert.ok(Math.hypot(s.zones[0].x - c.x, s.zones[0].y - c.y) < 1e-6);
  assert.ok(Math.abs(s.zones[0].r - (RAYON_TENIR + 0.5) * b.camera.echelle) < 1e-9);
  const d = banc(); let g = null, z = null;
  d.glisser([54, 50], MOI, () => { d.touche('KeyT'); g = scene(d.vue, d.ctl.etat(), d.camera); z = { ...g.zones[0] }; });
  // (refondu, S1-2c3, décision 161 d : le ruban d'un glisser corps à corps porte le mot de la visée. Forme d'avant : 'Tenir')
  assert.equal(g.ruban.texte, 'Tenir ce bras'); assert.ok(Math.abs(z.r - (RAYON_TENIR + 0.5) * d.camera.echelle) < 1e-9);
  assert.equal(scene(d.vue, d.ctl.etat(), d.camera).zones.length, 0, 'le glisser fini, l\'aperçu part');
});

test('S1 § 3.2 et 151 f : le refus 34 est annoncé au joueur en mots — ce qui s\'est passé et comment réparer ; celui d\'une rivale, non', () => {
  assert.ok(RAISONS_ANNONCEES.includes(RAISONS.ordreInvalide));
  const texte = annonceRefus(RAISONS.ordreInvalide);
  assert.match(texte, /Tenir/); assert.match(texte, /ton corps/); assert.match(texte, /flocon/);
  const m = relever(texte); assert.equal(m.length, 0, decrireManques(texte, m));
  const b = banc();
  b.trame({ evenements: [{ type: 'refus', a1: COMMANDES.appeler, a2: RAISONS.ordreInvalide, a3: 2 }] }); assert.equal(b.ctl.etat().refus, null);
  b.trame({ evenements: [{ type: 'refus', a1: COMMANDES.appeler, a2: RAISONS.ordreInvalide, a3: 1 }] }); assert.equal(b.ctl.etat().refus?.raison, RAISONS.ordreInvalide);
});

// (capture tenir-823-05-refus, lot S1-1b) la ligne du refus est seule sous le bandeau, entre l'Objectif et l'économie : à
// 823 × 707 il reste 316 px entre les deux panneaux, soit 42 caractères de 16 px (7,45 px par caractère, mesuré sur la
// capture : 82 caractères allaient de 107 à 718 px, sur les deux panneaux). La ligne est centrée sur l'écran, pas entre les
// panneaux : à 42 caractères elle mord de 14 px sur la marge vide de l'Objectif, sans toucher à son texte.
test('S1 § 3.3 : une annonce de refus tient entre les deux panneaux du haut à 823 × 707 — 42 caractères au plus, raison 34 comprise', () => {
  for (const [nom, raison] of Object.entries(RAISONS)) {
    const texte = annonceRefus(raison);
    assert.ok(texte.length <= 42, `${nom} : ${texte.length} caractères, « ${texte} »`);
  }
});

test('S1 § 2.6 et décision 90 e : l\'automate à l\'écran lit la notion tenir d\'une commande qui porte l\'ordre', () => {
  assert.equal(AUTOMATE.NOTIONS_COMMANDES.appeler, 'appel');
  assert.equal(AUTOMATE.notionDeCommandeEcran({ type: 'appeler', x: 1, y: 1, ordre: 'tenir' }), 'tenir');
  assert.equal(AUTOMATE.notionDeCommandeEcran({ type: 'remplacer', epingle: 1, x: 1, y: 1, ordre: 'tenir' }), 'tenir');
  assert.equal(AUTOMATE.notionDeCommandeEcran({ type: 'appeler', x: 1, y: 1, ordre: 'defaut' }), 'appel');
  assert.equal(AUTOMATE.notionDeCommandeEcran({ type: 'appeler', x: 1, y: 1, typeAppel: 'soin' }), 'soin');
  // et la joue par gestes : un glisser avec T, ou [Tenir] sur la feuille de l'épingle
  // (refondu, décision 155 d ; forme d'avant : l'épingle en (60, 40), sur le sol, où [Tenir] est maintenant grisé)
  const e = { numero: 3, x: 58, y: 52, t0: 100, type: TYPES_EPINGLE.etendue };
  for (const [d, geste] of [[{ type: 'appeler', x: MOI[0], y: MOI[1], typeAppel: 'etendue', ordre: 'tenir' }, { genre: 'touche', code: 'KeyT' }], [{ type: 'remplacer', epingle: 3, x: 58, y: 52, ordre: 'tenir' }, { genre: 'bouton', nom: 'tenir' }]]) {
    const b = banc({ monde: { epingles: [e], jetons: { libres: 1 } } });
    const automate = AUTOMATE.creerAutomateEcran({ controle: b.ctl, camera: b.camera, graine: 1, bruit: 0, notions: NOTIONS, decider: (o, sortie) => { sortie.length = 0; sortie.push(d); return 1; }, parGestes: true });
    b.trame({ tic: 659 }); automate.trame(b.vue);
    assert.deepEqual(automate.bilan().jouees, { [d.type]: 1 }, JSON.stringify(automate.bilan()));
    assert.deepEqual(b.soumis, [d]);
    assert.ok(automate.gestes().some(g => g.genre === geste.genre && (g.code ?? g.nom) === (geste.code ?? geste.nom)));
  }
});
