// PLASMODE v2 — J2-12 (a), partie longue sur la scène (lot R, tâche 1) : la scène reference jouée par Azur seule
// (option souche : 2, joueur scripté du prototype), graines a à b, T tics. Relève, à chaque tic, les Boucles visibles de
// son squelette (lireStructures) et les cellules nées avec plus d'un arc de voisines d'Azur dans l'état d'avant le tic.
//   node tools/azur.mjs --graines 1-20 --T 6000
// Sortie : une ligne JSON par graine, puis le total ; seuil du cahier : aucune Boucle à aucune passe.
import { sceneReference, creerJoueurPrototype } from '../src/logique/scenes.js';
import { avancer } from '../src/logique/monde.js';
import { lireStructures } from '../src/logique/structures/index.js';

const args = process.argv.slice(2);
const opt = (nom, defaut) => { const k = args.indexOf(nom); return k < 0 ? defaut : args[k + 1]; };
const [g0, g1] = opt('--graines', '1-20').split('-').map(Number);
const T = Number(opt('--T', 6000));
let totalBoucles = 0, totalDeuxArcs = 0;
for (let graine = g0; graine <= g1; graine++) {
  const { monde, org } = sceneReference({ graine, souche: 2 });
  const j = creerJoueurPrototype(monde, org), L = monde.L, N = monde.N, avant = new Uint8Array(N), s = [];
  const ordre = [1, L + 1, L, L - 1, -1, -L - 1, -L, -L + 1];
  let boucles = 0, passesAvecBoucle = 0, deuxArcs = 0, naissances = 0;
  for (let t = 0; t < T; t++) {
    for (let i = 0; i < N; i++) avant[i] = monde.proprio[i] === org.id ? 1 : 0;
    j.tic(); avancer(monde);
    for (let i = 0; i < N; i++) {
      if (avant[i] === 1 || monde.proprio[i] !== org.id) continue;
      naissances++;
      let arcs = 0;
      for (let d = 0; d < 8; d++) if (avant[i + ordre[d]] === 1 && avant[i + ordre[(d + 7) % 8]] === 0) arcs++;
      if (arcs > 1) deuxArcs++;
    }
    const n = lireStructures(monde, org, s); let b = 0;
    for (let k = 0; k < n; k++) if (s[k].type === 'boucle') b++;
    boucles += b; if (b > 0) passesAvecBoucle++;
  }
  totalBoucles += boucles; totalDeuxArcs += deuxArcs;
  console.log(JSON.stringify({ graine, tics: T, cellules: org.n, naissances, naissancesDeuxArcs: deuxArcs, ticsAvecBoucle: passesAvecBoucle }));
}
console.log(JSON.stringify({ graines: `${g0}-${g1}`, T, ticsBoucleTotal: totalBoucles, naissancesDeuxArcs: totalDeuxArcs, tenu: totalBoucles === 0 && totalDeuxArcs === 0 }));
