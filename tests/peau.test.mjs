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
  assert.ok(b[2] <= (x1 - x0 + 5) * c && b[3] <= (y1 - y0 + 5) * c);      // deux cellules de marge : la crête lissée déborde d'autant
  for (let t = 0; t < 30; t++) {
    sc.tic(); peau.tic(M);
    // les agents ne portent que la lumière (la dentelle est dessinée par la composition) : ils ne déposent rien dans la piste
    for (let s = 0; s < 2; s++) { assert.ok(peau.P.naitre[s] >= 0 && peau.P.naitre[s] <= 1); assert.ok(peau.P.dep[s] >= 0 && isFinite(peau.P.dep[s])); }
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

test('les ondes : écart borné et tiré à la graine, versEcran et versLogique inverses l\'un de l\'autre, courbe 0 : la maille telle quelle', () => {
  const W = 120, H = 90, c = 8;
  const a = new Peau({ W, H, graine: 3 }), b = new Peau({ W, H, graine: 3 }), d = new Peau({ W, H, graine: 4 }), plat = new Peau({ W, H }, { courbe: 0 });
  assert.deepEqual(Array.from(a.P.ondes), Array.from(b.P.ondes));              // la même graine, les mêmes ondes
  assert.notDeepEqual(Array.from(a.P.ondes), Array.from(d.P.ondes));           // une autre graine, d'autres ondes
  let max = 0, detMin = 9, aller = 0, retour = 0, moy = 0;
  const e = new Float64Array(6);
  for (let n = 0; n < 4000; n++) {
    const x = ((n * 0.6180339887) % 1) * W * c, y = ((n * 0.7548776662) % 1) * H * c;
    a.ecart(x, y, e);
    const l = Math.hypot(e[0], e[1]); max = Math.max(max, l); moy += l / 4000;
    detMin = Math.min(detMin, (1 + e[2]) * (1 + e[5]) - e[3] * e[4]);          // le pli : jamais (Jacobien de versLogique > 0)
    const [lx, ly] = a.versLogique(x, y), [ex, ey] = a.versEcran(lx, ly);
    aller = Math.max(aller, Math.hypot(ex - x, ey - y));
    const [sx, sy] = a.versEcran(x, y), [rx, ry] = a.versLogique(sx, sy);
    retour = Math.max(retour, Math.hypot(rx - x, ry - y));
    const [px, py] = plat.versEcran(x, y), [qx, qy] = plat.versLogique(x, y);
    assert.ok(px === x && py === y && qx === x && qy === y);
  }
  assert.ok(aller < 1e-6 && retour < 1e-6, `aller ${aller}, retour ${retour}`);
  assert.ok(detMin > 0.15, 'Jacobien ' + detMin);
  // chaque onde cisaille de ondeK au plus (amplitude × nombre d'onde) : l'écart reste sous 2,5 cellules, et courbe vraiment les droites
  for (let j = 0; j < 4; j++) { const o = a.P.ondes.subarray(4 * j, 4 * j + 4); assert.ok(Math.abs(o[3] * Math.hypot(o[0], o[1]) - REGLAGES_PEAU.ondeK) < 1e-6); }
  assert.ok(max < 2.5 * c && moy > 0.25 * c, `écart max ${max}, moyen ${moy}`);
  // la dérivée analytique est celle de l'écart (différences finies)
  const h = 1e-3, f = (x, y) => Array.from(a.ecart(x, y)).slice(0, 2);
  for (const [x, y] of [[100, 200], [517.3, 341.9], [800, 60]]) {
    a.ecart(x, y, e); const gx = f(x + h, y), gx0 = f(x - h, y), gy = f(x, y + h), gy0 = f(x, y - h);
    assert.ok(Math.abs((gx[0] - gx0[0]) / (2 * h) - e[2]) < 1e-6 && Math.abs((gy[0] - gy0[0]) / (2 * h) - e[3]) < 1e-6);
    assert.ok(Math.abs((gx[1] - gx0[1]) / (2 * h) - e[4]) < 1e-6 && Math.abs((gy[1] - gy0[1]) / (2 * h) - e[5]) < 1e-6);
  }
});

test('la dentelle : présence de toute cellule vivante, crête des veines (demi-largeur voulue), tissu hors des veines', () => {
  const sc = corpsA(1500), M = sc.monde, { W, N } = M;
  const peau = new Peau({ W: M.W, H: M.H, cell: 8, agents: 262144, finesse: 1 });
  peau.tic(M, true);
  assert.equal(peau.dentelle.length, N * 4); assert.equal(peau.orient.length, N * 4);
  let veines = 0, tissu = 0;
  for (let i = 0; i < N; i++) {
    const p = peau.dentelle[4 * i], A = peau.dentelle[4 * i + 1], B = peau.dentelle[4 * i + 2], T = peau.dentelle[4 * i + 3];
    if (!M.alive[i]) { assert.equal(p, 0); assert.equal(T, 0); continue; }
    assert.equal(p, 255, 'toute cellule vivante est présente, quelle que soit sa biomasse');
    assert.ok(B <= A + 1);
    if (peau.corps[4 * i + 1] > 0) assert.ok(A > 0, 'une cellule à veine porte la crête');
    if (A > 0) { veines++; assert.equal(T, 0); const so = peau.orient[4 * i] + peau.orient[4 * i + 1] + peau.orient[4 * i + 2] + peau.orient[4 * i + 3]; assert.ok(Math.abs(so - A) <= 3, `orientations ${so} pour ${A}`); }
    else { tissu++; assert.equal(T, 255); }
  }
  assert.ok(veines > 50 && tissu > 3, `${veines} veines, ${tissu} tissu`);
  // l'amplitude croît avec la force ; la ligne de niveau seuilCrete d'une rangée droite de cellules passe à la demi-largeur voulue
  const R = REGLAGES_PEAU, bs = x => { x = Math.abs(x); return x < 1 ? 2 / 3 - x * x + 0.5 * x ** 3 : x < 2 ? (2 - x) ** 3 / 6 : 0; };
  let prec = 0;
  for (let a = 0; a <= 1.0001; a += 0.05) {
    const A = peau.amplitude(a), h = R.creteMin + (R.creteMax - R.creteMin) * Math.pow(Math.min(a, 1), R.creteExp);
    assert.ok(A >= prec - 1e-12); prec = A;
    assert.ok(Math.abs(A * bs(h) - peau.seuilCrete) < 1e-9, 'a = ' + a);
  }
  assert.ok(Math.abs(peau.amplitude(1) - 1) < 1e-12);
});
