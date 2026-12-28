// Sonde du lot S1-1c (docs/v2/s1/SPEC.md § 6.2 et S1-12 ; sa fumée : tests/sondes-s1.test.mjs) : les empreintes du Scripté
// d'un lieu, tous les 600 tics, au code d'une copie du dépôt. Jouée sur deux copies (avant et après un lot), la sonde dit
// si les parties sont les mêmes au bit près.
//   nice -n 19 node tools/sondes/empreintes-s1c.mjs <copie> [--lieux a,b] [--graines a-b] [--duree n] [--sans donnee]
//   --sans : la donnée de lieu ôtée avant de jouer (tresorMinJoueur) : elle est dans l'état du lieu, donc dans l'empreinte.
// Rend une ligne JSON par partie : lieu, graine, tics, issue, empreintes.
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2), copie = args[0], opt = (nom, defaut) => { const k = args.indexOf(`--${nom}`); return k < 0 ? defaut : args[k + 1]; };
const CONNUES = ['--lieux', '--graines', '--duree', '--sans'];
if (!copie || copie.startsWith('--') || !existsSync(resolve(copie, 'tools/automates/scriptes.mjs')) || args.slice(1).some((a, k) => (k % 2 === 0) !== CONNUES.includes(a)) || args.length % 2 === 0) {
  console.error('usage : node tools/sondes/empreintes-s1c.mjs <copie> [--lieux a,b] [--graines a-b] [--duree n] [--sans donnee]'); process.exit(2);
}
const { jouerScripte, lireLieu, SCRIPTES } = await import(pathToFileURL(resolve(copie, 'tools/automates/scriptes.mjs')).href);
const [a, b = a] = opt('graines', '1-3').split('-').map(Number), sans = opt('sans', null);
for (const lieu of opt('lieux', SCRIPTES.join(',')).split(',')) for (let graine = a; graine <= b; graine++) {
  const source = lireLieu(lieu); if (sans !== null) delete source[sans];
  const r = jouerScripte(lieu, { graine, source, duree: Number(opt('duree', 18000)) });
  console.log(JSON.stringify({ lieu, graine, tics: r.monde.tic, issue: r.issue.etat, empreintes: r.empreintes }));
}
