// Lot T2b-27 (docs/v2/s1/lot-t2b-20.md, § 18 ; décision 272 du cahier du J3, § 0.154) : un flocon que ton corps tient déjà n'attire plus l'Appel.
// - un doigt posé sur une case libre, à côté de lui : l'Appel part de cette case. Forme d'avant : il partait vers le flocon, et la règle le refusait, « Ton corps y est déjà ».
// - la même chose pour le glisser, la Route, [D'abord], [Appel ici] et l'aperçu. [Tenir] garde sa cible : un flocon tenu est justement la sienne.
// - sur le flocon même, ses cases, la réponse d'avant. Un flocon libre, vide ou tenu par une rivale attire comme avant ; touché en partie, il attire vers la case que ton corps n'a pas.
// - (décision 274 c) aucun [Appel ici] ni [Appel au flocon] offert en clair que la règle refuserait à cet instant ; ni l'[Appel] d'une colonie, qui va à sa case libre la plus proche de son centre.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b27.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cibleAppel } from '../src/interface/selection.js';
import { corpsTient, gisementDe, retenueDe } from '../src/interface/vue-ecran.js';
import { texteRefus, causeBouton } from '../src/interface/textes/ressenti.js';
import { pointVise, versEcran } from '../src/interface/camera.js';
import { modeleHud, disposition, creerHud } from '../src/interface/hud.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerDocument } from './aides/dom.mjs';
import * as F from '../src/interface/lecteur-trame.js';
import { banc as bancNu, resume, TOUT } from './aides/ordres-s2c1.mjs';
import { segment, goutte } from './aides/eveil-trame.mjs';
import { partieLieu, SIX_LIEUX } from './aides/partie-lieu.mjs';

const TAILLES = [[1400, 966, 'souris'], [823, 707, 'souris'], [390, 844, 'doigt'], [360, 740, 'doigt'], [412, 915, 'doigt']], DOIGTS = TAILLES.slice(2), DEJA = 35;
const R = F.RAISONS; assert.equal(R.dejaLa, DEJA);
// ton cœur (52, 52), un bras vers l'est, et le flocon (70, 52), de rayon 2 : treize cases. Ton corps en a neuf, ses trois rangs du haut
const BRAS = segment(55, 52, 67, 52), HAUT = [[70, 50], ...segment(69, 51, 71, 51), ...segment(68, 52, 72, 52)], BAS = [...segment(69, 53, 71, 53), [70, 54]];
const flocon = (plus = {}) => ({ numero: 1, x: 70, y: 52, reste: 200, resteInitial: 200, rayon: 2, ...plus });
const scene = (sien = HAUT, plus = {}) => ({ corps: [...goutte(52, 52), ...BRAS, ...sien], etrangers: [], epingles: [], gisements: [flocon({ tenu: sien.length >= 8 ? 1 : 0 })], taches: [], structures: [], jetons: { libres: 2 }, ...plus });
const banc = ([largeur, hauteur, genre], monde = scene(), notions = TOUT, o = {}) => bancNu({ largeur, hauteur, genre, notions, monde, ...o });
const sous = (vue, camera, q, aimant) => { const e = versEcran(camera, q[0], q[1]), w = pointVise(camera, e.x, e.y); return cibleAppel(vue, w.x, w.y, camera.echelle, aimant, w); }, aimantDe = t => (t[2] === 'doigt' ? 14 : 3);
/** Ce que vise un Appel au milieu de la case (x, y), ou au point donné. */
const vise = (b, q, aimant) => sous(b.vue, b.camera, q.map(v => (Number.isInteger(v) ? v + 0.5 : v)), aimant);
const ETENDUE = ([x, y]) => ({ x, y, typeAppel: 'etendue' }), A_COTE = [70, 55];   // la case libre juste sous lui

