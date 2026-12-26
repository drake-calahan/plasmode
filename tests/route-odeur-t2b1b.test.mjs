// Lot T2b-1b, point 3 (décisions 190 et 192 c du cahier du J3) : une Route qui finit sur l'odeur d'un flocon le tient comme un Appel. Le sixième
// joueur neuf a tracé une Route jusqu'à une tache du Détour (graine 31) : l'Appel posé là suit le flocon quand il se révèle (161 k, odeur.js), la
// Route, elle, s'arrêtait à côté, au bord du flocon, et son jeton se rendait. Forme d'avant : « ni Route (son dernier jalon prend le flocon où il
// est posé, tenue.js) ».
// - le dernier jalon posé dans la tache d'un flocon caché va, au tic où ce flocon se révèle, à sa cellule la plus proche : la même que l'Appel ;
//   même numéro, même jeton, un événement odeurSuivie ; la Route finit quand le flocon est tenu ;
// - que le corps soit déjà en marche vers ce dernier jalon ou encore vers un jalon d'avant ; un jalon de passage ne bouge jamais ;
// - (199 f) deux ordres sur la même odeur vont tous les deux au flocon ; la Route ne laisse un flocon déjà pris que si une autre odeur, encore cachée,
//   couvre sa fin ;
// - les gardes de l'Appel valent pour elle : jamais sous une lampe (188 a), et seulement là où le joueur ne pousse que sur ordre ; un flocon à plus de
//   60 cellules du jalon d'avant n'est pas suivi : la Route n'attirerait plus rien.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b1b.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { soumettre, avancer as unTic, empreinteMonde, instantane, restaurer } from '../src/logique/monde.js';
import { poserGisement, tache, gisementRevele } from '../src/logique/sol.js';
import { configurerObservateur } from '../src/logique/observateur.js';
import * as INTENTION from '../src/logique/intention.js';
import { creerPartie, avancerPartie, soumettreJoueur, evenements, mondeDe, prendreTrame, rendreTrame } from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { lireLieu, petiteScene, poser, coeurEn } from './aides/s1.mjs';

const PRENDRE = 1, EXPLORER = 2, ROUTE = 4, PRIS = 1, ANNONCEE = 0, ALLUMEE = 1, RAYON = 4;
const rect = (x0, y0, x1, y1) => { const t = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) t.push([x, y]); return t; };
const avancer = (m, n) => { for (let k = 0; k < n; k++) unTic(m); };
const suivies = m => m.evenements.filter(e => e.type === 'odeurSuivie').map(({ epingle, gisement, x, y }) => ({ epingle, gisement, x, y }));
const BRULE = { type: 'laborantin', plafond: 1, seuilNiveau: 6, lampe: { forme: 'gisement', gisement: 0, rayon: RAYON, duree: 720, cicatrice: 600 } };

