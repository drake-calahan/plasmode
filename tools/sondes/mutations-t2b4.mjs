// PLASMODE v2 — les mutations du lot T2b-4 (décisions 204 et 206 du cahier du J3, § 0.86 et 0.88 ; docs/v2/s1/lot-t2b-4.md), sur le modèle de mutations-s2i.mjs.
// F : le front et ses dents ; C : la coupe d'Azur ; B : les bras ; P : la place des signes ; T : les textes. Relevé : docs/v2/s1/releves/t2b4-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b4.mjs <copie> [--json] [--seules=F1,P2,…]
//         node tools/sondes/mutations-t2b4.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FR = 'src/interface/front.js', VU = 'src/interface/vue-ecran.js', SI = 'src/interface/signes.js', TS = 'src/interface/textes/signes.js', RE = 'src/interface/ressenti.js', TR = 'src/interface/textes/ressenti.js', HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', DE = 'src/interface/dessins-signes.js', E2 = 'src/interface/ecran-j2.js', ET = 'src/interface/etiquettes.js';
const front = ['tests/front-206.test.mjs'], coupe = ['tests/coupe-206.test.mjs'], bras = ['tests/bras-206.test.mjs'], croix = ['tests/croix-206.test.mjs'], coeur = ['tests/coeur-206.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['F1', 'les dents sortent du corps qui perd', FR, 'dents.ux[a] = n > 0.5 ? -sx / n : 0;', 'dents.ux[a] = n > 0.5 ? sx / n : 0;', front],
  ['F2', 'les couleurs des deux camps se croisent', FR, 'rangee(ctx, vue, camera, e, k, 2); ctx.fillStyle = COULEURS_FRONT.toi;', 'rangee(ctx, vue, camera, e, k, 1); ctx.fillStyle = COULEURS_FRONT.toi;', front],
  ['F3', 'la fente est sur tes dents', FR, 'if (vue.proprio[dents.t[a]] === JOUEUR) fente(', 'if (vue.proprio[dents.t[a]] !== JOUEUR) fente(', front],
  ['F4', 'un contact sans perte a des dents', FR, 'vue.contact[i] > 0 && vue.contact[i] !== CONTACT_SANS_PERTE', 'vue.contact[i] > 0', front],
  ['F5', 'la force du combat ne compte pas', FR, 'dents.rang[a] = force < FORCE_VIVE ? 0 : force < FORCE_DURE ? 1 : 2;', 'dents.rang[a] = 0;', front],
  ['F6', 'la force compte les cellules des deux camps, et de tout le front', FR, 'loin > PRES_FRONT) continue;', 'loin > 99) continue;', front],
  ['F7', 'une cellule que seul un coin presse n\'a pas de dent', FR, 'v < 8 && !(v === 4 && (nx !== 0 || ny !== 0)); v++', 'v < 4; v++', front],
  ['F8', 'le combat dur n\'a qu\'une rangée de dents', FR, 'hautMin: 11, largeMin: 5.5, rangs: 2', 'hautMin: 11, largeMin: 5.5, rangs: 1', front],
  ['F9', 'une seule cellule de chaque côté donne le temps : la dernière à tomber', FR, 'K[i] < K[modele.soi]) modele.soi = i;', 'K[i] > K[modele.soi]) modele.soi = i;', front],
  ['F10', 'le contact reste sans ligne', FR, 'ligne(ctx, vue, camera, COULEURS_FRONT.ligne, TRAIT * e);', '', front],
  ['F11', 'la carte écrit encore le combat', LE, 'optionsRess.muets = muets;', 'optionsRess.muets = null;', front],
  ['F12', 'le combat se dit en pouls', TS, 'combat(q, false, true)', 'combat(q)', front],
  ['F13', 'un combat lent ne se dit pas à la souris', RE, 'modele.combats.push(dit); if (K[mieux] > TOMBE_MAX) continue;', 'if (K[mieux] > TOMBE_MAX) continue; modele.combats.push(dit);', front],
  ['F14', 'la carte de lecture ne porte pas le mot du front', HU, 'if (dite !== null) lignes.unshift(dite);', '', front],
  ['F15', 'les secondes du front s\'écrivent sans le réglage', SI, 'avecChiffres = chiffres === true;', 'avecChiffres = true;', front],
  ['F16', 'au-delà de 18 s, le temps s\'écrit encore', SI, 'SECONDES_FRONT = 18;', 'SECONDES_FRONT = 90;', front],
  ['C1', 'l\'anneau reste plein', DE, 'RESTE[0] = bord * Math.min(1, part);', 'RESTE[0] = bord;', coupe],
  ['C2', 'la coupe la plus lointaine a la phrase', SI, 'annonces.lignes[rangs[k - 1]].decompte > l.decompte', 'annonces.lignes[rangs[k - 1]].decompte < l.decompte', coupe],
  ['C3', 'chaque coupe a sa phrase', SI, 'dite = dite || coupe;', '', coupe],
  ['C4', 'le sort prend la phrase de la coupe', SI, 'annoncer(l, rangs[k], coupe && !dite); dite = dite || coupe;', 'annoncer(l, rangs[k], coupe && !dite); dite = true;', coupe],
  ['C5', 'un cœur épargné a des mâchoires', SI, 'l.genre === G.sort && l.cible === JOUEUR', 'l.genre === G.sort', coupe],
  ['C6', 'la coupe s\'écrit deux fois', E2, "o.genre === 'coupeEtrangere' ||", "", coupe],
  ['C7', 'aucun trait ne mène à l\'endroit visé', SI, 'for (let k = 0; k < pose.length; k++) fil(ctx, pose[k]);', '', coupe],
  ['C8', 'la parade ne dépend pas des Appels libres', SI, 'o.date, jetonsVus(vue).libres > 0)', 'o.date, true)', coupe],
  ['C9', 'l\'endroit visé ne dit rien à la souris', SI, '<= 10 * e) return phraseDe(o);', '<= 0) return phraseDe(o);', coupe],
  ['C10', 'toucher la coupe n\'ouvre rien', ET, "coupeAzur: 'epingleRivale'", 'coupeAzur: null', coupe],
  ['C11', 'le toucher ne connaît pas les signes', SI, 'if (entree.noter) for', 'if (entree.rien) for', coupe],
  ['C12', 'la coupe se pose sur le cœur', SI, 'for (let k = 0; k < s.coeurs.length; k++) {', 'for (let k = 0; k < 0; k++) {', coupe],
  ['C13', 'les secondes d\'un signe s\'arrêtent en dessous', SI, 'const s = Math.ceil(l.decompte / 10);', 'const s = Math.floor(l.decompte / 10);', coupe],
  ['C14', 'la coupe cherche mieux pendant son compte', SI, 'o.fidele = true; o.couleur = C.rouge;', 'o.couleur = C.rouge;', coupe],
  ['B1', 'un mur a son signe à lui', SI, "mur: 'barre'", "mur: 'pause'", bras],
  ['B2', 'un bras coupé de ton cœur est dit bloqué', SI, "coupe: 'rompu' });", "coupe: 'barre' });", bras],
  ['B3', 'un bras coupé de ton cœur n\'est pas un bras qui se perd', SI, "|| (a !== null && a.cause === 'coupe');", ';', bras],
  ['B4', 'les bras qui se perdent passent après les autres', SI, 'azurAnnonce(); bras(true); bras(false);', 'azurAnnonce(); bras(false); bras(true);', bras],
  ['B5', 'quatre signes près du contact', SI, 'SIGNES_MAX = 3,', 'SIGNES_MAX = 4,', bras],
  ['B6', 'le bras d\'une épingle passe avant la coupe', SI, 'azurAnnonce(); bras(true); bras(false);', 'bras(true); bras(false); azurAnnonce();', bras],
  ['B7', 'un signe loin du contact compte parmi les trois', SI, 'if (auContact(o.x, o.y, o.l, o.h, r) < r) {', 'if (true) {', bras],
  ['B9', 'le temps d\'un bras se dit en minutes', TS, 'phraseArret(arret, tic, souche, enSecondes)', 'phraseArret(arret, tic, souche)', bras],
  ['B10', 'le compte d\'un bras s\'arrondit au-dessus, quand sa feuille arrondit au-dessous', TS, 'Math.max(1, Math.floor(tics / 10))', 'Math.max(1, Math.ceil(tics / 10))', bras],
  ['B11', 'une épingle seule a un numéro', SI, 'modele.services.length > 1 ? q.rang ?? 0 : 0', 'q.rang ?? 0', bras],
  ['B12', 'la carte écrit encore ce qui arrête un bras', SI, "new Set(['tombe', 'usure',", "new Set(['tombe',", bras],
  ['B13', 'un bras qui grandit de ses secondes se pose sur son épingle', SI, 'if (o.posee && o.large > 0 && o.l !== o.avant)', 'if (false)', bras],
  ['B14', 'le signe d\'un bras n\'ouvre rien', ET, "bras: 'epingle', chute", 'bras: null, chute', bras],
  ['B15', 'une épingle sans signe ne dit rien à la souris', SI, 'return epingle(q) ?? combatA(x, y); }', 'return combatA(x, y); }', bras],
  ['B16', 'ta Morsure qui s\'éteint est un bras bloqué', SI, "(o.dans === null ? null : 'machoires')", "(o.dans === null ? null : 'barre')", bras],
  ['B17', 'l\'anneau d\'un bras part au milieu de son compte', RE, 'dans + O[b + OR_SANS_PROGRES] - SANS_PROGRES;', 'dans + O[b + OR_SANS_PROGRES];', bras],
  ['B18', 'le signe couvre la tête de son épingle', SI, 'for (let k = 0; k < s.epingles.length; k++) { const q = s.epingles[k]; reserves', 'for (let k = 0; k < 0; k++) { const q = s.epingles[k]; reserves', bras],
  ['X1', 'la croix d\'une rupture s\'écrit encore', SI, "'sort', 'rupture', 'saut'", "'sort', 'saut'", croix],
  ['X2', 'une croix ne dit pas quoi faire', RE, 'dit: ligneRupture(a3, souche, reste), t0', 't0', croix],
  ['X3', 'une croix se lit de trop loin', SI, 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 10 * e', 'jusqua(x, y, o.x, o.y, o.x, o.y) <= 30 * e', croix],
  ['X4', 'la flèche du cœur ne se lit qu\'à son bout', SI, 'jusqua(x, y, o.x0, o.y0, o.x1, o.y1) <= 10 * e', 'jusqua(x, y, o.x1, o.y1, o.x1, o.y1) <= 10 * e', croix],
  ['X5', 'un passage fermé pour une cellule', RE, 'delie >= ROMPU_MIN && t', 'delie > 0 && t', croix],
  ['X6', 'une annonce parée se tait', RE, "annonces.push({ cle: 'paree', texte: ligneParee(a3, texte) }); }", '}', croix],
  ['X7', 'le passage perdu ne dit pas sa cause', RE, 'texte: PASSAGE_PERDU, dit: texteChuteRelier(a2), t0', 'texte: PASSAGE_PERDU, t0', croix],
  ['X8', 'un passage fermé ne dit rien à la souris', RE, 'texte: PASSAGE_FERME, dit: LIGNE_PASSAGE, t0', 'texte: PASSAGE_FERME, t0', croix],
  ['X9', 'le trou garde la phrase de sa naissance seulement', RE, 'dit: ligneTrou(o.n), t0: L[k].t0', 't0: L[k].t0', croix],
  ['K1', 'un cœur en route porte encore la goutte', SI, 'if (m === null || m === 0 || m < -1) continue;', 'if (m === null || m < -1) continue;', coeur],
  ['K2', 'un cœur dont le corps gagne porte la goutte', SI, 'if (m === null || m === 0 || m < -1) continue;', 'if (m === null || m === 0) continue;', coeur],
  ['K3', 'un cœur repu porte la goutte', SI, 'const b = r * CO_LARGEUR, m = T[b + CO_X] < 0 || (T[b + CO_REPU] & 1) === 1 ? null :', 'const b = r * CO_LARGEUR, m = T[b + CO_X] < 0 ? null :', coeur],
  ['K4', 'un cœur qui ne reçoit rien a la couleur d\'un autre', SI, 'o.couleur = affame(r) ? C.orange : C.or;', 'o.couleur = C.or;', coeur],
  ['K5', 'le départ se compte en pouls', SI, 'nombres[Math.min(120, Math.max(1, Math.ceil(t / 10)))]', 'nombres[Math.min(120, Math.max(1, Math.ceil(t / 60)))]', coeur],
  ['K6', 'le mot « vide » revient', LE, "o.vide && !(muets !== null && muets.has('vide'))", 'o.vide', coeur],
  ['K7', 'les mots de la flèche du cœur reviennent', LE, "if (fleche !== null && muets !== null && muets.has('fleche'))", 'if (false)', coeur],
  ['K8', 'la flèche part avec ses mots', LE, 'fleche.l = 0; if (!fleche.trait) fleche = null;', 'fleche.l = 0; fleche = null;', coeur],
  ['K9', 'un second cœur n\'est pas creux', LE, 'o.second = (C[b + CO_REPU] & REPU_PROVISOIRE) !== 0;', 'o.second = false;', coeur],
  ['K10', 'un second cœur parle de faim', SI, 'const coeur = r => (second(r) ? PHRASE_SECOND : ', 'const coeur = r => (false ? PHRASE_SECOND : ', coeur],
  ['K11', 'la flèche du cœur ne se lit pas', SI, 'if (mene < 0 || !f || !f.trait) return null;', 'if (true) return null;', coeur],
  ['K12', 'la phrase compte en pouls', TS, 'part dans ${Math.max(1, Math.ceil(depart / 10))} s,', 'part dans ${Math.max(1, Math.ceil(depart / 60))} pouls,', coeur],
  ['K13', 'sans Appel libre, la phrase en conseille un', TS, ': phraseFaim(marche, { gain, affame, libres });', ': phraseFaim(marche, { gain, affame, libres: 1 });', coeur],
  ['K14', 'le second cœur se dessine plein', LE, 'if (c.second) { ctx.fillStyle', 'if (false) { ctx.fillStyle', coeur],
  ['P1', 'un signe se pose sur le contact', SI, 'return auContact(x, y, o.l, o.h, loin) >= loin;', 'return true;', front],
  ['P2', 'un signe change de place à la première meilleure place', SI, 'PATIENCE = 10;', 'PATIENCE = 1;', front],
  ['P3', 'l\'écusson suit la cellule qui tombe', SI, 'o.tient = true;', 'o.tient = false;', front],
  ['T1', 'un contact sans perte se tait', SI, 'return frontCalme(soucheDe(vue, org));', 'return null;', front],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b4.mjs <copie> [--json] [--seules=F1,P2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b4 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
