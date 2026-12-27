// Décision 211 (a) du cahier du J3 (§ 0.93, lot T2b-1d) : le trait vient au survol. L'aperçu de 205 (c) ne vivait qu'au glisser depuis le corps, à la croix et sous un ordre armé ; le geste le plus
// courant, un clic, n'en avait aucun, et la carte « Hors de ton corps, Stock 0 S » s'ouvrait à la place. À la souris, sans ordre armé, rien d'ouvert :
// - si le clic poserait un Appel, son trait se dessine, celui du glisser, avec les mêmes mots de refus ; si le clic ferait autre chose, aucun trait d'Appel ; recoudre montre son passage ;
// - sans Appel libre, l'écran dit avant le clic ce que le clic dirait ; la carte de lecture ne s'ouvre plus sur le sol nu ;
// - au doigt, rien ne change.
// 211-2 : l'aperçu d'un Appel a sa toile à lui (survol.js), sous celle des épingles et des cœurs, et son mot au-dessus : la souris qui court ne refait ni la toile ni les panneaux.
// Le critère 211-1, deux mille points de la vraie table : tools/sondes/survol-211.mjs (sa fumée : tests/sondes-t2b1d.test.mjs) ; 211-2 et 211-3, sur la vraie page : docs/v2/s1/lot-t2b-1d.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TYPES_EPINGLE, PL_SANS_APPEL } from '../src/logique/trame-format.js';
import { creerAlea } from '../src/logique/alea.js';
import * as PASSAGE from '../src/interface/passage-appel.js';
import { PS_SOMMETS } from '../src/interface/lecteur-trame.js';
import { scene as toile, creerLentilles, etiquettesScene } from '../src/interface/lentilles.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { versEcran } from '../src/interface/camera.js';
import { creerSurvol } from '../src/interface/survol.js';
import { creerHud, disposition, modeleHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { casesBarre } from '../src/interface/ordres.js';
import { creerDocument, role } from './aides/dom.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { banc, resume, appeler, TOUT, CORPS, AZUR, DEPART, FLOCON, NU, EPINGLE, CORPS_NU, TACHE, MUR } from './aides/ordres-s2c1.mjs';

const neuf = (o = {}) => banc({ appelDroit: true, ...o });
const vise = b => b.etat().visee?.trait ?? null, mot = b => b.etat().visee?.mot ?? null;
const passage = (v, [x, y]) => { const S = new Int32Array(2 * PS_SOMMETS), n = PASSAGE.apercuAppel(v, x, y, S); return PASSAGE.traitDePassage(S, n); };
const peindre = (b, plus = {}) => toile(b.vue, b.etat(), b.camera, { u1: true, ...plus });
/** La page autour du banc `b` : la peau, la toile des lentilles et ce que survol.js y met ; `image()` fait ce que la page fait à chaque image. */
function page(b) {
  const document = creerDocument(), racine = document.createElement('div'), [peau, sous] = ['c', 'lentilles'].map(id => { const c = document.createElement('canvas'); c.id = id; racine.appendChild(c); return c; }), survol = creerSurvol({ document, racine, sous, densite: () => 1 });
  return { racine, peau, sous, survol, image: (refait = false, scene = null, eviter = []) => survol.image(b.etat(), b.camera, 1, eviter, scene, refait) };
}
/** Ce que l'aperçu montre : ses chemins, sa bulle. */
const montre = b => { const q = page(b), o = q.image(); return { chemins: o?.chemins ?? [], bulle: o?.bulle ?? null, page: q }; };
/** Un corps et sa part détachée, dont ne part aucun Appel (155 f), comme la trame le dit. */
const detachee = part => ({ corps: [...CORPS, ...part], delie: { n: 1, x: 2 }, s1: { porteeLame: (x, y) => (part.some(([a, b]) => a === x && b === y) ? PL_SANS_APPEL : 0) } });
/** Le survol, puis le clic au même point, à la même trame, sur le même écran : ce que l'aperçu montrait, et les commandes parties. */
const survoler = (b, c) => { b.survol(c); const v = b.etat().visee, r = { visee: v, trait: v?.trait ?? null, vue: b.vue }; b.clic(c); return { ...r, soumis: b.soumis.slice() }; };

test('211 (a) : la souris sur le sol nu, sans rien d\'armé ni d\'ouvert — le trait de l\'Appel que le clic poserait, du bras qui servira, sans un mot de plus ; le clic le pose là. Avant, aucun trait', () => {
  const b = neuf(), r = survoler(b, NU);
  assert.deepEqual(r.trait, passage(r.vue, NU)); assert.ok(r.trait.length >= 4); assert.equal(r.visee.mot, null); assert.equal(r.visee.refus, false);
  assert.deepEqual(r.soumis, [appeler(NU, 'etendue')]); assert.equal(vise(b), null, 'le clic parti, l\'aperçu s\'en va');
  // dessiné : un chemin d'or au sol, sans bulle
  const d = neuf(); d.survol(NU); const o = montre(d); assert.deepEqual([o.chemins.length, o.chemins[0].genre, o.bulle], [1, 'appel', null]);
  // un flocon et une tache aussi : la cible du clic, à l'aimant près
  for (const c of [TACHE, [64.95, 48.2]]) { const q = survoler(neuf(), c); assert.equal(q.soumis.length, 1, `${c}`); assert.deepEqual(q.trait, passage(q.vue, [q.soumis[0].x, q.soumis[0].y]), `${c}`); }
});

test('211 (a) : la souris court, le trait la suit ; il s\'efface quand elle sort de la table ou passe sur un bouton, et revient avec elle', () => {
  const b = neuf(); b.survol(NU); const un = vise(b); b.survol([44, 24]); assert.notDeepEqual(vise(b), un); assert.deepEqual(vise(b).slice(-2), [44, 24]);
  b.p('annule', b.ecran([44, 24]), -1); b.attendre(20); assert.equal(b.etat().visee, null);
  b.survol(NU); assert.deepEqual(vise(b), un);
  // la même cellule : le même trait, sans le refaire ; et rien ne se refait quand rien ne change
  b.survol([NU[0] + 0.2, NU[1] + 0.3]); assert.equal(vise(b), b.etat().visee.trait); const v = b.etat().visee, n = b.ctl.version(); for (let k = 0; k < 3; k++) { b.ctl.etiquettes(null, null, null); b.attendre(20); } assert.equal(b.etat().visee, v); assert.equal(b.ctl.version(), n, 'à la pause, la toile ne se redessine pas sans fin');
});

test('211 (a) : si le clic ferait autre chose, aucun trait — une épingle, un cœur, ton corps, un mur, le dehors, Azur, un mot de la carte, un flocon déjà appelé', () => {
  const rien = (nom, b, c, fait) => { const r = survoler(b, c); assert.equal(r.visee, null, nom); assert.deepEqual(r.soumis, [], nom); if (fait) assert.equal(resume(b), fait, nom); };
  rien('une épingle', neuf(), EPINGLE, 'feuille epingle'); rien('le cœur', neuf(), [52, 52], 'feuille coeur'); rien('une structure', neuf(), CORPS_NU, 'feuille structure');
  rien('un mur', neuf(), MUR, 'repos'); rien('le dehors', neuf(), [-3, 40], 'repos'); rien('Azur', neuf(), [78, 70], 'feuille rivale');
  const flocon = { gisements: [{ numero: 5, x: 40, y: 34, reste: 200, resteInitial: 250, rayon: 5 }], epingles: [{ numero: 3, x: 40, y: 34, t0: 100, type: TYPES_EPINGLE.gisement }] };
  rien('un flocon déjà appelé', neuf({ monde: flocon }), [43, 36], 'feuille epingle');
  // son Appel vient de partir, la trame ne le montre pas encore : le clic dit qu'il y va déjà. (Refondu, T2b-11 : dans sa feuille, avec [Lever]. Forme d'avant : le message 'dejaAppele')
  const d = neuf({ monde: { jetons: { libres: 2 } } }); d.clic(FLOCON); assert.equal(d.soumis.length, 1); d.soumis.length = 0; d.survol(FLOCON); assert.equal(d.etat().visee, null); d.clic(FLOCON); assert.deepEqual([d.soumis, resume(d)], [[], 'feuille attendue']);
  // (T2b-11) au bord du même flocon, hors de l'épingle en route : sa feuille aussi, et aucun trait
  const e = neuf({ monde: { ...flocon, epingles: [], jetons: { libres: 2 } } }); e.clic([40, 34]); assert.equal(e.soumis.length, 1); e.soumis.length = 0; e.survol([43, 37]); assert.equal(e.etat().visee, null); e.clic([43, 37]); assert.deepEqual([e.soumis, resume(e)], [[], 'feuille attendue']);
  // le mot « Azur » de la carte, posé loin d'elle sur le sol
  const b = neuf(), p = b.ecran(NU); b.ctl.etiquettes({ x: 700, y: 600, r: 30, repere: false, etiquette: { x: p.x, y: p.y, l: 60, h: 20, cachee: false } }); rien('le mot « Azur »', b, NU, 'feuille rivale');
});

test('211 (a) : ce qui est armé ou ouvert garde sa règle — une feuille, la Lame, la question, une Route que Maj commencerait : aucun trait d\'Appel au survol', () => {
  const f = neuf(); f.clic([52, 52]); assert.equal(resume(f), 'feuille coeur'); f.survol(NU); assert.equal(f.etat().visee, null);
  const l = neuf(); l.ordre('lame'); l.survol(NU); assert.equal(l.etat().visee, null);
  const q = neuf({ monde: { jetons: { libres: 0 } } }); q.clic(NU); assert.equal(resume(q), 'question'); q.survol([44, 24]); assert.equal(q.etat().visee, null);
  // Maj tenue : le clic pose le premier jalon d'une Route, pas un Appel ; relâchée, le trait revient sans que la souris bouge
  const m = neuf(); m.survol(NU); assert.ok(vise(m)); m.majBas(); m.attendre(20); assert.equal(m.etat().visee, null); m.survol([41, 30]); assert.equal(m.etat().visee, null); m.majHaut(); assert.ok(vise(m));
  const r = neuf(); r.majBas(); r.survol(NU); assert.equal(r.etat().visee, null); r.clic(NU); assert.deepEqual([r.soumis, r.etat().jalons], [[], [NU]]);
  // Maj enfoncée ou relâchée hors de la page : la souris qui bouge le dit seule
  const h = neuf(); h.survol(NU); assert.ok(vise(h)); const g = h.ecran([41, 30]), bouger = maj => { h.ctl.gestes.pointeur({ phase: 'bouge', id: 1, x: g.x, y: g.y, t: 2000, genre: 'souris', bouton: -1, maj }); h.attendre(20); };
  bouger(true); assert.equal(h.etat().visee, null); bouger(false); assert.ok(vise(h));
  // là où Maj ne commence aucune Route, le clic pose un Appel : le trait reste
  const s = neuf({ notions: ['appel', 'priorite'] }); s.majBas(); const c = survoler(s, NU); assert.ok(c.trait); assert.deepEqual(c.soumis, [appeler(NU, 'etendue')]);
});

test('211 (a) : les mots de refus du glisser — « Trop loin » sans trait, « À la limite de ta portée » sur un trait gris ; plus près, plus un mot', () => {
  const monde = { corps: segment(10, 45, 14, 45), coeurs: [{ x: 12, y: 45, tresor: [30, 0, 0], plafond: [60, 0, 0] }], etrangers: [], epingles: [] }, b = neuf({ monde });
  b.survol([90, 45]); assert.deepEqual([mot(b), b.etat().visee.refus, vise(b)], ['Trop loin', true, null]); { const o = montre(b); assert.deepEqual([o.bulle.texte, o.bulle.refus, o.chemins.length], ['Trop loin', true, 0]); }
  b.survol([77, 45]); assert.deepEqual([mot(b), b.etat().visee.refus, b.etat().visee.limite, vise(b)], ['À la limite de ta portée', false, true, [14, 45, 77, 45]]); { const o = montre(b); assert.deepEqual([o.chemins[0].genre, o.bulle.texte, o.bulle.refus], ['limite', 'À la limite de ta portée', false]); }
  b.survol([60, 45]); assert.deepEqual([mot(b), b.etat().visee.limite, vise(b)], [null, false, [14, 45, 60, 45]]);
});

test('211 (a) : sans Appel libre, le mot du clic avant le clic, et aucun trait ; un Appel qui revient dans la seconde se note : son trait', () => {
  const b = neuf({ monde: { jetons: { libres: 0 } } }), r = survoler(b, NU); assert.deepEqual([r.visee.mot, r.visee.refus, r.trait, r.soumis], ['Remplacer quelle épingle ?', false, null, []]); assert.equal(resume(b), 'question');
  { const c = neuf({ monde: { jetons: { libres: 0 } } }); c.survol(NU); const o = montre(c); assert.deepEqual([o.bulle.texte, o.bulle.refus, o.chemins.length], ['Remplacer quelle épingle ?', false, 0]); c.survol(EPINGLE); assert.equal(c.etat().visee, null, 'une épingle : sa feuille s\'ouvre'); }
  // le dernier Appel libre vient de partir, au même tic : le mot aussi
  const d = neuf(); d.clic(NU); d.survol([44, 24]); assert.equal(mot(d), 'Remplacer quelle épingle ?');
  // une épingle levée à ce tic : son Appel revient, le clic note le sien, qui partira seul
  const n = neuf({ monde: { jetons: { libres: 0 } } }); n.clic(EPINGLE); assert.equal(n.ctl.bouton('lever'), true); n.touche('Escape'); n.soumis.length = 0; n.survol(NU); assert.deepEqual(vise(n), passage(n.vue, NU)); assert.equal(mot(n), null);
  n.clic(NU); assert.equal(resume(n), 'repos'); assert.deepEqual(n.etat().attendus.filter(a => a.genre === 'appel').map(a => [a.x, a.y]), [NU]);
});

test('211 (a) : recoudre montre son passage — sur une part détachée, celui de l\'Appel qui la rattache ; sur la croix d\'une rupture, celui que sa feuille offrira, sans trait d\'Appel', () => {
  const PART = segment(76, 52, 82, 52), monde = { ...detachee(PART), epingles: [], structures: [], gisements: [], etrangers: [] }, b = neuf({ monde }), r = survoler(b, [80, 52]);
  assert.equal(r.soumis.length, 1); const c = r.soumis[0]; assert.deepEqual([c.type, c.x], ['appeler', 76]); assert.deepEqual(r.trait, passage(r.vue, [c.x, c.y])); assert.deepEqual(r.trait.slice(-2), [76, 52]);
  // un trou étroit entre deux bras reliés : l'Appel dans le trou, sous la souris comme au clic ; sur le bord d'un bras, aucun Appel, ni trait (refondu à la tâche T2b-20, décision 257 ; forme d'avant : depuis (66.5, 50.9),
  // sur le bras, l'Appel au milieu du trou)
  const trou = [...goutte(52, 52), ...segment(55, 52, 66, 52), ...segment(52, 49, 52, 30), ...segment(53, 30, 66, 30), ...segment(66, 31, 66, 50)], la = () => neuf({ notions: ['appel', 'morsure', 'curiosite', 'priorite', 'tenir'], monde: { corps: trou, epingles: [], structures: [], gisements: [], etrangers: [] } }), t = survoler(la(), [66.5, 51.5]);
  assert.deepEqual(t.soumis, [appeler([66, 51], 'etendue')]); assert.deepEqual([t.trait, t.trait.slice(-2)], [passage(t.vue, [66, 51]), [66, 51]]);
  const bord = survoler(la(), [66.5, 50.9]); assert.deepEqual([bord.soumis, bord.trait], [[], null]);
  // la croix « Rompu ici »
  const HAUT = [...segment(70, 58, 80, 58), ...segment(80, 50, 80, 57)], BAS = [...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)], corps = [...goutte(52, 52), ...BAS, ...HAUT], rompu = { corps, structures: [], epingles: [], etrangers: [] };
  const q = neuf({ monde: rompu }), M = creerRessenti(), dire = o => { q.trame({ ...rompu, ...o }); M.trame(q.vue); q.ctl.etiquettes(null, { ressenti: placerRessenti(M.modele, q.camera, (x, y) => versEcran(q.camera, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length }) }, null); };
  dire({}); dire({ corps: [...corps, [65, 58], [66, 58], [68, 58], [69, 58]], evenements: [{ type: 'rupture', a1: 1, a2: 58 * 104 + 67, a3: 4 }] }); dire({}); assert.equal(M.modele.ruptures.length, 1);
  { const n = q.ctl.version(); q.survol([67, 58]); assert.ok(q.ctl.version() > n, 'son passage est sur la carte : elle se refait'); } const v = q.etat().visee; assert.deepEqual([v.nom, v.trait, v.appel], ['relier', null, null]); assert.ok(v.chemin.length > 0); assert.equal(peindre(q).ordres.chemins[0].genre, 'esquisse');
  q.clic([67, 58]); assert.equal(resume(q), 'feuille rupture'); assert.deepEqual([q.etat().visee.chemin, q.etat().visee.mot], [v.chemin, v.mot], 'ce que la feuille montre');
  // (238 d ; forme d'avant : plus rien de détaché, et la croix restait) de sa part, il reste un éclat : la croix aussi, un seul bras y touche. Relier ne peut rien, le clic pose l'Appel ordinaire et dit pourquoi ; son trait paraît avant
  q.touche('Escape'); for (let k = 0; k < 10; k++) dire({ corps: [...goutte(52, 52), ...BAS, [80, 50], [80, 51]] }); const u = survoler(q, [67, 58]); assert.deepEqual(u.soumis, [appeler([67, 58], 'etendue')]); assert.deepEqual([u.visee.nom, u.trait], ['appel', passage(u.vue, [67, 58])]); assert.equal(q.etat().message?.cle, 'couture');
});

