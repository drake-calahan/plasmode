// J3-87 (Traces), lot I2 (cahier du jalon 3, partie 5 § 2.2 et § 10.A ; partie 4 § 7.4) : la lentille Traces, ouverte
// par un lieu qui nomme 'traces' (Mer de sel) ou 'tracesComplete' (Le dédale), lit le champ 43 (selHab) : le sel en
// points blancs sur les cases salées révélées, l'habituation en voile d'opacité sur les cellules du joueur. Elle entre
// dans la rotation du bouton Lentille après Besoins (index LENTILLE_TRACES = 4), seulement si le lieu l'ouvre. Le mucus
// du Dédale (tracesComplete, champs d'empreinte et d'odeur) n'est pas fait : Le dédale n'est pas livré (lot-i2.md).
// Mesure : trames fabriquées (clé `j3`, selHab) et une partie réelle (le couloir des essais de sortie, salé ici, à la
// place de Mer de sel, qui n'est pas livrée). Ce qui ne se voit qu'à l'image (les points, le voile) va au banc B1.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import * as PARTIE from '../src/jeu/partie.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite } from '../src/interface/camera.js';
import * as LENT from '../src/interface/lentilles.js';
import { creerControle } from '../src/interface/controle.js';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';
import { trameEveil } from './aides/eveil-trame.mjs';
import { lieuCouloir } from './aides/couloir-sortie.mjs';

const CARTE = [
  '##########',
  '#1111....#',
  '#1111..22#',
  '#11.....2#',
  '#........#',
  '##########',
];
const W = 10, H = 6;
// le sel sur les colonnes 3 à 6 ; hab = (i % 9) / 8 arrondi au centième sur les cellules du joueur
const SH = (x, y, i) => (x >= 3 && x <= 6 ? F.SH_SEL : 0) | (CARTE[y][x] === '1' ? Math.round(100 * (i % 9) / 8) : 0);
function camera(L = 823, Hc = 707, boite = { cx: 5, cy: 3, rayon: 5 }, l = W, h = H) {
  const c = creerCamera({ largeur: l, hauteur: h });
  redimensionner(c, L, Hc);
  poserBoite(c, boite);
  return c;
}

test('J3-87 (Traces) : la lentille Traces n\'est dans la rotation que si le lieu l\'ouvre, après Besoins', () => {
  assert.equal(LENT.LENTILLE_TRACES, 4);
  const cam = camera(823, 707, { cx: 60, cy: 55, rayon: 30 }, 104, 104), tampon = trameEveil({ tic: 300 });
  const suite = (options, n) => {
    const ctl = creerControle({ camera: cam, ...options });
    ctl.trame(creerLecteur().lire(tampon));
    const l = [];
    for (let k = 0; k < n; k++) { ctl.bouton('lentille'); l.push(ctl.etat().lentille); }
    return l;
  };
  const notions = ['appel', 'coupe'];
  assert.deepEqual(suite({ notions, solidite: 2, besoins: true, traces: true }, 6), [1, 2, 3, 4, 0, 1], 'Flux → Solidité → Besoins → Traces → aucune');
  assert.deepEqual(suite({ notions, solidite: 0, traces: true }, 4), [1, 4, 0, 1], 'Flux → Traces → aucune');
  assert.deepEqual(suite({ notions, solidite: 2, besoins: true }, 5), [1, 2, 3, 0, 1], 'Traces fermée : hors de la rotation');
  assert.deepEqual(suite({ traces: true }, 3), [1, 0, 1], 'le contrôle du J1 (sans notions) garde Flux et aucune');
});

test('J3-87 (Traces) : sur une trame fabriquée, un point par case salée et un voile par cellule habituée, lus du champ 43', () => {
  const vue = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, j3: { selHab: SH } }));
  const cam = camera(), c = LENT.couchesActe2(vue, { lentille: LENT.LENTILLE_TRACES }, cam, { traces: true }).traces;
  assert.ok(c !== null);
  const vus = new Map(c.cellules.map(o => [o.i, o]));
  let sel = 0, hab = 0;
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = (i - x) / W, v = SH(x, y, i);
    if (v === 0) { assert.equal(vus.has(i), false, `cellule ${i} sans trace`); continue; }
    const o = vus.get(i);
    assert.ok(o, `cellule ${i} listée`);
    assert.equal(o.sel, (v & F.SH_SEL) !== 0, `cellule ${i} : sel`);
    assert.equal(o.hab, (v & F.SH_HAB) / 100, `cellule ${i} : hab`);
    assert.equal(o.opacite, LENT.OPACITE_TRACES * (v & F.SH_HAB) / 100, `cellule ${i} : voile`);
    assert.equal(o.l, cam.echelle);
    sel += o.sel ? 1 : 0; hab += o.hab > 0 ? 1 : 0;
  }
  assert.ok(sel > 0 && hab > 0);
  // rien sans la lentille Traces choisie ou sans le lieu qui l'ouvre
  assert.equal(LENT.couchesActe2(vue, { lentille: LENT.LENTILLE_BESOINS }, cam, { traces: true }).traces, null);
  assert.equal(LENT.couchesActe2(vue, { lentille: LENT.LENTILLE_TRACES }, cam, { traces: false }).traces, null);
  // seules les cases à l'écran : une caméra sur le coin gauche
  const etroite = camera(120, 120, { cx: 1, cy: 1, rayon: 1 });
  const n = LENT.couchesActe2(vue, { lentille: LENT.LENTILLE_TRACES }, etroite, { traces: true }).traces.cellules.length;
  assert.ok(n < c.cellules.length, `moins de cases à l'écran (${n} contre ${c.cellules.length})`);
});

test('J3-87 (Traces) : une partie réelle (couloir salé, à la place de Mer de sel) — les traces suivent le sel et le hab de la logique', () => {
  const P = PARTIE.creerPartie(lieuCouloir(), { graine: 1 }), monde = PARTIE.mondeDe(P), org = monde.organismes[1], L = monde.L;
  for (let y = 46; y <= 58; y++) for (let x = 50; x <= 56; x++) monde.sel[y * L + x] |= 1;
  PARTIE.avancerPartie(P, 600);
  PARTIE.republierTrame(P);
  const vue = creerLecteur().lire(PARTIE.prendreTrame(P).buffer);
  const cam = camera(823, 707, { cx: 52, cy: 52, rayon: 12 }, L, monde.H);
  const c = LENT.couchesActe2(vue, { lentille: LENT.LENTILLE_TRACES }, cam, { traces: true }).traces;
  let habs = 0;
  for (const o of c.cellules) {
    assert.equal(o.sel, org.revele[o.i] !== 0 && monde.sel[o.i] !== 0, `cellule ${o.i} : sel`);
    assert.equal(o.hab, monde.proprio[o.i] === 1 ? Math.round(100 * monde.hab[o.i]) / 100 : 0, `cellule ${o.i} : hab`);
    if (o.hab > 0) habs++;
  }
  assert.ok(habs > 0, 'des cellules habituées au sel');
});
