// essai « l'écran propose la coupe » (décision 221 b, lot T2b-10) : avant de l'écrire, combien de fois, et dit-il vrai ? --plans, --graines
// À chaque lecture de l'écran (5 tics), son cœur vu et nourri, un Appel libre : un trait de quatre cellules, à portée, sur le premier chemin de son repas (champ 57), après lequel il ne mange plus.
//   V3 : V1, avec un trait aussi long qu'il faut, parti de la case éclairée la plus proche (la règle ne borne pas sa longueur ; un seul Appel, comme un court).
//   V1 : d'après les cellules vues et les chemins montrés (la phrase de la Lame) ;  V2 : même si toute case jamais vue qui touche ce qui lui reste était un repas.   Du cœur vers le flocon.
// Une proposition paraît à la deuxième lecture de suite, et pas plus d'une fois par minute. Deux secondes après, le trait est cherché de nouveau et joué dans une jumelle entière, lue dix secondes.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { creerJumelle, copierDans, avancerJumelle } from '../../src/jeu/partie.js';
import { soumettre } from '../../src/logique/monde.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';
import { filetDit } from '../../src/interface/filet-coeur.js';
import { JE_LIBRES } from '../../src/interface/lecteur-trame.js';
import { chercher, chercherC } from './chercher-221.mjs';
const BRAS_C = process.argv.includes('--c');   // le bras C seul, sous sa règle
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), duree = lire('duree', null);
const AZUR = 2, D = 20, SUITE = 100;
const sortie2 = new Int32Array(2), nourri = m => { const o = m.organismes[AZUR], cs = o.etat.coeurs; let r = 0; for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) { vivresDuCoeur(m, o, cs[h].cellule, sortie2); if (sortie2[0] === 0) return 0; r |= sortie2[1]; } return r === 0 ? -1 : r; };
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  let P = null, J = null; const lignes = [], V = [0, 1, 2, 3].map(() => ({ suite: 0, dite: -Infinity, attend: null, lectures: 0, dispo: 0 })); let vues = 0, libres = 0, prises = 0, cout = 0, nb = 0;
  const juger = (v, k, c, quand) => { J ??= creerJumelle(P); copierDans(J, P); const m = J.monde, coeurs = m.organismes[AZUR].etat.coeurs.filter((_, h) => coeurCompte(m.organismes[AZUR].etat.coeurs, h)).length; soumettre(m, { ...c, org: 1 }); let s = '';
    for (let t = 1; t <= SUITE; t++) { avancerJumelle(J, 1); if (m.tic % 10 === 0) s += nourri(m) > 0 ? '1' : '0'; } lignes.push([v.tic, k, quand, coeurs, s, +Math.hypot(c.x1 - c.x0, c.y1 - c.y0).toFixed(1)]); };
  const p = partieEcranJ2('contact', g, { duree: duree === null ? null : +duree, decider: joueurDePlan(plan), suivre: q => { P = q; }, voir: v => {
    if (v.tic < 100 || v.tic % 5 !== 0) return; if (filetDit(v)) { vues++; if (v.jetons[JE_LIBRES] > 0) libres++; }
    const t0 = performance.now(), R = BRAS_C ? [null, null, null, chercherC(v)] : chercher(v); if (filetDit(v)) { const dt = performance.now() - t0; cout += dt; nb++; }
    for (let k = 0; k < R.length; k++) { const e = V[k];
      if (e.attend !== null && v.tic >= e.attend + D) { e.attend = null; if (R[k] === null) lignes.push([v.tic, k, 1, 0, 'parti']); else juger(v, k, R[k], 1); }
      if (R[k] === null) { e.suite = 0; continue; } e.suite++; e.dispo++;
      if (e.suite === 2 && v.tic - e.dite >= 600) { e.dite = v.tic; e.attend = v.tic; juger(v, k, R[k], 0); }
    } } });
  console.log(JSON.stringify({ essai: 'propose221', plan, graine: g, ...p.issue, vues, libres, dispo: V.map(e => e.dispo), ms: +(cout / Math.max(1, nb)).toFixed(3), l: lignes }));
}
