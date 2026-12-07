// Essais des structures sur des parties du corps porté (partie de référence, scène avec obstacle ; bruitLongueur 0 et
// 0,15) et sur des graphes maillés : invariants de l'extraction étape par étape (topologie gardée par l'amincissement et
// l'élagage, squelette mince, sections conservées, degrés et segments), faces = cycles du squelette, ponts et
// charnières contre la force brute ; déterminisme des événements (deux parties, instantané restauré) ; les
// structures ne changent rien au corps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avancer, ordre, instantane, restaurer, empreinteMonde } from '../src/logique/monde.js';
import { empreinte } from '../src/logique/alea.js';
import { creerJoueurPrototype } from '../src/logique/scenes.js';
import { preparer, analyser, reconnaitre } from '../src/logique/structures/installation.js';
import { balayer, masqueBrut, fermer, ancrer, sections, amincir, elaguer, tracer, assembler, SUPPR } from '../src/logique/structures/extraction.js';
import { lireStructures } from '../src/logique/structures/index.js';
import { sceneJeu, sceneObstacle, mondeMaille, comparerTarjan } from './aides-structures.mjs';

// composantes 8-connexes du masque (m ≠ 0) et trous (composantes 4-connexes du fond qui ne touchent pas le bord)
function topologie(m, L, H) {
  const N = L * H, lab = new Uint8Array(N), pile = new Int32Array(N); let comp = 0, trous = 0;
  for (let i = 0; i < N; i++) {
    if (lab[i]) continue;
    const fg = m[i] !== 0; let sp = 0, bord = false; pile[sp++] = i; lab[i] = 1;
    while (sp) {
      const c = pile[--sp], x = c % L, y = (c / L) | 0;
      if (x === 0 || y === 0 || x === L - 1 || y === H - 1) bord = true;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if ((!dx && !dy) || (!fg && dx && dy)) continue;
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= L || yy >= H) continue;
        const j = yy * L + xx; if (lab[j] || (m[j] !== 0) !== fg) continue; lab[j] = 1; pile[sp++] = j;
      }
    }
    if (fg) comp++; else if (!bord) trous++;
  }
  return { comp, trous };
}
const code8 = (m, q, L) => (m[q - L] ? 1 : 0) | (m[q - L + 1] ? 2 : 0) | (m[q + 1] ? 4 : 0) | (m[q + L + 1] ? 8 : 0) | (m[q + L] ? 16 : 0) | (m[q + L - 1] ? 32 : 0) | (m[q - 1] ? 64 : 0) | (m[q - L - 1] ? 128 : 0);
function simples(X, sauf) { let n = 0; for (let k = 0; k < X.nMask; k++) { const q = X.Lmask[k]; if (X.m[q] === 1 && q !== sauf && SUPPR[code8(X.m, q, X.L)]) n++; } return n; }
function sommeSections(X) { const s = [0, 0, 0, 0, 0]; for (let k = 0; k < X.nMask; k++) { const q = X.Lmask[k]; if (X.m[q]) for (let j = 0; j < 5; j++) s[j] += X.X5[5 * q + j]; } return s; }

/**
 * Passe des structures faite étape par étape, avec les invariants vérifiés entre les étapes ; `bilan` compte les passes,
 * les faces et les passes comparées à la force brute (une sur `tousLes`).
 */
function passeSondee(monde, bilan, tousLes = 3) {
  const X = monde.travail.structures, orgs = ordre(monde), L = monde.L, H = monde.H;
  for (const org of orgs) {
    const quoi = `tic ${monde.tic}`;
    preparer(monde, X, org);
    balayer(monde, X); masqueBrut(monde, X); fermer(monde, X); ancrer(monde, X); sections(monde, X);
    const t0 = topologie(X.m, L, H), s0 = sommeSections(X);
    amincir(monde, X);
    assert.deepEqual(topologie(X.m, L, H), t0, `${quoi} : l'amincissement garde composantes et trous`);
    assert.equal(simples(X, -1), 0, `${quoi} : plus aucune cellule supprimable après l'amincissement`);
    const s1 = sommeSections(X);
    for (let j = 0; j < 5; j++) assert.ok(Math.abs(s1[j] - s0[j]) <= 1e-9 * (1 + Math.abs(s0[j])), `${quoi} : section ${j} conservée (${s0[j]} → ${s1[j]})`);
    elaguer(monde, X);
    assert.equal(topologie(X.m, L, H).trous, t0.trous, `${quoi} : l'élagage garde les trous`);
    assert.equal(simples(X, X.coeurSq), 0, `${quoi} : le squelette élagué reste mince (cœur excepté)`);
    tracer(monde, X); assembler(monde, X);
    let sd = 0; for (let v = 0; v < X.nN; v++) { sd += X.nDeg[v]; assert.equal(X.nType[v] === 2, X.nSite[v] >= 0, `${quoi} : type gisement ⇔ site`); }
    assert.equal(sd, 2 * X.nS, `${quoi} : somme des degrés = 2 × segments`); assert.equal(X.adjDeb[X.nN], 2 * X.nS, `${quoi} : listes d'adjacence complètes`);
    const vu = new Set();
    for (let s = 0; s < X.nS; s++) for (let c = X.scDeb[s]; c < X.scFin[s]; c++) {
      const q = X.segCells[c]; assert.ok(!vu.has(q), `${quoi} : une cellule dans un seul segment`); vu.add(q);
      assert.ok(X.m[q] === 1 && X.deg[q] === 2 && X.noeud[q] < 0, `${quoi} : cellule de segment (m 1, degré 2, pas un nœud)`);
    }
    analyser(monde, X);
    if (!X.debordeFaces) assert.equal(X.nF, X.nS - X.nN + X.nComp, `${quoi} : faces = cycles du squelette`);
    if (bilan.passes % tousLes === 0) { comparerTarjan(X, quoi); bilan.brute++; }
    bilan.passes++; bilan.faces += X.nF; if (X.nF > bilan.facesMax) bilan.facesMax = X.nF;
    reconnaitre(monde, X, org);
  }
}
function sonder(monde, bilan) { monde.etapes.find(e => e.nom === 'structures').fonction = m => passeSondee(m, bilan); }

