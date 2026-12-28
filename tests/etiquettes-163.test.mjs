// Décision 163 (c) du J3 (sprint S1, lot A « Viser juste ») : « toucher une étiquette, c'est toucher ce qu'elle nomme. Jamais un Appel
// posé sous un mot qu'on voulait lire. » Le joueur neuf (graine 13, 1:11) a touché « Veine en déclin » : un Appel s'est posé dessous.
// Les mots sont relevés sur les appels faits aux deux toiles de la page (pageDe), non sur ce que le contrôle en lit.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../src/interface/lecteur-trame.js';
import { creerEmergences, STYLE, DUREE_PUCE } from '../src/interface/hud.js';
import { TYPES_STRUCTURE, coderStructure, coderEtat } from '../src/logique/trame-format.js';
import { vueDe, doigt, effet } from './aides/viser-163.mjs';
import { descriptionEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const CORPS = [...goutte(40, 52), ...segment(43, 52, 60, 52)], FIL = [...segment(68, 40, 90, 40)].map(([x, y]) => [x, y, 2]);
const W = 104, FLOCONS = [{ numero: 0, x: 60, y: 62, reste: 0, resteInitial: 200, rayon: 3 }, { numero: 1, x: 30, y: 60, reste: 120, resteInitial: 200, debit: 3 }];
const monde = ({ j2 = {}, ...o } = {}) => vueDe(descriptionEveil({ corps: CORPS, etrangers: FIL, gisements: FLOCONS, taches: [], coeurs: [{ x: 40, y: 52 }], epingles: [], jetons: { libres: 1 }, tic: 300, ...o,
  j2: { ...codeAzur(CORPS.length, FIL.length), ...j2 } }));
const CAMERA = { cx: 56, cy: 50, rayon: 26 };
const sur = (vue, page = {}, extra = {}) => doigt(vue, { camera: CAMERA, page, ...extra });
// (refondu à la tâche S1-2c2, décision 164 h : l'écran écrit une espace insécable avant « : », « ? » et « ! » ; forme d'avant : `e.texte` tel quel) les mots tracés, l'espace insécable lue comme une espace
const dit = e => e.texte.replaceAll('\u00a0', ' ');
/** Le mot tracé dont le texte est `texte` (ou lui répond) ; l'essai échoue s'il n'est pas à l'écran. */
const mot = (b, texte) => { const m = b.ecrits.find(e => (texte instanceof RegExp ? texte.test(dit(e)) : dit(e) === texte)); assert.ok(m, `${texte} n'est pas écrit : ${b.ecrits.map(e => e.texte).join(' | ')}`); return m; };
const ordre = ({ o = 2, dabord = 0, servie = 0, tenues = 0, sans = 0, seuil = 1, reste = -1 } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = o; l[1] = dabord; l[2] = servie; l[3] = tenues; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = seuil; l[16] = reste; return l; };
const site = (x, y, mat, etat) => { const l = new Array(16).fill(0); l[0] = 4; l[F.SG_TYPE] = 3; l[F.SG_X] = x; l[F.SG_Y] = y; l[F.SG_MATURITE] = mat; l[F.SG_ETAT] = etat; return l; };

// tout ce que la carte sait écrire à l'acte I, dans des scènes qui ne se gênent pas
const G = F.GENRES_INTENTION, EPINGLES = [{ numero: 3, x: 50, y: 42, t0: 100 }, { numero: 5, x: 62, y: 34, t0: 160 }];
// (refondu à la décision 182 (c) du J3 : l'épingle dit ce que la Poussée a fait de son chemin, champ 56 ; forme d'avant, partout : le reste à verser, « 20 S »)
const POUSSE = '2\u00a0cellules sur\u00a08';
const PLEINE = () => monde({
  s1: { cheminsPoussee: [[3, 8, 2, 750, 1500, 340]] },
  coeurs: [{ x: 40, y: 52, faim: 3, cible: [30, 60] }], troncons: [{ x0: 44, y0: 52, x1: 58, y1: 52, debit: 4 }], objectif: { id: 1, progres: 1, cible: 8, gisement: 1 }, epingles: [EPINGLES[0]],
  j2: { intentionsAutres: [[2, G.coupeEtrangere, 58, 50, 0, 360]], poussees: [[1, 0, 3, 20, 340]], contact: (x, y) => (x === 60 && y === 52 ? 2 : 0), tableauBord: [[0, 0, 0, 0.4]],
    annonces: [[F.GENRES_ANNONCE.prelevement, 200, 900, 960, 0, 47, 52, 3, 52 * W + 46, 52 * W + 47, 52 * W + 48, 0]],
    structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 75, 40, coderEtat(false, 6), 0, 1000, 0, 5]] },
});
const QUESTION = { x: 50, y: 60, typeAppel: 'etendue' };

