// Décisions 204, 206 et 219 (d) du J3 (cahier, § 0.86, 0.88 et 0.101), réunion de T2b-4 et de T2b-5 : une part coupée et son second cœur, dans la grammaire des signes. Losange pour
// Azur, rond pour toi ; un cœur creux, l'anneau qui se vide jusqu'à sa naissance ; un compte écrit dans les dix dernières secondes seulement, et trois textes au plus. Né, le cœur creux
// n'a plus d'anneau. Ces marques remplacent le cœur brisé et l'anneau gris d'un reste, que treize lecteurs sur vingt n'ont pas compris : le gris se voit, son mot est à la souris.
// Formes d'avant : un cercle gris pour les deux camps, ses secondes écrites tout du long, une étiquette de carte par part ; un disque brun cerclé pour ton second cœur.
// Ce que la carte n'écrit plus et qui ne se disait nulle part ailleurs va au carnet : la fin d'une part tranchée, d'une Morsure, du compte de son cœur pressé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/interface/lecteur-trame.js';
import { creerSignes, COULEURS_SIGNES, MUETS, TEXTES_MAX } from '../src/interface/signes.js';
import { DESSINS } from '../src/interface/dessins-signes.js';
import { SUJETS } from '../src/interface/etiquettes.js';
import { SIGNES_DITS } from '../src/interface/premieres.js';
import { DUREE_FIN } from '../src/interface/seconds.js';
import { creerRessenti } from '../src/interface/ressenti.js';
import { codeAzur } from './aides/gestes-s1.mjs';
import { retenu } from './aides/mots-bras.mjs';
import { segment } from './aides/eveil-trame.mjs';
import { doigt, griser } from './aides/viser-163.mjs';
import { relever, decrireManques } from './aides/lexique.mjs';
import { versEcran } from '../src/interface/camera.js';
import { CORPS, AZUR, lire, pageDe } from './aides/signes-206.mjs';

const net = t => (t === null || t === undefined ? t : t.replaceAll('\u00a0', ' ').replaceAll('’', '\'')), TAILLES = [[1400, 966], [823, 707], [390, 844]], { or: OR, bleu: BLEU, gris: GRIS } = COULEURS_SIGNES, E = F.ETATS_SECOND;
const bloc = (x0, y0, l, h) => { const c = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + l; x++) c.push([x, y]); return c; };
/** Sa part, 36 cellules, loin de ton corps ; la tienne, un bras coupé plus haut. */
const PART = bloc(80, 30, 6, 6), MIENNE = segment(30, 30, 47, 30), COEUR = { x: 52, y: 52, tresor: [60, 0, 0], plafond: [60, 0, 0], repu: 1 };
const elle = (o = {}) => [2, o.etat ?? E.attend, o.x ?? 82, o.y ?? 32, o.tic ?? 480, o.n ?? 36, o.entiere ?? 1, o.coupee ?? 1], moi = (o = {}) => [1, o.etat ?? E.attend, 38, 30, o.tic ?? 480, 18, 1, 1];
/** Une trame : `seconds`, les lignes du champ 58 ; `gris`, ses cellules coupées de son cœur ; `vives`, d'autres qui ne le sont pas ; `vivres`, son cœur (caché d'abord) ; `voies`, le compte de son cœur pressé. */
function vue({ tic = 300, seconds = [], gris = PART, vives = [], corps = CORPS, vivres = [-1, -1, 60, 32, 0, 0], voies = null, presse = [-1, -1, -1, -1, -1, -1], contacts = [], evenements = [], coeurs = [COEUR], ...o } = {}) {
  const etrangers = [...AZUR, ...[...gris, ...vives].map(([x, y]) => [x, y, 2])], j2 = { ...codeAzur(corps.length, etrangers.length), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0 }; if (voies !== null) j2.voies = voies;
  const v = griser(lire([], { tic, corps, etrangers, gisements: [], taches: [], coeurs, evenements, s1: { vivres, seconds, presse }, j2, ...o }), gris); v.revele.fill(1); return v;
}
const signe = (q, genre) => q.signes.pose.filter(o => o.genre === genre), ecrits = q => q.signes.pose.filter(o => o.texte !== null).map(o => net(o.texte)), sous = (q, o) => net(q.signes.phraseSous(o.x, o.y)), rang = cle => SIGNES_DITS.indexOf(cle);
const conforme = t => { const m = relever(t); assert.deepEqual(m, [], decrireManques(t, m)); };

