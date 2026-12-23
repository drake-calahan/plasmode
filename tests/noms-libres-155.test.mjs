// (Décision 155, corrections de S1-1) Un nom que le fichier ne déclare nulle part arrête la page au chargement : aucun essai
// n'importe src/jeu/principal.js en Node (il lit `location`), et D3 y avait laissé un nom de l'essai (`DONNEES`) : la page restait
// noire, toute la suite au vert. Ici, chaque fichier que la page charge est lu en lexèmes ; un nom employé (ni propriété, ni clé)
// doit être déclaré quelque part dans le fichier, ou être un nom du navigateur ou du langage. Large exprès : la portée n'est pas
// suivie, un nom déclaré ailleurs dans le même fichier passe.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const racine = fileURLToPath(new URL('..', import.meta.url));
const MOTS = new Set(('await async break case catch class const continue default delete do else export extends false finally for from function get if import in '
  + 'instanceof let new null of return set static super switch this throw true try typeof undefined var void while yield arguments').split(' '));
/** Les noms du navigateur que Node n'a pas (le reste se lit dans globalThis). */
const NAVIGATEUR = new Set(('window document location matchMedia requestAnimationFrame cancelAnimationFrame sessionStorage localStorage indexedDB innerWidth innerHeight '
  + 'devicePixelRatio addEventListener removeEventListener self postMessage onmessage close Worker Image ImageData OffscreenCanvas HTMLCanvasElement HTMLElement '
  + 'ResizeObserver AudioContext webkitAudioContext CSS history caches getComputedStyle createImageBitmap importScripts screen confirm alert Element Node Path2D reportError WorkerGlobalScope').split(' '));

/** Les lexèmes d'un module : { t: 'nom' | 'signe', v, l }, sans commentaires, chaînes ni expressions régulières ; les `${}` des gabarits sont lus. */
function lexemes(s) {
  const out = [], pile = [];
  let i = 0, l = 1;
  const gabarit = () => { for (; i < s.length; i++) { const c = s[i]; if (c === '\n') l++; if (c === '\\') { i++; continue; } if (c === '`') { i++; return; } if (c === '$' && s[i + 1] === '{') { i += 2; pile.push('gabarit'); out.push({ t: 'signe', v: '(', l }); return; } } };
  while (i < s.length) {
    const c = s[i];
    if (c === '\n') { l++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && s[i + 1] === '*') { const f = s.indexOf('*/', i + 2) + 2; l += s.slice(i, f).split('\n').length - 1; i = f; continue; }
    if (c === '\'' || c === '"') { for (i++; s[i] !== c; i++) if (s[i] === '\\') i++; i++; out.push({ t: 'valeur', v: 'chaine', l }); continue; }
    if (c === '`') { i++; out.push({ t: 'valeur', v: 'chaine', l }); gabarit(); continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(s[i + 1] ?? ''))) { const m = /^(0[xXbBoO][\da-fA-F_]+n?|[\d_]*\.?[\d_]*([eE][+-]?\d+)?n?)/.exec(s.slice(i, i + 64)); i += m[0].length; out.push({ t: 'valeur', v: m[0], l }); continue; }
    if (/[\p{ID_Start}$_#]/u.test(c)) { const m = /^[#\p{ID_Continue}$]+/u.exec(s.slice(i, i + 200)); i += m[0].length; out.push({ t: 'nom', v: m[0], l }); continue; }
    if (c === '/') {
      const p = out.at(-1);   // une division suit une valeur, un nom ou une fermeture ; sinon une expression régulière
      if (!p || (p.t === 'signe' && !/^[)\]}]$/.test(p.v)) || (p.t === 'nom' && /^(return|typeof|case|in|of)$/.test(p.v))) {
        let classe = false;
        for (i++; s[i] !== '/' || classe; i++) { if (s[i] === '\\') i++; else if (s[i] === '[') classe = true; else if (s[i] === ']') classe = false; }
        for (i++; /[a-z]/.test(s[i] ?? ''); i++);
        out.push({ t: 'valeur', v: 'regle', l }); continue;
      }
    }
    if (c === '{') pile.push('bloc');
    if (c === '}' && pile.pop() === 'gabarit') { out.push({ t: 'signe', v: ')', l }); i++; gabarit(); continue; }
    const m = /^(=>|\.\.\.|\?\.(?!\d)|===?|!==?|[<>]=)/.exec(s.slice(i, i + 3));
    const v = m ? m[0] : c; i += v.length; out.push({ t: 'signe', v, l });
  }
  return out;
}

