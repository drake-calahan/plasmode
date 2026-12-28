// Décision 172 (c), points 3 et 5 : à qui est ce qui s'use, contre quoi, et le nom des restes gris. Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md,
// § 4 et § 6, défauts 4 et 7) a lu « 2 usées, la première dans 1 pouls » sans savoir si c'étaient les siennes, « s'use dans 0:00 » sans savoir ce qui
// s'usait, et a cru mort sans danger un bras coupé qui usait encore le sien. Rejouées : presque toutes ses usures de la graine 22, et trois de la graine 21,
// viennent d'un reste d'Azur coupé de son cœur, non d'elle. Mutations qui doivent faire échouer un essai : tools/sondes/mutations-s2e.mjs.
// (208 b, 5, 26/12) une durée se dit en secondes, « en moins de 6 s », « dans 6 s » ; forme d'avant : « dans 1 pouls », « dans 0:05 »
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerRessenti, placerRessenti } from '../src/interface/ressenti.js';
import { feuilleDe } from '../src/interface/hud.js';
import { couchesJ2 } from '../src/interface/lentilles.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { rejouerNeuf } from './aides/rejeu-neuf.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, G = F.GENRES_INTENTION, net = t => t.replaceAll('\u00a0', ' ');
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };

/** Sa partie, une trame par tic de `de` à `a`, le ressenti nourri depuis `de` : voir(v, modèle, ressenti). */
function suivre(graine, plages, voir) {
  const lecteur = F.creerLecteur(), r = creerRessenti(), fin = Math.max(...plages.map(p => p[1]));
  rejouerNeuf(graine, { joueur: 'e', fin: fin + 1, suivre(m, P) {
    if (!plages.some(([de, a]) => m.tic - 1 >= de && m.tic - 1 <= a)) return;
    const t = prendreTrame(P), v = lecteur.lire(t.buffer);
    r.trame(v); voir(v, r.modele, r); rendreTrame(P, t.buffer);
  } });
}
// par un second calcul : une cellule d'Azur montrée et coupée de tout cœur ; les cellules d'elle qui touchent la cellule i (8 voisines)
const estReste = (v, i) => v.proprio[i] === AZUR && v.cellules[F.CE_LARGEUR * i + F.CE_SAT] === F.SAT_LAMBEAU;
const quiTouche = (v, i, org) => { const l = []; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const j = i + b * v.W + a; if (j !== i && v.proprio[j] === org) l.push(j); } return l; };

// ses coups du § 4, au tic où il les a lus : [graine, tic, ce que l'écran dit désormais]
// (refondu, décision 251 c, 4 : ce que l'écran nommait « un reste » est « un bras coupé d'Azur » ; formes d'avant : « contre un reste d'Azur », « Ta cellule contre un reste : 12 s »)
const LUS = [
  [21, 1489, ['2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s']],                 // 2:29, « je n'étais pas sûr que ce soient les miennes »
  [21, 1580, ['2 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 6 s']],                // 2:38
  // (refondu à la décision 184 (a), cahier du J3, § 0.66 : sa Morsure, posée au tic 1 581, ne prend qu'au tic 1 619 ; forme d'avant, fausse : « mordues par toi »)
  [21, 1589, ['2 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 6 s']],                 // 2:38, sa Morsure vient d'être posée
  [21, 3020, ['Ta cellule tombe en moins de 12 s contre un bras coupé d\'Azur']],                               // 5:02
  [21, 3560, ['2 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 12 s']],     // 5:56
  [22, 1530, ['2 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s', 'Ta cellule tombe en moins de 6 s contre un bras coupé d\'Azur']],
  [22, 1720, ['Ta cellule tombe en moins de 6 s contre Azur', 'Ta cellule tombe en moins de 18 s contre un bras coupé d\'Azur']],
  [22, 1740, ['3 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s']],     // 2:52 à 2:56, « je croyais ce bras mort sans danger »
  [22, 1790, ['3 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s']],     // 2:59
  [22, 2670, ['Ta cellule tombe en moins de 6 s contre un bras coupé d\'Azur']],                               // 4:27, « contact avec un filament gris, je crois »
  // (refondu à la décision 184 (a) : posée au tic 2 701, elle ne prend qu'au tic 2 759 ; forme d'avant, fausse : « mordues par toi »)
  [22, 2750, ['2 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 6 s']],
];

