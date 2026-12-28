// La barre d'ordres (décision 161 du cahier du J3) sous la décision 163 (« l'ordre vise ce que l'œil vise »), à la fusion des deux branches
// (tâche S1-2c1b ; docs/v2/s1/lot-s1-2c1b.md). Trois règles que chaque branche tient seule et que la fusion doit tenir ensemble :
// - 163 (a) : une seule fonction dit la rivale que vise un point (visee.js, rivaleVisee) ; la bulle de visée et l'ordre armé la lisent aussi ;
// - 163 (e), 164 (h) : la case [D'abord] dit ce que dit le bouton gris de la feuille, un seul Appel, rien à départager ; l'Appel qui vient
//   d'être donné, que la trame ne montre pas encore en épingle (160 a, contre-s1-2c1.md, m1), compte pour tous de la même façon ;
// - 163 (c) : un mot de la carte dit ce qu'il nomme, à l'ordre armé aussi ; 161 (e) : la croix du clavier vise la cellule où elle est.
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { OR_ORDRE, OR_DABORD, OR_SERVIE, OR_LARGEUR, TYPES_EPINGLE, PROPRIO_LIBRE } from '../src/interface/lecteur-trame.js';
import { pageDe } from './aides/viser-163.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { banc, resume, appeler, TOUT, AZUR, EPINGLE, SECONDE, DEPART, NU, TACHE } from './aides/ordres-s2c1.mjs';

const net = t => (t ?? null) === null ? null : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'');
const mot = b => net(b.etat().visee?.mot), message = b => b.etat().message?.cle ?? null;
const A = c => appeler(c, 'etendue'), prioriser = epingle => ({ type: 'prioriser', epingle });
const SEULE = { epingles: [{ numero: 3, x: EPINGLE[0], y: EPINGLE[1], t0: 100 }] };
/** La croix menée à la cellule `c`, une par une. */
function mener(b, [x, y]) {
  if (b.etat().croix === null) b.touche('KeyC');
  for (let k = 0; k < 200 && (b.etat().croix.x !== x || b.etat().croix.y !== y); k++) { const { x: a, y: o } = b.etat().croix; b.touche(a !== x ? (a < x ? 'ArrowRight' : 'ArrowLeft') : o < y ? 'ArrowDown' : 'ArrowUp'); }
  assert.deepEqual(b.etat().croix, { x, y }); return b;
}

// ---------------------------------------------------------------- 163 (a) : la rivale que vise un point

// autour du fil d'Azur du banc (y = 70, x de 72 à 84), au quart de cellule : de sa cellule même à trois cellules
const AUTOUR = []; for (const x of [71, 74.5, 78.25, 84.75]) for (let y = 67; y <= 74; y += 0.25) AUTOUR.push([x + 0.01, y + 0.01]);

test('163 (a) et 161 (b) : là où un toucher au repos ouvre la feuille d\'Azur, [Tenir] et [D\'abord] armés ne posent rien, disent pourquoi et restent armés ; ailleurs, [D\'abord] pose son Appel', () => {
  let sur = 0, hors = 0; const ecarts = [];
  for (const p of AUTOUR) for (const genre of ['souris', 'doigt']) {
    const repos = banc({ genre }); repos.clic(p); const e = repos.etat(), azur = e.feuille?.genre === 'rivale' || e.loupe?.candidats[0]?.genre === 'rivale';   // (refondu, décision 260 e, lot T2b-20 : au doigt, à l'aimant de son fil, le sol disputé ouvre la loupe, elle en tête. Forme d'avant : sa feuille seule)
    if (azur) sur++; else hors++;
    // (refondu, décision 166 b et d : la bulle et la réponse nomment Azur ; l'aimant est celui du pointeur qui survole, sans premier contact. Forme d'avant : un
    // glisser perdu d'abord, puis « Rien à servir ici » et « dabordCible » sur Azur)
    const d = banc({ genre }); d.ordre('dabord'); d.survol(p);
    const bulle = mot(d); d.clic(p);
    const t = banc({ genre }); t.ordre('tenir'); t.clic(p);
    const obtenu = [d.soumis.length, resume(d), message(d), genre === 'souris' ? bulle : null, t.soumis.length, resume(t)];
    const attendu = azur ? [0, 'dabord', 'rivale', genre === 'souris' ? 'C\'est Azur : touche une épingle ou un flocon' : null, 0, 'tenir'] : [1, 'repos', null, genre === 'souris' ? 'Explorer ici d\'abord' : null, 0, 'tenir'];
    try { assert.deepEqual(obtenu, attendu); } catch { ecarts.push(`${p} (${genre}) ${azur ? 'Azur' : 'sol'} : ${JSON.stringify(obtenu)}`); }
  }
  assert.ok(sur > 80 && hors > 40, `${sur} points sur elle, ${hors} hors d'elle`); assert.deepEqual(ecarts, []);
});