test('T2b-27 : à côté d\'un flocon que tu tiens, l\'Appel vise la case touchée ; libre, vide, tenu par une rivale ou touché en partie, le flocon attire comme avant', () => {
  for (const t of TAILLES) {
    const a = aimantDe(t), c = A_COTE, p = t[2] === 'doigt' ? c : [70.5, 55.15], de = (sien, plus) => vise(banc(t, scene(sien, plus)), p, a), m = `${t[0]}, ${t[2]}`;
    if (t[2] === 'doigt') for (const loin of [[70, 55], [70, 56], [68, 54], [73, 53]]) assert.deepEqual(vise(banc(t), loin, a), ETENDUE(loin), `${m} : tenu, ${loin}`); else assert.deepEqual(de(HAUT), ETENDUE(c), m);
    assert.deepEqual(de(HAUT.slice(0, 8)), ETENDUE(c), `${m} : huit cases, il est tenu`);
    for (const [quoi, sien, plus] of [['libre', [], {}], ['sept cases', HAUT.slice(0, 7), {}], ['vide', [], { gisements: [flocon({ reste: 0 })] }], ['à une rivale', [], { etrangers: HAUT.map(q => [...q, 2]) }]]) { const v = de(sien, plus); assert.equal(v.typeAppel, 'gisement', `${m} : ${quoi}`); assert.deepEqual([v.x, v.y], [70, 54], `${m} : ${quoi}`); }
    // vide et tenu, la règle y refuse aussi : il n'attire plus
    assert.deepEqual(de(HAUT, { gisements: [flocon({ reste: 0, tenu: 0 })] }), ETENDUE(c), `${m} : vide et tenu`);
  }
});

test('T2b-27 : un petit flocon est tenu quand ton corps a toutes ses cases ; touché en partie, il attire vers une case que ton corps n\'a pas', () => {
  const AU_BORD = [68, 52], croix = [[70, 52], [69, 52], [71, 52], [70, 51], [70, 53]], petit = { gisements: [flocon({ rayon: 1 })] };
  for (const t of DOIGTS) {
    assert.deepEqual(vise(banc(t, scene([AU_BORD, ...croix], petit)), [70, 55], 14), ETENDUE([70, 55]), `${t[0]} : ses cinq cases`);
    // quatre sur cinq, et la plus proche du doigt est à toi : la case libre du flocon, au plus près. Forme d'avant : ta case
    const v = vise(banc(t, scene([AU_BORD, ...croix.filter(([x]) => x !== 71)], petit)), [70, 55], 14); assert.deepEqual(v, { x: 71, y: 52, typeAppel: 'gisement' }, `${t[0]} : quatre sur cinq`);
  }
});

test('T2b-27 : sur le flocon même, ses cases, la réponse d\'avant ; sur le bord du cercle dessiné, hors de ses cases, l\'Appel part de la case', () => {
  for (const t of TAILLES) {
    const a = aimantDe(t), b = banc(t), m = `${t[0]}`;
    for (const c of [[70, 52], [70, 54], [71, 53]]) assert.deepEqual(vise(b, c, a), { x: c[0], y: c[1], typeAppel: 'gisement' }, `${m} : ${c}`);
    assert.deepEqual(vise(b, [72, 53], a), ETENDUE([72, 53]), `${m} : le bord`); assert.equal(vise(banc(t, scene([])), [72, 53], a).typeAppel, 'gisement', `${m} : le bord d'un flocon libre`);
  }
});

test('T2b-27 : une part détachée de ton corps ne tient pas le flocon : il attire encore, comme avant, pour recoudre', () => {
  // le bras est coupé à (60..64, 52) ; ce qui reste sur le flocon n'est plus relié à ton cœur
  const coupe = { ...scene(), corps: [...goutte(52, 52), ...segment(55, 52, 59, 52), ...segment(65, 52, 67, 52), ...HAUT], delie: { n: 1, x: 66 } };
  for (const t of DOIGTS) { const b = banc(t, coupe); assert.equal(corpsTient(b.vue, 0), false, `${t[0]}`); assert.equal(vise(b, A_COTE, 14).typeAppel, 'gisement', `${t[0]}`); assert.equal(corpsTient(banc(t).vue, 0), true); }
  // une part qui vit de son cœur provisoire ne le tient pas non plus : la règle ne compte que tes vrais cœurs
  const provisoire = { ...coupe, coeurs: [{ x: 52, y: 52 }, { x: 70, y: 52, repu: F.REPU_PROVISOIRE }], delie: { n: 0, x: 0 } }; for (const t of DOIGTS) assert.equal(corpsTient(banc(t, provisoire).vue, 0), false, `${t[0]} : provisoire`);
});

