// Le fantôme (cahier du jalon 2, § 6.3, § 3.3 ; lot F) : src/jeu/fantome.js.
// Tâche 1 — le fantôme par la jumelle : lancerFantome copie l'état dans la jumelle de 0a (copierDans), sans allocation ;
// le fantôme complet rend au tic près ce que la partie rend après la commande ; annulerFantome laisse la partie intacte ;
// restaurerPartie n'est jamais appelé.
// Tâche 3 — effet direct, écriture, rivales : les bits 0 et 1 du champ 22 publiés au lancement, avant tout tic ; le champ
// 31 (statut, progression, code, addition, morts, chutes, Humeur) ; seules les cellules du joueur et les révélées ; l'effet
// sur l'Humeur ; les rivales sans décision nouvelle ; une commande refusée rend son code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { empreinteMonde } from '../src/logique/monde.js';
import {
  creerPartie, avancerPartie, soumettreJoueur, soumettreAutomate, empreintePartie, mondeDe, etatPartie, journal,
  prendreTrame, rendreTrame,
} from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, resultatFantome, annulerFantome, ecrireFantome } from '../src/jeu/fantome.js';
import { disposition } from '../src/logique/trame-format.js';
import { COMMANDES } from '../src/logique/commandes.js';

const ALLOC = fileURLToPath(new URL('./aides/allocations-fantome.mjs', import.meta.url));

// ---------------------------------------------------------------------------------------------------------------- aides

// La scène duelMiroir (§ 2.2), un Appel de chaque organisme vers le centre au tic 0, jouée t tics (J2-30 : ses états).
export function duel(t = 1200, graine = 1) {
  const P = creerPartie({ scene: 'duelMiroir' }, { graine });
  soumettreJoueur(P, { type: 'appeler', x: 59, y: 59 });
  soumettreAutomate(P, 2, { type: 'appeler', x: 60, y: 59 });
  avancerPartie(P, t, { auDela: true });
  return P;
}

// Une coupe à travers le corps du joueur, perpendiculaire à l'axe du cœur vers sa cellule la plus lointaine, aux 6/10
// de cet axe : de quoi ôter des cellules et en délier d'autres.
export function coupeTravers(P, org = 1, part = 0.6) {
  const m = mondeDe(P), o = m.organismes[org], L = m.L, h = o.etat.coeurs[0].cellule, hx = h % L, hy = (h / L) | 0;
  let f = -1, d2 = -1;
  for (let a = 0; a < o.n; a++) { const i = o.liste[a], dx = i % L - hx, dy = ((i / L) | 0) - hy, d = dx * dx + dy * dy; if (d > d2 || (d === d2 && i < f)) { d2 = d; f = i; } }
  const fx = f % L, fy = (f / L) | 0, cx = Math.round(hx + part * (fx - hx)), cy = Math.round(hy + part * (fy - hy));
  const n = Math.hypot(fx - hx, fy - hy) || 1, px = -(fy - hy) / n, py = (fx - hx) / n;
  return { type: 'couper', x0: Math.round(cx - 6 * px), y0: Math.round(cy - 6 * py), x1: Math.round(cx + 6 * px), y1: Math.round(cy + 6 * py) };
}

// Les termes exacts (S) que le bilan tire des cumuls de l'organisme (bilan.js, bilanPouls) : Revenu, Entretien, Pertes,
// Échanges ; le fantôme rend leur variation sur son pouls.
export function termesS(m, id = 1) {
  const o = m.organismes[id], cu = o.etat.cumul, cx = o.etatJ2.contact, k = 0;
  const R = cu.extrait[k], E = 0 - (cu.entretien[k] + cu.pompe[k]);
  const Pe = 0 - (cu.pertes[k] + cu.faim[k] + cu.perissable[k] + cu.tropPlein[k] + cu.gaspille[k] + cu.detritus[k] + cx.sol[k]);
  const X = cx.recu[k] - cx.cede[k] - cu.depense[k] + cx.sol[k];
  return [R, E, Pe, X];
}