/** Un corps en ligne vers l'est, son cœur à l'ouest, des flocons cachés. Une cellule posée au bout révèle à 12 cellules. */
function scene({ gisements = [{ x: 36, y: 24 }], choisie = 1, lampe = null, murs = [], L = 90 } = {}) {
  const s = petiteScene({ L, H: 50, murs }), m = s.monde;
  if (choisie) m.etatJ2.lieu = { ...m.etatJ2.lieu, pousseChoisie: 1 };
  s.nums = gisements.map(g => poserGisement(m, { k: 0, quantite: 40, rayon: 2, ...g }));
  if (lampe !== null) {
    configurerObservateur(m, BRULE, { vigilanceDepart: 0, refLieu: 300 });
    const a = m.etatJ2.observateur.annonces[0], [tEffet, fin] = [[900, 1620], [0, 720]][lampe];
    Object.assign(a, { genre: 2, tAnnonce: tEffet - 1800, tEffet, fin, cible: RAYON, cx: gisements[0].x, cy: gisements[0].y, n: 0, c0: gisements[0].y * m.L + gisements[0].x, c1: -1, c2: -1, etat: lampe });
  }
  poser(m, s.org, rect(6, 24, 17, 25)); coeurEn(m, s.org, 7, 24);
  INTENTION.installerService(m, { service: 'relatif', usure: 300 });
  s.bout = 18;
  s.route = (...jalons) => { soumettre(m, { type: 'appeler', org: 1, ordre: 'route', jalons }); avancer(m, 1); };
  s.appel = (x, y) => { soumettre(m, { type: 'appeler', org: 1, x, y, typeAppel: 'etendue' }); avancer(m, 1); };
  s.pousser = (n = 8, y = 24) => { poser(m, s.org, rect(s.bout, y, s.bout + n - 1, y)); s.bout += n; avancer(m, 1); };
  s.epingles = () => s.org.etat.intentions.map(t => ({ n: t.n, type: t.type, x: t.x, y: t.y, jalon: t.jalon, fin: t.jalons?.slice(-2), avant: t.jalons?.slice(2, -2) }));
  return s;
}
/** Un point de la tache du flocon `a`, hors du flocon. */
function dansLaTache(s, a, dx = 5, dy = 3) {
  const m = s.monde, t = tache(m, s.nums[a]), x = t.cx + dx, y = t.cy + dy;
  assert.ok(dx * dx + dy * dy <= t.rayon * t.rayon); assert.equal(m.gisement[y * m.L + x], 0, 'le point n\'est pas du flocon');
  return [x, y];
}
/** La cellule du gisement g la plus proche de (x, y), au plus petit indice : refaite ici sur la carte. */
function procheDe(m, g, x, y) {
  let mieux = -1, d2 = Infinity;
  for (let i = 0; i < m.N; i++) { if (m.gisement[i] !== g || m.mur[i]) continue; const d = (i % m.L - x) ** 2 + (Math.floor(i / m.L) - y) ** 2; if (d < d2) { d2 = d; mieux = i; } }
  return [mieux % m.L, Math.floor(mieux / m.L)];
}

test('T2b-1b, 3 : la fin d\'une Route posée sur une odeur va au flocon qui se révèle, à la cellule où l\'Appel irait ; même numéro, même jeton, un seul événement', () => {
  const s = scene(), { monde: m, org } = s, but = dansLaTache(s, 0);
  s.route([20, 24], but);
  s.pousser(3);                                                   // le premier jalon est atteint : la Route marche vers la tache
  assert.deepEqual(s.epingles(), [{ n: 1, type: ROUTE, x: 20, y: 24, jalon: 1, fin: but, avant: [20, 24] }]);
  avancer(m, 10); assert.deepEqual(s.epingles()[0].jalon, 2); assert.equal(gisementRevele(m, s.nums[0], org), false);
  s.pousser(5);
  assert.equal(gisementRevele(m, s.nums[0], org), true, 'le flocon est révélé');
  const c = procheDe(m, s.nums[0], ...but);
  assert.deepEqual(s.epingles(), [{ n: 1, type: ROUTE, x: c[0], y: c[1], jalon: 2, fin: c, avant: [20, 24] }]);
  assert.deepEqual(suivies(m), [{ epingle: 1, gisement: s.nums[0], x: c[0], y: c[1] }]);
  // au même tic, l'attrait est déjà celui de la nouvelle fin : le refaire n'y change rien
  const a0 = Array.from(org.attrait); INTENTION.recalculerAttrait(m, org); assert.deepEqual(Array.from(org.attrait), a0); assert.ok(a0[c[1] * m.L + c[0]] > 0);
  assert.equal(org.etat.jetons.filter(j => j.etat === PRIS).length, 1, 'aucun jeton de plus');
  avancer(m, 30); assert.equal(suivies(m).length, 1, 'une seule fois');
  // l'Appel posé au même endroit va à la même cellule (161 k)
  const u = scene(); u.appel(...but); u.pousser(8);
  assert.deepEqual([u.epingles()[0].type, u.epingles()[0].x, u.epingles()[0].y], [PRENDRE, ...c]);
});