test('211-2 : la souris qui court ne refait ni la toile ni les panneaux — seul l\'aperçu change ; un clic, une carte de lecture qui se ferme, un ordre armé, si', () => {
  const b = neuf(); b.attendre(20); const n = b.ctl.version(); let traits = 0;
  for (const c of [NU, [44, 24], [30, 30], [90, 20], EPINGLE, [41, 30], MUR, [44, 24]]) { b.survol(c); if (vise(b)) traits++; } assert.ok(traits >= 5); assert.equal(b.ctl.version(), n);
  b.clic(NU); assert.ok(b.ctl.version() > n);
  // une carte de lecture ouverte se ferme quand la souris repart, un ordre armé dit ce qu'il vise : la carte se refait
  const l = neuf(); l.survol(CORPS_NU); l.attendre(400); assert.notEqual(l.etat().lecture, null); const m = l.ctl.version(); l.survol([44, 24]); assert.equal(l.etat().lecture, null); assert.ok(l.ctl.version() > m);
  const o = neuf(); o.ordre('tenir'); o.survol(NU); const r = o.ctl.version(); o.survol([44, 24]); assert.ok(o.ctl.version() > r);
});

test('211-2, 211-3 : l\'aperçu a sa toile, juste sous celle des lentilles, où se tracent les épingles et les cœurs ; son mot est au-dessus ; aucun des deux ne prend la souris', () => {
  const b = neuf(), q = page(b); q.image(); assert.deepEqual(q.racine.children, [q.peau, q.sous], 'sans souris, aucune toile de plus : un téléphone ne la paie pas');
  b.survol(NU); q.image(); const [un, trait, deux, mot] = q.racine.children; assert.deepEqual([un, deux, q.racine.children.length], [q.peau, q.sous, 4]);
  assert.deepEqual([trait.style.pointerEvents, mot.style.pointerEvents], ['none', 'none']); assert.deepEqual([trait.width, trait.height], [b.camera.largeurEcran, b.camera.hauteurEcran]); assert.equal(mot.style.display, 'none', 'accepté, il n\'a pas de mot');
  const A = trait.getContext('2d').appels, compte = nom => A.filter(a => a[0] === nom).length; assert.equal(compte('stroke'), 2, 'un liseré, un trait');
  // rien n'a changé : rien ne se retrace ; la toile des lentilles refaite, la caméra ou l'aperçu changés, si
  const t = A.length; q.image(); q.image(); assert.equal(A.length, t); q.image(true); assert.equal(compte('stroke'), 4); b.survol([44, 24]); q.image(); assert.equal(compte('stroke'), 6);
  { const [, x, y, l, h] = A.filter(a => a[0] === 'clearRect').at(-1); for (const c of [vise(neuf().survol(NU)).slice(0, 2), NU]) { const p = b.ecran(c); assert.ok(p.x > x + 3 && p.x < x + l - 3 && p.y > y + 3 && p.y < y + h - 3, 'tout le trait d\'avant s\'efface'); } }
  b.camera.cx += 1; q.image(); assert.equal(compte('stroke'), 8); b.camera.cx -= 1;
  // la souris sort : la toile s'efface, et ne trace plus
  const e = compte('clearRect'); b.p('annule', b.ecran(NU), -1); b.attendre(20); q.image(); assert.deepEqual([compte('stroke'), compte('clearRect')], [8, e + 1]); q.image(); assert.equal(compte('clearRect'), e + 1);
});

