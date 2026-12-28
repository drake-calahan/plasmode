// Sonde T2b-1b, point 5 (décisions 190 et 191 c du cahier du J3 ; docs/v2/s1/lot-t2b-1b.md) : que vaut rentrer les branches mortes ?
//   node tools/sondes/branche-t2b1b.mjs --lieu detour --graines 1-20 [--duree 720]
//   node tools/sondes/branche-t2b1b.mjs --agreger <relevés…>
// Le Scripté joue le lieu, deux fois : tel quel (`laisse`), et en rentrant chaque branche morte de TAILLE cellules au moins, dès qu'elle est vue, une fois par
// pouls à partir du tic 600 (`rentre`). Une ligne par partie : l'issue, le tic, le score, et ce que la variante a rentré. À la première branche morte de la partie
// `laisse`, la partie se copie aussi en deux, la laisser ou la rentrer, pendant `duree` tics sans autre ordre : `copie` dit l'écart (rentrer moins laisser) de la
// matière du corps (`S`, le tissu ; `porte`, le tissu, les réserves et le stock mobile), du Trésor, de l'entretien payé et de ce qui est tombé au sol, à 180 tics et à la
// fin ; `rompu`, les ruptures de la copie rentrée en 240 tics ; `laisse`, le tissu du bras laissé, au départ, à 180 tics et à la fin. Relevé de la règle d'avant (le bras fondait partout à la fois) : docs/v2/s1/releves/t2b1b-branche-avant.jsonl.
import { readFileSync } from 'node:fs';
import { restaurerPartie, instantanePartie, avancerPartie, evenements, soumettreJoueur, mondeDe } from '../../src/jeu/partie.js';
import { brancheMorte } from '../../src/logique/branche.js';
import { jouerScripte, lireLieu } from '../automates/scriptes.mjs';

const TAILLE = 8, DEBUT = 600;
/** La plus grande branche morte du corps du joueur, de TAILLE cellules au moins et pas encore rentrée : { x, y, n }, ou null. */
function plusGrande(M) {
  const org = M.organismes[1], vus = new Set(); let mieux = null;
  for (let a = 0; a < org.n; a += 3) {
    const c = org.liste[a]; if (vus.has(c) || M.rendue[c] !== 0) continue;
    const n = brancheMorte(M, org, c), B = M.travail.branche.cellules; for (let k = 0; k < n; k++) vus.add(B[k]);
    if (n >= TAILLE && (mieux === null || n > mieux.n)) mieux = { x: c % M.L, y: Math.floor(c / M.L), n };
  }
  return mieux;
}
const lireCorps = M => {
  const org = M.organismes[1], P = org.P, cu = org.etat.cumul; let S = 0, porte = 0;
  for (let a = 0; a < org.n; a++) { const i = org.liste[a], t = P.composition[0] * M.m[i] + M.mtEcart[0][i]; S += t; porte += t + M.provision[0][i] + M.chantier[0][i] + (P.capacite[0] * M.m[i] + P.capaciteVeine[0] * M.vol[i]) * M.facteurC[i] * M.phi[0][i]; }
  return { S, porte, tresor: org.etat.coeurs.reduce((s, h) => s + (h.cellule >= 0 ? h.tresor[0] : 0), 0), entretien: cu.entretien[0], sol: cu.detritus[0] };
};
// le tissu du joueur sur les cellules d'un bras, en S
const tissu = (M, bras) => +bras.reduce((t, i) => t + (M.proprio[i] === 1 ? M.organismes[1].P.composition[0] * M.m[i] : 0), 0).toFixed(2);
function copier(P, source, b, duree) {
  let rompu = 0; const M0 = mondeDe(P), bras = [...M0.travail.branche.cellules.slice(0, brancheMorte(M0, M0.organismes[1], b.y * M0.L + b.x))], laisse = [tissu(M0, bras)];
  const etat = instantanePartie(P), lignes = ['laisse', 'rentre'].map(nom => {
    const Q = restaurerPartie(source, structuredClone(etat)), l = []; if (nom === 'rentre') soumettreJoueur(Q, { type: 'rendre', x: b.x, y: b.y });
    for (let n = 1; n <= duree; n++) { if (avancerPartie(Q, 1) === 0) break; const ev = evenements(Q); if (nom === 'rentre' && n <= 240) rompu += ev.filter(e => e.type === 'rupture' && e.org === 1).length; if (nom === 'laisse' && (n === 180 || n === duree)) laisse.push(tissu(mondeDe(Q), bras)); if (n === 180) l.push(lireCorps(mondeDe(Q))); }
    if (l.length === 0) l.push(lireCorps(mondeDe(Q))); l.push(lireCorps(mondeDe(Q))); return l;
  });
  return [...lignes[0].map((l, k) => Object.fromEntries(Object.keys(l).map(c => [c, +((lignes[1][k] ?? lignes[1].at(-1))[c] - l[c]).toFixed(2)]))), { rompu, laisse }];
}
/** Une partie du Scripté (voir l'en-tête). */
export function jouer({ lieu, graine, variante, duree = 720 }) {
  const source = lireLieu(lieu); let ordres = 0, cellules = 0, premiere = null, copie = null, avec = 0, vus = 0;
  const r = jouerScripte(lieu, { graine, duree: source.fin + 10, suivre(P, ev, t) {
    if (t < DEBUT || t % 60 !== 0) return;
    const b = plusGrande(mondeDe(P)); vus++; if (b === null) return;
    avec++;
    if (premiere === null) { premiere = { tic: mondeDe(P).tic, cellules: b.n }; if (variante === 'laisse') copie = copier(P, source, b, duree); }
    if (variante === 'rentre') { soumettreJoueur(P, { type: 'rendre', x: b.x, y: b.y }); ordres++; cellules += b.n; }
  } });
  return { lieu, graine, variante, etat: r.issue.etat, tic: r.ticGagne ?? r.monde.tic, score: r.issue.score ?? null, vus, avec, premiere, ordres, cellules, copie };
}