test('T2b-1b, 3 : la Route finit quand le flocon est tenu, pas à la première cellule à côté ; l\'attrait mène au flocon', () => {
  const s = scene(), { monde: m, org } = s, but = dansLaTache(s, 0);
  s.route([20, 24], but); s.pousser(3); avancer(m, 10); s.pousser(5);
  // le corps va au point touché par le sud, sans toucher le flocon : il l'occupe, et l'ordre reste
  const nues = l => l.filter(([a, b]) => m.proprio[b * m.L + a] === 0), prises = () => { let n = 0; for (let i = 0; i < m.N; i++) if (m.gisement[i] === s.nums[0] && m.proprio[i] === 1) n++; return n; };
  poser(m, org, nues([...rect(26, 24, 30, 24), ...rect(30, 25, 30, but[1]), ...rect(31, but[1], but[0], but[1])]));
  assert.equal(prises(), 0); assert.equal(m.proprio[but[1] * m.L + but[0]], 1, 'le point touché est au corps');
  avancer(m, 10); assert.equal(s.epingles().length, 1, 'le point touché à côté du flocon ne finit plus la Route');
  // le flocon se couvre : la Route finit à la tenue, 8 cellules
  const g = []; for (let y = 26; y >= 22; y--) for (let x = 33; x <= 39; x++) if (m.gisement[y * m.L + x] === s.nums[0]) g.push([x, y]);
  poser(m, org, nues(rect(35, 27, 35, but[1]))); poser(m, org, nues(g).slice(0, Math.max(0, 5 - prises()))); avancer(m, 10);
  assert.ok(prises() < 8, `${prises()}`); assert.equal(s.epingles().length, 1, 'moins de huit cellules : pas encore tenu');
  poser(m, org, nues(g)); avancer(m, 20);
  assert.equal(s.epingles().length, 0, 'tenu : la Route est finie'); assert.equal(org.etat.jetons.filter(j => j.etat === PRIS).length, 0);
});

test('T2b-1b, 3 : le flocon se révèle avant que la Route n\'ait passé ses jalons — la fin va au flocon, le jalon courant ne bouge pas ; un jalon de passage posé sur une odeur ne bouge jamais', () => {
  const s = scene(), { monde: m, org } = s, but = dansLaTache(s, 0);
  s.route([22, 44], but); s.pousser(8);
  assert.equal(gisementRevele(m, s.nums[0], org), true);
  const c = procheDe(m, s.nums[0], ...but);
  assert.deepEqual(s.epingles(), [{ n: 1, type: ROUTE, x: 22, y: 44, jalon: 1, fin: c, avant: [22, 44] }]);
  assert.deepEqual(suivies(m), [{ epingle: 1, gisement: s.nums[0], x: c[0], y: c[1] }]);
  // un jalon de passage sur l'odeur : la Route garde le chemin que le joueur a tracé
  const u = scene(); u.route(but, [60, 40]); u.pousser(8);
  assert.equal(gisementRevele(u.monde, u.nums[0], u.org), true);
  assert.deepEqual(u.epingles(), [{ n: 1, type: ROUTE, x: but[0], y: but[1], jalon: 1, fin: [60, 40], avant: but }]); assert.deepEqual(suivies(u.monde), []);
});

test('T2b-1b, 3 et 188 (a) : sous une lampe annoncée ou allumée, la fin de la Route reste où le joueur l\'a posée', () => {
  for (const lampe of [ANNONCEE, ALLUMEE]) {
    const s = scene({ lampe }), { monde: m, org } = s, t = tache(m, s.nums[0]), but = [t.cx + (t.cx < 36 ? -7 : 7), t.cy];
    assert.ok((but[0] - 36) ** 2 + (but[1] - 24) ** 2 > RAYON * RAYON, 'à côté de la lampe');
    s.route([20, 30], but); s.pousser(8);
    assert.equal(gisementRevele(m, s.nums[0], org), true);
    assert.deepEqual([s.epingles()[0].fin, suivies(m)], [but, []], `lampe ${lampe}`);
  }
});