export function finir(F) { let r; for (let a = 0; a < 1000; a++) { r = avancerFantome(F, 1e9); if (r.fini) return r; } throw new Error('fantôme sans fin'); }

// ------------------------------------------------------------------------------------------------------- tâche 1

test('fantôme : lancerFantome passe par la jumelle, créée une fois par partie et resservie', () => {
  const P = duel(600);
  const F1 = lancerFantome(P, null, { mode: 'complet' });
  assert.ok(F1.jumelle && F1.jumelle.monde, 'la poignée porte la jumelle');
  assert.notEqual(F1.jumelle.monde, mondeDe(P), 'la jumelle n\'est pas le monde de la partie');
  annulerFantome(F1);
  const F2 = lancerFantome(P, coupeTravers(P), { mode: 'complet' });
  assert.equal(F2.jumelle, F1.jumelle, 'la même jumelle, allouée une fois');
  annulerFantome(F2);
  const Q = duel(300);
  const F3 = lancerFantome(Q, null, { mode: 'complet' });
  assert.notEqual(F3.jumelle, F1.jumelle, 'une jumelle par partie');
});

test('fantôme complet : sans commande, il rend au tic près ce que la partie rend en 60 tics', () => {
  const P = duel(900);
  const F = lancerFantome(P, null, { mode: 'complet' });
  finir(F);
  avancerPartie(P, 60, { auDela: true });
  assert.equal(empreinteMonde(F.jumelle.monde), empreintePartie(P));
});

test('fantôme complet : il rend au tic près ce que la partie rend après la commande (coupe ; addition, morts)', () => {
  for (const [t, graine] of [[1200, 1], [1500, 2]]) {
    const P = duel(t, graine), m = mondeDe(P), c = coupeTravers(P);
    const avant = Uint8Array.from(m.proprio), t0 = termesS(m);
    // (refondu, décision 172 c, point 1 : l'aperçu ne compte plus que ce que l'acte change. Forme d'avant : `vus` égal à toutes les cellules
    // du joueur que la partie a perdues ; elles sont maintenant ses morts, plus celles qui meurent aussi sans la commande)
    const S = lancerFantome(P, null, { mode: 'complet' }); finir(S);
    const sans = Uint8Array.from(S.jumelle.monde.proprio); annulerFantome(S);
    const F = lancerFantome(P, c, { mode: 'complet' });
    const r0 = avancerFantome(F, 0);
    assert.equal(r0.fini, false, 'un fantôme de 60 tics ne finit pas en un appel de budget nul');
    finir(F);
    soumettreJoueur(P, c);
    avancerPartie(P, 60, { auDela: true });
    assert.equal(empreinteMonde(F.jumelle.monde), empreintePartie(P), `graine ${graine} : même empreinte que la partie`);
    const R = resultatFantome(F), t1 = termesS(m);
    const att = { revenu: t1[0] - t0[0], entretien: t1[1] - t0[1], pertes: t1[2] - t0[2], echanges: t1[3] - t0[3] };
    att.surplus = att.revenu + att.entretien + att.pertes + att.echanges;
    for (const k of Object.keys(att)) assert.ok(Math.abs(R.addition[k] - att[k]) <= 1e-9, `${k} : ${R.addition[k]} pour ${att[k]}`);
    // les cellules du joueur qui meurent dans le fantôme sont celles que la partie a perdues
    const morts = [];
    for (let i = 0; i < m.N; i++) if (avant[i] === 1 && m.proprio[i] !== 1) morts.push(i);
    assert.ok(morts.length > 0, 'la coupe ôte des cellules');
    const vus = R.morts.filter(i => avant[i] === 1), autres = morts.filter(i => sans[i] !== 1);
    assert.ok(vus.length > 0, 'l\'aperçu les montre');
    assert.deepEqual([...vus, ...autres].sort((a, b) => a - b), morts, 'les morts du joueur');
  }
});