test('T2b-27 : le toucher, le glisser, [D\'abord] et la Route partent de la case visée ; l\'aperçu montre le même endroit ; [Tenir] garde le flocon tenu', () => {
  const C = A_COTE, APPEL = { type: 'appeler', x: C[0], y: C[1], typeAppel: 'etendue' };
  for (const notions of [null, TOUT]) for (const t of DOIGTS) { const m = `${notions === null ? 'Éveil' : 'ailleurs'}, ${t[0]}`;
    const b = banc(t, scene(), notions); b.clic(C); assert.deepEqual([b.soumis, resume(b)], [[APPEL], 'repos'], `${m} : le toucher`);
    const g = banc(t, scene(), notions); g.glisser([57, 52], C); assert.deepEqual(g.soumis, [APPEL], `${m} : le glisser`);
    const l = banc(t, scene([]), notions); l.clic(C); assert.deepEqual(l.soumis, [{ type: 'appeler', x: 70, y: 54, typeAppel: 'gisement' }], `${m} : un flocon libre`);
  }
  for (const t of DOIGTS) { const m = `${t[0]}`;
    const d = banc(t, scene(HAUT, { epingles: [{ numero: 3, x: 40, y: 40, t0: 100 }] })); assert.ok(d.ordre('dabord')); d.clic(C); assert.deepEqual([d.soumis[0].x, d.soumis[0].y, d.soumis[0].typeAppel], [...C, 'etendue'], `${m} : [D'abord]`);
    const r = banc(t); assert.ok(r.ordre('route')); r.clic([60, 60]).clic(C); assert.deepEqual(r.etat().jalons.map(j => [j[0], j[1]]), [[60, 60], C], `${m} : la Route`);
    const v = banc(t); assert.ok(v.ordre('tenir')); v.clic(C); assert.equal(v.soumis.length, 1, `${m} : [Tenir]`); assert.equal(v.soumis[0].ordre, 'tenir', m); assert.equal(gisementDe(v.vue, v.soumis[0].y * v.vue.W + v.soumis[0].x), 0, `${m} : [Tenir] vise le flocon`); assert.equal(v.soumis[0].typeAppel, 'gisement', m);
  }
  // l'aperçu, à la souris, au bord de la case : trois pixels au-dessous du flocon
  for (const t of TAILLES.slice(0, 2)) for (const nom of ['route', 'dabord']) for (const [sien, y] of [[HAUT, 55], [[], 54]]) { const b = banc(t, scene(sien, { epingles: [{ numero: 3, x: 40, y: 40, t0: 100 }] })); b.ordre(nom); b.survol([70.5, 55.15]); assert.deepEqual([b.etat().visee.x, b.etat().visee.y], [70, y], `${t[0]} : l'aperçu, ${nom}, ${sien.length} cases`); }
});

test('T2b-27 : [Appel ici] à côté d\'une forme, près d\'un flocon tenu : il dit [Appel ici], la goutte est sous le doigt, et l\'Appel part de là', () => {
  const ARTERE = { numero: 7, t: 'tronc', x: 64, y: 52, cellules: segment(60, 52, 68, 52) };
  for (const notions of [null, TOUT]) for (const t of DOIGTS) {
    const lire = sien => { const b = banc(t, scene(sien, { structures: [ARTERE] }), notions); b.clic([67, 53]); const f = modeleHud({ vue: b.vue, etat: b.etat(), camera: b.camera, disposition: disposition(t[0], t[1], notions === null ? { j2: false } : { j2: true, u1: true }), ...(notions === null ? null : { notions }) }).feuille; return [b, f]; };
    const [b, f] = lire(HAUT), m = `${notions === null ? 'Éveil' : 'ailleurs'}, ${t[0]}`; assert.equal(resume(b), 'feuille structure', m); assert.deepEqual([f.decisions[0].nom, b.etat().feuille.sol.cible], ['appel', ETENDUE([67, 53])], m); assert.ok(b.ctl.bouton('appel'), m); assert.deepEqual(b.soumis, [{ type: 'appeler', x: 67, y: 53, typeAppel: 'etendue' }], m);
    const [l, g] = lire([]); assert.equal(g.decisions[0].nom, 'appelFlocon', `${m} : libre`); assert.ok(l.ctl.bouton('appelFlocon')); assert.equal(l.soumis[0].typeAppel, 'gisement');
  }
});