for (const [nom, scene, graine, bruit] of [['partie de référence', sceneJeu, 7, 0], ['scène avec obstacle', sceneObstacle, 8, 0.15], ['partie de référence', sceneJeu, 9, 0.15]]) {
  test(`structures : invariants de l'extraction, faces = cycles, Tarjan = force brute (${nom}, graine ${graine}, bruitLongueur ${bruit}, 300 s)`, () => {
    const { monde, org, joueur } = scene({ graine, bruitLongueur: bruit }), bilan = { passes: 0, brute: 0, faces: 0, facesMax: 0 };
    sonder(monde, bilan);
    for (let t = 0; t < 3000; t++) { joueur.tic(); avancer(monde); monde.evenements.length = 0; }
    assert.equal(bilan.passes, 300); assert.equal(bilan.brute, 100);
    assert.ok(org.n > 300, `le corps a poussé (${org.n} cellules)`);
    assert.ok(monde.travail.structures.nS >= 5, `un réseau s'est formé (${monde.travail.structures.nS} segments)`);
  });
}

// Démentis par le nœud entier (cahier du jalon 1, § 7.4, restes du contrôle des structures) : aucune charnière en sursis
// n'est affichée sur une boucle observée qui passe par le nœud de son gisement, ni l'inverse. Le nœud est lu dans les
// tableaux de l'extraction de la même passe, sans l'aide du suivi : le disque de son site (ou sa cellule) et les cellules
// des proto-nœuds qu'il a absorbés ; une boucle y passe quand l'une de ses cellules est à au plus une cellule de l'une
// d'elles. Le contrôle l'avait vu sur la graine 8 (CH1, tics 5 059 et 5 069) ; l'essai dessiné qui le reproduit est dans
// structures-suivi.test.mjs.
for (const graine of [7, 8, 9]) {
  test(`structures : obstacle, graine ${graine}, 600 s : aucune charnière en sursis affichée sur une boucle observée qui passe par le nœud de son gisement, ni l'inverse`, () => {
    const { monde, org, joueur } = sceneObstacle({ graine }), L = monde.L, X = monde.travail.structures, sortie = [];
    const cellulesNoeud = z => {
      const g = X.siteCentre[z], c = new Set([z]); let v = -1;
      if (g >= 0) { for (let k = X.siteDeb[g]; k < X.siteDeb[g + 1]; k++) c.add(X.siteCells[k]); for (let u = 0; u < X.nN; u++) if (X.nSite[u] === g) v = u; }
      else { const a = X.noeud[z]; if (a >= 0 && a < X.nProto && X.pnCell[a] === z) v = X.pnId[a]; }
      if (v >= 0) for (let a = 0; a < X.nProto; a++) if (X.pnId[a] === v && X.pnCell[a] >= 0) c.add(X.pnCell[a]);
      return [...c];
    };
    const passePar = (cellules, noeud) => cellules.some(i => noeud.some(q => Math.abs(i % L - q % L) <= 1 && Math.abs(((i / L) | 0) - ((q / L) | 0)) <= 1));
    let passes = 0, paires = 0, parLeNoeud = 0, unEnSursis = 0; const contradictions = [];
    while (monde.tic < 6000) {
      joueur.tic(); avancer(monde); monde.evenements.length = 0;
      if (monde.tic % 10 !== 2) continue;           // juste après la passe de l'organisme 1 (tic ≡ 1)
      passes++;
      const n = lireStructures(monde, org, sortie), V = sortie.slice(0, n);
      const B = V.filter(s => s.type === 'boucle'), C = V.filter(s => s.type === 'charniere');
      for (const c of C) {
        const noeud = cellulesNoeud(c.cellules[0]);
        for (const b of B) {
          paires++; const sursis = (c.manques > 0) !== (b.manques > 0), par = passePar(b.cellules, noeud);
          parLeNoeud += par ? 1 : 0; unEnSursis += sursis ? 1 : 0;
          if (sursis && par) contradictions.push(`tic ${monde.tic - 1} : ${c.id} (absente ${c.manques}) et ${b.id} (absente ${b.manques})`);
        }
      }
    }
    assert.equal(passes, 600);
    assert.ok(parLeNoeud > 0, `des boucles affichées passent par le nœud d'une charnière affichée (${paires} paires, ${parLeNoeud} par le nœud, ${unEnSursis} dont l'une en sursis)`);
    assert.deepEqual(contradictions, [], `graine ${graine} : ${contradictions.length} paires en contradiction`);
  });
}