// (refondu à la fusion de 164 (a) dans la barre, sous la décision 166 (a) : un ordre armé lève le doute, et [Tenir] ne sert jamais Azur. Forme d'avant : à
// tout point où un toucher au repos ouvre la feuille d'Azur, [Tenir] n'y prenait pas le flocon, restait armé et disait « tenirCible » ; depuis 164 (a) un
// toucher douteux ouvre aussi cette feuille, et là, le flocon est pris ; 166 b : la réponse nomme Azur, « rivale », au lieu de « tenirCible »)
test('163 (a) et 161 (b) : Azur borde un flocon que tu tiens — là où un toucher est à elle, [Tenir] ne prend pas le flocon par-dessus elle ; là où il ne l\'est pas, [Tenir] le prend', () => {
  const etrangers = [...AZUR, ...segment(70, 49, 75, 49), ...segment(74, 50, 74, 53)].map(([x, y]) => [x, y, 2]), ecarts = []; let sur = 0, tenus = 0, douteux = 0;
  for (const genre of ['souris', 'doigt']) for (let y = 47; y <= 53; y += 0.5) for (let x = 67; x <= 75; x += 0.5) {
    const p = [x + 0.01, y + 0.01], repos = banc({ genre, monde: { etrangers } }); repos.clic(p); const f = repos.etat().feuille, doute = f?.genre === 'rivale' && f.sol?.dabord === true, azur = f?.genre === 'rivale' && !doute;
    const t = banc({ genre, monde: { etrangers } }); t.ordre('tenir'); t.clic(p); if (azur) sur++; if (doute) douteux++; if (t.soumis.length > 0) tenus++;
    if (azur && (t.soumis.length > 0 || resume(t) !== 'tenir' || message(t) !== 'rivale')) ecarts.push(`${p} (${genre}) : ${JSON.stringify([t.soumis, resume(t), message(t)])}`);
    if (doute && (t.soumis.length !== 1 || t.soumis[0].ordre !== 'tenir' || t.soumis[0].typeAppel !== 'gisement' || resume(t) !== 'repos')) ecarts.push(`${p} (${genre}), douteux : ${JSON.stringify([t.soumis, resume(t), message(t)])}`);
  }
  assert.ok(sur > 180 && tenus > 60 && douteux >= 15, `${sur} points sur elle, ${douteux} douteux, ${tenus} Tenir`); assert.deepEqual(ecarts, []);
});

test('163 (a) et 161 (j) : à la croix, la bulle dit ce qu\'Entrée fera, à côté d\'Azur comme au large : sa feuille, ou l\'Appel vers cette cellule', () => {
  const vus = new Set();
  for (const x of [70, 78]) for (let y = 65; y <= 75; y++) {
    const b = mener(banc(), [x, y]), bulle = mot(b); b.touche('Enter');
    const fait = b.etat().feuille?.genre === 'rivale' ? 'Ouvrir sa feuille' : b.soumis.length === 1 ? 'Explorer jusqu\'ici' : resume(b);
    assert.equal(bulle, fait, `${x}, ${y}`); vus.add(fait); if (b.soumis.length > 0) assert.deepEqual(b.soumis, [A([x, y])]);
  }
  assert.deepEqual([...vus].sort(), ['Explorer jusqu\'ici', 'Ouvrir sa feuille']);
});

// ---------------------------------------------------------------- 163 (e), 164 (h) : un seul Appel, rien à départager

/** « D'abord » sur l'épingle 3 par ses quatre chemins : la case, F, le bouton de la feuille, deux touchers. */
const CHEMINS = {
  case: b => { b.ordre('dabord'); b.clic(EPINGLE); }, F: b => { b.survol(EPINGLE); b.touche('KeyF'); },
  feuille: b => { b.clic(EPINGLE); b.ctl.bouton('dabord'); }, 'deux touchers': b => { b.clic(EPINGLE); b.clic(EPINGLE); },
};
const DISPO = disposition(823, 707);
/** Le bouton de la feuille de l'épingle 3, tel que la page l'écrirait à cet instant : gris ou non. */
function gris(b) {
  b.clic(EPINGLE); assert.equal(resume(b), 'feuille epingle');
  const f = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: DISPO, notions: TOUT }).feuille, d = f.decisions.find(x => x.nom === 'dabord');
  b.touche('Escape'); b.attendre(1000); return d.inactif === true;
}