test('fantôme : annulerFantome laisse la partie intacte (empreinte, tic, journal), en cours ou fini', () => {
  const P = duel(1200), e0 = empreintePartie(P), tic0 = etatPartie(P).tic, j0 = journal(P).length;
  const F = lancerFantome(P, coupeTravers(P), { mode: 'complet' });
  avancerFantome(F, 0); avancerFantome(F, 0);
  annulerFantome(F);
  assert.equal(empreintePartie(P), e0); assert.equal(etatPartie(P).tic, tic0); assert.equal(journal(P).length, j0);
  assert.equal(avancerFantome(F, 1e9).fini, true, 'un fantôme annulé est fini');
  const G = lancerFantome(P, coupeTravers(P), { mode: 'local' });
  finir(G); annulerFantome(G);
  assert.equal(empreintePartie(P), e0); assert.equal(etatPartie(P).tic, tic0); assert.equal(journal(P).length, j0);
  // la partie reprend comme si rien n'avait eu lieu
  const Q = duel(1200);
  avancerPartie(P, 30, { auDela: true }); avancerPartie(Q, 30, { auDela: true });
  assert.equal(empreintePartie(P), empreintePartie(Q));
});

test('fantôme : restaurerPartie n\'est jamais appelé ; la trame ne s\'écrit que par republierTrame', () => {
  const src = readFileSync(new URL('../src/jeu/fantome.js', import.meta.url), 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/restaurerPartie|restaurer\s*\(/.test(src), 'aucun appel de restauration');
  assert.ok(!/ecrireTrame|creerEcrivain/.test(src), 'aucune écriture de trame hors de republierTrame');
  assert.ok(/copierDans/.test(src) && /avancerJumelle/.test(src), 'copierDans et avancerJumelle');
});

test('fantôme : lancerFantome n\'alloue rien (200 lancements, processus à part)', () => {
  const r = spawnSync(process.execPath, ['--expose-gc', '--no-concurrent-recompilation', ALLOC, '200'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const m = JSON.parse(r.stdout.trim().split('\n').pop());
  assert.ok(m.nouveaux <= 1024, `lancerFantome alloue ${m.nouveaux} octets sur 200 lancements`);
  assert.equal(m.ramassages, 0);
});

// ------------------------------------------------------------------------------------------------------- tâche 2
// Le fantôme local (§ 6.3) : la région de l'acte, et 12 cellules de marge (distance du § 0, murs bloquants) ; au-delà de
// 1 500 cellules vivantes dans la région, le fantôme complet, avec sa progression ; φ figé au bord.

import { creerDistances, LOIN, PAS, DIAGONALE } from '../src/logique/distances.js';

// les cellules à au plus `cellules` cellules (chanfrein 5-7, murs bloquants) des sources marquées dans `graines`
function dilater(m, graines, cellules) {
  const D = creerDistances(m.L, m.H), s = [];
  for (let i = 0; i < m.N; i++) if (graines[i]) s.push(i);
  const r = new Uint8Array(m.N);
  if (s.length === 0) return r;
  D.calculer(m.mur, Int32Array.from(s), s.length, cellules * PAS);
  for (let i = 0; i < m.N; i++) if (D.dist[i] <= cellules * PAS) r[i] = 1;
  return r;
}

// les cellules de chaque organisme reliées à un de ses cœurs (pas ouverts, comme composerCorps)
import { ouverte } from '../src/logique/monde.js';
function relies(m) {
  const r = new Uint8Array(m.N), file = [];
  for (let o = 1; o < m.organismes.length; o++) for (const H of m.organismes[o].etat.coeurs) if (H.cellule >= 0 && m.proprio[H.cellule] === o && !r[H.cellule]) { r[H.cellule] = 1; file.push(H.cellule); }
  while (file.length) { const i = file.pop(); for (let d = 0; d < 8; d++) { const j = i + m.voisin[d]; if (!r[j] && m.proprio[j] === m.proprio[i] && ouverte(m, i, d)) { r[j] = 1; file.push(j); } } }
  return r;
}

// le chemin du § 0 de la cellule a vers la cellule b (murs bloquants, cellules étrangères franchissables ; au pas, la
// voisine d'indice le plus petit sur un plus court chemin)
function chemin(m, a, b) {
  const D = creerDistances(m.L, m.H); D.calculer(m.mur, Int32Array.of(b), 1);
  const c = [a]; let i = a;
  while (D.dist[i] > 0) {
    let s = -1;
    for (let d = 0; d < 8; d++) { const j = i + m.voisin[d]; if (m.mur[j] || D.dist[j] >= LOIN) continue; if (D.dist[j] + (d < 4 ? PAS : DIAGONALE) === D.dist[i] && (s < 0 || j < s)) s = j; }
    if (s < 0) break; i = s; c.push(i);
  }
  return c;
}

const compte = r => r.reduce((s, v) => s + (v ? 1 : 0), 0);
const egaux = (a, b, quoi) => { for (let i = 0; i < a.length; i++) if ((a[i] ? 1 : 0) !== (b[i] ? 1 : 0)) assert.fail(`${quoi} : cellule ${i} attendue ${b[i] ? 1 : 0}`); };

test('fantôme local, couper : la région est la branche aval du point touché (coupées et déliées) et 12 cellules de marge', () => {
  const P = duel(1200), m = mondeDe(P), c = coupeTravers(P);
  // la coupe jouée sur une partie témoin : cellules ôtées, puis cellules qui ne sont plus reliées à un cœur
  const Q = duel(1200), mq = mondeDe(Q), avant = Uint8Array.from(mq.proprio), relAvant = relies(mq);
  soumettreJoueur(Q, c); avancerPartie(Q, 1, { auDela: true });
  // (au tic de la coupe, rien d'autre ne meurt : l'essai le vérifie sur ces graines)
  const rel = relies(mq), branche = new Uint8Array(m.N);
  for (let i = 0; i < m.N; i++) if (avant[i] === 1 && (mq.proprio[i] !== 1 || (relAvant[i] && !rel[i]))) branche[i] = 1;
  assert.ok(compte(branche) > 0);
  for (const [marge, attendue] of [[12, dilater(m, branche, 12)], [16, dilater(m, branche, 16)], [20, dilater(m, branche, 20)]]) {
    const F = lancerFantome(P, c, { mode: 'local', marge });
    assert.equal(F.mode, 'local');
    egaux(F.region, attendue, `marge ${marge}`);
    assert.equal(F.regionCellules, [...F.region].reduce((s, v, i) => s + (v && m.proprio[i] !== 0 ? 1 : 0), 0), 'cellules vivantes de la région');
    annulerFantome(F);
  }
});

test('fantôme local, pousser : le couloir du plus court chemin du cœur à l\'épingle, large de 6 cellules, et 12 de marge', () => {
  const P = duel(1200), m = mondeDe(P);
  soumettreJoueur(P, { type: 'appeler', x: 40, y: 79 });
  avancerPartie(P, 2, { auDela: true });
  const e = m.organismes[1].etat.intentions.find(t => t.x === 40 && t.y === 79);
  assert.ok(e, 'l\'épingle est posée');
  assert.ok(m.organismes[1].etat.coeurs[0].tresor[0] >= 1, 'un trésor à pousser');
  const F = lancerFantome(P, { type: 'pousser', epingle: e.n }, { mode: 'local' });
  assert.equal(F.refus, 0, 'la Poussée est acceptée');
  const h = m.organismes[1].etat.coeurs[0].cellule, p = chemin(m, h, e.y * m.L + e.x), g = new Uint8Array(m.N);
  for (const i of p) g[i] = 1;
  egaux(F.region, dilater(m, g, 3 + 12), 'couloir et marge');
});

test('fantôme local, mordre : le couloir de Morsure sur les deux corps, et 12 de marge', () => {
  const P = duel(1800), m = mondeDe(P), L = m.L, o1 = m.organismes[1];
  // la cellule d'Azur révélée au joueur la plus proche de ses cellules
  let T = -1, best = Infinity;
  for (let i = 0; i < m.N; i++) {
    if (m.proprio[i] !== 2 || !o1.revele[i]) continue;
    for (let a = 0; a < o1.n; a++) { const j = o1.liste[a], d = Math.hypot(i % L - j % L, ((i / L) | 0) - ((j / L) | 0)); if (d < best || (d === best && i < T)) { best = d; T = i; } }
  }
  assert.ok(T >= 0, 'une cellule d\'Azur révélée');
  const F = lancerFantome(P, { type: 'mordre', cible: 2, x: T % L, y: (T / L) | 0 }, { mode: 'local' });
  assert.equal(F.refus, 0, 'la Morsure est acceptée');
  // c_o : la cellule du joueur la plus proche de T (distance du § 0, cellules étrangères franchissables)
  const D = creerDistances(m.L, m.H); D.calculer(m.mur, Int32Array.of(T), 1);
  let co = -1; for (let a = 0; a < o1.n; a++) { const i = o1.liste[a]; if (co < 0 || D.dist[i] < D.dist[co] || (D.dist[i] === D.dist[co] && i < co)) co = i; }
  const g = new Uint8Array(m.N); for (const i of chemin(m, co, T)) g[i] = 1;
  egaux(F.region, dilater(m, g, 3 + 12), 'couloir et marge');
});

test('fantôme local, traiter : le corps de la rivale, et 12 cellules de marge', () => {
  const P = duel(1200), m = mondeDe(P), g = new Uint8Array(m.N);
  for (let i = 0; i < m.N; i++) if (m.proprio[i] === 2) g[i] = 1;
  const F = lancerFantome(P, { type: 'traiter', cible: 2, acte: 'devorer' }, { mode: 'local' });
  egaux(F.region, dilater(m, g, 12), 'corps et marge');
});

test('fantôme local : au-delà de celluleMax cellules vivantes dans la région (1 500), le fantôme complet, avec sa progression', () => {
  const P = duel(1200), c = coupeTravers(P);
  const F = lancerFantome(P, c, { mode: 'local' });
  assert.ok(F.regionCellules > 10 && F.regionCellules <= 1500);
  assert.equal(F.mode, 'local'); assert.equal(F.statut, 1, 'statut 1 : local en calcul');
  annulerFantome(F);
  const G = lancerFantome(P, c, { mode: 'local', celluleMax: 10 });
  assert.equal(G.mode, 'complet', 'région trop grande : complet'); assert.equal(G.statut, 3, 'statut 3 : complet en calcul');
  const r = avancerFantome(G, 0);
  assert.ok(r.progression > 0 && r.progression < 1, 'progression');
  finir(G); assert.equal(G.statut, 2, 'prêt');
  // un disque de 4 000 cellules coupé en son milieu : la branche aval dépasse 1 500 cellules
  const D = creerPartie({ scene: 'disque', cellules: 4000 }, { graine: 1 });
  avancerPartie(D, 5, { auDela: true });
  const md = mondeDe(D), h = md.organismes[1].etat.coeurs[0].cellule, hx = h % md.L, hy = (h / md.L) | 0;
  const H = lancerFantome(D, { type: 'couper', x0: hx + 6, y0: hy - 60, x1: hx + 6, y1: hy + 60 }, { mode: 'local' });
  assert.ok(H.regionCellules > 1500, `${H.regionCellules} cellules`);
  assert.equal(H.mode, 'complet');
});

test('fantôme local : φ figé au bord — hors de la région, φ reste celui du lancement ; dans la région, il bouge', () => {
  const P = duel(1200), m = mondeDe(P), c = coupeTravers(P), phi0 = Float64Array.from(m.phi[0]), av = Uint8Array.from(m.proprio);
  const F = lancerFantome(P, c, { mode: 'local' });
  finir(F);
  const J = F.jumelle.monde;
  let dehors = 0, dedans = 0, bouge = 0;
  for (let i = 0; i < m.N; i++) {
    if (av[i] !== 1 || J.proprio[i] !== 1) continue;
    if (!F.region[i]) { dehors++; assert.ok(Math.abs(J.phi[0][i] - phi0[i]) <= 1e-6 * Math.max(1, phi0[i]), `cellule ${i} hors région : φ ${J.phi[0][i]} pour ${phi0[i]}`); }
    else { dedans++; if (Math.abs(J.phi[0][i] - phi0[i]) > 1e-6) bouge++; }
  }
  assert.ok(dehors > 0 && dedans > 0);
  assert.ok(bouge > 0, 'dans la région, φ évolue');
});

// ------------------------------------------------------------------------------------------------------- tâche 3

// Le champ 22 (bits) et le champ 31 (pause, addition) de la trame republiée, copiés.
function lireFantome(P) {
  const m = mondeDe(P), d = disposition(m.L, m.H), t = prendreTrame(P);
  assert.ok(t !== null, 'une trame republiée');
  const lit = (p, T) => Array.from(new T(t.buffer, p.decalage, p.nombre));
  const r = { bits: lit(d.parties.fantome, Uint16Array), pause: lit(d.parties.pause, Int32Array), addition: lit(d.parties.additionFantome, Float32Array) };
  rendreTrame(P, t.buffer);
  return r;
}

// La coupe étrangère du joueur sur Azur : de sa cellule la plus proche d'une cellule d'Azur révélée, à travers Azur, 6
// cellules au-delà (tools/fantome-local.mjs, acte « etrangere »).
function coupeEtrangere(P) {
  const m = mondeDe(P), L = m.L, o1 = m.organismes[1], o2 = m.organismes[2];
  let a1 = -1, a2 = -1, d = Infinity;
  for (let a = 0; a < o2.n; a++) {
    const j = o2.liste[a]; if (!o1.revele[j]) continue;
    for (let b = 0; b < o1.n; b++) { const i = o1.liste[b], dx = i % L - j % L, dy = ((i / L) | 0) - ((j / L) | 0), e = dx * dx + dy * dy; if (e < d) { d = e; a1 = i; a2 = j; } }
  }
  assert.ok(a2 >= 0, 'une cellule d\'Azur révélée');
  const x0 = a1 % L, y0 = (a1 / L) | 0, x2 = a2 % L, y2 = (a2 / L) | 0, n = Math.hypot(x2 - x0, y2 - y0) || 1;
  return { type: 'couper', cible: 2, x0, y0, x1: Math.round(x2 + 6 * (x2 - x0) / n), y1: Math.round(y2 + 6 * (y2 - y0) / n) };
}

test('fantôme, effet direct : bits 0 et 1 du champ 22 publiés au lancement, avant tout tic du fantôme', () => {
  const P = duel(1200), m = mondeDe(P), c = coupeTravers(P);
  const avant = Uint8Array.from(m.proprio), tic = m.tic;
  const F = lancerFantome(P, c, { mode: 'local' });
  assert.equal(F.joues, 0, 'aucun tic du fantôme joué');
  ecrireFantome(P, F);
  const { bits, pause, addition } = lireFantome(P);
  // la même commande dans une copie de la partie : ce qu'elle ôte, au tic de la commande ; ce qu'elle délie, au calcul des
  // corps suivant (composerCorps, une fois par seconde : 10 tics au plus), hors du corps du cœur du joueur
  const Q = duel(1200); soumettreJoueur(Q, c); avancerPartie(Q, 1, { auDela: true });
  const q = mondeDe(Q), proprio1 = Uint8Array.from(q.proprio);
  avancerPartie(Q, 9, { auDela: true });
  const corpsCoeur = q.corps[q.organismes[1].etat.coeurs[0].cellule];
  let n0 = 0, n1 = 0;
  for (let i = 0; i < m.N; i++) {
    const b = bits[i];
    if (b & 1) { n0++; assert.equal(avant[i], 1, `bit 0 sur la cellule ${i} : elle était au joueur`); assert.notEqual(proprio1[i], 1, `bit 0 sur la cellule ${i} : la coupe l'ôte`); }
    if (b & 2) { n1++; assert.equal(avant[i], 1, `bit 1 sur la cellule ${i} : elle était au joueur`); assert.ok(q.proprio[i] !== 1 || q.corps[i] !== corpsCoeur, `bit 1 sur la cellule ${i} : la coupe la délie du corps du cœur`); }
    assert.equal(b & 3 & ((b & 1) << 1), 0, `cellule ${i} : morte ou tombée, pas les deux`);
    assert.equal((b >> 2) & 1, F.region[i] ? 1 : 0, `bit 2 sur la cellule ${i} : la région du fantôme local`);
  }
  assert.ok(n0 > 0, 'la coupe ôte des cellules (bit 0)');
  assert.ok(n1 > 0, 'la coupe délie une branche (bit 1)');
  assert.equal(m.tic, tic, 'la partie n\'a pas avancé');
  assert.equal(pause[0], 1, 'champ 31 : republiée');
  assert.equal(pause[1], 1, 'champ 31 : statut 1, local en calcul');
  assert.equal(pause[2], 0, 'champ 31 : progression 0');
  assert.equal(pause[3], COMMANDES.couper, 'champ 31 : code de la commande en attente');
  assert.equal(addition[5], n0, 'champ 31 : cellules qui meurent, l\'effet direct');
  assert.equal(addition[6], n1, 'champ 31 : cellules qui tombent, l\'effet direct');
});

test('fantôme, écriture : progression puis addition, morts et chutes du pouls (champs 22 et 31) ; annulé, tout à zéro', () => {
  const P = duel(1200), m = mondeDe(P), c = coupeTravers(P);
  const F = lancerFantome(P, c, { mode: 'complet' });
  avancerFantome(F, 0);
  ecrireFantome(P, F);
  let r = lireFantome(P);
  assert.equal(r.pause[1], 3, 'statut 3, complet en calcul');
  // (refondu, décision 172 c, point 1 : l'aperçu joue aussi le pouls sans l'acte, et la progression compte les deux. Forme d'avant :
  // Math.floor(1000 * F.joues / F.tics) ; et l'addition du champ 31 était celle du pouls entier, `res.addition`)
  assert.equal(r.pause[2], Math.floor(1000 * (F.temoin + F.joues) / (2 * F.tics)), 'progression en millièmes');
  assert.ok(r.pause[2] > 0 && r.pause[2] < 1000, 'en cours');
  finir(F);
  ecrireFantome(P, F);
  r = lireFantome(P);
  const res = resultatFantome(F);
  assert.equal(r.pause[1], 2, 'statut 2, prêt');
  assert.equal(r.pause[2], 1000, 'progression 1 000');
  const A = res.change;
  assert.deepEqual(r.addition.slice(0, 5), [A.revenu, A.entretien, A.pertes, A.echanges, A.surplus].map(Math.fround), 'ce que l\'acte change à l\'addition du pouls');
  assert.equal(r.addition[5], res.morts.length, 'cellules qui meurent');
  assert.equal(r.addition[6], res.chutes.length, 'cellules qui tombent');
  assert.equal(r.addition[7], res.humeur, 'effet sur l\'Humeur');
  const morts = new Set(res.morts), chutes = new Set(res.chutes);
  for (let i = 0; i < m.N; i++) {
    assert.equal(r.bits[i] & 1, morts.has(i) ? 1 : 0, `bit 0, cellule ${i}`);
    assert.equal((r.bits[i] >> 1) & 1, chutes.has(i) ? 1 : 0, `bit 1, cellule ${i}`);
  }
  assert.ok(morts.size > 0, 'la coupe tue des cellules au pouls');
  annulerFantome(F);
  ecrireFantome(P, F);
  r = lireFantome(P);
  assert.deepEqual(r.pause.slice(1), [0, 0, 0], 'annulé : statut 0, progression 0, aucune commande');
  assert.ok(r.addition.every(v => v === 0), 'annulé : addition à zéro');
  assert.ok(r.bits.every(v => (v & 7) === 0), 'annulé : bits 0 à 2 à zéro');
});

test('fantôme : seules les cellules du joueur et les cellules révélées entrent (coupe étrangère, champ 22)', () => {
  const P = duel(1800), m = mondeDe(P), c = coupeEtrangere(P), revele = Uint8Array.from(m.organismes[1].revele), avant = Uint8Array.from(m.proprio);
  const F = lancerFantome(P, c, { mode: 'complet' });
  finir(F);
  ecrireFantome(P, F);
  const { bits } = lireFantome(P), res = resultatFantome(F);
  let azur = 0;
  for (let i = 0; i < m.N; i++) {
    if ((bits[i] & 3) === 0) continue;
    assert.ok(avant[i] === 1 || revele[i] === 1, `cellule ${i} : ni au joueur, ni révélée`);
    if (avant[i] === 2) azur++;
  }
  for (const i of [...res.morts, ...res.chutes]) assert.ok(avant[i] === 1 || revele[i] === 1, `résultat : cellule ${i} ni au joueur, ni révélée`);
  assert.ok(azur > 0, 'des cellules révélées d\'Azur ôtées ou déliées');
  // une cellule d'Azur non révélée que la coupe ôte (dans la jumelle) n'entre pas
  const j = F.jumelle.monde;
  let cachee = 0;
  for (let i = 0; i < m.N; i++) if (avant[i] === 2 && revele[i] === 0 && j.proprio[i] !== 2) { cachee++; assert.equal(bits[i] & 3, 0, `cellule cachée ${i}`); }
  void cachee;
});

test('fantôme : effet sur l\'Humeur (coupe étrangère : −3), le même que la partie après la commande', () => {
  const P = duel(1800), m = mondeDe(P), c = coupeEtrangere(P), h0 = m.organismes[2].humeur[0];
  const F = lancerFantome(P, c, { mode: 'complet' });
  finir(F);
  const Q = duel(1800); soumettreJoueur(Q, c); avancerPartie(Q, 60, { auDela: true });
  const attendu = mondeDe(Q).organismes[2].humeur[0] - h0;
  assert.ok(attendu <= -3, `la coupe étrangère abaisse l'Humeur d'Azur (${attendu})`);
  assert.equal(resultatFantome(F).humeur, attendu, 'effet sur l\'Humeur');
});

test('fantôme : les rivales suivent leurs intentions télégraphiées, sans décision nouvelle', () => {
  const P = duel(1200);
  // une commande d'Azur soumise avant le fantôme, pas encore appliquée : elle s'applique dans le fantôme
  soumettreAutomate(P, 2, { type: 'appeler', x: 70, y: 70 });
  const F = lancerFantome(P, null, { mode: 'complet' });
  const etape = F.jumelle.monde.etapes.find(e => e.nom === 'rivales');
  assert.ok(etape, 'l\'étape des rivales existe dans la jumelle');
  let appels = 0; const f = etape.fonction; etape.fonction = mo => { appels++; return f(mo); };
  finir(F);
  etape.fonction = f;
  assert.equal(appels, 0, 'l\'étape des rivales ne décide rien dans le fantôme');
  const I = F.jumelle.monde.organismes[2].etat.intentions;
  assert.ok(I.some(e => e.x === 70 && e.y === 70), 'la commande d\'Azur déjà soumise s\'applique dans le fantôme');
  assert.ok(!mondeDe(P).organismes[2].etat.intentions.some(e => e.x === 70 && e.y === 70), 'la partie, elle, ne l\'a pas encore appliquée');
});

test('fantôme : une commande refusée (notion fermée, publiée sans organisme) rend son code de refus', () => {
  const P = creerPartie({ scene: 'contact' }, { graine: 1 });
  avancerPartie(P, 600, { auDela: true });
  soumettreJoueur(P, { type: 'appeler', x: 30, y: 10 }); avancerPartie(P, 1, { auDela: true });
  const e = mondeDe(P).organismes[1].etat.intentions[0];
  assert.ok(e, 'une épingle posée');
  const F = lancerFantome(P, { type: 'pousser', epingle: e.n }, { mode: 'local' });
  assert.equal(F.refus, 1, 'refus « notion fermée » (code 1)');
});
