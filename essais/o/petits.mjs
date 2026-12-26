import { jouerEcran, coupsMuets } from '../../tools/sondes/ecran-s1.mjs'; import { appendFileSync } from 'node:fs';
const [a,b]=process.argv.slice(2).map(Number); for (let g=a;g<=b;g++){const r=jouerEcran('contact',{graine:g});appendFileSync('out/c-petits.jsonl',JSON.stringify({g,coups:r.coups.map(c=>[c.genre,c.tic]),petits:r.petits.map(p=>[p.tic,p.cellules]),muets:coupsMuets(r)})+'\n');}
