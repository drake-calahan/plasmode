// La peau par souche (cahier du J2, § 7.8, tâche 3 ; J2-61 b, C11 du J2), sous Node :
//   - l'adaptateur ne pose plus « vivant = propriétaire 1 » : toute cellule vivante d'un organisme (champ 3, 1 à 4) passe au
//     pilote avec son numéro, et le pilote reçoit, pour chaque organisme, sa souche, sa période et sa phase (champ 23) ;
//   - la palette suit le champ Propriétaire : la texture forme porte, par cellule, l'organisme (R) et sa souche (G), étendus
//     de deux cellules autour du corps (la marge du masque) ;
//   - la phase suit le champ 23 : chaque organisme bat à son propre battement (P.battements) ;
//   - Azur a ses stries fines (P.stries), le joueur n'en a pas.
// La trame du J2 porte le champ 23 depuis la tâche 1 du lot 0a ; le lecteur le lira au lot I (vue.souches) : ici la vue du
// lecteur reçoit cette partie à la main, lue à son décalage (trame-format.js), comme le fera le lecteur.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerPartie, avancerPartie, prendreTrame, rendreTrame, mondeDe } from '../src/jeu/partie.js';
import { creerLecteur, disposition, SO_LARGEUR, SO_NUMERO, SO_SOUCHE, SO_PERIODE, SO_PHASE, SOUCHE_AZUR } from '../src/interface/lecteur-trame.js';
import { creerAdaptateur } from '../src/peau/adaptateur.js';
import { Peau } from '../src/v2/peau.js';

function vueContact(tics = 200) {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, tics);
  const t = prendreTrame(P), vue = creerLecteur().lire(t.buffer), d = disposition(vue.W, vue.H).parties.souches;
  if (!vue.souches) vue.souches = new Int32Array(t.buffer, d.decalage, d.nombre);
  return { P, t, vue };
}

test('adaptateur : toute cellule vivante passe au pilote avec le numéro de son organisme (champ 3), et chaque souche avec sa période et sa phase (champ 23)', () => {
  const { P, t, vue } = vueContact(), A = creerAdaptateur(vue.W, vue.H), c = A.remplir(vue), M = mondeDe(P);
  const vus = [0, 0, 0, 0, 0];
  for (let i = 0; i < vue.N; i++) {
    const pr = vue.proprio[i], attendu = pr >= 1 && pr <= 4 ? pr : 0;
    assert.equal(c.alive[i], attendu, `alive ${i}`);
    vus[attendu]++;
    if (attendu > 1) assert.equal(c.m[i], Math.fround(M.m[i]), `biomasse d'une cellule d'Azur ${i}`);
  }
  assert.ok(vus[1] > 20 && vus[2] > 10, `joueur ${vus[1]}, Azur ${vus[2]}`);
  for (let r = 0; r < 4; r++) {
    const o = vue.souches[SO_LARGEUR * r + SO_NUMERO];
    if (o < 1) continue;
    assert.equal(c.souche[o], vue.souches[SO_LARGEUR * r + SO_SOUCHE]);
    assert.equal(c.periode[o], vue.souches[SO_LARGEUR * r + SO_PERIODE]);
    assert.equal(c.phase[o], vue.souches[SO_LARGEUR * r + SO_PHASE]);
  }
  assert.equal(c.souche[2], SOUCHE_AZUR);
  rendreTrame(P, t.buffer);
});

