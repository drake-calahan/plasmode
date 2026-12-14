// PLASMODE v2 — la table de parade du raid de Carmin (J3-34 (b), lot R9 du J3 ; cahier du J3, partie 2 § 2.8 et § 2.9 ;
// décision 14). Sur sceneRaid (src/logique/scenes.js), pour chaque parade de PARADES_RAID et chaque graine, une partie de
// T tics au plus (arrêtée au tic qui suit raidFini) : le tic de l'annonce t_A, le tic de perte de la première cellule de
// front, et l'issue publiée par raidFini (pont sauvé ou tombé, pertes).
//
// Choix du lot R9 (lot-r9.md § 4) :
// - « cellule de front » : une cellule au joueur, au tic t_A, dans la fenêtre 7 × 7 centrée sur l'épingle du raid (la
//   fenêtre où le § 2.8 compte les pertes : « à ≤ 3 cellules de la cible ») ; le tic de perte est le premier tic t > t_A
//   après lequel l'une d'elles n'est plus au joueur (−1 si aucune ne se perd avant la fin de la partie) ;
// - les parts « à l'annonce » et « au raid » des parades sont jouées par tests/aides/raid.mjs (jouerParadeRaid) : la
//   contre-Poussée est un Appel puis la Poussée (décision 14, sans soin ; deux lectures, ci-dessous) ;
//   la part « avant » (Cuirasse au front, second chemin) est posée par la scène (sceneRaid, parade) ;
// - une partie sans raid (aucun raidAnnonce avant T) a l'issue « sans raid » : le pont n'est pas visé.
//
// Usage : node tools/parade-raid.mjs [--graines a-b] [--parades p1,p2] [--tics T] [--litterale] [--json | --table]
//   --litterale : la contre-Poussée à la lettre de la décision 14 (Appel de gisement sur la colonie servie dès t_A + 1) ;
//   sans, la lecture « front » (Appel sur la cellule libre la plus proche de l'épingle du raid à t_A + 180 ; raid.mjs) ;
//   --json : une ligne JSON par partie, puis une ligne de bilan par parade ; --table : la table Markdown de
//   parade-raid.md ; sinon une ligne lisible par partie. Code 2 sur un usage faux.
import { avancer } from '../src/logique/monde.js';
import { sceneRaid, PARADES_RAID } from '../src/logique/scenes.js';
import { jouerParadeRaid, JOUEUR } from '../tests/aides/raid.mjs';

const args = process.argv.slice(2);
const opts = { a: 1, b: 10, parades: PARADES_RAID.slice(), tics: 1800, sortie: 'texte', lecture: 'front' };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const a = args[k];
  if (a === '--json') opts.sortie = 'json';
  else if (a === '--table') opts.sortie = 'table';
  else if (a === '--litterale') opts.lecture = 'litterale';
  else if (a === '--graines' && /^\d+-\d+$/.test(args[k + 1] ?? '')) { [opts.a, opts.b] = args[++k].split('-').map(Number); }
  else if (a === '--tics' && /^\d+$/.test(args[k + 1] ?? '')) opts.tics = Number(args[++k]);
  else if (a === '--parades' && typeof args[k + 1] === 'string') opts.parades = args[++k].split(',');
  else ok = false;
}
if (!ok || opts.a < 1 || opts.b < opts.a || opts.tics < 1 || opts.parades.length === 0 || opts.parades.some(p => !PARADES_RAID.includes(p))) {
  console.error(`usage : node tools/parade-raid.mjs [--graines a-b] [--parades ${PARADES_RAID.join(',')}] [--tics T] [--litterale] [--json | --table]`);
  process.exit(2);
}

