// Sprint S1, lot S1-2, tâche S1-2c3 (décisions 161 d, 172 b et trois gardes de contre-s1-2c2.md du cahier du J3) : les gestes directs, sans la
// barre. Le joueur a écrit : « on pose que 2 objectif et on attend, je n'ai pas vu comment intimer une stratégie » ; « toujours des bras qui
// partent sans controle de ma part ». Le cinquième joueur neuf (docs/v2/s1/neuf-s1-1-e.md, § 5) : 18 ordres non voulus sur 150, 9 près d'Azur.
// - 161 (d) : glisser d'un endroit de ton corps à un autre — Relier si la commande l'accepterait, sinon Tenir s'il convient, sinon rien, et sa
//   cause ; le ruban prend la forme et le nom de l'ordre avant le relâcher ; là où Relier et Tenir sont fermés, aucun glisser ne change de sens ;
// - 172 (b) 1 : près d'Azur et de ton corps à la fois, le doute se demande : [Appel ici] et [Mordre], celui du ruban d'abord ;
// - 172 (b) 2 : un mot de la carte qui n'ouvre rien n'avale pas l'ordre donné dessous.
// Avant : un glisser de corps à corps posait un Appel sur sa propre cellule ; près d'Azur, l'écran choisissait seul. Mutations : tools/sondes/mutations-s2c3.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avant263 } from '../tools/moteurs/lieux-s1.js';
import { cibleAppel, RAYON_JALON, SOMMET_JALON } from '../src/interface/selection.js';
import { pointVise } from '../src/interface/camera.js';
import { passageVersPart } from '../src/interface/vue-ecran.js';
import { bulleRelier, BULLES } from '../src/interface/textes/ordres.js';
import { JOUEUR, PROPRIO_LIBRE, TYPES_EPINGLE } from '../src/interface/lecteur-trame.js';
import { modeleHud, disposition } from '../src/interface/hud.js';
import { scene, HAUTEUR_ETIQUETTE } from '../src/interface/lentilles.js';
import { PORTEE_PEAU } from '../src/interface/visee.js';
import { relever, decrireManques } from './aides/lexique.mjs';
import { banc, resume, TOUT, EPINGLE, CORPS, NU, DEPART } from './aides/ordres-s2c1.mjs';
import { bancBras, relier, mur, DEUX_BRAS, HAUT, BAS } from './aides/relier-s2c3.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { doigt, vueRatee, pageDe } from './aides/viser-163.mjs';

const net = t => ((t ?? null) === null ? null : t.replaceAll('\u00a0', ' ').replaceAll('’', '\''));
const conforme = t => { const m = relever(net(t)); assert.deepEqual(m, [], decrireManques(t, m)); };
const lire = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
/** Les notions d'un lieu, aides comprises, comme la page les donne au contrôle. */
const notionsDe = lieu => { const l = lieu === 'carmin d\'avant' ? avant263(lire('../src/logique/lieux/carmin.json')) : lire(`../src/logique/lieux/${lieu}.json`); return [...l.notions, ...(l.aides ?? [])]; };
const sans = (...n) => TOUT.filter(q => !n.includes(q));
/** Un glisser tenu : le doigt posé en `de`, tiré jusqu'en `a`, pas encore relâché ; `lacher(b, a)` le relâche. */
function tirer(b, de, a) {
  const d = b.ecran(de), f = b.ecran(a);
  b.p('bas', d); for (let k = 1; k <= 5; k++) { b.attendre(20); b.p('bouge', { x: d.x + (f.x - d.x) * k / 5, y: d.y + (f.y - d.y) * k / 5 }); }
  return b.attendre(20);
}
const lacher = (b, a) => { b.p('haut', b.ecran(a)); return b.attendre(10); };
const ruban = b => { const r = b.etat().ruban; return r === null ? null : [r.genre, r.valide]; };
const toile = b => scene(b.vue, b.etat(), b.camera, { mesurer: t => 7 * t.length, sortie: {} });
const AIMANT_SOURIS = 3;   // controle.js : l'aimant de la souris, en px
const PRES = [60, 45];   // le même bras que HAUT, à dix cellules : la règle répond « déjà reliés »

