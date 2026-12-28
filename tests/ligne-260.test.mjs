// La ligne du bas dit maintenant (T2b-2, décision 260 a, 6). Deux joueurs neufs y ont lu « une plaie l'arrête encore 0:33 » quinze secondes trop tard, « Tu as paré Azur » douze secondes après la parade,
// « Ton Appel vers la droite s'est éteint » treize à vingt-trois secondes après. Deux attentes s'ajoutaient : la bulle, qui arrête le temps de la ligne, et la file, six secondes par phrase. La règle : une
// phrase qui attendait se relit avant de sortir, ou ne sort pas ; un nombre écrit est celui de l'instant.
// Mesure : tools/sondes/ligne-260.mjs. Mutations : tools/sondes/mutations-260.mjs, L1 à L14.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerCarnet, creerCarnetActe1, avecAnnonces, PERIME } from '../src/interface/carnet.js';
import { avecAttente, ligneDuBas } from '../src/interface/ligne-bas.js';
import { mesurerLigne } from '../tools/sondes/ligne-260.mjs';
import { duree } from '../src/interface/textes/eveil.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import * as F from '../src/interface/lecteur-trame.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const net = t => (t ?? '').replaceAll('\u00a0', ' '), BULLE = { id: 'repu', texte: 'Cœur repu' };
/** Le carnet d'avecAnnonces sur un carnet muet : `voir(tic, { bulle, feuille, arret })` lit une trame, rend la ligne. `dites` : ce que le ressenti annonce à ce tic. */
function banc(base = { avancer() {}, trame() {}, ligne: () => null }) {
  const c = avecAttente(avecAnnonces(base));
  return { c, dire: (a, tic) => c.annoncer(a, tic / 10), voir: (tic, { bulle = null, feuille = false, arret = false, dites = [], vue = {} } = {}) => {
    const t = tic / 10; c.trame({ tic, ...vue }, t); for (const a of dites) c.annoncer(a, t); c.avancer(t); return net(ligneDuBas(c, bulle, t, feuille, arret)?.texte);
  } };
}
const suite = (b, de, a, o = {}) => { let l = ''; for (let t = de; t <= a; t++) l = b.voir(t, o); return l; };
const PARE = () => ({ cle: 'paree', texte: 'Tu as paré Azur.' });

test('260 (a, 6) : une phrase qui dit un événement ne sort plus six secondes après lui, qu\'une bulle ou une autre phrase l\'ait fait attendre ; avant, elle sort', () => {
  assert.equal(PERIME, 60);
  let b = banc(); assert.equal(b.voir(10, { bulle: BULLE, dites: [PARE()] }), ''); suite(b, 11, 69, { bulle: BULLE }); assert.equal(b.voir(70), 'Tu as paré Azur.', 'six secondes : elle sort');
  b = banc(); b.voir(10, { bulle: BULLE, dites: [PARE()] }); suite(b, 11, 130, { bulle: BULLE }); assert.equal(b.voir(131), '', 'douze secondes : elle ne sort pas'); assert.equal(suite(b, 132, 200), '');
  // la file : trois phrases du même tic ; la troisième attendrait douze secondes
  b = banc(); const L = ['A', 'B', 'C'].map(texte => ({ cle: texte, texte })); assert.equal(b.voir(10, { dites: L }), 'A'); assert.equal(suite(b, 11, 69), 'A'); assert.equal(b.voir(70), 'B'); assert.equal(suite(b, 71, 129), 'B'); assert.equal(b.voir(130), '', 'la troisième ne sort pas');
});