test('T2b-1b, 3 et 199 (f) : deux ordres sur la même odeur — la Route va au flocon même si un Appel ou une autre Route le prend déjà, avant ou après elle ; l\'Appel suit à côté d\'une Route, comme avant', () => {
  // (le septième joueur neuf, Détour 41 : deux Routes par les deux côtés jusqu'à la même odeur ; la première posée prenait le flocon, la seconde, arrivée
  // avant elle, s'arrêtait à côté et rendait son jeton sans un mot. Forme d'avant, écrite par ce lot : « un seul ordre par flocon ».)
  const ta = tache(scene().monde, 1), haut = [ta.cx, ta.cy - 5], bas = [ta.cx, ta.cy + 5];
  for (const [un, deux] of [['route', 'route'], ['appel', 'route'], ['route', 'appel']]) {
    const s = scene(), { monde: m } = s, poserUn = (quoi, p, j) => (quoi === 'route' ? s.route(j, p) : s.appel(...p));
    poserUn(un, haut, [20, 30]); poserUn(deux, bas, [20, 34]); s.pousser(8);
    const vise = e => (e.type === ROUTE ? e.fin : [e.x, e.y]), E = s.epingles(), C = [haut, bas].map(p => procheDe(m, s.nums[0], ...p));
    assert.deepEqual([E.map(e => e.type), E.map(vise)], [[un, deux].map(q => (q === 'route' ? ROUTE : PRENDRE)), C], `${un}, ${deux}`);
    assert.deepEqual(suivies(m), C.map(([x, y], k) => ({ epingle: k + 1, gisement: s.nums[0], x, y })));
  }
  const c = scene({ choisie: 0 }), but = dansLaTache(c, 0);   // la règle est celle des lieux où le joueur ne pousse que sur ordre
  c.route([20, 30], but); c.pousser(8);
  assert.equal(gisementRevele(c.monde, c.nums[0], c.org), true); assert.deepEqual([c.epingles()[0].fin, suivies(c.monde)], [but, []]);
});

test('T2b-1b, 3 : deux odeurs qui se recouvrent — la Route garde l\'odeur encore cachée quand le flocon révélé est déjà pris ; révélés ensemble, chacune le sien ; une fin déjà sur un flocon connu ne le quitte jamais', () => {
  // (au Dédale, 58 graines sur 60 ont deux taches qui se recouvrent)
  const G = [{ x: 36, y: 24 }, { x: 41, y: 24 }], essai = (n, ordres) => {
    const s = scene({ gisements: G }), { monde: m } = s, T = s.nums.map(g => tache(m, g)); let p = null;
    for (let y = 0; y < m.H && p === null; y++) for (let x = 0; x < m.L && p === null; x++) if (T.every(t => (x - t.cx) ** 2 + (y - t.cy) ** 2 <= t.rayon ** 2) && m.gisement[y * m.L + x] === 0) p = [x, y];
    assert.ok(p !== null, 'un point dans les deux taches'); ordres(s, p, T); s.pousser(n);
    return { s, m, p, fins: s.epingles().map(e => (e.type === ROUTE ? e.fin : [e.x, e.y])), revele: s.nums.map(g => gisementRevele(m, g, s.org)) };
  };
  const C0 = q => procheDe(q.m, q.s.nums[0], ...q.p);
  const a = essai(8, (s, p) => { s.route([20, 30], p); s.route([20, 34], p); });
  assert.deepEqual(a.revele, [true, false]); assert.deepEqual(a.fins, [procheDe(a.m, a.s.nums[0], ...a.p), a.p], 'la seconde garde l\'odeur encore cachée');
  a.s.pousser(9); assert.equal(gisementRevele(a.m, a.s.nums[1], a.s.org), true);
  assert.deepEqual(a.s.epingles().map(e => e.fin), [procheDe(a.m, a.s.nums[0], ...a.p), procheDe(a.m, a.s.nums[1], ...a.p)]);
  // une Route tracée jusqu'à un flocon connu, dans l'odeur d'un autre : elle y reste quand l'autre se montre
  const c = essai(8, () => {}), t = tache(c.m, c.s.nums[1]), but = procheDe(c.m, c.s.nums[0], t.cx, t.cy);
  assert.ok((but[0] - t.cx) ** 2 + (but[1] - t.cy) ** 2 <= t.rayon ** 2, 'dans l\'odeur de l\'autre');
  c.s.route([20, 30], but); c.s.pousser(9);
  assert.equal(gisementRevele(c.m, c.s.nums[1], c.s.org), true); assert.deepEqual([c.s.epingles()[0].fin, suivies(c.m)], [but, []]);
  // un Appel qui prend le flocon révélé compte comme une Route : la Route garde l'autre odeur
  const d = essai(8, (s, p, T) => { const q = [0, 1, 2, 3].map(k => [T[0].cx - 6, T[0].cy + k]).find(([x, y]) => (x - T[1].cx) ** 2 + (y - T[1].cy) ** 2 > T[1].rayon ** 2); s.appel(...q); s.route([20, 34], p); });
  assert.deepEqual([d.revele, d.s.epingles().map(e => e.type), d.fins[1]], [[true, false], [PRENDRE, ROUTE], d.p]);
  // un flocon caché sans odeur à l'écran ne retient rien : les deux Routes vont au premier
  const f = essai(8, (s, p) => { s.monde.etatJ2.sansTache[s.nums[1]] = 1; s.route([20, 30], p); s.route([20, 34], p); });
  assert.deepEqual([f.revele, f.fins], [[true, false], [C0(f), C0(f)]]);
  // la fin posée par chance sur une cellule du flocon caché : elle y reste, et l'écran le sait
  const e = scene(); e.route([20, 30], [36, 24]); e.pousser(8); assert.deepEqual([e.epingles()[0].fin, suivies(e.monde).length], [[36, 24], 1]);
  const b = essai(17, (s, p) => { s.route([20, 30], p); s.route([20, 34], p); }), C = b.s.nums.map(g => procheDe(b.m, g, ...b.p));
  assert.deepEqual(b.revele, [true, true]); assert.deepEqual([...b.fins].sort(), [...C].sort(), 'révélés au même tic, chacune le sien');
});

