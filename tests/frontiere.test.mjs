// Le test des imports (cahier du J1, § 3.1, § 3.3, § 3.7 ; critère J1-12). Aucun module de src/interface/ ni de
// src/peau/ n'importe src/logique/ ou src/jeu/, hors du lecteur de trame (src/interface/lecteur-trame.js) vers
// src/logique/trame-format.js ; aucun ne nomme mondeDe, que src/jeu/partie.js réserve aux outils de mesure ;
// trame-format.js n'a aucune dépendance.
// Les imports sont lus par un analyseur lexical court, qui connaît les commentaires, les chaînes, les gabarits (et leurs
// expressions ${…}) et les expressions régulières : un import écrit dans un commentaire, une chaîne ou le texte d'un
// gabarit ne compte pas ; un import placé dans une expression de gabarit compte. Il voit les imports statiques
// (import … from 'x', import 'x'), les réexportations (export … from 'x') et les imports dynamiques ; un import dynamique
// dont le chemin n'est pas une chaîne littérale est refusé, faute de pouvoir le vérifier. Les chemins sont résolus comme
// le ferait le navigateur depuis le module (relatifs, ou absolus depuis la racine du dépôt) ; un nom nu (node:fs, un
// paquet) sort du dépôt et n'est pas suivi. L'analyseur est d'abord essayé sur des sources écrites ici, puis appliqué au
// dépôt. Le pilote de la peau, s'il vit hors de src/peau/ (docs/v2/peau.md le place), n'est pas lu ici.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, sep, posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const SURVEILLES = ['src/interface', 'src/peau'];
const INTERDITS = ['src/logique', 'src/jeu'];
const LECTEUR = 'src/interface/lecteur-trame.js';
const FORMAT = 'src/logique/trame-format.js';

// ---------------------------------------------------------------------------------------------------------------------
// L'analyseur lexical. Il rend des jetons : nom (identifiant ou mot clé, échappements \u décodés), chaine (valeur
// décodée), gabarit (textes décodés, nombre d'expressions ; les jetons de ses expressions suivent, entre « ${ » et
// « }$ », puis un jeton fin-gabarit s'il en a), regex, nombre et ponct. Une barre oblique ouvre une expression régulière
// sauf après un nom qui n'est pas un mot clé d'opérateur, un nombre, une chaîne, un gabarit, une expression régulière,
// « ) », « ] », « ++ » ou « -- » ; après « ) » c'est donc une division (une expression régulière juste après
// « if (…) » serait mal lue). Une chaîne, un commentaire, un gabarit ou une expression régulière non fermés lèvent une
// SyntaxError qui porte la ligne : un analyseur égaré échoue, il ne se tait pas.

const MOTS_AVANT_REGEX = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case',
  'do', 'else', 'yield', 'await', 'default', 'extends']);
const DEBUT_NOM = /[\p{ID_Start}$_]/u;
const SUITE_NOM = /[\p{ID_Continue}$\u200c\u200d]/u;
const BLANC = /\s/u;
const FIN_LIGNE = /[\n\r\u2028\u2029]/;

// Décode les échappements d'une chaîne ou d'un nom : \n, \x2e, \u002e, \u{2e}, continuation de ligne, \' et les autres.
const ECHAPPEMENTS = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0',
  '\n': '', '\r': '', '\r\n': '', '\u2028': '', '\u2029': '' };
function decoder(brut) {
  return brut.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|\r\n|[\s\S])/g, (tout, e) => {
    if (e.length > 1 && e[0] === 'u') return String.fromCodePoint(parseInt(e[1] === '{' ? e.slice(2, -1) : e.slice(1), 16));
    if (e.length > 1 && e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    return e in ECHAPPEMENTS ? ECHAPPEMENTS[e] : e;
  });
}

function lexer(source) {
  const jetons = [], n = source.length, debuts = [0];
  for (let k = 0; k < n; k++) if (source[k] === '\n') debuts.push(k + 1);
  const ligneDe = pos => {
    let a = 0, b = debuts.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (debuts[m] <= pos) a = m; else b = m - 1; }
    return a + 1;
  };
  const erreur = (quoi, pos) => { const e = new SyntaxError(`${quoi}, ligne ${ligneDe(pos)}`); e.ligne = ligneDe(pos); throw e; };
  const regexPermise = () => {
    const p = jetons[jetons.length - 1];
    if (p === undefined) return true;
    if (p.type === 'nom') return MOTS_AVANT_REGEX.has(p.valeur);
    if (p.type === 'ponct') return p.valeur !== ')' && p.valeur !== ']' && p.valeur !== '++' && p.valeur !== '--';
    return false;
  };
  let i = 0;
  if (source.startsWith('#!')) while (i < n && !FIN_LIGNE.test(source[i])) i++;

  function chaine() {
    const debut = i, guillemet = source[i++];
    for (;;) {
      if (i >= n || source[i] === '\n' || source[i] === '\r') erreur('chaîne non fermée', debut);
      const c = source[i];
      if (c === '\\') { i += source[i + 1] === '\r' && source[i + 2] === '\n' ? 3 : 2; continue; }
      i++;
      if (c === guillemet) break;
    }
    jetons.push({ type: 'chaine', valeur: decoder(source.slice(debut + 1, i - 1)), debut });
  }
  function gabarit() {
    const debut = i++, jeton = { type: 'gabarit', textes: [], expressions: 0, debut };
    jetons.push(jeton);
    let morceau = i;
    for (;;) {
      if (i >= n) erreur('gabarit non fermé', debut);
      const c = source[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') { jeton.textes.push(decoder(source.slice(morceau, i))); i++; break; }
      if (c === '$' && source[i + 1] === '{') {
        jeton.textes.push(decoder(source.slice(morceau, i)));
        jeton.expressions++;
        jetons.push({ type: 'ponct', valeur: '${', debut: i });
        i += 2;
        code(true, debut);
        jetons.push({ type: 'ponct', valeur: '}$', debut: i - 1 });
        morceau = i;
        continue;
      }
      i++;
    }
    if (jeton.expressions > 0) jetons.push({ type: 'fin-gabarit', debut: i - 1 });
  }
  function regex() {
    const debut = i++;
    let classe = false;
    for (;;) {
      if (i >= n || FIN_LIGNE.test(source[i])) erreur('expression régulière non fermée', debut);
      const c = source[i++];
      if (c === '\\') { i++; continue; }
      if (classe) { if (c === ']') classe = false; } else if (c === '[') classe = true; else if (c === '/') break;
    }
    while (i < n && SUITE_NOM.test(source[i])) i++;
    jetons.push({ type: 'regex', debut });
  }
  function nom() {
    const debut = i;
    while (i < n) {
      if (source[i] === '\\' && source[i + 1] === 'u') {
        if (source[i + 2] !== '{') { i += 6; continue; }
        const fin = source.indexOf('}', i);
        if (fin < 0) erreur('nom illisible', debut);
        i = fin + 1;
        continue;
      }
      if (!(i === debut ? DEBUT_NOM : SUITE_NOM).test(source[i])) break;
      i++;
    }
    jetons.push({ type: 'nom', valeur: decoder(source.slice(debut, i)), debut });
  }
  function nombre() {
    const debut = i++;
    while (i < n && /[0-9A-Za-z_.]/.test(source[i])) i++;
    jetons.push({ type: 'nombre', debut });
  }
  function ponct() {
    let v = source[i];
    if (source.startsWith('...', i)) v = '...';
    else if (v === '?' && source[i + 1] === '.' && !(source[i + 2] >= '0' && source[i + 2] <= '9')) v = '?.';
    else if ((v === '+' || v === '-') && source[i + 1] === v) v += v;
    jetons.push({ type: 'ponct', valeur: v, debut: i });
    i += v.length;
  }
  // Du code, jusqu'à la fin du texte, ou jusqu'à l'accolade qui ferme l'expression ${…} d'un gabarit.
  function code(dansGabarit, debutGabarit) {
    let profondeur = 0;
    while (i < n) {
      const c = source[i];
      if (BLANC.test(c)) { i++; continue; }
      if (c === '/' && source[i + 1] === '/') { while (i < n && !FIN_LIGNE.test(source[i])) i++; continue; }
      if (c === '/' && source[i + 1] === '*') {
        const fin = source.indexOf('*/', i + 2);
        if (fin < 0) erreur('commentaire non fermé', i);
        i = fin + 2;
        continue;
      }
      if (c === '\'' || c === '"') { chaine(); continue; }
      if (c === '`') { gabarit(); continue; }
      if (c === '/' && regexPermise()) { regex(); continue; }
      if (DEBUT_NOM.test(c) || (c === '\\' && source[i + 1] === 'u')) { nom(); continue; }
      if ((c >= '0' && c <= '9') || (c === '.' && source[i + 1] >= '0' && source[i + 1] <= '9')) { nombre(); continue; }
      if (dansGabarit && c === '}' && profondeur === 0) { i++; return; }
      if (dansGabarit && c === '{') profondeur++;
      if (dansGabarit && c === '}') profondeur--;
      ponct();
    }
    if (dansGabarit) erreur('gabarit non fermé', debutGabarit);
  }

  code(false, 0);
  return { jetons, ligneDe };
}

