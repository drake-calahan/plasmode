// Décision 162 (§ 0.44 du cahier du J3), les joueurs d'essai : ils jouent ce que l'écran montre, et rien d'autre. Azur se bat de plusieurs
// façons (162-1) ; ici, l'automate lit le champ 51 par observer(), trouve à l'écran où trancher le bras qui nourrit le cœur d'Azur, et la
// sonde qui joue un seul plan par joueur tourne (la table des 20 graines : docs/v2/s1/lot-162.md).
// Mutations qui doivent faire échouer un essai : le cœur d'Azur lu alors que l'écran ne le montre pas ; la pénombre oubliée ; une coupe
// qui laisse un chemin vers un flocon, qui retire le cœur, ou hors de portée du joueur ; le lieu à rejoindre pris loin du bras.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { observer } from '../src/interface/observer.js';
import { creerVueObservee } from '../src/interface/automates/vue-observee.js';
import { coeurAzur, distancesCorps } from '../src/interface/vue-ecran.js';
import { coeurMange } from '../src/interface/nourrice.js';
import { coupeQuiAffame } from '../src/interface/automates/coupe-affame.js';
import { creerMemoireContact, politiqueContact, DELAI_VAINE } from '../src/interface/automates/politique-contact.js';
import { mesurerPlan, PLANS } from '../tools/sondes/plans-contact.mjs';
import { comparer, partieSuivie, REACTION, routeVers } from '../tools/sondes/suivre-ecran.mjs';
import { apercuRoute } from '../src/interface/route.js';
import { vueDe } from './aides/viser-163.mjs';
import { trameEveil, segment, goutte } from './aides/eveil-trame.mjs';
import { codeAzur } from './aides/gestes-s1.mjs';

const AZUR = 2, FLOCON = { numero: 5, x: 90, y: 60, reste: 300, rayon: 2 };
// son cœur en (74, 60), nourri par un bras d'une cellule de large jusqu'au flocon (90, 60)
const CORPS_AZUR = [...segment(74, 60, 92, 60), ...segment(74, 40, 74, 59)].map(([x, y]) => [x, y, AZUR]);
const lire = (corps, vivres = [74, 60, 165, 1 << 5, 0, 0], ombre = () => false) => {
  const v = creerLecteur().lire(trameEveil({ corps, etrangers: CORPS_AZUR, epingles: [], jetons: { libres: 2 }, tic: 300, gisements: [FLOCON],
    s1: vivres === null ? {} : { vivres }, j2: codeAzur(corps.length, CORPS_AZUR.length) }));
  v.revele.forEach((_, i) => { if (v.proprio[i] !== 255) v.revele[i] = ombre(i % v.W, Math.floor(i / v.W)) ? 0 : 1; });
  return v;
};
const LOIN_D_ELLE = [...goutte(52, 52), ...segment(55, 52, 62, 52)];
// un bras du joueur qui longe celui d'Azur, deux cellules au-dessus
const PRES = [...goutte(52, 52), ...segment(55, 52, 82, 52), ...segment(82, 53, 82, 58)];
const chercher = v => { const D = new Int32Array(v.N); distancesCorps(v, D); return coupeQuiAffame(v, coeurAzur(v), D); };
const retire = (v, c) => {
  const ux = c.x1 - c.x0, uy = c.y1 - c.y0, uu = ux * ux + uy * uy;
  return i => { const X = i % v.W, Y = (i - X) / v.W; let t = ((X - c.x0) * ux + (Y - c.y0) * uy) / uu; t = t < 0 ? 0 : t > 1 ? 1 : t; const a = X - c.x0 - t * ux, b = Y - c.y0 - t * uy; return a * a + b * b < 2.25; };
};

test('162 (automates) : observer() rend le cœur d\'Azur, ce qui lui reste à manger et la pénombre ; la vue observée les refait', () => {
  const v = lire(LOIN_D_ELLE, undefined, x => x > 100), o = observer(v, { j2: true });
  assert.deepEqual(o.coeurAzur, { x: 74, y: 60, reste: 165, flocons: 32, faim: false, coeur: 0 });
  assert.deepEqual([...o.carte.revele], [...v.revele]);
  const w = creerVueObservee().lire(JSON.parse(JSON.stringify({ ...o, carte: { ...o.carte, proprio: [...o.carte.proprio], territoire: [...o.carte.territoire], revele: [...o.carte.revele] } })));
  assert.deepEqual([...w.vivres], [...v.vivres]); assert.deepEqual([...w.revele], [...v.revele]);
  assert.equal(coeurAzur(w), 60 * w.W + 74);
  // son cœur caché : sa place ne sort pas ; sans le champ, rien
  const c = observer(lire(LOIN_D_ELLE, [-1, -1, 165, 32, 1, 0]), { j2: true });
  assert.deepEqual(c.coeurAzur, { x: -1, y: -1, reste: 165, flocons: 32, faim: true, coeur: 0 });
  assert.equal(coeurAzur(creerVueObservee().lire(c)), -1);
  const s = observer(lire(LOIN_D_ELLE, null), { j2: true });
  assert.equal(s.coeurAzur, null); assert.equal(coeurAzur(creerVueObservee().lire(s)), -1);
});