/** Les noms employés et jamais déclarés d'un module : [{ nom, ligne }]. */
export function nomsLibres(source) {
  const L = lexemes(source), declares = new Set(), est = (i, v) => L[i] !== undefined && L[i].v === v && L[i].t !== 'valeur';
  const paire = new Map(), pile = [];
  L.forEach((x, i) => { if (x.t !== 'signe') return; if (/^[([{]$/.test(x.v)) pile.push(i); else if (/^[)\]}]$/.test(x.v)) { const o = pile.pop(); paire.set(o, i); paire.set(i, o); } });
  // tous les noms d'un motif (déstructuration, paramètres) entre deux lexèmes : les valeurs par défaut y sont comptées aussi, sauf en appel
  const motif = (a, b) => {
    for (let i = a; i < b; i++) {
      if (est(i, '=')) { let p = 0; for (i++; i < b && !(p === 0 && est(i, ',')); i++) { if (/^[([{]$/.test(L[i].v) && L[i].t === 'signe') i = paire.get(i); } continue; }
      if (L[i].t === 'nom' && !est(i + 1, ':') && !est(i - 1, '.')) declares.add(L[i].v);
    }
  };
  for (let i = 0; i < L.length; i++) {
    const x = L[i];
    if (x.t === 'signe') {
      if (x.v === '=>') { if (est(i - 1, ')')) motif(paire.get(i - 1) + 1, i - 1); else declares.add(L[i - 1].v); }
      if (x.v === ')' && est(i + 1, '{') && !est(paire.get(i) - 1, 'if') && !est(paire.get(i) - 1, 'while') && !est(paire.get(i) - 1, 'switch') && !est(paire.get(i) - 1, 'for')) motif(paire.get(i) + 1, i);
      continue;
    }
    if (est(i - 1, '.') || est(i - 1, '?.')) continue;
    if (x.v === 'export' && est(i + 1, '{') && est(paire.get(i + 1) + 1, 'from')) motif(i + 2, paire.get(i + 1));
    if (x.v === 'import' && !est(i + 1, '(') && !est(i + 1, '.')) { for (let j = i + 1; L[j].v !== 'from' && L[j].t !== 'valeur'; j++) if (L[j].t === 'nom') declares.add(L[j].v); }
    if ((x.v === 'function' || x.v === 'class') && L[i + 1]) declares.add(est(i + 1, '*') ? L[i + 2].v : L[i + 1].v);
    if (/^(const|let|var)$/.test(x.v)) {
      for (let j = i + 1; j < L.length;) {   // une déclaration après l'autre, jusqu'à la fin de l'instruction
        if (est(j, '{') || est(j, '[')) { motif(j + 1, paire.get(j)); j = paire.get(j) + 1; } else { declares.add(L[j].v); j++; }
        let p = false;
        for (; j < L.length; j++) { if (est(j, ',')) { p = true; j++; break; } if (est(j, ';') || est(j, ')') || est(j, '}') || (est(j, 'of') && !est(j - 1, '.')) || est(j, 'in')) break; if (L[j].t === 'signe' && /^[([{]$/.test(L[j].v)) j = paire.get(j); }
        if (!p) break;
      }
    }
  }
  const libres = [];
  L.forEach((x, i) => {
    if (x.t !== 'nom' || x.v[0] === '#' || MOTS.has(x.v) || declares.has(x.v) || NAVIGATEUR.has(x.v) || x.v in globalThis) return;
    if (est(i - 1, '.') || est(i - 1, '?.')) return;                            // une propriété
    if (est(i + 1, ':') && (est(i - 1, '{') || est(i - 1, ','))) return;        // une clé
    if (est(i + 1, '(') && est(paire.get(i + 1) + 1, '{')) return;              // une méthode
    if (est(i - 1, 'as') || est(i + 1, 'as') || x.v === 'as') return;           // un nom d'exportation
    if (/^(break|continue)$/.test(L[i - 1]?.v) || est(i + 1, ':')) return;      // une étiquette
    libres.push({ nom: x.v, ligne: x.l });
  });
  return libres;
}

const fichiers = d => readdirSync(path.join(racine, d), { withFileTypes: true, recursive: true }).filter(f => f.isFile() && f.name.endsWith('.js')).map(f => path.relative(racine, path.join(f.parentPath, f.name))).sort();

test('155 : le lecteur de noms trouve un nom jamais déclaré, et laisse passer ce qui l\'est (importé, déstructuré, paramètre, clé, propriété, gabarit)', () => {
  assert.deepEqual(nomsLibres('const a = f(B), c = Set.of(a);').map(x => x.nom), ['f', 'B']);
  assert.deepEqual(nomsLibres('import { x as y } from "./z.js";\nconst { p, q: [r = 2], ...s } = y, t = 4;\nlet g;\nfor (const u of s) g = `${u + p} ${VIDE}`;\nexport function h(v, { w } = {}) { return { k: v, m() { return w.aucun / r / t; } }; }\nexport const j = (n, o) => n?.x ?? /VIDE[/]/.test(o);')
    .map(x => [x.nom, x.ligne]), [['VIDE', 4]]);
});

test('155 : aucun fichier que la page charge n\'emploie un nom qu\'il ne déclare pas (la page ne s\'ouvrait plus : `DONNEES` dans principal.js)', () => {
  const vus = ['src/jeu', 'src/interface', 'src/peau', 'src/logique'].flatMap(fichiers);
  assert.ok(vus.includes(path.join('src', 'jeu', 'principal.js')) && vus.length > 80, `${vus.length} fichiers`);
  assert.deepEqual(vus.flatMap(f => nomsLibres(readFileSync(path.join(racine, f), 'utf8')).map(x => `${f}:${x.ligne} ${x.nom}`)), []);
});