// ---------------------------------------------------------------- 161 (d) : de ton corps à ton corps

test('161 (d) : d\'un bras à l\'autre, à la souris et au doigt : le ruban dit « Relier · 14 cellules » et montre le passage avant qu\'on relâche ; relâché, le Relier part', () => {
  for (const genre of ['souris', 'doigt']) {
    const b = tirer(bancBras({ genre }), HAUT, BAS), e = b.etat();
    assert.deepEqual(ruban(b), ['relier', true], genre); assert.deepEqual([e.visee?.nom, e.visee?.mot, e.visee?.refus], ['relier', bulleRelier(14), false]);
    const t = toile(b); assert.equal(t.ruban.texte, bulleRelier(14), 'le mot du ruban');
    assert.deepEqual(t.ordres.jalons.map(j => j.genre), ['pose', 'vise'], 'les deux bras sont marqués'); assert.deepEqual(t.ordres.chemins.map(c => [c.genre, c.n]), [['esquisse', 16]], 'le passage entier');
    assert.deepEqual(b.soumis, [], 'rien n\'est parti'); lacher(b, BAS);
    assert.deepEqual(b.soumis, [relier(HAUT, BAS)], genre); assert.equal(resume(b), 'repos'); assert.equal(b.etat().visee, null);
  }
});

// (page, Premier contact, graine 14) « Relier · 9 cellules » s'écrivait sur la goutte « 2 » du second bras : le numéro ne se lisait plus
test('161 (d) : l\'étiquette du ruban ne couvre aucune des deux gouttes, aux trois tailles de l\'écran ; un ruban sans goutte garde la sienne', () => {
  for (const [largeur, hauteur] of [[1400, 966], [823, 707], [390, 844]]) {
    const b = tirer(bancBras({ largeur, hauteur }), HAUT, BAS), p = pageDe(b.vue, b.camera, { etat: b.etat() }), mot = p.ecrits.filter(q => q.texte === bulleRelier(14)), e = p.scene.ordres.echelle;
    assert.equal(mot.length, 1, 'le mot du ruban, une fois');
    const J = p.scene.ordres.jalons; assert.equal(J.length, 2);
    for (const j of J) assert.ok(Math.abs(mot[0].x - j.x) >= 4 * mot[0].texte.length + RAYON_JALON * e || mot[0].y + HAUTEUR_ETIQUETTE / 2 <= j.y - SOMMET_JALON * e || mot[0].y - HAUTEUR_ETIQUETTE / 2 >= j.y, `${largeur} : le mot à ${mot[0].y}, la goutte ${j.rang} de ${j.y - SOMMET_JALON * e} à ${j.y}`);
    assert.ok(mot[0].y >= HAUTEUR_ETIQUETTE / 2, 'dans l\'écran');
  }
  const b = tirer(bancBras(), HAUT, PRES), r = b.etat().ruban, mot = pageDe(b.vue, b.camera, { etat: b.etat() }).ecrits.find(q => q.texte === BULLES.tenirBras);
  assert.equal(mot.y, r.y - 28, 'sans goutte, à 28 px du doigt comme avant');
});

test('161 (d) : Relier refusé, Tenir : d\'un endroit d\'un bras à un autre du même bras, ou un mur entre deux bras ; le ruban dit Tenir, et Tenir part', () => {
  for (const [o, a] of [[{}, PRES], [{ monde: { etrangers: mur() } }, BAS]]) {
    const b = tirer(bancBras(o), HAUT, a);
    assert.deepEqual(ruban(b), ['tenir', true]); assert.deepEqual([b.etat().visee.nom, b.etat().visee.mot], ['tenir', BULLES.tenirBras]); assert.equal(toile(b).ruban.texte, BULLES.tenirBras);
    assert.equal(toile(b).ordres.jalons.length, 0, 'aucun jalon d\'un Relier qui ne partira pas'); lacher(b, a);
    assert.deepEqual(b.soumis, [{ type: 'appeler', x: a[0], y: a[1], typeAppel: 'etendue', ordre: 'tenir' }]); assert.equal(resume(b), 'repos');
  }
});

