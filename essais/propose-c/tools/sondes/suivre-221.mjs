// essai de la décision 221 (b) : un joueur qui joue déjà (vivres, trancher, assaut) joue en plus la coupe que l'écran proposerait, deux secondes après l'avoir vue (deux lectures de suite, une fois
// par minute au plus). --variante 0 : il ne suit rien ; 1 : le trait de quatre cellules (V1) ; 3 : le trait aussi long qu'il faut (V3) ; 4 (bras C de 223, avec la règle bornée) : un trait tout entier dans la portée. --plans, --graines
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { soumettreJoueur, evenements } from '../../src/jeu/partie.js';
import { chercher, chercherC } from './chercher-221.mjs';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), duree = lire('duree', null), D = 20;
for (const plan of lire('plans', 'vivres').split(',')) for (const variante of lire('variante', '0,1,3').split(',').map(Number)) for (let g = a; g <= b; g++) {
  let P = null, suite = 0, dite = -Infinity, attend = null, vu = null; const l = []; let coupes = 0, siennes = 0;
  const p = partieEcranJ2('contact', g, { duree: duree === null ? null : +duree, decider: joueurDePlan(plan), suivre: q => { P = q; for (const e of evenements(q)) if (e.type === 'coupe') { if (e.attaquant === 1) coupes++; else siennes++; } }, voir: v => {
    if (v.tic < 100 || v.tic % 5 !== 0) return; if (vu === null && v.repasFlocons[0] >= 0) vu = v.tic; if (variante === 0) return;
    const c = variante === 4 ? chercherC(v) : chercher(v)[variante - 1];
    if (attend !== null && v.tic >= attend + D) { attend = null; if (c !== null) { soumettreJoueur(P, c); l.push([v.tic, +Math.hypot(c.x1 - c.x0, c.y1 - c.y0).toFixed(1)]); } else l.push([v.tic, 0]); }
    if (c === null) { suite = 0; return; } suite++; if (suite >= 2 && v.tic - dite >= 600) { dite = v.tic; attend = v.tic; }
  } });
  console.log(JSON.stringify({ essai: 'suivre221', plan, variante, graine: g, ...p.issue, vu, coupes, siennes, l }));
}
