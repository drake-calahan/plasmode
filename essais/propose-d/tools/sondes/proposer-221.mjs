// Décision 221 (b), lot T2b-10 : la coupe que l'écran propose dit-elle vrai ? node tools/sondes/proposer-221.mjs --plans trancher,assaut,vivres --graines 501-600
// À chaque lecture de l'écran (cinq tics), chaque réglage cherche son trait. Il paraît à la deuxième lecture de suite, une fois par minute au plus. Deux secondes après (le temps de lire et de tracer),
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
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), pas = +lire('pas', 1);
const AZUR = 2, D = 20, SUITE = 100, S = new Int32Array(2);
const B = { marge: 1, saut: 1, cache: 0, murs: true }, REG = { base: { marge: 0, saut: 1, cache: 0, murs: false }, murs: { ...B, marge: 0 }, marge1: B, saut2: { ...B, saut: 2 }, marge2: { ...B, marge: 2, saut: 2 }, ombre8: { ...B, saut: 2, cache: 8 }, ombre: { ...B, saut: 2, cache: 999 } };
// le cœur de l'écran, s'il vit encore : ce qu'en dit la règle, ce qu'en dit son corps
const regle = (m, c) => { vivresDuCoeur(m, m.organismes[AZUR], c, S); return S[0] > 0 ? '1' : '0'; }, corps = (m, c) => (cheminsDuRepas(m, AZUR, c, null, null, T, 0) > 0 ? '1' : '0'); let T = new Uint8Array(0);
for (const plan of lire('plans', 'trancher').split(',')) for (let g = a; g <= b; g += pas) {
  let P = null, J = null, vues = 0; const noms = Object.keys(REG), lignes = [], V = noms.map(() => ({ suite: 0, dite: -Infinity, attend: null, dispo: 0, ms: 0 }));
  const juger = (v, k, t, quand) => {
    J ??= creerJumelle(P); copierDans(J, P); const m = J.monde, coeur = coeurAzur(v), n0 = m.organismes[AZUR].n; if (T.length !== m.N) T = new Uint8Array(m.N); let r = '', q = '', ent = 0; for (let e = 0; e < m.entaillee.length; e++) ent -= m.entaillee[e];
    soumettre(m, { ...t.coupe, org: 1 });
    for (let s = 1; s <= SUITE; s++) {
      avancerJumelle(J, 1); if (s === 1) for (let e = 0; e < m.entaillee.length; e++) ent += m.entaillee[e];
      if (m.tic % 10 !== 0) continue; const cs = m.organismes[AZUR].etat.coeurs, h = cs.findIndex((c, k) => coeurCompte(cs, k) && Math.hypot((c.cellule % m.L) - (coeur % m.L), ((c.cellule / m.L) | 0) - ((coeur / m.L) | 0)) <= 4);
      T.fill(0); r += h < 0 ? '-' : regle(m, cs[h].cellule); T.fill(0); q += h < 0 ? '-' : corps(m, cs[h].cellule);
    }
    lignes.push([v.tic, noms[k], quand, r, q, +Math.hypot(t.coupe.x1 - t.coupe.x0, t.coupe.y1 - t.coupe.y0).toFixed(1), ent, n0]);
  };
  const p = partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: q => { P = q; }, voir: v => {
    if (v.tic < 100 || v.tic % 5 !== 0) return;
    if (!filetDit(v)) { for (const e of V) { e.suite = 0; if (e.attend !== null && v.tic >= e.attend + D) { e.attend = null; lignes.push([v.tic, noms[V.indexOf(e)], 1, 'parti']); } } return; }
    vues++;
    for (let k = 0; k < V.length; k++) {
      const e = V[k], t0 = performance.now(), t = traitQuiAffame(v, REG[noms[k]]); e.ms += performance.now() - t0;
      if (e.attend !== null && v.tic >= e.attend + D) { e.attend = null; if (t === null) lignes.push([v.tic, noms[k], 1, 'parti']); else juger(v, k, t, 1); }
      if (t === null) { e.suite = 0; continue; }
      e.suite++; e.dispo++; if (e.suite >= 2 && v.tic - e.dite >= 600) { e.dite = v.tic; e.attend = v.tic; juger(v, k, t, 0); }
    }
  } });
  console.log(JSON.stringify({ essai: 'proposer221', plan, graine: g, ...p.issue, vues, dispo: V.map(e => e.dispo), ms: V.map(e => +(e.ms / Math.max(1, vues)).toFixed(3)), l: lignes }));
}
