// Lot T2b-29 (docs/v2/s1/lot-t2b-20.md, § 19 ; décision 274 d du cahier du J3, § 0.156) : au téléphone, le nom d'une forme neuve (« Artère ») se pose à côté de ton corps, jamais dessus.
// - sa boîte ne passe sur aucune case de ton corps que tu vois ; ni, tant qu'il y a une autre place, sur un flocon ou sur une épingle à toi. Forme d'avant : à 6 px de la forme, donc sur elle.
// - un fil le relie à la forme qu'il nomme. Sa pointe reste sur elle (J2-58).
// - il garde sa place d'une image à l'autre tant qu'elle est libre. Sans aucune place, il n'est pas dessiné.
// - sur un grand écran, rien ne change.
// Mutations qui doivent faire échouer un essai : tools/sondes/mutations-t2b29.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { modeleHud, disposition, creerHud, boitePuce } from '../src/interface/hud.js';
import { creerLentilles } from '../src/interface/lentilles.js';
import { versEcran, deplacer } from '../src/interface/camera.js';
import { gisementDe } from '../src/interface/vue-ecran.js';
import { creerLecteur, JOUEUR } from '../src/interface/lecteur-trame.js';
import { creerNomACote, LOIN_NOM } from '../src/interface/nom-a-cote.js';
import { trameEveil, goutte, segment } from './aides/eveil-trame.mjs';
import { cameraDe, toileQuiNote } from './aides/signes-206.mjs';
import { creerDocument } from './aides/dom.mjs';

const TELEPHONES = [[390, 844], [360, 740], [412, 915], [823, 707], [844, 390]], GRAND = [1400, 966];
const BRAS = [...segment(55, 52, 72, 52), ...segment(72, 40, 72, 64), ...segment(40, 60, 52, 60)], CORPS = [...goutte(52, 52), ...BRAS];
const vueDe = (o = {}) => creerLecteur().lire(trameEveil({ corps: CORPS, etrangers: [], epingles: [], gisements: [], taches: [], structures: [], jetons: { libres: 1 }, tic: 300, ...o }));
const nom = (x, y, mot = 'Artère') => ({ numero: 7, t: 1, rang: 0, nom: mot, x, y });
/** Le modèle de l'écran, à cette taille ; `sortie` : repris d'une image à l'autre, comme sur la page. */
function page(v, [l, h], actives, { sortie = {}, camera = cameraDe(v, l, h), j2 = true } = {}) {
  const d = disposition(l, h, { j2, u1: l > h, portraitU1: l <= h }), m = modeleHud({ vue: v, etat: {}, camera, disposition: d, emergences: actives, ...(j2 ? { notions: ['appel'] } : null) }, sortie);
  return { v, camera, d, m, noms: m.emergences };
}
/** Les cases dont la boîte couvre plus d'un pixel. */
function sous(q, b, garde) {
  const L = [], c = q.camera.echelle; for (let i = 0; i < q.v.N; i++) { if (!garde(i)) continue; const p = versEcran(q.camera, i % q.v.W, Math.floor(i / q.v.W)); if (Math.min(b.x + b.l, p.x + c) - Math.max(b.x, p.x) > 1 && Math.min(b.y + b.h, p.y + c) - Math.max(b.y, p.y) > 1) L.push([i % q.v.W, Math.floor(i / q.v.W)]); }
  return L;
}
const duCorps = q => i => q.v.proprio[i] === JOUEUR && q.v.revele[i] === 1, duFlocon = q => i => gisementDe(q.v, i) >= 0;
const LIEUX = [[60, 52], [72, 44], [72, 62], [45, 60], [55, 52], [66, 52]];

test('T2b-29 : au téléphone, le nom d\'une forme neuve ne couvre aucune case de ton corps, reste dans l\'écran et tient à sa forme ; avant, il était dessus', () => {
  let avant = 0;
  for (const j2 of [true, false]) for (const t of TELEPHONES) for (const [x, y] of LIEUX) for (const mot of ['Artère', 'Veine en déclin']) {
    const v = vueDe(), q = page(v, t, [nom(x, y, mot)], { j2 }), m = `${j2 ? 'ailleurs' : 'Éveil'}, ${t}, ${x}, ${y}, ${mot}`; assert.equal(q.noms.length, 1, m); const n = q.noms[0], b = n.boite;
    assert.deepEqual(sous(q, b, duCorps(q)), [], m); assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.l <= t[0] && b.y + b.h <= t[1], `${m} : dans l'écran`);
    const p = versEcran(q.camera, x + 0.5, y + 0.5); assert.ok(Math.hypot(n.x - p.x, n.y - p.y) < 1, `${m} : sa pointe`); assert.ok(Math.hypot(Math.max(0, b.x - p.x, p.x - b.x - b.l), Math.max(0, b.y - p.y, p.y - b.y - b.h)) <= LOIN_NOM, `${m} : trop loin`);
    assert.deepEqual(boitePuce(n, {}), { x: b.x, y: b.y, l: b.l, h: b.h }, `${m} : la boîte du bouton`);
    if (sous(q, { x: p.x - b.l / 2, y: p.y - 6 - b.h, l: b.l, h: b.h }, duCorps(q)).length > 0) avant++;
  }
  assert.ok(avant >= 30, `${avant} sur le corps, à la place d'avant`);
});

