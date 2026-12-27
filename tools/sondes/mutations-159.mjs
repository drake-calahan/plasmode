// PLASMODE v2 — les mutations de la décision 159 : la parade d'un Dévorer annoncé (159 c, traiter.js, ressenti.js) et la carte de défaite
// de Premier contact (159 b, vue-ecran.js, fins.js, ecran-j2.js ; docs/v2/s1/lot-159.md), sur le modèle de mutations-157.mjs. Celles de
// 159 (a), la page qui se recharge sur la version publiée, sont dans tests/mise-a-jour.test.mjs (le service worker y tourne pour de vrai).
//
// Usage : node tools/sondes/mutations-159.mjs <copie> [--json] [--seules=C1,B2,…]
//         node tools/sondes/mutations-159.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const TR = 'src/logique/traiter.js', RS = 'src/interface/ressenti.js', A2 = 'src/interface/textes/acte2.js', VE = 'src/interface/vue-ecran.js', FI = 'src/interface/textes/fins.js', EJ = 'src/interface/ecran-j2.js';
const parade = ['tests/parade-s1.test.mjs'], alerte = ['tests/ressenti-s1.test.mjs'], carte = ['tests/fin-contact-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['C1', 'la merci d\'une rivale court 180 tics quoi que fasse le joueur (règle d\'avant)', TR, 'if (presse === 0 && O[q].joueur && !O[o].joueur) degager', 'if (false) degager', parade],
  ['C2', 'la merci entre rivales tombe aussi sans pression', TR, 'presse === 0 && O[q].joueur && !O[o].joueur', 'presse === 0 && !O[o].joueur', parade],
  ['C3', 'le cœur pressé est dégagé quand même', TR, 'if (presse === 0 && O[q].joueur && !O[o].joueur) degager', 'if (O[q].joueur && !O[o].joueur) degager', parade],
  ['C4', 'le sort annoncé reste après la merci tombée', TR, 's.genre !== GENRES_INTENTION.sort || s.cible !== l.org', 'true', parade],
  ['C5', 'une Morsure annoncée tombe avec le sort', TR, 's.genre !== GENRES_INTENTION.sort || s.cible !== l.org', 's.cible !== l.org', parade],
  ['C6', 'la merci tombe sans que la trame le dise', TR, "publier(monde, 'merciLeve', { coeur: l.coeur, org: l.org, attaquant: l.attaquant });\n  liberer(l);", 'liberer(l);', parade],
  ['C7', 'la ligne de la merci tombée n\'est pas rendue', TR, "attaquant: l.attaquant });\n  liberer(l);", 'attaquant: l.attaquant });', parade],
  ['E1', 'l\'alerte reste après la merci tombée', RS, 'else if (type === EVENEMENTS.merciLeve && a2 === JOUEUR) leverSorts(vue);', '', alerte],
  ['E2', 'la merci d\'une rivale qui se lève efface l\'alerte du joueur', RS, 'EVENEMENTS.merciLeve && a2 === JOUEUR', 'EVENEMENTS.merciLeve', alerte],
  ['E3', 'une autre alerte, encore annoncée, tombe avec elle', RS, 'if (sansSorts(annonce))', 'if (sansSorts(() => false))', alerte],
  ['E4', 'le carnet ne dit pas que le cœur est dégagé', RS, 'if (sansSorts(annonce)) annonces.push', 'if (sansSorts(annonce) && false) annonces.push', alerte],
  ['E5', 'l\'alerte conseille la Morsure, qui ne dégage rien', A2, 'Dégage-le : tranche à la Lame ce qui le presse.', 'Dégage-le : Poussée vers lui, Morsure sur elle.', alerte],
  ['E6', 'l\'alerte d\'une rivale morte reste', RS, 'sansSorts(o => o.org !== a1);', ';', alerte],
  ['E7', 'la mort d\'une rivale efface l\'alerte d\'une autre', RS, 'sansSorts(o => o.org !== a1);', 'sansSorts(() => false);', alerte],
  ['B1', 'dévoré, la carte dit « Plus de cellule »', EJ, 'const titre = devore ? COEUR_DEVORE', 'const titre = false ? COEUR_DEVORE', carte],
  ['B2', 'dévoré, la ligne de cause est celle d\'avant', FI, 'return azur.devore ?', 'return false ?', carte],
  ['B3', 'le suivi ne lit pas qui a dévoré le joueur', VE, 'a1 === JOUEUR && V[b + EV_A2] === s.org) s.devore', 'a1 === JOUEUR) s.devore', carte],
  ['B4', 'la carte garde la dernière suite, pas la plus longue', VE, 'if (k > s.serie) {', 'if (k > 0) {', carte],
  ['B5', 'la pression et le siège ne se distinguent pas', VE, 's.siege = s.faims === k;', 's.siege = true;', carte],
  ['B6', 'une merci perdue n\'est pas dite', VE, "if (s.pas > 0 && k >= s.pas) s.merci = 'tenue';", '', carte],
  ['B7', 'son cœur mort se dit comme un temps passé', VE, "a1 < 0 ? 'coeurMort' : 'passee'", "'passee'", carte],
  ['B8', 'la merci d\'Azur sur le joueur, levée, compte pour la sienne', VE, 'V[b + EV_A2] === s.org && s.merci !== null', 's.merci !== null || a1 >= 0', carte],
  ['B9', 'le nombre de secondes est écrit en dur', FI, 'il en faut ${azur.pas}${azur.siege', 'il en faut 6${azur.siege', carte],
  ['B10', 'jamais privée, la carte garde la ligne d\'avant', FI, 'return [azur.serie === 0 ? repas(azur.flocons ?? 0) : tropPeu(azur)];', 'return azur.serie === 0 ? null : [tropPeu(azur)];', carte],
  ['B11', '« Pour gagner » se lit avant la cause', EJ, 'for (const b of mo.blocs) ligne(b.genre, b.texte);', 'for (const b of [...mo.blocs].reverse()) ligne(b.genre, b.texte);', carte],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-159.mjs <copie> [--json] [--seules=C1,B2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-159 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
