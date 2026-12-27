// Décision 203 (d) du J3 (cahier § 0.85 ; « Azur se lit »), 203-1, côté écran. Le joueur neuf (S/neufg, défaut 1) avait coupé un bras d'Azur : dix-huit secondes plus tard un
// second cœur y battait, sans un mot. La part détachée est une seule chose à l'écran : une marque dessinée, un cercle qui se vide avec les secondes au milieu, et trois fins,
// recousue, second cœur, perdue. Un mot seulement pour la part que le joueur a tranchée, et pour les siennes ; une part que le contact a usée n'a que la marque. Le mot prend la
// place de « Reste d'Azur ». Rien n'est dit de ce que le joueur ne voit pas. La vérité de chaque mot : tools/sondes/verite-203.mjs, sur 160 parties.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b5.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerCamera, poserBoite, redimensionner, versEcran } from '../src/interface/camera.js';
import { creerRessenti, placerRessenti, tracerRessenti } from '../src/interface/ressenti.js';
import { DUREE_FIN, DUREE_DITE, DUREE_NOMME } from '../src/interface/seconds.js';
import * as T from '../src/interface/textes/ressenti.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';

const AZUR = 2, W = 104, E = F.ETATS_SECOND, net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' '));
const MOI = [...goutte(52, 52), ...segment(55, 52, 64, 52)], SON_CORPS = segment(20, 40, 30, 40), bloc = (x0, y0, l, h) => { const c = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) c.push([x, y]); return c; };
/** Sa part, 36 cellules, loin de ton corps ; son cœur est au bout de son corps, en (20, 40). */
const PART = bloc(70, 60, 6, 6), part = (o = {}) => [AZUR, o.etat ?? E.attend, o.x ?? 72, o.y ?? 62, o.tic ?? 280, o.n ?? 36, o.entiere ?? 1, o.coupee ?? 1];
function lire({ tic = 100, seconds = [], gris = PART, vives = [], corps = MOI, voile = null, ...o } = {}) {
  const l = F.creerLecteur().lire(trameEveil({ corps, etrangers: [...SON_CORPS, ...gris, ...vives].map(([x, y]) => [x, y, AZUR]), souches: [codeAzur({ cellules: 47 })], coeurs: [{ x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }],
    gisements: [], taches: [], epingles: [], jetons: { libres: 2 }, tic, delie: { n: 0, x: 0 }, s1: { seconds }, ...o }));
  l.revele.fill(1); for (const [x, y] of gris) l.cellules[F.CE_LARGEUR * (y * W + x) + F.CE_SAT] = F.SAT_LAMBEAU;
  if (voile) for (const [x, y] of voile) { l.revele[y * W + x] = 0; l.proprio[y * W + x] = 0; }
  return l;
}
const suite = trames => { const r = creerRessenti(); for (const t of trames) r.trame(lire(t)); return r; };
const marque = r => r.modele.parts.map(p => [p.x, p.y, p.fin, p.secondes]), mot = r => r.modele.restes.map(p => net(p.texte)), carnet = r => r.annonces().map(a => a.texte);
function pose(r, L = 1400, H = 966, options = {}) {
  const c = creerCamera({ largeur: W, hauteur: W }); redimensionner(c, L, H); poserBoite(c, { cx: 60, cy: 55, rayon: 30 });
  return placerRessenti(r.modele, c, (x, y, q = {}) => { const p = versEcran(c, x + 0.5, y + 0.5); q.x = p.x; q.y = p.y; return q; }, { mesurer: t => 7.6 * t.length + 12, ...options });
}

