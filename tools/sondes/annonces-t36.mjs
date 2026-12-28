// PLASMODE v2 — lot T3-6 : ce que l'écran de Carmin annonce, et ce qui vient (docs/v2/s1/lot-t3-6.md, « Ce que l'écran promet »). Rien du jeu ne change.
//
//   nice -n 19 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/annonces-t36.mjs <a-b> [--jeux nom,…] [--joueurs ecran,attend] [--piller]
//
// Une ligne par partie, au lieu livré : gagne, tic ; raids, coupes, lampes : les tics où elle annonce un raid, une coupe contre le joueur, où la lampe est annoncée et celui où elle s'allume ;
//   parades : une ligne par coupe annoncée contre lui, [tic, Appels libres au tic où il répond, raison (0 : la Lame part ; − 1 : pas de réponse), issue (1 : la coupe est tombée ; 0 : elle a eu lieu ; − 1 : ni l'un ni l'autre avant 8 s)] ;
//   raisons : dès que ses raids sont permis (3:00 avant la fin, tic 3600), toutes les secondes, la première condition du raid qui manque (raisonRaid, carmin-l33.mjs), et combien de fois ;
//   piller (`--piller`) : [Piller] forcé quatre pouls sur chaque colonie qu'il touche (tic 3730 en bas, 4250 en haut), puis [Récolter] : N, ses cellules dessus, ce que la fiche annonce au tic de l'ordre
//   (`prevu` ; `demande` : ce qu'elle annonçait avant ce lot, la demande du dernier pouls), et par pouls ce qu'il prend (`pris`), ce qu'elle annonce pour le suivant (`suite`), ses cellules (`miennes`) et celles d'un autre corps (`autres`) sur la colonie au début de ce pouls.
import { pathToFileURL } from 'node:url';
import { apercuRetenue, populationColonie, reglerRetenue, SU_PERMISE, SU_PERMISE_DER, SU_PREVU, SUIVI_LARGEUR } from '../../src/logique/retenue.js';
import { raisonRaid } from './carmin-l33.mjs';
import * as T34 from './carmin-t34.mjs';

const RAIDS = 3600, POULS_FORCES = 4, r2 = x => Math.round(100 * x) / 100;
export const QUAND = Object.freeze({ [T34.C2]: 3730, [T34.C1]: 4250 });
export function lireAnnonces(joueur, jeu, graine, { piller = false } = {}) {
  const raids = [], coupes = [], tombees = [], lampes = [], raisons = {}, libres = new Map(), L = [], deja = { [T34.C1]: 0, [T34.C2]: 0 };
  const voirChaque = (P, m, ev) => {
    for (const e of ev) {
      if (e.type === 'telegraphe' && e.org === 2 && e.genre === 6 && e.cible === 1) coupes.push(e.tic);
      if (e.type === 'annonceTombee' && e.org === 2 && e.genre === 6) tombees.push(e.tic);
      if (e.type === 'raidAnnonce') raids.push(e.tic);
      if (e.type === 'annonce' && e.genre === 2) lampes.push([e.tic, e.tEffet]);
    }
    const J = m.organismes[1], C = m.organismes[2], sur = (o, c) => { let n = 0; if (o) for (let a = 0; a < o.n; a++) { const i = o.liste[a]; if (m.gisement[i] === c + 1 && m.tDelie[i] < 0) n++; } return n; };
    if (C && C.n > 0 && m.tic >= RAIDS && m.tic % 10 === 2) { const r = raisonRaid(m, 2).raison; raisons[r] = (raisons[r] ?? 0) + 1; }
    if (J && m.tic - (coupes.at(-1) ?? -99) < 60) libres.set(m.tic, J.etat.jetons.filter(j => j.etat === 0).length);
    if (!piller || !J || J.n === 0) return;
    for (const c of [T34.C1, T34.C2]) {
      const t0 = QUAND[c], b = c * SUIVI_LARGEUR, s = J.retenueSuivi, v = s[b + SU_PERMISE], neuf = v < deja[c] - 1e-12 || (v === 0 && deja[c] > 0), p = neuf ? s[b + SU_PERMISE_DER] - deja[c] + v : v - deja[c]; deja[c] = v;
      const q = L.find(x => x.c === c), fin = t0 + 60 * POULS_FORCES;
      if (m.tic === t0) {
        const n = sur(J, c), autres = sur(C, c);
        if (n === 0) continue; const avant = J.retenue[c]; reglerRetenue(m, J, c, 2); L.push({ c, avant, N: r2(populationColonie(m, c + 1)), cellules: n, miennes: [n], autres: [autres], prevu: r2(apercuRetenue(m, J, c, 2).parPouls), demande: r2(s[b + SU_PREVU]), pris: [], suite: [] });
      } else if (q !== undefined && m.tic <= fin) {
        const k = Math.floor((m.tic - t0 - 1) / 60); q.pris[k] = (q.pris[k] ?? 0) + p; if ((m.tic - t0) % 60 === 0) { q.suite.push(r2(apercuRetenue(m, J, c, 2).parPouls)); q.miennes.push(sur(J, c)); q.autres.push(sur(C, c)); }
        if (m.tic === fin) reglerRetenue(m, J, c, 1); else if (J.retenue[c] !== 2) reglerRetenue(m, J, c, 2);
      }
    }
  };
  const r = T34.jouer(joueur, 'livre', graine, { jeu, voirChaque, duree: piller ? QUAND[T34.C1] + 60 * POULS_FORCES + 1 : null });
  for (const q of L) q.pris = q.pris.map(r2);
  const parades = coupes.map(t => { const p = r.pares.find(x => x[0] >= t && x[0] < t + 60), dans = x => x >= t && x < t + 80; return [t, libres.get(p === undefined ? t : p[0]) ?? -1, p === undefined ? -1 : p[1], tombees.some(dans) ? 1 : r.lames[3].some(dans) ? 0 : -1]; });
  return { joueur, jeu, graine, gagne: r.etat === 'gagne' ? 1 : 0, tic: r.tic, raids, coupes, parades, lampes, raisons, ...(piller ? { piller: L } : {}) };
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = process.argv.slice(2), opt = (n, d) => { const k = A.indexOf(n); return k < 0 ? d : A[k + 1].split(','); }, g = /^(\d+)-(\d+)$/.exec(A[0] ?? ''), jeux = opt('--jeux', ['sud-f60h75b65k-relais-t78-d30-pare-coud-fuit-s90-relie-va-tranche']), joueurs = opt('--joueurs', ['ecran']);
  if (g === null || jeux.some(j => T34.jeuDe(j) === null) || joueurs.some(j => !T34.JOUEURS.includes(j))) { console.error('usage : node --import ./tools/sondes/rustines-t34.mjs tools/sondes/annonces-t36.mjs <a-b> [--jeux nom,…] [--joueurs ecran,attend] [--piller]'); process.exit(2); }
  for (let k = Number(g[1]); k <= Number(g[2]); k++) for (const joueur of joueurs) for (const jeu of jeux) console.log(JSON.stringify(lireAnnonces(joueur, jeu, k, { piller: A.includes('--piller') })));
}