test('161 (d) : ni Relier ni Tenir : rien ne part, et l\'écran dit la cause que le ruban disait déjà', () => {
  // là où Tenir est fermé, la cause du Relier ; là où il est ouvert, il ne se refuse que sur un bras déjà tenu
  for (const [o, a, dit] of [[{ notions: sans('tenir') }, PRES, /déjà reliés/], [{ notions: sans('tenir'), monde: { etrangers: mur() } }, BAS, /mur/],
    [{ monde: { epingles: [{ numero: 4, x: PRES[0], y: PRES[1], t0: 100, type: TYPES_EPINGLE.tenir }] } }, PRES, /tenu|tient/]]) {
    const b = tirer(bancBras(o), HAUT, a);
    assert.equal(b.etat().ruban.valide, false); const mot = net(b.etat().visee.mot); lacher(b, a);
    assert.deepEqual([b.soumis.length, b.lances.length, resume(b)], [0, 0, 'repos'], mot); assert.match(net(b.ligne()), dit); conforme(b.ligne());
    assert.equal(b.etat().causeDite, false, 'le ruban est parti : la ligne du haut le dit');
  }
  assert.match(net(tirer(bancBras({ notions: sans('tenir') }), HAUT, PRES).etat().visee.mot), /déjà reliés/, 'avant le relâcher');
});

/** L'Appel d'un glisser relâché en `a`, comme avant la décision 161 (d) : sa cible, ou la part à recoudre (157 m) ; null : aucun. */
function appelDAvant(b, a) {
  const q = b.ecran(a), w = pointVise(b.camera, q.x, q.y), c = cibleAppel(b.vue, w.x, w.y, b.camera.echelle, AIMANT_SOURIS, w);
  if (c === null) return null;
  const p = c.typeAppel === 'etendue' ? passageVersPart(b.vue, c.y * b.vue.W + c.x) : null;
  return p === null ? { type: 'appeler', x: c.x, y: c.y, typeAppel: c.typeAppel } : { type: 'appeler', x: p.x, y: p.y, typeAppel: 'etendue' };
}
test('161 (d) : dans un lieu où Relier et Tenir sont fermés (l\'Éveil, Carmin d\'avant la décision 263), aucun glisser ne change de sens ; ailleurs, vers le sol ou un flocon non plus', () => {
  let points = 0, surCorps = 0;
  for (const lieu of ['eveil', 'carmin d\'avant', 'carmin', 'detour', 'contact', 'lampe', 'dedale']) {
    const notions = notionsDe(lieu), ferme = !notions.includes('relier') && !notions.includes('tenir');
    assert.equal(ferme, lieu === 'eveil' || lieu === 'carmin d\'avant', lieu);   // (Carmin les ouvre depuis la décision 256, lot T3-6 ; forme d'avant : l'Éveil et Carmin)
    for (const x of [30, 44, 53, 58, 64, 70, 73.4, 76, 90]) for (const y of [38, 43.6, 45, 48, 52, 57, 60, 61.3, 70]) {
      const b = bancBras({ notions, monde: { etrangers: [], gisements: [{ numero: 0, x: 52, y: 52, reste: 299, resteInitial: 299 }, { numero: 1, x: 44, y: 38, reste: 90, resteInitial: 100 }] } }), a = [x, y];
      if (x === HAUT[0] && y === HAUT[1]) continue;   // le doigt n'a pas bougé
      const q = b.ecran(a), w = pointVise(b.camera, q.x, q.y), sien = b.vue.proprio[Math.floor(w.y) * b.vue.W + Math.floor(w.x)] === JOUEUR;
      if (sien && !ferme) continue;
      const avant = appelDAvant(b, a); tirer(b, HAUT, a);
      assert.deepEqual([ruban(b), b.etat().visee?.nom ?? 'appel'], [['appel', avant !== null], 'appel'], `${lieu} (${a})`); lacher(b, a);
      assert.deepEqual(b.soumis, avant === null ? [] : [avant], `${lieu} (${a})`); points++; if (sien) surCorps++;
    }
  }
  assert.ok(points > 400 && surCorps >= 20, `${points} glissers, ${surCorps} sur le corps`);
});

