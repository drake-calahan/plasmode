// PLASMODE v2 — les mutations de la tâche T2b-7, « presser son cœur » (décisions 210 et 212 du cahier du J3 ; docs/v2/s1/lot-t2b-7.md), sur le modèle de mutations-t2b5.mjs.
// A : 210-1, le compte redescend ; B : 210-2, son cœur touché se presse ; C : 210-3, la part d'Azur que tu touches recommence son attente (215 b : la tienne, non) ; D : 212 (a), un ordre posé sur son cœur le suit, et ne trahit
// pas un cœur caché ; E : la trame ; F : l'étiquette, le panneau, la feuille, la carte de fin ; G : l'épingle qui suit, et le cœur sorti de vue ; H : la part touchée, à l'écran ;
// I : le geste, viser son cœur du doigt ; J : 220, le toucher sur son cœur quand tes ordres sont dessus. Relevé : docs/v2/s1/releves/t2b7-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b7.mjs <copie> [--json] [--seules=A1,H2,…]
//         node tools/sondes/mutations-t2b7.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const TA = 'src/logique/traiter.js', CS = 'src/logique/coups.js', KO = 'src/logique/coeur.js', CT = 'src/logique/contact.js', VC = 'src/logique/viser-coeur.js', IN = 'src/logique/intention.js', CD = 'src/logique/commandes.js', OD = 'src/logique/odeur.js';
const TR = 'src/logique/trame.js', TF = 'src/logique/trame-format.js', PR = 'src/interface/pression.js', FE = 'src/interface/feuille-azur.js', SE = 'src/interface/seconds.js', RE = 'src/interface/ressenti.js', LE = 'src/interface/lentilles.js', HU = 'src/interface/hud.js';
const VE = 'src/interface/vue-ecran.js', VS = 'src/interface/visee.js', CO = 'src/interface/controle.js', VI = 'src/interface/vivres-azur.js', TE = 'src/interface/textes/ressenti.js', FI = 'src/interface/textes/fins.js';
const merci = ['tests/merci-210.test.mjs'], suivre = ['tests/viser-coeur-212.test.mjs'], second = ['tests/second-210.test.mjs'], ecran = ['tests/ecran-t2b7.test.mjs'], geste = ['tests/viser-ecran-212.test.mjs'], toucher = ['tests/toucher-coeur-220.test.mjs'], SL = 'src/interface/selection.js';
const MUTATIONS = [
  ['A1', 'un pas sans pression efface le compte, comme avant', TA, 'if (!compte || l.compte <= n) { liberer(l); return; }', '{ liberer(l); return; }', merci],
  ['A2', 'il en retire deux', TA, 'n = l.siege + 1;', 'n = l.siege + 2;', merci],
  ['A3', 'le siège garde ses pas dans la chute', TA, 'n = l.siege + 1;', 'n = 1;', merci],
  ['A4', 'le compte redescendu passe pour pressé', KO, ' && (M[a].redescend === 0 || M[a].fin >= 0)) return true;', ') return true;', merci],
  ['A5', 'les pas de faim restent quand le compte descend', CS, 'F[a] = F[a] > n ? F[a] - n : F[a] < 0 ? F[a] : 0;', '', merci],
  ['A6', 'un pas perdu compte un pas de faim', CS, 'l.attaquant !== 1 || l.redescend === 1 ||', 'l.attaquant !== 1 ||', merci],
  ['A7', 'il remonte, et se dit encore en chute', TA, 'l.siege += siege; l.redescend = 0;', 'l.siege += siege;', merci],
  ['A8', 'il redescend sans le dire', TA, 'l.siege = 0; l.redescend = 1; retirerFaims', 'l.siege = 0; retirerFaims', merci],
  ['B1', 'son cœur touché ne se presse pas, comme avant', TA, 'if (s - cF[c] > R[c]) presse = 1;', '', merci],
  ['B2', 'toute force le presse', TA, 'if (s - cF[c] > R[c]) presse = 1;', 'if (s > 0) presse = 1;', merci],
  ['B3', 'à travers un coin de pierre aussi', TA, 'if (proprio[i] !== o || (mur[c + pasX[e]] | mur[c + pasY[e]]) !== 0 || !(cF[i] > 0)) continue;', 'if (proprio[i] !== o || !(cF[i] > 0)) continue;', merci],
  ['C1', 'l\'attente part de la coupure, comme avant', CT, '  toucherParts(monde, liste, nL);', '  if (nL < 0) toucherParts(monde, liste, nL);', second],
  ['C2', 'la cellule touchée seule recommence', KO, '(d >= 0) & (d < t) & (touches[corps[i]] === 1) ? t : d;', '(d >= 0) & (d < t) & (liste.subarray(0, n).indexOf(i) >= 0) ? t : d;', second],
  ['C3', 'touchée, l\'autre part recommence aussi', KO, '(d >= 0) & (d < t) & (touches[corps[i]] === 1) ? t : d;', '(d >= 0) & (d < t) ? t : d;', second],
  ['C4', 'un corps touché une fois l\'est pour toujours', KO, '  for (let c = 0; c < n; c++) touches[corps[liste[c]]] = 0;\n', '', second],
  ['C5', 'l\'attente recommence au tic du contact, pas au calcul des corps', KO, 't = tic - tic % 10 - 1;', 't = tic;', second],
  ['C6', 'ta part touchée recommence aussi (212 c, avant 215 b)', KO, '  for (let id = 2; id < orgs.length; id++) {\n    const org = orgs[id], cellules', '  for (let id = 1; id < orgs.length; id++) {\n    const org = orgs[id], cellules', second],
  ['D1', 'l\'épingle reste à la case, comme avant', VC, 'if (jeton === null) placerEpingle(monde, org, r, c); else', 'if (jeton !== null)', suivre],
  ['D2', 'un cœur caché se suit', VC, 'if (c < 0 || org.revele[c] !== 1) {', 'if (c < 0) {', suivre],
  ['D3', 'le cœur caché se dit à chaque seconde', VC, 'if (v.perdu === 0) { v.perdu = 1; publier', '{ v.perdu = 1; publier', suivre],
  ['D4', 'posé sur un cœur caché, l\'ordre le trahit', VC, 'q <= 1 || org.revele[i] !== 1 || !appelDroit(monde)', 'q <= 1 || !appelDroit(monde)', suivre],
  ['D5', 'un cœur caché meurt, l\'ordre le dit', VC, 'libre = suit & (r === h) & (vu === 1);', 'libre = suit & (r === h);', suivre],
  ['D6', 'le cœur mort laisse sa place au suivant', VC, 'v.coeur = suit === 1 ? (r === h ? -1 : r - 1) : r;', 'v.coeur = r;', suivre],
  ['D7', 'l\'ordre d\'une rivale suit aussi', VC, 'if (org.id !== 1 || q <= 1 ||', 'if (q === org.id || q < 1 ||', suivre],
  ['D8', 'la Morsure ne suit pas', CD, '  if (vise >= 0) noterVisee(org, n, -1, c.cible, vise);', '  if (vise > 9) noterVisee(org, n, -1, c.cible, vise);', suivre],
  ['D9', '[Remplacer] vers son cœur ne suit pas', CD, '  if (vise >= 0) noterVisee(org, 0, j, monde.proprio[i], vise);', '  if (vise > 9) noterVisee(org, 0, j, monde.proprio[i], vise);', suivre],
  ['D10', 'la cible du verrou devient une épingle ordinaire', IN, '  viseeDuJeton(org, j, n);', '  if (n < 0) viseeDuJeton(org, j, n);', suivre],
  ['D11', 'une odeur emmène l\'ordre qui suivait son cœur', OD, '    if (viseUnCoeur(org, t.n, -1)) return;', '    if (viseUnCoeur(org, 0, -2)) return;', suivre],
  ['D12', 'revenu en vue, il ne repart pas', VC, '    v.perdu = 0;\n    if (c === cible.y', '    if (v.perdu === 1) continue;\n    if (c === cible.y', suivre],
  ['D13', 'l\'Appel au flocon qui est sous le cœur suit le cœur', CD, 'vise = c.typeAppel === \'gisement\' || c.ordre === \'prendre\'', 'vise = c.ordre === \'prendre\'', suivre],
  ['E1', 'la trame tait la chute', TR, ' | (baisse === 1 ? VO_REDESCEND : 0);', ';', ecran],
  ['E2', 'la chute compte pour des pas de faim', TF, '((siege & (VO_REDESCEND - 1)) >> VO_FAIMS) - 1);', '(siege >> VO_FAIMS) - 1);', ecran],
  ['E3', 'la trame tait tes cellules contre son cœur', TR, 'for (let d = 0; d <= 8; d++) {', 'for (let d = 0; d < 8; d++) {', ecran],
  ['E4', 'la trame tait qu\'elle suit', TR, 't[b + OR_SUIT] = suiviDe(org, e.n);', 't[b + OR_SUIT] = -1;', ecran],
  ['E5', 'perdu de vue, elle dit qu\'elle suit encore', VC, 'return 1 - V[a].perdu;', 'return 1;', ecran],
  ['F1', '« Retour à 0 » à tout pas perdu, comme avant', TE, '`${n > 0 ? \'Il redescend\' : \'Retour à 0\'} : ${CHUTES', '`Retour à 0 : ${CHUTES', ecran],
  ['F2', 'pendant la chute, la cause change de jour', PR, 'if (!baisse) pourquoi(vue, h); else forcer(R);', 'pourquoi(vue, h);', ecran],
  ['F3', 'tu le touches de nouveau, trop faible : la vieille cause reste', PR, 'if (!baisse) pourquoi(vue, h); else forcer(R);', 'if (!baisse) pourquoi(vue, h);', ecran],
  ['F4', 'il remonte, la chute se dit encore', PR, '{ if (baisse) chute = \'\'; baisse = bas; cause = \'\'; }', '{ baisse = bas; cause = \'\'; }', ecran],
  ['F5', 'il redescend et se dit « pressé »', PR, 'n > 0 ? (bas ? coeurCompte : !siege ?', 'n > 0 ? (!siege ?', ecran],
  ['F6', 'la barre du téléphone dit « pressé » d\'un compte qui redescend', VI, ' | (sensDuCompte(V) << 2) | (coeurCache', ' | (coeurCache', ecran],
  ['F7', 'la feuille tait la chute', FE, '(V[VO_SIEGE] & VO_REDESCEND) !== 0), gestePresser(pas)]', 'false), gestePresser(pas)]', ecran],
  ['F8', '« Rien ne presse son cœur » au pas même qui l\'a pressé', TE, '`${k > 0 && !baisse ? \'Son cœur\' : \'Rien ne presse son cœur\'}${c}.`', '`Rien ne presse son cœur${c}.`', ecran],
  ['F9', 'la carte de fin dit « de suite » d\'un compte pressé', FI, '${azur.siege && !azur.melee ? \' de suite\' : \'\'}.`;', ' de suite.`;', ecran],
  ['F10', 'le panneau dit « pressé » d\'un compte qui redescend', HU, ', vu ? sensDuCompte(V) : 0);', ', 0);', ecran],   // (motif refondu, décision 260 d)
  ['F11', 'six pas de faim, il remange au même tic : la condition dit « pressé »', VI, ': V[VO_PRESSION] > 0 && faimsDe(V[VO_SIEGE]) >= V[VO_PRESSION] ? 2 : 0);', ': 0);', ecran],
  ['F12', 'le pas de faim où il remange se dit « pressé » à l\'étiquette', PR, 'siege = f < 0 ? M[VI_RESTE] === 0 : f > (compte > 0 ? faims : 0);', 'siege = M[VI_RESTE] === 0;', ecran],
  ['G1', 'le signe manque', LE, '      else if (p.suit) petitCoeur(x, y - TETE_EPINGLE);\n', '', ecran],
  ['G2', 'perdu de vue, le signe reste', LE, 'o.suit = suitCoeur(vue, r) === 1;', 'o.suit = suitCoeur(vue, r) >= 0;', ecran],
  ['G3', 'le jalon d\'un Relier fait un signe', VE, 'return O !== undefined && (type === TYPES_EPINGLE.etendue || type === TYPE_MORSURE) ?', 'return O !== undefined ?', ecran],
  ['G4', 'sa feuille se tait', HU, '      if (suit >= 0) base.pourquoi = [suitSonCoeur', '      if (suit > 1) base.pourquoi = [suitSonCoeur', ecran],
  ['G5', 'perdue, sa feuille dit qu\'elle suit', HU, 'suitSonCoeur(suit === 1, coeurSuivi', 'suitSonCoeur(true, coeurSuivi', ecran],
  ['G6', 'deux ordres le perdent, deux fois le mot', RE, '          if (!modele.parees.some(p => p.t0 === t && p.perdu === true)) {', '          {', ecran],
  ['G7', 'la même épingle le redit', RE, '        if (a1 > 0) perdus.add(a1);\n', '', ecran],
  ['G8', 'une partie recommencée se souvient des ordres d\'avant', RE, ' perdus.clear();', '', ecran],
  ['G9', 'le carnet se tait', RE, '            annonces.push({ cle: \'horsDeVue\', texte: LIGNE_HORS_DE_VUE });\n', '', ecran],
  ['G20', 'sa feuille dit que sa cible est du sol', HU, '  if (suivi >= 0) return { cible: \'coeur\', classe: suivi, nom: suivi > 0 ? deSouche(nomSouche(suivi)) : \'\' };', '', ecran],
  ['G21', 'la question dit que sa cible est du sol', HU, '  if (suivi >= 0) return 64 + (suivi & 7);', '', ecran],
  ['G22', 'hors de vue, sa cible se dit d\'après la case où elle est restée', HU, 'org = suit === 1 ? vue.proprio[y * vue.W + x] : 0;', 'org = vue.proprio[y * vue.W + x];', ecran],
  ['H1', 'touchée, elle compte encore à rebours', SE, '    if (p.touche) return {', '    if (p.touche && p.x < 0) return {', ecran],
  ['H2', 'lâchée, le conseil reste', SE, 'p.fin === \'\' && attenteEntiere(vue, p.tic) && (p.touche', 'p.fin === \'\' && (p.touche', ecran],
  ['H3', 'coupée à l\'instant, elle se dit touchée', VE, '      if (P[j] === JOUEUR) return true;', '      if (P[j] !== org) return true;', ecran],
  ['H5', 'perdue puis promise, la part tranchée perd son mot', SE, '(p.tic === T[b + SC_TIC] || (T[b + SC_TIC] > p.tic && (T[b + SC_X] - p.x) ** 2 + (T[b + SC_Y] - p.y) ** 2 <= PROCHE2))', 'p.tic === T[b + SC_TIC]', ecran],
  ['H6', 'sa feuille compte à rebours pendant que tu la touches', FE, ' && partTouchee(vue, org, T[b0 + SC_X], T[b0 + SC_Y])) return', ' && !partTouchee(vue, org, T[b0 + SC_X], T[b0 + SC_Y])) return', ecran],
  ['H7', 'seule la cellule du cercle compte, pas la part', VE, '      marques[j] = g; file[fin++] = j;\n    }\n  }\n  return false;', '      marques[j] = g;\n    }\n  }\n  return false;', ecran],
  ['I1', 'le doigt vise la cellule d\'à côté, comme avant', VS, 'return ecart(w, h.x + 0.5, h.y + 0.5) * echelle <= PORTEE_COEUR ? h : null;', 'return null;', geste],
  ['I2', 'tout Azur est son cœur', VS, 'export const PORTEE_COEUR = 15;', 'export const PORTEE_COEUR = 150;', geste],
  ['I4', 'ton ordre sur son cœur le cache au glisser', VS, 'c.genre === \'epingle\' && !surSonCoeur(vue, vue.proprio[c.y * vue.W + c.x], c.x, c.y)', 'c.genre === \'epingle\'', geste],
  ['I5', 'sur sa feuille, pas d\'Appel au cœur', CO, 'surSonCoeur(vue, feuille.org, feuille.x, feuille.y)) feuille.sol =', 'false) feuille.sol =', geste],
  ['I6', 'son cœur marche, la feuille reste', CO, '    if (suivi !== null && (suivi.x !== feuille.x || suivi.y !== feuille.y)) feuille = { ...feuille, ...suivi };\n', '', geste],
  ['I7', 'à ta merci, l\'Appel au cœur est offert', VS, 'vue.proprio[i] !== org || aTaMerci(vue, org) ? null', 'vue.proprio[i] !== org ? null', geste],
  ['I8', 'l\'Appel qui attend part où il était', CO, '    const { x, y, typeAppel, ordre, jalons: js, dabord } = auCoeur(c);', '    const { x, y, typeAppel, ordre, jalons: js, dabord } = c;', geste],
  ['I9', 'la Morsure qui attend part où il était', CO, 'h = d.coeur === true ? coeurVu(v, d.cible) : null', 'h = null', geste],
  ['I10', 'l\'aperçu de la Morsure offre l\'Appel d\'à côté', CO, '    if (r.type === \'mordre\' && surSonCoeur(vue, r.cible, r.x, r.y)) return {', '    if (r.type === \'jamais\') return {', geste],
  ['I11', 'trop loin, l\'Appel va à côté', CO, 'const coeur = surSonCoeur(vue, fantome.cible, fantome.x, fantome.y), c = coeur', 'const coeur = false, c = coeur', geste],
  ['I12', 'la Morsure voulue reste où il était', CO, '    if (jusquici?.coeur === true) Object.assign(jusquici, coeurVu(v, jusquici.cible));\n', '', geste],
  ['I13', 'trop loin, le bouton dit « jusqu\'ici »', HU, 'texteBouton(surSonCoeur(vue, e.fantome.cible, e.fantome.x, e.fantome.y) ? \'appelCoeur\' : \'appelJusquici\')', 'texteBouton(\'appelJusquici\')', geste],
  ['I14', 'ton Appel déjà sur lui, un second part', CO, 'else if (nom === \'appelCoeur\') lireUnique(s.cible, (x, y) => x === s.cible.x && y === s.cible.y).faire(); else', 'else', geste],
  ['I15', 'la réponse à la question part où il était', CO, 'remplacement(numero, auCoeur(q))', 'remplacement(numero, q)', geste],
  ['J1', 'ton épingle cache son cœur au toucher, comme avant', CO, 'if (k !== null) return k;   // (220)', '', toucher],
  ['J2', 'la tête de ton épingle ouvre son cœur', VS, 'if (tete !== null && (dedans ? tete.tete < d : tete.tete === 0)) return tete;', '', toucher],
  ['J3', 'ton épingle gagne dans tout l\'anneau', VS, '(dedans ? tete.tete < d : tete.tete === 0)', '(dedans || tete.tete === 0)', toucher],
  ['J4', 'à ta merci, l\'épingle le cache de nouveau', VS, 'const i = aimant > 0 ? coeurAzur(vue) : -1;', 'const i = aimant > 0 && !aTaMerci(vue, 2) ? coeurAzur(vue) : -1;', toucher],
  ['J5', 'dans la loupe, la règle d\'avant', CO, 'if (k !== null) { k.faire(); dernierToucher = null; } else if (r !== null)', 'if (r !== null)', toucher],
  ['J6', 'dans la loupe, la charnière d\'Azur prend le doigt à ton épingle', SL, 'choisi !== null && choisi.genre === \'structureAutre\' && glyphe !== null && dGlyphe <= choisi.distance * echelle', 'false', toucher],
  ['J7', 'tes épingles sur son cœur n\'ont plus de puce', CO, 'ouvrirRivale(c, w, echelle, [...dessus, ', 'ouvrirRivale(c, w, echelle, [', toucher],
  ['J8', 'la tête de ton épingle attend la loupe', CO, 'candidats.filter(q => q !== c)] }, undefined, true)', 'candidats.filter(q => q !== c)] })', toucher],
  ['J9', 'une autre épingle, plus près du doigt, ne passe plus devant', VS, '(c.bord ?? Math.max(0, c.distance - RAYON_EPINGLE)) < d) return null;', 'false) return null;', toucher],
  ['I16', 'la croix du clavier saute sur son cœur', VS, 'const h = aimant > 0 ? coeurVu(vue, org) : null,', 'const h = coeurVu(vue, org),', geste],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b7.mjs <copie> [--json] [--seules=A1,H2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b7 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