test('172 (c) 3 : ses usures rejouées — chaque combat dit à qui est ce qui s\'use et contre quoi, à l\'instant où il l\'a lu', () => {
  for (const graine of [21, 22]) {
    const L = LUS.filter(l => l[0] === graine), dits = new Map();
    suivre(graine, L.map(l => [l[1], l[1]]), (v, m) => dits.set(v.tic, m.tombes.map(t => net(t.texte))));
    for (const [, tic, attendu] of L) assert.deepEqual([...dits.get(tic)].sort(), [...attendu].sort(), `graine ${graine}, tic ${tic}`);
  }
});

// refondu à la décision 184 (c) : ce qui use le plus, au nombre des voisines, grises ou vives. Forme d'avant : « un reste » seulement si toutes étaient grises
test('172 (c) 3 : tout au long de ses mêlées, le nombre à toi, le nombre à elle et l\'adversaire sont ceux que la trame montre, par un second calcul', () => {
  let vus = 0; const contre = { Azur: 0, reste: 0 };
  for (const [graine, plages] of [[21, [[1480, 1640], [3010, 3050], [3500, 3570]]], [22, [[1500, 1620], [1700, 1800], [2660, 2700], [2740, 2760]]]]) {
    suivre(graine, plages, (v, m) => {
      const perdent = []; for (let i = 0; i < v.N; i++) if (v.contact[i] > 0 && v.contact[i] < F.CONTACT_SANS_PERTE) perdent.push(i);
      if (m.tombes.length !== 1 || Math.min(...perdent.map(i => v.contact[i])) > 3) return;
      const t = m.tombes[0], dedans = perdent.filter(i => i % v.W >= t.x0 && i % v.W <= t.x1 && Math.floor(i / v.W) >= t.y0 && Math.floor(i / v.W) <= t.y1);
      const miennes = dedans.filter(i => v.proprio[i] === F.JOUEUR), siennes = dedans.filter(i => v.proprio[i] === AZUR), dit = net(t.texte), ou = `graine ${graine}, tic ${v.tic} : ${dit}`;
      vus++;
      assert.equal(miennes.length, /Ta cellule/.test(dit) ? 1 : Number(/(\d+) cellules? à toi/.exec(dit)?.[1] ?? 0), `${ou} : ${miennes.length} à toi`);
      assert.equal(siennes.length, /^Une cellule d'Azur/.test(dit) ? 1 : Number(/(\d+)(?: cellules)? d'Azur/.exec(dit)?.[1] ?? 0), `${ou} : ${siennes.length} à elle`);
      const touchent = miennes.flatMap(i => quiTouche(v, i, AZUR));
      if (miennes.length > 0 && siennes.length === 0 && touchent.length > 0) {
        const gris = touchent.filter(j => estReste(v, j)).length, reste = 2 * gris > touchent.length; contre[reste ? 'reste' : 'Azur']++;
        assert.ok(dit.includes(reste ? 'contre un bras coupé d\'Azur' : 'contre Azur') || /mordue/.test(dit), ou);
      }
      assert.equal(t.soi, v.proprio[t.y * v.W + t.x] === F.JOUEUR, ou);
    });
  }
  assert.ok(vus >= 100, `${vus} trames d'un seul combat`); assert.ok(contre.Azur >= 5 && contre.reste >= 20, JSON.stringify(contre));
});