test('211-2 : la page montre l\'aperçu à chaque image où rien d\'autre ne change, et après chaque toile refaite', () => {
  const P = readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8');
  assert.match(P, /survol = creerSurvol\(\{ racine, sous: toile2d \}\)/); assert.match(P, /if \(pareil\) \{ survol\.image\(etat, camera, d\.e, entreeLentilles\.eviterRessenti, sceneVue\); return ts; \}/);
  assert.match(P, /sceneVue = lentilles\.dessiner\(vue, etat, camera, entreeLentilles\);\n    survol\.image\(etat, camera, d\.e, entreeLentilles\.eviterRessenti, sceneVue, true\);/);
});

test('211-3 : le mot de l\'aperçu — une petite toile à lui, à sa place au-dessus du point visé ; il suit la souris sans se réécrire, évite les panneaux et l\'étiquette de l\'objectif, et part avec elle', () => {
  const b = neuf({ monde: { jetons: { libres: 0 } } }), q = page(b); b.survol(NU); const o = q.image(), mot = q.racine.children[3], M = mot.getContext('2d').appels, dits = () => M.filter(a => a[0] === 'fillText').length;
  assert.equal(mot.style.display, ''); assert.ok(mot.width >= o.bulle.l && mot.width < 400 && mot.height < 60, `${mot.width} × ${mot.height}`); assert.equal(dits(), 1); const p = b.ecran(NU), place = mot.style.transform; assert.ok(Math.abs(o.bulle.x - p.x) < 2 && o.bulle.y < p.y - 30);
  b.survol([44, 24]); q.image(); assert.notEqual(mot.style.transform, place); assert.equal(dits(), 1);
  // l'étiquette de l'objectif à sa place : il passe de l'autre côté du point visé
  b.survol(NU); const E = { x: o.bulle.x, y: Math.round(p.y - 52), l: 120, h: 22, cachee: false }, d = q.image(true, { objectif: { etiquette: E }, menaces: [], epingles: [], attendus: [], coeurs: [] }); assert.ok(d.bulle.y > p.y, `${d.bulle.y} sous ${p.y}`);
  b.trame({ jetons: { libres: 1 } }); b.attendre(20); q.image(); assert.equal(mot.style.display, 'none', 'un Appel libre : le trait, sans mot'); b.trame({ jetons: { libres: 0 } }); b.attendre(20); q.image(); assert.equal(mot.style.display, ''); b.p('annule', p, -1); b.attendre(20); q.image(); assert.equal(mot.style.display, 'none');
});