test('163 (e) et 164 (h) : un seul Appel posé — la bulle de la case dit « Un seul Appel : tout y va déjà », rien ne part, et la case reste armée ; F, le bouton et deux touchers disent le même refus', () => {
  const b = banc({ monde: SEULE }); b.ordre('dabord'); b.survol(EPINGLE); assert.equal(mot(b), 'Un seul Appel : tout y va déjà'); assert.equal(b.etat().visee.refus, true);
  b.clic(EPINGLE); assert.deepEqual([b.soumis, resume(b)], [[], 'dabord']); assert.equal(net(b.ligne()), 'Un seul Appel : tout y va déjà.');
  const dits = Object.entries(CHEMINS).map(([nom, faire]) => { const c = banc({ monde: SEULE }); faire(c); assert.deepEqual(c.soumis, [], nom); return net(c.ligne()); });
  assert.deepEqual(new Set(dits), new Set(['Un seul Appel : tout y va déjà.'])); assert.equal(gris(banc({ monde: SEULE })), true);
  // la case garde tout le reste : une cible neuve prend un Appel qui passera d'abord
  b.clic(TACHE); assert.deepEqual([b.soumis, resume(b)], [[A(TACHE)], 'repos']);
});

test('163 (e), 160 (a) : un second Appel vient de partir, la trame ne le montre pas encore — la case, F, le bouton et deux touchers le comptent tous, à la pause comme en jeu', () => {
  for (const [nom, faire] of Object.entries(CHEMINS)) {
    const b = banc({ monde: { ...SEULE, jetons: { libres: 2 } } }); b.glisser(DEPART, NU); assert.deepEqual(b.soumis, [A(NU)]);
    assert.equal(gris(b), false, `${nom} : le bouton`); faire(b); assert.deepEqual(b.soumis, [A(NU), prioriser(3)], nom);
  }
  const b = banc({ monde: { ...SEULE, jetons: { libres: 2 } } }); b.glisser(DEPART, NU); b.ordre('dabord'); b.survol(EPINGLE); assert.equal(mot(b), 'Servir d\'abord');
});

test('163 (e), 160 (a) : un Appel qu\'un jeton sous verrou attend compte de même ; une épingle remplacée, non : elle prend la place d\'une autre', () => {
  const VERROU = { jetons: { libres: 0, verrous: [{ fin: 330, x: 40, y: 30, type: TYPES_EPINGLE.etendue }] } };
  for (const [nom, faire] of Object.entries(CHEMINS)) {
    const b = banc({ monde: { ...SEULE, ...VERROU } }); assert.equal(gris(b), false, nom); faire(b); assert.deepEqual(b.soumis, [prioriser(3)], nom);
  }
  // la seule épingle part ailleurs : l'écran l'a donné, la trame la montre encore à sa place
  const b = banc({ monde: { ...SEULE, jetons: { libres: 0 } } }); b.glisser(DEPART, NU); assert.equal(resume(b), 'question'); b.clic(EPINGLE);
  assert.deepEqual(b.soumis, [{ type: 'remplacer', epingle: 3, x: NU[0], y: NU[1] }]);
  b.touche('KeyC'); mener(b, EPINGLE); b.touche('KeyF'); assert.equal(b.soumis.length, 1, 'toujours un seul Appel');
});

// ---------------------------------------------------------------- 163 (c) : les mots de la carte

const ordres = n => ({ ordres: Array.from({ length: n }, (_, r) => { const l = new Array(OR_LARGEUR).fill(-1); l[OR_ORDRE] = 1; l[OR_DABORD] = 0; l[OR_SERVIE] = r === 0 ? 1 : 0; return l; }) });
/** Le banc avec les mots que ses deux toiles écrivent, donnés au contrôle comme la page le fait ; `m` : celui de l'épingle SECONDE. */
function ecrit() {
  const b = banc({ monde: { s1: ordres(2) } }), p = pageDe(b.vue, b.camera); b.ctl.etiquettes(p.azur, p.scene, p.mots);
  const m = p.ecrits.find(e => /en attente/.test(e.texte)); assert.ok(m, p.ecrits.map(e => e.texte).join(' | '));
  return { b, m };
}

test('163 (c) et 161 (b) : l\'ordre armé donné au mot d\'une épingle est donné à cette épingle : la bulle la montre, « d\'abord » la sert, et rien ne se pose sous le mot', () => {
  const { b, m } = ecrit(); b.ordre('dabord'); b.p('bouge', m, -1); b.attendre(20);
  assert.deepEqual([mot(b), b.etat().visee.x, b.etat().visee.y], ['Servir d\'abord', ...SECONDE]);
  b.clicEn(m); assert.deepEqual([b.soumis, resume(b)], [[prioriser(9)], 'repos']);
  // au repos, le même mot ouvre sa feuille (163 c)
  const { b: r, m: n } = ecrit(); r.clicEn(n); assert.deepEqual([r.etat().feuille?.genre, r.etat().feuille?.numero, r.soumis], ['epingle', 9, []]);
});