test('161 (d) : un glisser d\'à peine trois cellules, ou vers un flocon que ton corps tient, garde l\'Appel ; la main qui tremble ne donne pas d\'ordre neuf', () => {
  for (const [de, a, o] of [[HAUT, [67, 45], {}], [HAUT, [52, 52], {}]]) {
    const b = bancBras(o), avant = appelDAvant(b, a); tirer(b, de, a); assert.deepEqual(ruban(b), ['appel', true], `${a}`); lacher(b, a); assert.deepEqual(b.soumis, [avant]);
  }
  const b = tirer(bancBras(), HAUT, [66, 45]); assert.deepEqual(ruban(b), ['tenir', true], 'à quatre cellules, c\'est un autre endroit de ton corps');
});

// (S1-18 sur la vraie page, Le détour, graine 1, au doigt) le bras visé finissait contre un flocon que le corps tenait déjà : l'aimant du flocon prenait
// le doigt, posé sur le bras, et un Appel partait à la place du Relier que la souris donnait au même endroit
test('161 (d) : le doigt sur une cellule d\'un bras, à côté d\'un flocon déjà tenu : Relier, à la souris comme au doigt ; à côté d\'un flocon libre, ou sur le flocon lui-même, l\'Appel', () => {
  const pres = [73, 60], flocon = tenu => ({ monde: { gisements: [{ numero: 0, x: 52, y: 52, reste: 299, tenu: 1 }, { numero: 1, x: 76, y: 60, rayon: 2, reste: 200, tenu }] } });
  for (const genre of ['souris', 'doigt']) {
    const b = tirer(bancBras({ genre, ...flocon(1) }), HAUT, pres); assert.deepEqual(ruban(b), ['relier', true], genre); lacher(b, pres); assert.deepEqual(b.soumis, [relier(HAUT, pres)]);
    const c = bancBras({ genre, ...flocon(1) }); c.glisser(HAUT, [74, 60]); assert.deepEqual([c.soumis[0].typeAppel, c.soumis[0].ordre], ['gisement', undefined], 'sur le flocon tenu, qui est aussi ton corps');
  }
  const d = bancBras({ genre: 'doigt', ...flocon(0) }); d.glisser(HAUT, pres); assert.deepEqual([d.soumis[0].typeAppel, d.soumis[0].ordre], ['gisement', undefined], 'à côté du flocon libre, l\'aimant garde l\'Appel');
});

test('161 (d) : T pendant le glisser garde son sens (Tenir, puis l\'ordre d\'avant) ; un ordre armé aussi (161 b)', () => {
  const b = tirer(bancBras(), HAUT, BAS); b.touche('KeyT'); assert.deepEqual(ruban(b), ['tenir', true]); b.touche('KeyT'); assert.deepEqual(ruban(b), ['relier', true]);
  b.touche('KeyT'); lacher(b, BAS); assert.deepEqual(b.soumis, [{ type: 'appeler', x: BAS[0], y: BAS[1], typeAppel: 'etendue', ordre: 'tenir' }]);
  const d = bancBras(); d.ordre('tenir'); d.glisser(HAUT, BAS); assert.equal(d.soumis[0]?.ordre, 'tenir', 'la case [Tenir] armée');
});

