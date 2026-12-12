// PLASMODE v2 — le registre des recalages (cahier du jalon 3, partie 4 § 5, J3-84 ; leçons a et c ; lot L1).
//
//   node tools/verifier-recalages.mjs [--racine <dossier>]
//
// Pour chaque lieu livré (tableau « Livraisons » de docs/v2/j3/recalages.md : lieu, commit de livraison, décision), compare
// src/logique/lieux/<lieu>.json au commit de livraison (git show <commit>:<chemin>) et dans l'arbre de travail (changements
// non commités compris) ; chaque clé changée, ajoutée ou ôtée (chemin « a.b[2].c ») doit avoir sa ligne au tableau
// « Recalages » (lieu, levier, clé, avant, après, essai, graines, verdict, décision), chaque colonne remplie ; un levier
// marqué « directeur » (règle de lieu, § 3 de la partie 4) cite sa décision (« décision N »). Sort en échec (1) sinon.
// Appelé par `npm run verifier` (tools/construire.mjs). Hors d'un dépôt git, un registre sans lieu livré passe ; un commit
// de livraison introuvable (clone superficiel compris) est une erreur.
//
// Choix du lot L1 (au directeur) : la liste des lieux livrés et leurs commits sont tenus dans le registre lui-même
// (tableau « Livraisons »), qu'un lot de livraison (L2 à L8) remplit en même temps que docs/v2/j3/lieux.md.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const FICHIER_REGISTRE = 'docs/v2/j3/recalages.md';
const COLONNES = ['lieu', 'levier', 'cle', 'avant', 'apres', 'essai', 'graines', 'verdict', 'decision'];
const VIDE = /^(|—|-)$/;

/** Les chemins des clés qui diffèrent entre a et b (objets et tableaux parcourus ; une feuille changée de type compte). */
export function clesChangees(a, b, prefixe = '') {
  const objet = v => v !== null && typeof v === 'object';
  if (!objet(a) || !objet(b) || Array.isArray(a) !== Array.isArray(b)) {
    return JSON.stringify(a) === JSON.stringify(b) ? [] : [prefixe];
  }
  const out = [];
  if (Array.isArray(a)) {
    const n = Math.max(a.length, b.length);
    for (let k = 0; k < n; k++) {
      const p = `${prefixe}[${k}]`;
      if (k >= a.length || k >= b.length) out.push(p); else out.push(...clesChangees(a[k], b[k], p));
    }
    return out;
  }
  const cles = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  for (const c of cles) {
    const p = prefixe ? `${prefixe}.${c}` : c;
    if (!Object.hasOwn(a, c) || !Object.hasOwn(b, c)) out.push(p); else out.push(...clesChangees(a[c], b[c], p));
  }
  return out;
}

// les lignes d'un tableau markdown sous le titre « ## <titre> » (sans l'en-tête ni la ligne de séparation)
function tableau(texte, titre) {
  const lignes = texte.split('\n');
  let a = lignes.findIndex(l => l.trim().toLowerCase() === `## ${titre.toLowerCase()}`);
  if (a < 0) return [];
  const rangs = [];
  for (a++; a < lignes.length && !lignes[a].startsWith('## '); a++) {
    const l = lignes[a].trim();
    if (!l.startsWith('|')) continue;
    rangs.push(l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(x => x.trim()));
  }
  return rangs.slice(2);   // en-tête et séparation
}

/** Lit le registre : { livraisons : [{ lieu, commit, decision }], lignes : [{ lieu, levier, cle, avant, apres, essai, graines, verdict, decision }] }. */
export function lireRegistre(texte) {
  const livraisons = tableau(texte, 'Livraisons').map(([lieu, commit, decision]) => ({ lieu, commit, decision }));
  const lignes = tableau(texte, 'Recalages').map(r => Object.fromEntries(COLONNES.map((c, k) => [c, (r[k] ?? '').replace(/^`|`$/g, '')])));
  return { livraisons, lignes };
}

function lieuAuCommit(racine, commit, chemin) {
  const r = spawnSync('git', ['show', `${commit}:${chemin}`], { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 26 });
  return r.status === 0 ? r.stdout : null;
}

/** Vérifie le registre de `racine` : { lieux, cles, erreurs }. */
export function verifierRecalages({ racine = process.cwd() } = {}) {
  const f = join(racine, FICHIER_REGISTRE);
  if (!existsSync(f)) return { lieux: 0, cles: 0, erreurs: [`registre absent : ${FICHIER_REGISTRE}`] };
  const { livraisons, lignes } = lireRegistre(readFileSync(f, 'utf8'));
  const erreurs = [];
  let cles = 0;
  for (const { lieu, commit } of livraisons) {
    const chemin = `src/logique/lieux/${lieu}.json`;
    const avant = lieuAuCommit(racine, commit, chemin);
    if (avant === null) { erreurs.push(`${lieu} : commit de livraison ${commit} introuvable (ou ${chemin} absent à ce commit)`); continue; }
    if (!existsSync(join(racine, chemin))) { erreurs.push(`${lieu} : ${chemin} absent de l'arbre de travail`); continue; }
    const changees = clesChangees(JSON.parse(avant), JSON.parse(readFileSync(join(racine, chemin), 'utf8')));
    cles += changees.length;
    for (const cle of changees) {
      const l = lignes.find(x => x.lieu === lieu && x.cle === cle);
      if (!l) { erreurs.push(`${lieu} : la clé ${cle} a changé depuis ${commit} sans ligne au registre`); continue; }
      for (const c of ['levier', 'avant', 'apres', 'essai', 'graines', 'verdict']) {
        if (VIDE.test(l[c])) erreurs.push(`${lieu} : la ligne de ${cle} n'a pas de colonne « ${c} »`);
      }
      if (/directeur/i.test(l.levier) && !/décision\s+\d+/i.test(l.decision)) {
        erreurs.push(`${lieu} : la clé ${cle} change par un levier directeur (${l.levier}) sans citer sa décision`);
      }
    }
  }
  return { lieux: livraisons.length, cles, erreurs };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.indexOf('--racine');
  const r = verifierRecalages({ racine: a > 0 ? process.argv[a + 1] : process.cwd() });
  if (r.erreurs.length > 0) {
    for (const e of r.erreurs) console.error(`recalages : ${e}`);
    process.exit(1);
  }
  console.log(`recalages : ${r.lieux} lieu${r.lieux > 1 ? 'x' : ''} livré${r.lieux > 1 ? 's' : ''}, ${r.cles} clé${r.cles > 1 ? 's' : ''} changée${r.cles > 1 ? 's' : ''}, toutes inscrites`);
}
