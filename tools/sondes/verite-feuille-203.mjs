// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-1 et 203-3) : ce que dit la feuille d'Azur, touchée n'importe où sur elle, est-il vrai ? Un plan joue Premier contact ; toutes
// les secondes, chaque cellule d'Azur que le joueur voit est « touchée » (feuille-azur.js), et chaque ligne est relue dans le monde, par un code qui n'est pas celui de l'écran :
//   son cœur        l'un de ses vrais cœurs (ou un second, s'il ne lui reste que ceux-là) est à deux cellules au plus ; ta force et sa tenue sont celles du pas de contact, sur une
//                   cellule d'Azur contre lui, et tes cellules celles qui la touchent encore après ce pas ; « rien ne le presse » : aucune force à toi n'y passe sa tenue par un passage
//                   ouvert (une diagonale dont un coin est à toi est fermée : la règle ne la compte pas) ; le compte est celui de la ligne de merci ; « plus de flocon » : aucune cellule
//                   de son corps n'a rien à manger sous elle ;
//                   « le compte redescend » (décision 210-1) : la ligne de merci a perdu un pas, et n'en a pas repris depuis ;
//   la part grise   une part promise contient la place du cercle et touche ce reste, son tic est sa coupure plus 180 (ou son dernier contact plus 180, 210-3), son nombre de cellules est le sien ; « aucun flocon » : elle n'en a pas ; « tant que tu la touches » : une cellule à toi la touche ;
//   le second cœur  un cœur provisoire bat à deux cellules au plus, et son vrai cœur vit : le presser ne compte pas pour la merci ; le geste seul : un tel cœur, et son vrai cœur est mort.
//   node tools/sondes/verite-feuille-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3,assaut+lame…]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { pourquoiIci } from '../../src/interface/feuille-azur.js';
import { autourDuCoeur } from './presser-203.mjs';
import { joueurALame } from './recousues-203.mjs';
import { partsSansCoeur, partTouchee } from './second-203.mjs';

const JOUEUR = 1, AZUR = 2, DELAI = 180;

/** Les parts sans cœur que touche, de proche en proche par des cellules coupées, celle qui porte la cellule i. */
function voisines(m, parts, i) {
  const L = m.L, q0 = parts.find(q => q.cellules.includes(i)); if (q0 === undefined) return [];
  const vues = new Set([q0]);
  for (const q of vues) for (const c of q.cellules) for (let d = -1; d <= 1; d++) for (let e = -1; e <= 1; e++) { const o = parts.find(r => !vues.has(r) && r.cellules.includes(c + d * L + e)); if (o !== undefined) vues.add(o); }
  return [...vues];
}

const COTES = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
/** Tes cellules collées à la cellule j, après le pas. */
function encore(m, j) { let n = 0; for (const [u, w] of COTES) if (m.proprio[j + u + w * m.L] === JOUEUR && m.mur[j + u] === 0 && m.mur[j + w * m.L] === 0) n++; return n; }
/** Du cœur c à la cellule j d'Azur qui le touche : elle est encore à elle, et aucun coin de la diagonale n'est à un autre qu'elle. */
function passage(m, c, j) {
  const L = m.L, dx = (j % L) - (c % L), dy = ((j - j % L) - (c - c % L)) / L, libre = i => m.mur[i] === 0 && (m.proprio[i] === 0 || m.proprio[i] === AZUR);
  return m.proprio[j] === AZUR && (dx === 0 || dy === 0 || (libre(c + dx) && libre(c + dy * L)));
}