test('204, réunion : une part d\'Azur promise à un second cœur : un cœur creux gris dans un losange, sur sa place, et l\'anneau qui se vide ; rien d\'écrit avant ses dix dernières secondes', () => {
  for (const [l, h] of TAILLES) for (const coupee of [0, 1]) {
    const q = pageDe(vue({ seconds: [elle({ coupee })] }), { l, h }), [o] = signe(q, 'part'); assert.ok(o, `${l}`);
    assert.deepEqual([o.nom, o.couleur, o.azur, o.texte, o.wx, o.wy], ['creux', GRIS, true, null, 82, 32]); assert.ok(Math.abs(o.part - 1) < 1e-9); assert.ok(Math.abs(o.x - o.ax) < 0.5 && Math.abs(o.y - o.ay) < 0.5, `${l} : sur sa place`);
    // plus rien de la forme d'avant : ni cercle, ni compte, ni étiquette, ni anneau gris
    assert.deepEqual([q.s.ressenti.parts, q.s.ressenti.nes, q.s.ressenti.restes, q.s.ressenti.etiquettes], [[], [], [], []]); assert.deepEqual(signe(q, 'reste'), []);
  }
  assert.ok(Math.abs(signe(pageDe(vue({ tic: 390, seconds: [elle()] })), 'part')[0].part - 0.5) < 1e-9, 'à neuf secondes, la moitié de l\'anneau');
  for (const [tic, dit] of [[379, null], [380, 'naît : 10 s'], [390, 'naît : 9 s'], [471, 'naît : 1 s']]) { const q = pageDe(vue({ tic, seconds: [elle()] })); assert.deepEqual(ecrits(q), dit === null ? [] : [dit], `tic ${tic}`); }
});
test('204, réunion : son compte s\'écrit à côté : la pastille reste sur sa place, aux trois tailles', () => {
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ tic: 400, seconds: [elle()] }), { l, h }), [o] = signe(q, 'part'); assert.equal(net(o.texte), 'naît : 8 s', `${l}`); const x = o.x + (o.dx >= 0 ? -1 : 1) * (o.l / 2 - o.large); assert.ok(Math.abs(x - o.ax) < 0.5 && Math.abs(o.y - o.ay) < 0.5, `${l}`); }
});
test('204, réunion : ta part, un rond jaune ; le même cœur creux, le même anneau, le même compte', () => {
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ tic: 420, gris: [], corps: [...CORPS, ...MIENNE], seconds: [moi()] }), { l, h }), [o] = signe(q, 'part'); assert.deepEqual([o.nom, o.couleur, o.azur, net(o.texte), o.wx, o.wy], ['creux', OR, false, 'naît : 6 s', 38, 30], `${l}`); assert.ok(Math.abs(o.part - 1 / 3) < 1e-9); }
});
test('204-1, réunion : cinq parts dans leurs dix dernières secondes : cinq anneaux, trois comptes', () => {
  const lieux = [[20, 20], [82, 32], [20, 80], [50, 84], [84, 84]], gris = lieux.flatMap(([x, y]) => bloc(x - 2, y - 2, 6, 6)), q = pageDe(vue({ tic: 420, gris, seconds: lieux.map(([x, y], k) => elle({ x, y, tic: 500 - 10 * k })) }));
  assert.equal(signe(q, 'part').length, 5); assert.equal(ecrits(q).length, TEXTES_MAX); assert.deepEqual(ecrits(q), ['naît : 4 s', 'naît : 5 s', 'naît : 6 s'], 'les trois plus pressés');
});
test('206 b, 3, réunion : trois signes au plus près du contact ; la part d\'Azur passe après ce que font tes bras et sa Morsure', () => {
  const contacts = [[66, 52, 1], [67, 52, 2]], gris = bloc(70, 50, 4, 4), q = pageDe(vue({ gris, contacts, vivres: [69, 54, 60, 32, 0, 0], seconds: [elle({ x: 71, y: 51 })], j2: { ...codeAzur(CORPS.length, AZUR.length + 16), contact: (x, y) => contacts.find(c => c[0] === x && c[1] === y)?.[2] ?? 0, intentionsAutres: [[2, F.GENRES_INTENTION.coupeEtrangere, 64, 52, 1, 350], [2, F.GENRES_INTENTION.morsure, 66, 54, 1, 330]] } }));
  const T = q.signes.pose.filter(o => o.genre !== 'combat' && o.proche).map(o => o.genre); assert.ok(T.length <= 3, T.join()); assert.deepEqual(T.slice(0, 2), ['coupeAzur', 'morsureAzur']);
  // ton bras arrêté tout contre elle : les deux se lisent. (Décision 241 a ; forme d'avant : sa pastille à lui gardait sa place, et elle se rangeait) Elle porte un compte : elle se pose d'abord, et son mot à lui passe de l'autre côté de son épingle
  const bras = m => { m.services.push({ numero: 1, rang: 1, x0: 79, y0: 34, x1: 82, y1: 34, etat: 'plein', dabord: false, texte: null, nu: null, use: null, dans: null, type: F.TYPES_EPINGLE.gisement, garde: null, mot: null, mots: null, motsNus: null, route: false }); m.causes.push(retenu(1, 'mur')); };
  const a = { epingles: [{ numero: 1, x: 82, y: 34, t0: 100 }] }, seul = signe(pageDe(vue({ ...a, gris: [] }), { modele: bras }), 'bras')[0], tous = pageDe(vue({ ...a, seconds: [elle()] }), { modele: bras }), [b] = signe(tous, 'bras'), [o] = signe(tous, 'part');
  assert.equal(b.y, seul.y); assert.ok(b.x < seul.x); assert.equal(b.texte, seul.texte); assert.ok(Math.abs(b.x - o.x) >= (b.l + o.l) / 2 || Math.abs(b.y - o.y) >= (b.h + o.h) / 2, 'ils ne se couvrent pas'); assert.deepEqual(tous.signes.pose.map(o => o.genre).filter(g => g === 'bras' || g === 'part'), ['part', 'bras']);
});
test('204, réunion : ses trois fins, trois secondes : recousue, l\'anneau se referme ; perdue, le cœur est barré ; née, c\'est un autre signe', () => {
  const avant = [vue({ seconds: [elle()] })], fin = (o, tic = 350) => pageDe(vue({ tic, ...o }), { avant }), un = q => { const [o] = signe(q, 'part'); return o === undefined ? null : [o.nom, o.part, o.texte]; };
  assert.deepEqual(un(fin({ gris: [], vives: PART })), ['creux', 1, null]); assert.deepEqual(un(fin({ gris: PART.slice(0, 12) })), ['creuxBarre', -1, null]); assert.deepEqual(un(fin({ seconds: [elle({ etat: E.sansFlocon })] })), ['creuxBarre', -1, null]);
  const nee = fin({ gris: [], vives: PART, seconds: [elle({ etat: E.ne, tic: 0 })] }, 481); assert.equal(un(nee), null); assert.equal(signe(nee, 'secondAzur').length, 1);
  // trois secondes, puis plus rien
  for (const [t, n] of [[DUREE_FIN, 1], [DUREE_FIN + 1, 0]]) { const q = pageDe(vue({ tic: 350 + t, gris: [], vives: PART }), { avant: [...avant, vue({ tic: 350, gris: [], vives: PART })] }); assert.equal(signe(q, 'part').length, n, `${t} tics`); }
});
test('204, réunion : un second cœur d\'Azur, le losange au cœur plein de tout cœur d\'elle que tu vois (232 d), sans anneau ; au toucher, lequel ; son vrai cœur mort, il compte', () => {
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ gris: [], vives: PART, seconds: [elle({ etat: E.ne, tic: 0 })] }), { l, h }), [o] = signe(q, 'secondAzur'); assert.deepEqual([o.nom, o.couleur, o.azur, o.part, o.texte, o.wx, o.wy], ['coeur', BLEU, true, -1, null, 82, 32], `${l} ; (décision 232 d) forme d'avant : un cœur creux`); assert.equal(sous(q, o), 'Second cœur d\'Azur : il ne nourrit que cette part. Le presser ne met pas Azur à ta merci.'); }
  const q = pageDe(vue({ gris: [], vives: PART, seconds: [elle({ etat: E.compte, tic: 0 })] })), [o] = signe(q, 'secondAzur'); assert.equal(o.nom, 'coeur'); assert.match(sous(q, o), /^Cœur d'Azur\./); assert.deepEqual(q.s.ressenti.nes, [], 'une seule marque, pas de disque dessous');
  // né hors de ta vue, là où le compte finissait : le même signe, et rien ne dit qu'il est recousu
  const cache = pageDe(vue({ tic: 480, gris: [], vives: PART }), { avant: [vue({ seconds: [elle({ entiere: 0, n: 9 })] })] }); assert.deepEqual([signe(cache, 'part').length, signe(cache, 'secondAzur').length], [0, 1]);
});
test('204, réunion : ton second cœur est le même cœur creux, dans un rond jaune ; son mot à la souris ; il n\'écrit plus son nom', () => {
  const second = { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true };
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue({ gris: [], corps: [...CORPS, ...MIENNE], coeurs: [COEUR, second], evenements: [{ type: 'coeurProvisoire', a1: 1, a2: 30 * 104 + 38, a3: 1 }] }), { l, h }), [o] = signe(q, 'secondCoeur');
    assert.deepEqual([o.nom, o.couleur, o.azur, o.part, o.texte, o.wx, o.wy], ['creux', OR, false, -1, null, 38, 30], `${l}`); assert.equal(sous(q, o), 'Ton second cœur : cette part de ton corps est coupée, et vit seule. Touche-la pour la recoudre.'); assert.deepEqual(q.s.ressenti.etiquettes, []);
  }
  assert.deepEqual(signe(pageDe(vue({})), 'secondCoeur'), []);
});
test('204-4, réunion : à la souris, une part dit ce qui l\'attend et quoi faire, puis comment elle a fini', () => {
  const dit = (o, avant = []) => { const q = pageDe(vue(o), { avant: avant.map(vue) }), [s] = signe(q, 'part'); return sous(q, s); }, UN = [{ seconds: [elle()] }];
  assert.equal(dit({ tic: 360, seconds: [elle()] }), 'Un second cœur d\'Azur naît ici dans 12 s : 36 cellules, il en faut 15. Amène ton corps contre cette part : tant qu\'il la touche, aucun n\'y naît.');
  assert.equal(dit({ tic: 360, seconds: [elle({ entiere: 0, n: 9 })] }), 'Un second cœur d\'Azur naît ici dans 12 s. Amène ton corps contre cette part : tant qu\'il la touche, aucun n\'y naît.', 'vue en partie, le nombre n\'est pas le sien');
  assert.equal(dit({ tic: 360, gris: [], corps: [...CORPS, ...MIENNE], seconds: [moi()] }), 'Cette part de ton corps est coupée : un second cœur y naît dans 12 s. Touche-la pour la recoudre.');
  assert.equal(dit({ tic: 350, gris: [], vives: PART }, UN), 'Cette part d\'Azur est recousue : pas de second cœur.');
  assert.equal(dit({ tic: 350, gris: PART.slice(0, 12) }, UN), 'Moins de 15 cellules ici : pas de second cœur d\'Azur.'); assert.equal(dit({ tic: 350, seconds: [elle({ etat: E.sansFlocon })] }, UN), 'Aucun flocon ici : pas de second cœur d\'Azur.');
  assert.equal(dit({ tic: 350, seconds: [elle({ etat: E.plein })] }, UN), 'Quatre cœurs battent déjà : pas de second cœur ici.');
  const ELLE = { gris: [], corps: [...CORPS, ...MIENNE] }; assert.equal(dit({ ...ELLE, tic: 350, corps: [...CORPS, ...MIENNE, ...segment(47, 30, 52, 50)] }, [{ ...ELLE, seconds: [moi()] }]), 'Ta part est recousue.'); assert.equal(dit({ ...ELLE, tic: 350 }, [{ ...ELLE, seconds: [moi()] }]), 'Moins de 15 cellules ici : pas de second cœur.');
  // (210-3) tu la touches : son attente recommence, et rien ne court
  const contre = segment(66, 45, 79, 32), touche = { corps: [...CORPS, ...segment(66, 46, 66, 48), ...contre], seconds: [elle({ tic: 480 })] }; assert.equal(dit(touche), 'Part d\'Azur coupée de son cœur. Tant que tu la touches, aucun second cœur n\'y naît.');
  for (const t of [dit({ tic: 360, seconds: [elle()] }), dit(touche), dit({ tic: 350, gris: [], vives: PART }, UN)]) conforme(t);
});
test('206 f, réunion : la part garde son signe quand la place où le cœur naîtrait bouge ; une autre part en a un autre ; la promesse revenue, c\'est le même', () => {
  const signes = creerSignes(), cle = L => { const q = pageDe(vue(L.at(-1)), { signes, avant: L.slice(0, -1).map(vue) }); return signe(q, 'part').map(o => o.cle); };
  const A = { seconds: [elle()] }, B = { tic: 310, seconds: [elle({ x: 84, y: 33 })] }, [a] = cle([A]); assert.deepEqual(cle([A, B]), [a]);
  const autre = bloc(20, 78, 6, 6), D = { tic: 320, gris: [...PART, ...autre], seconds: [elle(), elle({ x: 22, y: 80, tic: 500 })] }, deux = cle([A, D]); assert.equal(deux.length, 2); assert.equal(deux[0], a); assert.notEqual(deux[1], a);
  assert.deepEqual(cle([A, { tic: 330, seconds: [elle({ etat: E.sansFlocon })] }, { tic: 340, seconds: [elle()] }]), [a]);
});
test('219 d : un reste d\'Azur sans promesse n\'a plus de marque : son gris se voit, son mot est à la souris', () => {
  for (const [l, h] of TAILLES) { const q = pageDe(vue({}), { l, h }); assert.deepEqual([signe(q, 'reste'), q.s.ressenti.restes, q.signes.pose.length], [[], [], 0], `${l}`); assert.equal(net(q.au(82, 32)), 'Reste d\'Azur : coupé de son cœur.'); }
  assert.equal(DESSINS.brise, undefined, 'plus de cœur brisé'); assert.ok(!SIGNES_DITS.includes('reste'));
});
test('203-1 et 204-4, réunion : une cellule grise dit aussi la promesse que la règle lui fait, celle de sa feuille ; sans promesse, sa phrase seule', () => {
  for (const [l, h] of TAILLES) {
    const q = pageDe(vue({ tic: 360, seconds: [elle()] }), { l, h }), [o] = signe(q, 'part'), loin = PART.filter(([x, y]) => { const p = versEcran(q.camera, x + 0.5, y + 0.5); return Math.abs(p.x - o.x) > o.l / 2 || Math.abs(p.y - o.y) > o.h / 2; }); if (l === 390) { assert.equal(loin.length, 0, 'au portrait, son signe couvre toute la part'); continue; } assert.ok(loin.length > 0, `${l}`);
    for (const c of loin) assert.equal(net(q.au(...c)), 'Reste d\'Azur : coupé de son cœur. Un second cœur d\'Azur naît dans 12 s là où l\'anneau se vide : 36 cellules, il en faut 15.', `${l}, ${c}`);
    const [c] = loin; assert.equal(net(pageDe(vue({ tic: 360 }), { l, h }).au(...c)), 'Reste d\'Azur : coupé de son cœur.');
  }
});
test('204-4, réunion : l\'anneau de son cœur pressé dit où il en est à la souris ; son signe se tient hors de cet anneau', () => {
  const P = (o, avant = []) => { const q = pageDe(vue({ gris: [], vivres: [84, 60, 300, 1, 0, 0], ...o }), { avant: avant.map(a => vue({ gris: [], vivres: [84, 60, 300, 1, 0, 0], ...a })) }); return { q, dit: net(q.au(84, 60)) }; };
  assert.equal(P({ voies: [3, 6, 40, 0], presse: [84, 60, 3, 17, 16, 1] }).dit, 'Cœur d\'Azur pressé : 3/6. À 6, il est à ta merci.'); assert.equal(P({ voies: [0, 6, 40, 0], presse: [84, 60, 3, 12, 16, 0] }).dit, 'Cœur d\'Azur : ta force 12, sa tenue 16. Pour le presser, il faut plus de force que sa tenue.');
  assert.equal(P({ tic: 320, voies: [3, 6, 40, F.VO_REDESCEND], presse: [84, 60, 3, 12, 16, 0] }, [{ tic: 310, voies: [4, 6, 40, 0], presse: [84, 60, 3, 17, 16, 1] }]).dit, 'Cœur d\'Azur : 3/6. Il redescend : ta force 12, sa tenue 16.');
  assert.equal(P({ voies: [6, 6, 40, 0], presse: [84, 60, 3, 17, 16, 1] }).dit, 'Cœur d\'Azur à ta merci.'); assert.match(P({ voies: [0, 6, 40, 0] }).dit, /^Cœur d'Azur\. Humeur/);
  for (const [l, h] of TAILLES) { const q = pageDe(vue({ gris: [], vivres: [84, 60, 300, 1, 0, 0], voies: [3, 6, 40, 0], presse: [84, 60, 3, 17, 16, 1] }), { l, h }), p = q.s.ressenti.pression, [o] = signe(q, 'coeurAzur'); assert.ok(p !== null && o, `${l}`); assert.ok(Math.abs(o.x - p.x) - o.demi >= p.tour || Math.abs(o.y - p.y) - o.demi >= p.tour, `${l} : ${JSON.stringify([o.x - p.x, o.y - p.y, o.demi, p.tour])}`); assert.ok(Math.abs(o.x - p.x) < 0.5 && p.y - o.y - o.demi - p.tour < 8, `${l} : juste au-dessus de l'anneau, comme au-dessus du cœur`); }
});
test('204, réunion : ce que la carte n\'écrit plus se dit au carnet : la fin d\'une part que tu as tranchée ou de la tienne, le compte qui retombe ; une fois', () => {
  const lignes = L => { const q = pageDe(vue(L.at(-1)), { avant: L.slice(0, -1).map(vue) }); const L1 = q.annonces.map(a => net(a.texte)); L1.forEach(conforme); return L1; }, A = { seconds: [elle()] };
  assert.deepEqual(lignes([A]), [], 'le signe le montre'); assert.deepEqual(lignes([A, { tic: 350, gris: PART.slice(0, 12) }]), ['La part que tu as coupée a moins de 15 cellules : pas de second cœur d\'Azur.']); assert.deepEqual(lignes([A, { tic: 350, seconds: [elle({ etat: E.sansFlocon })] }]), ['La part que tu as coupée n\'a plus de flocon : pas de second cœur d\'Azur.']);
  const NE = { gris: [], vives: PART, seconds: [elle({ etat: E.ne, tic: 0 })] }; assert.deepEqual(lignes([A, { tic: 481, ...NE }]), ['Un second cœur d\'Azur bat dans la part que tu as coupée : il ne nourrit qu\'elle.']); assert.deepEqual(lignes([A, { tic: 481, ...NE }, { tic: 482, ...NE }]), [], 'une fois');
  assert.deepEqual(lignes([A, { tic: 481, ...NE, seconds: [elle({ etat: E.compte, tic: 0 })] }]), [], 'son vrai cœur mort, celui-ci n\'est plus un second cœur');
  const USEE = { seconds: [elle({ coupee: 0 })] }; assert.deepEqual(lignes([USEE, { tic: 350, gris: PART.slice(0, 12) }]), [], 'usée au contact : son signe suffit');
  const M = { gris: [], corps: [...CORPS, ...MIENNE] }; assert.deepEqual(lignes([{ ...M, seconds: [moi()] }, { ...M, tic: 350, corps: [...M.corps, ...segment(47, 30, 52, 50)] }]), ['Ta part coupée est recousue.']); assert.deepEqual(lignes([{ ...M, seconds: [moi()] }, { ...M, tic: 350 }]), ['Ta part coupée a moins de 15 cellules : pas de second cœur.']); assert.deepEqual(lignes([{ ...M, seconds: [moi()] }, { ...M, tic: 350, seconds: [moi({ etat: E.sansFlocon })] }]), ['Ta part coupée n\'a plus de flocon : pas de second cœur.']);
  // son cœur pressé : la cause de la chute, une fois par chute
  const C = (tic, compte, o = {}) => ({ tic, gris: [], vivres: [84, 60, 300, 1, 0, 0], voies: [compte, 6, 40, o.baisse ? F.VO_REDESCEND : 0], presse: o.presse ?? [84, 60, 3, 17, 16, 1] }), faible = { baisse: true, presse: [84, 60, 3, 12, 16, 0] };
  assert.deepEqual(lignes([C(300, 3), C(310, 4), C(320, 3, faible)]), ['Le compte du cœur d\'Azur redescend : ta force 12, sa tenue 16.']); assert.deepEqual(lignes([C(300, 3), C(310, 4), C(320, 3, faible), C(330, 2, faible)]), [], 'la même chute');
  assert.deepEqual(lignes([C(300, 0, { presse: [84, 60, 3, 17, 16, 1] }), C(310, 1), C(320, 0, faible)]), ['Le compte du cœur d\'Azur est retombé à 0 : ta force 12, sa tenue 16.']);
  // il remonte : la ligne ne tient plus ; il retombe aussitôt : elle ne se redit pas
  const tenir = L => pageDe(vue(L.at(-1)), { avant: L.slice(0, -1).map(vue) }), chute = [C(300, 3), C(310, 4), C(320, 3, faible)], r = creerRessenti(); for (const v of chute) r.trame(vue(v)); const [a] = r.annonces().slice(-1); assert.equal(a.cle, 'presse'); assert.equal(a.tient(), true); r.trame(vue(C(330, 4))); assert.equal(a.tient(), false);
  assert.deepEqual(tenir([...chute, C(330, 4), C(340, 3, faible)]).annonces, []);
});
test('163 c et 204, réunion : le toucher ouvre la feuille de ce qu\'un signe nomme ; ce que les signes disent, la carte ne l\'écrit pas', () => {
  assert.deepEqual([SUJETS.secondAzur, SUJETS.secondCoeur], ['rivale', 'coeur']); for (const g of ['second', 'reste']) assert.ok(MUETS.has(g), g); for (const n of ['creux', 'creuxBarre']) assert.equal(typeof DESSINS[n], 'function', n);
  const page = v => doigt(v, { page: { signes: creerSignes() } }).ecrits.map(o => net(o.texte)); assert.deepEqual(page(vue({ seconds: [elle()] })).filter(t => /second|Second/.test(t)), []); assert.deepEqual(page(vue({ tic: 400, seconds: [elle()] })).filter(t => /naît/.test(t)), ['naît : 8 s'], 'une fois, et non deux');
});
test('206 b, 5, réunion : chacun a sa première fois : la part, ton second cœur, le sien, son cœur que tu presses', () => {
  const quoi = o => { const q = pageDe(vue(o)); return SIGNES_DITS.filter((_, k) => q.signes.premiers[k] !== null).map(cle => [cle, net(q.signes.phraseDuSigne(q.signes.premiers[rang(cle)]))]); };
  assert.deepEqual(quoi({ seconds: [elle()] }).map(c => c[0]), ['nait']); assert.match(quoi({ seconds: [elle()] })[0][1], /^Un second cœur d'Azur naît ici dans 18 s/);
  const finie = pageDe(vue({ tic: 350, gris: PART.slice(0, 12) }), { avant: [vue({ seconds: [elle()] })] }); assert.equal(signe(finie, 'part').length, 1); assert.equal(finie.signes.premiers[rang('nait')], null, 'elle a fini : plus rien n\'y naît');
  assert.deepEqual(quoi({ gris: [], vives: PART, seconds: [elle({ etat: E.ne, tic: 0 })] }).map(c => c[0]), ['secondAzur']);
  assert.deepEqual(quoi({ gris: [], corps: [...CORPS, ...MIENNE], coeurs: [COEUR, { x: 38, y: 30, tresor: [3, 0, 0], plafond: [40, 0, 0], provisoire: true }] }).map(c => c[0]), ['second']);
  const presse = quoi({ gris: [], vivres: [84, 60, 300, 1, 0, 0], voies: [3, 6, 40, 0], presse: [84, 60, 3, 17, 16, 1] }); assert.deepEqual(presse.map(c => c[0]), ['coeurAzur', 'presse']); assert.equal(presse[1][1], 'Cœur d\'Azur pressé : 3/6. À 6, il est à ta merci.');
  assert.deepEqual(quoi({ gris: [], vivres: [84, 60, 300, 1, 0, 0], voies: [0, 6, 40, 0] }).map(c => c[0]), ['coeurAzur'], 'pas pressé : pas d\'anneau');
});
