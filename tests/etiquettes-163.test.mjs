// Décision 163 (c) du J3 (sprint S1, lot A « Viser juste ») : « toucher une étiquette, c'est toucher ce qu'elle nomme. Jamais un Appel
// posé sous un mot qu'on voulait lire. » Le joueur neuf (graine 13, 1:11) a touché « Veine en déclin » : un Appel s'est posé dessous.
// Les mots sont relevés sur les appels faits aux deux toiles de la page (pageDe), non sur ce que le contrôle en lit.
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
const PLEINE = () => monde({
  coeurs: [{ x: 40, y: 52, faim: 3, cible: [30, 60] }], troncons: [{ x0: 44, y0: 52, x1: 58, y1: 52, debit: 4 }], objectif: { id: 1, progres: 1, cible: 8, gisement: 1 }, epingles: [EPINGLES[0]],
  j2: { intentionsAutres: [[2, G.coupeEtrangere, 58, 50, 0, 360]], poussees: [[1, 0, 3, 20, 340]], contact: (x, y) => (x === 60 && y === 52 ? 2 : 0), tableauBord: [[0, 0, 0, 0.4]],
    annonces: [[F.GENRES_ANNONCE.prelevement, 200, 900, 960, 0, 47, 52, 3, 52 * W + 46, 52 * W + 47, 52 * W + 48, 0]],
    structuresAutres: [[2, 9, coderStructure(TYPES_STRUCTURE.pont, 0), 75, 40, coderEtat(false, 6), 0, 1000, 0, 5]] },
});
const QUESTION = { x: 50, y: 60, typeAppel: 'etendue' };