test('T2b-29 : ni sur un flocon, ni sur une épingle à toi, tant qu\'il y a une autre place ; et il prend la plus proche', () => {
  for (const t of TELEPHONES) for (const [x, y] of LIEUX) {
    const nu = page(vueDe(), t, [nom(x, y)]).noms[0], c = cameraDe(vueDe(), ...t).echelle, w = [Math.round(x + (nu.boite.x + nu.boite.l / 2 - nu.x) / c), Math.round(y + (nu.boite.y + nu.boite.h / 2 - nu.y) / c)], m = `${t}, ${x}, ${y}`;
    for (const o of [{ gisements: [{ numero: 1, x: w[0], y: w[1], reste: 200, resteInitial: 200, rayon: 1 }] }, { epingles: [{ numero: 1, x: w[0], y: w[1], t0: 100 }] }]) {
      if (CORPS.some(q => q[0] === w[0] && q[1] === w[1])) continue; const v = vueDe(o), q = page(v, t, [nom(x, y)]), b = q.noms[0].boite; assert.deepEqual(sous(q, b, duCorps(q)), [], m);
      if (o.gisements) assert.deepEqual(sous(q, b, duFlocon(q)), [], `${m} : le flocon`); else { const p = versEcran(q.camera, w[0] + 0.5, w[1] + 0.5); assert.ok(!(p.x > b.x && p.x < b.x + b.l && p.y > b.y && p.y < b.y + b.h), `${m} : l'épingle`); }
      const loin = n => Math.hypot(Math.max(0, n.boite.x - n.x, n.x - n.boite.x - n.boite.l), Math.max(0, n.boite.y - n.y, n.y - n.boite.y - n.boite.h)); assert.ok(loin(q.noms[0]) >= loin(nu) - 1e-6, `${m} : la plus proche d'abord`);
    }
  }
  // des flocons partout : il se pose tout de même, à côté du corps
  const partout = []; for (let y = 19; y <= 85; y += 22) for (let x = 19; x <= 85; x += 22) partout.push({ numero: partout.length, x, y, reste: 200, resteInitial: 200, rayon: 16 });
  const v = vueDe({ gisements: partout }), q = page(v, [390, 844], [nom(60, 52)]); assert.equal(q.noms.length, 1); assert.deepEqual(sous(q, q.noms[0].boite, duCorps(q)), []); assert.ok(sous(q, q.noms[0].boite, duFlocon(q)).length > 0, 'il n\'y avait bien que des flocons');
});

test('T2b-29 : il garde sa place tant qu\'elle est libre, suit la carte, et n\'en change que lorsque ton corps la prend', () => {
  for (const t of TELEPHONES.slice(0, 3)) {
    const sortie = {}, v = vueDe(), camera = cameraDe(v, ...t), de = q => [Math.round(q.noms[0].boite.x - q.noms[0].x), Math.round(q.noms[0].boite.y - q.noms[0].y)], a = de(page(v, t, [nom(60, 52)], { sortie, camera }));
    // une place plus proche se libère : il ne bouge pas
    const moins = vueDe({ corps: [...goutte(52, 52), ...segment(58, 52, 62, 52)] }); assert.deepEqual(de(page(moins, t, [nom(60, 52)], { sortie, camera })), a, `${t} : un corps qui recule`);
    deplacer(camera, 4, 3); assert.deepEqual(de(page(v, t, [nom(60, 52)], { sortie, camera })), a, `${t} : la carte glisse`);
    const c = camera.echelle, w = [Math.floor(60.5 + (a[0] + 20) / c), Math.floor(52.5 + (a[1] + 20) / c)], pris = vueDe({ corps: [...CORPS, w] }), q = page(pris, t, [nom(60, 52)], { sortie, camera }); assert.notDeepEqual(de(q), a, `${t} : sa place est prise`); assert.deepEqual(sous(q, q.noms[0].boite, duCorps(q)), []);
    // un autre nom ne prend pas la place gardée du premier
    const deux = page(pris, t, [nom(60, 52), { ...nom(60, 52, 'Tronc'), numero: 8, t: 0 }], { sortie, camera }); assert.deepEqual(de(deux), de(q)); assert.equal(deux.noms.length, 2);
    const [A, B] = deux.noms.map(n => n.boite); assert.ok(A.x + A.l <= B.x + 1 || B.x + B.l <= A.x + 1 || A.y + A.h <= B.y + 1 || B.y + B.h <= A.y + 1, `${t} : l'un sur l'autre`);
  }
});