test('162 (automates) : le trait qui affame coupe le seul bras du cœur, à portée du joueur ; hors de portée, où aller', () => {
  const v = lire(PRES), r = chercher(v), h = coeurAzur(v);
  assert.equal(r.etat, 'nourri'); assert.ok(r.coupe, 'une coupe à portée');
  assert.equal(r.coupe.cible, AZUR);
  const ote = retire(v, r.coupe);
  assert.ok(!ote(h), 'le cœur reste'); assert.ok(coeurMange(v, h, () => false, false)); assert.ok(!coeurMange(v, h, ote, false), 'plus aucun chemin vers le flocon');
  // loin d'elle : pas de coupe, mais la cellule libre la plus proche au bord du bras
  const l = lire(LOIN_D_ELLE), q = chercher(l);
  assert.equal(q.etat, 'nourri'); assert.equal(q.coupe, null); assert.ok(q.lieu >= 0);
  const x = q.lieu % l.W, y = (q.lieu - x) / l.W;
  assert.equal(l.proprio[q.lieu], 0); assert.ok(y >= 57 && y <= 63 && x >= 74 && x < 94, `au bord du bras : ${x}, ${y}`);
  // … la plus proche du joueur : au bout du bras qui est de son côté, non à l'autre
  const D = new Int32Array(l.N); distancesCorps(l, D);
  assert.ok(x <= 78 && D[q.lieu] < D[60 * l.W + 95], `du côté du joueur : ${x}, ${y}, à ${D[q.lieu]} cellules`);
});

/** La case libre au bord de son cœur la plus proche du corps : où il l'appelle pour le presser. */
const bordDe = l => { const W = l.W, c = coeurAzur(l), E = new Int32Array(l.N); distancesCorps(l, E); return [-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => c + y * W + x)).filter(i => l.proprio[i] === F.PROPRIO_LIBRE).sort((x, y) => E[x] - E[y] || x - y)[0]; };
test('224 (a, automates) : la Lame s\'arrête à sa portée, il faut s\'approcher ; un endroit du bras où un Appel va déjà, ou s\'est usé, ne se redemande pas : il vise le bras plus loin', () => {
  const l = lire(LOIN_D_ELLE), bord = bordDe(l), D = new Int32Array(l.N); distancesCorps(l, D); const W = l.W, loin = (i, j) => Math.max(Math.abs(i % W - j % W), Math.abs(Math.floor(i / W) - Math.floor(j / W)));
  const m = creerMemoireContact(); m.debut = true; const lieux = (tic, epingles) => {
    const v = lire(LOIN_D_ELLE); v.tic = tic; v.epingles.fill(0); for (let r = 0; r < F.EP_LIGNES; r++) v.epingles[r * F.EP_LARGEUR + F.EP_NUMERO] = F.VIDE;
    epingles.forEach((i, r) => { const b = r * F.EP_LARGEUR; v.epingles[b + F.EP_NUMERO] = r + 1; v.epingles[b + F.EP_X] = i % W; v.epingles[b + F.EP_Y] = Math.floor(i / W); v.epingles[b + F.EP_TYPE] = 2; });
    const s = []; politiqueContact(v, D, s, m); return s.filter(c => c.type === 'appeler' && c.typeAppel === 'etendue').map(c => c.y * W + c.x).filter(i => i !== bord);   // (le bord de son cœur, une approche usée : l'essai d'après)
  };
  const [a] = lieux(359, []); assert.equal(a, chercher(l).lieu);
  const [b] = lieux(659, [a]); assert.ok(loin(a, b) > 3, 'une épingle y va déjà');
  const [c] = lieux(959, [b]); assert.ok(loin(a, c) > 3 && loin(b, c) > 3, 'la première est partie sans l\'atteindre');
  assert.ok(lieux(959 + 60 * (Math.ceil(DELAI_VAINE / 60) - 1), [b, c]).every(i => loin(a, i) > 3), 'usé depuis moins de DELAI_VAINE'); assert.equal(lieux(959 + 60 * Math.ceil(DELAI_VAINE / 60), [b, c])[0], a, 'puis l\'endroit se redemande');
});

