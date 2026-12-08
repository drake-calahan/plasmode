// Le fantôme (cahier du jalon 2, § 6.3, § 3.3 ; lot F) : src/jeu/fantome.js.
// Tâche 1 — le fantôme par la jumelle : lancerFantome copie l'état dans la jumelle de 0a (copierDans), sans allocation ;
// le fantôme complet rend au tic près ce que la partie rend après la commande ; annulerFantome laisse la partie intacte ;
// restaurerPartie n'est jamais appelé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { empreinteMonde } from '../src/logique/monde.js';
import {
  creerPartie, avancerPartie, soumettreJoueur, soumettreAutomate, empreintePartie, mondeDe, etatPartie, journal,
} from '../src/jeu/partie.js';
import { lancerFantome, avancerFantome, resultatFantome, annulerFantome } from '../src/jeu/fantome.js';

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
    const vus = R.morts.filter(i => avant[i] === 1);
    assert.deepEqual(vus, morts, 'les morts du joueur');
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