test('pilote : la palette suit le propriétaire (forme R organisme, G souche, étendus à deux cellules), Azur a ses stries fines', () => {
  const { vue } = vueContact(), A = creerAdaptateur(vue.W, vue.H), c = A.remplir(vue);
  const peau = new Peau({ W: vue.W, H: vue.H, cell: 8, agents: 4096, finesse: 1 });
  peau.tic(c, true);
  const W = vue.W;
  let azur = 0, marge = 0;
  for (let i = 0; i < vue.N; i++) {
    if (c.alive[i]) {
      assert.equal(peau.forme[4 * i], c.alive[i], `organisme ${i}`);
      assert.equal(peau.forme[4 * i + 1], c.souche[c.alive[i]], `souche ${i}`);
      if (c.alive[i] === 2) azur++;
      continue;
    }
    // une cellule morte dont seules des cellules d'Azur sont à une cellule près : elle prend Azur
    const x = i % W, y = (i - x) / W, autour = new Set();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < vue.H && c.alive[v * W + u]) autour.add(c.alive[v * W + u]); }
    if (autour.size === 1 && autour.has(2)) { assert.equal(peau.forme[4 * i], 2, `marge d'Azur ${i}`); marge++; }
    // loin de tout corps (plus de deux cellules) : rien
    let loin = true;
    for (let dy = -2; dy <= 2 && loin; dy++) for (let dx = -2; dx <= 2; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < vue.H && c.alive[v * W + u]) { loin = false; break; } }
    if (loin) assert.equal(peau.forme[4 * i], 0, `loin ${i}`);
  }
  assert.ok(azur > 10 && marge > 0, `${azur} cellules d'Azur, ${marge} de sa marge`);
  peau.pas();
  assert.ok(peau.P.stries[1] > 0, 'Azur (organisme 2) a des stries');
  assert.equal(peau.P.stries[0], 0, 'le joueur n\'en a pas');
  assert.equal(peau.P.souches[0], 1); assert.equal(peau.P.souches[1], SOUCHE_AZUR);
});

test('pilote : chaque organisme bat à son propre battement, réglé par la période et la phase du champ 23', () => {
  const W = 8, H = 4, N = W * H;
  const corps = { W, H, tick: 0, alive: new Uint8Array(N), m: new Float32Array(N).fill(0.8), D: new Float32Array(4 * N), Q: new Float32Array(4 * N),
    phi: new Float32Array(N), souche: new Uint8Array(5), periode: new Int32Array(5), phase: new Int32Array(5) };
  for (let i = 0; i < N; i++) corps.alive[i] = i % W < 4 ? 1 : 2;
  corps.souche.set([0, 1, 2, 0, 0]); corps.periode.set([0, 60, 60, 0, 0]); corps.phase.set([0, 0, 30, 0, 0]);
  const peau = new Peau({ W, H, cell: 8, agents: 1024, finesse: 1 });
  const bat = (tic, sous, per, ph) => { const L = 6 * per, k = (((tic - ph) * 6 + sous) % L + L) % L; return Math.sin(2 * Math.PI * k / L); };
  for (const tick of [100, 115, 137]) {
    corps.tick = tick; peau.tic(corps, true);
    for (let s = 0; s < 6; s++) {
      peau.pas();
      assert.ok(Math.abs(peau.P.battements[0] - bat(tick, s, 60, 0)) < 1e-6, `joueur, tic ${tick}, pas ${s}`);
      assert.ok(Math.abs(peau.P.battements[1] - bat(tick, s, 60, 30)) < 1e-6, `Azur, tic ${tick}, pas ${s}`);
    }
  }
  // une demi-période d'écart : les deux battements sont opposés
  corps.tick = 200; peau.tic(corps, true); peau.pas();
  assert.ok(Math.abs(peau.P.battements[0] + peau.P.battements[1]) < 1e-6);
  // une autre période (l'allèle Rythme) : Azur à 45 tics
  corps.periode[2] = 45; corps.tick = 260; peau.tic(corps, true); peau.pas();
  assert.ok(Math.abs(peau.P.battements[1] - bat(260, 0, 45, 30)) < 1e-6);
});

test('pilote : sans souches (la page d\'essai, le corps du J1), le battement est celui d\'avant (60 tics, calé sur le tic)', () => {
  const W = 6, H = 3, N = W * H;
  const corps = { W, H, tick: 0, alive: new Uint8Array(N).fill(1), m: new Float32Array(N).fill(0.8), D: new Float32Array(4 * N), Q: new Float32Array(4 * N), phi: new Float32Array(N) };
  const peau = new Peau({ W, H, cell: 8, agents: 1024, finesse: 1 });
  for (const tick of [0, 37, 600]) {
    corps.tick = tick; peau.tic(corps, true);
    for (let s = 0; s < 6; s++) {
      const P = peau.pas(), ph = ((tick * 6 + s) % 360) / 360, sn = Math.sin(2 * Math.PI * ph);
      assert.equal(P.pouls[3], Math.fround(0.5 + 0.5 * sn), `systole, tic ${tick}`);   // au bit près : le calcul d'avant
      assert.ok(Math.abs(P.battements[0] - sn) < 1e-6);                 // battements est en Float32
      assert.equal(peau.forme[1], 1);
    }
  }
});