test('203-1 : la part qu\'une coupe du joueur a détachée porte un compte à rebours, à la place de « Reste d\'Azur » ; son nombre de cellules et le seuil quand le joueur la voit entière', () => {
  const r = suite([{ seconds: [part()] }]);
  assert.deepEqual(marque(r), [[72, 62, '', 18]]); assert.deepEqual(mot(r), ['Un second cœur d\'Azur naît ici dans 18 s : 36 cellules, il en faut 15']);
  assert.equal(net(r.modele.restes[0].court), 'Second cœur d\'Azur : 18 s'); assert.deepEqual([r.modele.restes[0].x, r.modele.restes[0].y], [72, 62], 'là où il naîtra');
  // il descend avec le tic, et sa part du cercle aussi
  for (const [tic, s] of [[101, 18], [110, 17], [189, 10], [190, 9], [271, 1], [280, 0]]) { r.trame(lire({ tic, seconds: [part()] })); assert.equal(r.modele.parts[0].secondes, s, `tic ${tic}`); assert.ok(Math.abs(r.modele.parts[0].part - (280 - tic) / 180) < 1e-9); }
  // vue en partie : la trame ne compte que ce qu'il voit, l'écran ne donne pas ce nombre pour le sien
  assert.deepEqual(mot(suite([{ seconds: [part({ n: 9, entiere: 0 })] }])), ['Un second cœur d\'Azur naît ici dans 18 s']); assert.deepEqual(mot(suite([{ seconds: [part()] }, { tic: 110, seconds: [part({ n: 9, entiere: 0 })] }])), ['Un second cœur d\'Azur naît ici dans 17 s'], 'une moitié sort de sa vue');
  // sans promesse, le reste garde son mot et son anneau (refondu, décision 251 c, 4 ; forme d'avant, ici et plus bas : « Reste d'Azur : coupé de son cœur »)
  const nu = suite([{}]); assert.deepEqual([marque(nu), mot(nu)], [[], ['Bras coupé d\'Azur']]); assert.equal(pose(nu).restes.length, 1);
});

test('203-1 : une part que le contact a usée n\'a que la marque ; ni mot, ni anneau gris', () => {
  const r = suite([{ seconds: [part({ coupee: 0 })] }]); assert.deepEqual([marque(r), mot(r)], [[[72, 62, '', 18]], []]);
  const s = pose(r); assert.deepEqual([s.parts.length, s.restes.length, s.etiquettes.length], [1, 0, 0]);
  // une coupe ailleurs, plus tard, ne la fait pas passer pour tranchée, ni l'inverse : la première lecture tient
  r.trame(lire({ tic: 130, seconds: [part({ coupee: 1 })] })); assert.deepEqual(mot(r), []);
  const c = suite([{ seconds: [part({ coupee: 1 })] }, { tic: 130, seconds: [part({ coupee: 0 })] }]); assert.equal(mot(c).length, 1);
  // un autre reste, qui touche ton corps, garde son nom : la part usée ne le tait pas
  const petit = segment(65, 53, 68, 53), d = suite([{ gris: [...PART, ...petit], seconds: [part({ coupee: 0 })] }]); assert.deepEqual(mot(d), ['Bras coupé d\'Azur']); assert.equal(d.modele.restes[0].y, 53);
});

