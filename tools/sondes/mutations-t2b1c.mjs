// PLASMODE v2 — les mutations du lot T2b-1c (décision 199 b du cahier du J3, § 0.81 ; docs/v2/s1/lot-t2b-1c.md), sur le modèle de mutations-t2b1a.mjs.
// R : la règle, le passage d'un Appel et ce qu'il coûte d'en sortir ; G : quand il se garde, quand il se refait ; S : la donnée, la sauvegarde et la trame ; E : ce que l'écran en dit ;
// U : une grande part séparée après une petite rupture tue (190 e) ; P : la troisième réunion (§ 0.87), le bras qui sert et celui qui se rétracte ; A : l'aperçu d'un Appel (205 c). Relevé : docs/v2/s1/releves/t2b1c-mutations.jsonl.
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
const BL = 'src/logique/branche.js', BI = 'src/interface/branche.js', CO = 'src/interface/controle.js', LE = 'src/interface/lentilles.js', OR = 'src/interface/ordres.js', TO = 'src/interface/trace-ordres.js', JP = 'src/jeu/principal.js';
const OF = 'src/interface/offre.js', restes = ['tests/restes-194.test.mjs'];
const reunion = ['tests/reunion-t2b1c.test.mjs'], vu = ['tests/apercu-205.test.mjs'];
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
  ['U1', 'une rupture tue cache la part séparée', RE, 'if (morceauRompu(vue, a2) < ROMPU_MIN && !organePerdu(vue, a2)) tues.push({ c: a2, cause: a3, t });', 'if (morceauRompu(vue, a2) < ROMPU_MIN) ticRupture = t;', neuf],   // (motif refondu, décision 211-6)
  ['U2', 'une petite part séparée se dit après une rupture tue', RE, 'if (n < ROMPU_MIN) return;', '', neuf],
  ['U3', 'elle ne dit pas la rupture qui la tenait', RE, 'if (o !== undefined) { rompu(vue, o.c, o.cause); return; }', '', neuf],
  ['U4', 'une rupture tue compte sans fin', RE, 'while (tues.length > 0 && t - tues[0].t > APPARIEMENT) tues.shift();', '', neuf],
  // P : la troisième réunion
  ['P1', 'le bras qui sert un Appel « ne mène à rien », dans la règle', BL, 'if (t.passage !== undefined && t.tete >= 0 && proprio[t.tete] === org.id && pas[t.tete] >= 0) utile[t.tete] = 1;', '', reunion],
  ['P2', 'et à l\'écran', BI, 'if (teteAppel(vue, r, TETE) && pas[TETE.y * W + TETE.x] >= 0) utile[TETE.y * W + TETE.x] = 1;', '', reunion],
  ['P3', 'un passage part d\'un bras qui se rétracte', PS, ' || rendue[i] !== 0 || d >= LOIN', ' || d >= LOIN', reunion],
  ['P4', 'un bras qui se rétracte sert une épingle', IN, '(tous | (tDelie[c] < 0)) & (rendue[c] === 0)) { d = e; t = c; }', '(tous | (tDelie[c] < 0))) { d = e; t = c; }', reunion],
  ['P5', 'un passage qui ne tient plus qu\'à lui se garde', PS, '(tous | (tDelie[c] < 0)) & (rendue[c] === 0)) << 1', '(tous | (tDelie[c] < 0))) << 1', reunion],
  ['P6', 'un Appel qui prend peu « ralentit » les autres', OF, '&& vue.ordres[l / EP_LARGEUR * OR_LARGEUR + OR_SERVIE] < BRAS_AVANCE) return 0;', '&& false) return 0;', restes],
  ['P7', 'posé à l\'instant, aucun pouls ne l\'a servi, il ne prévient plus', OF, 'vue.tic - vue.epingles[l + EP_T0] >= POULS && ', '', restes],
  ['P8', 'la Poussée refusée devant Azur dit encore que le passage est fermé', TE, 'mot: souche => `son chemin bute sur ${', 'mot: souche => `le passage est barré par ${', reunion],
  ['P9', 'Azur n\'y a plus son nom', TE, '${mot ? mot(quoi?.souche ?? 0) :', '${mot ? mot(0) :', reunion],
  // A : l'aperçu
  ['A1', 'l\'aperçu passe à travers une autre qu\'on voit', AP, 'let autre = JOUEUR;', 'let autre = PROPRIO_MUR - 1;', vu],
  ['A2', 'tout fermé, il ne montre rien', AP, 'if (s < 0) { autre = PROPRIO_MUR - 1; s = chercherDepart(vue, t, boite, c, autre, 0); }', '', vu],
  ['A3', 'il part d\'une cellule d\'où aucun Appel ne part', AP, '(toutes === 1 || (porteeLame[i] & PL_SANS_APPEL) === 0)', 'true', vu],
  ['A4', 'à égalité, il part de l\'autre cellule', AP, '(q === vol && i < s)', '(q === vol && i > s)', vu],
  ['A5', 'il part de la plus lointaine à vol d\'oiseau', AP, 'if (s < 0 || q < vol ||', 'if (s < 0 || q > vol ||', vu],
  ['A6', 'son chemin coupe le coin d\'un mur', AP, ' || (v >= 4 && (ferme(proprio, B, autre, c, i + VX[v]) || ferme(proprio, B, autre, c, i + VY[v] * W)))) v++;', ') v++;', vu],
  ['A7', 'il n\'est pas tendu', AP, 'while (q > k + 1 && !droite(proprio, B, W, autre, c, C[k], C[q])) q--;', 'q = k + 1;', vu],
  ['A8', 'tendu, il passe le coin d\'un mur', AP, '|| ferme(proprio, bord, autre, c, i - x0 + x) || ferme(proprio, bord, autre, c, j - x + x0);', ';', vu],
  ['A9', 'la trame ne dit pas le bras qui se rétracte', IN, '((rendue[i] !== 0 ? 1 : 0) | (choisi', '(0 | (choisi', vu],
  ['A10', 'elle ne dit pas le morceau délié', IN, '(choisi & (tDelie[i] >= 0 ? 1 : 0))', '0', vu],
  ['A11', 'elle le dit quand tout l\'est, et que la règle s\'en sert', IN, 'choisi = 1 - compteDelies(monde, org);', 'choisi = 1;', vu],
  ['A12', 'elle le dit aussi où l\'Appel ne va pas droit', IN, 'if (!appelDroit(monde)) return;\n  const { tDelie, rendue }', 'const { tDelie, rendue }', vu],
  ['A13', 'trop loin, il promet quand même', AP, 'HORS_PORTEE = 66;', 'HORS_PORTEE = 1e6;', vu],
  ['A14', 'le détour autour d\'une autre compte dans la portée', AP, 'if (limite && de[chercherDepart(vue, t, boite, c, PROPRIO_MUR - 1, 1)] >= HORS_PORTEE * PAS) return 0;', 'if (de[s] >= HORS_PORTEE * PAS) return 0;', vu],
  ['A15', 'la portée jugée, il oublie l\'autre', AP, '    s = chercherDepart(vue, t, boite, c, autre, 0);', '    autre = PROPRIO_MUR - 1; s = chercherDepart(vue, t, boite, c, autre, 0);', vu],
  ['A16', 'le trait d\'avant le clic passe droit par-dessus un mur', AP, 'return m === null ? [S[0], S[1], S[n - 2]', 'return true ? [S[0], S[1], S[n - 2]', vu],
  ['A17', 'la croix promet un bras de plus au flocon déjà appelé', CO, "r.appel === 'gisement' && (epingleDuFlocon(vue, r.x, r.y) >= 0 || appelEnRoute(r.x, r.y) !== null) ? null :", '', vu],
  ['A18', 'près d\'Azur, il va sous le doigt et non où l\'Appel se posera', CO, 'return d !== null ? appelProche(sx, sy, d) : {', 'return {', vu],
  ['A19', 'sur la part d\'un second cœur, il va sous le doigt et non où l\'Appel la recoudra', CO, 'return q === null ? v : {', 'return true ? v : {', vu],
  ['A20', 'le corps pousse, le trait reste', CO, 'tTic !== vue.tic) direTrait(visee);', 'false) direTrait(visee);', vu],
  ['A21', 'il se recalcule à chaque image', CO, 'if (i === tCellule && vue.tic === tTic) return trait;', '', vu],
  ['A22', 'le ruban reste droit, de la cellule attrapée', LE, 'if (r.n > 0) {', 'if (r.n > 99) {', vu],
  ['A23', 'trop loin, le ruban se dit valable', LE, ' && !(e.visee && e.visee.refus)', '', vu],
  ['A24', 'trop loin, la bulle promet', CO, 'v.mot = loin ? BULLES.tropLoin : ', 'v.mot = ', vu],
  ['A25', 'revenu plus près, il refuse encore', CO, 'v.refus = loin;', 'v.refus ||= loin;', vu],
  ['A26', 'ses coins s\'arrondissent dans le mur', TO, "if (c.genre === 'appel' || c.genre === 'limite') {", 'if (false) {', vu],
  ['A27', 'la toile ne trace rien à la croix ni à l\'ordre armé', TO, 'if (vers !== null) poserTrait(t, camera, vers, v.limite === true);', '', vu],
  ['A28', 'la page ne donne pas la règle du lieu', JP, 'appelDroit: lieu.appelDroit === 1,', 'appelDroit: false,', vu],
  ['A29', 'au glisser, il se trace deux fois', TO, 'v !== null && !etat.ruban ?', 'v !== null ?', vu],
  ['A30', 'où l\'Appel ne va pas droit, il en promet un', CO, 'const droit = appelDroit === true;', 'const droit = true;', vu],
  ['A31', '[Tenir] ne montre pas son passage', OR, "ordre: 'tenir' }, disque, appel: c.typeAppel });", "ordre: 'tenir' }, disque });", vu],
  ['A32', '[D\'abord] vers un nouvel Appel non plus', OR, 'dabord: true, appel: c.typeAppel });', 'dabord: true });', vu],
  ['A33', 'la boîte du corps ne se relit pas', CO, 'vue = v; boiteLue = false; version++;', 'vue = v; version++;', vu],
  ['A34', 'ce qu\'il reste jusqu\'au corps est compté trop long', AP, 'PAS * u + (DIAGONALE - PAS) * v : PAS * v + (DIAGONALE - PAS) * u;', 'PAS * (u + v) : PAS * (u + v);', vu],
  // (la recherche qui couperait le coin d'un mur ne laisse pas la remontée trouver son pas : les essais ne finissent plus. La même ligne se juge donc par ses diagonales)
  ['A35', 'sa recherche ne va pas en diagonale', AP, " || (v >= 4 && (ferme(proprio, bord, autre, c, i + VX[v]) || ferme(proprio, bord, autre, c, i + u)))) continue;", ' || v >= 4) continue;', vu],
  // à la limite de la portée (205 c)
  ['A36', 'à la limite, il promet', AP, 'return limite ? -m : m;', 'return m;', vu],
  ['A37', 'la limite se juge avec le détour autour d\'une autre', AP, 'limite = de[chercherDepart(vue, t, boite, c, PROPRIO_MUR - 1, 0)] >= PORTEE_SURE * PAS;', 'limite = true;', vu],
  ['A38', 'un morceau délié près de la cible suffit à promettre', AP, 'limite = de[chercherDepart(vue, t, boite, c, PROPRIO_MUR - 1, 0)]', 'limite = de[chercherDepart(vue, t, boite, c, PROPRIO_MUR - 1, 1)]', vu],
  ['A39', 'à la limite, le ruban se dit valable', LE, ' && !doute; ruban.texte', '; ruban.texte', vu],
  ['A40', 'à la limite, le ruban quitte le passage', LE, '(ruban.valide || doute) && e.visee', 'ruban.valide && e.visee', vu],
  ['A41', 'à la limite, le trait de l\'ordre armé reste doré', TO, "c.genre = limite ? 'limite' : 'appel';", "c.genre = 'appel';", vu],
  ['A42', 'la toile le peint doré', TO, "g === 'limite' ? COULEURS.limite : COULEURS.ordre", 'COULEURS.ordre', vu],
  ['A43', 'à la limite, la bulle promet', CO, ' : limite ? BULLES.limite : vMot;', ' : vMot;', vu],
  ['A44', 'le trait n\'a pas bougé, il garde le mot de la limite', CO, ' && limite === v.limite) return;', ') return;', vu],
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
