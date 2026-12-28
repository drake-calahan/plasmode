// PLASMODE v2 — lot T3-6 (décision 276 b) : ce qu'une Citerne prend au stock de P, et ce qu'elle garde (docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet »). Rien du jeu ne change.
//
//   nice -n 19 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/citerne-t36.mjs <a-b> [--jeux nom,…] [--sans]
//
// Une ligne par partie, au lieu livré : gagne, tic ; voeux : pour chaque Citerne vouée, le tic, ses cellules vivantes, le P que sa chair demande (`prix`), le P déjà dans ses cellules (`dedans`), la part de la
//   capacité du corps qu'elles font (`part`), et le pouls d'avant ; actives : [site, tic] ; pouls : à chaque fin de pouls dès le premier vœu, [tic, stock compté, P en Citerne, P pourri, P payé en chair d'organe,
//   P pris par l'entretien, cellules d'organe]. `--sans` : chaque Citerne est défaite au tic où elle devient active (étiolée) : le même corps, le même prix, sans son effet.
import { pathToFileURL } from 'node:url';
import { stockCompte } from '../../src/logique/lieux/objectifs-acte2.js';
import { SITES_MAX, SO_LARGEUR, CELLULES_SITE, S_VOCATION, S_ETAT, S_N, ETATS_SITE, VOCATIONS, refaireOrganes } from '../../src/logique/organes/sites-organe.js';
import { COMPOSITIONS } from '../../src/logique/parametres.js';
import * as T34 from './carmin-t34.mjs';

const P_ = 1, ORGANE = 1, r2 = x => Math.round(100 * x) / 100;
// le stock de P de la cellule i, comme l'objectif le compte (veines, réserve, chantier)
const contenu = (m, J, i) => (J.P.capacite[P_] * m.m[i] + J.P.capaciteVeine[P_] * m.vol[i]) * m.facteurC[i] * m.phi[P_][i] + m.provision[P_][i] + m.chantier[P_][i];
export function lireCiternes(jeu, graine, { sans = false } = {}) {
  const voeux = [], actives = [], pouls = []; let avant = [0, 0, 0];
  const voirChaque = (P, m, ev) => {
    const J = m.organismes[1]; if (!J || J.n === 0) return;
    for (const e of ev) {
      if (e.type === 'organeActif' && e.org === 1) actives.push([e.site, e.tic]);
      if (e.type !== 'voeu' || e.org !== 1 || e.vocation !== VOCATIONS.citerne) continue;
      const o = e.site * CELLULES_SITE, n = J.sitesOrgane[e.site * SO_LARGEUR + S_N]; let prix = 0, dedans = 0, cap = 0, tout = 0, vivantes = 0, masse = 0;
      const c = i => (J.P.capacite[P_] * m.m[i] + J.P.capaciteVeine[P_] * m.vol[i]) * m.facteurC[i];
      for (let a = 0; a < J.n; a++) tout += c(J.liste[a]);
      for (let k = 0; k < n; k++) { const i = J.sitesOrganeCellules[o + k]; if (m.proprio[i] !== 1) continue; vivantes++; dedans += contenu(m, J, i); cap += c(i); masse += m.m[i]; if (m.typeTissu[i] !== ORGANE) prix += Math.max(0, (COMPOSITIONS[ORGANE][P_] - COMPOSITIONS[0][P_]) * m.m[i] - m.mtEcart[P_][i]); }
      voeux.push({ tic: e.tic, site: e.site, cellules: vivantes, empreinte: n, masse: r2(masse), prix: r2(prix), dedans: r2(dedans), part: r2(cap / tout), stock: r2(stockCompte(m, J, P_)), citerne: r2(stockCompte(m, J, P_, true)) });
    }
    if (sans && m.travail.organes.nCiterne > 0) { for (let s = 0; s < SITES_MAX; s++) { const b = s * SO_LARGEUR; if (J.sitesOrgane[b + S_VOCATION] === VOCATIONS.citerne && J.sitesOrgane[b + S_ETAT] === ETATS_SITE.actif) J.sitesOrgane[b + S_ETAT] = ETATS_SITE.etiole; } refaireOrganes(m); }
    if (m.tic % 60 !== 0) return;
    const cu = J.etat.cumul, v = [cu.perissable[P_], cu.construit[P_], cu.entretien[P_]], d = v.map((x, k) => r2(x - avant[k])); avant = v;
    let org = 0; for (let a = 0; a < J.n; a++) if (m.typeTissu[J.liste[a]] === ORGANE) org++;
    if (voeux.length > 0) pouls.push([m.tic, r2(stockCompte(m, J, P_)), r2(stockCompte(m, J, P_, true)), ...d, org]);
  };
  const r = T34.jouer('ecran', 'livre', graine, { jeu, voirChaque });
  return { jeu, sans: sans ? 1 : 0, graine, gagne: r.etat === 'gagne' ? 1 : 0, tic: r.tic, voeux, actives, pouls };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), k = A.indexOf('--jeux'), jeux = k < 0 ? ['sud-f60h75b65k-relais-t78-d30-pare-coud-fuit-s90-relie-va-tranche'] : A[k + 1].split(','), g = /^(\d+)-(\d+)$/.exec(A[0] ?? '');
  if (g === null || jeux.some(j => T34.jeuDe(j) === null)) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/citerne-t36.mjs <a-b> [--jeux nom,…] [--sans]'); process.exit(2); }
  for (let x = Number(g[1]); x <= Number(g[2]); x++) for (const jeu of jeux) console.log(JSON.stringify(lireCiternes(jeu, x, { sans: A.includes('--sans') })));
}