test('224 (a, automates) : une approche usée, il va aussi à son cœur, avant de viser le bras plus loin ; tant qu\'aucune ne l\'est, l\'approche seule', () => {
  // (J2-38, graine 3 : quatre Appels usés de suite sur le même bras, et le cœur d'Azur, à portée, jamais pressé)
  const l = lire(LOIN_D_ELLE), W = l.W, coeur = coeurAzur(l), m = creerMemoireContact(); m.debut = true;
  const bord = bordDe(l);
  const lieux = (tic, epingles) => {
    const v = lire(LOIN_D_ELLE), D = new Int32Array(v.N); distancesCorps(v, D); v.tic = tic; v.jetons[F.JE_LIBRES] = 2; v.epingles.fill(0); for (let r = 0; r < F.EP_LIGNES; r++) v.epingles[r * F.EP_LARGEUR + F.EP_NUMERO] = F.VIDE;
    epingles.forEach((i, r) => { const b = r * F.EP_LARGEUR; v.epingles[b + F.EP_NUMERO] = r + 1; v.epingles[b + F.EP_X] = i % W; v.epingles[b + F.EP_Y] = Math.floor(i / W); v.epingles[b + F.EP_TYPE] = 2; });
    const s = []; politiqueContact(v, D, s, m); return s.filter(c => c.type === 'appeler' && c.typeAppel === 'etendue').map(c => c.y * W + c.x);
  };
  const un = lieux(359, []), deux = lieux(659, un); assert.deepEqual([un.length, deux.length], [1, 1], 'le bras seul, même avec un Appel de plus'); assert.ok(![...un, ...deux].includes(bord));
  const trois = lieux(959, deux); assert.equal(trois.length, 2); assert.equal(trois[0], bord, 'le bord de son cœur'); assert.ok(Math.abs(trois[1] % W - coeur % W) > 3, 'puis le bras, plus loin, avec l\'Appel qui reste');
});

test('162 (automates) : rien à trancher si le cœur est posé sur son flocon, ne mange plus, ou n\'est pas vu', () => {
  const dessus = lire(PRES); dessus.gisements[F.GI_X] = 74; dessus.gisements[F.GI_Y] = 60;
  assert.deepEqual(chercher(dessus), { etat: 'dessus', coupe: null, lieu: -1 });
  const vide = lire(PRES); vide.gisements[F.GI_RESTE] = 0;
  assert.equal(chercher(vide).etat, 'affame');
  assert.equal(chercher(lire(PRES, [-1, -1, 165, 32, 0, 0])).etat, 'cache');
});

test('fumée : tools/sondes/plans-contact.mjs, un joueur, un seul plan, par l\'écran ; ses coupes, ses refus et l\'issue', () => {
  // (refondu, décision 189 c : le plan `ordres` suit ce que l'écran propose ; forme d'avant : les cinq premiers)
  assert.deepEqual(Object.keys(PLANS), ['attendre', 'attendre3', 'vivres', 'trancher', 'assaut', 'ordres']);
  const r = mesurerPlan('trancher', 1, { fin: 1200 });
  assert.equal(r.plan, 'trancher'); assert.equal(r.graine, 1);
  assert.ok(r.ordres >= 2, `ordres ${r.ordres}`); assert.ok(Number.isInteger(r.coupes)); assert.equal(typeof r.refus, 'object');
  assert.throws(() => mesurerPlan('triche', 1), /plan/);
});

test('décision 192 : la sonde compte les coupes, et de qui elles viennent (le joueur qui suit l\'écran vidait les événements avant elle : 0 coupe sur 200 parties ; et `org` est le corps coupé, non celui qui coupe)', () => {
  const r = mesurerPlan('attendre3', 5, { fin: 2600 }), q = mesurerPlan('trancher', 5, { fin: 2300 });
  // (refondu, décision 199 b : les Appels vont droit, les parties changent. Formes d'avant : attendre3 à la graine 1, [0, 1] au tic 1 400 ; trancher à la graine 8, les mêmes nombres)
  // (refondu, décision 278 a, lot T2b-28 : ses Appels qui attendent vivent, la partie change. Forme d'avant : attendre3 à la graine 3, avant le tic 1 700, les mêmes nombres)
  assert.deepEqual([r.coupes, r.siennes], [0, 2], 'attendre3 ne coupe jamais ; Azur le coupe deux fois avant le tic 2 600');
  // (refondu, lot T2b-1a, décisions 182 a et 191 a : les parties changent, celle de la graine 4 n'a plus de Lame avant le tic 2 300. Forme d'avant : graine 4, [1, 2])
  // (refondu, lot T2b-9, décision 215 d : une coupe d'Azur a une porteuse et se paie, la partie change. Forme d'avant : la même graine, [1, 3])
  // (refondu, lot T2b-10, décision 224 a : la Lame s'arrête où s'arrête la portée, et l'automate s'approche, la partie change. Forme d'avant : [2, 1])
  assert.deepEqual([q.coupes, q.siennes], [1, 1], 'trancher : une Lame, et une coupe d\'Azur');
});