test('260 (a, 6) : une phrase cachée par une bulle ou une feuille ne revient pas six secondes après son événement ; le jeu arrêté ne la vieillit pas', () => {
  for (const cache of [{ bulle: BULLE }, { feuille: true }]) {
    const b = banc(); assert.equal(b.voir(10, { dites: [PARE()] }), 'Tu as paré Azur.'); suite(b, 11, 30); suite(b, 31, 150, cache); assert.equal(b.voir(151), '', JSON.stringify(cache));
    const q = banc(); q.voir(10, { dites: [PARE()] }); suite(q, 11, 30, cache); assert.equal(q.voir(31), 'Tu as paré Azur.', 'deux secondes : elle revient');
  }
  // la pause : le temps de l'écran court, celui du jeu non
  const b = banc(); b.voir(10, { dites: [PARE()] }); for (let t = 1; t < 40; t += 0.5) { b.c.avancer(t); ligneDuBas(b.c, null, t, false, true); } b.c.avancer(40); assert.equal(ligneDuBas(b.c, null, 40)?.texte, 'Tu as paré Azur.');
});

test('260 (a, 6) : une phrase qui a une vérité se relit au lieu de vieillir ; son nombre est celui de la trame, à sa sortie et à l\'écran ; ce qui arrive à ton cœur passe devant', () => {
  let reste = 480, vraie = true; const plaie = { cle: 'arret', texte: 'encore 48 s', tient: () => vraie, relire: () => `encore ${Math.ceil(reste / 10)} s` }, b = banc();
  const voir = (t, o) => { reste = 480 - t; return b.voir(t, o); };
  voir(0, { bulle: BULLE, dites: [plaie] }); for (let t = 1; t < 150; t++) voir(t, { bulle: BULLE });
  assert.equal(voir(150), 'encore 33 s', 'quinze secondes d\'attente : le temps de maintenant'); for (let t = 151; t < 200; t++) assert.equal(voir(t), `encore ${Math.ceil((480 - t) / 10)} s`, `tic ${t}`);
  vraie = false; assert.equal(voir(200), '', 'elle n\'est plus vraie');
  const q = banc(); assert.equal(q.voir(10, { dites: [{ cle: 'a', texte: 'A' }, { cle: 'b', texte: 'B' }, { cle: 'saut', texte: 'Ton cœur est passé', grave: true }] }), 'A'); suite(q, 11, 69); assert.equal(q.voir(70), 'Ton cœur est passé');
});

