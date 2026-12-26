// Sonde de la décision 207-2 du J3 (cahier, § 0.89) : combien de temps le cœur d'Azur a encore à manger. Une ligne JSON par partie de Premier contact :
// `s`, chaque seconde, [secondes, ce qui reste sous le corps de son cœur (le nombre du panneau, VI_RESTE), puis par flocon mangé [numéro, reste, cellules
// encore pleines]] ; `fin`, l'issue et son tic ; `vide`, le premier tic où ce cœur n'a plus rien. L'erreur des estimateurs se calcule sur ce relevé (duree.py).
//   node tools/sondes/duree-207.mjs --plans vivres,complet3 --graines 501-520 [--lieu 3.parCellule=66,2.parCellule=30]
import { mesurerPlan } from './plans-contact.mjs';
import { lieuChange } from './ouvertures-196.mjs';
import { lireLieu } from '../automates/scriptes.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { coeurCompte, vivresDuCoeur } from '../../src/logique/traiter.js';

const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
const [a, b = a] = lire('graines', '501-502').split('-').map(Number), lieu = lire('lieu', ''), source = { ...lireLieu('contact'), ...lieuChange(lieu) }, V = new Int32Array(2);
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  const s = []; let vide = null;
  const r = mesurerPlan(plan, g, { source, relever: P => {
    const m = mondeDe(P), az = m.organismes[2]; if (m.tic % 10 !== 0 || !az) return;
    const cs = az.etat.coeurs; let c = -1, reste = 0;
    for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) { vivresDuCoeur(m, az, cs[h].cellule, V); if (c < 0 || V[0] < reste) { c = cs[h].cellule; reste = V[0]; } }
    if (c < 0) return;
    const corps = m.corps[c], l = [];
    for (const f of m.etat.gisements) {
      if (!f || !(f.reste > 0)) continue; let u = 0, n = 0;
      for (let dy = -f.rayon; dy <= f.rayon; dy++) for (let dx = -f.rayon; dx <= f.rayon; dx++) { const i = (f.y + dy) * m.L + f.x + dx; if (m.gisement[i] === f.numero && m.proprio[i] === 2 && (corps === 0 || m.corps[i] === 0 || m.corps[i] === corps) && m.reserve[0][i] > 0) { u += m.reserve[0][i]; n++; } }
      if (n > 0) l.push([f.numero, Math.round(u), n]);
    }
    s.push([m.tic / 10, reste, ...l]); if (reste <= 0 && vide === null) vide = m.tic;
  } });
  console.log(JSON.stringify({ lieu, plan, graine: g, etat: r.etat, cause: r.cause, fin: r.tic, vide, s }));
}
