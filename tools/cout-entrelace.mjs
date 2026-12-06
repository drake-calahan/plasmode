// PLASMODE v2 — coût d'une passe des structures, deux arbres mesurés à tour de rôle (docs/v2/structures.md, § 10.5).
//
//   node tools/cout-entrelace.mjs --base <dossier> [--autre <dossier>] [--scene maille|gelose|jeu] [--essais 5]
//
// Un essai de chaque arbre à tour de rôle (base puis autre, puis autre puis base…), chacun dans un processus neuf, avec
// l'outil tools/cout-structures.mjs de son propre arbre (option --une) : graphe maillé au pas 5 (300 passes), disque de
// 2 000 cellules sur gélose, ou partie de référence (graine 7, 600 s). La charge de la machine (moyenne sur une minute
// et processus qui prennent plus de 20 % d'un cœur) est relevée avant chaque essai. Pour chaque arbre : médiane des
// essais, meilleur, et pire des essais, pour la moyenne, le 99e centile et la pire passe ; toutes les passes, puis la
// première minute et la suite quand l'outil les donne ; plus long trou du calcul pur témoin de chaque essai.
// --base : un arbre extrait d'un commit (git archive <commit> | tar -x -C <dossier>) ; --autre : par défaut, ce dépôt.
import { execFileSync } from 'node:child_process';
import { loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2), o = { base: null, autre: resolve(dirname(fileURLToPath(import.meta.url)), '..'), scene: 'maille', essais: 5 };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--base') o.base = resolve(args[++a]);
  else if (v === '--autre') o.autre = resolve(args[++a]);
  else if (v === '--scene') o.scene = args[++a];
  else if (v === '--essais') o.essais = Number(args[++a]);
  else throw new Error(`option inconnue ${v}`);
}
if (!o.base) throw new Error('--base <dossier> manque (arbre extrait du commit de comparaison)');
const extra = o.scene === 'maille' ? ['--une', 'maille', '--S', '5', '--passes', '300']
  : o.scene === 'jeu' ? ['--une', 'jeu', '--graine', '7', '--secondes', '600', '--bruit', '0'] : ['--une', 'gelose', '--taille', '2000'];
const arbres = { base: o.base, autre: o.autre }, res = { base: [], autre: [] }, charges = [];
for (let r = 0; r < o.essais; r++) for (const nom of (r % 2 ? ['autre', 'base'] : ['base', 'autre'])) {
  const ps = execFileSync('ps', ['-eo', 'ni,pcpu,comm', '--sort=-pcpu'], { encoding: 'utf8' }).split('\n').slice(1, 6)
    .map(l => l.trim().split(/\s+/)).filter(l => +l[1] > 20).map(l => `${l[2]} ${l[1]}`).join(', ');
  charges.push(`${loadavg()[0].toFixed(2)} (${ps})`);
  const s = execFileSync(process.execPath, [arbres[nom] + '/tools/cout-structures.mjs', ...extra], { encoding: 'utf8', maxBuffer: 1 << 24, cwd: arbres[nom] });
  res[nom].push(JSON.parse(s.trim().split('\n').pop()));
}
const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }, f = x => x.toFixed(3);
console.log(`coût entrelacé, scène ${o.scene}, ${o.essais} essais de chaque : base ${o.base} ; autre ${o.autre}`);
for (const nom of ['base', 'autre']) for (const cle of ['tous', 'premiere', 'suite']) {
  const v = res[nom].map(r => r[cle]).filter(Boolean); if (!v.length) continue;
  const moy = v.map(s => s.moy), p99 = v.map(s => s.p99), pire = v.map(s => s.pire);
  console.log(`${nom.padEnd(5)} ${cle.padEnd(8)} moyenne ${f(med(moy))} (meilleure ${f(Math.min(...moy))}, essais ${moy.map(f).join(' ')}) ; 99e centile ${f(med(p99))} (meilleur ${f(Math.min(...p99))}, essais ${p99.map(f).join(' ')}) ; pire ${f(med(pire))} (meilleur ${f(Math.min(...pire))}, au pire ${f(Math.max(...pire))}) ; ramassages ${v.map(s => s.gc).join(',')}`);
}
console.log(`cellules ${res.autre[0].cellules} ; charge avant chaque essai : ${charges.join(' | ')}`);
console.log(`calcul pur, plus long trou (ms) : base ${res.base.map(r => r.bruit.max.toFixed(1)).join(' ')} ; autre ${res.autre.map(r => r.bruit.max.toFixed(1)).join(' ')}`);
