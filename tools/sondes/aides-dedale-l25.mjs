// PLASMODE v2 — la sonde des aides de vouer et du soin au Dédale (lot L2-5 du J3, décision 119 g du cahier : « L2-5 écrit
// donc leurs deux aides, proposées au directeur (décision 44), et il les mesure sur les parties du Scripté »), versée au
// dépôt par les décisions 78 (f) et 86 (j).
//
// Ce qu'elle mesure, par graine, sur la partie du Scripté complet du Dédale (jouerScripte, sans écran) : les sites mûrs du
// joueur (événements siteMur, org 1) — leur nombre, le tic du premier, les cartes offertes (a2 = c1 + 16·c2 + 256·c3 depuis le lot L11 du J4, c1 + 8·c2 + 64·c3 avant ; lues
// par cartesSiteMur du carnet) et celles dont la notion est ouverte au Dédale (notions et aides de dedale.json) ; les
// commandes du journal de la partie qui sont les gestes de ces deux aides : vouer, et appeler { typeAppel: 'soin' } ;
// enfin si le conseil dedale.siteMur sortirait (le premier site mûr du joueur dont une carte est ouverte, 119 b).
//
// Usage : nice -n 19 node tools/sondes/aides-dedale-l25.mjs [--graines a-b] [--duree t]
//   (graines 1-10, 7 200 tics par défaut). Une ligne JSON par graine (issue, sitesMurs, premierMur, murs : [{ tic, site,
//   cartes, ouvertes }], conseilSiteMur, vouer, soin, secondes), puis { resume }. Les temps sont mesurés sous charge.
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { cartesSiteMur } from '../../src/interface/carnet.js';
import { jouerScripte } from '../automates/scriptes.mjs';

const DEDALE = JSON.parse(readFileSync(new URL('../../src/logique/lieux/dedale.json', import.meta.url), 'utf8'));
/** Les notions et aides ouvertes au Dédale. */
export const NOTIONS_DEDALE = Object.freeze([...DEDALE.notions, ...(DEDALE.aides ?? [])]);

/** Mesure une partie du Scripté complet du Dédale à la graine `graine`. */
export function mesurerAides(graine, { duree = 7200 } = {}) {
  const murs = [];
  const suivre = (P, ev) => {
    for (const e of ev) {
      if (e.type !== 'siteMur' || e.org !== 1) continue;
      const cartes = cartesSiteMur(e.cartes);
      murs.push({ tic: e.tic, site: e.site, cartes, ouvertes: cartes.filter(n => NOTIONS_DEDALE.includes(n)) });
    }
  };
  const r = jouerScripte('dedale', { graine, duree, suivre });
  const cmds = r.journal.map(j => j.commande).filter(c => c !== null && typeof c === 'object');
  const vouer = cmds.filter(c => c.type === 'vouer').length;
  const soin = cmds.filter(c => c.type === 'appeler' && c.typeAppel === 'soin').length;
  const conseil = murs.find(m => m.ouvertes.length > 0) ?? null;
  return {
    graine, issue: { etat: r.issue.etat, cause: r.issue.cause ?? null, tic: r.issue.tic },
    sitesMurs: murs.length, premierMur: murs[0]?.tic ?? null, murs, conseilSiteMur: conseil?.tic ?? null, vouer, soin,
  };
}

function arguments_(argv) {
  const o = { graines: [1, 10], duree: 7200 };
  for (let k = 0; k < argv.length; k++) {
    if (argv[k] === '--graines') { const [a, b] = argv[++k].split('-').map(Number); o.graines = [a, b ?? a]; }
    else if (argv[k] === '--duree') o.duree = Number(argv[++k]);
    else throw new RangeError(`argument inconnu « ${argv[k]} »`);
  }
  if (!Number.isInteger(o.graines[0]) || !Number.isInteger(o.graines[1]) || o.graines[0] > o.graines[1]) throw new RangeError('--graines a-b');
  if (!(o.duree > 0)) throw new RangeError('--duree t > 0');
  return o;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let o;
  try { o = arguments_(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(2); }
  const resume = { parties: 0, avecSiteMur: 0, avecCarteOuverte: 0, vouer: 0, soin: 0, cartes: {}, sousCharge: true };
  const t0 = Date.now();
  for (let g = o.graines[0]; g <= o.graines[1]; g++) {
    const t = Date.now(), m = mesurerAides(g, { duree: o.duree });
    console.log(JSON.stringify({ ...m, secondes: (Date.now() - t) / 1000 }));
    resume.parties++;
    if (m.sitesMurs > 0) resume.avecSiteMur++;
    if (m.conseilSiteMur !== null) resume.avecCarteOuverte++;
    resume.vouer += m.vouer; resume.soin += m.soin;
    for (const c of m.murs.flatMap(x => x.cartes)) resume.cartes[c] = (resume.cartes[c] ?? 0) + 1;
  }
  resume.secondes = (Date.now() - t0) / 1000;
  console.log(JSON.stringify({ resume }));
}
