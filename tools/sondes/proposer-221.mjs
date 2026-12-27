// Décision 221 (b), lot T2b-10 : la coupe que l'écran propose dit-elle vrai ? node tools/sondes/proposer-221.mjs --plans trancher,assaut,vivres --graines 501-600 [--fin 1500, un essai court]
// À chaque lecture de l'écran (cinq tics), l'écran cherche son trait. Il paraît à la deuxième lecture de suite, une fois par minute au plus. Deux secondes après (le temps de lire et de tracer),
// le trait est cherché de nouveau et joué dans une jumelle entière, lue dix secondes : son cœur mange-t-il, d'après la règle (vivresDuCoeur) et par son corps (cheminsDuRepas) ?
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerJumelle, copierDans, avancerJumelle } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';
import { cheminsDuRepas } from '../../src/logique/repas.js';
import { filetDit } from '../../src/interface/filet-coeur.js';
import { coeurAzur } from '../../src/interface/vue-ecran.js';
import { traitQuiAffame } from '../../src/interface/coupe-proposee.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), pas = +lire('pas', 1), fin = lire('fin', null);
const AZUR = 2, D = 20, SUITE = 100, S = new Int32Array(2);
// le cœur de l'écran, s'il vit encore : ce qu'en dit la règle, ce qu'en dit son corps
const regle = (m, c) => { vivresDuCoeur(m, m.organismes[AZUR], c, S); return S[0] > 0 ? '1' : '0'; }, corps = (m, c) => (cheminsDuRepas(m, AZUR, c, null, null, T, 0) > 0 ? '1' : '0'); let T = new Uint8Array(0);
for (const plan of lire('plans', 'trancher').split(',')) for (let g = a; g <= b; g += pas) {
  let P = null, J = null, vues = 0, suite = 0, dite = -Infinity, attend = null, dispo = 0, ms = 0; const lignes = [];
  const juger = (v, t, quand) => {
    J ??= creerJumelle(P); copierDans(J, P); const m = J.monde, coeur = coeurAzur(v), n0 = m.organismes[AZUR].n; if (T.length !== m.N) T = new Uint8Array(m.N); let r = '', q = '', ent = 0; for (let e = 0; e < m.entaillee.length; e++) ent -= m.entaillee[e];
    soumettre(m, { ...t.coupe, org: 1 });
    for (let s = 1; s <= SUITE; s++) {
      avancerJumelle(J, 1); if (s === 1) for (let e = 0; e < m.entaillee.length; e++) ent += m.entaillee[e];
      if (m.tic % 10 !== 0) continue; const cs = m.organismes[AZUR].etat.coeurs, h = cs.findIndex((c, k) => coeurCompte(cs, k) && Math.hypot((c.cellule % m.L) - (coeur % m.L), ((c.cellule / m.L) | 0) - ((coeur / m.L) | 0)) <= 4);
      T.fill(0); r += h < 0 ? '-' : regle(m, cs[h].cellule); T.fill(0); q += h < 0 ? '-' : corps(m, cs[h].cellule);
    }
    lignes.push([v.tic, quand, r, q, +Math.hypot(t.coupe.x1 - t.coupe.x0, t.coupe.y1 - t.coupe.y0).toFixed(1), ent, n0]);
  };
  const p = partieEcranJ2('contact', g, { duree: fin === null ? null : +fin, decider: joueurDePlan(plan), suivre: q => { P = q; }, voir: v => {
    if (v.tic < 100 || v.tic % 5 !== 0) return;
    if (filetDit(v)) vues++; const t0 = performance.now(), t = traitQuiAffame(v); if (filetDit(v)) ms += performance.now() - t0;
    if (attend !== null && v.tic >= attend + D) { attend = null; if (t === null) lignes.push([v.tic, 1, 'parti']); else juger(v, t, 1); }
    if (t === null) { suite = 0; return; }
    suite++; dispo++; if (suite >= 2 && v.tic - dite >= 600) { dite = v.tic; attend = v.tic; juger(v, t, 0); }
  } });
  console.log(JSON.stringify({ essai: 'proposer221', plan, graine: g, ...p.issue, vues, dispo, ms: +(ms / Math.max(1, vues)).toFixed(3), l: lignes }));
}