test('T2b-1b, 3 et 199 (f) : au Détour, graine 41, les deux Routes du septième joueur neuf finissent toutes les deux au flocon riche ; celle qui arrive la première le tient', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 41 }), M = mondeDe(P), org = M.organismes[1], vus = [];
  // ses ordres, à ses tics : les Appels des deux petits flocons, les deux Routes, l'Appel de gauche, « d'abord » à la Route de droite
  const O = { 10: { type: 'appeler', x: 36, y: 33, typeAppel: 'etendue' }, 30: { type: 'appeler', x: 77, y: 42, typeAppel: 'etendue' }, 190: { type: 'regler', parametre: 'cran', valeur: 2 },
    620: { type: 'appeler', ordre: 'route', jalons: [[39, 49], [43, 67], [59, 68]] }, 900: { type: 'appeler', ordre: 'route', jalons: [[76, 51], [74, 66], [59, 68]] },
    1100: { type: 'appeler', x: 18, y: 62, typeAppel: 'etendue' }, 1830: { type: 'prioriser', epingle: 4 } };
  for (let k = 0; k < 2700; k++) {
    if (O[M.tic]) soumettreJoueur(P, O[M.tic]);
    avancerPartie(P, 1);
    for (const e of evenements(P)) if (['odeurSuivie', 'intentionAtteinte', 'floconTenu'].includes(e.type) && (e.gisement === 3 || e.epingle === 3 || e.epingle === 4 || e.n === 3 || e.n === 4)) vus.push({ ...e, tic: M.tic });
  }
  const flocon = M.etat.gisements.findIndex((f, k) => k > 0 && f.x === 57 && f.y === 72), suivi = vus.filter(e => e.type === 'odeurSuivie');
  assert.equal(M.graine, 41); assert.ok(flocon > 0, 'le flocon riche');
  assert.deepEqual(suivi.map(e => [e.epingle, M.gisement[e.y * M.L + e.x]]), [[3, flocon], [4, flocon]], 'les deux Routes vont au flocon');
  const fin = vus.find(e => e.type === 'intentionAtteinte');
  assert.ok(fin !== undefined, JSON.stringify(vus)); assert.equal(M.gisement[fin.y * M.L + fin.x], flocon, 'la première arrivée finit au flocon, pas à côté');
  assert.ok(vus.some(e => e.type === 'floconTenu' && e.tic <= fin.tic), `tenu quand la Route finit : ${JSON.stringify(vus)}`);
});

