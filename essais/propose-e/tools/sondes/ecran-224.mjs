// essai de la décision 224 : l'automate à l'écran à Premier contact (191 d, J2-38), une ligne par partie. --graines
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements } from '../../src/jeu/partie.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '1').split('-').map(Number);
for (const lieu of lire('lieux', 'contact').split(',')) for (let g = a; g <= b; g++) { const l = []; const p = partieEcranJ2(lieu, g, { suivre: P => { for (const e of evenements(P)) if (e.type === 'coupe' && e.attaquant === 1) l.push([mondeTic(P), e.cellules]); } }); console.log(JSON.stringify({ essai: 'ecran224', lieu, graine: g, ...p.issue, l })); }
function mondeTic(P) { return P.monde?.tic ?? null; }