test('211-3, vu aux images à 390 px : la ligne « Aucun Appel : ton corps attend… », écrite sur la table, couvrait « Trop loin » — elle donne sa place tant qu\'elle se voit, et le mot passe de l\'autre côté du point visé', () => {
  const b = neuf({ monde: { epingles: [], s1: { budget: [0, 0, 0, 0, 0, 0, 0, 3] } } }), document = creerDocument(), controle = { bouton: () => true, etat: () => ({}) }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  const o = { j2: true, u1: true, barre: casesBarre(TOUT) }; hud.disposer(390, 844, o); const d = ecran.disposer(390, 844, o), montrer = (vue, plus = {}) => ecran.image({ ...modeleHud({ vue, etat: b.etat(), camera: b.camera, disposition: d, notions: TOUT }), ...plus }, vue, b.camera, b.etat(), {});
  montrer(b.vue); const ligne = role(document.body, 'refus'), px = k => parseFloat(ligne.style[k]); assert.equal(ligne.hidden, false); assert.match(ligne.children[0].textContent, /^Aucun Appel/);
  assert.deepEqual({ ...d.ligneDite }, { x: px('left'), y: px('top'), l: px('width'), h: px('height') });
  montrer(b.vue, { refus: { texte: 'Ton corps y est déjà.' }, refusMuet: true }); assert.equal(d.ligneDite, null, 'muette à l\'œil : la bulle le dit'); montrer(b.vue); assert.notEqual(d.ligneDite, null);
  montrer(neuf().vue); assert.equal(ligne.hidden, true); assert.equal(d.ligneDite, null, 'un Appel : la ligne s\'en va, sa place aussi');
  // le mot sous elle, puis hors d'elle
  const m = neuf({ monde: { jetons: { libres: 0 } } }), q = page(m); m.survol(NU); const avant = q.image().bulle.y, y = m.ecran(NU).y; assert.ok(avant < y); const L = { x: 0, y: avant - 30, l: 4000, h: 44 }, apres = q.image(true, null, [L]).bulle; assert.ok(apres.y - apres.h / 2 > L.y + L.h && apres.y > y, `${apres.y}`);
  assert.match(readFileSync(new URL('../src/jeu/principal.js', import.meta.url), 'utf8'), /if \(d\.ligneDite\) entreeLentilles\.eviterRessenti\.push\(d\.ligneDite\);[^\n]*\n[^\n]*\n(?:[^\n]*\n)*?    sceneVue = lentilles\.dessiner/);
});

