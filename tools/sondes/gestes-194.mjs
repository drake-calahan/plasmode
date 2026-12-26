// Sonde de la décision 194 (e) du J3 (cahier § 0.76) : le geste que la carte conseille à une partie perdue au temps aurait-il changé cette partie-là ? Pour chaque
// partie perdue au temps (plans-contact.mjs) :
//   - `appel` : la même partie, le même plan, avec un Appel de plus sur le dernier flocon qu'elle a gagné, donné `avance` tics avant qu'elle n'y mange (depuis le départ
//     s'il le faut) : y mange-t-elle encore à la fin (`encore`), et la partie se gagne-t-elle (`etat`, `merci`) ? `pose` : l'Appel a trouvé un jeton libre ;
//   - `lame` : le monde du dernier tic, le trait de quatre cellules le plus près de son cœur qui lui ôte tout (cartes-194.mjs, brasTranchable) tombe, puis 12 s passent
//     sans rien d'autre : est-elle à ta merci ?
//   node tools/sondes/gestes-194.mjs [--graines 1-40] [--plans attendre,trancher] [--avance 1200]
import { pathToFileURL } from 'node:url';
import { copierDans, creerJumelle, mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import { avancer } from '../../src/logique/monde.js';
import { couperSegment } from '../../src/logique/coupe.js';
import { mesurerCoups, coeursAzur } from './coups-194.mjs';
import { table, brasTranchable } from './cartes-194.mjs';

const AZUR = 2, JOUEUR = 1, TROU = 60;
const aMerci = m => m.organismes[AZUR].n > 0 && m.etatJ2.mercis.some(l => l.org === AZUR && l.attaquant === JOUEUR && l.fin >= 0);
/** Joue, et note depuis quand chaque flocon nourrit sans trou de 6 s son cœur le moins nourri ; `ajout(P, m)` : un geste de plus. */
function jouer(plan, graine, ajout = null) {
  let P = null, monde = null, depuis = {}, vu = {}, merci = null;
  const r = mesurerCoups(plan, graine, { suivre: (p, m) => {
    P = p; monde = m; ajout?.(p, m);
    if (merci === null && aMerci(m)) merci = m.tic - 1;
    if ((m.tic - 1) % 10 !== 1 || !(m.organismes[AZUR].n > 0) || coeursAzur(m).length === 0) return;
    for (const n of Object.keys(table(m)?.par ?? {})) { if (vu[n] === undefined || m.tic - vu[n] > TROU + 10) depuis[n] = m.tic - 1; vu[n] = m.tic; }
  } });
  const fin = monde.organismes[AZUR].n > 0 && coeursAzur(monde).length > 0 ? table(monde) : null;
  return { P, monde, issue: r.issue, merci, depuis, mange: fin === null ? [] : Object.keys(fin.par).map(Number), coeur: fin?.coeur ?? -1 };
}
export function mesurerGestes(plan, graine, { avance = 1200 } = {}) {
  const a = jouer(plan, graine); if (a.issue.cause !== 'finDatee') return null;
  const r = { plan, graine, mange: a.mange, depuis: a.mange.map(n => a.depuis[n]), appel: null, lame: null };
  if (a.coeur >= 0 && a.mange.length > 0) {
    const t = brasTranchable(a.monde, a.coeur, true);
    if (t.d > 0) { const J = creerJumelle(a.P); copierDans(J, a.P); const m = J.monde; couperSegment(m, m.organismes[AZUR], ...t.trait); let k = 0; while (k < 120 && !aMerci(m)) { avancer(m); m.evenements.length = 0; k++; } r.lame = { d: t.d, merci: aMerci(m), tics: k }; } else r.lame = { d: t.d };
  }
  if (a.mange.length > 0) {
    const n = a.mange.reduce((x, y) => (a.depuis[y] > a.depuis[x] ? y : x)), T = Math.max(5, a.depuis[n] - avance), g = a.monde.etat.gisements[n + 1]; let pose = null;
    const b = jouer(plan, graine, (P, m) => { if (pose === null && m.tic >= T && m.organismes[JOUEUR].etat.jetons.some(j => j.etat === 0)) { pose = m.tic; soumettreJoueur(P, { type: 'appeler', x: g.x, y: g.y, typeAppel: 'etendue' }); } });
    r.appel = { flocon: n, T: a.depuis[n], pose, encore: b.mange.includes(n), depuis: b.depuis[n] ?? null, etat: b.issue.etat, tic: b.issue.tic, merci: b.merci };
  }
  return r;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number), avance = Number(lire('avance', '1200'));
  for (const plan of lire('plans', 'attendre,trancher').split(',')) for (let g = a; g <= b; g++) { const r = mesurerGestes(plan, g, { avance }); if (r !== null) console.log(JSON.stringify(r)); }
}