/** Une partie : sceneRaid({ graine, parade }), jouée jusqu'au tic qui suit raidFini, ou T tics. */
export function jouerParade(graine, parade, tics = opts.tics, lecture = opts.lecture) {
  const t0 = performance.now();
  const s = sceneRaid({ graine, parade }), { monde, carmin } = s, L = monde.L;
  const R = { tA: -1 }, etat = { numero: 0, lecture };
  const l = { graine, parade, lecture, tA: -1, front: 0, perteFront: -1, issue: 'sans raid', sauve: null, pertes: null, fini: -1, ms: 0 };
  let fenetre = null;
  while (monde.tic < tics) {
    const t = monde.tic, n0 = monde.evenements.length;
    jouerParadeRaid(monde, s, parade, R, etat);
    avancer(monde);
    for (let k = n0; k < monde.evenements.length; k++) {
      const e = monde.evenements[k];
      if (e.type === 'raidAnnonce' && R.tA < 0 && e.rivale === carmin.id) R.tA = l.tA = t;
      if (e.type === 'raidFini' && l.fini < 0 && e.rivale === carmin.id) { l.fini = t; l.sauve = e.sauve === true || e.sauve === 1; l.pertes = e.pertes; l.issue = l.sauve ? 'sauvé' : 'tombé'; }
    }
    monde.evenements.length = 0;
    if (t === l.tA) {
      // la fenêtre 7 × 7 autour de l'épingle du raid, et les cellules du joueur qui y sont après le tic d'annonce
      const Rd = carmin.etatJ2.raid; fenetre = [];
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const X = Rd.cibleX + dx, Y = Rd.cibleY + dy; if (X < 0 || Y < 0 || X >= L || Y >= monde.H) continue;
        const i = Y * L + X; if (monde.proprio[i] === JOUEUR) fenetre.push(i);
      }
      l.front = fenetre.length;
    } else if (fenetre !== null && l.perteFront < 0 && fenetre.some(i => monde.proprio[i] !== JOUEUR)) l.perteFront = t;
    if (l.fini >= 0 && t > l.fini) break;
  }
  l.ms = Math.round(performance.now() - t0);
  return l;
}

/** Le bilan d'une parade sur ses parties. */
export function bilan(parade, lignes) {
  const P = lignes.filter(l => l.parade === parade);
  const pertesFront = P.filter(l => l.perteFront >= 0).map(l => l.perteFront - l.tA);
  return { parade, parties: P.length, raids: P.filter(l => l.tA >= 0).length, sauves: P.filter(l => l.issue === 'sauvé').length,
    tombes: P.filter(l => l.issue === 'tombé').length, sansRaid: P.filter(l => l.issue === 'sans raid').length,
    perteFrontMin: pertesFront.length ? Math.min(...pertesFront) : null, perteFrontMax: pertesFront.length ? Math.max(...pertesFront) : null,
    pertesMoy: P.some(l => l.pertes !== null) ? P.filter(l => l.pertes !== null).reduce((x, l) => x + l.pertes, 0) / P.filter(l => l.pertes !== null).length : null };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const lignes = [];
  for (const parade of opts.parades) for (let g = opts.a; g <= opts.b; g++) {
    const l = jouerParade(g, parade); lignes.push(l);
    if (opts.sortie === 'json') console.log(JSON.stringify(l));
    else if (opts.sortie === 'texte') console.log(`${parade} graine ${g} : t_A ${l.tA}, front ${l.front} cellules, première perdue ${l.perteFront < 0 ? '—' : `t_A + ${l.perteFront - l.tA}`}, ${l.issue}${l.pertes !== null ? `, pertes ${l.pertes}` : ''} (${l.ms} ms, sous charge)`);
  }
  if (opts.sortie === 'json') for (const p of opts.parades) console.log(JSON.stringify({ bilan: bilan(p, lignes) }));
  else if (opts.sortie === 'table') {
    const g = []; for (let k = opts.a; k <= opts.b; k++) g.push(k);
    console.log(`| Parade | ${g.map(k => `g${k}`).join(' | ')} | Sauvé |`);
    console.log(`|---|${g.map(() => '---').join('|')}|---|`);
    for (const p of opts.parades) {
      const cell = l => l.tA < 0 ? 'sans raid' : `${l.perteFront < 0 ? '—' : `+${l.perteFront - l.tA}`} ${l.issue === 'sauvé' ? 'S' : 'T'} (${l.pertes})`;
      const b = bilan(p, lignes);
      console.log(`| ${p} | ${g.map(k => cell(lignes.find(l => l.parade === p && l.graine === k))).join(' | ')} | ${b.sauves} / ${b.raids} |`);
    }
  }
}