test('211-3, vu aux images à 390 px : « Remplacer quelle épingle ? » couvrait la tête d\'une épingle — le mot de l\'aperçu ne couvre ni une épingle, posée ou qui part, ni un cœur, s\'il a une autre place ; un panneau, plus fort, passe d\'abord', () => {
  const b = neuf({ monde: { jetons: { libres: 0 } } }), q = page(b), p = b.ecran(NU), S = plus => ({ objectif: null, menaces: [], epingles: [], attendus: [], coeurs: [], ...plus }), en = (plus, eviter = []) => q.image(true, S(plus), eviter).bulle;
  b.survol(NU); const { x, y, l, h } = en({}); assert.ok(y < p.y); const cote = Math.round(2 * p.y - y);
  const coupe = (B, g, d, haut, bas) => B.x - B.l / 2 < d && B.x + B.l / 2 > g && B.y - B.h / 2 < bas && B.y + B.h / 2 > haut;
  for (const nom of ['epingles', 'attendus']) { const B = en({ [nom]: [{ x, y: y + 13 }] }); assert.ok(!coupe(B, x - 7, x + 7, y - 7, y + 13), `${nom} : ${B.x}, ${B.y}`); assert.ok(B.x - B.l / 2 <= p.x && B.x + B.l / 2 >= p.x, 'le point reste à son droit'); }
  const c = en({ coeurs: [{ x, y, r: 9 }] }); assert.ok(!coupe(c, x - 9, x + 9, y - 9, y + 9), `cœur : ${c.x}, ${c.y}`);
  // rien autour : il ne bouge pas ; un panneau en prend deux px de l'autre côté, cinq épingles davantage ici : il reste ici, lisible
  const loin = en({ epingles: [{ x: x + 200, y }] }); assert.deepEqual([loin.x, loin.y], [x, y]);
  const E = { x: 0, y: cote + h / 2 - 2, l: 4000, h: 80 }, reste = en({ epingles: [{ x, y: y + 13 }, { x: x - l / 2, y: y + 13 }, { x: x + l / 2, y: y + 13 }, { x: x - l, y: y + 13 }, { x: x + l, y: y + 13 }] }, [E]); assert.deepEqual([reste.x, reste.y], [x, y]);
});

