// PLASMODE v2 — les mutations du lot T2b-26, « [Appel ici] fait ce qu'aurait fait le doigt sur le sol nu, à l'Éveil aussi » (docs/v2/s1/lot-t2b-20.md, § 17 ; décision 271), sur le modèle de mutations-t2b25.mjs.
// P : le bouton suit le sol nu, et n'est grisé que là où il refuse (controle.js, appel-ici.js). E : l'Éveil (controle.js, hud.js, ecran-j2.js). L : la règle relue une fois par seconde. D : ta colonie, à l'aimant. M : les mots.
// Relevé : docs/v2/s1/releves/t2b26-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b26.mjs <copie> [--json] [--seules=P1,E2…]
//         node tools/sondes/mutations-t2b26.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const AI = 'src/interface/appel-ici.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', EJ = 'src/interface/ecran-j2.js', RE = 'src/interface/textes/ressenti.js', nu = ['tests/appel-ici-t2b26.test.mjs'], regles = ['tests/regles-t2b27.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // P : comme le sol nu
  ['P1', 'sans Appel libre, le bouton est grisé, comme avant', CT, 'return sort === null && !appelsQuiRestent() ? SANS_APPEL : null;', 'return sort === null ? SANS_APPEL : null;', nu],
  ['P2', 'tous tes Appels en train de partir, il ne l\'est pas', CT, 'return sort === null && !appelsQuiRestent() ? SANS_APPEL : null;', 'return null;', nu],
  ['P3', 'la règle n\'est pas lue', CT, 'lu.non = juger(commandeAppel(auCoeur(c)), null) ?? null;', 'lu.non = null;', nu],
  ['P4', 'sans Appel libre, un refus de la règle ne grise plus', CT, "if (lu.non !== null && (sort === 'part' || lu.non.raison !== RAISONS.aucunJeton)) return lu.non;", "if (lu.non !== null && sort === 'part') return lu.non;", nu],
  ['P5', 'le « aucun Appel » de la règle grise', CT, "if (lu.non !== null && (sort === 'part' || lu.non.raison !== RAISONS.aucunJeton)) return lu.non;", 'if (lu.non !== null) return lu.non;', nu],
  ['P6', '[Appel au flocon] ne voit pas l\'épingle qui l\'appelle déjà', CT, "(nom === 'appelFlocon' ? lireAppel(c) :", '(false ? lireAppel(c) :', nu],
  ['P7', 'refusé par la règle, il ne dit rien', CT, 'if (non.cle === undefined) return refuserIci(COMMANDES.appeler, non.raison, non.detail); dire(non.cle); return false;', 'if (non.cle !== undefined) dire(non.cle); return false;', nu],
  ['P8', 'tous tes Appels en train de partir, le presser ne dit rien', CT, 'dire(non.cle); return false; }', 'return false; }', nu],
  ['P9', 'la fiche dit le refus de la règle, pas les mots du sol nu', AI, 'non.cle !== undefined ? texteGeste(non) : texteRefus(COMMANDES.appeler, non.raison, non.detail)', 'texteRefus(COMMANDES.appeler, non.raison ?? 4, non.detail)', nu],
  // E : l'Éveil
  ['E1', 'à l\'Éveil, le sol n\'est pas gardé', CT, "doigtSol !== null && (!j2 || ouverte('appel'));", "doigtSol !== null && j2 && ouverte('appel');", nu],
  ['E2', 'à l\'Éveil, le bouton ne répond pas', CT, "if (!j2 && (nom === 'appel' || nom === 'appelFlocon')) return appelerDeFiche(nom);", '', nu],
  ['E3', 'à l\'Éveil, [Appel au flocon] ne répond pas', CT, "if (!j2 && (nom === 'appel' || nom === 'appelFlocon')) return appelerDeFiche(nom);", "if (!j2 && nom === 'appel') return appelerDeFiche(nom);", nu],
  ['E4', 'à l\'Éveil, la fiche ne porte pas le bouton', HU, 'return options === null ? m : avecAppelIci(vue, feuille, m, options); };', 'return m; };', nu],
  ['E5', 'à l\'image gardée, la fiche de l\'Éveil ne suit pas', HU, 'm.feuille = garder && e.feuille?.sol?.premier !== true ? feuilleGardee(', 'm.feuille = garder ? feuilleGardee(', nu],
  ['E6', 'à l\'Éveil, l\'écran n\'apprend pas le refus', HU, 'feuilleDe(vue, e.feuille, { gain, refusIci: e.refusIci ?? null });', 'feuilleDe(vue, e.feuille, { gain, refusIci: null });', nu],
  ['E7', 'à l\'Éveil, à côté d\'une épingle, [Lever] s\'en va', AI, 'autres = m.decisions ?? (m.decision ? [m.decision] : []);', 'autres = m.decisions ?? [];', nu],
  ['E8', 'à l\'Éveil, [Lever] se montre deux fois', EJ, 'if (decisionJ1 && (m.boutons || m.feuille?.decisions !== undefined)) montrer(decisionJ1, false);', 'if (decisionJ1 && m.boutons) montrer(decisionJ1, false);', nu],
  // L : la relecture
  ['L1', 'la règle est relue à chaque image', CT, 'if (cle !== lu.cle) { lu.cle = cle; lu.non = juger(', 'if (true) { lu.cle = cle; lu.non = juger(', nu],
  ['L2', 'la règle n\'est lue qu\'une fois', CT, 'const cle = `${Math.floor(vue.tic / 10)} ${partis.length}', 'const cle = `${partis.length}', nu],
  ['L3', 'un Appel de plus ou de moins ne la relit pas', CT, '${partis.length} ${libres()} ${c.x} ${c.y} ${c.typeAppel}', '${partis.length} ${c.x} ${c.y} ${c.typeAppel}', nu],
  // D : ta colonie, à l'aimant de la fiche d'une autre chose
  ['D1', 'près de ton cœur, l\'Appel vise ta colonie, et se refuse', AI, "f.genre === 'gisement' || ouvreSaColonie(vue, w, echelle, cible, aimant) ?", "f.genre === 'gisement' ?", regles],
  ['D2', 'il part du doigt même là où le sol nu viserait la colonie', AI, ".candidats.some(q => q.genre === 'gisement' && q.rang === r);", '.candidats.length >= 0;', regles],
  ['D3', 'l\'aimant du doigt est oublié', CT, 'solTouche.cible, doigtSol.aimant);', 'solTouche.cible);', regles],
  // M : les mots
  ['M1', 'tous tes Appels partis, on te dit de mordre', RE, "sansJeton: 'Aucun Appel libre : attends qu\\'un Appel se libère.',", "sansJeton: 'Aucun Appel libre : attends qu\\'un Appel se libère, puis mords.',", nu],
  ['M2', 'une Morsure sans Appel ni épingle a les mots de l\'Appel', CT, "if (epingleVoisine(0, 1) === 0) { dire('sansMorsure'); return; }", "if (epingleVoisine(0, 1) === 0) { dire('sansJeton'); return; }", ['tests/gestes-s2c3.test.mjs']],
];

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const opts = { json: false, verifier: false, seules: null };
let ok = pos.length === 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') opts.json = true;
  else if (a === '--verifier') opts.verifier = true;
  else if (/^--seules=[\w,]+$/.test(a)) opts.seules = a.slice(9).split(',');
  else ok = false;
}
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b26.mjs <copie> [--json] [--seules=S1,S2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b26 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);
