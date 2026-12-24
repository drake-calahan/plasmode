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
import { mesurerPlan, PLANS } from '../tools/sondes/plans-contact.mjs';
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

test('162 (automates) : rien à trancher si le cœur est posé sur son flocon, ne mange plus, ou n\'est pas vu', () => {
  const dessus = lire(PRES); dessus.gisements[F.GI_X] = 74; dessus.gisements[F.GI_Y] = 60;
  assert.deepEqual(chercher(dessus), { etat: 'dessus', coupe: null, lieu: -1 });
  const vide = lire(PRES); vide.gisements[F.GI_RESTE] = 0;
  assert.equal(chercher(vide).etat, 'affame');
  assert.equal(chercher(lire(PRES, [-1, -1, 165, 32, 0, 0])).etat, 'cache');
});

test('fumée : tools/sondes/plans-contact.mjs, un joueur, un seul plan, par l\'écran ; ses coupes, ses refus et l\'issue', () => {
  assert.deepEqual(Object.keys(PLANS), ['attendre', 'attendre3', 'vivres', 'trancher', 'assaut']);
  const r = mesurerPlan('trancher', 1, { fin: 1200 });
  assert.equal(r.plan, 'trancher'); assert.equal(r.graine, 1);
  assert.ok(r.ordres >= 2, `ordres ${r.ordres}`); assert.ok(Number.isInteger(r.coupes)); assert.equal(typeof r.refus, 'object');
  assert.throws(() => mesurerPlan('triche', 1), /plan/);
});