test('211 (a) : au survol, aucun mot de la carte ne bouge — un mot poussé sous la souris changerait ce que fait le clic, donc l\'aperçu, donc le mot, à chaque image', () => {
  // la toile des lentilles ne sait rien de l'aperçu d'un Appel : ni son trait, ni sa bulle, que les puces éviteraient ; elle montre ceux de la croix du clavier
  const b = neuf({ monde: { jetons: { libres: 0 } } }), dits = () => etiquettesScene(peindre(b), []).map(e => e.texte);
  b.survol(NU); assert.equal(montre(b).bulle.texte, 'Remplacer quelle épingle ?'); assert.equal(peindre(b).ordres.bulle, null); { const d = neuf(); d.survol(NU); assert.ok(vise(d)); assert.deepEqual(peindre(d).ordres.chemins, []); }
  b.touche('KeyC'); for (let n = 0; n < 4; n++) b.touche('Shift+ArrowUp'); assert.equal(peindre(b).ordres.bulle.texte, 'Explorer jusqu\'ici'); assert.equal(montre(b).bulle, null); assert.ok(dits().includes('Explorer jusqu\'ici'));
  // la croix d'une rupture : son mot reste à sa place, la souris dessus ou non
  const HAUT = [...segment(70, 58, 80, 58), ...segment(80, 50, 80, 57)], BAS = [...segment(55, 54, 64, 54), ...segment(64, 55, 64, 58)], corps = [...goutte(52, 52), ...BAS, ...HAUT], rompu = { corps, structures: [], epingles: [], etrangers: [], gisements: [] };
  const q = neuf({ monde: rompu }), M = creerRessenti(), dire = o => { q.trame({ ...rompu, ...o }); M.trame(q.vue); }, page = creerLentilles({ toile: { getContext: () => null, width: 0, height: 0 }, densite: () => 1 });
  const image = () => { const s = page.dessiner(q.vue, q.etat(), q.camera, { u1: true, ressenti: M.modele }); q.ctl.etiquettes(null, s, null); return s; }, places = s => s.ressenti.etiquettes.map(e => [e.texte, e.x, e.y]);
  dire({}); dire({ corps: [...corps, [65, 58], [66, 58], [68, 58], [69, 58]], evenements: [{ type: 'rupture', a1: 1, a2: 58 * 104 + 67, a3: 4 }] }); dire({}); image(); const avant = places(image()); assert.ok(avant.length > 0);
  for (const c of [[67, 58], [66, 57], [67, 56], [68, 59], [65, 60]]) { q.survol(c); image(); q.attendre(20); const s = image(); if (c[1] === 58) { assert.ok(s.ordres.bulle !== null && s.ordres.jalons.length > 0, 'son aperçu est là'); assert.ok(!etiquettesScene(s, []).includes(s.ordres.bulle), 'les puces ne s\'écartent pas de sa bulle'); } assert.deepEqual(places(s), avant, `${c}`); }
});