// ---------------------------------------------------------------- 189 (c), le joueur qui suit l'écran

test('189 (c), 209 : à Premier contact, tant qu\'une coupe à portée n\'affame pas Azur (221 b), l\'écran ne propose rien : `ordres` joue comme `vivres` ; au Détour, qui suit donne son ordre deux secondes après, et la règle l\'accepte', () => {
  // (décision 209, lot T2b-6 : [D'abord], puis [Cœur] ne sortent plus. Formes d'avant : la première proposition de Premier contact, 'dabord', puis 'coeur' vers le tic 1 400)
  const a = mesurerPlan('vivres', 1, { fin: 1500 }), b = mesurerPlan('ordres', 1, { fin: 1500 }); assert.deepEqual(b.propositions, []); assert.deepEqual({ ...b, plan: 'vivres' }, a);
  const sans = partieSuivie('detour', 1, { duree: 2300, suit: false }), suit = partieSuivie('detour', 1, { duree: 2300 });
  assert.deepEqual(sans.propositions.map(p => [p.id, p.tic]), suit.propositions.map(p => [p.id, p.tic]), 'la même proposition, au même tic'); assert.ok(sans.propositions.every(p => p.suivi === null), 'le témoin ne suit rien');
  assert.deepEqual(suit.propositions.map(p => [p.id, p.suivi - p.tic, p.fait]), [['relier', REACTION, 'fait']]); assert.deepEqual(suit.refus, {});
});

test('189 (c) : la Route de qui suit l\'écran contourne la roche par deux jalons au moins, que l\'aperçu accepte ; sans chemin, il n\'en trace pas', () => {
  const BORD = '#'.repeat(24), vue = lignes => vueDe({ carte: [BORD, ...Array.from({ length: 12 }, (_, k) => `#${(lignes[k] ?? '').padEnd(22, '.')}#`), BORD], revele: true, tic: 600, jetons: { libres: 2 }, coeurs: [{ x: 1, y: 2, tresor: [30, 0, 0] }], j2: codeAzur(4, 0) });
  const mur = vue(['', '1111', '', '##########', '', '']), jalons = routeVers(mur, 3, 6), a = apercuRoute(mur, jalons);
  assert.ok(jalons.length >= 2 && a.complete, JSON.stringify(jalons)); assert.deepEqual(jalons.at(-1), [3, 6]);
  assert.ok(jalons.slice(0, -1).some(([x]) => x >= 10), `un jalon passe par le bout du mur : ${JSON.stringify(jalons)}`);
  assert.equal(routeVers(vue(['', '1111', '', '#'.repeat(22), '', '']), 3, 6), null, 'aucun chemin');
});

test('189 (c) : la comparaison ne compte que les graines jouées des deux façons, et dit le sort des parties où chaque ordre a été proposé', () => {
  const p = (plan, graine, etat, tic, ids = []) => ({ plan, graine, etat, tic, revenu: tic / 10, propositions: ids.map(id => ({ id, tic: 100, suivi: plan === 'ordres' ? 120 : null, fait: plan === 'ordres' ? 'fait' : null })) });
  const r = comparer([p('ordres', 1, 'gagne', 3000, ['dabord']), p('vivres', 1, 'gagne', 3600, ['dabord']), p('ordres', 2, 'gagne', 4000, ['dabord', 'tenir']), p('vivres', 2, 'perdu', 5999, []), p('ordres', 3, 'perdu', 5999, ['tenir']), p('vivres', 3, 'gagne', 3000), p('ordres', 4, 'gagne', 3000)]);
  assert.deepEqual([r.graines, r.gagnees, r.seulement], [3, { suit: 2, sans: 2 }, { suit: [2], sans: [3] }]); assert.deepEqual(r.tic, { suit: 3000, sans: 3600, ecart: -600, plusTot: 1, plusTard: 0 });
  assert.deepEqual(r.ordres, { dabord: { parties: 2, suivies: 2, gagnees: 2, memesGrainesSans: 1, tic: 100 }, tenir: { parties: 2, suivies: 2, gagnees: 1, memesGrainesSans: 1, tic: 100 } });
});