// Les imports d'une source : [{ specifiant, genre (statique, reexport, dynamique), ligne }] ; les lignes des imports
// dynamiques au chemin calculé (nonLitteraux), des imports statiques sans chemin lisible (introuvables), et des mentions
// de mondeDe hors des commentaires (un nom, une propriété, une chaîne ou le texte d'un gabarit).
function analyser(source) {
  const { jetons, ligneDe } = lexer(source);
  const imports = [], nonLitteraux = [], introuvables = [], mondeDe = [];
  const est = (j, type, valeur) => j !== undefined && j.type === type && (valeur === undefined || j.valeur === valeur);
  const mention = texte => /\bmondeDe\b/.test(texte);
  // Le chemin de « … from 'x' », cherché jusqu'à la fin de la déclaration.
  const chercherFrom = depuis => {
    for (let m = depuis; m < jetons.length; m++) {
      const j = jetons[m];
      if (est(j, 'ponct', ';') || est(j, 'nom', 'import') || est(j, 'nom', 'export')) return null;
      if (est(j, 'nom', 'from') && est(jetons[m + 1], 'chaine')) return jetons[m + 1];
    }
    return null;
  };
  for (let k = 0; k < jetons.length; k++) {
    const j = jetons[k], prec = jetons[k - 1], suiv = jetons[k + 1];
    if ((j.type === 'chaine' && mention(j.valeur)) || (j.type === 'gabarit' && j.textes.some(mention))) mondeDe.push(ligneDe(j.debut));
    if (j.type !== 'nom') continue;
    if (j.valeur === 'mondeDe') { mondeDe.push(ligneDe(j.debut)); continue; }
    if (est(prec, 'ponct', '.') || est(prec, 'ponct', '?.') || est(suiv, 'ponct', ':')) continue;   // propriété ou clé
    const ligne = ligneDe(j.debut);
    if (j.valeur === 'import') {
      if (suiv === undefined || est(suiv, 'ponct', '.')) continue;                                    // import.meta
      if (est(suiv, 'ponct', '(')) {
        const arg = jetons[k + 2], apres = jetons[k + 3];
        if (est(arg, 'ponct', ')')) continue;                         // méthode import() { … } : un import a un chemin
        const litteral = est(arg, 'chaine') || (est(arg, 'gabarit') && arg.expressions === 0);
        if (litteral && (est(apres, 'ponct', ')') || est(apres, 'ponct', ',')))
          imports.push({ specifiant: arg.type === 'chaine' ? arg.valeur : arg.textes[0], genre: 'dynamique', ligne });
        else nonLitteraux.push(ligne);
        continue;
      }
      if (est(suiv, 'chaine')) { imports.push({ specifiant: suiv.valeur, genre: 'statique', ligne }); continue; }
      const chemin = chercherFrom(k + 1);
      if (chemin) imports.push({ specifiant: chemin.valeur, genre: 'statique', ligne }); else introuvables.push(ligne);
    } else if (j.valeur === 'export') {
      if (est(suiv, 'ponct', '*')) {
        const chemin = chercherFrom(k + 1);
        if (chemin) imports.push({ specifiant: chemin.valeur, genre: 'reexport', ligne }); else introuvables.push(ligne);
      } else if (est(suiv, 'ponct', '{')) {
        let m = k + 2;
        while (m < jetons.length && !est(jetons[m], 'ponct', '}')) m++;
        if (est(jetons[m + 1], 'nom', 'from') && est(jetons[m + 2], 'chaine'))
          imports.push({ specifiant: jetons[m + 2].valeur, genre: 'reexport', ligne });
      }
    }
  }
  return { imports, nonLitteraux, introuvables, mondeDe };
}

