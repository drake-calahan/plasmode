// PLASMODE v2 — le juge commun des sondes de mutations (tools/sondes/mutations-*.mjs), décision 120 (h) du cahier du J3
// (lot L2-5) : une mutation ne compte « prise » que si un essai NOMMÉ échoue. Un échec au niveau du fichier (le module
// d'essais ne se charge pas : erreur de syntaxe, import cassé, exception au chargement) ne prend rien : la sonde dit
// « mutation invalide » et rend un code non nul. Avant ce juge, chaque sonde comptait `prise: echecs > 0` sur le « # fail »
// de node --test, qui compte aussi l'échec d'un fichier (m1 de contre-i3b.md : C2 de mutations-i2b ne compilait pas et
// passait pour prise).
//
// Sous node --test (Node 22, TAP), un essai nommé qui échoue s'écrit au premier niveau `not ok N - <nom de l'essai>` ;
// un fichier qui ne se charge pas s'écrit `not ok N - <chemin du fichier>` (le nom est le chemin passé, qui finit par
// .test.mjs ou .test.js). Les sous-essais sont indentés et ne sont pas lus ici : leur parent échoue avec eux.
import { spawnSync } from 'node:child_process';

const FICHIER_ESSAIS = /\.test\.m?js$/;

// Lit la sortie TAP de node --test. Rend { tests, echecs, nommes, fichiers, lignes, invalide, prise } : `nommes` les noms
// des essais de premier niveau en échec, `fichiers` les fichiers d'essais en échec de chargement, `lignes` les lignes
// « not ok » de premier niveau telles quelles ; `invalide` si un fichier a échoué ou si le compte manque (sortie coupée,
// délai dépassé) ; `prise` si la mutation est valide et qu'au moins un essai nommé échoue.
export function jugerEssais(stdout) {
  const s = typeof stdout === 'string' ? stdout : '';
  const lu = k => { const m = new RegExp(`^# ${k} (\\d+)$`, 'm').exec(s); return m ? Number(m[1]) : -1; };
  const lignes = s.split('\n').filter(x => x.startsWith('not ok '));
  const nommes = [], fichiers = [];
  for (const x of lignes) {
    const m = /^not ok \d+ - (.*?)(?: # .*)?$/.exec(x), nom = m ? m[1].trim() : '';
    if (FICHIER_ESSAIS.test(nom)) fichiers.push(nom); else nommes.push(nom);
  }
  const tests = lu('tests'), echecs = lu('fail');
  const invalide = fichiers.length > 0 || tests < 0 || echecs < 0;
  return { tests, echecs, nommes, fichiers, lignes, invalide, prise: !invalide && nommes.length > 0 };
}

// Le mot rendu par une sonde pour une mutation jugée : « prise », « SURVIT » ou « MUTATION INVALIDE ».
export const verdictMutation = l => l.invalide ? 'MUTATION INVALIDE' : l.prise ? 'prise' : 'SURVIT';

// Le texte d'un fichier après remplacement se lit-il ? .js et .mjs : node --check (module ES, sur l'entrée standard, rien
// n'est écrit) ; .json : JSON.parse ; tout autre fichier (Markdown, HTML…) : rien à compiler. Rend { compile, erreur }.
export function compileApres(fichier, texte) {
  if (/\.json$/.test(fichier)) {
    try { JSON.parse(texte); return { compile: true, erreur: null }; } catch (e) { return { compile: false, erreur: String(e.message).slice(0, 160) }; }
  }
  if (!/\.m?js$/.test(fichier)) return { compile: true, erreur: null };
  const r = spawnSync(process.execPath, ['--input-type=module', '--check', '-'], { input: texte, encoding: 'utf8', timeout: 60000 });
  if (r.status === 0) return { compile: true, erreur: null };
  const e = (r.stderr ?? '').split('\n').find(x => /Error/.test(x)) ?? `code ${r.status}`;
  return { compile: false, erreur: e.trim().slice(0, 160) };
}

// (Lot L2-5, après contre-épreuve : m2 de contre-l2-5.md) Le jugement `j` (jugerEssais) d'une mutation dont le texte muté a
// été lu par compileApres (`lu`) : tel quel si le texte se lit ; sinon « mutation invalide » (invalide, non prise, avec
// l'erreur de lecture), même si un essai nommé a échoué — un module chargé dans le corps d'un essai (import()) ne fait pas
// échouer le fichier, et l'essai échouait par son nom. Chaque sonde lit le texte muté avant de le jouer (avant : seulement
// sous --verifier).
export function avecCompilation(j, lu) {
  if (lu && lu.compile) return j;
  return { ...j, invalide: true, prise: false, compile: false, erreur: lu ? lu.erreur : null };
}
