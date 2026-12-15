// PLASMODE v2 — sonde du lot R9b du J3 (décision 133 (a) ; lot-r9b.md § 5.1 cite ses chiffres ; décisions 78 f et 86 j).
// Sur sceneRaid (src/logique/scenes.js), de base ou tenue (`--tenue` : sceneRaid({ tenu: true })), pour chaque graine et
// chaque parade de la scène (aucune, complete), relève :
// - cellules0, cellules600 : les cellules du joueur aux tics 0 et 600 ;
// - sousFaim200 : ses cellules dont la satisfaction est sous sFaim (autodigestion, tissu.js) après le tic 199 ;
//   sousMort200 : celles dont la biomasse visée (monde.cible) est sous mMort (le tissu sans flux se résorbe) ;
// - coeur602 : la cellule de son premier cœur après le tic 601 ;
// - uRaid, uAutre : dans l'état d'après le tic 601 (avant la décision de Carmin du tic 602, le premier tic où ses jetons
//   sont libres), l'utilité U du candidat raid de Carmin (genre 10 ; null sans candidat) et celle de son meilleur autre
//   candidat (candidatsRivale ; rien n'est exécuté, la partie s'arrête là).
// Usage : node tools/sondes/raid-tenue-r9b.mjs [--graines a-b] [--tenue] [--json]. Code 2 sur un usage faux.
import { avancer } from '../../src/logique/monde.js';
import { sceneRaid } from '../../src/logique/scenes.js';
import { candidatsRivale, listeCandidats } from '../../src/logique/rivales/rivale.js';
import { GENRES_INTENTION as G } from '../../src/logique/trame-format.js';

const args = process.argv.slice(2);
const o = { a: 1, b: 10, tenu: false, json: false };
let ok = true;
for (let k = 0; k < args.length; k++) {
  const v = args[k];
  if (v === '--tenue') o.tenu = true;
  else if (v === '--json') o.json = true;
  else if (v === '--graines' && /^\d+-\d+$/.test(args[k + 1] ?? '')) [o.a, o.b] = args[++k].split('-').map(Number);
  else ok = false;
}
if (!ok || o.a < 1 || o.b < o.a) { console.error('usage : node tools/sondes/raid-tenue-r9b.mjs [--graines a-b] [--tenue] [--json]'); process.exit(2); }

function partie(graine, parade, tenu) {
  const s = sceneRaid({ graine, parade, tenu }), { monde, joueur, carmin } = s, L = monde.L;
  const l = { graine, parade, tenu, cellules0: joueur.n, cellules600: -1, sousFaim200: -1, sousMort200: -1, coeur602: null, uRaid: null, uAutre: null };
  while (monde.tic < 602) {
    avancer(monde); monde.evenements.length = 0;
    if (monde.tic === 200) {
      let f = 0, m = 0;
      for (let a = 0; a < joueur.n; a++) { const i = joueur.liste[a]; if (monde.sat[i] < joueur.P.sFaim) f++; if (monde.cible[i] < joueur.P.mMort) m++; }
      l.sousFaim200 = f; l.sousMort200 = m;
    }
    if (monde.tic === 600) l.cellules600 = joueur.n;
  }
  const h = joueur.etat.coeurs[0].cellule; l.coeur602 = `(${h % L}, ${(h - (h % L)) / L})`;
  const n = candidatsRivale(monde, carmin.id), C = listeCandidats(monde);
  for (let a = 0; a < n; a++) {
    const c = C[a];
    if (c.genre === G.raid) l.uRaid = +c.U.toFixed(2);
    else if (l.uAutre === null || c.U > l.uAutre) l.uAutre = +c.U.toFixed(2);
  }
  return l;
}

for (let g = o.a; g <= o.b; g++) for (const parade of ['aucune', 'complete']) {
  const l = partie(g, parade, o.tenu);
  if (o.json) console.log(JSON.stringify(l));
  else console.log(`graine ${g} ${parade}${o.tenu ? ' (tenue)' : ''} : cellules ${l.cellules0} → ${l.cellules600} (tic 600) ; tic 200 : ${l.sousFaim200} sous sFaim, ${l.sousMort200} sous mMort ; cœur ${l.coeur602} ; U raid ${l.uRaid}, meilleur autre ${l.uAutre}`);
}
