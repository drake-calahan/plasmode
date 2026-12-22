// Sonde du lot S1-1c (docs/v2/s1/SPEC.md, § 2.16 ; sa fumée : tests/sondes-s1.test.mjs) : l'événement `rupture` en jeu.
// Elle joue le Scripté d'un lieu et compte, sans rien changer à la partie :
//   - ruptures, et par cause (0 : la cause que la table ne nomme pas) ;
//   - delies : les événements `delie` du joueur ; apparies : ceux qu'une rupture précède depuis la recomposition des corps
//     d'avant (10 tics : composerCorps, au tic ≡ 9) ; sansRupture : les autres (une diagonale fermée par la naissance d'une
//     autre souche, un morceau délié qui se rompt encore) ;
//   - sansDelie : les ruptures qu'aucun `delie` ne suit à la recomposition (morceau mort ou recollé avant elle, relais).
//   - avec --fermetures : les séparations qu'aucune mort du joueur n'explique, au tic même ([tic, cellules séparées, 1 si une
//     autre souche vient de naître au bord du corps]) : une cellule née au coin d'un pas en diagonale le ferme (monde.js, ouverte).
//   nice -n 19 node tools/sondes/ruptures-s1c.mjs [--lieux a,b] [--graines a-b] [--duree n] [--fermetures]
import { fileURLToPath } from 'node:url';
import { jouerScripte, SCRIPTES } from '../automates/scriptes.mjs';
import { ouverte } from '../../src/logique/monde.js';
import { mondeDe } from '../../src/jeu/partie.js';

/** Le relevé d'une partie : `suivre(evenements)` après chaque tic, `bilan()` à la fin. */
export function releveurRuptures() {
  const causes = {}; let ruptures = 0, delies = 0, apparies = 0, sansDelie = 0, attente = [];
  const recomposer = d => { if (d > 0) attente = []; else { sansDelie += attente.length; attente = []; } };
  return {
    suivre(tic, publies) {
      let d = 0;
      // (dans un tic, les morts passent avant la recomposition des corps ; celles d'un contact, au tic ≡ 1, après elle)
      for (const e of publies) {
        if (e.type === 'rupture') { ruptures++; causes[e.cause] = (causes[e.cause] ?? 0) + 1; attente.push(e); }
        else if (e.type === 'delie' && e.org === 1) { d++; delies++; if (attente.some(r => r.cause !== 4 || r.tic < tic)) apparies++; }
      }
      // (le prélèvement, cause 4, tombe à la fin d'un tic ≡ 9, après la recomposition : son delie est celui d'après)
      if (tic % 10 === 9) { const apres = attente.filter(e => e.cause === 4 && e.tic === tic); attente = attente.filter(e => !apres.includes(e)); recomposer(d); attente = apres; }
    },
    bilan: () => ({ ruptures, causes, delies, apparies, sansRupture: delies - apparies, sansDelie }),
  };
}

/** Les séparations sans mort : à chaque tic, les cellules du joueur que ses cœurs atteignaient et n'atteignent plus. */
export function releveurFermetures() {
  const liste = []; let vu = null, avant = null;
  const atteintes = M => {
    const v = new Uint8Array(M.N), f = [];
    for (const H of M.organismes[1].etat.coeurs) if (H.cellule >= 0 && v[H.cellule] === 0) { v[H.cellule] = 1; f.push(H.cellule); }
    while (f.length > 0) { const i = f.pop(); for (let d = 0; d < 8; d++) { const j = i + M.voisin[d]; if (M.proprio[j] === 1 && v[j] === 0 && ouverte(M, i, d)) { v[j] = 1; f.push(j); } } }
    return v;
  };
  return {
    suivre(M, tic) {
      const v = atteintes(M), p = M.proprio;
      if (vu !== null) {
        let separees = 0, mortes = 0, nee = 0;
        for (let i = 0; i < M.N; i++) {
          if (avant[i] === 1 && p[i] !== 1) mortes++;
          if (p[i] === 1 && vu[i] === 1 && v[i] === 0) separees++;
          if (p[i] > 1 && avant[i] === 0) for (let d = 0; d < 8; d++) if (vu[i + M.voisin[d]] === 1) nee = 1;
        }
        if (separees > 0 && mortes === 0) liste.push([tic, separees, nee]);
      }
      vu = v; avant = Uint8Array.from(p);
    },
    bilan: () => liste,
  };
}

export function mesurerRuptures(lieu, graine, { duree = 7200, fermetures = false } = {}) {
  const rel = releveurRuptures(), fer = fermetures ? releveurFermetures() : null;
  const r = jouerScripte(lieu, { graine, duree, suivre: (P, ev, t) => { rel.suivre(t, ev); if (fer !== null) fer.suivre(mondeDe(P), t); } });
  return { lieu, graine, tics: r.issue.tic ?? null, ...rel.bilan(), ...(fer !== null ? { fermetures: fer.bilan() } : {}), issue: r.issue.etat };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = { lieux: ['eveil', 'detour', 'contact', 'lampe'], a: 1, b: 10, duree: 7200, fermetures: process.argv.includes('--fermetures') }, A = process.argv.slice(2).filter(a => a !== '--fermetures');
  for (let i = 0; i < A.length; i += 2) {
    const v = A[i + 1] ?? '', g = /^(\d+)-(\d+)$/.exec(v);
    if (A[i] === '--lieux' && v.split(',').every(n => SCRIPTES.includes(n))) o.lieux = v.split(',');
    else if (A[i] === '--graines' && g !== null && +g[1] >= 1 && +g[2] >= +g[1]) { o.a = +g[1]; o.b = +g[2]; }
    else if (A[i] === '--duree' && /^[1-9]\d*$/.test(v)) o.duree = +v;
    else { console.error(`ruptures-s1c : argument « ${A[i]} ${v} » ; usage : [--lieux a,b] [--graines a-b] [--duree n] [--fermetures]`); process.exit(2); }
  }
  for (const lieu of o.lieux) {
    const S = { resume: true, lieu, parties: 0, ruptures: 0, causes: {}, delies: 0, apparies: 0, sansRupture: 0, sansDelie: 0 };
    for (let g = o.a; g <= o.b; g++) {
      const l = mesurerRuptures(lieu, g, { duree: o.duree, fermetures: o.fermetures });
      console.log(JSON.stringify(l)); S.parties++;
      for (const c of ['ruptures', 'delies', 'apparies', 'sansRupture', 'sansDelie']) S[c] += l[c];
      for (const [c, n] of Object.entries(l.causes)) S.causes[c] = (S.causes[c] ?? 0) + n;
    }
    console.log(JSON.stringify(S));
  }
}