test('203-1 : trois fins. Recousue : la marque se ferme, sans un mot. Second cœur : il reste marqué tant qu\'il est vu, et se dit six secondes pour la part tranchée. Perdue : la marque se barre, et la cause se dit', () => {
  const recousue = suite([{ seconds: [part()] }, { tic: 150, gris: [], vives: PART }]);
  assert.deepEqual([marque(recousue), mot(recousue)], [[[72, 62, 'recousue', 0]], []]);
  recousue.trame(lire({ tic: 150 + DUREE_FIN, gris: [], vives: PART })); assert.deepEqual(marque(recousue).length, 1); recousue.trame(lire({ tic: 151 + DUREE_FIN, gris: [], vives: PART })); assert.deepEqual(marque(recousue), []);
  // né : (SC_ETAT ne) à sa place
  const ne = [AZUR, E.ne, 72, 62, 0, 0, 0, 0], N = { gris: [], vives: PART, seconds: [ne] };
  const nee = suite([{ seconds: [part()] }, { tic: 281, ...N }]);
  assert.deepEqual(nee.modele.nes.map(h => [h.x, h.y]), [[72, 62]]); assert.deepEqual(marque(nee), [], 'une seule marque : la sienne'); assert.deepEqual(mot(nee), ['Second cœur d\'Azur : il ne nourrit que cette part']); assert.equal(net(nee.modele.restes[0].court), 'Second cœur d\'Azur');
  nee.trame(lire({ tic: 281 + DUREE_DITE, ...N })); assert.equal(mot(nee).length, 1); nee.trame(lire({ tic: 282 + DUREE_DITE, ...N })); assert.deepEqual([mot(nee), nee.modele.nes.length], [[], 1], 'le mot part, la marque reste');
  nee.trame(lire({ tic: 400, gris: [], vives: PART })); assert.deepEqual(nee.modele.nes, []);
  const usee = suite([{ seconds: [part({ coupee: 0 })] }, { tic: 281, ...N }]); assert.deepEqual([usee.modele.nes.length, mot(usee)], [1, []], 'née d\'une part usée : la marque seule');
  // perdue : trop petite (il en reste, grises), morte, ou le flocon parti dessous
  const reste = PART.slice(0, 12), petite = suite([{ seconds: [part()] }, { tic: 150, gris: reste }]); assert.deepEqual([marque(petite)[0][2], mot(petite)], ['perdue', ['Moins de 15 cellules ici : pas de second cœur d\'Azur']]);
  const morte = suite([{ seconds: [part()] }, { tic: 150, gris: [] }]); assert.deepEqual([marque(morte)[0][2], mot(morte)], ['perdue', ['Moins de 15 cellules ici : pas de second cœur d\'Azur']]);
  const sans = suite([{ seconds: [part()] }, { tic: 150, seconds: [part({ etat: E.sansFlocon })] }]); assert.deepEqual([marque(sans)[0][2], mot(sans)], ['perdue', ['Aucun flocon ici : pas de second cœur d\'Azur']]);
  sans.trame(lire({ tic: 151 + DUREE_DITE, seconds: [part({ etat: E.sansFlocon })] })); assert.deepEqual([marque(sans), mot(sans)], [[], ['Bras coupé d\'Azur']], 'puis elle est un reste comme un autre');
  // le flocon revient : le compte reprend
  sans.trame(lire({ tic: 240, seconds: [part()] })); assert.deepEqual([marque(sans), mot(sans).length], [[[72, 62, '', 4]], 1]);
  const usée = suite([{ seconds: [part({ coupee: 0 })] }, { tic: 150, gris: reste }]); assert.deepEqual([marque(usée)[0][2], usée.modele.restes.filter(o => /second/.test(o.texte)).length], ['perdue', 0]);
});

test('203-1 : son vrai cœur mort, chaque cœur né de ses parts compte : il se voit, sans se dire « second » ; celui que montre déjà le champ 51 n\'a pas deux marques', () => {
  const C = { gris: [], vives: PART, seconds: [[AZUR, E.compte, 72, 62, 0, 0, 0, 0]] }, la = (x, y) => ({ s1: { seconds: C.seconds, vivres: [x, y, 300, 1, 0, 0] } }), lieux = r => r.modele.nes.map(h => [h.x, h.y]);
  const autre = suite([{ seconds: [part()] }, { tic: 281, ...C, ...la(20, 40) }]); assert.deepEqual([lieux(autre), marque(autre), mot(autre)], [[[72, 62]], [], []]);
  const lui = suite([{ seconds: [part()] }, { tic: 281, ...C, ...la(72, 62) }]); assert.deepEqual([lieux(lui), marque(lui), mot(lui)], [[], [], []]);
  // né second, il se dit ; le vrai meurt dans les six secondes : la phrase part, la marque reste
  const n = [AZUR, E.ne, 72, 62, 0, 0, 0, 0], r = suite([{ seconds: [part()] }, { tic: 281, gris: [], vives: PART, seconds: [n] }]); assert.equal(mot(r).length, 1);
  r.trame(lire({ tic: 291, ...C, ...la(20, 40) })); assert.deepEqual([lieux(r), mot(r)], [[[72, 62]], []]);
});