test('T2b-1b, 3 : un flocon à plus de 60 cellules de marche du jalon d\'avant n\'est pas suivi — la Route n\'attirerait plus rien', () => {
  // un mur haut juste à l'est du flocon, son seul passage tout en bas ; le corps voit le flocon par l'ouest, la Route arrive à la tache par l'est
  const murs = []; for (let y = 0; y < 47; y++) murs.push([39, y]);
  const s = scene({ murs }), { monde: m, org } = s, t = tache(m, s.nums[0]), but = [40, t.cy];
  assert.ok((but[0] - t.cx) ** 2 <= t.rayon ** 2, 'la tache passe le mur');
  s.route([39, 48], [60, 10], but); s.pousser(8);
  assert.equal(gisementRevele(m, s.nums[0], org), true, 'le flocon est révélé, par l\'ouest');
  assert.equal(s.epingles().length, 1);
  assert.deepEqual([s.epingles()[0].fin, suivies(m)], [but, []]);
});

test('T2b-1b, 3 : au Détour, une Route par l\'ouest jusqu\'à l\'odeur du flocon du sud le tient, sans un geste de plus', () => {
  const P = creerPartie(lireLieu('detour'), { graine: 31 }), M = mondeDe(P), org = M.organismes[1];
  avancerPartie(P, 1); evenements(P);
  const t = tache(M, 2); let but = null;
  for (let r = t.rayon; r > 3 && but === null; r--) for (const [dx, dy] of [[0, r], [r, 0], [-r, 0], [0, -r]]) { const i = (t.cy + dy) * M.L + t.cx + dx; if (but === null && M.gisement[i] === 0 && M.mur[i] === 0) but = [t.cx + dx, t.cy + dy]; }
  assert.equal(gisementRevele(M, 2, org), false);
  soumettreJoueur(P, { type: 'appeler', ordre: 'route', jalons: [[50, 24], but] });
  let tenu = -1; const vus = [], lecteur = creerLecteur(), ecran = creerRessenti(), dits = new Set();
  for (let k = 0; k < 2400 && tenu < 0; k++) {
    avancerPartie(P, 1);
    // ce que l'écran dit au flocon : une Route, pas un Appel
    const tr = prendreTrame(P); ecran.trame(lecteur.lire(tr.buffer)); for (const p of ecran.modele.parees) dits.add(p.texte.replaceAll('\u00a0', ' ')); rendreTrame(P, tr.buffer);
    for (const e of evenements(P)) { if (['odeurSuivie', 'intentionAtteinte', 'refus', 'ordreRefuse'].includes(e.type)) vus.push([e.type, M.tic]); if (e.type === 'floconTenu' && e.gisement === 1) tenu = M.tic; }
  }
  assert.deepEqual([...dits], ['L\'odeur menait ici : ta Route finit à ce flocon']);
  assert.ok(tenu > 0, `le flocon n'est pas tenu : ${JSON.stringify(vus)}`); assert.equal(vus[0]?.[0], 'odeurSuivie');
  assert.equal(org.etat.numeroIntention, 1, 'un seul ordre');
});

test('T2b-1b, 3 : une Route qui a suivi une odeur se garde et se reprend au bit près', () => {
  const s = scene(), but = dansLaTache(s, 0); s.route([22, 44], but); s.pousser(8); assert.equal(suivies(s.monde).length, 1);
  const u = scene(); restaurer(u.monde, JSON.parse(JSON.stringify(instantane(s.monde))));
  avancer(s.monde, 200); avancer(u.monde, 200);
  assert.equal(empreinteMonde(u.monde), empreinteMonde(s.monde));
});
