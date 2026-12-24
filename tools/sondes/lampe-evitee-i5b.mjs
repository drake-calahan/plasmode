// Sonde des corrections d'I5-carmin-b (défaut M1 de contre-i5-carmin-b.md ; décisions 78 f et 86 j : une sonde dont un
// chiffre est cité vit dans tools/sondes/, avec sa fumée dans tests/carmin-i5b.test.mjs (11)) : la porte lampeEvitee
// (décision 145 h, D3 d'I5-carmin) mesurée sur des parties réelles de La lampe, jouées par le Scripté de l'arène
// (jouerScripte), avec sa parade (le joueur de référence) et sans elle (`parade: false`, le joueur sans parade de J2-15).
// Une ligne JSON par partie, puis le résumé.
//   node tools/sondes/lampe-evitee-i5b.mjs [--graines 1-10] [--sans-parade] [--json]
// Par lampe qui brûle (annonce de genre 2 à centre, forme gisement), entre son annonce et sa chute :
//   n0     : etatJ2.lampeZone lu au premier tic qui suit l'annonce (les cellules du joueur, cœurs exceptés, dans le disque) ;
//   nMax   : le plus grand compte du même disque à un tic de l'annonce (la zone « sur toute la durée de l'annonce ») ;
//   n1     : le compte au dernier tic avant la chute (la logique compte au tic de la chute, après la croissance du tic) ;
//   dMin   : la plus petite distance au centre d'une cellule du joueur pendant l'annonce (le rayon est 4).
// Par partie : la clé etat.lieu.lampeEvitee à la fin (absente si la logique ne l'a pas écrite), la porte que la campagne
// en tire (porterDe, 0 sans clé), la page du jour 7 qui en sort (pageJour7 : « evitee » ou « restee »), et les valeurs
// que donneraient les lectures proposées au directeur, calculées sur la dernière lampe tombée, sans toucher la logique :
//   C1  (le code, lecture d'I5-carmin-b) : n0 > 0 → (2·n1 < n0 ? 1 : 0) ; sinon rien d'écrit ;
//   a   (contre-i5-carmin-b, M1, proposition a) : aucune cellule sous la lampe à l'annonce ni ensuite → 1 ; sinon C1 ;
//   b   (proposition b) : la zone comptée sur toute l'annonce, nMax > 0 → (2·n1 < nMax ? 1 : 0) ; sinon rien ;
//   ab  : a et b ensemble (nMax = 0 → 1 ; sinon b).
// Sous charge : les durées ne sont pas des mesures de coût.
import { fileURLToPath } from 'node:url';
import { jouerScripte } from '../automates/scriptes.mjs';
import { mondeDe } from '../../src/jeu/partie.js';
import { porterDe } from '../../src/jeu/campagne.js';
import { pageJour7, PAGES_ACTE_II } from '../../src/interface/textes/acte2.js';

const estCoeur = (org, i) => org.etat.coeurs.some(h => h.cellule === i);