test('211 (a) : la souris immobile — le corps, les Appels libres et les mots de la carte changent sous elle : l\'aperçu suit, à chaque tic', () => {
  const b = neuf(); b.survol(NU); const un = vise(b);
  b.trame({ corps: [...CORPS, ...segment(48, 46, 44, 36)] }); b.attendre(20); assert.notDeepEqual(vise(b), un); assert.deepEqual(vise(b), passage(b.vue, NU));
  b.trame({ corps: [...CORPS, ...segment(48, 46, 40, 30)] }); b.attendre(20); assert.equal(b.etat().visee, null, 'ton corps y est');
  b.trame({}); b.attendre(20); assert.ok(vise(b)); b.trame({ jetons: { libres: 0 } }); b.attendre(20); assert.equal(mot(b), 'Remplacer quelle épingle ?'); b.trame({}); b.attendre(20); assert.equal(mot(b), null); assert.ok(vise(b));
  // une épingle se pose sous elle
  b.trame({ epingles: [{ numero: 4, x: NU[0], y: NU[1], t0: 300 }] }); b.attendre(20); assert.equal(b.etat().visee, null);
  // à la pause, un mot de la carte vient sous elle à l'image d'après
  b.trame({}); b.attendre(20); assert.ok(vise(b)); const p = b.ecran(NU); b.ctl.etiquettes({ x: 700, y: 600, r: 30, repere: false, etiquette: { x: p.x, y: p.y, l: 60, h: 20, cachee: false } }); b.attendre(20); assert.equal(b.etat().visee, null);
});