// Le module que vise un chemin d'import, relatif à la racine du dépôt (barres obliques), comme le navigateur le
// résoudrait depuis le module `chemin` : relatif, absolu depuis la racine du site (la racine du dépôt), requête et ancre
// ôtées, échappements %xx décodés, barre oblique inverse lue comme une barre oblique ; null pour un nom nu ou une autre
// origine, qui sortent du dépôt.
function resoudre(chemin, specifiant) {
  let s = specifiant.replace(/\\/g, '/');
  if (/^[a-z][a-z0-9+.-]*:/i.test(s)) {
    if (!/^file:/i.test(s)) return null;
    try { return posix.normalize(relative(RACINE, fileURLToPath(specifiant)).split(sep).join('/')); } catch { return null; }
  }
  if (s.startsWith('//') || !/^\.{0,2}\//.test(s)) return null;
  s = s.replace(/[?#][\s\S]*$/, '');
  try { s = decodeURIComponent(s); } catch { /* chemin gardé tel quel */ }
  s = s.replace(/\\/g, '/');
  return s.startsWith('/') ? posix.normalize('.' + s) : posix.join(posix.dirname(chemin), s);
}

const sous = (chemin, dossier) => (chemin.toLowerCase() + '/').startsWith(dossier + '/');

// Les manquements à la frontière d'une liste de modules [{ chemin, source }] : [{ chemin, ligne, regle, detail }], regle
// valant import, dynamique, mondeDe, illisible (source ou import illisibles) ou dependance (trame-format.js).
function verifierFrontiere(fichiers) {
  const violations = [];
  for (const { chemin, source } of fichiers) {
    const format = chemin === FORMAT;
    if (!format && !SURVEILLES.some(d => sous(chemin, d))) continue;
    let a;
    try { a = analyser(source); } catch (e) {
      violations.push({ chemin, ligne: e.ligne ?? 0, regle: 'illisible', detail: e.message });
      continue;
    }
    if (format) {
      for (const im of a.imports) violations.push({ chemin, ligne: im.ligne, regle: 'dependance', detail: `trame-format.js n'a aucune dépendance ; il importe ${im.specifiant}` });
      for (const ligne of [...a.nonLitteraux, ...a.introuvables]) violations.push({ chemin, ligne, regle: 'dependance', detail: 'trame-format.js n\'a aucune dépendance' });
      continue;
    }
    for (const im of a.imports) {
      const cible = resoudre(chemin, im.specifiant);
      if (cible === null || !INTERDITS.some(d => sous(cible, d))) continue;
      if (chemin === LECTEUR && cible.toLowerCase() === FORMAT) continue;
      violations.push({ chemin, ligne: im.ligne, regle: 'import', detail: `importe ${cible} (${im.genre})` });
    }
    for (const ligne of a.nonLitteraux) violations.push({ chemin, ligne, regle: 'dynamique', detail: 'import dynamique au chemin calculé, invérifiable' });
    for (const ligne of a.introuvables) violations.push({ chemin, ligne, regle: 'illisible', detail: 'import sans chemin lisible' });
    for (const ligne of a.mondeDe) violations.push({ chemin, ligne, regle: 'mondeDe', detail: 'mondeDe est réservé aux outils de mesure' });
  }
  return violations;
}

// ---------------------------------------------------------------------------------------------------------------------
// Essais de l'analyseur sur des sources écrites ici.

// Les imports trouvés, sous la forme « genre chemin », dans l'ordre du texte.
const trouves = source => analyser(source).imports.map(im => `${im.genre} ${im.specifiant}`);

test('analyseur : imports statiques, réexportations et imports dynamiques', () => {
  const cas = [
    ["import a from '../logique/monde.js';", ['statique ../logique/monde.js']],
    ['import { b as c, from } from "../jeu/partie.js"', ['statique ../jeu/partie.js']],
    ["import '../logique/regles.js'", ['statique ../logique/regles.js']],
    ["import * as m from '../logique/a.js'", ['statique ../logique/a.js']],
    ["import d, * as e from '../logique/b.js'", ['statique ../logique/b.js']],
    ["import f, { g } from '../logique/c.js'", ['statique ../logique/c.js']],
    ["import {\n  h,\n  i,\n} from\n  '../logique/d.js'", ['statique ../logique/d.js']],
    ["import { \"nom-chaine\" as j } from '../logique/e.js'", ['statique ../logique/e.js']],
    ["import /* commentaire */ k from './k.json' with { type: 'json' };", ['statique ./k.json']],
    ["export * from '../logique/f.js'", ['reexport ../logique/f.js']],
    ["export * as n from '../logique/g.js';", ['reexport ../logique/g.js']],
    ["export { o, p as q } from '../jeu/h.js'", ['reexport ../jeu/h.js']],
    ['export { o }; export const p = 1; export default function () {} export function from() {}', []],
    ["const r = await import('../logique/i.js');", ['dynamique ../logique/i.js']],
    ["import(\"../jeu/j.json\", { with: { type: 'json' } })", ['dynamique ../jeu/j.json']],
    ["import(`../logique/k.js` /* commentaire */).then(m => m)", ['dynamique ../logique/k.js']],
    ["import 'a'; import \"b\"\nimport c from 'c'", ['statique a', 'statique b', 'statique c']],
    ["#!/usr/bin/env node\nimport '../logique/l.js'", ['statique ../logique/l.js']],
    ["import '\\x2e\\x2e/logique/m.js'; import '\\u002e./jeu/n.js'", ['statique ../logique/m.js', 'statique ../jeu/n.js']],
  ];
  for (const [source, attendu] of cas) assert.deepEqual(trouves(source), attendu, source);
  assert.deepEqual(analyser("import a from 'a';\n\nexport * from 'b';\n  import('c')").imports.map(im => im.ligne), [1, 3, 4]);
});

test('analyseur : ni les commentaires, ni les chaînes, ni le texte des gabarits ; les expressions des gabarits, si', () => {
  const cas = [
    ["// import a from '../logique/x.js'\n/* import('../jeu/y.js')\n export * from '../logique/z.js' */ const z = 1;", []],
    ["const s = \"import a from '../logique/x.js'\"; const t = 'l\\'import(\\'../jeu/y.js\\')';", []],
    ["const u = `import('../jeu/z.js') ${ await import('../logique/w.js') } export * from '../logique/v.js'`;",
      ['dynamique ../logique/w.js']],
    ["const v = `a ${ `b ${ import('../logique/k.js') } c` } d ${ { e: 1 }.e }`; import '../jeu/l.js';",
      ['dynamique ../logique/k.js', 'statique ../jeu/l.js']],
    ["const w = \"\\\"\"; import '../logique/m.js'; const x = '\\\\'; import '../jeu/n.js';",
      ['statique ../logique/m.js', 'statique ../jeu/n.js']],
    ["const y = 'a\\\nb'; import '../logique/o.js';", ['statique ../logique/o.js']],
    ["const z = `\\${ import('../jeu/p.js') }`; import '../logique/q.js';", ['statique ../logique/q.js']],
  ];
  for (const [source, attendu] of cas) assert.deepEqual(trouves(source), attendu, source);
});

test('analyseur : expressions régulières et divisions, sans perdre la suite du texte', () => {
  const cas = [
    ["const r = /'/g; import '../logique/a.js'; const q = \"'\";", ['statique ../logique/a.js']],
    ["const r = /[/']import('..\\/logique\\/b.js')/u; import('../jeu/c.js');", ['dynamique ../jeu/c.js']],
    ["const d = a / 2; const s = '/'; import('../logique/d.js');", ['dynamique ../logique/d.js']],
    ["const e = (a) / 2 / (b); const s = '/'; import('../logique/e.js');", ['dynamique ../logique/e.js']],
    ["x = t[0] / 2; s = '/'; import('../logique/f.js')", ['dynamique ../logique/f.js']],
    ["x = a++ / 2; s = '/'; import('../logique/g.js')", ['dynamique ../logique/g.js']],
    ["function f(s) { return /'/.test(s); } import '../logique/h.js'", ['statique ../logique/h.js']],
    ["const g = x => /\"/.test(x), h = typeof /'/; import '../jeu/i.js'", ['statique ../jeu/i.js']],
    ["const k = `${a}` / 2; const s = '/'; import '../logique/j.js'", ['statique ../logique/j.js']],
    ["const n = 1.5e3 / 2 / .5; const s = '/'; import '../logique/k.js'", ['statique ../logique/k.js']],
    ["const o = `${ /'/.source }`; import '../logique/l.js'", ['statique ../logique/l.js']],
  ];
  for (const [source, attendu] of cas) assert.deepEqual(trouves(source), attendu, source);
});

test('analyseur : propriétés, import.meta, clés et méthodes nommées import ou export ne sont pas des imports', () => {
  const cas = [
    "obj.import('../logique/a.js'); obj?.import('../logique/b.js'); obj\n  .import('../jeu/c.js');",
    "const u = import.meta.url; const v = new URL('../logique/d.js', import.meta.url);",
    'class C { import() { return 1; } export() { return 2; } } const o = { import: 2, export: 3 };',
    "const from = 1; const s = from + 'x'; const t = { from: '../logique/e.js' };",
  ];
  for (const source of cas) {
    const a = analyser(source);
    assert.deepEqual([a.imports, a.nonLitteraux, a.introuvables], [[], [], []], source);
  }
});

test('analyseur : un import dynamique au chemin calculé est relevé ; une source illisible est refusée', () => {
  const calcules = [
    'import(chemin)',
    'import(`../logique/${nom}.js`)',
    "import('../logique/' + nom)",
    'import(\n  /* commentaire */ chemin\n)',
  ];
  for (const source of calcules) {
    const a = analyser(source);
    assert.deepEqual([a.imports, a.nonLitteraux], [[], [1]], source);
  }
  assert.deepEqual(analyser('import x;\nimport * as y;').introuvables, [1, 2]);
  const illisibles = ["const s = 'abc", "const s = 'abc\n';", '/* abc', 'const t = `abc ${ 1 }', 'const r = /abc\n/;',
    'const t = `${ `abc` '];
  for (const source of illisibles) assert.throws(() => analyser(source), SyntaxError, source);
});

test('analyseur : mondeDe, en nom, en propriété ou en chaîne, mais pas en commentaire ni dans un autre nom', () => {
  const cas = [
    ['const m = mondeDe(partie);', [1]],
    ["const m = partie['mondeDe'];\nconst n = `${'x'}mondeDe`;", [1, 2]],
    ["import { mondeDe } from '../jeu/partie.js';\nconst o = jeu.mondeDe;", [1, 2]],
    ['const p = m\\u006fndeDe(partie);', [1]],
    ["// mondeDe n'est jamais lu ici\n/* mondeDe */ const mondeDeux = 1; const s = 'mondeDex'; const t = xmondeDe;", []],
  ];
  for (const [source, lignes] of cas) assert.deepEqual(analyser(source).mondeDe, lignes, source);
});

test('résolution des chemins : relatifs, absolus depuis la racine, requêtes, échappements ; les noms nus sortent du dépôt', () => {
  assert.equal(resoudre('src/interface/a.js', '../logique/monde.js'), 'src/logique/monde.js');
  assert.equal(resoudre('src/interface/automates/b.js', '../vue-ecran.js'), 'src/interface/vue-ecran.js');
  assert.equal(resoudre('src/interface/automates/b.js', './../../jeu/../logique/c.js'), 'src/logique/c.js');
  assert.equal(resoudre('src/peau/d.js', '/src/jeu/horloge.js'), 'src/jeu/horloge.js');
  assert.equal(resoudre('src/interface/e.js', '../logique/f.js?v=2#x'), 'src/logique/f.js');
  assert.equal(resoudre('src/interface/e.js', '..\\logique\\g.js'), 'src/logique/g.js');
  assert.equal(resoudre('src/interface/e.js', '../logique/%74rame.js'), 'src/logique/trame.js');
  assert.equal(resoudre('src/interface/e.js', pathToFileURL(join(RACINE, 'src/jeu/partie.js')).href), 'src/jeu/partie.js');
  assert.equal(resoudre('src/interface/e.js', '../../../ailleurs.js'), '../ailleurs.js');
  for (const s of ['node:fs', 'fs', 'https://exemple.org/src/logique/x.js', '//exemple.org/x.js', 'data:text/javascript,1'])
    assert.equal(resoudre('src/interface/e.js', s), null, s);
});

test('règles de la frontière, sur un arbre écrit ici', () => {
  const verifier = arbre => verifierFrontiere(arbre.map(([chemin, source]) => ({ chemin, source })))
    .map(v => `${v.chemin}:${v.ligne} ${v.regle}`).sort();
  assert.deepEqual(verifier([
    ['src/interface/a.js', "import { creerMonde } from '../logique/monde.js';"],
    ['src/peau/b.js', "export * from '../jeu/partie.js';"],
    ['src/interface/lecteur-trame.js', "export * from '../logique/trame-format.js';\nimport { disposition } from '../logique/trame-format.js';"],
    ['src/interface/automates/c.js', "import { EVENEMENTS } from '../../logique/trame-format.js';"],
    ['src/interface/d.js', "import { EVENEMENTS } from './lecteur-trame.js';\nimport { gisementDe } from './vue-ecran.js';"],
    ['src/peau/e.js', "import { creerLecteur } from '../interface/lecteur-trame.js';"],
    ['src/peau/f.js', 'const m = await import(chemin);'],
    ['src/interface/g.js', 'export function voir(p) {\n  return p.mondeDe();\n}'],
    ['src/interface/h.js', "import '/src/jeu/horloge.js';"],
    ['src/interface/i.js', "const j = () => import('./automates/../../logique/alea.js?v=1');"],
    ['src/interface/j.js', "const s = 'abc"],
    ['src/interface/k.js', "// import '../logique/monde.js'\nconst t = \"export * from '../jeu/partie.js'\";"],
    ['src/interface/l.js', 'import ;'],
    ['src/logique/trame-format.js', "export const A = 1;\nimport { trier } from './alea.js';"],
    ['src/logique/monde.js', "import { avancerHorloge } from '../jeu/horloge.js';"],
    ['src/jeu/partie.js', 'export function mondeDe(partie) { return partie.monde; }'],
    ['tools/arene.mjs', "import { mondeDe } from '../src/jeu/partie.js';"],
  ]), [
    'src/interface/a.js:1 import',
    'src/interface/automates/c.js:1 import',
    'src/interface/g.js:2 mondeDe',
    'src/interface/h.js:1 import',
    'src/interface/i.js:1 import',
    'src/interface/j.js:1 illisible',
    'src/interface/l.js:1 illisible',
    'src/logique/trame-format.js:2 dependance',
    'src/peau/b.js:1 import',
    'src/peau/f.js:1 dynamique',
  ]);
  // Le lecteur n'importe de la logique que trame-format.js.
  assert.deepEqual(verifier([
    ['src/interface/lecteur-trame.js',
      "export * from '../logique/trame-format.js';\nimport { creerMonde } from '../logique/monde.js';\nimport('../jeu/partie.js');"],
  ]), ['src/interface/lecteur-trame.js:2 import', 'src/interface/lecteur-trame.js:3 import']);
});

// ---------------------------------------------------------------------------------------------------------------------
// Le dépôt.

// Les modules d'un dossier du dépôt, sous-dossiers compris, en chemins relatifs à la racine (vide si le dossier manque).
function lister(dossier) {
  if (!existsSync(join(RACINE, dossier))) return [];
  const sortie = [];
  for (const nom of readdirSync(join(RACINE, dossier)).sort()) {
    const chemin = dossier + '/' + nom;
    if (statSync(join(RACINE, chemin)).isDirectory()) sortie.push(...lister(chemin));
    else if (/\.[mc]?js$/.test(nom)) sortie.push(chemin);
  }
  return sortie;
}

test('le dépôt : src/interface/ et src/peau/ n\'importent ni src/logique/ ni src/jeu/, hors du lecteur vers trame-format.js, et ne nomment pas mondeDe', (t) => {
  const chemins = SURVEILLES.flatMap(lister);
  const absents = SURVEILLES.filter(d => !existsSync(join(RACINE, d)));
  t.diagnostic(`${chemins.length} modules lus : ${chemins.join(', ')}` + (absents.length ? ` ; absents : ${absents.join(', ')}` : ''));
  for (const attendu of [LECTEUR, 'src/interface/vue-ecran.js', 'src/interface/automates/politique-eveil.js'])
    assert.ok(chemins.includes(attendu), `${attendu} n'est pas dans la liste des modules lus`);
  const fichiers = [...chemins, FORMAT].map(chemin => ({ chemin, source: readFileSync(join(RACINE, chemin), 'utf8') }));
  assert.deepEqual(verifierFrontiere(fichiers).map(v => `${v.chemin}:${v.ligne} — ${v.regle} : ${v.detail}`), []);
});

test('le dépôt : le lecteur réexporte trame-format.js et n\'importe rien d\'autre de la logique ; trame-format.js n\'importe rien', () => {
  const lecteur = analyser(readFileSync(join(RACINE, LECTEUR), 'utf8'));
  const cibles = lecteur.imports.map(im => ({ genre: im.genre, cible: resoudre(LECTEUR, im.specifiant) }));
  const versLaLogique = cibles.filter(c => c.cible !== null && INTERDITS.some(d => (c.cible + '/').startsWith(d + '/')));
  assert.ok(versLaLogique.length > 0, 'l\'analyseur ne voit aucun import du lecteur');
  assert.deepEqual([...new Set(versLaLogique.map(c => c.cible))], [FORMAT]);
  assert.ok(cibles.some(c => c.genre === 'reexport' && c.cible === FORMAT), 'le lecteur ne réexporte pas les codes de trame-format.js');
  assert.deepEqual([lecteur.nonLitteraux, lecteur.introuvables, lecteur.mondeDe], [[], [], []]);
  const format = analyser(readFileSync(join(RACINE, FORMAT), 'utf8'));
  assert.deepEqual([format.imports, format.nonLitteraux, format.introuvables], [[], [], []]);
});

// ---- Ajouts du J2 (cahier du jalon 2, § 3.1, § 3.11 ; J2-44) ----

test('le dépôt (J2) : src/logique/ reste pure : elle n\'importe ni src/jeu/, ni src/interface/, ni src/peau/', () => {
  const chemins = lister('src/logique');
  assert.ok(chemins.includes('src/logique/contact.js') && chemins.includes('src/logique/rivales/rivale.js'), 'les fichiers neufs sont lus');
  const ecarts = [];
  for (const chemin of chemins) {
    const a = analyser(readFileSync(join(RACINE, chemin), 'utf8'));
    for (const im of a.imports) {
      const cible = resoudre(chemin, im.specifiant);
      if (cible !== null && ['src/jeu', 'src/interface', 'src/peau'].some(d => (cible + '/').startsWith(d + '/'))) ecarts.push(`${chemin} → ${cible}`);
    }
    if (a.nonLitteraux.length) ecarts.push(`${chemin} : import au chemin calculé`);
  }
  assert.deepEqual(ecarts, []);
});

test('le dépôt (J2) : les automates de src/interface/automates/ ne lisent que la trame (politiques des lieux comprises)', () => {
  const chemins = lister('src/interface/automates');
  for (const f of ['politique-detour.js', 'politique-contact.js', 'politique-lampe.js']) assert.ok(chemins.includes('src/interface/automates/' + f), f);
  const fichiers = chemins.map(chemin => ({ chemin, source: readFileSync(join(RACINE, chemin), 'utf8') }));
  assert.deepEqual(verifierFrontiere(fichiers).map(v => `${v.chemin}:${v.ligne} — ${v.regle} : ${v.detail}`), []);
});

// J3-81 (a) (cahier du jalon 3, partie 4 § 8.1 ; lot L2, tâche 4) : chaque lieu livré de l'acte II (lieuLivre : données
// chargeables et ligne au tableau « Livraisons » du registre des recalages) a son Scripté dans
// src/interface/automates/politique-<lieu>.js, qui n'importe rien de src/logique/ ni de src/jeu/ (le lecteur de la trame
// et vue-ecran.js lui suffisent), tient la frontière de l'essai d'avant, et déclare LU (J3-81 b, tests/donnees-lus.test.mjs).
// Le dédale est le premier lieu livré (lot L2, tâche 4). Mutations : un import de src/logique/ dans politique-dedale.js ;
// LU ôté.
test('J3-81 (a) : la politique de chaque lieu livré de l\'acte II n\'importe rien de src/logique/ ni de src/jeu/, et déclare LU ; Le dédale est livré', async () => {
  const { lieuLivre } = await import('../tools/arene-acte2.mjs');
  const { LIEUX_ACTE_II } = await import('../src/jeu/campagne.js');
  const livres = LIEUX_ACTE_II.filter(n => lieuLivre(n));
  assert.ok(livres.includes('dedale'), `lieux livrés : ${livres.join(', ') || 'aucun'}`);
  for (const lieu of livres) {
    const chemin = `src/interface/automates/politique-${lieu}.js`;
    assert.ok(existsSync(join(RACINE, chemin)), chemin);
    const source = readFileSync(join(RACINE, chemin), 'utf8'), a = analyser(source);
    assert.deepEqual(a.nonLitteraux, [], `${chemin} : import au chemin calculé`);
    const interdits = a.imports.map(im => resoudre(chemin, im.specifiant)).filter(c => c !== null && ['src/logique', 'src/jeu'].some(d => (c + '/').startsWith(d + '/')));
    assert.deepEqual(interdits, [], `${chemin} importe de la logique ou du jeu`);
    assert.deepEqual(verifierFrontiere([{ chemin, source }]).map(v => `${v.chemin}:${v.ligne} — ${v.regle} : ${v.detail}`), []);
    const m = await import(pathToFileURL(join(RACINE, chemin)).href);
    assert.ok(Array.isArray(m.LU) && m.LU.length >= 1, `${chemin} : LU`);
  }
});

// Les souches du § 3.11 : chaque fichier neuf exporte ses noms, au corps neutre. [fichier, nom, essai(m, module) → vrai]
const SOUCHES = [
  ['src/logique/contact.js', ['installerContacts', 'etapeContacts', 'releverEpisodes']],
  ['src/logique/territoire.js', ['calculerTerritoire']],
  ['src/logique/humeur.js', ['changerHumeur', 'humeurFinDePouls']],
  ['src/logique/poussee.js', ['pousser']], ['src/logique/rendre.js', ['rendre']], ['src/logique/traiter.js', ['traiter']],
  ['src/logique/coupe.js', ['couperEtranger']],
  ['src/logique/observateur.js', ['effetsDates', 'accumuler', 'finDeRonde']],
  ['src/logique/apercus.js', ['calculerApercus']],
  ['src/logique/rivales/rivale.js', ['deciderRivale']], ['src/logique/rivales/estimateurs.js', ['estimer']],
  ['src/logique/rivales/azur.js', []], ['src/logique/rivales/donnees.js', []],
  ['src/logique/evolution/expression.js', ['etapeExpression']], ['src/logique/evolution/marques.js', ['evaluerMarques']],
  ['src/logique/evolution/pioche.js', ['ouvrirPioche']], ['src/logique/evolution/apercus-cartes.js', ['apercuCarte']],
  ['src/logique/evolution/genome.js', []], ['src/logique/evolution/alleles.js', []],
  ['src/logique/lieux/objectifs.js', ['goal', 'estimerAvancement']],
  ['src/jeu/fantome.js', ['lancerFantome', 'avancerFantome', 'resultatFantome', 'ecrireFantome', 'annulerFantome']],
  ['src/jeu/campagne.js', ['LIEUX_ACTE_I', 'creerCampagne', 'partieDuLieu', 'finirLieu', 'rejouer']],
  ['src/jeu/automates/expert.js', []], ['src/jeu/automates/inerte.js', []],
  ['src/interface/automates/politique-detour.js', []], ['src/interface/automates/politique-contact.js', []],
  ['src/interface/automates/politique-lampe.js', []],
];

test('souches (J2, § 3.11) : chaque fichier neuf des autres lots existe et exporte ses noms', async () => {
  for (const [chemin, noms] of SOUCHES) {
    assert.ok(existsSync(join(RACINE, chemin)), chemin);
    const m = await import(pathToFileURL(join(RACINE, chemin)).href);
    for (const nom of noms) assert.ok(nom in m, `${chemin} : ${nom}`);
    assert.ok(Object.keys(m).length > 0, `${chemin} : au moins un export`);
  }
});

test('souches (J2, § 3.11) : chaque souche rend sa valeur neutre, et les points d\'appel ont la leur', async () => {
  const imp = c => import(pathToFileURL(join(RACINE, c)).href);
  const { creerPartie, avancerPartie, mondeDe } = await imp('src/jeu/partie.js');
  // (scène contact en miroir : l'organisme 2 y est de la souche 3, sans règle propre ni décision de rivale ; sans miroir, il
  // est Azur, que le lot R fait décider : rivale.js n'est plus une souche)
  const P = creerPartie({ scene: 'contact', miroir: true }, { graine: 1 }); avancerPartie(P, 3, { auDela: true });
  const monde = mondeDe(P), N = monde.N;
  const { empreinteMonde } = await imp('src/logique/monde.js');
  const e0 = empreinteMonde(monde);
  const c = await imp('src/logique/contact.js');
  assert.deepEqual(c.releverEpisodes([]), { episodes: [], figes: [] });
  c.etapeContacts(monde);
  (await imp('src/logique/territoire.js')).calculerTerritoire(monde, 1);
  const h = await imp('src/logique/humeur.js'); h.humeurFinDePouls(monde);
  const o = await imp('src/logique/observateur.js'); o.effetsDates(monde); o.accumuler(monde); o.finDeRonde(monde);
  const a24 = new Float32Array(24); (await imp('src/logique/apercus.js')).calculerApercus(monde, 1, a24);
  assert.ok(a24.every(v => v === 0), 'calculerApercus : sortie intacte');
  const s8 = new Int32Array(8); assert.equal((await imp('src/logique/rivales/rivale.js')).deciderRivale(monde, 2, s8), 0, 'deciderRivale : rien');
  const g5 = new Float64Array(5); (await imp('src/logique/rivales/estimateurs.js')).estimer(monde, 2, null, g5);
  assert.ok(g5.every(v => v === 0), 'estimer : sortie à 0');
  (await imp('src/logique/evolution/expression.js')).etapeExpression(monde);
  (await imp('src/logique/evolution/marques.js')).evaluerMarques(monde);
  const ap = new Uint16Array(N); (await imp('src/logique/evolution/apercus-cartes.js')).apercuCarte(monde, 0, ap);
  assert.ok(ap.every(v => v === 0));
  const ob = await imp('src/logique/lieux/objectifs.js');
  assert.deepEqual(ob.goal(monde, 1), { id: 0, avancement: 0, progres: 0, cible: 0 });
  assert.equal(ob.estimerAvancement(null, null, null, 10), 0);
  assert.equal(empreinteMonde(monde), e0, 'les souches ne changent rien au monde');
  // points d'appel (§ 3.11) : posés une fois, gelés, de valeur neutre
  const A = monde.appels;
  assert.ok(Object.isFrozen(A), 'monde.appels est gelé après installerRegles');
  // (décision 88 a : facteurAbsorption, transport.js ; avant, la liste n'avait pas ce point d'appel)
  // (lot C1 du jalon 3, J3-01 : tauxPerte, la perte de la cellule, tissu.js ; la forme d'avant : la même liste sans
  // 'tauxPerte')
  assert.deepEqual(Object.keys(A).sort(), ['arbitrageNaissance', 'bordFige', 'bornesVeines', 'demandeContact', 'departOnde', 'facteurAbsorption',
    'facteurEntretien', 'fonteRendre', 'masqueDescente', 'naissancePermise', 'parametresCellule', 'pointsPointe', 'solDe', 'tauxPerte', 'versementPoussee'].sort());
  assert.equal(A.tauxPerte(monde, 1, 0, 0.0174), 0.0174, 'tauxPerte neutre : la perte de l\'organisme');
  assert.equal(A.facteurAbsorption(monde, 0), 1, 'facteurAbsorption neutre : 1');
  assert.equal(A.bordFige, null);
  assert.equal(A.naissancePermise(monde, 1, 0), true);
  assert.equal(A.arbitrageNaissance(monde, 0, 1, 2), 1);
  assert.equal(A.facteurEntretien(monde, 0), 1);
  assert.equal(A.pointsPointe(monde, 1, 0, 0), 0);
  assert.equal(A.pointsPointe(monde, 1, 0, -1), 1, 'cible −1 : le facteur de gd');
  const b = new Float64Array([1, 2]); A.bornesVeines(monde, b); assert.deepEqual([...b], [1, 2], 'bornesVeines neutre : les valeurs du J1 passées');
  // (décision 58 du § 0.10 : masqueDescente, veines.js ; neutre, il n'écrit rien dans le facteur des arêtes)
  const fd = new Float64Array(4 * N).fill(1); A.masqueDescente(monde, 1, fd); assert.ok(fd.every(v => v === 1), 'masqueDescente neutre : facteur 1');
  const org = monde.organismes[1], H = org.etat.coeurs[0];
  assert.equal(A.departOnde(monde, org, 0, H), H.cellule, 'departOnde : la cellule du cœur');
  const diag = new Float64Array(N), rhs = new Float64Array(N);
  A.demandeContact(monde, diag, rhs); A.versementPoussee(monde, rhs);
  assert.ok(diag.every(v => v === 0) && rhs.every(v => v === 0));
});

// ---------------------------------------------------------------------------------------------------------------------
// J3-13 (c), lot C4 du J3 (cahier du J3, partie 1, J3-13 et § 5.5) : la logique tourne dans un Worker. src/logique/** et
// src/jeu/fil-logique.js, et tout ce qu'ils importent dans le dépôt (de proche en proche), ne nomment ni window, ni
// document, ni requestAnimationFrame, ni le DOM (les noms ci-dessous, en identifiant ou en propriété ; un commentaire,
// une chaîne ou le texte d'un gabarit ne comptent pas). Un Worker n'a ni fenêtre ni document : un tel nom y lèverait.
const NOMS_DOM = new Set(['window', 'document', 'requestAnimationFrame', 'cancelAnimationFrame', 'HTMLElement', 'HTMLCanvasElement',
  'Element', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'location', 'matchMedia', 'devicePixelRatio', 'innerWidth',
  'innerHeight', 'getComputedStyle', 'DOMParser', 'Image']);
const FIL = 'src/jeu/fil-logique.js';

// Les noms du DOM d'une source : [{ nom, ligne }].
function nomsDuDom(source) {
  const { jetons, ligneDe } = lexer(source);
  return jetons.filter(j => j.type === 'nom' && NOMS_DOM.has(j.valeur)).map(j => ({ nom: j.valeur, ligne: ligneDe(j.debut) }));
}

// Les modules du dépôt atteints depuis `depart` par leurs imports (statiques, réexportations, dynamiques littéraux).
function fermeture(depart) {
  const vus = new Set(), file = [...depart], absents = [];
  while (file.length) {
    const chemin = file.shift();
    if (vus.has(chemin)) continue;
    if (!existsSync(join(RACINE, chemin))) { absents.push(chemin); continue; }
    vus.add(chemin);
    for (const im of analyser(readFileSync(join(RACINE, chemin), 'utf8')).imports) {
      const cible = resoudre(chemin, im.specifiant);
      if (cible !== null && !vus.has(cible)) file.push(cible);
    }
  }
  return { modules: [...vus].sort(), absents };
}

test('J3-13 (c) : le détecteur des noms du DOM, sur des sources écrites ici', () => {
  assert.deepEqual(nomsDuDom('// window.x\nconst s = "document";\nconst g = `requestAnimationFrame`;'), []);
  assert.deepEqual(nomsDuDom('const a = 1;\ndocument.body.x = a;').map(n => `${n.nom}:${n.ligne}`), ['document:2']);
  assert.deepEqual(nomsDuDom('globalThis.requestAnimationFrame(f);\nconst w = typeof window;').map(n => n.nom), ['requestAnimationFrame', 'window']);
  assert.deepEqual(nomsDuDom('const fenetre = 1, documents = 2, localStorageX = 3;'), [], 'un autre nom qui en contient un ne compte pas');
  assert.deepEqual(nomsDuDom('const t = `${navigator.userAgent}`;').map(n => n.nom), ['navigator'], 'une expression de gabarit compte');
});

test('J3-13 (c) : src/logique/** et src/jeu/fil-logique.js, avec ce qu\'ils importent, ne touchent ni window, ni document, ni requestAnimationFrame, ni le DOM', () => {
  const depart = [...lister('src/logique'), FIL];
  const { modules, absents } = fermeture(depart);
  assert.deepEqual(absents, [], 'chaque module importé existe (fil-logique.js compris)');
  for (const m of [FIL, 'src/jeu/partie.js', 'src/jeu/fantome.js', 'src/logique/monde.js']) assert.ok(modules.includes(m), `${m} est lu`);
  const ecarts = [];
  for (const chemin of modules) for (const { nom, ligne } of nomsDuDom(readFileSync(join(RACINE, chemin), 'utf8'))) ecarts.push(`${chemin}:${ligne} — ${nom}`);
  assert.deepEqual(ecarts, []);
  // le fil n'importe rien de l'interface hors du lecteur de trame (pur), ni la peau, ni la page
  const interdits = modules.filter(m => (m.startsWith('src/interface/') && m !== LECTEUR) || m.startsWith('src/peau/') || m === 'src/jeu/principal.js' || m === 'src/jeu/page.js');
  assert.deepEqual(interdits, []);
});

// ---- Ajouts du J4 (cahier du J4, § 2.6, J4-61 (b), lot K4 ; § 3.5.4) ----
// L'essai de frontière s'étend aux fichiers neufs de src/interface/ : aucun d'eux n'importe de src/logique/ autre chose que
// trame-format.js (ni rien de src/jeu/), ne nomme mondeDe, ni n'importe par un chemin calculé. Les fichiers neufs sont ceux
// que nomme le § 3.5.4 (FICHIERS_INTERFACE_J4, lus dès qu'ils existent) et tout fichier de src/interface/ ajouté depuis
// v2 = 61ab479 (lu dans git, suivi ou non). L'essai « le dépôt » d'avant reste en vigueur, plus étroit : hors du lecteur,
// aucun module de src/interface/ n'importe trame-format.js lui-même ; il passe par lecteur-trame.js.
// Mutations : un fichier neuf qui importe src/logique/monde.js ; un qui importe src/jeu/partie.js ; un qui importe
// trame-format.js (accepté par la règle J4-61 b, refusé par l'essai d'avant hors du lecteur).
const BASE_J4 = '61ab479';
const FICHIERS_INTERFACE_J4 = ['src/interface/ecran-j4.js', 'src/interface/lentilles-j4.js', 'src/interface/editeur-reflexe.js',
  'src/interface/rencontres-j4.js', 'src/interface/automates/politiques-ecran-actes34.js', 'src/interface/textes/acte3.js',
  'src/interface/textes/acte4.js',
  ...['noir', 'leviathan', 'grandbac', 'couvercle', 'siphon', 'reserve', 'murs'].map(l => `src/interface/automates/politique-${l}.js`)];

// Les manquements de la règle J4-61 (b) sur une liste de modules [{ chemin, source }] : « chemin:ligne — regle : détail ».
function verifierFrontiereJ4(fichiers) {
  const sortie = [];
  for (const { chemin, source } of fichiers) {
    let a;
    try { a = analyser(source); } catch (e) { sortie.push(`${chemin}:${e.ligne ?? 0} — illisible : ${e.message}`); continue; }
    for (const im of a.imports) {
      const cible = resoudre(chemin, im.specifiant);
      if (cible === null) continue;
      if (sous(cible, 'src/jeu')) sortie.push(`${chemin}:${im.ligne} — import : ${cible} (src/jeu/)`);
      else if (sous(cible, 'src/logique') && cible.toLowerCase() !== FORMAT) sortie.push(`${chemin}:${im.ligne} — import : ${cible} (src/logique/ hors trame-format.js)`);
    }
    for (const ligne of a.nonLitteraux) sortie.push(`${chemin}:${ligne} — dynamique : chemin calculé`);
    for (const ligne of a.introuvables) sortie.push(`${chemin}:${ligne} — illisible : import sans chemin lisible`);
    for (const ligne of a.mondeDe) sortie.push(`${chemin}:${ligne} — mondeDe`);
  }
  return sortie;
}

// Les fichiers de src/interface/ ajoutés depuis BASE_J4 : suivis (git diff --diff-filter=A) et non suivis.
async function ajoutesDepuisJ4() {
  const { execFileSync } = await import('node:child_process');
  const git = args => execFileSync('git', args, { cwd: RACINE, encoding: 'utf8' }).split('\n').filter(Boolean);
  const suivis = git(['diff', '--name-only', '--diff-filter=A', BASE_J4, '--', 'src/interface']);
  const nonSuivis = git(['ls-files', '--others', '--exclude-standard', '--', 'src/interface']);
  return [...new Set([...suivis, ...nonSuivis])].filter(c => /\.[mc]?js$/.test(c) && existsSync(join(RACINE, c))).sort();
}

test('J4-61 (b) : la règle des fichiers neufs, sur des sources écrites ici', () => {
  const f = (chemin, source) => ({ chemin, source });
  assert.deepEqual(verifierFrontiereJ4([f('src/interface/ecran-j4.js', "import { CHAMPS } from '../logique/trame-format.js';\nimport { lireTrame } from './lecteur-trame.js';")]), []);
  assert.deepEqual(verifierFrontiereJ4([f('src/interface/ecran-j4.js', "import { creerMonde } from '../logique/monde.js';")]),
    ['src/interface/ecran-j4.js:1 — import : src/logique/monde.js (src/logique/ hors trame-format.js)']);
  assert.deepEqual(verifierFrontiereJ4([f('src/interface/automates/politique-noir.js', "\nexport * from '../../jeu/partie.js';")]),
    ['src/interface/automates/politique-noir.js:2 — import : src/jeu/partie.js (src/jeu/)']);
  assert.deepEqual(verifierFrontiereJ4([f('src/interface/lentilles-j4.js', "const m = await import(chemin);\nconst x = mondeDe;")]),
    ['src/interface/lentilles-j4.js:1 — dynamique : chemin calculé', 'src/interface/lentilles-j4.js:2 — mondeDe']);
  assert.deepEqual(verifierFrontiereJ4([f('src/interface/textes/acte3.js', "// import '../logique/monde.js'\nexport const T = 'import \"../../jeu/x.js\"';")]), []);
});

test('J4-61 (b) : le dépôt : les fichiers neufs de src/interface/ (§ 3.5.4, et tout ajout depuis 61ab479) n\'importent de src/logique/ que trame-format.js, et rien de src/jeu/', async (t) => {
  const ajoutes = await ajoutesDepuisJ4();
  const nommes = FICHIERS_INTERFACE_J4.filter(c => existsSync(join(RACINE, c)));
  const chemins = [...new Set([...nommes, ...ajoutes])].sort();
  t.diagnostic(`${chemins.length} fichiers neufs lus : ${chemins.join(', ') || 'aucun'} ; à venir : ${FICHIERS_INTERFACE_J4.filter(c => !nommes.includes(c)).join(', ')}`);
  const fichiers = chemins.map(chemin => ({ chemin, source: readFileSync(join(RACINE, chemin), 'utf8') }));
  assert.deepEqual(verifierFrontiereJ4(fichiers), []);
});

// J4-61 (b) et § 7.1 (la livraison d'un lieu) : chaque lieu livré au registre docs/v2/j4/livraisons.json a sa politique,
// src/interface/automates/politique-<lieu>.js, qui tient la règle des fichiers neufs, ne lit ni src/logique/ ni src/jeu/
// (le lecteur de la trame et vue-ecran.js lui suffisent, comme J3-81 a) et déclare LU. Au lot K4, aucun lieu n'est livré :
// l'essai tient le registre lui-même (présent, de la forme de tools/verif-j4.mjs).
test('J4-61 (b) : la politique de chaque lieu livré des actes III et IV (docs/v2/j4/livraisons.json) n\'importe rien de src/logique/ ni de src/jeu/, et déclare LU', async () => {
  const { lireLivraisonsJ4, LIEUX_J4 } = await import('../tools/verif-j4.mjs');
  const livres = lireLivraisonsJ4();
  assert.ok(Array.isArray(livres), 'docs/v2/j4/livraisons.json se lit');
  for (const { lieu } of livres) {
    assert.ok(LIEUX_J4.some(l => l.lieu === lieu), `${lieu} : lieu inconnu de LIEUX_J4`);
    const chemin = `src/interface/automates/politique-${lieu}.js`;
    assert.ok(existsSync(join(RACINE, chemin)), chemin);
    const source = readFileSync(join(RACINE, chemin), 'utf8'), a = analyser(source);
    const interdits = a.imports.map(im => resoudre(chemin, im.specifiant)).filter(c => c !== null && ['src/logique', 'src/jeu'].some(d => sous(c, d)));
    assert.deepEqual(interdits, [], `${chemin} importe de la logique ou du jeu`);
    assert.deepEqual(verifierFrontiereJ4([{ chemin, source }]), []);
    const m = await import(pathToFileURL(join(RACINE, chemin)).href);
    assert.ok(Array.isArray(m.LU) && m.LU.length >= 1, `${chemin} : LU`);
  }
});
