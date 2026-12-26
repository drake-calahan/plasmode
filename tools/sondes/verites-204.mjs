// Décision 204 du J3 (cahier, § 0.86), critère 204-3 : les réponses vraies du test de lecture. Un plan de Premier contact joue une partie jusqu'au tic demandé ; ce code lit alors
// le monde, et jamais la trame ni l'écran, puis laisse la partie courir sans un ordre de plus pour voir ce qui arrive vraiment (qui perd la première cellule du contact, et quand).
//   nice -n 10 node tools/sondes/verites-204.mjs <plan> <graine> <tic> [suite, en tics : 200]
// Une ligne JSON : `coupe` (dans combien de tics Azur coupe, et où), `chutes` (les cellules du contact qui tombent, dans l'ordre ; `premiere`, la première de chaque côté ; `pouls`, ce que la trame en promet ; `promis`, les secondes à la vitesse du moment), `morceaux` (tes parts de corps, reliées ou non à un de
// tes cœurs), `restes` (celles d'Azur sans cœur), `flocons` (ce qui reste dans chacun), `coeurs` (les tiens : faim, repu), `azur` (où est son cœur), `bras` (chaque Appel : relié, barré, et
// les cellules qu'il gagne ensuite vers sa cible).
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { joueurDePlan } from './plans-contact.mjs';
import { coeursAzur } from './coups-194.mjs';
import { GENRES_INTENTION } from '../../src/interface/lecteur-trame.js';

const JOUEUR = 1, AZUR = 2, PAS = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const xy = (m, i) => [i % m.L, Math.floor(i / m.L)];
/** Les morceaux de `org`, du plus gros au plus petit : `{ n, coeur (un cœur vrai est dedans), centre, cases }`. Une diagonale ne passe pas entre deux corps ni le long d'un mur. */
export function morceaux(m, org) {
  const { L, N, mur, proprio } = m, vu = new Uint8Array(N), R = [], coeurs = new Set((org === AZUR ? coeursAzur(m) : m.organismes[org].etat.coeurs.filter(c => c.cellule >= 0 && c.provisoire !== 1).map(c => c.cellule)));
  const clos = i => mur[i] !== 0 || (proprio[i] !== 0 && proprio[i] !== org);
  for (let d = 0; d < N; d++) {
    if (proprio[d] !== org || vu[d]) continue; const cases = [d]; vu[d] = 1;
    for (let k = 0; k < cases.length; k++) for (const [dx, dy] of PAS) { const i = cases[k], j = i + dx + dy * L; if (j < 0 || j >= N || mur[j] !== 0 || proprio[j] !== org || vu[j] || (dx !== 0 && dy !== 0 && (clos(i + dx) || clos(i + dy * L)))) continue; vu[j] = 1; cases.push(j); }
    // le centre : la case la plus proche du milieu, pour y poser un repère
    const P = cases.map(i => xy(m, i)), cx = P.reduce((a, p) => a + p[0], 0) / P.length, cy = P.reduce((a, p) => a + p[1], 0) / P.length; let mieux = 0; P.forEach((p, k) => { if (Math.hypot(p[0] - cx, p[1] - cy) < Math.hypot(P[mieux][0] - cx, P[mieux][1] - cy)) mieux = k; });
    R.push({ n: cases.length, coeur: cases.some(i => coeurs.has(i)), centre: P[mieux], cases });
  }
  return R.sort((a, b) => b.n - a.n);
}
/** Les cases de `org` qui touchent l'autre corps. */
function auContact(m, org, autre) { const S = new Set(), { L, N, proprio } = m; for (let i = 0; i < N; i++) if (proprio[i] === org) for (const [dx, dy] of PAS) { const j = i + dx + dy * L; if (j >= 0 && j < N && proprio[j] === autre) { S.add(i); break; } } return S; }