test('203-1 : rien n\'est dit de ce que le joueur ne voit pas : une part qui sort de sa vue s\'en va sans une fin ; un cœur né caché n\'est pas annoncé ; une partie recommencée oublie tout', () => {
  const r = suite([{ seconds: [part()] }, { tic: 150, voile: PART }]); assert.deepEqual([marque(r), mot(r), r.modele.nes], [[], [], []]);
  // un second cœur que l'on découvre plus tard se voit, et n'est pas une naissance
  const tard = suite([{}, { tic: 150, gris: [], vives: PART, seconds: [[AZUR, E.ne, 72, 62, 0, 0, 0, 0]] }]); assert.deepEqual([tard.modele.nes.length, mot(tard)], [1, []]);
  const b = suite([{ tic: 200, seconds: [part({ tic: 380 })] }, { tic: 5 }]); assert.deepEqual([marque(b), b.modele.restes.filter(o => /second/.test(o.texte))], [[], []]);
});

// (sonde verite-203, 280 parties : sept parts tranchées dont le second cœur battait dans l'ombre se fermaient « recousues »)
test('203-1 : il naît hors de ta vue : au tic promis, ce que tu vois de la part reprend vie ; ce n\'est pas une couture : la marque d\'un second cœur là où le compte finissait, trois secondes, et son mot', () => {
  const vu = { entiere: 0, n: 9 }, VIT = { gris: [], vives: PART }, r = suite([{ seconds: [part(vu)] }, { tic: 280, ...VIT }]);
  assert.deepEqual([marque(r), mot(r), r.modele.nes], [[[72, 62, 'ne', 0]], ['Second cœur d\'Azur : il ne nourrit que cette part'], []]); const s = pose(r); assert.deepEqual([s.parts.length, s.nes.length], [0, 1], 'dessiné comme un second cœur');
  r.trame(lire({ tic: 280 + DUREE_FIN, ...VIT })); assert.equal(marque(r).length, 1); r.trame(lire({ tic: 281 + DUREE_FIN, ...VIT })); assert.deepEqual([marque(r), mot(r).length], [[], 1]);
  // il entre dans ta vue : sa vraie place, une seule marque
  const v = suite([{ seconds: [part(vu)] }, { tic: 280, ...VIT }, { tic: 290, ...VIT, seconds: [[AZUR, E.ne, 74, 64, 0, 0, 0, 0]] }]); assert.deepEqual([marque(v), v.modele.nes.map(h => [h.x, h.y])], [[], [[74, 64]]]);
  // une part usée : la marque, sans un mot ; une seconde avant le tic promis, c'est une couture
  const u = suite([{ seconds: [part({ ...vu, coupee: 0 })] }, { tic: 280, ...VIT }]); assert.deepEqual([marque(u)[0][2], mot(u)], ['ne', []]);
  assert.equal(marque(suite([{ seconds: [part(vu)] }, { tic: 279, ...VIT }]))[0][2], 'recousue');
});

test('203-1 : deux parts à la fois se suivent chacune ; un seul mot, celui de la plus pressée des tranchées', () => {
  const AUTRE = bloc(40, 70, 6, 6), gris = [...PART, ...AUTRE], deux = (tic, o = {}) => ({ tic, gris, seconds: [part({ tic: 280, ...o }), [AZUR, E.attend, 42, 72, 230, 36, 1, 1]] });
  const r = suite([deux(100)]); assert.deepEqual(marque(r), [[72, 62, '', 18], [42, 72, '', 13]]); assert.deepEqual(mot(r), ['Un second cœur d\'Azur naît ici dans 13 s : 36 cellules, il en faut 15']);
  // la place où il naîtra bouge avec ses veines : la même part
  r.trame(lire(deux(110, { x: 74, y: 64 }))); assert.deepEqual(marque(r), [[74, 64, '', 17], [42, 72, '', 12]]);
  // la première s'en va, l'autre reste elle-même
  r.trame(lire({ tic: 120, gris: AUTRE, seconds: [[AZUR, E.attend, 42, 72, 230, 36, 1, 1]] })); assert.deepEqual(marque(r).map(m => m[2]).sort(), ['', 'perdue']);
  assert.deepEqual(mot(r), ['Un second cœur d\'Azur naît ici dans 11 s : 36 cellules, il en faut 15'], 'un compte qui court passe avant une fin');
});