test('161 (d) : sans Appel libre, la question « Remplacer quelle épingle ? » ; quittée, le Relier redevient armé, son premier bras marqué', () => {
  const b = bancBras({ monde: { jetons: { libres: 0 }, epingles: [{ numero: 3, x: 30, y: 30, t0: 100 }] } }); b.glisser(HAUT, BAS);
  assert.deepEqual([b.soumis, resume(b)], [[], 'question']); b.touche('Escape'); assert.equal(resume(b), 'relier 1'); assert.deepEqual(b.etat().jalons, [HAUT]);
});

test('161 (d) : le corps change pendant le glisser : le ruban suit la trame, sans que le doigt bouge', () => {
  const b = tirer(bancBras({ notions: sans('tenir') }), HAUT, BAS); assert.deepEqual(ruban(b), ['relier', true]);
  b.trame({ etrangers: mur() }, null, 10).attendre(20); assert.deepEqual(ruban(b), ['relier', false], 'un mur s\'est fermé entre les deux'); assert.match(net(b.etat().visee.mot), /mur/);
});

test('161 (d) : partir du bord de ton corps, à l\'aimant près, vaut partir de lui ; arriver sur le sol à côté de lui reste un Appel', () => {
  const b = tirer(bancBras(), [70, 46.2], BAS); assert.deepEqual(ruban(b), ['relier', true]); lacher(b, BAS); assert.deepEqual(b.soumis, [relier(HAUT, BAS)]);
  const c = bancBras(); c.glisser(HAUT, [70, 58.6]); assert.equal(c.soumis[0]?.ordre, undefined, JSON.stringify(c.soumis)); assert.equal(c.soumis.length, 1);
});

// ---------------------------------------------------------------- 172 (b) 1 : le doute se demande

/** Les boutons offerts par l'aperçu ou la feuille ouverts, dans l'ordre : leurs mots. */
const offerts = m => (m.fantome !== null ? [m.fantome.appelJusquici, m.fantome.confirmer, m.fantome.appelIci] : (m.feuille?.decisions ?? []).map(d => d.texte)).filter(t => typeof t === 'string').map(net);
const APPELS = ['Appel ici', 'Appel au flocon'];
/** Les deux ordres sont offerts, celui du ruban d'abord ; hors de portée, la décision 164 (b) garde [Appel jusqu'ici] devant. */
function lesDeux(l, genre, ou) {
  if (l[0] === 'Appel jusqu\'ici') { assert.deepEqual([genre, ...l.slice(0, 2)], ['morsure', 'Appel jusqu\'ici', 'Mordre quand même'], ou); return; }
  const appel = l.findIndex(t => APPELS.includes(t)), mordre = l.findIndex(t => t === 'Mordre' || t === 'Morsure');
  assert.ok(appel >= 0 && mordre >= 0, `${ou} : ${l.join(' | ')}`); assert.equal(appel < mordre, genre === 'appel', `${ou}, ruban ${genre} : ${l.join(' | ')}`); assert.equal(Math.min(appel, mordre), 0, ou);
}
// un bras qui longe Azur (ligne 70, colonnes 72 à 84) à trois lignes d'elle : deux cellules libres entre eux
const PRES_AZUR = { corps: [...CORPS, ...segment(66, 53, 66, 67), ...segment(66, 67, 80, 67)], epingles: [], gisements: [] };
const modele = (b, o = {}) => modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(823, 707, true, false), notions: TOUT, ...o });
const ecartA = (b, a, org) => { const q = b.ecran(a), w = pointVise(b.camera, q.x, q.y); let d = Infinity; b.vue.proprio.forEach((p, i) => { if (p === org) { const x = i % b.vue.W; d = Math.min(d, Math.hypot(x + 0.5 - w.x, (i - x) / b.vue.W + 0.5 - w.y)); } }); return d; };

