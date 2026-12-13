// J3-87 (Traces), le dessin du voile (décision 92 a, mineur n1 de la seconde contre-épreuve d'I2 ; lot I2b, essai seul) :
// la toile du J2 (ecran-j2.js) pose, sous la lentille Traces ouverte, une case de voile sur chaque cellule du joueur à
// hab > 0, d'opacité hab (partie 5 § 2.2 : « voile dont l'opacité vaut hab » ; seuil de J3-87 : « l'opacité suit hab à
// 1/100 près »). L'opacité se relit sur la toile simulée (tests/aides/dom.mjs) : le globalAlpha en vigueur à chaque
// fillRect de la couleur du voile, comme la teinte des cases de Besoins (tests/lentilles-acte2.test.mjs). hab se lit
// au champ 43 de la trame fabriquée (bits 0 à 6, sur 100), pas dans le modèle de la lentille. Mutation qui doit faire
// échouer l'essai : un facteur remis au dessin (globalAlpha = 0,6·opacite, le facteur du premier passage d'I2).
// Ce qui ne se voit qu'à l'image (le tissu lisible sous le voile à hab = 1) va au banc B1 (décision 92 a).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/logique/trame-format.js';
import { creerLecteur } from '../src/interface/lecteur-trame.js';
import { creerCamera, redimensionner, poserBoite, versEcran } from '../src/interface/camera.js';
import { LENTILLE_TRACES } from '../src/interface/lentilles.js';
import { creerEcranJ2 } from '../src/interface/ecran-j2.js';
import { creerHud } from '../src/interface/hud.js';
import { creerDocument } from './aides/dom.mjs';
import { fabriquerTrame } from './aides/fabrique-trame.mjs';

// la couleur du voile de Traces (ecran-j2.js, COULEURS.voileTraces, lot I2)
const VOILE = 'rgb(236, 230, 214)';
const CARTE = [
  '##########',
  '#1111....#',
  '#1111..22#',
  '#11.....2#',
  '#........#',
  '##########',
];
const W = 10, H = 6;
// le sel sur les colonnes 3 à 6 ; hab de 0 à 100 sur les cellules du joueur, et 100 sur la dernière
const SH = (x, y, i) => (x >= 3 && x <= 6 ? F.SH_SEL : 0) | (CARTE[y][x] === '1' ? (i === 32 ? 100 : Math.round(100 * (i % 9) / 8)) : 0);

test('J3-87 (Traces), n1 : la toile pose le voile de chaque cellule habituée à l\'opacité hab (globalAlpha relu), seulement sous Traces ouverte', () => {
  const document = creerDocument(), controle = { bouton: () => true };
  const hud = creerHud({ document, racine: document.body, controle });
  const ecran = creerEcranJ2({ document, hud: hud.racine, controle });
  hud.disposer(823, 707); ecran.disposer(823, 707);
  const cherche = (e, role) => { for (const c of e.children ?? []) { if (c.getAttribute && c.getAttribute('data-role') === role) return c; const r = cherche(c, role); if (r) return r; } return null; };
  const toile = cherche(hud.racine, 'couches-j2');
  const cam = creerCamera({ largeur: W, hauteur: H });
  redimensionner(cam, 823, 707); poserBoite(cam, { cx: 5, cy: 3, rayon: 5 });
  const v = creerLecteur().lire(fabriquerTrame({ carte: CARTE, tic: 600, revele: true, j3: { selHab: SH } }));
  const m = { boutons: { pouls: false, lame: false, lameArmee: false }, menace: null, feuille: null, pouls: null, fantome: null, pioche: null };
  // les cases du voile : [x, y, l, l, globalAlpha] de chaque fillRect posé à la couleur du voile
  const voiles = () => {
    const A = toile.getContext('2d').appels, l = [];
    let style = null, alpha = 1;
    for (const a of A) {
      if (a[0] === '=fillStyle') style = a[1];
      else if (a[0] === '=globalAlpha') alpha = a[1];
      else if (a[0] === 'fillRect' && style === VOILE) l.push([...a.slice(1), alpha]);
    }
    A.length = 0;
    return l;
  };
  // attendu : une case par cellule du joueur à hab > 0, centrée sur la cellule, d'opacité hab (champ 43)
  const attendu = [];
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = (i - x) / W, hab = (v.selHab[i] & F.SH_HAB) / 100;
    if (hab <= 0) continue;
    const q = versEcran(cam, x + 0.5, y + 0.5), l = cam.echelle;
    attendu.push({ i, case: [q.x - l / 2, q.y - l / 2, l, l], hab });
  }
  assert.ok(attendu.length >= 5 && attendu.some(a => a.hab === 1), `des cellules habituées, dont une à hab = 1 (${attendu.length})`);
  ecran.image(m, v, cam, { lentille: LENTILLE_TRACES }, { traces: true });
  const vus = voiles();
  assert.equal(vus.length, attendu.length, 'une case de voile par cellule habituée');
  vus.forEach((c, k) => {
    const a = attendu[k];
    for (let j = 0; j < 4; j++) assert.ok(Math.abs(c[j] - a.case[j]) < 1e-6, `cellule ${a.i} : la case à sa place (${c.slice(0, 4)} contre ${a.case})`);
    assert.ok(Math.abs(c[4] - a.hab) <= 0.01, `cellule ${a.i} : globalAlpha ${c[4]} pour hab ${a.hab} (à 1/100 près)`);
  });
  ecran.image(m, v, cam, { lentille: 1 }, { traces: true });
  assert.deepEqual(voiles(), [], 'lentille Flux : aucun voile');
  ecran.image(m, v, cam, { lentille: LENTILLE_TRACES }, { traces: false });
  assert.deepEqual(voiles(), [], 'lieu sans Traces : aucun voile');
});
