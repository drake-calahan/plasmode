// Les documents disent-ils la même chose que le jeu ? Une seule source de vérité : ACTS et LEVELS dans src/levels.js.
//   node tools/docs.mjs            vérifie le manuel, le LISEZMOI et le README (sort en erreur si un compte ou un nom diverge)
//   node tools/docs.mjs --ecrire   réécrit dans docs/MANUEL.md le tableau des actes et des lieux, entre ses deux repères
import { readFileSync, writeFileSync, copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// levels.js importe sim.js : on charge les deux depuis une copie en .mjs, pour que Node les lise comme des modules
// (décision 197 e : dans un dossier à elle seule, effacé à la sortie)
const tmp = mkdtempSync(path.join(tmpdir(), 'plasmode-docs-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
copyFileSync('src/sim.js', path.join(tmp, 'plasmode-sim.mjs'));
copyFileSync('src/gl.js', path.join(tmp, 'gl.js'));
writeFileSync(path.join(tmp, 'plasmode-levels.mjs'), readFileSync('src/levels.js', 'utf8').replace("'./sim.js'", "'./plasmode-sim.mjs'"));
writeFileSync(path.join(tmp, 'plasmode-sim.mjs'), readFileSync('src/sim.js', 'utf8').replace("'./gl.js'", "'./plasmode-gl.mjs'"));
copyFileSync('src/gl.js', path.join(tmp, 'plasmode-gl.mjs'));
const { ACTS, LEVELS } = await import(pathToFileURL(path.join(tmp, 'plasmode-levels.mjs')).href + '?' + Date.now());

const NOMBRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt', 'vingt et un', 'vingt-deux', 'vingt-trois', 'vingt-quatre', 'vingt-cinq', 'vingt-six', 'vingt-sept', 'vingt-huit', 'vingt-neuf', 'trente'];
const ROMAINS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const actes = ACTS.filter(a => !a.epilogue).length, lieux = LEVELS.length;
const tableau = ['| Acte | Quand | Lieux |', '|---|---|---|',
  ...ACTS.map((a, i) => `| ${a.epilogue ? 'Épilogue' : ROMAINS[i]} · ${a.name} | ${a.sub} | ${LEVELS.filter(l => l.act === i).map(l => l.name).join(', ')} |`)].join('\n');
const bloc = `<!-- actes:debut -->\n## 1 bis. Les actes et leurs lieux\n\n${tableau}\n<!-- actes:fin -->`;

if (process.argv.includes('--ecrire')) {
  const f = 'docs/MANUEL.md', s = readFileSync(f, 'utf8'), a = s.indexOf('<!-- actes:debut -->'), b = s.indexOf('<!-- actes:fin -->');
  if (a < 0 || b < 0) { console.error('Repères du tableau des actes absents de ' + f); process.exit(1); }
  writeFileSync(f, s.slice(0, a) + bloc + s.slice(b + '<!-- actes:fin -->'.length));
  console.log('tableau des actes réécrit dans ' + f);
}

const fautes = [];
const veut = (f, texte, quoi) => { if (!readFileSync(f, 'utf8').toLowerCase().includes(texte.toLowerCase())) fautes.push(`${f} : il manque « ${texte} » (${quoi})`); };
for (const f of ['README.md', 'LISEZMOI.md', 'docs/MANUEL.md']) {
  veut(f, `${NOMBRES[actes]} actes`, 'nombre d’actes');
  veut(f, `${NOMBRES[lieux]} lieux`, 'nombre de lieux');
}
if (!readFileSync('docs/MANUEL.md', 'utf8').includes(bloc)) fautes.push('docs/MANUEL.md : le tableau des actes n’est plus à jour (node tools/docs.mjs --ecrire)');
if (fautes.length) { console.error('Documents en désaccord avec le jeu :\n- ' + fautes.join('\n- ')); process.exit(1); }
console.log(`documents : ${actes} actes, un épilogue, ${lieux} lieux, tableau des actes à jour`);