test('203-1 : la part du joueur aussi : le compte à rebours, puis son nom dix-huit secondes, puis son seul disque ; recousue, ou perdue, elle le dit', () => {
  const MIENNE = segment(72, 40, 88, 40), ligne = (o = {}) => [F.JOUEUR, o.etat ?? E.attend, 80, 40, o.tic ?? 280, o.n ?? 34, 1, 1], corps = [...MOI, ...MIENNE], cœur = { x: 52, y: 52, tresor: [12, 0, 0], plafond: [15, 0, 0] }, second = { x: 80, y: 40, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true };
  const mots = r => r.modele.coeurs.map(c => net(c.texte)), un = { corps, gris: [], seconds: [ligne()] };
  const r = suite([un]); assert.deepEqual([marque(r), mots(r), net(r.modele.coeurs[0].court)], [[[80, 40, '', 18]], ['Un second cœur naît ici dans 18 s'], 'Second cœur : 18 s']); assert.equal(r.modele.parts[0].mien, true);
  const nait = { tic: 281, corps, gris: [], coeurs: [cœur, second], evenements: [{ type: 'coeurProvisoire', a1: 1, a2: 40 * W + 80, a3: 1 }] };
  r.trame(lire(nait)); assert.deepEqual([mots(r), carnet(r), r.modele.parts], [[T.SECOND_COEUR], [T.SECOND_NE], []], 'son disque le montre : pas de marque de plus');
  r.trame(lire({ ...nait, tic: 281 + DUREE_NOMME, evenements: [] })); assert.deepEqual(mots(r), [T.SECOND_COEUR]); r.trame(lire({ ...nait, tic: 282 + DUREE_NOMME, evenements: [] })); assert.deepEqual(mots(r), []);
  const recousue = suite([un, { tic: 150, corps: [...corps, ...segment(65, 52, 72, 41)], gris: [] }]); assert.deepEqual([marque(recousue)[0][2], mots(recousue)], ['recousue', ['Ta part est recousue']]);
  recousue.trame(lire({ tic: 151 + DUREE_FIN, corps: [...corps, ...segment(65, 52, 72, 41)], gris: [] })); assert.deepEqual([marque(recousue), mots(recousue)], [[], []]);
  assert.deepEqual(mots(suite([un, { tic: 150, corps, gris: [] }])), ['Moins de 15 cellules ici : pas de second cœur']);
  assert.deepEqual(mots(suite([un, { tic: 150, corps, gris: [], seconds: [ligne({ etat: E.sansFlocon })] }])), ['Aucun flocon ici : pas de second cœur']);
  assert.deepEqual(mots(suite([{ corps, gris: [], seconds: [ligne({ etat: E.sansFlocon })] }])), [], 'jamais promise : rien');
});

test('203-1 : une coupe « arrêtée au cœur » montre lequel, trois secondes, s\'il est vu', () => {
  const refus = cellule => ({ type: 'refus', a1: 4, a2: 3, a3: cellule }), i = 62 * W + 72;
  const r = suite([{}, { tic: 101, evenements: [refus(i)] }]); assert.deepEqual(r.modele.butes.map(b => [b.x, b.y]), [[72, 62]]);
  r.trame(lire({ tic: 101 + DUREE_FIN })); assert.equal(r.modele.butes.length, 1); assert.equal(pose(r).butes.length, 1); r.trame(lire({ tic: 102 + DUREE_FIN })); assert.deepEqual(r.modele.butes, []);
  assert.deepEqual(suite([{}, { tic: 101, evenements: [refus(i)], voile: [[72, 62]] }]).modele.butes, [], 'caché : rien');
  assert.deepEqual(suite([{}, { tic: 101, evenements: [refus(0)] }]).modele.butes, []); assert.deepEqual(suite([{}, { tic: 101, evenements: [{ ...refus(i), a2: 11 }] }]).modele.butes, [], 'une autre raison');
});

