// essai de la décision 224 : le Scripté de Premier contact (J2-38), une ligne par partie. --graines
import { jouerScripte } from '../automates/scriptes.mjs';
const i = process.argv.indexOf('--graines'), [a, b = a] = process.argv[i + 1].split('-').map(Number);
for (let g = a; g <= b; g++) { const r = jouerScripte('contact', { graine: g }); console.log(JSON.stringify({ essai: 'scripte224', graine: g, etat: r.issue.etat, tic: r.issue.tic, cause: r.issue.cause })); }