const CORPS = [...goutte(52, 52), ...segment(55, 52, 66, 52)], ELLE = [...segment(67, 48, 67, 56), ...segment(68, 60, 84, 60)].map(([x, y]) => [x, y, AZUR]);
const PRES = [[65, 52, 3], [66, 52, 1]], SIENNES = [[67, 51, 2], [67, 52, 2], [67, 53, 3]];
/** Une mêlée : `contact` ([x, y, terme]), `gris` les cellules d'Azur coupées de son cœur, `autres` ([x, y, org]) celles d'une autre rivale. */
function lire({ contact = [], gris = [], autres = [], j2 = {}, ...o } = {}) {
  const v = F.creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: ELLE, epingles: [], jetons: { libres: 1 }, tic: 300,
    j2: { ...codeAzur(CORPS.length, ELLE.length), contact: (x, y) => contact.find(c => c[0] === x && c[1] === y)?.[2] ?? 0, ...j2 }, ...o }));
  for (const [x, y] of gris) v.cellules[F.CE_LARGEUR * (y * v.W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  for (const [x, y, org] of autres) v.proprio[y * v.W + x] = org;
  return v;
}
const modeleDe = v => { const r = creerRessenti(); r.trame(v); return r.modele; };
// (refondu à la décision 184 (a) : une Morsure mord quand son bras est tracé, à la fin d'un pouls. La tienne se lit au champ 53 ; la sienne, à la trame de ce tic-là,
// ici 299. Forme d'avant : une seule trame, et « mordues » dès qu'une Morsure était posée à six cellules)
const combatDe = o => { const r = creerRessenti(); r.trame(lire({ ...o, tic: 299 })); r.trame(lire(o)); const [t] = r.modele.tombes; return [net(t.texte), t.court === null ? null : net(t.court)]; };
const BRAS = (x, y) => (Math.abs(y - 52) <= 3 && x >= 60 && x <= 70 ? F.PL_TRAIT | F.PL_BOUT | F.PL_BRAS : 0);
const MIENNE = { epingles: [{ numero: 3, x: 66, y: 52, t0: 100, type: F.TYPE_MORSURE }], s1: { porteeLame: BRAS } }, SIENNE = { j2: { intentionsAutres: [[AZUR, G.morsure, 66, 52, 1, -1]] } };
const cameraDe = (v, L = 1400, H = 966) => { const c = creerCamera({ largeur: v.W, hauteur: v.H, j2: true }); redimensionner(c, L, H); poserBoite(c, { cx: v.W / 2, cy: v.H / 2, rayon: v.W / 2 - 2 }); return c; };
const poser = (m, c, o = {}) => placerRessenti(m, c, (x, y) => versEcran(c, x + 0.5, y + 0.5), { mesurer: t => 7 * t.length, ...o });

test('172 (c) 3 : les mots — à toi, à elle, des deux côtés, seule ; « mordues » par celle dont la Morsure est posée là, et le court dit la même chose', () => {
  const cas = [
    [{ contact: PRES }, '2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s', '2 à toi s\'usent contre Azur : 6 s'],
    [{ contact: SIENNES }, '3 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 12 s', '3 d\'Azur s\'usent contre toi : 12 s'],
    [{ contact: [...PRES, ...SIENNES] }, '2 cellules à toi et 3 d\'Azur s\'usent, une à toi tombe en moins de 6 s', '2 à toi, 3 d\'Azur s\'usent : 6 s'],
    [{ contact: [[65, 52, 3], ...SIENNES] }, '1 cellule à toi et 3 d\'Azur s\'usent, une d\'Azur tombe en moins de 12 s', '1 à toi, 3 d\'Azur s\'usent : 12 s'],
    [{ contact: [[66, 52, 2]] }, 'Ta cellule tombe en moins de 12 s contre Azur', 'Ta cellule contre Azur : 12 s'],
    [{ contact: [[67, 52, 2]] }, 'Une cellule d\'Azur tombe en moins de 12 s contre toi', 'Une d\'Azur : 12 s'],
    // une Morsure ne se dit que du côté qu'elle mord : la tienne mord les siennes, la sienne mord les tiennes
    [{ contact: PRES, ...SIENNE }, '2 cellules à toi mordues par Azur, la première tombe en moins de 6 s', '2 à toi mordues par Azur : 6 s'],
    [{ contact: PRES, ...MIENNE }, '2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s', '2 à toi s\'usent contre Azur : 6 s'],
    [{ contact: SIENNES, ...MIENNE }, '3 cellules d\'Azur mordues par toi, la première tombe en moins de 12 s', '3 d\'Azur mordues par toi : 12 s'],
    [{ contact: SIENNES, ...SIENNE }, '3 cellules d\'Azur s\'usent contre toi, la première tombe en moins de 12 s', '3 d\'Azur s\'usent contre toi : 12 s'],
    [{ contact: [[66, 52, 2]], ...SIENNE }, 'Ta cellule mordue par Azur tombe en moins de 12 s', 'Ta cellule mordue par Azur : 12 s'],
    [{ contact: [[67, 52, 2]], ...MIENNE }, 'Une cellule d\'Azur mordue par toi tombe en moins de 12 s', 'Une d\'Azur mordue : 12 s'],
    // contre un reste si plus de cellules grises que de vives touchent ses cellules qui s'usent (refondu à la décision 184 (c) ; forme d'avant : « seulement si rien de vif »)
    [{ contact: PRES, gris: [[67, 51], [67, 52], [67, 53]] }, '2 cellules à toi s\'usent contre un bras coupé d\'Azur, la première tombe en moins de 6 s', '2 à toi contre un bras coupé d\'Azur : 6 s'],
    [{ contact: PRES, gris: [[67, 51]] }, '2 cellules à toi s\'usent contre Azur, la première tombe en moins de 6 s', '2 à toi s\'usent contre Azur : 6 s'],
    [{ contact: [[66, 52, 2]], gris: [[67, 51], [67, 52], [67, 53]] }, 'Ta cellule tombe en moins de 12 s contre un bras coupé d\'Azur', 'Ta cellule contre un bras coupé : 12 s'],
    // deux rivales la touchent : aucune n'est accusée seule
    [{ contact: PRES, autres: [[67, 51, 3]] }, '2 cellules à toi s\'usent contre tes rivales, la première tombe en moins de 6 s', '2 à toi contre tes rivales : 6 s'],
    // une cellule qui ne touche plus rien de montré : elle tombe, sans adversaire inventé
    [{ contact: [[58, 52, 2]] }, 'Ta cellule tombe en moins de 12 s', 'Ta cellule : 12 s'],
  ];
  for (const [o, long, court] of cas) {
    assert.deepEqual(combatDe(o), [long, court]); conforme(long); conforme(court);
    assert.ok(court.length < long.length && court.length <= 41, `${court} : ${court.length}`);
  }
});

test('172 (c) 3 : à l\'étroit, le combat garde à qui et contre quoi ; sous la lentille Solidité aussi', () => {
  const v = lire({ contact: PRES }), c = cameraDe(v, 300, 640), [e] = poser(modeleDe(v), c).etiquettes.filter(q => q.genre === 'tombe');
  assert.equal(net(e.texte), '2 à toi s\'usent contre Azur : 6 s'); assert.equal(e.alerte, true, 'rouge : à toi');
  const seul = lire({ contact: [[66, 52, 2]], gris: [[67, 51], [67, 52], [67, 53]] }), [q] = poser(modeleDe(seul), cameraDe(seul, 300, 640)).etiquettes.filter(x => x.genre === 'tombe');   // (décision 251 c, 4) trente-huit signes : 300 de large, comme au-dessus ; forme d'avant : 260, pour « Ta cellule contre un reste : 12 s »
  assert.equal(net(q.texte), 'Ta cellule contre un bras coupé : 12 s');
  const dits = o => { const w = lire(o); return couchesJ2(w, { lentille: 2 }, cameraDe(w), { solidite: 2 }).solidite.tombe.map(t => net(t.texte)); };
  assert.deepEqual([dits({ contact: [[66, 52, 2]] }), dits({ contact: [[67, 52, 2]] })], [['Ta cellule tombe en moins de 12 s'], ['Une cellule à elle tombe en moins de 12 s']]);
});

const ordre = ({ o = 2, dabord = 0, servie = 1, tenues = 0, sans = 0, seuil = 1, reste = -1 } = {}) => { const l = new Array(F.OR_LARGEUR).fill(-1); l[0] = o; l[1] = dabord; l[2] = servie; l[3] = tenues; l[4] = sans; l[5] = 0; l[6] = 0; l[15] = seuil; l[16] = reste; return l; };
// refondu à la décision 183 (a), cahier du J3, § 0.65 : la cause remplace « il n'avance plus », à l'étroit aussi. Forme d'avant : « Ton Appel s'use dans 0:12 :
// il n'avance plus », et « Ton Appel s'use dans 0:12 » à l'étroit ; la Morsure garde les siennes
// refondu à la décision 186 (d), § 0.68 : une épingle s'éteint, un bras s'use. Forme d'avant : « Ton Appel s'use dans 0:12 : il attend du sucre »
test('172 (c) 3 : l\'épingle qui s\'éteint dit ce qui s\'éteint et pourquoi — ton Appel, ta Route, ta Morsure — jusqu\'à sa dernière seconde', () => {
  const dit = (type, o, reste = 120) => modeleDe(lire({ epingles: [{ numero: 3, x: 60, y: 40, t0: 100, type }], s1: { ordres: [ordre({ o, sans: 200, reste })] } })).services.map(s => [net(s.use), net(s.mots.at(-1))]);
  assert.deepEqual(dit(F.TYPES_EPINGLE.etendue, 2), [['Ton Appel s\'éteint dans 0:12 : il attend du sucre', 'Il attend du sucre']]);
  assert.deepEqual(dit(F.TYPES_EPINGLE.gisement, 1), [['Ton Appel s\'éteint dans 0:12 : il attend du sucre', 'Il attend du sucre']]);
  assert.deepEqual(dit(F.TYPES_EPINGLE.route, 4), [['Ta Route s\'éteint dans 0:12 : elle attend du sucre', 'Elle attend du sucre']]);
  assert.deepEqual(dit(F.TYPE_MORSURE, 5), [['Ta Morsure s\'éteint dans 0:12 : elle ne prend rien', 'Ta Morsure s\'éteint dans 0:12']]);
  // 5:51 : « s'use dans 0:00 », « je ne sais pas ce qui s'use »
  assert.deepEqual(dit(F.TYPES_EPINGLE.etendue, 2, 6), [['Ton Appel s\'éteint : il attend du sucre', 'Il attend du sucre']]);
  const vus = new Set();
  suivre(21, [[3500, 3530]], (v, m) => { for (const s of m.services) if (s.use !== null) vus.add(net(s.use)); });
  assert.ok(vus.has('Ton Appel s\'éteint dans 0:10 : il attend du sucre'), [...vus].join(' | ')); assert.ok(![...vus].some(t => /0:00/.test(t)), [...vus].join(' | '));
  for (const t of vus) conforme(t);
  // le court, à l'étroit, à la pointe de l'épingle (décision 186 d : « s'éteint » a trois signes de plus que « s'use » ; la carte de cet essai passe de 260 à 280 px, sous tout écran)
  const w = lire({ epingles: [{ numero: 3, x: 60, y: 40, t0: 100, type: 2 }], s1: { ordres: [ordre({ sans: 200, reste: 120 })] } });
  assert.deepEqual(poser(modeleDe(w), cameraDe(w, 280, 640)).etiquettes.filter(q => q.genre === 'usure').map(q => net(q.texte)), ['S\'éteint dans 0:12 : il attend du sucre']);
});

// ---------------------------------------------------------------- point 5 : les restes gris

// refondu à la décision 184 (f), cahier du J3, § 0.66 : « il use encore ce qui le touche » ne se dit que si une cellule à toi qui le touche perd (champ 21) ;
// sinon il est coupé de son cœur, sans plus. Forme d'avant : la première phrase toujours, fausse un tiers du temps. (Décision 251 c, 4 : son nom le dit déjà ; forme d'avant : « Reste d'Azur : coupé de son cœur »)
const REST = 'Bras coupé d\'Azur : il use encore ce qui le touche', COUPE = 'Bras coupé d\'Azur', GRIS = segment(68, 60, 84, 60);
test('172 (c) 5 : graine 22, de 2:44 à 3:10 — un bras coupé d\'Azur qui touche ton corps porte son nom, sauf quand le combat ou un Appel le dit déjà ; un seul à la fois', () => {
  let nommes = 0, tus = 0, appel = 0, camera = null;
  suivre(22, [[1640, 1900]], (v, m) => {
    camera ??= cameraDe(v);
    assert.ok(m.restes.length <= 1, `tic ${v.tic} : ${m.restes.length}`);
    const touche = []; for (let i = 0; i < v.N; i++) if (estReste(v, i) && quiTouche(v, i, F.JOUEUR).length > 0) touche.push(i);
    if (touche.length === 0) return;
    assert.equal(m.restes.length, 1, `tic ${v.tic} : un reste touche ton corps`);
    const o = m.restes[0]; assert.ok(estReste(v, o.y * v.W + o.x)); assert.ok([REST, COUPE].includes(net(o.texte)), net(o.texte));
    const E = poser(m, camera).etiquettes, dit = E.some(e => e.genre === 'reste');
    // (étendu à la décision 203 d, 203-5 ; forme d'avant : le combat seul, `e.genre === 'tombe'`) un Appel qui s'éteint « contre un reste d'Azur » le nomme aussi : une fois, pas deux
    if (E.some(e => e.genre === 'tombe' && /bras coupé d'Azur/.test(e.texte))) { assert.ok(!dit, `tic ${v.tic} : deux fois le même`); tus++; }
    else if (E.some(e => e.genre === 'usure' && /bras coupé d'Azur/.test(e.texte))) { assert.ok(!dit, `tic ${v.tic} : deux fois le même, avec l'Appel`); appel++; } else if (dit) nommes++;
  });
  assert.ok(nommes + appel >= 40 && tus >= 100, `${nommes} fois nommé, ${tus} fois dit par le combat, ${appel} par un Appel`);
});

test('172 (c) 5 : à sa naissance, un reste se nomme trois pouls même s\'il ne touche rien ; une rivale entière n\'en a pas ; son temps ne se dit que si la trame le sait', () => {
  const r = creerRessenti(), a = o => { const v = lire(o); r.trame(v); return r.modele.restes.map(q => net(q.texte)); };
  assert.deepEqual(a({ tic: 300 }), []);
  assert.deepEqual(a({ tic: 310, gris: GRIS }), [COUPE]); assert.deepEqual(a({ tic: 480, gris: GRIS }), [COUPE]);
  assert.deepEqual(a({ tic: 491, gris: GRIS }), [], 'trois pouls plus tard, il ne touche rien');
  const colle = segment(67, 48, 67, 56);
  assert.deepEqual(a({ tic: 1200, gris: colle }), [COUPE], 'il touche ton corps'); assert.deepEqual(a({ tic: 1210, gris: colle, contact: PRES }), [REST], 'et l\'use');
  // chaque cellule du reste a son terme (champ 21) : il tombe avec la dernière ; une seule qui tient, et rien ne se dit
  assert.deepEqual(a({ tic: 1300, gris: colle, contact: [...PRES, ...colle.map(([x, y], k) => [x, y, 4 + k % 3])] }), ['Bras coupé d\'Azur : il use encore ce qui le touche, et tombe en moins de 36 s']);
  assert.deepEqual(a({ tic: 1400, gris: colle, contact: [...PRES, ...colle.map(([x, y], k) => [x, y, k === 4 ? 255 : 5])] }), [REST]);
  for (const t of [REST, 'Bras coupé d\'Azur : il use encore ce qui le touche, et tombe en moins de 36 s']) conforme(t);
});

test('172 (c) 5 : le nom reste au même reste tant qu\'il te touche, même si un autre te touche davantage', () => {
  const r = creerRessenti(), petit = [[60, 53], [61, 53]], grand = segment(67, 48, 67, 56), ou = o => { const v = lire({ autres: petit.map(([x, y]) => [x, y, AZUR]), ...o }); r.trame(v); return r.modele.restes.map(q => q.y); };
  assert.deepEqual(ou({ tic: 310, gris: petit }), [53]); assert.equal(r.modele.restes[0].x < 62, true);
  ou({ tic: 320, gris: [...petit, ...grand] }); assert.equal(r.modele.restes[0].x < 62, true, 'le grand le touche par trois cellules, le petit par deux : le nom ne saute pas');
  ou({ tic: 330, gris: grand, autres: [] }); assert.equal(r.modele.restes[0].x, 67, 'le petit tombé, le grand le prend');
  // sans rien de nommé avant, le plus grand contact l'a d'abord
  const q = creerRessenti(); q.trame(lire({ autres: petit.map(([x, y]) => [x, y, AZUR]), tic: 310, gris: [...petit, ...grand] })); assert.equal(q.modele.restes[0].x, 67);
});

test('172 (c) 5 : tes propres cellules coupées de ton cœur, grises aussi, ne passent pas pour un bras coupé d\'Azur, ni un mur', () => {
  const v = lire({ gris: segment(58, 52, 64, 52) }); assert.equal(v.cellules[F.CE_LARGEUR * (52 * v.W + 60) + F.CE_SAT], F.SAT_LAMBEAU);
  assert.equal(v.proprio[52 * v.W + 60], F.JOUEUR); assert.deepEqual(modeleDe(v).restes, []);
});

test('172 (c) 5 : la feuille d\'une cellule grise dit que c\'est un reste, et ce qu\'il fait encore', () => {
  // (refondu à la décision 184 (f) ; forme d'avant : « coupé de son cœur, il use encore ce qui le touche. », qu'il touche ton corps ou non)
  const dite = gris => { const f = feuilleDe(lire({ gris }), { genre: 'rivale', org: AZUR, x: 72, y: 60 }, { notions: ['morsure'] }); return [...f.vu, ...f.pourquoi].map(net); };
  assert.ok(dite(GRIS).some(l => l === 'Bras coupé d\'Azur : plus rien ne le relie à son cœur.'), dite(GRIS).join(' | '));
  assert.ok(!dite([]).some(l => /[Rr]este|[Bb]ras coupé/.test(l)), dite([]).join(' | '));
  for (const l of dite(GRIS)) conforme(l);
});