test('structures : graphes maillés (pas 8, 6, 5 ; arêtes basculées à chaque passe) : invariants, faces = cycles, Tarjan = force brute', () => {
  for (const S of [8, 6, 5]) {
    const d = mondeMaille({ L: 120, H: 90, R: 30, S }), bilan = { passes: 0, brute: 0, faces: 0, facesMax: 0 };
    for (let k = 0; k < 15; k++) { d.monde.tic += 10; d.basculer(30); passeSondee(d.monde, bilan, 1); d.monde.evenements.length = 0; }
    assert.ok(bilan.facesMax >= 20, `pas ${S} : graphe maillé (${bilan.facesMax} faces au plus)`);
    assert.equal(bilan.brute, 15);
  }
  // le graphe maillé du contradicteur, en grand (près de 10 000 cellules, pas 5) : deux passes
  const d = mondeMaille({ S: 5 }), bilan = { passes: 0, brute: 0, faces: 0, facesMax: 0 };
  for (let k = 0; k < 2; k++) { d.monde.tic += 10; d.basculer(40); passeSondee(d.monde, bilan, 1); }
  assert.ok(d.org.n > 9000 && bilan.facesMax > 300, `grand graphe maillé (${d.org.n} cellules, ${bilan.facesMax} faces)`);
});

// ------------------------------------------------------------------------------------------------- déterminisme

const versJSON = s => JSON.stringify(s, (k, v) => ArrayBuffer.isView(v) ? { __t: v.constructor.name, v: Array.from(v) } : v);
const depuisJSON = t => JSON.parse(t, (k, v) => v && v.__t ? new globalThis[v.__t](v.v) : v);
function jouer(monde, joueur, tics, journal) {
  for (let t = 0; t < tics; t++) {
    joueur.tic(); avancer(monde);
    for (const e of monde.evenements) if (e.type === 'structure') journal.push(JSON.stringify(e));
    monde.evenements.length = 0;
  }
}

test('structures : déterminisme des événements (deux parties identiques ; un instantané restauré continue à l\'identique)', () => {
  const a = sceneJeu({ graine: 7 }), b = sceneJeu({ graine: 7 }), ja = [], jb = [];
  jouer(a.monde, a.joueur, 2000, ja); jouer(b.monde, b.joueur, 2000, jb);
  assert.ok(ja.length >= 10, `des événements (${ja.length})`);
  assert.deepEqual(jb, ja);
  // instantané à 200 s, restauré (par JSON) dans un monde neuf aux mêmes règles : 60 s identiques, événements compris
  const photo = versJSON(instantane(a.monde)), suite = [], empreintes = [];
  for (let s = 0; s < 60; s++) { jouer(a.monde, a.joueur, 10, suite); empreintes.push(empreinteMonde(a.monde)); }
  const neuf = sceneJeu({ graine: 99 }); restaurer(neuf.monde, depuisJSON(photo));
  const joueur2 = creerJoueurPrototype(neuf.monde, neuf.monde.organismes[1]), suite2 = [], empreintes2 = [];
  for (let s = 0; s < 60; s++) { jouer(neuf.monde, joueur2, 10, suite2); empreintes2.push(empreinteMonde(neuf.monde)); }
  assert.ok(suite.length >= 1, `des événements après la restauration (${suite.length})`);
  assert.deepEqual(suite2, suite); assert.deepEqual(empreintes2, empreintes);
});

test('structures : la reconnaissance ne change rien au corps (mêmes champs du corps avec et sans elle)', () => {
  const avec = sceneJeu({ graine: 8 }), sans = sceneJeu({ graine: 8, regles: { structures: false } });
  assert.ok(!sans.monde.travail?.structures && !('masqueVeine' in sans.monde), 'sans structures : ni travail ni champ');
  const corps = m => {
    const parties = [m.tic, m.alea.etat, m.brule, m.apporte];
    for (const c of sans.monde.champs) { if (c.nutriment) parties.push(...m[c.nom]); else parties.push(m[c.nom]); }
    for (let id = 1; id < m.organismes.length; id++) { const o = m.organismes[id]; parties.push(o.n, o.liste.subarray(0, o.n), o.etat); for (const c of sans.monde.champsOrganisme) parties.push(o[c.nom]); }
    return empreinte(...parties);
  };
  for (let s = 0; s < 150; s++) {
    for (let t = 0; t < 10; t++) { avec.joueur.tic(); avancer(avec.monde); sans.joueur.tic(); avancer(sans.monde); }
    assert.equal(corps(avec.monde), corps(sans.monde), `corps identique à ${avec.monde.tic} tics`);
  }
});
