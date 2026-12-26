// essai T2b-7 : des parties entières de Premier contact, volets de 210 par volets, mêmes graines. node jeux210.mjs --plans a,b --graines 1-10 --volets 0,1,2,3,123
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { reglerVolets } from '../../src/logique/traiter.js';
import { joueurDePlan, PLANS } from './plans-contact.mjs';
import { suivreEcran } from './suivre-ecran.mjs';
const lire = (nom, d) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? d : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '1').split('-').map(Number);
for (const plan of lire('plans', 'assaut').split(',')) for (let g = a; g <= b; g++) for (const v of lire('volets', '0').split(',')) {
  reglerVolets(v);
  const J = joueurDePlan(plan), S = plan === 'ordres' ? suivreEcran('contact', { suit: true }) : null, r = { nes: [0, 0, 0], merci: [null, null, null], coupes: 0, siennes: 0 };
  const p = partieEcranJ2('contact', g, { decider: J, ...(S ? { voir: S.voir } : {}), suivre: P => {
    const ev = evenements(P), m = mondeDe(P); S?.suivre(P, ev);
    for (const e of ev) { if (e.type === 'coeurProvisoire') r.nes[e.org]++; if (e.type === 'coeurAMerci') r.merci[e.org] ??= m.tic - 1; if (e.type === 'coupe') { if (e.attaquant === 1) r.coupes++; else r.siennes++; } }
  } });
  console.log(JSON.stringify({ v, plan, g, etat: p.issue.etat, cause: p.issue.cause, tic: p.issue.tic, ...r, emp: v === '0' ? p.empreinte : undefined }));
}