export function verites(plan, graine, tic, suite = 200) {
  const jouer = joueurDePlan(plan), R = { plan, graine, tic }; let M = null, C = null, bras = null, fini = false;
  partieEcranJ2('contact', graine, {
    duree: tic + suite, decider: (o, sortie) => { if (o.tic >= tic) { sortie.length = 0; return 0; } return jouer(o, sortie); },
    suivre: P => {
      const m = mondeDe(P); M = m; const t = m.tic - 1; if (t < tic || fini) return;   // (la trame du tic T se lit quand le monde passe à T + 1)
      if (C === null) {
        const E = m.organismes[JOUEUR].etat, miens = morceaux(m, JOUEUR), siens = morceaux(m, AZUR), tele = m.organismes[AZUR].etatJ2.telegraphes.filter(k => k.genre === GENRES_INTENTION.coupeEtrangere && k.tEffet >= t);
        C = { toi: auContact(m, JOUEUR, AZUR), azur: auContact(m, AZUR, JOUEUR) }; R.contact = [C.toi.size, C.azur.size]; R.chutes = [];
        // ce que la règle promet à ce tic, si rien ne change : les pas de contact (un par seconde) avant que la cellule la plus pressée tombe, de chaque côté
        const D = m.travail.cDm, promet = S => { let k = Infinity; for (const i of S) if (D[i] > 0) k = Math.min(k, Math.ceil(m.m[i] / D[i])); return k === Infinity ? null : k; }; R.promis = { toi: promet(C.toi), azur: promet(C.azur) }; R.pouls = { toi: Math.min(...[...C.toi].map(i => m.contactN[i] || 255)), azur: Math.min(...[...C.azur].map(i => m.contactN[i] || 255)) };
        R.coupe = tele.length ? { dans: Math.min(...tele.map(k => k.tEffet)) - t, x: tele[0].x, y: tele[0].y } : null;
        R.morceaux = miens.filter(p => p.n >= 3).map(({ n, coeur, centre }) => ({ n, relie: coeur, centre })); R.restes = siens.filter(p => !p.coeur && p.n >= 2).map(({ n, centre }) => ({ n, centre }));
        R.flocons = m.etat.gisements.filter(Boolean).map(g => ({ x: g.x, y: g.y, reste: Math.round(g.reste), vide: !(g.reste > 0) })); R.coeurs = E.coeurs.filter(c => c.cellule >= 0).map(c => ({ ou: xy(m, c.cellule), faim: c.faim, repu: c.repu[0], tresor: Math.round(c.tresor[0] * 10) / 10, provisoire: c.provisoire }));
        R.azur = coeursAzur(m).map(i => xy(m, i));
        bras = E.intentions.map(e => { const d = i => { const [x, y] = xy(m, i); return Math.hypot(x - e.x, y - e.y); }; let k = -1, mor = null; for (const p of miens) for (const i of p.cases) if (k < 0 || d(i) < d(k)) { k = i; mor = p; } const [x, y] = xy(m, k), dx = Math.sign(e.x - x), dy = Math.sign(e.y - y), dev = [[dx, dy], [dx, 0], [0, dy]].filter(([a, b]) => a || b).map(([a, b]) => k + a + b * m.L); return { n: e.n, type: e.type, x: e.x, y: e.y, tete: [x, y], loin: Math.round(d(k) * 10) / 10, relie: mor.coeur, barre: dev.some(j => m.proprio[j] === AZUR), mur: dev.every(j => m.mur[j] !== 0), gagne: 0 }; }); R.bras = bras;
        return;
      }
      for (const i of [...C.toi]) if (m.proprio[i] !== JOUEUR) { C.toi.delete(i); R.chutes.push({ a: 'toi', dans: t - tic, ou: xy(m, i) }); } for (const i of [...C.azur]) if (m.proprio[i] !== AZUR) { C.azur.delete(i); R.chutes.push({ a: 'azur', dans: t - tic, ou: xy(m, i) }); }
      if (t === tic + 100) for (const b of bras) { let l = Infinity; for (let i = 0; i < m.N; i++) if (m.proprio[i] === JOUEUR) { const [x, y] = xy(m, i); l = Math.min(l, Math.hypot(x - b.x, y - b.y)); } b.gagne = Math.round((b.loin - l) * 10) / 10; }
    },
  });
  const premiere = a => R.chutes.find(c => c.a === a)?.dans ?? null; R.premiere = { toi: premiere('toi'), azur: premiere('azur') }; R.chutes = R.chutes.slice(0, 6); return R;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const [plan, g, t, s] = process.argv.slice(2); console.log(JSON.stringify(verites(plan, Number(g), Number(t), s ? Number(s) : 200))); }