const args = process.argv.slice(2), lire = (n, d) => { const k = args.indexOf(n); return k < 0 ? d : args[k + 1]; };
if (process.argv[1] && process.argv[1].endsWith('branche-t2b1b.mjs')) {
  if (args[0] === '--agreger') {
    const L = args.slice(1).flatMap(f => readFileSync(f, 'utf8').split('\n').filter(x => x.trim()).map(x => JSON.parse(x))), med = v => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
    const ecarts = (C, k) => Object.fromEntries(Object.keys(C[0]?.copie[k] ?? {}).map(c => [c, med(C.map(l => l.copie[k][c]))]));
    for (const lieu of [...new Set(L.map(l => l.lieu))]) {
      const T = L.filter(l => l.lieu === lieu), V = v => T.filter(l => l.variante === v), dire = v => ({ parties: V(v).length, gagnees: V(v).filter(l => l.etat === 'gagne').length, tic: med(V(v).filter(l => l.etat === 'gagne').map(l => l.tic)), ordres: med(V(v).map(l => l.ordres)) }), C = V('laisse').filter(l => l.copie !== null);
      const couples = V('laisse').map(a => [a, V('rentre').find(b => b.graine === a.graine)]).filter(([a, b]) => b && a.etat === 'gagne' && b.etat === 'gagne');
      console.log(JSON.stringify({ lieu, laisse: dire('laisse'), rentre: dire('rentre'), plusVite: couples.filter(([a, b]) => b.tic < a.tic).length, moinsVite: couples.filter(([a, b]) => b.tic > a.tic).length,
        partDuTemps: med(V('laisse').map(l => +(l.avec / l.vus).toFixed(2))), premiere: { tic: med(C.map(l => l.premiere.tic)), cellules: med(C.map(l => l.premiere.cellules)) }, a180: ecarts(C, 0), fin: ecarts(C, 1), rompues: C.filter(l => l.copie[2]?.rompu > 0).length }));
    }
  } else {
    const [a, b] = lire('--graines', '1-20').split('-').map(Number);
    for (let g = a; g <= (b ?? a); g++) for (const variante of lire('--variantes', 'laisse,rentre').split(',')) console.log(JSON.stringify(jouer({ lieu: lire('--lieu', 'detour'), graine: g, variante, duree: +lire('--duree', 720) })));
  }
}