// (titre refondu à S1-2c3, décision 172 b, 2 : un mot sans sujet laisse le toucher passer ; forme d'avant : « ou null (la carte de lecture) »)
test('163 (c) : la liste des genres est complète : chaque mot que les trois modules posent sur la carte a son sujet, ou null (le toucher va à ce qui est dessous)', async () => {
  const { SUJETS } = await import('../src/interface/etiquettes.js');
  const lire = f => readFileSync(new URL(`../src/interface/${f}.js`, import.meta.url), 'utf8'), genres = new Set();
  for (const m of lire('ressenti').matchAll(/\b(?:etiquette|epingle)\('(\w+)'/g)) genres.add(m[1]);
  for (const m of lire('lentilles').matchAll(/etiquetteDans\(t, camera, mesurer, '(\w+)'/g)) genres.add(m[1]);
  const appels = [...lire('ecran-j2').matchAll(/(?<!function )\betiquette\((.*)\);/g)], nommes = appels.map(m => /'(\w+)', \w+$/.exec(m[1])?.[1]);
  assert.equal(appels.length, 6); for (const g of nommes) { assert.ok(g); genres.add(g); }
  assert.deepEqual([...genres].filter(g => !Object.hasOwn(SUJETS, g)), []);
  // (refondu à la décision 203 (d), § 0.85 : « second », le compte à rebours de ta part détachée ; avant : 18)
  // (refondu à la décision 219 (f), lot T2b-9 : « parade », le geste qui pare une coupe annoncée, à ses ciseaux ; avant : 19)
  assert.equal(genres.size, 20, [...genres].join(' '));   // (refondu à la décision 172 (c), point 5 : « reste », les restes gris d'une rivale ; avant : 17)
    // les cinq autres (vide, objectif, menace, marque, fleche) n'ont pas de genre dans la scène
});

// (refondu à S1-2c3, décision 172 b, 2 : « Un mot de la carte n'avale pas un ordre. ») Forme d'avant : « aucun mot tracé sur la carte ne laisse poser un
// Appel dessous » ; pour chaque mot, `r.soumis` vide, aucune question, et « une feuille ou la carte de lecture, pas rien ». Un mot qui ouvre une feuille
// garde cette règle ; un mot qui n'en ouvre pas donne maintenant, au toucher, ce que donne le même point sans mot
test('163 (c) et 172 (b) 2 : un mot tracé sur la carte ouvre la feuille de ce qu\'il nomme, sans Appel dessous ; un mot qui n\'ouvre rien laisse le toucher à ce qui est dessous, sous les trois lentilles et pendant une question', () => {
  const vus = new Set(), ouvrent = new Set(), passent = new Set(), fait = r => [r.soumis, r.lances, r.etat.feuille, r.etat.question, r.etat.message?.cle ?? null, r.etat.loupe !== null];
  for (const page of [{}, { etat: { lentille: 1 } }, { etat: { lentille: 2 }, solidite: 2 }, { etat: { question: QUESTION } }]) for (const genre of ['souris', 'doigt']) {
    const b = sur(PLEINE(), page, { genre }), nu = doigt(PLEINE(), { camera: CAMERA, genre });
    for (const m of b.ecrits) {
      if (/^[±+−]? ?\d+( S)?$/.test(m.texte) && !page.etat?.question) continue;   // les chiffres de Flux : l'essai suivant
      vus.add(m.texte);
      for (const [dx, dy] of [[0, 0], [-5, 0], [5, 0], [0, 4], [0, -4]]) {
        const r = b.toucher([m.x + dx, m.y + dy]);
        assert.equal(r.etat.lecture, null, `« ${m.texte} » : aucune carte de lecture à la place d'un ordre`);
        if (r.etat.feuille !== null) { ouvrent.add(m.texte); assert.deepEqual([r.soumis, r.etat.question], [[], null], `« ${m.texte} » (${genre}, lentille ${page.etat?.lentille ?? 0}) : un Appel dessous`); continue; }
        passent.add(m.texte); assert.deepEqual(fait(r), fait(nu.toucher([m.x + dx, m.y + dy])), `« ${m.texte} » (${genre}, lentille ${page.etat?.lentille ?? 0}, ${dx}, ${dy}) : ce qui est dessous répond`);
      }
    }
  }
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; formes d'avant : « 'Ton cœur → flocon' », ici et à la feuille plus bas
  for (const t of ['vide', 'Ta cellule tombe en moins de 12 s', 'Ton cœur a faim\u00a0: il part vers ce qui te nourrit', 'Objectif · flocon riche', '✂ Scalpel 1:00', POUSSE, 'Pont', '1']) assert.ok(vus.has(t), `${t} : ${[...vus].join(' | ')}`);
  // (T2b-16, décision 244) Formes d'avant : « Coupe d'Azur dans 3 s »
  assert.ok([...vus].some(t => /^Azur te coupe dans/.test(t)), [...vus].join(' | '));
  for (const t of ['vide', 'Objectif · flocon riche', '✂ Scalpel 1:00']) assert.ok(passent.has(t) && !ouvrent.has(t), `${t} n'ouvre rien : ${[...passent].join(' | ')}`);
  // (refondu à la réunion de T2a ; formes d'avant, d'avant la décision 172 c : « 'ta cellule tombe dans 2 pouls', 'Ton cœur → flocon' »)
  for (const t of ['Ta cellule tombe en moins de 12 s', 'Ton cœur a faim\u00a0: il part vers ce qui te nourrit', POUSSE, 'Pont', '1']) assert.ok(ouvrent.has(t) && !passent.has(t), `${t} ouvre : ${[...ouvrent].join(' | ')}`);
});

test('163 (c) : chaque mot ouvre la feuille de ce qu\'il nomme : la coupe annoncée, la cellule qui tombe, le cœur en marche, la Poussée, la structure d\'Azur', () => {
  const b = sur(PLEINE(), { etat: { lentille: 2 }, solidite: 2 });
  const feuille = t => { const m = mot(b, t); return b.toucher([m.x, m.y]).etat.feuille; };
  assert.deepEqual([feuille(/^Azur te coupe/).genre, feuille(/^Azur te coupe/).org], ['epingleRivale', 2]);
  // (refondu à la décision 172 (c), point 3 : les deux couches disent à qui est la cellule ; formes d'avant : « ta cellule tombe dans 2 pouls », et de la Solidité « tombe dans 2 pouls »)
  const tombe = b.ecrits.filter(e => dit(e) === 'Ta cellule tombe en moins de 12 s'); assert.equal(tombe.length, 2);
  for (const m of tombe) assert.equal(b.toucher([m.x, m.y]).etat.feuille.genre, 'rivale');
  assert.equal(feuille('Ton cœur a faim : il part vers ce qui te nourrit').genre, 'coeur');
  assert.deepEqual([feuille('2 cellules sur 8').genre, feuille('2 cellules sur 8').numero], ['epingle', 3]);
  assert.deepEqual([feuille('Pont').genre, feuille('Pont').numero, feuille('Pont').org], ['structureAutre', 9, 2]);
});

// (refondu, décision 186 d ; forme d'avant : « s'use dans »)
test('163 (c) : le mot d\'une épingle ouvre sa feuille, celle-là même : « en attente », « d\'abord », « s\'éteint dans », deux épingles', () => {
  const b = sur(monde({ epingles: EPINGLES, s1: { ordres: [ordre({ servie: 1, dabord: 1, sans: 200, reste: 100 }), ordre()] } }));
  for (const [t, numero] of [[/^1 · d'abord/, 3], [/s'éteint dans/, 3], [/^2 · en attente/, 5]]) {
    const m = mot(b, t), r = b.toucher([m.x, m.y]);
    assert.deepEqual([r.etat.feuille?.genre, r.etat.feuille?.numero, r.soumis.length], ['epingle', numero, 0], String(t));
  }
});

// (refondu à S1-2c3, 172 b, 2) forme d'avant : « une rupture, un trou, une annonce parée […] se lisent sur place, sans Appel » : aucun ordre soumis, et la
// carte de lecture du lieu nommé, à moins d'un px de lui. Le toucher y vaut maintenant celui du point
test('163 (c) et 172 (b) 2 : le cœur affamé, le site, le cœur passé ailleurs ouvrent leur feuille ; une rupture, un trou, une annonce parée laissent passer le toucher', () => {
  const faim = sur(monde({ coeurs: [{ x: 40, y: 52, faim: 2 }], s1: { echeances: [[4, 240, 420, 40, 52, 2]] } })), t = faim.ecrits.find(e => /cœur|sucre/i.test(e.texte));
  assert.ok(t, faim.ecrits.map(e => e.texte).join(' | ')); assert.equal(faim.toucher([t.x, t.y]).etat.feuille?.genre, 'coeur');
  // (refondu au lot T3-1, décision 230 e : sa maturité ne s'écrit que sur le site touché. Forme d'avant : sans feuille ouverte, le mot y était déjà) le site répond ; sa feuille ouverte, le mot aussi
  const germe = () => monde({ j3: { sitesOrgane: [site(54, 52, 7, F.ETATS_SITE.germe)] } }), tu = sur(germe()); assert.ok(!tu.ecrits.some(e => /sur 10/.test(dit(e)))); assert.equal(tu.toucher(tu.ecran(54, 52)).etat.feuille?.genre, 'site');
  const s = sur(germe(), { etat: { feuille: { genre: 'site', numero: tu.toucher(tu.ecran(54, 52)).etat.feuille.numero } } }), m = mot(s, '7 sur 10');
  assert.equal(s.toucher([m.x, m.y]).etat.feuille?.genre, 'site');
  const modele = M => {
    M.ruptures.push({ x: 50, y: 52, texte: 'Rompu ici : ta coupe', t0: 300 }); M.trous.push({ x: 64, y: 58, x0: 63, y0: 58, x1: 65, y1: 58, texte: 'un trou de 2 cases reste', t0: 300 });
    M.parees.push({ x: 56, y: 40, texte: 'Coupe parée', age: 0, t0: 300 }); M.sauts.push({ x0: 58, y0: 52, x1: 40, y1: 52, texte: 'ton cœur bat ici', t0: 300 });
  };
  const b = sur(monde(), { modele }), nu = doigt(monde(), { camera: CAMERA }); let appels = 0;
  for (const texte of ['Rompu ici : ta coupe', 'un trou de 2 cases reste', 'Coupe parée']) {
    const e = mot(b, texte), r = b.toucher([e.x, e.y]), s = nu.toucher([e.x, e.y]); appels += r.soumis.length;
    assert.deepEqual([r.soumis, r.etat.question, r.etat.feuille, r.etat.lecture], [s.soumis, s.etat.question, s.etat.feuille, null], texte);
    assert.ok(r.soumis.length === 1 || r.etat.feuille !== null || r.etat.message !== null, `${texte} : le toucher répond`);
  }
  assert.ok(appels > 0, 'sur le sol nu, un Appel');
  // la feuille de son cœur ouverte, le même toucher la ferme et fait ce qu'il ferait sans le mot (260 a, 3) : il n'est pas avalé, et dit s'il appellera la fois d'après
  const cles = ['Rompu ici : ta coupe', 'un trou de 2 cases reste', 'Coupe parée'].map(texte => { const e = mot(b, texte), ouvrir = q => (ctl, p) => { const a = q.ecran(40, 52); p('bas', a); p('haut', a); assert.equal(ctl.etat().feuille?.genre, 'coeur'); }, r = b.toucher([e.x, e.y], ouvrir(b)), s = nu.toucher([e.x, e.y], ouvrir(nu)); assert.deepEqual([r.soumis, r.etat.feuille, r.etat.message?.cle], [s.soumis, s.etat.feuille, s.etat.message?.cle], texte); return r.etat.message?.cle; });
  assert.ok(cles.includes('feuilleFermee'), cles.join());
  const c = mot(b, 'ton cœur bat ici'); assert.equal(b.toucher([c.x, c.y]).etat.feuille?.genre, 'coeur');
});

// (refondu à S1-2c3, 172 b, 2) forme d'avant : sur « vide », `[effet(r), r.soumis.length]` valait `['rien', 0]`, et la carte de lecture s'ouvrait
test('163 (c) et 172 (b) 2 : sur « vide » comme à côté du mot, le flocon se touche, sous Flux aussi où « 0 S » s\'écrit dessus ; un chiffre de Flux laisse passer l\'Appel vers le flocon qu\'il compte', () => {
  for (const page of [{}, { etat: { lentille: 1 } }]) {
    const b = sur(monde(), page), m = mot(b, 'vide'), r = b.toucher([m.x, m.y]);
    assert.deepEqual([effet(r), r.soumis[0]?.typeAppel, r.etat.lecture], ['appel', 'gisement', null], 'sur le mot');
    const q = b.ecran(60, 64), a = b.toucher(q);   // deux cellules sous le centre : dans son disque, hors du mot
    assert.deepEqual([effet(a), a.soumis[0]?.typeAppel], ['appel', 'gisement'], 'hors du mot');
  }
  const b = sur(monde(), { etat: { lentille: 1 } }), m = mot(b, '120 S'), r = b.toucher([m.x, m.y]);
  assert.deepEqual(r.soumis.map(c => [c.type, c.typeAppel, c.x, c.y]), [['appeler', 'gisement', 30, 60]]);
});

test('163 (c) : une épingle, ou ton cœur, dessiné sous un mot, répond avant lui ; dans la question, le numéro écrit au-dessus d\'une épingle la choisit', () => {
  const v = PLEINE(), b = sur(v), m = mot(b, 'Objectif · flocon riche'), q = b.ecran(40, 52);
  assert.equal(b.toucher(q).etat.feuille?.genre, 'coeur'); assert.ok(m);
  // le mot d'une annonce d'Azur, tracé à 18 px au-dessus d'elle, en plein sur ton cœur ou sur la pointe de ton épingle
  for (const [x, y, genre, numero] of [[40, 53, 'coeur'], [50, 43, 'epingle', 3]]) {
    const n = sur(monde({ epingles: [EPINGLES[0]], j2: { intentionsAutres: [[2, G.coupeEtrangere, x, y, 0, 360]] } })), d = mot(n, /^Azur te coupe/);
    let sous = 0;
    const [px, py] = n.ecran(x, y - 1);
    for (const [dx, dy] of [[0, 0], [-5, 0], [5, 0], [0, -4], [0, 4]]) {
      if (Math.abs(py + dy - d.y) > 8) continue;   // hors du mot, en hauteur ; il est large de plus de 100 px
      const f = n.toucher([px + dx, py + dy]).etat.feuille; sous++;
      assert.deepEqual([f?.genre, f?.numero], [genre, numero], `${genre}, (${dx}, ${dy}) : ${f?.genre}`);
    }
    assert.ok(sous >= 4, `${genre} : ${sous} points sur lui, sous le mot`);
  }
  const w = monde({ epingles: [{ numero: 3, x: 50, y: 42, t0: 100 }], jetons: { libres: 0 } }), c = sur(w, { etat: { question: QUESTION } }), un = mot(c, '1');
  const r = c.toucher([un.x, un.y], (ctl, p) => { p('bas', c.ecran(56, 68)); p('haut', c.ecran(56, 68)); assert.ok(ctl.etat().question, 'la question est ouverte'); });
  assert.deepEqual(r.soumis.map(o => [o.type, o.epingle]), [['remplacer', 3]]);
});

test('163 (c) : la feuille d\'une épingle ouverte, son propre mot la referme sans la rouvrir ; le mot d\'une autre chose ouvre la sienne', () => {
  const b = sur(monde({ epingles: EPINGLES, s1: { ordres: [ordre({ servie: 1, dabord: 1 }), ordre()] } })), un = mot(b, /^1 · d'abord/), deux = mot(b, /^2 · en attente/);
  const ouvrir = (ctl, p) => { const cam = { cx: b.camera.cx, cy: b.camera.cy }; p('bas', [un.x, un.y]); p('haut', [un.x, un.y]); assert.equal(ctl.etat().feuille?.numero, 3); b.camera.cx = cam.cx; b.camera.cy = cam.cy; b.camera.cible = null; };
  let r = b.toucher([un.x, un.y], ouvrir); assert.deepEqual([r.etat.feuille, r.soumis.length], [null, 0]);
  r = b.toucher([deux.x, deux.y], ouvrir); assert.deepEqual([r.etat.feuille?.numero, r.soumis.length], [5, 0]);
});

// (refondu à S1-2c3, 172 b, 2) forme d'avant, sept points : « la carte de lecture d'un mot reste tant que la souris est près (30 px, 9 s de repos), suit
// son lieu quand la vue bouge, et se ferme au geste suivant, à un bouton, à Échap, au loin (60 px) ». Aucun toucher n'ouvre plus cette carte ; elle
// reste celle du repos de la souris et de l'appui long, qui ne passent pas devant un ordre
test('172 (b) 2 : aucun toucher n\'ouvre de carte de lecture ; le repos de la souris sur un mot ouvre la sienne, et le toucher qui suit la ferme et répond', () => {
  for (const genre of ['souris', 'doigt']) {
    const b = sur(monde(), {}, { genre }), m = mot(b, 'vide'), r = b.toucher([m.x, m.y]); assert.equal(r.etat.lecture, null, genre);
    if (genre === 'doigt') continue;
    const q = b.toucher([m.x, m.y], ctl => {
      const bouge = (x, t) => ctl.gestes.pointeur({ phase: 'bouge', id: 1, x, y: m.y, t, genre, bouton: -1 });
      bouge(m.x + 6, 100); bouge(m.x, 140); for (let t = 200; t < 990; t += 100) ctl.image(t, 0);
      assert.ok(ctl.etat().lecture !== null, 'le repos la montre');
    });
    assert.equal(q.etat.lecture, null); assert.deepEqual(q.soumis.map(c => c.type), ['appeler'], 'le toucher répond');
  }
});

test('163 (c) : la partie arrêtée, le mot d\'une première apparition reste et se touche (« Veine en déclin », graine 13 à 1:11) ; en marche il s\'efface après ses 6 s', () => {
  const v = monde({ structures: [{ numero: 4, t: 'tronc', sursis: true, cellules: segment(46, 52, 56, 52) }] }), jouer = pause => {
    const E = creerEmergences({ j2: true }); E.trame(v, 10);
    const n = [E.actives(v, 10, null, false).map(a => a.nom).join() === 'Veine en déclin' ? 1 : 0, E.actives(v, 12, null, pause).length, E.actives(v, 60, null, pause).length];
    return [...n, E.actives(v, 63, null, false).length, E.actives(v, 67, null, false).length];
  };
  assert.equal(DUREE_PUCE, 6);
  assert.deepEqual(jouer(true), [1, 1, 1, 1, 0], '2 s de marche, 50 s d\'arrêt, puis les 4 s qui restaient');
  assert.deepEqual(jouer(false), [1, 1, 0, 0, 0]);
});

// (refondu à S1-2c3, 172 b, 2) forme d'avant : la liste finissait par « la carte de lecture tenue », `.hud .carte[data-tenue="1"]` ; aucun toucher ne l'ouvre plus
test('163 (c) : une plaque de texte qui cache la carte prend le doigt : l\'Objectif, la Menace, la ligne du carnet ; (260 a, 2) pas un refus, qui le laisse à ce qui est dessous', () => {
  const r = STYLE.split('\n').find(l => l.startsWith('.hud .objectif.u1,') && l.includes('pointer-events: auto'));
  assert.ok(r, 'la règle'); for (const s of ['.hud .objectif.u1', '.hud .menace.u1', '.hud .carnet.u1 > span']) assert.ok(r.split('{')[0].split(',').map(x => x.trim()).includes(s), s); assert.doesNotMatch(r.split('{')[0], /refus/);
  assert.match(r, /touch-action: none/);
});
