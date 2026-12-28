// Aide des essais de textes (tâche S1-2c2 ; décisions 164 h et 166 g du cahier du J3) : la liste de tout ce que src/interface/textes/ sait
// dire. Deux relevés : les phrases rendues (chaque export lu en profondeur, chaque fonction appelée avec des arguments de plusieurs
// formes, ce qui lève est passé), et les chaînes écrites dans le source, commentaires ôtés, qu'aucun appel n'aurait atteintes.
import { readFileSync, readdirSync } from 'node:fs';

const DOSSIER = new URL('../../src/interface/textes/', import.meta.url);
export const FICHIERS = readdirSync(DOSSIER).filter(f => f.endsWith('.js') && f !== 'lexique.js' && f !== 'typographie.js');
const O = { x: 1, y: 1, n: 2, S: 3, tresor: 12, plafond: 60, souche: 2, org: 2, genre: 1, decompte: 60, libres: 1, type: 1, numero: 3, cellules: 5, humeur: 1, progres: 1, cible: 3, reste: 40, resteTics: 300, cran: 1, prix: 2, etat: 1 };
const ARGUMENTS = [[], [0], [1], [2], [3], [40, 3], [2, 1], [1, 2, 3], [3, 6, 40, 12, true, 200, false], [0, 6, 40, 12, false, 200, true], [1, 1, 1, 1, 1, 1], [true], [false, 2], ['contact'], ['detour', 'finDatee'], ['contact', 'finDatee'],
  ['contact', 'plusDeCellule', null, { pas: 6, devore: true, merci: null, serie: 0 }], [O], [2, O], [O, 2], ['appel'], ['tenir', 2], ['Azur', 3], [[1, 2, 3]]];

/** Les phrases rendues : `[{ ou, texte }]`, sans doublon. */
export async function phrases() {
  const vues = new Map();
  const lire = (v, ou, profondeur) => {
    if (typeof v === 'string') { if (!vues.has(v)) vues.set(v, ou); return; }
    if (v === null || v === undefined || profondeur > 6) return;
    if (typeof v === 'function') { for (const a of ARGUMENTS) { let r; try { r = v(...a); } catch { continue; } if (typeof r !== 'function') lire(r, `${ou}(…)`, profondeur + 1); } return; }
    if (Array.isArray(v)) { v.forEach((w, k) => lire(w, `${ou}[${k}]`, profondeur + 1)); return; }
    if (typeof v === 'object') for (const k of Object.keys(v)) lire(v[k], `${ou}.${k}`, profondeur + 1);
  };
  for (const f of FICHIERS) for (const [nom, v] of Object.entries(await import(new URL(f, DOSSIER).href))) lire(v, `${f} ${nom}`, 0);
  return [...vues].map(([texte, ou]) => ({ ou, texte }));
}

/** Les chaînes d'un source JavaScript, commentaires ôtés : `[{ ligne, texte }]` (les trous d'un gabarit restent, `${…}`). */
export function chaines(source) {
  const l = []; let k = 0, ligne = 1;
  const avancer = () => { if (source[k] === '\n') ligne++; k++; };
  while (k < source.length) {
    const c = source[k];
    if (c === '/' && source[k + 1] === '/') { while (k < source.length && source[k] !== '\n') k++; continue; }
    if (c === '/' && source[k + 1] === '*') { while (k < source.length && !(source[k] === '*' && source[k + 1] === '/')) avancer(); k += 2; continue; }
    if (c === '\'' || c === '"' || c === '`') {
      const debut = ligne; let t = ''; avancer();
      while (k < source.length && source[k] !== c) { if (source[k] === '\\') { avancer(); t += source[k]; } else t += source[k]; avancer(); }
      avancer(); l.push({ ligne: debut, texte: t }); continue;
    }
    avancer();
  }
  return l;
}
export const sourceDe = f => readFileSync(new URL(f, DOSSIER), 'utf8');