test('T2b-29 : sans aucune place hors de ton corps, il n\'est pas dessiné ; ce que tu ne vois pas ne le gêne pas', () => {
  const plein = []; for (let y = 2; y < 102; y++) for (let x = 2; x < 102; x++) if ((x - 52) ** 2 + (y - 52) ** 2 < 48 ** 2) plein.push([x, y]);
  const v = vueDe({ corps: plein }), t = [390, 844]; assert.deepEqual(page(v, t, [nom(52, 52)]).noms, []);
  for (let i = 0; i < v.N; i++) v.revele[i] = 0; assert.equal(page(v, t, [nom(52, 52)]).noms.length, 1);
});

test('T2b-29 : un fil mène de la forme au bord de son nom ; collé à elle, il n\'y en a pas ; à la page, le bouton est à sa boîte', () => {
  let relies = 0, colles = 0;
  for (const t of TELEPHONES) {
    const v = vueDe(), camera = cameraDe(v, ...t), d = disposition(...t, { j2: true, u1: t[0] > t[1], portraitU1: t[0] <= t[1] }), { c, N } = toileQuiNote(), toile = creerLentilles({ toile: { getContext: () => new Proxy(c, { get: (o, k) => o[k] ?? (() => ({ addColorStop() {} })), set: (o, k, x) => { o[k] = x; return true; } }), width: 0, height: 0 }, densite: () => 1 }); let m = null;
    toile.dessiner(v, { lentille: 0 }, camera, { largeur: t[0], hauteur: t[1], echelle: d.e, u1: d.u1 === true, emergences: [nom(60, 52)], avantTrace: () => { m = modeleHud({ vue: v, etat: {}, camera, disposition: d, emergences: [nom(60, 52)], notions: ['appel'] }, {}); return m.emergences; } });
    const n = m.emergences[0], b = n.boite, fils = N.traits.flatMap(q => q.chemins).filter(q => q.length === 2 && Math.hypot(q[0][0] - n.x, q[0][1] - n.y) < 1), loin = Math.hypot(Math.max(0, b.x - n.x, n.x - b.x - b.l), Math.max(0, b.y - n.y, n.y - b.y - b.h)); assert.equal(fils.length >= 1, loin > 6 + 1e-6, `${t} : ${loin} px`); if (fils.length === 0) colles++; else {
    relies++; const [x, y] = fils[0][1]; assert.ok(x >= b.x - 1 && x <= b.x + b.l + 1 && y >= b.y - 1 && y <= b.y + b.h + 1, `${t} : jusqu'à lui`); assert.ok(Math.min(Math.abs(x - b.x), Math.abs(x - b.x - b.l), Math.abs(y - b.y), Math.abs(y - b.y - b.h)) < 1, `${t} : à son bord`); }
    const document = creerDocument(), hud = creerHud({ document, racine: document.body, controle: { bouton: () => true } }); hud.disposer(...t); hud.image(m);
    const cherche = e => (e.children ?? []).flatMap(x => [...(x.getAttribute?.('data-numero') === '7' ? [x] : []), ...cherche(x)]), bouton = cherche(document.body)[0]; assert.equal(bouton.getAttribute('data-place'), 'cote'); assert.deepEqual([bouton.style.left, bouton.style.top, bouton.style.width], [Math.round(b.x), Math.round(b.y), Math.round(b.l)].map(k => `${k}px`), `${t}`);
    // le même bouton, rendu à un grand écran, reprend sa largeur
    hud.image(page(v, GRAND, [nom(60, 52)]).m); assert.notEqual(bouton.getAttribute('data-place'), 'cote'); assert.equal(bouton.style.width, '');
  }
  assert.ok(relies >= 2 && colles >= 1, `${relies} reliés, ${colles} collés`);
});

test('T2b-29 : sur un grand écran, la place d\'avant ; sans vue ni nom, rien ne casse', () => {
  const q = page(vueDe(), GRAND, [nom(60, 52)]); assert.equal(q.noms[0].place, 'dessus'); const p = versEcran(q.camera, 60.5, 52.5), b = q.noms[0].boite; assert.ok(Math.abs(b.y + b.h + 6 - p.y) < 1 && Math.abs(b.x + b.l / 2 - p.x) < 1);
  assert.deepEqual(page(vueDe(), [390, 844], []).noms, []); assert.equal(typeof creerNomACote().placer, 'function');
});
