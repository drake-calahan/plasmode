// Construction de PLASMODE, sans dépendance.
//   node tools/construire.mjs --verifier   vérifie la syntaxe de tout le code
//   node tools/construire.mjs              vérifie, refait les icônes, écrit dist/web (site installable) et dist/plasmode-<version> (paquet à jouer)
//   node tools/construire.mjs --zip        fait en plus dist/plasmode-<version>.zip
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, cpSync, readdirSync, copyFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';

const args = process.argv.slice(2);
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const version = process.env.PLASMODE_VERSION || pkg.version;
let sha = 'local'; try { sha = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(); } catch (e) { /* hors dépôt */ }

// ---- 1. vérification : chaque module doit passer l'analyse de Node ----
// (décision 197 e) la copie va dans un dossier à cette vérification seule, effacé à la sortie, réussie ou non : deux lancées ensemble sur la
// même machine se lisaient l'une l'autre sous un nom fixe
const dossierVerif = mkdtempSync(path.join(tmpdir(), 'plasmode-verif-')), tmp = path.join(dossierVerif, 'verif.mjs');
process.on('exit', () => rmSync(dossierVerif, { recursive: true, force: true }));
let n = 0;
// tous les fichiers d'un dossier, sous-dossiers compris
const liste = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? liste(path.join(d, e.name)) : [path.join(d, e.name)]);
const sources = liste('src').filter(f => f.endsWith('.js')).map(f => f.split(path.sep).join('/'));
for (const f of [...sources, ...readdirSync('tools').filter(f => f.endsWith('.mjs')).map(f => 'tools/' + f)]) {
  copyFileSync(f, tmp);
  const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
  if (r.status !== 0) { console.error('ERREUR de syntaxe dans ' + f + '\n' + r.stderr); process.exit(1); }
  n++;
}
for (const f of ['server.js']) { const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); if (r.status !== 0) { console.error('ERREUR de syntaxe dans ' + f + '\n' + r.stderr); process.exit(1); } n++; }
// le jeu ne doit importer que ses propres modules : aucune adresse extérieure
for (const f of sources) { const s = readFileSync(f, 'utf8'); if (/from\s+['"]https?:/.test(s) || /import\(\s*['"]https?:/.test(s)) { console.error('Import extérieur interdit dans ' + f); process.exit(1); } }
// la logique doit donner la même partie sur toutes les machines : ni hasard du moteur, ni horloge, ni fonctions de Math au résultat approché
// (le corps logique de la v2 et son scénario, dans src/v2/, suivent la même règle ; la peau et la page d'essai, non)
const LOGIQUE_V2 = ['src/v2/reseau.js', 'src/v2/scenario.js'];
for (const f of sources.filter(f => f.startsWith('src/logique/') || LOGIQUE_V2.includes(f))) {
  const code = readFileSync(f, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const interdit = code.match(/Math\.(random|exp|expm1|pow|log|log2|log10|log1p|sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|asinh|acosh|atanh|cbrt|hypot)\b|\*\*|\bDate\b|performance\.now/);
  if (interdit) { console.error(`Non déterministe dans ${f} : ${interdit[0]} (voir src/logique/alea.js)`); process.exit(1); }
}
JSON.parse(readFileSync('manifest.webmanifest', 'utf8'));
// les documents doivent dire la même chose que le jeu (nombre d'actes et de lieux, tableau des actes du manuel)
{ const r = spawnSync(process.execPath, ['tools/docs.mjs'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status !== 0) { console.error(r.stderr); process.exit(1); } }
// le registre des recalages des lieux de l'acte II (cahier du J3, partie 4 § 5, J3-84). L'aperçu publié (PLASMODE_APERCU=1)
// est construit depuis un clone superficiel (publication.yml, depth 1) où les commits de livraison n'existent pas : il saute
// ce seul contrôle, que la vérification du dépôt (clone complet) tient toujours.
const cloneSuperficiel = spawnSync('git', ['rev-parse', '--is-shallow-repository'], { encoding: 'utf8' }).stdout?.trim() === 'true';
if (process.env.PLASMODE_APERCU && cloneSuperficiel) console.log('recalages : non vérifiés (aperçu construit depuis un clone superficiel)');
else { const r = spawnSync(process.execPath, ['tools/verifier-recalages.mjs'], { encoding: 'utf8' }); process.stdout.write(r.stdout); if (r.status !== 0) { console.error(r.stderr); process.exit(1); } }
console.log(`vérification : ${n} fichiers, syntaxe correcte`);
if (args.includes('--verifier')) process.exit(0);

// ---- 2. icônes ----
execFileSync(process.execPath, ['tools/icones.mjs'], { stdio: 'inherit' });

// ---- 3. le site (ce que GitHub Pages publie, et ce que le téléphone installe) ----
rmSync('dist', { recursive: true, force: true });
const web = 'dist/web';
mkdirSync(web, { recursive: true });
for (const f of ['index.html', 'v1.html', 'v2.html', 'style.css', 'manifest.webmanifest']) copyFileSync(f, path.join(web, f));
cpSync('src', path.join(web, 'src'), { recursive: true });
cpSync('icons', path.join(web, 'icons'), { recursive: true });
const fichiers = ['./', ...liste(web).map(f => path.relative(web, f).split(path.sep).join('/'))];
// la version du cache porte l'empreinte du contenu : le moindre fichier changé fait une nouvelle version, et le téléphone se met à jour
const empreinte = createHash('sha1'); for (const f of liste(web).sort()) empreinte.update(readFileSync(f));
// un aperçu (PLASMODE_APERCU=1) est servi dans un sous-dossier du site publié : il a sa propre famille de caches et son propre nom d'application
const apercu = !!process.env.PLASMODE_APERCU, famille = apercu ? 'plasmode-apercu-' : '';
const cache = `${apercu ? famille : 'plasmode-'}${version}-${empreinte.digest('hex').slice(0, 10)}`;
writeFileSync(path.join(web, 'sw.js'), readFileSync('tools/sw.modele.js', 'utf8').replace('__VERSION__', cache).replace('__FAMILLE__', famille).replace('__FICHIERS__', JSON.stringify(fichiers)));
if (apercu) { const m = JSON.parse(readFileSync('manifest.webmanifest', 'utf8')); m.name = 'PLASMODE (aperçu)'; m.short_name = 'PLASMODE aperçu'; writeFileSync(path.join(web, 'manifest.webmanifest'), JSON.stringify(m, null, 2) + '\n'); }
writeFileSync(path.join(web, '.nojekyll'), '');
writeFileSync(path.join(web, 'version.json'), JSON.stringify({ version, commit: sha, date: new Date().toISOString() }) + '\n');
console.log(`site : ${fichiers.length} fichiers dans ${web} (cache ${cache}, commit ${sha})`);

// ---- 4. le paquet à jouer sur un PC : le site, les lanceurs, le serveur local, les manuels ----
const nom = `plasmode-${version}`, paquet = path.join('dist', nom);
mkdirSync(paquet, { recursive: true });
for (const f of ['index.html', 'style.css', 'manifest.webmanifest', 'server.js', 'Jouer.bat', 'jouer.sh', 'LISEZMOI.md', 'package.json']) copyFileSync(f, path.join(paquet, f));
cpSync('src', path.join(paquet, 'src'), { recursive: true });
cpSync('icons', path.join(paquet, 'icons'), { recursive: true });
mkdirSync(path.join(paquet, 'tools'), { recursive: true }); copyFileSync('tools/serveur.ps1', path.join(paquet, 'tools', 'serveur.ps1'));
if (existsSync('docs/MANUEL.md')) { mkdirSync(path.join(paquet, 'docs'), { recursive: true }); copyFileSync('docs/MANUEL.md', path.join(paquet, 'docs', 'MANUEL.md')); }
const taille = liste(paquet).reduce((a, f) => a + statSync(f).size, 0);
console.log(`paquet : ${paquet} (${Math.round(taille / 1024)} Ko)`);

// ---- 5. l'archive ----
if (args.includes('--zip')) {
  const zip = `${nom}.zip`;
  let ok = spawnSync('zip', ['-r', '-q', zip, nom], { cwd: 'dist' }).status === 0;
  if (!ok) ok = spawnSync('tar', ['-a', '-c', '-f', zip, nom], { cwd: 'dist' }).status === 0;   // Windows : tar sait écrire du zip
  if (!ok) { console.error('Impossible de créer l’archive : ni zip ni tar ne répondent.'); process.exit(1); }
  console.log(`archive : dist/${zip} (${Math.round(statSync(path.join('dist', zip)).size / 1024)} Ko)`);
}
