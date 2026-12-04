import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { creerScenario } from '../src/v2/scenario.js';
import { Peau, REGLAGES_PEAU } from '../src/v2/peau.js';
import { empreinte } from '../src/logique/alea.js';

const etat = M => empreinte(M.alive, M.m, M.phi, M.D, M.Q, M.G, M.food, M.slime, M.sat, M.pref);
const corpsA = (ticks) => { const sc = creerScenario(); sc.scripte = true; while (sc.monde.tick < ticks) sc.tic(); return sc; };
const DX = [1, 0, 1, -1], DY = [0, 1, 1, 1];

test('le pilote de peau ne touche jamais au corps logique', () => {
  const sc = corpsA(600), M = sc.monde, avant = etat(M), tick = M.tick, n = M.n;
  const peau = new Peau({ W: M.W, H: M.H, cell: 8, agents: 262144, finesse: 1 });
  peau.tic(M, true); for (let i = 0; i < 12; i++) { peau.tic(M); peau.pas(); }
  assert.equal(etat(M), avant); assert.equal(M.tick, tick); assert.equal(M.n, n);
  // et la logique rejoue la même partie, qu'une peau la regarde ou non
  const a = corpsA(400), b = corpsA(0), pb = new Peau({ W: b.monde.W, H: b.monde.H });
  while (b.monde.tick < 400) { b.tic(); pb.tic(b.monde); pb.pas(); }
  assert.equal(etat(a.monde), etat(b.monde));
});

test('la logique et son scénario n\'importent ni la peau ni la carte graphique', () => {
  for (const f of ['src/v2/reseau.js', 'src/v2/scenario.js']) {
    const src = readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    const imports = [...src.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm)].map(m => m[1]);
    assert.deepEqual(imports.filter(i => i !== './reseau.js'), [], f);
    assert.equal(/\bgl\b|WebGL|readPixels|peau/i.test(src.replace(/\/\/.*$/gm, '')), false, f);
  }
  const pilote = readFileSync(new URL('../src/v2/peau.js', import.meta.url), 'utf8');
  assert.equal(/^\s*import\s/m.test(pilote), false);                      // le pilote ne dépend de rien : ni WebGL, ni la logique
  assert.equal(/readPixels|getContext|\bgl\./.test(pilote), false);
});

test('textures du pilote : une valeur par arête, force selon D^(1/4), débit signé vers l\'aval', () => {
  const sc = corpsA(1500), M = sc.monde, { W, N } = M;
  const peau = new Peau({ W: M.W, H: M.H, cell: 8, agents: 1048576, finesse: 2 });
  peau.tic(M, true);
  assert.equal(peau.corps.length, N * 4); assert.equal(peau.aretes.length, N * 4); assert.equal(peau.flux.length, N * 4); assert.equal(peau.forme.length, N * 4);
  // la gaine d'un tronc (une arête dont les deux bouts touchent, à une cellule près, une veine 50 fois plus forte) n'est pas montrée :
  // on la recompte ici, indépendamment
  const Dv = REGLAGES_PEAU.Dvis, dmax = new Float32Array(N), fort = new Float32Array(N);
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const d = M.D[4 * i + k]; if (!M.alive[i] || !(d >= Dv)) continue; const j = i + DX[k] + W * DY[k]; dmax[i] = Math.max(dmax[i], d); dmax[j] = Math.max(dmax[j], d); }
  for (let i = 0; i < N; i++) { const x = i % W; if (x === 0 || x === W - 1 || i < W || i >= N - W) continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) fort[i] = Math.max(fort[i], dmax[i + dx + W * dy]); }
  let veines = 0, barreaux = 0;
  for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) {
    const code = peau.aretes[4 * i + k], A = Math.floor(code), q = (code - A - 0.5) / 0.49, D = M.D[4 * i + k];
    if (!M.alive[i] || !(D >= Dv)) { assert.equal(A, 0); continue; }
    const j0 = i + DX[k] + W * DY[k];
    if (REGLAGES_PEAU.barreau * D < Math.min(fort[i], fort[j0])) { assert.equal(A, 0, 'la gaine d\'un tronc n\'est pas montrée'); barreaux++; continue; }
    veines++;
    assert.equal(A, peau.force(D)); assert.ok(A >= 1 && A <= 255);
    const j = i + DX[k] + W * DY[k];
    assert.ok(M.alive[j], 'une veine relie deux cellules vivantes');
    assert.ok(Math.abs(q) <= 1.0001);
    if (M.Q[4 * i + k] > 1e-6) assert.equal(q > 0, M.phi[i] >= M.phi[j]);      // positif : de la cellule vers sa voisine, donc vers la moins concentrée
    assert.ok(Math.abs(Math.abs(q) - Math.min(1, Math.sqrt(M.Q[4 * i + k] / REGLAGES_PEAU.Qref))) < 1e-4);
    assert.ok(peau.corps[4 * i + 1] >= A && peau.corps[4 * j + 1] >= A);       // le sommet porte sa plus forte veine
  }
  assert.ok(veines > 50); assert.equal(veines, peau.mesures.veines);
  assert.ok(barreaux > 0 && barreaux < 0.25 * veines, `gaine ${barreaux} pour ${veines} veines`);
  // force monotone en D, 1 au seuil, 255 pour un tronc franc
  assert.equal(peau.force(REGLAGES_PEAU.Dvis * 0.99), 0); assert.equal(peau.force(REGLAGES_PEAU.Dvis), 1); assert.equal(peau.force(REGLAGES_PEAU.Dfort * 4), 255);
  for (let D = 3, p = 0; D < 200; D *= 1.3) { const f = peau.force(D); assert.ok(f >= p); p = f; }
  // demi-largeur du trait ∝ D^(1/4)
  const hw = D => peau.P.trait[0] + peau.P.trait[1] * (peau.force(D) - 1) / 254;
  for (const D of [3, 10, 40, 150]) assert.ok(Math.abs(hw(D) - REGLAGES_PEAU.traitK * 8 * Math.sqrt(Math.sqrt(D))) < 0.02, 'D = ' + D);
});