test('172 (b) 1 : relâché là où la peau d\'Azur et ton corps se touchent, sans ordre armé, rien ne part : l\'écran offre [Appel ici] et [Mordre], celui du ruban d\'abord', () => {
  const vus = { appel: 0, morsure: 0 };
  for (const libres of [1, 0]) for (const x of [73.2, 76.5, 79.8]) for (const y of [67.4, 68.1, 68.6, 69, 69.4, 69.9, 70.5]) {
    const b = banc({ monde: { ...PRES_AZUR, jetons: { libres }, epingles: [{ numero: 9, x: 30, y: 84, t0: 100 }] } }), a = [x, y];
    if (!(ecartA(b, a, JOUEUR) <= PORTEE_PEAU && ecartA(b, a, 2) <= PORTEE_PEAU)) continue;
    tirer(b, DEPART, a); const [genre, valide] = ruban(b); assert.ok(valide && (genre === 'appel' || genre === 'morsure'), `(${a}) ${genre}`); lacher(b, a);
    assert.deepEqual(b.soumis, [], `(${a}), ${libres} libre : aucun ordre ne part sans qu'on l'ait choisi`); lesDeux(offerts(modele(b)), genre, `(${a}), ${libres} libre`); vus[genre]++;
  }
  assert.ok(vus.appel >= 6 && vus.morsure >= 6, JSON.stringify(vus));
});

test('172 (b) 1 : [Appel ici] pose l\'Appel sur la cellule libre du doigt, [Mordre] mord ; la feuille du doute dit les mêmes ordres', () => {
  const morsure = () => { const b = banc({ monde: PRES_AZUR }); b.glisser(DEPART, [76.5, 69.4]); assert.equal(resume(b), 'apercu'); return b; }, feuille = () => { const b = banc({ monde: PRES_AZUR }); b.glisser(DEPART, [76.5, 68.3]); assert.equal(resume(b), 'feuille rivale'); return b; };
  let b = morsure(); assert.equal(b.etat().appelIci, 'appel'); assert.equal(b.ctl.bouton('appelIci'), true);
  assert.deepEqual([b.soumis, resume(b), b.annules.length], [[{ type: 'appeler', x: 76, y: 69, typeAppel: 'etendue' }], 'repos', 1]);
  b = morsure(); assert.equal(b.ctl.bouton('confirmer'), true); assert.deepEqual(b.soumis.map(c => [c.type, c.cible]), [['mordre', 2]]);
  b = feuille(); assert.equal(b.ctl.bouton('appel'), true); assert.deepEqual([b.soumis, resume(b)], [[{ type: 'appeler', x: 76, y: 68, typeAppel: 'etendue' }], 'repos']);
  b = feuille(); assert.equal(b.ctl.bouton('morsure'), true); assert.equal(b.etat().fantome?.type, 'mordre'); assert.deepEqual(b.soumis, []);
  // un aperçu ouvert par une feuille n'a pas ce bouton, ni rien à lui répondre
  assert.equal(b.etat().appelIci, null); assert.equal(b.ctl.bouton('appelIci'), false);
});

test('172 (b) 1 : une Morsure qu\'un glisser demande loin de ton corps garde aussi son [Appel ici] ; sans Appel libre, il la suit jusqu\'à son aperçu', () => {
  const b = banc({ monde: { jetons: { libres: 0 } } }); b.glisser(DEPART, [78, 71.6]); assert.equal(b.etat().question?.type, 'mordre');
  b.clic(EPINGLE); b.trame({ epingles: [{ numero: 9, x: 30, y: 84, t0: 200 }], jetons: { libres: 1 } }).trame({ epingles: [{ numero: 9, x: 30, y: 84, t0: 200 }], jetons: { libres: 1 } });
  assert.equal(b.etat().fantome?.type, 'mordre'); assert.equal(b.etat().appelIci, 'appel');
});