// ---- la vraie règle, dans les six lieux : ce que l'écran compte est ce qu'elle refuse, et aucun Appel visé à côté d'un flocon n'est refusé « ton corps y est déjà »
for (const nom of SIX_LIEUX) test(`T2b-27, ${nom} : l'écran sait quel flocon ton corps tient, comme la règle ; à côté, sur une case libre, aucun Appel n'est refusé « ton corps y est déjà » ; aucun bouton offert en clair n'est refusé`, () => {
  let tenus = 0, visees = 0, boutons = 0; const b = partieLieu(nom), relatif = b.L.service === 'relatif';
  for (const tics of nom === 'eveil' ? [500, 200, 200, 100] : [700, 500, 600, 600]) {
    b.jouer(tics); const { vue } = b, W = vue.W, cases = {}; for (let i = 0; i < vue.N; i++) { const r = gisementDe(vue, i); if (r >= 0) (cases[r] ??= []).push(i); }
    for (const [r, l] of Object.entries(cases)) { const libre = l.find(i => vue.proprio[i] === F.PROPRIO_LIBRE), i = libre ?? l.find(j => vue.proprio[j] === F.JOUEUR); if (i === undefined) continue;
      const non = b.juger({ type: 'appeler', x: i % W, y: Math.floor(i / W), typeAppel: 'gisement' }), tient = corpsTient(vue, +r); if (tient) tenus++;
      if (relatif && (non === null || non.raison === DEJA || non.raison === R.aucunJeton)) assert.equal(non?.raison === DEJA, tient, `${nom}, tic ${vue.tic}, flocon ${r} : ${non?.raison}`); }
    for (const t of DOIGTS) {
      const { camera } = b.main(t), e = camera.echelle, P = Math.ceil(14 / e); let k = 0;
      for (const [r, l] of Object.entries(cases)) { if (!l.some(i => vue.proprio[i] === F.JOUEUR)) continue; const vues = new Set();
        for (const i of l) for (let v = -P; v <= P; v++) for (let u = -P; u <= P; u++) { const x = i % W + u, y = Math.floor(i / W) + v, j = y * W + x; if (x < 1 || y < 1 || x >= W - 1 || y >= vue.H - 1 || vues.has(j)) continue; vues.add(j); if (vue.proprio[j] !== F.PROPRIO_LIBRE || gisementDe(vue, j) >= 0) continue;
          const c = sous(vue, camera, [x + 0.5, y + 0.5], 14), m = `${nom}, tic ${vue.tic}, ${t[0]}, ${x}, ${y}, flocon ${r}`; if (corpsTient(vue, +r) && c.typeAppel === 'gisement') assert.notEqual(gisementDe(vue, c.y * W + c.x), +r, m);
          if (++k % 9 !== 0) continue; visees++; assert.notEqual(b.juger({ type: 'appeler', ...c })?.raison, DEJA, m);
          if (k % 27 !== 0) continue; const a = b.main(t); a.toucher([x, y]); if (a.ctl.etat().loupe || !a.ctl.etat().feuille) continue; const d = [...(a.feuille().decisions ?? []), a.feuille().appel].find(q => q && /^appel(Flocon)?$/.test(q.nom) && !q.inactif); if (!d) continue;
          const avant = a.soumis.length; a.ctl.bouton(d.nom); if (a.soumis.length === avant) continue; boutons++; assert.equal(b.juger(a.soumis.at(-1)), null, `${m} : [${d.texte}] offert, et refusé`); } }
    }
  }
  assert.ok(tenus >= 3 && visees >= 100, `${nom} : ${tenus} flocons tenus, ${visees} visées, ${boutons} boutons`); assert.ok(boutons >= 3, `${nom} : ${boutons} boutons`);
});