/** Une partie : { plan, graine, lues: { phrase: cellules touchées }, nFaux, faux }. */
export function mesurerFeuille(plan, graine) {
  const J = joueurALame(plan, graine), lues = {}, faux = []; const bas = new Map(); let P0 = null, pose = false, pas = null, avant = null, nFaux = 0, tombes = 0;
  const p = partieEcranJ2('contact', graine, { decider: J.decider, suivre: P => {
    P0 = P; const m = mondeDe(P); if (pose) return; pose = true;
    // l'étape des contacts vide sa table au pas suivant : ses forces se lisent juste après elle
    const E = m.etapes.find(e => e.nom === 'contacts'), contacts = E.fonction;
    E.fonction = m => {
      const Q = m.proprio.slice(), az = m.organismes[AZUR]; if (m.tic % 10 === 1) avant = Q; contacts(m); if (m.tic % 10 !== 1 || az === undefined) return;
      const T = m.travail, compteDe = h => Math.min(6, m.etatJ2.mercis.find(x => x.org === AZUR && x.attaquant === JOUEUR && x.coeur === h)?.compte ?? 0);
      az.etat.coeurs.forEach((o, h) => { const k = compteDe(h), a = bas.get(h) ?? { k: 0, bas: false }; bas.set(h, { k, bas: k < a.k ? k > 0 : k === a.k && a.bas }); });
      pas = new Map(az.etat.coeurs.map((o, h) => [o.cellule, { A: o.cellule < 0 ? [] : autourDuCoeur(m, Q, o.cellule).filter(a => a.n > 0).map(a => [encore(m, a.j), 100 * (a.f - T.cF[a.j]), 100 * T.contactTenue[a.j], a.f > a.r && passage(m, o.cellule, a.j)]), compte: compteDe(h), bas: bas.get(h).bas }]));
    };
  }, voir: v => {
    const m = mondeDe(P0); J.voir(v, m); const t = v.tic; if (t !== m.tic - 1 || t % 10 !== 1 || pas === null || !m.organismes[AZUR]) return;
    const L = v.W, C = m.organismes[AZUR].etat.coeurs, parts = partsSansCoeur(m, AZUR), pres = (i, c) => c >= 0 && Math.max(Math.abs(i % L - c % L), Math.abs(((i / L) | 0) - ((c / L) | 0))) <= 2;
    for (let i = 0; i < v.N; i++) {
      if (v.proprio[i] !== AZUR) continue;
      const o = pourquoiIci(v, AZUR, 2, i % L, (i / L) | 0); if (o === null) continue;
      const mot = o.lignes[0].replaceAll('\u00a0', ' '), nom = mot.replace(/\d+/g, 'N'), dire = q => { nFaux++; if (faux.length < 20) faux.push([t, i % L, (i / L) | 0, mot, q]); }; lues[nom] = (lues[nom] ?? 0) + 1;
      if (o.reste) {
        const s = mot.match(/dans (\d+) s/), n = mot.match(/: (\d+) cellules/), Q = s === null ? parts.filter(q => q.cellules.includes(i)) : voisines(m, parts, i);
        if (Q.length === 0) { dire('pas une part'); continue; }
        if (s !== null && !Q.some(q => q.droit && q.flocon > 0 && Math.max(0, Math.ceil((q.depuis + DELAI - t) / 10)) === +s[1] && (n === null || +n[1] === q.cellules.length))) dire(JSON.stringify(Q.map(q => [q.droit, q.flocon, (q.depuis + DELAI - t) / 10, q.cellules.length])));
        if (/^Aucun flocon/.test(mot) && Q[0].flocon !== 0) dire('un flocon');
        if (/^Tant que tu la touches/.test(mot) && !voisines(m, parts, i).some(q => q.droit && q.flocon > 0 && partTouchee(m, AZUR, q.cellules, avant))) dire('rien à toi ne la touche');
        continue;
      }
      if (/^Second/.test(mot)) { if (!C.some(c => c.provisoire === 1 && pres(i, c.cellule))) dire('aucun second cœur ici'); else if (!C.some(c => c.provisoire !== 1 && c.cellule >= 0)) dire('le presser compte : son vrai cœur est mort'); continue; }
      if (/^Presse-le/.test(mot)) { if (!C.some(c => c.provisoire === 1 && pres(i, c.cellule)) || C.some(c => c.provisoire !== 1 && c.cellule >= 0)) dire('aucun cœur né qui compte ici'); continue; }
      const seuls = C.every(c => c.provisoire === 1), c = C.find(c => (seuls || c.provisoire !== 1) && c.cellule === v.vivres[1] * L + v.vivres[0]); if (c === undefined || !pres(i, c.cellule)) { dire('aucun cœur ici'); continue; }
      const q = pas.get(c.cellule); if (q === undefined) continue;   // il a bougé depuis le pas de contact
      const k = mot.match(/(\d+) s sur 6/), f = mot.match(/: (\d+) cellules? à toi, ta force (\d+) contre sa tenue (\d+)/);
      // (le cœur que le compte visait meurt au pas même : sa ligne n'a plus de cœur, la trame dit encore son compte ce tic-là, et le cœur d'à côté le porte un dixième de seconde ; compté à part)
      if (m.etatJ2.mercis.some(l => l.org === AZUR && l.attaquant === JOUEUR && l.coeur < 0)) { if (k !== null && +k[1] !== q.compte) tombes++; continue; }
      if (k !== null && +k[1] !== q.compte) dire(`compte ${q.compte}`);
      if (/redescend/.test(mot) !== q.bas) dire(`redescend ${q.bas}`);
      if (/Rien ne presse/.test(mot) && ((q.compte > 0 && !q.bas) || q.A.some(a => a[3]))) dire(JSON.stringify(q));
      if (f !== null && !q.A.some(a => a[0] === +f[1] && Math.abs(Math.max(0, a[1]) - f[2]) <= 0.51 && Math.abs(a[2] - f[3]) <= 0.51)) dire(JSON.stringify(q.A));
      if (/plus de flocon/.test(mot)) { let mange = false; for (let j = 0; j < L * L; j++) if (m.proprio[j] === AZUR && m.corps[j] === m.corps[c.cellule] && m.gisement[j] !== 0 && m.reserve.some(R => R[j] > 0)) mange = true; if (mange) dire('il mange'); }
    }
  } });
  return { plan, graine, issue: p.issue.etat, lues, nFaux, faux, tombes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerFeuille(plan, g)));
}