test('172 (b) 1 : la cellule du doigt prise entre-temps, [Appel ici] va à la plus proche encore libre', () => {
  const b = banc({ monde: PRES_AZUR }); b.glisser(DEPART, [76.5, 68.3]); const pris = { ...PRES_AZUR, corps: [...PRES_AZUR.corps, [76, 68]] };
  b.trame(pris); lesDeux(offerts(modele(b)), 'appel', 'la feuille'); b.ctl.bouton('appel');
  assert.equal(b.soumis.length, 1); const c = b.soumis[0]; assert.equal(b.vue.proprio[c.y * b.vue.W + c.x], PROPRIO_LIBRE); assert.ok(Math.hypot(c.x - 76, c.y - 68) < 1.5, JSON.stringify(c));
});

test('172 (b) 1 : un ordre armé, ou T, lève le doute (166 a) : il part sans question ; là où la Morsure est fermée, le glisser reste un Appel', () => {
  const b = banc({ monde: PRES_AZUR }); b.ordre('tenir'); b.glisser(DEPART, [76.5, 67.6]); assert.deepEqual(b.soumis.map(c => c.ordre), ['tenir']);
  const t = tirer(banc({ monde: PRES_AZUR }), DEPART, [76.5, 67.6]); t.touche('KeyT'); lacher(t, [76.5, 67.6]); assert.deepEqual(t.soumis.map(c => c.ordre), ['tenir']);
  const f = banc({ notions: sans('morsure', 'coupe', 'relier', 'tenir'), monde: PRES_AZUR }); f.glisser(DEPART, [76.5, 68.3]); assert.deepEqual(f.soumis, [{ type: 'appeler', x: 76, y: 68, typeAppel: 'etendue' }]);
});

const DOUTES = lire('./donnees/doute-172.json');
test('172 (b) 1 : les ordres du cinquième joueur neuf, rejoués à leur trame et à leur caméra : graine 21, tics 1690, 1740, 2280, 3560 ; graine 22, tics 2670 et 2710', () => {
  const G = DOUTES.filter(e => e.a !== undefined); assert.deepEqual([...new Set(G.map(e => `${e.graine} ${e.tic}`))], ['21 1690', '21 1740', '21 2280', '21 3560', '22 2670', '22 2710']);
  const loin = [];
  for (const e of G) for (const libres of [1, 0]) {
    const r = doigt(vueRatee(e, { libres }), { graine: e.graine, camera: e.camera, notions: TOUT }).glisser(e.de, e.a), ou = `${e.nom}, ${libres} libre`;
    if (libres === 0 && r.etat.question !== null) { assert.equal(r.etat.question.type, 'mordre', ou); continue; }   // loin de ton corps : l'épingle à lever d'abord, puis l'aperçu et ses deux boutons
    assert.deepEqual(r.soumis, [], `${ou} : ${r.ruban}`);
    // hors du doute (ton corps à plus de PORTEE_PEAU du doigt), ni Appel libre ni épingle à lever : rien ne peut partir, et l'écran le dit
    if (libres === 0 && offerts(r.hud()).length === 0) { assert.equal(r.etat.message?.cle, 'sansMorsure', ou);   // (T2b-26, 271 c ; forme d'avant : 'sansJeton', la même phrase ; un Appel a maintenant la sienne)
      loin.push(`${e.graine} ${e.tic}`); continue; }
    lesDeux(offerts(r.hud()), r.ruban, ou);
  }
  assert.deepEqual(loin, ['21 3560', '22 2670']);
});

// ---------------------------------------------------------------- 172 (b) 2 : un mot de la carte n'avale pas un ordre