test('260 (a, 6) : « une plaie l\'arrête encore N », vingt secondes sous une bulle, dit à sa sortie et à chaque trame le temps qui reste ; la plaie fermée, elle ne sort pas', () => {
  const TETE = [66, 52], CORPS = [...goutte(52, 52), ...segment(55, 52, ...TETE)], FIN = 900, ORDRE = new Array(F.OR_LARGEUR).fill(-1); for (const [k, v] of [[0, 2], [1, 0], [2, 0], [3, 0], [4, 100], [5, 0], [6, 0], [15, 1], [16, 240]]) ORDRE[k] = v;
  const lire = (tic, evenements = []) => {
    const v = F.creerLecteur().lire(trameEveil({ corps: CORPS, evenements, epingles: [{ numero: 3, x: 80, y: 52, t0: 100, type: F.TYPES_EPINGLE.etendue }], jetons: { libres: 1 }, tic, s1: { ordres: [ORDRE] },
      j2: { ...codeAzur(CORPS.length, 0), mercisCicatrices: [...Array.from({ length: 4 }, () => [F.VIDE, 0, 0, 0]), ...(tic < FIN ? [[...TETE, 3, FIN]] : [])] } }));
    v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = 1; }); if (tic < FIN) v.porteeLame[TETE[1] * v.W + TETE[0]] |= F.PL_PLAIE; return v;
  };
  for (const sort of [500, 880, 905]) {
    const r = creerRessenti(), b = banc(), L = [];
    for (let t = 300; t <= sort + 45; t++) { const v = lire(t); b.c.trame(v, t / 10); r.trame(v); for (const a of r.annonces()) b.c.annoncer(a, t / 10); b.c.avancer(t / 10); const l = net(ligneDuBas(b.c, t < sort ? BULLE : null, t / 10)?.texte); if (t >= sort) L.push([t, l]); }
    const plaies = L.filter(([, l]) => /plaie/.test(l)); if (sort > FIN) { assert.deepEqual(plaies, []); continue; }
    assert.ok(plaies.length >= 10, `${sort} : ${plaies.length}`); for (const [t, l] of plaies) assert.ok(FIN - t < 10 ? /une plaie l'arrête encore\.$/.test(l) : l.endsWith(`une plaie l'arrête encore ${duree(FIN - t)}.`), `tic ${t} : ${l}`);
  }
});

test('260 (a, 6) : une vraie partie, une image par tic : aucune phrase sans vérité ne commence ni ne revient plus de six secondes après son événement, aucun nombre n\'est d\'avant', async () => {
  // graine 501, `ordres`, 2:30 : avant, « s'est éteint » sortait à 13 s, « l'odeur que suivait ton Appel s'est montrée » à 17
  const tard = []; let cle = null, vu = -99;
  const r = await mesurerLigne('ordres', 501, { duree: 1500, voir({ vue, ligne, age }) {
    if (ligne.source === undefined) { cle = null; return; }
    const neuve = cle !== ligne.source || vue.tic - vu > 1; cle = ligne.source; vu = vue.tic;
    if (neuve && ligne.source.tient === undefined && age > PERIME / 10) tard.push([vue.tic, age, ligne.texte]);
  } });
  assert.deepEqual(tard, []); assert.equal(r.nombre, 0, JSON.stringify(r.fautes)); assert.ok(Object.values(r.cles).some(c => c.n > c.dites), 'des phrases se sont tues');
});

test('260 (a, 6) : les lignes du carnet : un aparté de plus de six secondes ne sort pas, et son prochain événement le redit ; un nombre lu dans la trame la suit ; sa grandeur partie, la ligne s\'en va', () => {
  const CORPS = [...segment(44, 52, 60, 52), ...segment(44, 53, 60, 53)], lire = (tic, evenements = []) => F.creerLecteur().lire(trameEveil({ tic, corps: CORPS, evenements,
    j2: { territoire: () => 1, annonces: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], structuresAutres: [], tableauBord: [new Array(24).fill(0)] } }));
  let g = {}; const jouer = lieu => { const c = avecAttente(avecAnnonces(creerCarnetActe1({ lieu, grandeurs: () => g }))); return (tic, o = {}) => { const t = tic / 10; c.trame(lire(tic, o.evenements), t); c.avancer(t); return net(ligneDuBas(c, o.bulle ?? null, t)?.texte); }; };
  const long = (voir, de, a, o) => { let l = ''; for (let t = de; t <= a; t++) l = voir(t, o); return l; };
  // Premier contact : « Elles se touchent. Aucune ne recule. », sous une bulle
  const noue = { evenements: [{ type: 'contactNoue', a1: 1, a2: 2, a3: 0 }] };
  for (const [attente, dite] of [[40, true], [100, false]]) {
    const voir = jouer('contact'); long(voir, 1, 80); voir(100, { ...noue, bulle: BULLE }); long(voir, 101, 100 + attente, { bulle: BULLE }); const l = voir(101 + attente);
    assert.equal(l === 'Elles se touchent. Aucune ne recule.', dite, `${attente} : « ${l} »`);
    if (!dite) { assert.match(l, /^Prive Azur/, 'le conseil, lui, vaut toujours'); long(voir, 300, 400); assert.equal(voir(500, noue), 'Elles se touchent. Aucune ne recule.', 'le prochain événement la redit'); }
  }
  // Le détour : l'écart d'Entretien de la Boucle, puis le temps du scalpel
  const structure = t => ({ type: 'structure', a1: F.GENRES.premier, a2: 8, a3: F.coderStructure(t, 0) }), voir = jouer('detour'); long(voir, 1, 80); g = { e2: 1.5 };
  assert.match(voir(100, { evenements: [structure(F.TYPES_STRUCTURE.boucle)] }), /\+ 1,5 S/); g = { e2: 0.8 }; assert.match(voir(101), /\+ 0,8 S/, 'le nombre de l\'instant'); g = {}; assert.equal(voir(102), '', 'plus lu : la ligne s\'en va');
  g = { scalpel: 100 }; voir(200, { evenements: [structure(F.TYPES_STRUCTURE.pont), { type: 'annonce', a1: F.GENRES_ANNONCE.prelevement, a2: 1000, a3: 5 }] }); assert.match(long(voir, 201, 265), /^Dans 0:10, le scalpel coupera/); g = { scalpel: 20 }; assert.match(voir(266), /^Dans 0:02/);
  g = { scalpel: null }; assert.equal(voir(267), '', 'le scalpel est passé');
});

test('260 (a, 6) : une phrase qui sort entre deux trames porte déjà le nombre de l\'instant', () => {
  const b = banc(); let reste = 480; b.voir(10, { dites: [{ cle: 'a', texte: 'A' }, { cle: 'arret', texte: 'encore 47 s', tient: () => true, relire: () => `encore ${Math.ceil(reste / 10)} s` }] });
  for (let t = 11; t <= 69; t++) { reste = 480 - t; assert.equal(b.voir(t), 'A'); }
  b.c.avancer(7.02); assert.equal(net(ligneDuBas(b.c, null, 7.02)?.texte), 'encore 42 s', 'l\'image d\'après la trame 69, avant la trame 70 ; forme d\'avant : le nombre de sa naissance');
});

test('260 (a, 6) : un aparté du carnet qui attendait derrière une annonce, ou qu\'elle a caché, ne sort ni ne revient plus de six secondes après son événement ; son prochain événement le redit', () => {
  const CORPS = [...segment(44, 52, 60, 52), ...segment(44, 53, 60, 53)], APARTE = 'Elles se touchent. Aucune ne recule.', noue = { evenements: [{ type: 'contactNoue', a1: 1, a2: 2, a3: 0 }] };
  const lire = (tic, evenements = []) => F.creerLecteur().lire(trameEveil({ tic, corps: CORPS, evenements, j2: { territoire: () => 1, annonces: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], structuresAutres: [], tableauBord: [new Array(24).fill(0)] } }));
  const jouer = () => { const c = avecAttente(avecAnnonces(creerCarnetActe1({ lieu: 'contact', grandeurs: () => ({}) }))), L = []; return { L, voir: (tic, { evenements, dites = [] } = {}) => { const t = tic / 10; c.trame(lire(tic, evenements), t); for (const a of dites) c.annoncer(a, t); c.avancer(t); L.push([tic, net(ligneDuBas(c, null, t)?.texte)]); } }; };
  const dit = (q, a, b) => q.L.some(([t, l]) => t >= a && t <= b && l === APARTE), annonce = () => ({ dites: [{ cle: 'x', texte: 'X' }] });
  // il attend : la première ligne du lieu tient encore, puis une annonce la cache six secondes
  { const q = jouer(); for (let t = 1; t <= 300; t++) q.voir(t, t === 10 ? { ...noue, ...annonce() } : {}); assert.ok(q.L.some(([, l]) => l === 'X')); assert.equal(dit(q, 1, 300), false, 'onze secondes trop tard'); for (let t = 301; t <= 420; t++) q.voir(t, t === 310 ? noue : {}); assert.equal(dit(q, 310, 320), true, 'le prochain contact le redit'); }
  // il est à l'écran, une annonce le cache
  { const q = jouer(); for (let t = 1; t <= 300; t++) q.voir(t, t === 100 ? noue : t === 110 ? annonce() : {}); assert.equal(dit(q, 100, 109), true); assert.ok(q.L.some(([t, l]) => t === 111 && l === 'X')); assert.equal(dit(q, 111, 300), false, 'sept secondes après'); }
});

test('260 (a, 6) : la page et la sonde d\'écran passent la reprise au carnet d\'en dessous', () => {
  for (const f of ['src/jeu/principal.js', 'tools/sondes/carte-204.mjs']) assert.match(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /reprendre: t => cl?\.reprendre\(t\)/, f);
});
