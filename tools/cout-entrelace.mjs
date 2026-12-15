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
//
// (J3-15 a, lot C4) --scene grandCorps | reference-tic : le coût du tic, non des structures. Chaque essai est un processus
// neuf sous nice -n 19 de tools/cout-tic.mjs de CE dépôt, qui bâtit la scène avec les primitives de l'arbre mesuré
// (--racine) : grandCorps à K = 2 et 5 000 cellules (--K, --cellules), ou la scène de référence (K = 1) ; --chauffe et
// --tics passent à cout-tic.mjs. 9 essais par défaut. La dernière ligne (JSON) porte le surcoût moyen du tic, médiane des
// moyennes de l'autre arbre / médiane de la base − 1, le seuil (10 % à K = 2, 2 % à K = 1) et le verdict par la voie 3 du
// § 2.1 : si la charge dépasse 3 avant ou après, une seconde série ; si leurs surcoûts diffèrent de plus de 0,05, aucun
// verdict.
import { execFileSync } from 'node:child_process';
import { loadavg } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const ICI = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), o = { base: null, autre: ICI, scene: 'maille', essais: null, K: 2, cellules: 5000, tics: null, chauffe: null };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--base') o.base = resolve(args[++a]);
  else if (v === '--autre') o.autre = resolve(args[++a]);
  else if (v === '--scene') o.scene = args[++a];
  else if (v === '--essais') o.essais = Number(args[++a]);
  else if (v === '--K') o.K = Number(args[++a]);
  else if (v === '--cellules') o.cellules = Number(args[++a]);
  else if (v === '--tics') o.tics = Number(args[++a]);
  else if (v === '--chauffe') o.chauffe = Number(args[++a]);
  else throw new Error(`option inconnue ${v}`);
}
if (!o.base) throw new Error('--base <dossier> manque (arbre extrait du commit de comparaison)');
if (o.scene === 'grandCorps' || o.scene === 'reference-tic') {
  await coutDuTic();
  process.exit(0);
}
o.essais ??= 5;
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

// (J3-15 a) le coût du tic, deux arbres alternés
async function coutDuTic() {
  const essais = o.essais ?? 9, grand = o.scene === 'grandCorps';
  const extra = ['--scene', grand ? 'grandCorps' : 'reference'];
  if (grand) extra.push('--K', String(o.K), '--cellules', String(o.cellules));
  if (o.tics !== null) extra.push('--tics', String(o.tics));
  if (o.chauffe !== null) extra.push('--chauffe', String(o.chauffe));
  const seuil = grand ? 0.10 : 0.02;
  const med = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const serie = () => {
    const r = { base: [], autre: [], charges: [] };
    for (let k = 0; k < essais; k++) for (const nom of (k % 2 ? ['autre', 'base'] : ['base', 'autre'])) {
      r.charges.push(+loadavg()[0].toFixed(2));
      const s = execFileSync('nice', ['-n', '19', process.execPath, ICI + '/tools/cout-tic.mjs', '--racine', o[nom], ...extra], { encoding: 'utf8', maxBuffer: 1 << 24, cwd: ICI });
      r[nom].push(JSON.parse(s.trim().split('\n').pop()));
    }
    r.medBase = med(r.base.map(x => x.moy)); r.medAutre = med(r.autre.map(x => x.moy));
    r.surcout = r.medAutre / r.medBase - 1;
    return r;
  };
  const avant = loadavg()[0];
  const series = [serie()];
  if (avant > 3 || loadavg()[0] > 3) series.push(serie());
  const ecart = series.length === 2 ? Math.abs(series[0].surcout - series[1].surcout) : 0;
  const surcout = series.length === 2 ? Math.max(series[0].surcout, series[1].surcout) : series[0].surcout;
  const verdict = ecart > 0.05 ? 'sans verdict' : surcout <= seuil ? 'tenu' : 'dépassé';
  const f = x => x.toFixed(3);
  for (const [i, s] of series.entries()) {
    console.log(`série ${i + 1}, scène ${o.scene}${grand ? ` (K = ${o.K}, ${o.cellules} cellules)` : ' (K = 1)'}, ${essais} alternances : base ${o.base} ; autre ${o.autre}`);
    for (const nom of ['base', 'autre']) console.log(`${nom.padEnd(5)} moyenne ${f(med(s[nom].map(x => x.moy)))} ms (essais ${s[nom].map(x => f(x.moy)).join(' ')}) ; 99e centile ${f(med(s[nom].map(x => x.p99)))} ; pire ${f(med(s[nom].map(x => x.pire)))} ; cellules ${s[nom][0].cellules} ; ramassages ${s[nom].map(x => x.gc).join(',')}`);
    console.log(`surcoût ${(100 * s.surcout).toFixed(2)} % ; charge avant chaque essai ${s.charges.join(' ')}`);
  }
  console.log(JSON.stringify({
    mesure: 'J3-15 (a) : surcoût moyen du tic, autre / base − 1', scene: o.scene, K: grand ? o.K : 1, cellules: grand ? o.cellules : null,
    base: o.base, autre: o.autre, essais, seuil, surcout, ecartSeries: series.length === 2 ? ecart : null, verdict,
    series: series.map(s => ({ base: s.base.map(x => x.moy), autre: s.autre.map(x => x.moy), medBase: s.medBase, medAutre: s.medAutre, surcout: s.surcout, charges: s.charges })),
    charge: { avant, apres: loadavg()[0] }, note: 'sous charge',
  }));
}