test('203-1 : posée aux trois tailles, la marque reste entière dans l\'écran, son mot ne la couvre pas, et tient au téléphone ; le dessin compte sans rien allouer de neuf', () => {
  for (const [L, H, e] of [[1400, 966, 1.35], [823, 707, 1], [390, 844, 1]]) {
    const s = pose(suite([{ seconds: [part()] }]), L, H, { echelle: e }), [m] = s.parts, [q] = s.etiquettes;
    assert.ok(m.r >= 12 && m.x - m.r >= 0 && m.x + m.r <= L, `${L} : ${JSON.stringify(m)}`); assert.equal(s.etiquettes.length, 1, `${L} : son mot a une place`);
    assert.ok(Math.abs(q.x - m.x) >= q.l / 2 + m.r || Math.abs(q.y - m.y) >= q.h / 2 + m.r, `${L} : le mot ne couvre pas la marque`); assert.ok(q.x - q.l / 2 >= 0 && q.x + q.l / 2 <= L);
  }
  // une autre marque là où le mot se poserait : il va ailleurs
  const deux = [part(), [AZUR, E.attend, 72, 59, 240, 36, 1, 0]], s = pose(suite([{ seconds: deux }])), [q] = s.etiquettes; assert.equal(s.parts.length, 2);
  for (const m of s.parts) assert.ok(Math.abs(q.x - m.x) >= q.l / 2 + m.r - 1 || Math.abs(q.y - m.y) >= q.h / 2 + m.r - 1, `le mot, ${JSON.stringify(q)}, couvre la marque, ${JSON.stringify(m)}`);
  // ce qui se dessine : le cercle qui se vide, les secondes au milieu ; fermé, plein ; perdu, barré ; né, un disque dans son cercle
  const tracer = r => { const j = []; const ctx = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : (...a) => { j.push([k, ...a]); }), set: () => true }); tracerRessenti(ctx, pose(r)); return j; };
  const compte = tracer(suite([{ tic: 190, seconds: [part({ coupee: 0 })] }])); assert.deepEqual(compte.filter(c => c[0] === 'fillText').map(c => c[1]), ['9']);
  const arcs = compte.filter(c => c[0] === 'arc').map(c => c[5] - c[4]); assert.ok(arcs.some(a => Math.abs(a - Math.PI) < 1e-9), `un demi-cercle à neuf secondes : ${arcs}`);
  const lignes = r => tracer(r).filter(c => c[0] === 'lineTo').length, ferme = suite([{ seconds: [part()] }, { tic: 150, gris: [], vives: PART }]), perdue = suite([{ seconds: [part({ coupee: 0 })] }, { tic: 150, gris: [] }]);
  assert.deepEqual([tracer(ferme).filter(c => c[0] === 'fillText'), lignes(ferme)], [[], 0]); assert.ok(lignes(perdue) >= 2, 'barrée');
  assert.ok(tracer(suite([{ gris: [], vives: PART, seconds: [[AZUR, E.ne, 72, 62, 0, 0, 0, 0]] }])).some(c => c[0] === 'fill'), 'un disque');
});

test('203-1 : les mots sont ceux de l\'écran', () => {
  const textes = [T.secondDans(2, 12, 36), T.secondDans(2, 12, 0), T.secondDansCourt(2, 12), T.secondDans(0, 12, 0), T.secondDansCourt(0, 12), T.secondVivant(2), T.secondVivantCourt(2), T.SECOND_RECOUSU, T.secondSansFlocon(2), T.secondSansFlocon(0), T.secondTropPetit(2), T.secondTropPetit(0)];
  for (const t of textes) { const q = relever(t); assert.deepEqual(q, [], decrireManques(t, q)); assert.ok(t.length <= 72, `${t.length} signes : ${t}`); }
  for (const t of [T.secondDansCourt(2, 12), T.secondVivantCourt(2)]) assert.ok(t.length <= 26, t);
});