/** Les lampes qui brûlent d'une partie de La lampe à la graine `graine`, et la porte qui en sort. */
export function mesurerLampe(graine, { parade = true } = {}) {
  const lampes = new Map();
  const suivre = P => {
    const m = mondeDe(P), O = m.etatJ2.observateur, org = m.organismes[1];
    if (!O || !O.annonces) return;
    for (const a of O.annonces) {
      if (a.genre !== 2 || a.cx < 0 || O.forme !== 1 || a.tAnnonce < 0) continue;
      if (m.tic <= a.tAnnonce || m.tic >= a.tEffet) continue;
      let l = lampes.get(a.tAnnonce);
      if (!l) { l = { tAnnonce: a.tAnnonce, tEffet: a.tEffet, cx: a.cx, cy: a.cy, n0: m.etatJ2.lampeZone, nMax: 0, n1: 0, dMin: Infinity }; lampes.set(a.tAnnonce, l); }
      const L = m.L, R2 = O.lampeRayon * O.lampeRayon; let n = 0;
      for (let k = 0; k < org.n; k++) {
        const i = org.liste[k], dx = i % L - a.cx, dy = ((i / L) | 0) - a.cy, d2 = dx * dx + dy * dy;
        if (d2 < l.dMin * l.dMin) l.dMin = Math.sqrt(d2);
        if (d2 <= R2 && !estCoeur(org, i)) n++;
      }
      if (n > l.nMax) l.nMax = n;
      l.n1 = n;
    }
  };
  const r = jouerScripte('lampe', { graine, suivre, options: { parade } });
  const m = r.monde, lieu = m.etat.lieu || {};
  const cle = Number.isInteger(lieu.lampeEvitee) ? lieu.lampeEvitee : null;
  const porte = porterDe({ rang: 3, porte: null }, r.P).lampeEvitee;
  const page = pageJour7({ lampeEvitee: porte ?? 0 }).texte === PAGES_ACTE_II[7].evitee ? 'evitee' : 'restee';
  const tombees = [...lampes.values()].filter(l => l.tEffet <= m.tic).map(l => ({ ...l, dMin: Number(l.dMin.toFixed(1)) }));
  const d = tombees.at(-1) ?? null;
  const lire = {
    C1: d && d.n0 > 0 ? (2 * d.n1 < d.n0 ? 1 : 0) : null,
    a: d ? (d.n0 === 0 && d.nMax === 0 ? 1 : d.n0 > 0 ? (2 * d.n1 < d.n0 ? 1 : 0) : null) : null,
    b: d && d.nMax > 0 ? (2 * d.n1 < d.nMax ? 1 : 0) : null,
    ab: d ? (d.nMax === 0 ? 1 : (2 * d.n1 < d.nMax ? 1 : 0)) : null,
  };
  return { graine, parade, issue: r.issue.etat, ticGagne: r.ticGagne, ticFin: m.tic, lampes: tombees, cle, porte: porte ?? null, page, lectures: lire };
}

function graines(s) { const [a, b] = s.split('-').map(Number); const r = []; for (let g = a; g <= (b ?? a); g++) r.push(g); return r; }

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), json = args.includes('--json'), parade = !args.includes('--sans-parade');
  const k = args.indexOf('--graines'), G = graines(k >= 0 ? args[k + 1] : '1-10');
  const t0 = Date.now(), lignes = [];
  for (const g of G) {
    const l = mesurerLampe(g, { parade });
    lignes.push(l);
    console.log(json ? JSON.stringify(l) : `graine ${g} (${parade ? 'parade' : 'sans parade'}) : ${l.issue}${l.ticGagne !== null ? ` au tic ${l.ticGagne}` : ''} ; lampes ${l.lampes.map(x => `[annonce ${x.tAnnonce}, chute ${x.tEffet}, n0 ${x.n0}, nMax ${x.nMax}, n1 ${x.n1}, dMin ${x.dMin}]`).join(' ')} ; clé ${l.cle ?? 'absente'} ; page ${l.page} ; lectures C1 ${l.lectures.C1}, a ${l.lectures.a}, b ${l.lectures.b}, ab ${l.lectures.ab}`);
  }
  const compte = (f, v) => lignes.filter(l => f(l) === v).length;
  const resume = {
    resume: true, parade, graines: G.length, gagnees: compte(l => l.issue, 'gagne'),
    cleEcrite: lignes.filter(l => l.cle !== null).length, pageEvitee: compte(l => l.page, 'evitee'),
    n0Nul: lignes.filter(l => l.lampes.length > 0 && l.lampes.at(-1).n0 === 0).length,
    nMaxNul: lignes.filter(l => l.lampes.length > 0 && l.lampes.at(-1).nMax === 0).length,
    lectures: Object.fromEntries(['C1', 'a', 'b', 'ab'].map(c => [c, { 1: compte(l => l.lectures[c], 1), 0: compte(l => l.lectures[c], 0), rien: compte(l => l.lectures[c], null) }])),
    ms: Date.now() - t0,
  };
  console.log(json ? JSON.stringify(resume) : `résumé : ${JSON.stringify(resume)} (durée sous charge)`);
}
