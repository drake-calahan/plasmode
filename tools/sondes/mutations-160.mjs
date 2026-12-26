// PLASMODE v2 — les mutations de la décision 160 : un ordre donné n'est jamais perdu (controle.js, textes/ressenti.js, hud.js ;
// docs/v2/s1/lot-160.md), sur le modèle de mutations-159.mjs.
//
// Usage : node tools/sondes/mutations-160.mjs <copie> [--json] [--seules=J1,L2,…]
//         node tools/sondes/mutations-160.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CT = 'src/interface/controle.js', OR = 'src/interface/ordres.js', RS = 'src/interface/textes/ressenti.js', HU = 'src/interface/hud.js', EJ = 'src/interface/ecran-j2.js', EV = 'src/interface/textes/eveil.js', FI = 'src/interface/textes/fins.js';
const ordres = ['tests/ordres-155.test.mjs'], lame = ['tests/ordres-155.test.mjs', 'tests/textes-157.test.mjs'], feuille = ['tests/ordres-155.test.mjs', 'tests/controle.test.mjs'], attente = ['tests/ecran-s1f.test.mjs'], bande = ['tests/ecran-j2.test.mjs'];
const victoire = ['tests/fin-contact-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['J1', 'une Poussée en route ne prend aucun jeton au compte de l\'écran (forme d\'avant)', OR, " || c.type === 'pousser' || (c.type", " || (c.type", ordres],
  ['J2', 'une Morsure en route non plus', OR, "c.type === 'appeler' || c.type === 'mordre' ||", "c.type === 'appeler' ||", ordres],
  ['J3', 'une coupe chez Azur en route non plus', OR, " || (c.type === 'couper' && c.cible > 0 && c.cible !== JOUEUR);", ';', ordres],
  ['J4', 'une coupe de son corps en prend un', OR, "(c.type === 'couper' && c.cible > 0 && c.cible !== JOUEUR)", "c.type === 'couper'", ordres],
  ['J5', 'le jeton d\'une Poussée ne revient pas : l\'Appel ouvre la question', CT, "if (c.type === 'pousser') rendus++;", '', ordres],
  ['J6', 'celui d\'une Morsure ou d\'une coupe revient aussi', CT, "if (c.type === 'pousser') rendus++;", "if (c.type !== 'appeler') rendus++;", ordres],
  ['J7', 'la trame suivante ne remet pas le compte à elle', CT, 'ticVu = v.tic; enVol = 0; rendus = 0;', 'ticVu = v.tic;', ordres],
  ['J8', 'une Poussée est offerte sur un jeton déjà parti', CT, 'raison = auCompte(refusPoussee(vue, feuille.numero, seuilPoussee), c);', 'raison = refusPoussee(vue, feuille.numero, seuilPoussee);', ordres],
  ['J9', 'une Lame chez Azur aussi', CT, 'raison = c === null ? RAISONS.invalide : auCompte(refusCoupe(vue, c), c);', 'raison = c === null ? RAISONS.invalide : refusCoupe(vue, c);', ordres],
  ['L1', 'l\'aperçu refusé laisse la Lame rangée', CT, 'refuserIci(A[AA_CODE], A[AA_RAISON]); rearmer(A[AA_CODE], A[AA_RAISON]);', 'refuserIci(A[AA_CODE], A[AA_RAISON]);', lame],
  ['L2', 'la règle qui refuse laisse la Lame rangée', CT, '        rearmer(a1, raison);\n', '', lame],
  ['L3', 'tout refus d\'une coupe arme la Lame', CT, 'tracee && malPlacee(raison) && feuille', 'tracee && feuille', lame],
  ['L4', 'un [Trancher] refusé l\'arme aussi', CT, 'tracee = false; lancer(segmentCoupe(px, py, n[0], n[1], 0));', 'tracee = true; lancer(segmentCoupe(px, py, n[0], n[1], 0));', lame],
  ['L5', 'la ligne dit la Lame armée sans lire son état', HU, 'texteCoupeRefusee(e.refus.raison, e.lame, ', 'texteCoupeRefusee(e.refus.raison, true, ', lame],
  ['L6', 'la ligne ne dit plus qu\'elle est armée', RS, "return armee ? `${t}${/[.!]$/.test(t) ? '' : '.'} ${LAME_ARMEE}` : t; };", 'return t; };', lame],
  ['F1', '[Lever] laisse la feuille ouverte', CT, 'ouverte et vide, elle prenait le toucher suivant pour se fermer\n        feuille = null;', 'ouverte et vide, elle prenait le toucher suivant pour se fermer', feuille],
  ['P1', 'une épingle remplacée laisse dire « Aucun Appel »', HU, 'if (vue.jetons[JE_PREMIER + j * JE_LARGEUR + JE_X] >= 0) return 0;', ';', attente],
  ['P2', 'son décompte dit un jeton qui se libère', HU, 'if (vue.jetons[b + JE_FIN] === fin && vue.jetons[b + JE_X] >= 0) return true;', '', attente],
  ['P3', 'tout jeton verrouillé se lit comme un Appel qui se pose', HU, 'vue.jetons[b + JE_FIN] === fin && vue.jetons[b + JE_X] >= 0', 'vue.jetons[b + JE_FIN] === fin', attente],
  ['P4', 'un Appel qui attend ailleurs prend le décompte du premier jeton', HU, 'vue.jetons[b + JE_FIN] === fin && vue.jetons[b + JE_X] >= 0', 'vue.jetons[b + JE_X] >= 0', attente],
  ['G1', 'la barre de Premier contact suit encore l\'avancement de la logique', HU, 'p.progres = vu ? Math.max(0, Math.min(1000, Math.round(1000 * V[VO_PRESSION] / pas))) | 0 : 0;', '', attente],
  ['B1', '[Confirmer] est centré avec son texte (forme d\'avant)', EJ, 'align-content:center;justify-content:flex-end;background', 'align-content:center;justify-content:center;background', bande],
  ['B2', 'le texte de l\'aperçu ne prend que sa largeur', EJ, 'flex:1 1 0;min-width:0;text-align:right;white-space:pre-line', 'min-width:0;text-align:right;white-space:pre-line', bande],
  ['I1', 'la carte d\'un flocon ne voit pas Azur dessus (forme d\'avant)', HU, 'f.org = autreSur(vue, g);', 'f.org = 0;', attente],
  ['I2', 'le disque d\'un flocon est un carré', HU, ' || (x - gx) * (x - gx) + (y - gy) * (y - gy) > r * r', '', attente],
  ['I3', 'la carte gardée ne nomme pas la rivale', HU, 'f.org > 0 ? soucheDe(vue, f.org) | 0 : 0', '0', attente],
  ['I4', 'une distance qui n\'existe pas s\'écrit (forme d\'avant)', EV, "if (!Number.isFinite(d)) return", "if (d === null) return", attente],
  ['I5', 'un flocon tenu à deux ne dit qu\'Azur', EV, "${tenu ? 'toi et ' : ''}", '', attente],
  ['V1', 'la carte de victoire ne dit pas pourquoi (forme d\'avant)', FI, '(voieContact(choix, azur) ?? CHOIX_AZUR[choix])', 'CHOIX_AZUR[choix]', victoire],
  ['V2', 'elle dit l\'autre voie', FI, '${azur.siege || azur.melee ? `Azur est restée', '${!azur.siege || azur.melee ? `Azur est restée', victoire],
  ['V3', 'elle invente une voie que l\'écran n\'a pas vue', FI, ' && azur.serie >= azur.pas && CHOIX_FAIT', ' && CHOIX_FAIT', victoire],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-160.mjs <copie> [--json] [--seules=J1,L2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-160 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
