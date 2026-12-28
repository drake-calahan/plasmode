// PLASMODE v2 — les mutations de la tâche T2b-9, « une coupe annoncée se pare » (décisions 215 d et 219 f du cahier du J3 ; docs/v2/s1/lot-t2b-9.md), sur le modèle de mutations-t2b7.mjs.
// A : la règle, la cellule qui porte la coupe, ce qu'elle coûte, le passage fermé ; B : le geste, toucher les ciseaux, et son trait ; C : ce que l'écran dit dès l'annonce ; D : ce qu'elle est devenue ; U : la même chose sur la carte dessinée (T2b-4) ; V : la ligne du bas, devant les bulles ; W : une fin dite, une seule.
// Relevé : docs/v2/s1/releves/t2b9-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b9.mjs <copie> [--json] [--seules=A1,C2,…]
//         node tools/sondes/mutations-t2b9.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RI = 'src/logique/rivales/rivale.js', PO = 'src/logique/rivales/porteuse.js', CO2 = 'src/logique/coupe.js', TR = 'src/logique/trame.js', PA = 'src/interface/parer.js', OF = 'src/interface/offre.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js';
const ET = 'src/interface/etiquettes.js', RE = 'src/interface/ressenti.js', CA = 'src/interface/carnet.js', IS = 'src/interface/issues.js', TP = 'src/interface/textes/parades.js', TE = 'src/interface/textes/ressenti.js';
const SI = 'src/interface/signes.js', TS = 'src/interface/textes/signes.js', LB = 'src/interface/ligne-bas.js', PR = 'src/jeu/principal.js', FO = 'src/logique/trame-format.js';
const signes = ['tests/parer-signes-215.test.mjs'], ligne = ['tests/ligne-presse-215.test.mjs'], fin = ['tests/fin-coupe-215.test.mjs'], regle = ['tests/coupe-paree-215.test.mjs'], ecran = ['tests/parer-ecran-215.test.mjs'], coupe = ['tests/coupe-paree-215.test.mjs', 'tests/coupe-etrangere.test.mjs'];
const MUTATIONS = [
  ['A1', 'sa mort ne la fait pas tomber', RI, 'if (i < 0 || (monde.proprio[i] === o && (C.reliee === 0 || monde.tDelie[i] < 0))) continue;', 'if (i < 0 || C.reliee === 0 || monde.tDelie[i] < 0) continue;', regle],
  ['A2', 'coupée de son cœur, elle la porte encore', RI, '(C.reliee === 0 || monde.tDelie[i] < 0))) continue;', 'true)) continue;', regle],
  ['A3', 'un reste gris la laisse tomber aussitôt', RI, '(C.reliee === 0 || monde.tDelie[i] < 0))) continue;', 'monde.tDelie[i] < 0)) continue;', regle],
  ['A4', 'parée, elle ne coûte rien', RI, 'C.fin = payerCoupe(monde, org);', 'C.fin = monde.tic + 180;', regle],
  ['A5', 'elle réannonce au même passage', RI, '    if (ferme) continue;\n', '', regle],
  ['A6', 'elle ne ferme que l\'endroit du trait', RI, 'const AUTOUR_PAREE = 2;', 'const AUTOUR_PAREE = 0;', regle],
  ['A7', 'elle ferme tous les bras', RI, 'if (paree >= 0 && Math.abs(v % L - px) <= AUTOUR_PAREE && Math.abs(((v / L) | 0) - py) <= AUTOUR_PAREE) ferme = true;', 'if (paree >= 0) ferme = true;', regle],
  ['A8', 'le passage reste fermé pour toujours', RI, 'C.paree >= 0 && monde.tic < C.fin ? C.paree : -1', 'C.paree', regle],
  ['A9', 'partout, même sans la conduite de Premier contact', RI, 'acte === 0 && parable(monde)) porter(', 'acte === 0) porter(', regle],
  ['A10', 'la coupe du gué se tranche aussi', RI, 'if (genre === G.coupeEtrangere && acte === 0 && parable(monde)) porter(', 'if (genre === G.coupeEtrangere && parable(monde)) porter(', regle],
  ['A11', 'tombée ou partie, sa cellule la porte encore', RI, 'if (genre === G.coupeEtrangere) lacher(org.etatJ2.coupe);', '', regle],
  ['A12', 'refusée à l\'échéance, elle se dit au bout du trait', RI, 'publier(monde, \'annonceTombee\', { org: org.id, x: xv, y: (vue - xv) / monde.L, genre });', 'publier(monde, \'annonceTombee\', { org: org.id, x, y, genre });', regle],
  ['A13', 'une coupe parée laisse son jeton', CO2, '  if (j >= 0) { const jeton', '  if (j >= 9) { const jeton', regle],
  ['A14', 'elle recoupe au même pouls', CO2, '  if (!org.joueur) E2.derniereCoupe = Math.floor(monde.tic / COUPE.pouls);\n', '', coupe],
  ['A15', 'la porteuse est n\'importe où', PO, '(pres ? 0 : 2)', '0', regle],
  ['A16', 'un reste gris la porte comme une autre', PO, '(tDelie[i] < 0 ? 0 : 1)', '0', regle],
  ['A17', 'une cellule que tu ne vois pas la porte', PO, '(vu[i] === 1 ? 0 : 4)', '0', regle],
  ['A18', 'son cœur la porte', PO, 'if (tissu[i] === 1) continue;\n', '\n', regle],
  ['A19', 'la trame ne dit pas qu\'elle se tranche', TR, ' || seTranche(monde, orgs[o], t) ? -t.cible', ' ? -t.cible', regle],
  ['A20', 'la trame dit une cellule cachée', PO, ' && monde.organismes[l.cible].revele[i] === 1;', ';', regle],
  ['A21', 'l\'annonce se montre au bout du trait, comme avant', PO, '(seTranche(monde, org, l) ? org.etatJ2.coupe.porteuse : ', '(false ? 0 : ', regle],
  ['A22', 'arrêtée par ton cœur après avoir coupé, elle se dit tombée', RI, 'if (e.type === \'coupe\' && e.attaquant === o && e.cellules > 0) return false; ', '', regle],
  ['A23', 'arrêtée par ton cœur sans rien prendre, elle se dit partie', RI, 'e.attaquant === o && e.cellules > 0)', 'e.attaquant === o)', regle],
  ['B2', 'la coupe contre une autre souche se tranche', 'src/interface/vue-ecran.js', '&& cible === -JOUEUR;', '&& cible < 0;', ecran],
  ['B3', 'un seul trait essayé, droit en travers', PA, 'const INCLINAISONS = Object.freeze([0, 1, -1, 2, -2, 3, -3, 4]);', 'const INCLINAISONS = Object.freeze([0]);', ecran],
  ['B4', 'son cœur n\'arrête rien', OF, '(surLaLame(c, x, y) ? Math.min(t, projection(c, x, y)) : t)', 't', ecran],
  ['B5', 'le trait n\'est pas essayé dans l\'autre sens', PA, '    for (const q of [c, retourne(c)]) {\n', '    for (const q of [c]) {\n', ecran],
  ['B6', 'le trait qui part de ton corps manque', PA, '  if (m !== null) {\n    const x1', '  if (m === undefined) {\n    const x1', ecran],
  ['B7', 'sans Appel libre, l\'écran dit qu\'elle part', PA, 'vue.jetons[JE_LIBRES] > 0 ? 0 : RAISONS.aucunJeton', '0', ecran],
  ['B8', 'toucher les ciseaux ouvre la feuille, comme avant', CT, '    if (loupe === null && parerSous(x, y)) return;\n', '', ecran],
  ['B9', 'sous un aperçu ou la Lame armée, il faut deux touchers', CT, 'if ((fantome || lame) && ciseauxSous(g.x, g.y) !== null)', 'if (false)', ecran],
  ['B10', 'l\'aperçu reste ouvert', CT, '{ if (fantome) annuler(); parerSous(', '{ parerSous(', ecran],
  ['B11', 'une épingle à toi plus près ne passe plus avant', CT, 'return C.some(q => q.genre === \'epingle\' && q.bord < Math.max(0, c.distance - RAYON_EPINGLE)) ? null : c;', 'return c;', ecran],
  ['B12', 'deux touchers du même instant, deux Lames', CT, '    if (pareeAu !== null && pareeAu.tic === vue.tic && pareeAu.x === c.x && pareeAu.y === c.y) return true;\n', '', ecran],
  ['B13', 'le refus ne dit pas pourquoi', CT, 'refuserIci(COMMANDES.couper, refusParade(raison)); refus.paree = true; return false;', 'return true;', ecran],
  ['B14', '[Trancher] ne fait rien', CT, 'return tranchable(feuille) ? parer(feuille) : false;', 'return false;', ecran],
  ['B15', '[Trancher] offert quand la Lame ne peut pas', HU, 'COMMANDES.couper, refusParade(coupe));', 'COMMANDES.couper, 0);', ecran],
  ['B16', '[Trancher] sur une coupe que rien ne porte', HU, 'ouverte(\'coupe\') && seTranche(l.genre, l.cible) ?', 'ouverte(\'coupe\') ?', ecran],
  ['B17', 'le mot de la carte ne se touche pas', ET, 'parade: \'epingleRivale\'', 'parade: null', ecran],
  ['B18', 'un second cœur d\'elle n\'arrête rien', OF, 'if (S !== undefined) for (', 'if (S === null) for (', ecran],
  ['B19', 'un second cœur qui n\'est pas né l\'arrête déjà', OF, 'S[b + SC_ETAT] >= ETATS_SECOND.ne', 'S[b + SC_ETAT] >= ETATS_SECOND.attend', ecran],
  ['C1', 'le geste se dit encore après ta première parade', PA, 'paree() { sue = true; }', 'paree() { sue = false; }', ecran],
  ['C2', 'après ta première parade, l\'empêchement se tait', PA, 'if (raison === 0 && sue) return;', 'if (sue) return;', ecran],
  ['C3', 'la ligne se redit à chaque trame', PA, 'if (!deja.has(raison)) { deja.add(raison);', 'if (raison >= 0) {', ecran],
  ['C4', 'une autre annonce passe pour la même', PA, 'if (ici !== cle) { cle = ici; deja.clear(); }', 'if (ici !== cle) cle = ici;', ecran],
  ['C5', 'elle attend la fin de la phrase d\'avant', PA, 'presse: true, tient', 'tient', ecran],
  ['C6', 'elle reste quand elle n\'est plus vraie', PA, 'tient: () => cle === ici && reponse === raison', 'tient: () => true', ecran],
  ['C7', 'une partie recommencée croit le geste su', RE, 'parades.oublier(); ', '', ecran],
  ['C8', 'ta parade ne s\'apprend pas', RE, '        if (issue === \'paree\') parades.paree();\n', '', ecran],
  ['C9', 'la carte ne le dit pas', RE, 'if (m.parades) for (', 'if (m.parades === 0) for (', ecran],
  ['C10', 'la phrase coupée ne revient pas', CA, 'if (courante.source.presse !== true || courante.source.tient === undefined) file.unshift(courante.source); ', '', ecran],
  ['C11', 'sans Appel libre, l\'écran invite quand même', TP, 'raison === 0 ? GESTE : raison === RAISONS.aucunJeton ? SANS_APPEL', 'raison === 0 || raison === RAISONS.aucunJeton ? GESTE', ecran],
  ['C12', 'trop loin, l\'écran accuse son cœur', TP, 'raison === RAISONS.coeur ? COEUR : LOIN', 'COEUR', ecran],
  ['C13', 'la feuille garde la parade d\'avant', TP, '  if (coupe !== null) return [PREND, feuilleParade(coupe)];\n', '', ecran],
  ['D1', '« parée » quoi qui l\'ait tuée', IS, '(morte ? SUITE_COUPE : SUITE_GRISE) ? \'paree\' : \'perdue\'', '(morte ? SUITE_COUPE : SUITE_GRISE) ? \'paree\' : \'paree\'', ecran],
  ['D2', 'coupée de son cœur par ta Lame, « perdue »', IS, 'const SUITE_GRISE = 12;', 'const SUITE_GRISE = 2;', ecran],
  ['D3', 'un reste passe pour une cellule reliée', IS, 'if (morte || (estReste(vue, i) && !a.grise)) return', 'if (morte) return', ecran],
  ['D4', 'un cœur à toi tout près fait taire l\'écran', IS, 'if (a !== undefined && a.tranche) {', 'if (a !== undefined && a.tranche && false) {', ecran],
  ['D6', 'un reste gris dès l\'annonce passe pour perdu', IS, '(estReste(vue, i) && !a.grise)', 'estReste(vue, i)', ecran],
  ['D5', 'sans toi, « n\'a pas coupé »', TE, 'issue === \'perdue\' ? `Pas de coupe', 'issue === \'jamais\' ? `Pas de coupe', ecran],   // (refait à T2b-14)
  ['U1', 'à la souris, les ciseaux disent la parade d\'avant', SI, 'raison: seTranche(q.genre, q.cible) ? parade(vue, q.org, q.x, q.y).raison : null', 'raison: null', signes],
  ['U2', 'la carte écrit aussi le geste', SI, ', \'second\', \'parade\']', ', \'second\']', signes],
  ['U3', 'la fin d\'une coupe attend son tour à la ligne du bas', RE, 'ligneParee(a3, texte, issue), presse: coupe });', 'ligneParee(a3, texte, issue), presse: false });', signes],   // (refait à T2b-14)
  ['U4', 'la fin d\'une Morsure passe devant les autres lignes', RE, 'ligneParee(a3, texte, issue), presse: coupe });', 'ligneParee(a3, texte, issue), presse: true });', signes],   // (refait à T2b-14)
  ['U5', '« Azur a perdu ce bout de bras : elle n\'a rien tranché »', TE, '(issue === \'perdue\' || issue === \'loin\' ?', '(issue === \'loin\' ?', signes],
  ['U6', '« parée » se perd si une autre coupe s\'annonce', CA, ' || courante.source.tient === undefined) file.unshift', ') file.unshift', signes],
  ['U7', 'une alerte remplacée revient', CA, 'if (courante.source.presse !== true || courante.source.tient === undefined) file.unshift(courante.source);', 'file.unshift(courante.source);', signes],
  ['U8', 'la légende dit les ciseaux sur la coupe', TS, 'une rivale va couper ton corps près d\\\'ici.', 'une rivale va couper ton corps ici.', signes],
  ['U9', 'l\'empêchement ne se dit pas à la souris', TS, ': raison !== null ? `${motParade(raison).texte}', ': raison === -9 ? `${motParade(raison).texte}', signes],
  ['U10', 'la loupe ouverte, le doigt sur les ciseaux ne fait que la fermer', CT, 'if (!parerSous(x, y)) appelerEnFermant(x, y, \'feuilleFermee\');', 'appelerEnFermant(x, y, \'feuilleFermee\');', signes],
  ['U11', 'son cœur prend le toucher des ciseaux', CT, '    if (loupe === null && parerSous(x, y)) return;\n', '', signes],
  ['U12', '« Azur n\'est plus assez près : elle n\'a rien tranché »', TE, '(issue === \'perdue\' || issue === \'loin\' ?', '(issue === \'perdue\' ?', signes],
  ['U13', 'dans la loupe, les ciseaux grossis ouvrent une feuille', CT, '      if (tranchable(choisi) && ouverte(\'coupe\')) { parer(choisi); return; }', '', signes],
  ['V1', 'une bulle passe devant une coupe annoncée, comme avant', LB, 'carnet.ligne()?.presse === true ? null : bulle', 'carnet.ligne()?.presse === 1 ? null : bulle', ligne],
  ['V2', 'toute ligne passe devant une bulle', LB, 'carnet.ligne()?.presse === true ? null : bulle', 'carnet.ligne() !== null ? null : bulle', ligne],
  ['V3', 'la bulle des ciseaux cède aussi', LB, 'bulle.id !== CISEAUX && ', '', ligne],
  ['V4', 'la ligne ne sait plus qu\'elle presse', CA, 'annonce: true, presse: a.presse === true, tient', 'annonce: true, tient', ligne],
  ['V5', 'la coupe tombée attend son tour', RE, 'presse: cause === CAUSES_RUPTURE.coupeEtrangere });', 'presse: false });', ligne],
  ['V6', 'toute rupture passe devant', RE, 'presse: cause === CAUSES_RUPTURE.coupeEtrangere });', 'presse: true });', ligne],
  ['V7', 'une seconde coupe en trente secondes tombe sans un mot', RE, 'if (cause === CAUSES_RUPTURE.coupeEtrangere) return finDite(t);', 'if (cause === CAUSES_RUPTURE.coupeEtrangere && !finDite(t)) return false;', ligne],
  ['V8', 'une phrase par cellule du même coup', RE, 'function finDite(t) { if (t - finCoupe <= APPARIEMENT) return false;', 'function finDite(t) {', ligne],
  ['V9', 'la page montre la bulle quand même', PR, 'bulleQuiReste(carnet, rencontres.bulle() ?? premieres.bulle())', 'rencontres.bulle() ?? premieres.bulle()', ligne],
  ['V10', 'la première rencontre vieillit cachée', PR, ' || cede(rencontres.bulle())', '', ligne],
  ['V11', 'la première fois d\'un signe vieillit cachée', PR, ' || cede(premieres.bulle())', '', ligne],
  ['V12', 'la boucle que coupe une rivale attend son tour', RE, 'presse: q?.cause === CAUSES_RUPTURE.coupeEtrangere });', 'presse: false });', ['tests/boucle-211.test.mjs']],
  ['V13', 'elle se tait trente secondes', RE, 'if (seDit(t, \'boucle\', q?.cause)) annonces', 'if (seDit(t, \'boucle\', 0)) annonces', ['tests/boucle-211.test.mjs']],
  ['W1', 'une coupe qui ne sépare rien de gros tombe sans un mot', RE, 'if (coupeur > 0 && finDite(t)) {', 'if (false) {', fin],
  ['W2', 'elle se dit aussi sous « Rompu ici »', RE, 'if (coupeur > 0 && finDite(t)) {', 'if (coupeur > 0) {', fin],
  ['W3', 'la part qui tombe juste après fait une seconde fin', RE, 'if (t - finCoupe <= APPARIEMENT) return false; finCoupe = t;', 'if (t - finCoupe <= 0) return false; finCoupe = t;', fin],
  ['W4', 'ta Lame sur ton corps passe pour la sienne', RE, 'coupeurDe(a3) > JOUEUR) { coupeur = coupeurDe(a3);', 'true) { coupeur = 2;', fin],
  ['W5', 'la trame ne dit plus qui t\'a coupé', TR, ' + (e.attaquant > 1 ? 2 * e.attaquant : 0)', '', fin],
  ['W6', 'le bit de la coupe partielle passe pour elle', FO, 'coupeurDe = a3 => a3 >> 1', 'coupeurDe = a3 => a3', fin],
  ['W7', '« tu perds 1 cellules »', TE, '${n > 1 ? \'s\' : \'\'}.`;\nconst RIEN_FAIT', 's.`;\nconst RIEN_FAIT', fin],
  ['W8', 'elle attend son tour derrière les autres', RE, 'souche, \'\'), \'\'), presse: true });', 'souche, \'\'), \'\'), presse: false });', fin],   // (refait à T2b-14)
  ['W9', 'elle ne t\'a rien pris, et se tait', RE, 'if (coupeur > 0 && finDite(t)) {', 'if (pris > 0 && finDite(t)) {', fin],
  ['W10', 'refusée par la règle, elle se dit deux fois', RE, ' if (coupe) finCoupe = t; }', ' }', fin],   // (refait à T2b-14)
  ['W11', 'une partie recommencée tait sa première fin', RE, 'ticRupture = ticSecond = finCoupe = coupeA = -Infinity;', 'ticRupture = ticSecond = coupeA = -Infinity;', fin],   // (refait à T2b-14)
  // le refus au toucher des ciseaux ne se dit que tant qu'il est vrai
  ['E1', 'la coupe tombée, le refus reste', CT, 'if (c === null || refusParade(', 'if (c !== null && refusParade(', ecran],
  ['E2', 'un Appel revenu, le refus reste', CT, 'if (c === null || refusParade(empeche(parade(v, c.org, c.x, c.y))) !== refus.raison) refus = null;', 'if (c === null) refus = null;', ecran],
  ['E3', 'tout refus s\'en va avec la coupe', CT, 'if (refus?.paree === true) {', 'if (refus !== null) {', ecran],
  ['E4', 'rien ne dit que ce refus est celui de la parade', CT, ' refus.paree = true;', '', ecran],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b9.mjs <copie> [--json] [--seules=A1,H2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b9 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
