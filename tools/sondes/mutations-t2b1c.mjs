// PLASMODE v2 — les mutations du lot T2b-1c (décision 199 b du cahier du J3, § 0.81 ; docs/v2/s1/lot-t2b-1c.md), sur le modèle de mutations-t2b1a.mjs.
// R : la règle, le passage d'un Appel et ce qu'il coûte d'en sortir ; G : quand il se garde, quand il se refait ; S : la donnée, la sauvegarde et la trame ; E : ce que l'écran en dit ;
// U : une grande part séparée après une petite rupture tue (190 e). Relevé : docs/v2/s1/releves/t2b1c-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b1c.mjs <copie> [--json] [--seules=R1,E2,…]
//         node tools/sondes/mutations-t2b1c.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const PS = 'src/logique/passage.js', IN = 'src/logique/intention.js', RO = 'src/logique/route.js', CH = 'src/logique/lieux/charger.js', TR = 'src/logique/trame.js', PA = 'src/jeu/partie.js';
const AP = 'src/interface/passage-appel.js', RE = 'src/interface/ressenti.js', TE = 'src/interface/textes/ressenti.js', LC = 'src/logique/lieux/contact.json';
const droit = ['tests/droit-199.test.mjs'], neuf = ['tests/neuf-190.test.mjs'], garde = ['tests/sauvegarde-j2.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // R : le passage, et ce qu'il coûte d'en sortir
  ['R1', 'hors du passage, une case coûte autant', PS, 'HORS_PASSAGE = 2,', 'HORS_PASSAGE = 1,', droit],
  ['R2', 'hors du passage, une case coûte quatre fois plus', PS, 'HORS_PASSAGE = 2,', 'HORS_PASSAGE = 4,', droit],
  ['R3', 'le bras reste étroit jusqu\'à l\'épingle', PS, 'ARRIVEE = 4;', 'ARRIVEE = 0;', droit],
  ['R4', 'il s\'étale dès huit cases', PS, 'ARRIVEE = 4;', 'ARRIVEE = 8;', droit],
  ['R5', 'dans le passage, le sol n\'a plus de grain', PS, '=== 1 ? f : HORS_PASSAGE * f;', '=== 1 ? 1 : HORS_PASSAGE * f;', droit],
  ['R6', 'le passage passe à travers une rivale vue', PS, '(corps === 1 && p !== 0 && p !== id && revele[i] === 1)', 'false', droit],
  ['R7', 'il contourne celle que l\'ombre cache', PS, ' && revele[i] === 1) ? 1 : 0;', ') ? 1 : 0;', droit],
  ['R8', 'tout fermé, il n\'y en a pas', PS, 'for (let corps = 1; corps >= 0 && s < 0; corps--) {', 'for (let corps = 1; corps >= 1 && s < 0; corps--) {', droit],
  ['R9', 'il n\'est pas tendu', PS, 'while (q > k + 1 && !droite(F, L, C[k], C[q], W.ligne)) q--;', 'q = k + 1;', droit],
  ['R10', 'tendu, il passe le coin d\'un mur', PS, 'ferme |= F[j] | F[i - x + u] | F[j - u + x];', 'ferme |= F[j];', droit],
  ['R11', 'il part d\'une cellule quelconque du corps', PS, 'if (s < 0 || d < de[s] || (d === de[s]', 'if (s < 0 || d > de[s] || (d === de[s]', droit],
  ['R12', 'son chemin coupe le coin d\'un mur', PS, "|| (F[i + pasX[v]] | F[i + pasY[v]]) !== 0) v++;", ') v++;', droit],
  ['R13', 'la case de l\'épingle est fermée par la rivale qui s\'y tient', PS, 'F[cible[0]] = mur[cible[0]];', '', droit],
  ['R14', 'une Route ne suit pas son chemin de près', IN, 'appelDroit(monde) ? facteursHorsPassage : null', 'null', droit],
  ['R15', 'le champ d\'un Appel ne lit pas son passage', IN, 'const facteur = n > 0 ? facteursHorsPassage(monde, E.cellules, base, n) :', 'const facteur = n < 0 ? facteursHorsPassage(monde, E.cellules, base, n) :', droit],
  // G : quand il se garde, quand il se refait
  ['G1', 'une rivale s\'y met, il reste', IN, '=== DU_CORPS || passer(monde, org, t) === 0) continue;', '>= DU_CORPS || passer(monde, org, t) === 0) continue;', droit],
  ['G2', 'le corps l\'a quitté, il reste', IN, '=== DU_CORPS || passer(monde, org, t) === 0) continue;', '% 2 === 0 || passer(monde, org, t) === 0) continue;', droit],
  ['G3', 'il se refait à chaque seconde', IN, '=== DU_CORPS || passer(monde, org, t) === 0) continue;', '=== -1 || passer(monde, org, t) === 0) continue;', droit],
  ['G4', 'refait, son record reste celui d\'avant', IN, 'reprendre(E.dmin, caseDe(E, t, L), org.meilleureDist, r);\n  }\n}\n/** Une sauvegarde', '}\n}\n/** Une sauvegarde', droit],
  ['G5', 'l\'épingle suit l\'odeur, son passage reste', IN, 't.type = TYPE_GISEMENT;\n  noterBornes(travailEpingles(monde, org.id), org.P);\n  passer(monde, org, t);', 't.type = TYPE_GISEMENT;\n  noterBornes(travailEpingles(monde, org.id), org.P);', droit],
  ['G6', 'une rivale dans l\'ombre le refait', PS, '((p !== 0) & (p !== id) & revele[c])', '((p !== 0) & (p !== id))', droit],
  ['G7', 'le bout du bras n\'est pas retenu', IN, 'if (liste[r].passage !== undefined) liste[r].tete = E.tete[s];', '', droit],
  // S : la donnée, la sauvegarde, la trame
  ['S1', 'une donnée qui n\'est ni 0 ni 1 passe', CH, 'if (d.appelDroit !== 0 && d.appelDroit !== 1) throw', 'if (false) throw', droit],
  ['S2', 'elle passe sans le service relatif', CH, "if (d.service !== 'relatif') throw new RangeError('lieu : appelDroit", "if (false) throw new RangeError('lieu : appelDroit", droit],
  ['S3', 'Premier contact ne l\'a pas', LC, '"appelDroit": 1,', '"appelDroit": 0,', droit],
  ['S4', 'une sauvegarde d\'avant garde son ancienne règle', PA, 'if (source.appelDroit === 1) prendreAppelDroit(b.monde);', '', droit],
  ['S5', 'une partie d\'avant S1 prend la règle', IN, '|| !serviceRelatif(monde)) return;', ') return;', garde],
  ['S6', 'au chargement, le record de ses Appels reste celui d\'avant', IN, 'if (aUnChamp(monde, liste[r])) { const E = travailEpingles(monde, org.id); reprendre(', 'if (false) { const E = travailEpingles(monde, org.id); reprendre(', droit],
  ['S7', 'la trame ne porte pas les passages', TR, 'ecrirePassages(monde, org, v.passages);', '', droit],
  ['S8', 'la trame n\'en porte que le bras', TR, 'for (let c = 0; c < S.length; c++) t[b + PS_PREMIER + c] = S[c];', '', droit],
  // E : ce que l'écran en dit
  ['E1', 'le trait part de la cellule la plus proche à vol d\'oiseau', RE, 'p = suit ? { x: tete.x, y: tete.y } : plusProche(vue, x, y);', 'p = plusProche(vue, x, y);', droit],
  ['E2', 'le trait reste droit par-dessus un mur', AP, 'return loin > ECART_TRAIT * ECART_TRAIT ?', 'return loin > 1e9 ?', droit],
  ['E3', 'il tourne pour un écart d\'une case', AP, 'ECART_TRAIT = 2;', 'ECART_TRAIT = 0;', droit],
  ['E4', 'il repasse par le début du passage', AP, 'T.subarray(b + 2 * (k + 1), f)', 'T.subarray(b, f)', droit],
  ['E5', 'la toile ne trace pas le détour', RE, 'if (D) for (let q = 0; q < D.length; q += 2) ctx.lineTo(D[q], D[q + 1]);', '', droit],
  ['E6', 'changer de bras ne se dit pas', RE, "annonces.push({ cle: 'autreBras', texte: LIGNE_AUTRE_BRAS });", ';', droit],
  ['E7', 'il se dit à chaque fois', AP, 'if (oui) dits.add(numero);', '', droit],
  ['E8', 'un bras coupé qui recule se dit un autre bras', AP, '(s.n >= 2 && PRES[0] > PRES_PASSAGE * PRES_PASSAGE)', '(s.n >= 2 && PRES[0] >= 0)', droit],
  ['E9', 'une pousse de deux cases se dit un autre bras', AP, 'SAUT_BRAS = 8,', 'SAUT_BRAS = 2,', droit],
  ['E10', 'la phrase dit le contraire', TE, 'il est plus près', 'il est plus loin', droit],
  // U : une grande part séparée après une petite rupture tue
  ['U1', 'une rupture tue cache la part séparée', RE, 'if (morceauRompu(vue, a2) < ROMPU_MIN) tues.push({ c: a2, cause: a3, t });', 'if (morceauRompu(vue, a2) < ROMPU_MIN) ticRupture = t;', neuf],
  ['U2', 'une petite part séparée se dit après une rupture tue', RE, 'if (n < ROMPU_MIN) return;', '', neuf],
  ['U3', 'elle ne dit pas la rupture qui la tenait', RE, 'if (o !== undefined) { rompu(vue, o.c, o.cause); return; }', '', neuf],
  ['U4', 'une rupture tue compte sans fin', RE, 'while (tues.length > 0 && t - tues[0].t > APPARIEMENT) tues.shift();', '', neuf],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b1c.mjs <copie> [--json] [--seules=R1,E2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b1c : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