// ---- [Appel] sur la fiche d'une colonie (82 f) : le seul bouton qui restait refusé, seize fois sur 29 388 touchers à 4 px près, tous à Carmin (docs/v2/s1/releves/t2b27-sol.jsonl)
// (T3-6) lève les épingles posées sur une colonie que ton corps ne tient pas, et laisse passer deux tics
function leverColonies(b) {
  const { vue } = b, E = vue.epingles;
  for (let e = 0; e < F.EP_LIGNES * F.EP_LARGEUR; e += F.EP_LARGEUR) { const r = E[e + F.EP_NUMERO] >= 0 ? gisementDe(vue, E[e + F.EP_Y] * vue.W + E[e + F.EP_X]) : -1; if (r >= 0 && retenueDe(vue, r) !== null && !corpsTient(vue, r)) b.soumettre({ type: 'rappeler', epingle: E[e + F.EP_NUMERO] }); }
  b.jouer(2);
}
test('T2b-27, carmin : [Appel] sur la fiche d\'une colonie va à la case libre la plus proche de son centre quand ton corps y est ; offert en clair, la règle l\'accepte', () => {
  // (T3-6, décisions 263 et 279) La moisson suit le service relatif des autres lieux : une colonie que ton corps tient refuse l'Appel sur ses cases libres aussi. Forme d'avant, au service d'avant : gris seulement sans case libre
  let aToi = 0, presses = 0, gris = 0;
  // et les colonies touchées sans être tenues sont aux tics 600, 1 550 et 2 400 : l'épingle du Scripté y est levée d'abord, sinon le doigt ouvre la sienne. Forme d'avant : graines 4464 et 4466, tics 900, 1 800 et 2 700
  for (const [graine, temps] of [[4464, [600, 300]], [4468, [600, 1800]], [4470, [1550, 350]]]) { const b = partieLieu('carmin', graine);
    for (const tics of temps) { b.jouer(tics - 2); leverColonies(b); const { vue } = b, W = vue.W;
      for (let r = 0; r < F.GI_LIGNES; r++) { const g = r * F.GI_LARGEUR, x = vue.gisements[g + F.GI_X], y = vue.gisements[g + F.GI_Y]; if (vue.gisements[g + F.GI_NUMERO] < 0 || retenueDe(vue, r) === null) continue;
        for (const t of DOIGTS) { const a = b.main(t), m = `graine ${graine}, tic ${vue.tic}, ${t[0]}, colonie ${r}`; a.ctl.ouvrir?.({ genre: 'gisement', numero: vue.gisements[g + F.GI_NUMERO] }); if (a.ctl.etat().feuille?.genre !== 'gisement') a.toucher([x, y]); if (a.ctl.etat().feuille?.genre !== 'gisement') continue;
          const f = a.feuille(), nom = f.appel.nom, centre = vue.proprio[y * W + x] === F.JOUEUR; if (centre) aToi++; const libre = Array.from({ length: vue.N }, (_, i) => i).find(i => gisementDe(vue, i) === r && vue.proprio[i] === F.PROPRIO_LIBRE);
          if (f.appel.inactif) { gris++; assert.ok(centre, m); assert.ok(libre === undefined || corpsTient(vue, r), `${m} : une case libre, ton corps ne la tient pas, et le bouton est gris`); assert.equal(b.juger({ type: 'appeler', x, y, typeAppel: 'gisement' })?.raison, DEJA, m); continue; }
          assert.ok(a.ctl.bouton(nom), m); assert.equal(a.ctl.etat().refus, null, `${m} : l'écran le refuse`); const q = a.ctl.etat().question, c = a.soumis.at(-1) ?? { type: 'appeler', x: q.x, y: q.y, typeAppel: q.typeAppel }, non = b.juger(c); presses++;
          assert.equal(gisementDe(vue, c.y * W + c.x), r, `${m} : elle`); assert.ok(non === null || (q && non.raison === R.aucunJeton), `${m} : refusé, ${non?.raison}`); if (!centre) assert.deepEqual([c.x, c.y], [x, y], `${m} : son centre, comme avant`);
          if (centre) for (let i = 0; i < vue.N; i++) if (gisementDe(vue, i) === r && vue.proprio[i] === F.PROPRIO_LIBRE) assert.ok((i % W - x) ** 2 + (Math.floor(i / W) - y) ** 2 >= (c.x - x) ** 2 + (c.y - y) ** 2, `${m} : la plus proche`);
        } } } }
  assert.ok(aToi >= 3 && presses >= 12 && gris >= 1, `${aToi} centres à toi, ${presses} pressés, ${gris} gris`);
});
test('T2b-27 : [Appel] d\'une colonie que la règle refuse est gris, sa fiche dit pourquoi avec les mots du jeu, et pressé il ne la ferme pas', () => {
  const b = partieLieu('carmin', 4464), vraie = b.juger; let r;
  for (let k = 0; k < 20 && r === undefined; k++) { b.jouer(150); leverColonies(b); const { vue } = b, E = vue.epingles, appelee = r => Array.from({ length: F.EP_LIGNES }, (_, k) => k * F.EP_LARGEUR).some(e => E[e + F.EP_NUMERO] >= 0 && gisementDe(vue, E[e + F.EP_Y] * vue.W + E[e + F.EP_X]) === r);
    r = Array.from({ length: F.GI_LIGNES }, (_, k) => k).find(k => vue.gisements[k * F.GI_LARGEUR + F.GI_NUMERO] >= 0 && retenueDe(vue, k) !== null && !appelee(k) && !corpsTient(vue, k)); }   // (T3-6) que ton corps ne tient pas : la règle de 263 refuse les autres. Forme d'avant : sans épingle, c'est tout
  assert.notEqual(r, undefined, 'une colonie sans épingle'); const { vue } = b;
  const g = r * F.GI_LARGEUR, q = [vue.gisements[g + F.GI_X], vue.gisements[g + F.GI_Y]], mots = causeBouton('Appel', texteRefus(F.COMMANDES.appeler, DEJA, null));
  for (const t of DOIGTS) {
    b.juger = () => ({ raison: DEJA, detail: null }); const a = b.main(t); a.toucher(q); const f = a.feuille(); assert.equal(f.genre, 'gisement', `${t[0]}`); assert.equal(f.appel.inactif, true, `${t[0]} : gris`); assert.ok([f.pourquoi].flat().some(l => l.includes(mots)), `${t[0]} : ${[f.pourquoi].flat().join(' / ')}`);
    a.ctl.bouton(f.appel.nom); assert.deepEqual([a.soumis, a.ctl.etat().feuille?.genre, a.ctl.etat().refus?.raison], [[], 'gisement', DEJA], `${t[0]} : pressé`);
    // le bouton à peine changé se redessine : gris ou non entre dans ce que la page compare
    b.juger = vraie; const c = b.main(t); c.toucher(q); assert.notEqual(c.feuille().appel.inactif, true, `${t[0]} : la règle l'accepte`);
  }
});
test('T2b-27 : à la page, l\'[Appel] d\'une colonie grise et se rallume sans que rien d\'autre ne change sur la fiche', () => {
  const document = creerDocument(), controle = { bouton: () => true }, hud = creerHud({ document, racine: document.body, controle }), ecran = creerEcranJ2({ document, hud: hud.racine, controle }); hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, t) => (e.children ?? []).flatMap(x => [...(t(x) ? [x] : []), ...cherche(x, t)]), f = { genre: 'gisement', vu: ['Une colonie.'], pourquoi: [''], decisions: [], appel: { nom: 'appel', texte: 'Appel' } };
  const lire = appel => { ecran.image({ boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: { ...f, appel }, pouls: null, fantome: null, pioche: null }, null, null, {}, {}); return cherche(hud.racine, x => x.getAttribute && x.getAttribute('data-nom') === 'appel')[0].getAttribute('data-inactif'); };
  const clair = lire(f.appel), gris = lire({ ...f.appel, inactif: true }); assert.notEqual(gris, clair); assert.equal(gris, '1'); assert.equal(lire(f.appel), clair);
});
