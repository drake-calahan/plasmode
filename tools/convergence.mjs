// PLASMODE v2 — convergence du solveur (consigne 10 a) : trois indicateurs du comportement à plusieurs tolérances du
// gradient conjugué, sur plusieurs graines (moyenne, minimum, maximum), et leur écart quand la tolérance est divisée par 10.
//
//   node tools/convergence.mjs [--tolerances 1e-2,1e-3,1e-4] [--graines 1,2,3,4,5 | a-b] [--param nom=valeur]... [--json]
//
// --json : une ligne JSON par tolérance et par graine (les quatre grandeurs), sans tableau ; des tranches de graines se
// réunissent ensuite (cahier du jalon 1, J1-06b : les cas stables sur 20 graines appariées, règle actuelle contre cap
// continu, --param capContinu=1).
//
// cordon : bande de tissu de 11 cellules de large (x 20 à 71, y 15 à 25 ; m 0,5, φ 0,8, réserve 0,8) entre un grain
//   inépuisable en (68, 20) et le cœur fixe en (22, 20), sans exploration (expérience 1a du prototype, exp-cordon.mjs) ;
//   instant à partir duquel chacune des trois sections x = 36, 45, 54 n'est plus traversée que par une veine épaisse
//   (D ≥ 20), et largeur moyenne des trois sections à 60 s ;
// livraison : partie de référence, prélèvement moyen du cœur de 360 à 420 s ;
// famine : la même partie, à 420 s toute la nourriture disparaît et le joueur se tait (exp-famine.mjs) ; temps pour
//   perdre la moitié des cellules.

import { avancer, soumettre } from '../src/logique/monde.js';
import { sceneReference, creerJoueurPrototype, sceneCordon } from '../src/logique/scenes.js';

const SEUIL = 20;

/** Section verticale x : largeur du corps et nombre de veines épaisses qui la traversent (vers x + 1). */
export function section(monde, org, x) {
  const L = monde.L, id = org.id, proprio = monde.proprio, D = monde.D;
  let largeur = 0, veines = 0;
  for (let y = 1; y < monde.H - 1; y++) {
    const i = y * L + x; if (proprio[i] !== id) continue;
    largeur++;
    if (proprio[i + 1] === id && D[4 * i] >= SEUIL) veines++;                                       // Est
    if (proprio[i + 1 + L] === id && D[4 * i + 2] >= SEUIL) veines++;                               // Sud-Est
    if (proprio[i + 1] === id && proprio[i + L] === id && D[4 * (i + 1) + 3] >= SEUIL) veines++;    // Sud-Ouest de la voisine
  }
  return { largeur, veines };
}

export function cordon(graine, surcharges) {
  const { monde, org } = sceneCordon({ graine, surcharges });
  let une = 0, largeur60 = 0;
  for (let t = 1; t <= 1200; t++) {
    avancer(monde);
    if (t % 10) continue;
    const s = t / 10, a = [36, 45, 54].map(x => section(monde, org, x));
    if (Math.max(...a.map(o => o.veines)) !== 1) une = s + 1;
    if (s === 60) largeur60 = a.reduce((somme, o) => somme + o.largeur, 0) / 3;
  }
  return { une: une > 120 ? Infinity : une, largeur60 };
}

export function partie(graine, surcharges) {
  const { monde, org } = sceneReference({ graine, surcharges }), j = creerJoueurPrototype(monde, org);
  const coeur = [];
  for (let t = 1; t <= 4200; t++) { j.tic(); avancer(monde); if (t % 10 === 0) coeur.push(org.etat.cumul.coeur[0]); }
  const livraison = (coeur[419] - coeur[359]) / 60;
  // famine : plus de nourriture au sol, plus d'intention
  soumettre(monde, { type: 'viser', org: org.id, x: -1, y: -1 });
  for (let k = 0; k < monde.K; k++) monde.reserve[k].fill(0);
  const n0 = org.n; let moitie = Infinity;
  for (let t = 1; t <= 6000 && moitie === Infinity; t++) { avancer(monde); if (t % 10 === 0 && org.n <= n0 / 2) moitie = t / 10; }
  return { livraison, moitie };
}

if (process.argv[1] && process.argv[1].endsWith('convergence.mjs')) {
  const args = process.argv.slice(2), o = { tolerances: [1e-2, 1e-3, 1e-4], graines: [1, 2, 3, 4, 5], surcharges: {}, json: false };
  for (let a = 0; a < args.length; a++) {
    const v = args[a];
    if (v === '--tolerances') o.tolerances = args[++a].split(',').map(Number);
    else if (v === '--graines') {
      const t = args[++a], m = /^(\d+)-(\d+)$/.exec(t);
      o.graines = m ? Array.from({ length: Number(m[2]) - Number(m[1]) + 1 }, (_, k) => Number(m[1]) + k) : t.split(',').map(Number);
    }
    else if (v === '--param') { const [nom, x] = args[++a].split('='); o.surcharges[nom] = Number(x); }
    else if (v === '--json') o.json = true;
    else throw new Error(`convergence : option inconnue ${v}`);
  }
  const noms = { une: 'cordon : une seule veine dès (s)', largeur60: 'cordon : largeur à 60 s', livraison: 'livraison au cœur à 420 s', moitie: 'famine : moitié perdue en (s)' };
  const resultats = [];
  for (const tol of o.tolerances) {
    const r = { une: [], largeur60: [], livraison: [], moitie: [] };
    for (const graine of o.graines) {
      const s = { tolerance: tol, ...o.surcharges }, c = cordon(graine, s), p = partie(graine, s);
      r.une.push(c.une); r.largeur60.push(c.largeur60); r.livraison.push(p.livraison); r.moitie.push(p.moitie);
      // (JSON écrit l'infini « null » : « jamais » est écrit en clair)
      const v = x => Number.isFinite(x) ? x : 'jamais';
      if (o.json) console.log(JSON.stringify({ tolerance: tol, graine, parametres: o.surcharges, une: v(c.une), largeur60: v(c.largeur60), livraison: v(p.livraison), moitie: v(p.moitie) }));
    }
    resultats.push(r);
  }
  if (o.json) process.exit(0);
  const moy = l => l.reduce((s, v) => s + v, 0) / l.length, f = v => Number.isFinite(v) ? (Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2)) : 'jamais';
  console.log(`graines ${o.graines.join(',')} ; moyenne [minimum, maximum] ; écart : à la tolérance divisée par 10${Object.keys(o.surcharges).length ? ' ; paramètres ' + JSON.stringify(o.surcharges) : ''}`);
  for (const cle of Object.keys(noms)) {
    const cases = resultats.map((r, k) => {
      const l = r[cle], m = moy(l);
      let ecart = '';
      if (k + 1 < resultats.length) { const m2 = moy(resultats[k + 1][cle]); ecart = `, écart ${(100 * (m2 - m) / m).toFixed(1)} %`; }
      return `tol ${o.tolerances[k]} : ${f(m)} [${f(Math.min(...l))}, ${f(Math.max(...l))}]${ecart}`;
    });
    console.log(`${noms[cle].padEnd(34)} ${cases.join('  |  ')}`);
  }
}