test('211 (a) : la carte de lecture ne s\'ouvre plus sur le sol nu ; sur un flocon, une tache, ton corps ou Azur, si ; au doigt, le sol se lit toujours', () => {
  const lire = (c, o = {}) => { const b = neuf(o); b.survol(c); b.attendre(400); return b.etat().lecture; };
  assert.equal(lire(NU), null); assert.equal(lire([44, 24]), null); assert.equal(lire(EPINGLE), null, 'une épingle sur le sol nu : sa carte n\'en disait rien');
  for (const [nom, c] of [['ton corps', CORPS_NU], ['un flocon', FLOCON], ['une tache', TACHE], ['Azur', [78, 70]]]) assert.notEqual(lire(c), null, nom);
  // sous la souris immobile, la carte d'un bras se ferme quand il n'y est plus
  const b = neuf(); b.survol(CORPS_NU); b.attendre(400); assert.notEqual(b.etat().lecture, null); b.trame({ corps: CORPS.filter(([x]) => x !== CORPS_NU[0]) }); b.attendre(20); assert.equal(b.etat().lecture, null);
  const d = neuf({ genre: 'doigt' }); d.p('bas', d.ecran(NU)); d.attendre(400); assert.equal(d.etat().lecture?.doigt, true); d.trame({}); d.attendre(20); assert.equal(d.etat().lecture?.doigt, true, 'une trame passe, elle reste');
});

test('211 (b) : au doigt, rien ne change — un doigt posé ne montre aucun trait avant de toucher ; le glisser depuis le corps montre le sien, avec son mot ; un toucher pose', () => {
  const b = neuf({ genre: 'doigt' }); b.p('bas', b.ecran(NU)); b.attendre(40); assert.equal(b.etat().visee, null); b.p('haut', b.ecran(NU)); b.attendre(40); assert.deepEqual(b.soumis, [appeler(NU, 'etendue')]); assert.equal(b.etat().visee, null);
  const g = neuf({ genre: 'doigt' }), d = g.ecran(DEPART), a = g.ecran(NU); g.p('bas', d); for (let k = 1; k <= 5; k++) { g.attendre(20); g.p('bouge', { x: d.x + (a.x - d.x) * k / 5, y: d.y + (a.y - d.y) * k / 5 }); } g.attendre(20);
  assert.deepEqual([mot(g), vise(g)], ['Explorer jusqu\'ici', passage(g.vue, NU)]);
});

test('211 (a) : la croix du clavier et la souris — la dernière qui a bougé montre son aperçu ; là où l\'Appel ne va pas droit, l\'écran d\'avant', () => {
  const b = neuf(); b.touche('KeyC'); for (let n = 0; n < 4; n++) b.touche('Shift+ArrowUp'); const croix = b.etat().visee; assert.equal(croix.mot, 'Explorer jusqu\'ici');
  b.survol(NU); assert.deepEqual([mot(b), vise(b)], [null, passage(b.vue, NU)]); b.touche('ArrowUp'); assert.deepEqual([mot(b), b.etat().visee.x], ['Explorer jusqu\'ici', croix.x]);
  const d = banc(); d.survol(NU); assert.equal(d.etat().visee, null);
});

test('211-1, sur des trames fabriquées : le trait, ou « Trop loin », si et seulement si le clic au même point demande un Appel, et la même cible — le corps entier, une part détachée, Azur, des flocons, un jeton ou aucun', () => {
  const alea = creerAlea(211), PART = segment(76, 40, 82, 40), mondes = [{}, detachee(PART), { epingles: [], jetons: { libres: 2 } }, { jetons: { libres: 0 } }, { corps: goutte(12, 52), coeurs: [{ x: 12, y: 52, tresor: [30, 0, 0], plafond: [60, 0, 0] }], structures: [], epingles: [{ numero: 3, x: 30, y: 60, t0: 100 }] }];
  const vus = { trait: 0, loin: 0, question: 0, autre: 0 };
  for (let k = 0; k < 300; k++) {
    const monde = mondes[k % mondes.length], pres = [...CORPS, ...AZUR.map(([x, y]) => [x, y]), EPINGLE, [68, 52], ...PART], q = pres[alea.entier(pres.length)];
    const c = k % 3 === 0 ? [alea.entier(1040) / 10, alea.entier(1040) / 10 + 0.05] : [q[0] + alea.entier(200) / 10 - 10 + 0.05, q[1] + alea.entier(200) / 10 - 10 + 0.05], b = neuf({ monde }), r = survoler(b, c), dit = `${k} (${c})`, a = r.visee?.appel ?? null;
    if (r.soumis.length > 0) { assert.notEqual(a, null, dit); assert.deepEqual([r.soumis.length, r.soumis[0].type, r.soumis[0].x, r.soumis[0].y], [1, 'appeler', a.x, a.y], dit); assert.deepEqual(r.trait ?? [], passage(r.vue, [a.x, a.y]), dit); if (r.trait === null) assert.ok(r.visee.refus || r.vue.proprio[a.y * 104 + a.x] === 1, dit); vus[r.visee.refus ? 'loin' : 'trait']++; }
    else { assert.equal(a, null, dit); assert.equal(r.trait, null, dit); const question = resume(b) === 'question'; assert.equal(r.visee?.mot ?? null, question ? 'Remplacer quelle épingle ?' : null, dit); vus[question ? 'question' : 'autre']++; }
  }
  assert.ok(vus.trait >= 60 && vus.loin >= 5 && vus.question >= 20 && vus.autre >= 30, JSON.stringify(vus));
});