test('161 (e) et 163 (c) : la croix vise la cellule où elle est dessinée, pas le mot posé dessus : la bulle le dit, Entrée y pose l\'Appel', () => {
  const { b, m } = ecrit(), W = b.vue.W, cellules = [];
  for (let i = 0; i < b.vue.N; i++) { const c = [i % W, (i - i % W) / W], q = b.ecran(c); if (b.vue.proprio[i] === PROPRIO_LIBRE && Math.abs(q.x - m.x) < 20 && Math.abs(q.y - m.y) < 5 && Math.hypot(c[0] - SECONDE[0], c[1] - SECONDE[1]) > 2) cellules.push(c); }
  assert.ok(cellules.length > 0, 'une cellule sous le mot'); const c = cellules[0];
  mener(b, c); const q = b.ecran(c); assert.ok(Math.abs(q.x - m.x) < 20 && Math.abs(q.y - m.y) < 5, 'la vue n\'a pas bougé : la croix est sous le mot');
  assert.equal(mot(b), 'Explorer jusqu\'ici'); b.touche('Enter'); assert.deepEqual([b.soumis, resume(b)], [[A(c)], 'repos']);
});

test('161 (e) et 153 (e) : le mot « Azur » posé sur une cellule ne la prend pas à la croix : la bulle et Entrée visent la cellule', () => {
  // (T2b-16, décision 244) le mot est « Azur », sans son Humeur, et plus étroit : vu d'un peu plus loin, il couvre encore des cellules libres ; forme d'avant : « Azur · Humeur − 3 », à l'échelle du banc
  const b = banc(); b.camera.echelle *= 0.6; const p = pageDe(b.vue, b.camera), E = p.azur.etiquette; b.ctl.etiquettes(p.azur, p.scene, p.mots); assert.equal(E.cachee, false);
  // sous le mot, une cellule libre qu'Azur ne prend pas (163 a)
  const W = b.vue.W, sous = []; for (let i = 0; i < b.vue.N; i++) { const c = [i % W, (i - i % W) / W], q = b.ecran(c), loin = AZUR.every(([x, y]) => Math.hypot(x - c[0], y - c[1]) > 3); if (loin && b.vue.proprio[i] === PROPRIO_LIBRE && Math.abs(q.x - E.x) < E.l / 2 && Math.abs(q.y - E.y) < E.h / 2) sous.push(c); }
  assert.ok(sous.length > 0, 'une cellule sous le mot'); mener(b, sous[0]); assert.deepEqual([b.camera.cx, b.camera.cy], [52, 52], 'la vue n\'a pas bougé');
  assert.equal(mot(b), 'Explorer jusqu\'ici'); b.touche('Enter'); assert.deepEqual([b.soumis, resume(b)], [[A(sous[0])], 'repos']);
});

test('161 (b) et 163 (e) : « Explorer ici d\'abord » donné sans autre Appel : l\'épingle posée passe d\'abord, comme la bulle l\'a promis, et l\'Appel d\'après vient second', () => {
  const b = banc({ monde: { epingles: [] } }); b.ordre('dabord'); b.survol(TACHE); assert.equal(mot(b), 'Explorer ici d\'abord'); b.clic(TACHE);
  b.trame({ epingles: [{ numero: 4, x: TACHE[0], y: TACHE[1], t0: 301 }] }); assert.deepEqual(b.soumis, [A(TACHE), prioriser(4)]);
});

test('163 (c) et contre-s1-2c1.md, D2 : « Remplacer quelle épingle ? » ouverte, un mot de la carte touché dit ce qu\'il nomme, et la question revient : l\'ordre n\'est pas perdu', () => {
  // ton cœur affamé : le mot posé près de lui
  const b = banc({ monde: { jetons: { libres: 0 }, coeurs: [{ x: 52, y: 52, faim: 2, tresor: [0, 0, 0], plafond: [60, 0, 0] }], s1: { ...ordres(2), echeances: [[4, 240, 420, 52, 52, 2]] } } });
  const p = pageDe(b.vue, b.camera), f = p.ecrits.find(e => /cœur|sucre|affam/i.test(e.texte)); assert.ok(f, p.ecrits.map(e => e.texte).join(' | '));
  b.glisser(DEPART, NU); const q = b.etat().question; assert.ok(q !== null); b.ctl.etiquettes(p.azur, p.scene, p.mots);
  b.clicEn(f); assert.equal(b.etat().feuille?.genre, 'coeur'); assert.deepEqual(b.soumis, []);
  b.touche('Escape'); b.attendre(20); assert.deepEqual([b.etat().question, b.soumis], [q, []]);
});