test('163 (c) : la liste des genres est complète : chaque mot que les trois modules posent sur la carte a son sujet, ou null (la carte de lecture)', async () => {
  const { SUJETS } = await import('../src/interface/etiquettes.js');
  const lire = f => readFileSync(new URL(`../src/interface/${f}.js`, import.meta.url), 'utf8'), genres = new Set();
  for (const m of lire('ressenti').matchAll(/\b(?:etiquette|epingle)\('(\w+)'/g)) genres.add(m[1]);
  for (const m of lire('lentilles').matchAll(/etiquetteDans\(t, camera, mesurer, '(\w+)'/g)) genres.add(m[1]);
  const appels = [...lire('ecran-j2').matchAll(/(?<!function )\betiquette\((.*)\);/g)], nommes = appels.map(m => /'(\w+)', \w+$/.exec(m[1])?.[1]);
  assert.equal(appels.length, 6); for (const g of nommes) { assert.ok(g); genres.add(g); }
  assert.deepEqual([...genres].filter(g => !Object.hasOwn(SUJETS, g)), []);
  assert.equal(genres.size, 18, [...genres].join(' '));   // (refondu à la décision 172 (c), point 5 : « reste », les restes gris d'une rivale ; avant : 17)
    // les cinq autres (vide, objectif, menace, marque, fleche) n'ont pas de genre dans la scène
});

test('163 (c) : aucun mot tracé sur la carte ne laisse poser un Appel dessous, sous les trois lentilles et pendant une question ; ses chiffres de Flux, posés sur ce qu\'ils nomment, laissent passer', () => {
  const vus = new Set();
  for (const page of [{}, { etat: { lentille: 1 } }, { etat: { lentille: 2 }, solidite: 2 }, { etat: { question: QUESTION } }]) for (const genre of ['souris', 'doigt']) {
    const b = sur(PLEINE(), page, { genre });
    for (const m of b.ecrits) {
      if (/^[±+−]? ?\d+( S)?$/.test(m.texte) && m.texte !== '20 S' && !page.etat?.question) continue;   // les chiffres de Flux : l'essai suivant
      vus.add(m.texte);
      for (const [dx, dy] of [[0, 0], [-5, 0], [5, 0], [0, 4], [0, -4]]) {
        const r = b.toucher([m.x + dx, m.y + dy]);
        assert.deepEqual(r.soumis, [], `« ${m.texte} » (${genre}, lentille ${page.etat?.lentille ?? 0}) : un Appel dessous`);
        assert.equal(r.etat.question, null, `« ${m.texte} » : ni la question d'un Appel`);
        assert.ok(r.etat.feuille !== null || r.etat.lecture !== null, `« ${m.texte} » : une feuille ou la carte de lecture, pas rien`);
      }
    }
  }
  // refondu à la décision 172 (c), point 6 (cahier du J3, § 0.54 : la flèche suit le chemin du cœur et dit pourquoi il part) ; formes d'avant : « 'Ton cœur → flocon' », ici et à la feuille plus bas ; à cette taille le mot entier ne tient pas entre l'objectif et le scalpel, il se dit en court
  for (const t of ['vide', 'Ta cellule tombe dans 2 pouls', 'Ton cœur a faim\u00a0: il part manger', 'Objectif · flocon riche', '✂ Scalpel 1:00', '20 S', 'Pont', '1']) assert.ok(vus.has(t), `${t} : ${[...vus].join(' | ')}`);
  assert.ok([...vus].some(t => /^Coupe d'Azur dans/.test(t)), [...vus].join(' | '));
});

test('163 (c) : chaque mot ouvre la feuille de ce qu\'il nomme : la coupe annoncée, la cellule qui tombe, le cœur en marche, la Poussée, la structure d\'Azur', () => {
  const b = sur(PLEINE(), { etat: { lentille: 2 }, solidite: 2 });
  const feuille = t => { const m = mot(b, t); return b.toucher([m.x, m.y]).etat.feuille; };
  assert.deepEqual([feuille(/^Coupe d'Azur/).genre, feuille(/^Coupe d'Azur/).org], ['epingleRivale', 2]);
  // (refondu à la décision 172 (c), point 3 : les deux couches disent à qui est la cellule ; forme d'avant de la Solidité : « tombe dans 2 pouls »)
  const tombe = b.ecrits.filter(e => dit(e) === 'Ta cellule tombe dans 2 pouls'); assert.equal(tombe.length, 2);
  for (const m of tombe) assert.equal(b.toucher([m.x, m.y]).etat.feuille.genre, 'rivale');
  assert.equal(feuille('Ton cœur a faim : il part manger').genre, 'coeur');
  assert.deepEqual([feuille('20 S').genre, feuille('20 S').numero], ['epingle', 3]);
  assert.deepEqual([feuille('Pont').genre, feuille('Pont').numero, feuille('Pont').org], ['structureAutre', 9, 2]);
});

test('163 (c) : le mot d\'une épingle ouvre sa feuille, celle-là même : « en attente », « d\'abord », « s\'use dans », deux épingles', () => {
  const b = sur(monde({ epingles: EPINGLES, s1: { ordres: [ordre({ servie: 1, dabord: 1, sans: 200, reste: 100 }), ordre()] } }));
  for (const [t, numero] of [[/^1 · d'abord/, 3], [/s'use dans/, 3], [/^2 · en attente/, 5]]) {
    const m = mot(b, t), r = b.toucher([m.x, m.y]);
    assert.deepEqual([r.etat.feuille?.genre, r.etat.feuille?.numero, r.soumis.length], ['epingle', numero, 0], String(t));
  }
});

test('163 (c) : le cœur affamé et le site ouvrent leur feuille ; une rupture, un trou, une annonce parée, le cœur passé ailleurs se lisent sur place, sans Appel', () => {
  const faim = sur(monde({ coeurs: [{ x: 40, y: 52, faim: 2 }], s1: { echeances: [[4, 240, 420, 40, 52, 2]] } })), t = faim.ecrits.find(e => /cœur|sucre/i.test(e.texte));
  assert.ok(t, faim.ecrits.map(e => e.texte).join(' | ')); assert.equal(faim.toucher([t.x, t.y]).etat.feuille?.genre, 'coeur');
  const s = sur(monde({ j3: { sitesOrgane: [site(54, 52, 7, F.ETATS_SITE.germe)] } })), m = mot(s, '7 sur 10');
  assert.equal(s.toucher([m.x, m.y]).etat.feuille?.genre, 'site');
  const modele = M => {
    M.ruptures.push({ x: 50, y: 52, texte: 'Rompu ici : ta coupe', t0: 300 }); M.trous.push({ x: 64, y: 58, x0: 63, y0: 58, x1: 65, y1: 58, texte: 'un trou de 2 cases reste', t0: 300 });
    M.parees.push({ x: 56, y: 40, texte: 'Coupe parée', age: 0, t0: 300 }); M.sauts.push({ x0: 58, y0: 52, x1: 40, y1: 52, texte: 'ton cœur bat ici', t0: 300 });
  };
  const b = sur(monde(), { modele });
  for (const [texte, x, y] of [['Rompu ici : ta coupe', 50, 52], ['un trou de 2 cases reste', 64, 58], ['Coupe parée', 56, 40]]) {
    const e = mot(b, texte), r = b.toucher([e.x, e.y]), q = b.ecran(x, y);
    assert.deepEqual([r.soumis.length, r.etat.question, r.etat.feuille], [0, null, null], texte);
    assert.ok(r.etat.lecture && Math.hypot(r.etat.lecture.x - q[0], r.etat.lecture.y - q[1]) < 1, `${texte} : la carte de lecture du lieu nommé, ${JSON.stringify(r.etat.lecture)}`);
  }
  const c = mot(b, 'ton cœur bat ici'); assert.equal(b.toucher([c.x, c.y]).etat.feuille?.genre, 'coeur');
});

test('163 (c) : « vide » se lit, sous Flux aussi où « 0 S » s\'écrit dessus ; à côté du mot, le flocon se touche comme avant ; un chiffre de Flux laisse passer l\'Appel vers le flocon qu\'il compte', () => {
  for (const page of [{}, { etat: { lentille: 1 } }]) {
    const b = sur(monde(), page), m = mot(b, 'vide'), r = b.toucher([m.x, m.y]);
    assert.deepEqual([effet(r), r.soumis.length], ['rien', 0]); assert.ok(r.etat.lecture);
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
    const n = sur(monde({ epingles: [EPINGLES[0]], j2: { intentionsAutres: [[2, G.coupeEtrangere, x, y, 0, 360]] } })), d = mot(n, /^Coupe d'Azur/);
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

test('163 (c) : la carte de lecture d\'un mot reste tant que la souris est près, suit son lieu quand la vue bouge, et se ferme au geste suivant, à un bouton, à Échap, au loin', () => {
  const ouvert = (suite, genre = 'souris') => { const b = sur(monde(), {}, { genre }), m = mot(b, 'vide'), r = b.toucher([m.x, m.y]); assert.ok(r.etat.lecture, 'ouverte'); return suite(r.ctl, m, b) ?? r.ctl.etat().lecture; };
  const survol = (ctl, x, y) => ctl.gestes.pointeur({ phase: 'bouge', id: 1, x, y, t: 5000, genre: 'souris', bouton: -1 });
  assert.ok(ouvert((ctl, m) => { survol(ctl, m.x + 30, m.y); ctl.image(5000, 0); }), 'à 30 px');
  assert.ok(ouvert((ctl, m) => { survol(ctl, m.x + 5, m.y); for (let t = 5000; t < 9000; t += 100) ctl.image(t, 0); }), 'le repos de la souris ne la remplace pas');
  assert.equal(ouvert((ctl, m) => { survol(ctl, m.x + 60, m.y); }), null, 'à 60 px');
  assert.equal(ouvert(ctl => { ctl.gestes.touche({ phase: 'bas', code: 'Escape', t: 5000, repete: false }); }), null, 'Échap');
  assert.equal(ouvert(ctl => { ctl.bouton('pause'); }), null, 'un bouton');
  assert.equal(ouvert((ctl, m, b) => { const p = b.ecran(70, 66); ctl.gestes.pointeur({ phase: 'bas', id: 1, x: p[0], y: p[1], t: 5000, genre: 'souris', bouton: 0 }); ctl.gestes.pointeur({ phase: 'haut', id: 1, x: p[0], y: p[1], t: 5040, genre: 'souris', bouton: 0 }); }), null, 'le toucher suivant');
  const l = ouvert((ctl, m, b) => { b.camera.cx += 3; ctl.image(5000, 0); const q = b.ecran(60, 62), e = ctl.etat().lecture; assert.ok(Math.hypot(e.x - q[0], e.y - q[1]) < 0.01, `${JSON.stringify(e)} contre ${q}`); }, 'doigt');
  assert.ok(l, 'le lieu est encore à l\'écran');
  assert.equal(ouvert((ctl, m, b) => { b.camera.cx += 80; ctl.image(5000, 0); }, 'doigt'), null, 'le lieu sort de l\'écran');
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

test('163 (c) : une plaque de texte qui cache la carte prend le doigt : l\'Objectif, la Menace, la ligne du carnet, la ligne d\'un refus, la carte de lecture tenue', () => {
  const r = STYLE.split('\n').find(l => l.startsWith('.hud .objectif.u1,') && l.includes('pointer-events: auto'));
  assert.ok(r, 'la règle'); for (const s of ['.hud .objectif.u1', '.hud .menace.u1', '.hud .carnet.u1 > span', '.hud .refus > span', '.hud .carte[data-tenue="1"]']) assert.ok(r.split('{')[0].split(',').map(x => x.trim()).includes(s), s);
  assert.match(r, /touch-action: none/);
});
