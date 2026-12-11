// Lot P0 : reproduction de l'intermittent R2 (16 octets par passe au lieu de 0). Reprend tel quel le script PARTIE de
// tests/structures-moteur.test.mjs (lu dans le fichier, sans le copier à la main), joue la partie comme les essais R2
// (décision 60 du jalon 3, tâche C1-0 : chauffe jusqu'à l'état établi, au plus 2 000 passes, puis 300 passes mesurées, 250 sans événement au moins),
// avec les drapeaux de l'essai choisi, plus un délai imposé au compilateur en tâche de fond
// (--concurrent-recompilation-delay=<ms>), qui imite la charge. Rend, pour chaque reprise : l'état établi (etabli, debut :
// sa passe), les passes jouées, les passes sans événement mesurées, celles qui allouent, leurs octets, la médiane, et les
// 12 premières passes non nulles après la 300e (premieres) puis après l'état établi (apresEtabli).
// Usage : node tools/repro-r2.mjs <racine> <essai : distancesSites|empreinte|reconnaitre|aucun> <délai ms> <reprises>
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const [racine, essai = 'distancesSites', delai = '100', n = '5'] = process.argv.slice(2);
const texte = readFileSync(`${racine}/tests/structures-moteur.test.mjs`, 'utf8');
const PARTIE = texte.match(/const PARTIE = `([\s\S]*?)`;\n/)[1];
let script = PARTIE.replace('MESURE = 700, APRES_MIN = 500', 'MESURE = 300, APRES_MIN = 250'), drapeaux = [];
if (!script.includes('MESURE = 300, APRES_MIN = 250')) throw new Error('repro-r2 : la partie des essais R2 n\'a plus sa durée de mesure (MESURE = 700, APRES_MIN = 500)');
if (essai === 'distancesSites') drapeaux = ['--turbo-filter=-distancesSites', '--maglev-filter=-distancesSites'];
else if (essai === 'empreinte') { script = `const { empreintes: e0 } = await import('./src/logique/structures/lignes.js'); %NeverOptimizeFunction(e0);\n` + script; drapeaux = ['--turbo-filter=-qualifierEmpreinte', '--maglev-filter=-qualifierEmpreinte']; }
else if (essai === 'reconnaitre') script = `const { reconnaitre: e0 } = await import('./src/logique/structures/installation.js'); %NeverOptimizeFunction(e0);\n` + script;
if (Number(delai) > 0) drapeaux.push(`--concurrent-recompilation-delay=${delai}`);
for (let i = 1; i <= Number(n); i++) {
  const r = spawnSync(process.execPath, ['--max-semi-space-size=64', '--min-semi-space-size=64', '--allow-natives-syntax', ...drapeaux, '--input-type=module', '-e', script], { cwd: racine, encoding: 'utf8', timeout: 300000 });
  if (r.status !== 0) { console.log(JSON.stringify({ essai, delai, reprise: i, erreur: r.stderr.slice(0, 400) })); continue; }
  const o = JSON.parse(r.stdout.trim().split('\n').pop()), L = o.listeNonNuls, apres300 = [], apresD = [];
  for (let k = 0; k < L.length; k += 2) {
    if (L[k] > 300 && apres300.length < 12) apres300.push(`${L[k]}:${L[k + 1]}`);
    if (o.debut > 0 && L[k] > o.debut && apresD.length < 12) apresD.push(`${L[k]}:${L[k + 1]}`);
  }
  console.log(JSON.stringify({ essai, delai, reprise: i, etabli: o.etabli, debut: o.debut, passes: o.passes, apres: o.apres, nonNuls: o.nonNuls, octetsApres: o.octetsApres, mediane: o.mediane, premieres: apres300.join(' '), apresEtabli: apresD.join(' ') }));
}
