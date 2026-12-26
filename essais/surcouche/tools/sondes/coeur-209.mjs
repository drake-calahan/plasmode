// essai : ce que devient ton coeur et ton corps, qui suit [Coeur] ou non. Une ligne par partie. --plans, --graines, --si <condition js sur c>
import { pathToFileURL, fileURLToPath } from 'node:url';
const R = process.env.R ?? fileURLToPath(new URL('../..', import.meta.url));
const imp = f => import(pathToFileURL(R + '/' + f).href);
const { partieEcranJ2 } = await imp('tools/arene-ecran.mjs'), { joueurDePlan, PLANS } = await imp('tools/sondes/plans-contact.mjs'), { suivreEcran } = await imp('tools/sondes/suivre-ecran.mjs'), { evenements } = await imp('src/jeu/partie.js'), F = await imp('src/logique/trame-format.js'), T = await imp('src/interface/lecteur-trame.js');
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number);
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  const S = suivreEcran('contact', { suit: PLANS[plan].suit === true }), s = []; let coupes = [0, 0], morts = [];
  const p = partieEcranJ2('contact', g, { decider: joueurDePlan(plan), suivre: P => { const ev = evenements(P); S.suivre(P, ev); for (const e of ev) { if (e.type === 'coupe') coupes[e.attaquant === 1 ? 0 : 1]++; if (/oeur/.test(e.type) && e.type !== 'coeurDeplace' && e.org === 1) morts.push([e.type, e.tic]); } }, voir: v => {
    S.voir(v); if (v.tic % 50 !== 0) return; const C = v.coeurs, x = C[F.CO_X], y = C[F.CO_Y]; let n = 0, z = 0, d = 99;
    for (let i = 0; i < v.N; i++) if (v.proprio[i] === 1) n++; else if (v.proprio[i] === 2) { z++; const q = Math.hypot(i % v.W - x, Math.floor(i / v.W) - y); if (q < d) d = q; }
    const tenus = []; for (let r = 0; r < F.GI_LIGNES; r++) { const k = r * F.GI_LARGEUR; if (v.gisements[k + F.GI_NUMERO] >= 0 && (v.gisements[k + F.GI_TENU_RAYON] & 1)) tenus.push(v.gisements[k + F.GI_NUMERO]); }
    s.push([v.tic / 10, x, y, Math.round(C[F.CO_TRESOR]), C[F.CO_FAIM], n, z, Math.round(d), Math.round(v.bilan[F.BI_REVENU]), v.vivres[T.VI_RESTE], tenus.join('')]);
  } });
  console.log(JSON.stringify({ plan, graine: g, etat: p.issue.etat, cause: p.issue.cause, tic: p.issue.tic, coupes, morts, propositions: S.propositions, s }));
}
