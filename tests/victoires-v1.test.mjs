// Lot V1 du sprint S1 (cahier du jalon 3, § 0.33, décision 148) : les victoires lisibles.
//   (a) le diagnostic de Premier contact (148 a) : la sonde tools/sondes/merci-contact-v1.mjs (décisions 78 f et 86 j : une
//       sonde dont un chiffre est cité vit au dépôt, sa fumée ici) joue Premier contact à l'écran — la politique à l'écran
//       du lieu (creerPolitiqueEcran('contact'), gestes bruités) et le joueur naïf qui mord Azur là où l'écran l'y invite
//       (tools/automates/naif-contact-ecran.mjs, qui ne lit que la vue observée) — et rend, par partie, si un cœur d'Azur
//       passe à la merci du joueur, au tic, par quelle voie (pression ou siège), le plus long compte de pas, l'issue ;
// Mutations qui doivent faire échouer ces essais : la sonde qui lit la merci d'un autre attaquant ; le tic de la merci
// pris à sa fin (fin au lieu de fin − 180) ; le naïf qui importe la logique ; le naïf qui ne mord jamais.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const RACINE = new URL('..', import.meta.url).pathname;
const source = f => readFileSync(new URL(f, import.meta.url), 'utf8');

// (a) la fumée de la sonde : graine 1, la politique à l'écran et le naïf « étiquette » ; une ligne par partie, puis un
// résumé par joueur.
test('V1 (a) : fumée de tools/sondes/merci-contact-v1.mjs — Premier contact joué à l\'écran, la merci d\'Azur relevée (tic, voie, compte), l\'issue', () => {
  const sortie = execFileSync(process.execPath, [RACINE + 'tools/sondes/merci-contact-v1.mjs', '--graines', '1-1', '--joueurs', 'ecran,naif', '--json'], { encoding: 'utf8' });
  const lignes = sortie.trim().split('\n').map(l => JSON.parse(l));
  const parties = lignes.filter(l => !l.resume), resumes = lignes.filter(l => l.resume);
  assert.equal(parties.length, 2, sortie);
  assert.equal(resumes.length, 2, sortie);
  const ecran = parties.find(l => l.joueur === 'ecran'), naif = parties.find(l => l.joueur === 'naif');
  assert.ok(ecran && naif, sortie);
  for (const p of parties) {
    assert.equal(p.graine, 1);
    for (const cle of ['merci', 'ticMerci', 'voie', 'compteMax', 'ticBreche', 'issue', 'cellulesAzur', 'picAzur', 'soumises']) assert.ok(cle in p, `${p.joueur} : ${cle}`);
    assert.ok(['gagne', 'perdu'].includes(p.issue.etat), JSON.stringify(p.issue));
    assert.ok(Number.isInteger(p.compteMax) && p.compteMax >= 0 && p.compteMax <= 6, `${p.joueur} : compteMax ${p.compteMax}`);
    if (p.merci) {
      assert.equal(p.compteMax, 6, `${p.joueur} : à merci, le compte a atteint 6`);
      assert.ok(Number.isInteger(p.ticMerci) && p.ticMerci >= 0 && p.ticMerci <= p.issue.tic, `${p.joueur} : tic de la merci ${p.ticMerci}`);
      assert.ok(['pression', 'siege'].includes(p.voie), `${p.joueur} : voie ${p.voie}`);
    } else {
      assert.equal(p.ticMerci, null); assert.equal(p.voie, null);
    }
  }
  // la politique à l'écran, graine 1 : Azur à merci, traitée, le lieu gagné après la merci (mesuré avant le lot : gagné au tic 2 580)
  assert.equal(ecran.merci, true, JSON.stringify(ecran));
  assert.equal(ecran.issue.etat, 'gagne');
  assert.equal(ecran.soumises.traiter, 1);
  assert.ok(ecran.ticMerci < ecran.issue.tic && ecran.issue.tic - ecran.ticMerci <= 180, `merci ${ecran.ticMerci}, victoire ${ecran.issue.tic}`);
  // le naïf mord Azur (au moins une Morsure jouée par ses gestes)
  assert.ok((naif.soumises.mordre ?? 0) >= 1, JSON.stringify(naif.soumises));
  for (const r of resumes) {
    assert.equal(r.parties, 1);
    assert.ok(Number.isInteger(r.mercis) && r.mercis <= r.parties && Number.isInteger(r.gagnees), JSON.stringify(r));
    assert.equal(r.mercis, parties.filter(p => p.joueur === r.joueur && p.merci).length);
  }
});

// (a) le naïf ne lit que l'écran : son module n'importe que l'interface (src/interface/), jamais la logique ni le jeu.
test('V1 (a) : le joueur naïf de Premier contact (tools/automates/naif-contact-ecran.mjs) n\'importe que src/interface/', () => {
  const f = 'tools/automates/naif-contact-ecran.mjs';
  assert.ok(existsSync(RACINE + f), `${f} manque`);
  const imports = [...source('../' + f).matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map(m => m[1]);
  assert.ok(imports.length >= 1);
  for (const i of imports) assert.match(i, /^\.\.\/\.\.\/src\/interface\//, `import ${i}`);
});
