// essai « le cœur près du front » (étude de la décision 213 c) : une ligne par partie. --plans, --graines, --place laisse|front, --retrait 3 ; la règle à l'essai par l'environnement (FORCE, RAYON : contact.js)
//   front : dès qu'une mêlée dure 6 pas, toutes les 10 s, le cœur part vers la cellule de son corps à `retrait` pas de la plus grosse mêlée (la cellule au contact qui en a le plus à 6 cases) ;
//   laisse : le même joueur, sans cet ordre ;   temoin : une fois, à t0, le cœur va à la cellule d'à côté (ce que change un geste qui ne vise rien).
// t0 : le tic où la première mêlée a duré 6 pas (jusque-là, les deux parties sont la même) ; s : toutes les 10 s, l'état du front ; F : les sommes de la force par tranche de distance.
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan } from './plans-contact.mjs';
import { evenements, mondeDe, soumettreJoueur } from '../../src/jeu/partie.js';
import { coeurCompte } from '../../src/logique/traiter.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), place = lire('place', 'laisse'), retrait = +lire('retrait', 3);
const tranche = d => (d < 0 ? 9 : d <= 5 ? 0 : d <= 10 ? 1 : d <= 15 ? 2 : d <= 20 ? 3 : d <= 30 ? 4 : d <= 45 ? 5 : 6);
let file = null;
// pas dans le corps de `id` (8 voisines, pas ouverts) depuis les cellules `src`
function pas(M, id, src, D) {
  D.fill(-1); file ??= new Int32Array(M.N); let p = 0, q = 0; for (const c of src) if (c >= 0 && M.proprio[c] === id && D[c] < 0) { D[c] = 0; file[q++] = c; }
  while (p < q) { const i = file[p++]; for (let d = 0; d < 8; d++) { const j = i + M.voisin[d]; if (D[j] >= 0 || M.proprio[j] !== id || (M.mur[i + M.pasX[d]] | M.mur[i + M.pasY[d]]) !== 0) continue; D[j] = D[i] + 1; file[q++] = j; } }
}
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  let M = null, t0 = null, suite = 0, DH = null, DG = null, DM = null, dernier = -1e9, ordres = 0, refus = 0, dhF = null; const s = [], ev1 = [], cases = {}, reg = { 1: new Float64Array(12), 2: new Float64Array(12) }, cum = { dm1: 0, dm2: 0, F1: 0, F2: 0 };
  const p = partieEcranJ2('contact', g, { decider: joueurDePlan(plan),
    suivre: P => {
      const ev = evenements(P); M = mondeDe(P); const t = M.tic, T = M.travail; DH ??= [0, new Int32Array(M.N), new Int32Array(M.N)]; DG ??= [0, new Int32Array(M.N), new Int32Array(M.N)]; DM ??= new Int32Array(M.N);
      for (const e of ev) {
        if (e.type === 'coupe') ev1.push([t, e.attaquant === 1 ? 'coupe1' : 'coupe2']);
        else if (e.type === 'refus' && e.org === 1 && e.commande === 'deplacerCoeur') refus++;
        else if (e.type === 'coeurAMerci' || e.type === 'merciLeve') ev1.push([t, e.type + e.org]);
        else if (e.type === 'sortAnnonce') ev1.push([t, 'sort' + e.cible]);
        else if (e.type === 'devore') ev1.push([t, 'devore' + e.org]);
        else if (['coeurPerdu', 'coeurFondu', 'organismeMort'].includes(e.type)) ev1.push([t, e.type + e.org]);
      }
      // (les forces du pas joué : monde.tic vient d'avancer, le pas de contact est au tic ≡ 1)
      if (t % 10 !== 2 || M.organismes.length < 3) return;
      const cont = [null, [], []], presse = [0, 0, 0];
      for (const id of [1, 2]) {
        const o = M.organismes[id], cs = o.etat.coeurs, H = []; for (let h = 0; h < cs.length; h++) if (coeurCompte(cs, h)) H.push(cs[h].cellule);
        for (let k = 0; k < o.n; k++) if (T.cK[o.liste[k]] > 0) cont[id].push(o.liste[k]);
        for (const c of H) for (let d = 0; d < 8; d++) { const j = c + M.voisin[d]; if (M.contactPression[j] > M.contactTenue[j]) presse[id] = 1; }
        if (cont[id].length === 0) continue;
        const G = []; for (let k = 0; k < o.n; k++) { const i = o.liste[k]; if (M.gisement[i] !== 0 && M.reserve[0][i] > 0) G.push(i); }
        pas(M, id, H, DH[id]); pas(M, id, G, DG[id]);
        let n = 0, m1 = 0, m2 = 0, m3 = 0, my = 0; const R = o.etat.revenu[0], r = R < 5 ? 0 : R < 10 ? 1 : R < 20 ? 2 : 3;
        const L = [];
        for (const i of cont[id]) {
          const f = T.cF[i], h = DH[id][i], q = DG[id][i], x = M.phi[0][i]; let mord = 0; for (let d = 0; d < 8; d++) mord |= (o.couloir[i] >> M.proprio[i + M.voisin[d]]) & 1;
          const cle = `${id}|${tranche(h)}|${tranche(q)}|${mord}|${r}`, z = cases[cle] ??= [0, 0, 0, 0, 0]; z[0]++; z[1] += f; z[2] += x; z[3] += M.contactPression[i] > M.contactTenue[i] ? 1 : 0; z[4] += T.cDm[i];
          cum['F' + id] += f; cum['dm' + id] += T.cDm[i];
          if (h >= 0 && q >= 0) { L.push(h, q, mord, f); n++; m1 += h; m2 += q; m3 += mord; my += f; }
        }
        if (n >= 5) { m1 /= n; m2 /= n; m3 /= n; my /= n; const Z = reg[id]; Z[0] += n; Z[1]++; for (let k = 0; k < L.length; k += 4) { const u = L[k] - m1, v = L[k + 1] - m2, w = L[k + 2] - m3, y = L[k + 3] - my; Z[2] += u * u; Z[3] += u * v; Z[4] += u * w; Z[5] += v * v; Z[6] += v * w; Z[7] += w * w; Z[8] += u * y; Z[9] += v * y; Z[10] += w * y; Z[11] += y * y; } }
      }
      suite = cont[1].length > 0 ? suite + 1 : 0; if (t0 === null && suite >= 6) t0 = t;
      const o1 = M.organismes[1], o2 = M.organismes[2], cs = o1.etat.coeurs; let h = -1; for (let k = 0; k < cs.length && h < 0; k++) if (coeurCompte(cs, k)) h = k;
      // la plus grosse mêlée : la cellule au contact qui en a le plus à 6 cases ; à égalité, la plus proche du cœur
      let j = -1, m = -1; for (const i of cont[1]) { const x = i % M.L, y = (i - x) / M.L; let c = 0; for (const k of cont[1]) { const u = k % M.L - x, v = (k - k % M.L) / M.L - y; if (u * u + v * v <= 36) c++; } if (DH[1][i] >= 0 && (c > m || (c === m && DH[1][i] < DH[1][j]))) { m = c; j = i; } }
      dhF = j < 0 ? null : DH[1][j];
      if (place === 'temoin' && t0 === t && h >= 0) { const c = cs[h].cellule; for (let d = 0; d < 8; d++) { const q = c + M.voisin[d]; if (M.proprio[q] === 1 && (M.mur[c + M.pasX[d]] | M.mur[c + M.pasY[d]]) === 0) { ordres++; soumettreJoueur(P, { type: 'deplacerCoeur', coeur: h, x: q % M.L, y: (q - q % M.L) / M.L }); break; } } }
      if (place === 'front' && t0 !== null && h >= 0 && j >= 0 && t - dernier >= 100) {
        dernier = t; pas(M, 1, [j], DM); const c = cs[h].cellule; let but = -1;
        // sur le chemin du cœur à la mêlée, la cellule à `retrait` pas d'elle
        if (DM[c] > retrait) { but = c; while (DM[but] > retrait) { let k = -1; for (let d = 0; d < 8 && k < 0; d++) { const q = but + M.voisin[d]; if (M.proprio[q] === 1 && DM[q] === DM[but] - 1 && (M.mur[but + M.pasX[d]] | M.mur[but + M.pasY[d]]) === 0) k = q; } if (k < 0) break; but = k; } }
        if (but >= 0) { ordres++; soumettreJoueur(P, { type: 'deplacerCoeur', coeur: h, x: but % M.L, y: (but - but % M.L) / M.L }); }
      }
      if (t % 100 === 2) s.push([(t - 2) / 10, o1.n, o2.n, cont[1].length, cont[2].length, dhF, o1.etatJ2.contact.mortes, o2.etatJ2.contact.mortes, presse[1], presse[2], h < 0 ? null : cs[h].faim, h < 0 ? null : Math.round(cs[h].tresor[0]), +cum.F1.toFixed(1), +cum.F2.toFixed(1), h < 0 ? null : cs[h].cellule, o2.etat.coeurs[0]?.cellule ?? null, +o1.etat.revenu[0].toFixed(1), +o2.etat.revenu[0].toFixed(1)]);
    } });
  console.log(JSON.stringify({ essai: process.env.NOM ?? 'base', place, plan, graine: g, ...p.issue, t0, ordres, refus, s, ev: ev1, reg: { 1: [...reg[1]].map(x => +x.toPrecision(7)), 2: [...reg[2]].map(x => +x.toPrecision(7)) }, cases: Object.fromEntries(Object.entries(cases).map(([k, v]) => [k, v.map(x => +x.toPrecision(5))])) }));
}