test('biomasse, grains, boîte englobante et naissances', () => {
  const sc = corpsA(1500), M = sc.monde, { W, H, N } = M, c = 8;
  const peau = new Peau({ W, H, cell: c, agents: 262144, finesse: 1 });
  peau.tic(M, true);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let i = 0; i < N; i++) {
    assert.equal(peau.corps[4 * i], M.alive[i] ? Math.round(255 * Math.min(1, M.m[i])) : 0);      // tic net : la biomasse telle quelle
    assert.equal(peau.corps[4 * i + 3], Math.round(255 * Math.min(1, M.food[i] / REGLAGES_PEAU.grainMax)));
    if (M.alive[i] && M.m[i] > 0.02) { const x = i % W, y = (i - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  const b = peau.P.boite;
  assert.ok(b[0] <= x0 * c && b[1] <= y0 * c && b[0] + b[2] >= (x1 + 1) * c && b[1] + b[3] >= (y1 + 1) * c);
  assert.ok(b[2] <= (x1 - x0 + 3) * c && b[3] <= (y1 - y0 + 3) * c);
  for (let t = 0; t < 30; t++) {
    sc.tic(); peau.tic(M);
    for (let s = 0; s < 2; s++) { assert.ok(peau.P.naitre[s] >= 0 && peau.P.naitre[s] <= 1); assert.ok(peau.P.dep[s] > 0 && isFinite(peau.P.dep[s])); }
    for (let k = 0; k < 6; k++) { const P = peau.pas(); assert.ok(Math.abs(P.pouls[0]) <= 1 && P.pouls[1] <= 1 && P.pouls[3] >= 0 && P.pouls[3] <= 1 && P.pouls[2] >= 0 && P.pouls[2] < 1); }
  }
  // après 3 s sans à-coup, le modèle de population a rejoint la demande
  for (let s = 0; s < 2; s++) assert.ok(Math.abs(peau.est[s] - peau.mesures.demande[s]) < 0.12 * peau.mesures.demande[s] + 5, 'classe ' + s);
  // un corps qui meurt : la biomasse affichée retombe sous le seuil en moins d'une seconde, les veines disparaissent au tic suivant
  const vivantes = []; for (let a = 0; a < M.n; a++) vivantes.push(M.list[a]);
  sc.couper(60, 45, 200);
  assert.equal(M.n, 0);
  peau.tic(M);
  assert.equal(peau.mesures.veines, 0);
  for (let t = 0; t < 8; t++) peau.tic(M);
  for (const i of vivantes) assert.ok(peau.corps[4 * i] / 255 < REGLAGES_PEAU.seuilCorps, 'cellule ' + i);
});

test('le pouls bat en 6 s, calé sur les tics de la logique', () => {
  const sc = corpsA(0), M = sc.monde, peau = new Peau({ W: M.W, H: M.H });
  const phases = [];
  for (let t = 0; t < 120; t++) { sc.tic(); peau.tic(M); for (let k = 0; k < 6; k++) { peau.pas(); phases.push(peau.phase); } }
  assert.equal(REGLAGES_PEAU.periode, 360);
  for (let i = 360; i < phases.length; i++) assert.ok(Math.abs(phases[i] - phases[i - 360]) < 1e-9);
  assert.ok(Math.abs(phases[90] - phases[0] - 0.25) < 1e-9);
});

test('la forme : déplacements bornés, tirés à la graine, chaînes lissées ; courbe 0 rend la maille telle quelle', () => {
  const sc = corpsA(3000), M = sc.monde, { N } = M;
  const a = new Peau({ W: M.W, H: M.H, graine: 3 }), b = new Peau({ W: M.W, H: M.H, graine: 3 }), c = new Peau({ W: M.W, H: M.H, graine: 4 }), plat = new Peau({ W: M.W, H: M.H }, { courbe: 0 });
  for (const p of [a, b, c, plat]) p.tic(M, true);
  assert.deepEqual(a.forme, b.forme);                                  // la même graine, la même forme
  let diff = 0, chaines = 0, max = 0;
  for (let i = 0; i < N; i++) {
    const dx = (a.forme[4 * i] - 128) / 254, dy = (a.forme[4 * i + 1] - 128) / 254;
    max = Math.max(max, Math.hypot(dx, dy));
    if (a.forme[4 * i] !== c.forme[4 * i]) diff++;
    if (a.forme[4 * i + 2] === 255) chaines++;
    assert.equal(plat.forme[4 * i], 128); assert.equal(plat.forme[4 * i + 1], 128);
  }
  assert.ok(max <= REGLAGES_PEAU.courbeMax + 0.005, 'déplacement ' + max);   // deux centres voisins ne se croisent jamais
  assert.ok(diff > N / 2);                                             // une autre graine, une autre forme
  assert.equal(chaines, a.mesures.chaines); assert.ok(chaines > 100);
  // sans saut, la forme rejoint la nouvelle forme en douceur (pas de saut quand une veine naît ou meurt)
  const avant = Uint8Array.from(a.forme); sc.tic(); a.tic(M);
  let saut = 0; for (let i = 0; i < 4 * N; i += 4) saut = Math.max(saut, Math.abs(a.forme[i] - avant[i]) / 254);
  assert.ok(saut <= REGLAGES_PEAU.courbeSuit * 2 * REGLAGES_PEAU.courbeMax + 0.01, 'saut ' + saut);
});