const mot = (b, t) => { const m = b.ecrits.find(e => net(e.texte) === t); assert.ok(m, `${t} n'est pas écrit : ${b.ecrits.map(e => e.texte).join(' | ')}`); return m; };
test('172 (b) 2 : un mot qui n\'ouvre rien (« Rompu ici », « il reste un trou ») vaut un toucher sur ce qui est dessous ; graine 22, tic 2810, le clic (868, 452)', () => {
  const e = DOUTES.find(q => q.clic !== undefined); assert.deepEqual([e.graine, e.tic, e.clic], [22, 2810, [868, 452]]);
  const v = vueRatee(e, { libres: 1 }), nu = doigt(v, { graine: e.graine, camera: e.camera, notions: TOUT }), dessous = nu.toucher(e.clic);
  assert.equal(dessous.soumis.length + (dessous.etat.feuille !== null ? 1 : 0), 1, 'sans le mot, le toucher répond');
  // le mot posé là même où le joueur l'a touché : « il reste un trou de 6 cellules », tracé sur la cellule du doigt
  const w = nu.vise(e.clic), x = Math.floor(w.x), y = Math.floor(w.y), trou = 'un trou de 6 cases reste';
  const b = doigt(v, { graine: e.graine, camera: e.camera, notions: TOUT, page: { modele: m => { m.trous.push({ x, y, x0: x - 1, y0: y, x1: x + 1, y1: y, texte: trou, t0: e.tic }); } } }), q = mot(b, trou), r = b.toucher([q.x, q.y]), s = nu.toucher([q.x, q.y]);
  assert.equal(r.etat.lecture, null, 'aucune carte de lecture à la place de l\'ordre'); assert.deepEqual([r.soumis, r.etat.feuille?.genre ?? null, r.etat.question?.type ?? null], [s.soumis, s.etat.feuille?.genre ?? null, s.etat.question?.type ?? null]);
  assert.ok(s.soumis.length + (s.etat.feuille !== null ? 1 : 0) === 1, 'et ce toucher répond');
});

test('172 (b) 2 : une épingle touchée ouvre sa feuille ; un ordre armé, c\'est à elle qu\'il va : l\'ordre passe, la feuille non', () => {
  const c = banc(); c.clic(EPINGLE); assert.equal(resume(c), 'feuille epingle'); c.attendre(600); c.ordre('dabord'); c.clic(EPINGLE); assert.deepEqual(c.soumis.map(o => o.type), ['prioriser']); assert.equal(resume(c), 'repos');
});

// ---------------------------------------------------------------- les trois gardes de contre-s1-2c2.md (m1)

test('contre-s1-2c2, m1 (E6) : un refus dit après celui d\'une bulle se lit en haut : la bulle n\'est plus là pour le dire', () => {
  const b = banc(); b.ordre('dabord'); b.clic([78, 70]); assert.equal(b.etat().causeDite, true, 'sur Azur, la bulle le dit');
  // une seule épingle : la passer d'abord ne changerait rien, et c'est la feuille qui le refuse, sans bulle
  const seule = { epingles: [{ numero: 3, x: 60, y: 40, t0: 100 }] }; b.ordre('dabord'); b.trame(seule); b.clic(EPINGLE); assert.equal(resume(b), 'feuille epingle'); b.ctl.bouton('dabord');
  assert.ok(b.etat().refus !== null, 'le refus'); assert.equal(b.etat().causeDite, false); assert.ok(b.ligne() !== null);
});

test('contre-s1-2c2, m1 (E1) : la fenêtre perd la main, un doigt posé ; la souris qui revient a son aimant, pas celui du doigt', () => {
  // le même survol, avec et sans le doigt perdu : la bulle vise la même cellule
  const viser = perdu => {
    const b = banc({ genre: 'doigt' }); b.ordre('tenir');
    if (perdu) { b.p('bas', b.ecran(NU)); b.attendre(20); b.ctl.gestes.annuler(2000); }
    b.genre('souris'); const l = []; for (const y of [53.1, 53.3, 53.8, 54.5, 55.2]) { b.survol([60, y]); l.push(b.etat().visee?.refus); } return l;
  };
  const seul = viser(false); assert.deepEqual(new Set(seul), new Set([false, true]), 'l\'aimant de la souris a un bord, dans ces points'); assert.deepEqual(viser(true), seul);
});
