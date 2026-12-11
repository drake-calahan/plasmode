// Les relevés d'un journal de tâche des essais de la seconde partie de la passe de conception de l'acte I (branche
// essais/acte1-b ; cahier du J3, § 0.8, décision 2) : chaque ligne « @@c <fichier> {json} » est une partie de
// tools/arene.mjs (essais.yml les imprime, le conteneur ne lit pas les artefacts). Rend { fichier: [lignes] }.
//   node essais/outils/extraire-acte1b.mjs <dossier des journaux> <dossier de sortie> : un fichier .jsonl par critère et
//   par essai (<essai>--<critère>.jsonl), l'essai étant le préfixe du nom du journal avant « -J2- ».
import { readFileSync, writeFileSync, readdirSync, mkdirSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function lireRelevés(texte) {
  const out = {};
  for (const ligne of texte.split('\n')) {
    const k = ligne.indexOf('@@c ');
    if (k < 0) continue;
    const reste = ligne.slice(k + 4), e = reste.indexOf(' ');
    if (e < 0) continue;
    const f = reste.slice(0, e), j = reste.slice(e + 1).trim();
    if (!j.startsWith('{')) continue;
    (out[f] ??= []).push(JSON.parse(j));
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [src, dst] = process.argv.slice(2);
  mkdirSync(dst, { recursive: true });
  const vus = new Set();
  for (const n of readdirSync(src).filter(f => f.endsWith('.log')).sort()) {
    const essai = n.replace(/\.log$/, '').split('-J2-')[0];
    for (const [f, L] of Object.entries(lireRelevés(readFileSync(join(src, n), 'utf8')))) {
      const crit = (f.match(/^c-(J2-\d+)/) ?? [null, 'autre'])[1], cible = join(dst, `${essai}--${crit}.jsonl`);
      if (!vus.has(cible)) { writeFileSync(cible, ''); vus.add(cible); }
      appendFileSync(cible, L.map(l => JSON.stringify(l)).join('\n') + '\n');
    }
  }
  console.log([...vus].sort().join('\n'));
}
