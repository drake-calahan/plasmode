// PLASMODE v2 — les mutations de la tâche S1-2c2 (décisions 164 h, 166 a à d et g, 168 c et d, 169 b et c ; docs/v2/s1/lot-s1-2c2.md), sur le modèle de
// mutations-s2c1.mjs. Relevé : docs/v2/s1/releves/s2c2-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-s2c2.mjs <copie> [--json] [--seules=A1,Y9,…]
//         node tools/sondes/mutations-s2c2.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const OR = 'src/interface/ordres.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', TO = 'src/interface/trace-ordres.js', LE = 'src/interface/lentilles.js', RE = 'src/interface/ressenti.js';
const AN = 'src/interface/annonces.js', RA = 'src/interface/raccourcis.js', VA = 'src/interface/vivres-azur.js', RC = 'src/interface/rencontres.js', J2 = 'src/interface/ecran-j2.js', FA = 'src/jeu/fantome.js', CO = 'src/logique/coeur.js';
const A1 = 'src/interface/textes/acte1.js', A2 = 'src/interface/textes/acte2.js', TY = 'src/interface/textes/typographie.js', LX = 'src/interface/textes/lexique.js', BA = 'src/interface/barre.js';
const ordres = ['tests/ordres-s2c2.test.mjs'], ecran = ['tests/affichage-s2c2.test.mjs'], textes = ['tests/textes-s2c2.test.mjs'], aveux = ['tests/aveux-s2c2.test.mjs'], coeur = ['tests/deplacer-coeur.test.mjs'], lame = ['tests/lame-dabord-163.test.mjs'], captures = ['tests/captures-s2c2.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; M11 : le prix d'une marche se dit aussi à moitié)
  // [id, nom, fichier, motif, remplacement, essais]
  // A : un ordre armé lève le doute, et dit pourquoi il refuse (166 a à d)
  ['A1', '[D\'abord] armé ne prend pas le flocon douteux', OR, 'const c = doute !== null ? doute : p !== JOUEUR', 'const c = p !== JOUEUR', ordres],
  ['A2', '[Tenir] armé garde le doute', OR, 'const c = rivale !== null ? null : cibleTenir(', 'const c = rivale !== null || (arguments[0].doute ?? null) !== null ? null : cibleTenir(', ordres],
  ['A3', 'au repos, la bulle promet le flocon là où Entrée ouvre la feuille', OR, 'if (rivale !== null || doute !== null || (candidats.length > 0', 'if (rivale !== null || (candidats.length > 0', ordres],
  ['A4', 'la cause est dite dans la bulle et redite en haut', CT, 'refuserReponse(r); causeDite = r.dite;', 'refuserReponse(r); causeDite = false;', ordres],
  ['A5', 'la ligne muette quitte aussi la page : un lecteur d\'écran ne la lit plus', J2, 'refusLigne.style.clipPath = muet ? \'inset(50%)\' : \'\'', 'refusLigne.style.display = muet ? \'none\' : \'\'', ordres],
  ['A6', 'Entrée va à l\'aperçu, un ordre armé', CT, 'if (croix !== null && (arme !== null || lame) && pioche === null) {', 'if (croix !== null && fantome === null && (arme !== null || lame) && pioche === null) {', ordres],
  ['A7', 'l\'aide d\'un ordre armé laisse passer le toucher', BA, '.hud .aideOrdre .dit { pointer-events: auto; ', '.hud .aideOrdre .dit { ', ordres],
  ['A8', 'l\'aimant qui survole reste celui du dernier clic', CT, 'if (entree && entree.phase === \'bouge\' && contacts.size === 0 && typeof entree.genre === \'string\') { genre = entree.genre; majTenue = entree.maj === true; }', 'if (entree && entree.phase === \'bouge\') majTenue = entree.maj === true;', ordres],   // (motif refondu, décision 211 a : Maj tenue)
  ['A9', 'l\'aide de la Lame arrête son trait', HU, '.refus > span, .carte, .aideOrdre .dit, .etage2) { pointer-events: none; }', '.refus > span, .carte, .etage2) { pointer-events: none; }', lame],
  ['A10', 'la bulle le dit, et la ligne du haut le redit à l\'œil', J2, 'refusLigne.style.clipPath = muet ? \'inset(50%)\' : \'\'', 'refusLigne.style.clipPath = \'\'', ordres],
  // H : ce qu'un ordre remplace (164 h)
  ['H1', 'Tenir posé sur l\'épingle « d\'abord » le lui ôte sans rien dire', CT, 'if (garde) { if (tenirAttire(vue, x, y)) devoirDabord(x, y); else dire(\'dabordOte\'); }', '', ordres],
  ['H2', 'sur un bras, l\'écran promet un « d\'abord » que la règle ne sert pas', CT, 'if (tenirAttire(vue, x, y)) devoirDabord(x, y); else dire(\'dabordOte\');', 'devoirDabord(x, y);', ordres],
  ['H3', 'une question recouverte se perd sans un mot', CT, 'if (questionGardee !== null) dire(pointsDe(questionGardee.ordre)?.mots.range ?? \'questionRemplacee\');', 'if (questionGardee !== null && pointsDe(questionGardee.ordre) !== null) dire(pointsDe(questionGardee.ordre).mots.range);', ordres],
  ['H4', '[Pouls] range la Lame sans le dire', CT, '        rangerLame();   // (164 h) elle se range, et le dit\n', '        lame = false; boutTrait = null;\n', ordres],
  ['H5', 'la cible demandée n\'est pas marquée', TO, 'if (q !== null && !Array.isArray(q.jalons)) {', 'if (false) {', ordres],
  // Y : les mineurs n1 et n2 de contre-s1-2c1-b.md (les numéros sont les siens)
  ['N1', 'un Appel vers une cellule libre au bord du corps prend le Tenir donné au bras', OR, 'if (a === null || a.route || !tenirConvient(vue, a.x, a.y))', 'if (a === null || a.route)', ordres],
  ['Y1', 'la fiche de l\'objectif efface la question', CT, 'loupe = null; garderQuestion();\n        feuille = feuille && feuille.genre === \'objectif\'', 'loupe = null; question = null;\n        feuille = feuille && feuille.genre === \'objectif\'', ordres],
  ['Y9', 'le Tenir promis passe d\'une partie à la suivante', CT, '      if (v.tic < d.tic) continue;\n', '', ordres],
  ['Y16', 'les mesures de la toile ne suivent pas l\'échelle', TO, 'if (M.e !== e) {', 'if (M.e === 0) {', ordres],
  ['Y20', 'l\'épingle promise « d\'abord » le perd quand elle l\'a déjà', CT, 'refusDabord(v, n) !== JAMAIS && porteuse() !== n', 'refusDabord(v, n) !== JAMAIS', ordres],
  ['Y21', 'l\'Appel noté part encore « d\'abord » après une épingle posée', CT, '    if (dabordPromis()) appelsDus = appelsDus.map(a => (a.dabord === true ? { ...a, dabord: false } : a));\n', '', ordres],
  ['Y24', 'le Tenir promis à un Appel en route en pose un second', CT, '      if (appelEnRoute(d.x, d.y) !== null) { d.tic = v.tic; reste.push(d); }\n      else if', '      if', ordres],
  // E : l'écran sans se marcher dessus (164 h ; lot-s1-2c1b.md § 5)
  ['E1', 'le reste d\'une Poussée ne garde pas sa place', AN, 'o.x = p.x; o.y = p.y; o.l = Math.round(largeur(p.texte) * echelle);', 'o.x = -900; o.y = p.y; o.l = Math.round(largeur(p.texte) * echelle);', ecran],
  ['E2', 'la Poussée d\'une Route s\'écrit sur le rang de son jalon', AN, 'sortie.y -= (route ? SOMMET_JALON * echelle : SOMMET_EPINGLE)', 'sortie.y -= SOMMET_EPINGLE', ecran],
  ['E3', 'pendant une question, chaque numéro s\'écrit deux fois', LE, 'optionsRess.question = s.marques.length > 0;', 'optionsRess.question = false;', ecran],
  ['E4', '« en attente » se pose sur un flocon', RE, '(rang === 0 && couvre(o, p, lieu, propre))', '(rang === 0 && coupeUne(o, EVITES, K.nTrajet))', ecran],   // (motif revu, S1-2e : la flèche du cœur en marche reste libre avant un flocon)
  ['E5', '« Ton cœur ne reçoit rien » se colle à « Rompu ici »', RE, ' || (genre === \'faim\' && colle(o))', '', ecran],
  ['E6', 'la bulle de première rencontre prend le doigt', HU, 'box-shadow: 0 4px 18px rgba(0, 0, 0, 0.6); pointer-events: none; z-index: 3; }', 'box-shadow: 0 4px 18px rgba(0, 0, 0, 0.6); pointer-events: auto; z-index: 3; }', ecran],
  ['E7', 'sa croix redevient petite', HU, 'top: 0; min-width: calc(44px * var(--e, 1)); min-height: calc(44px * var(--e, 1));', 'top: 0; min-width: calc(24px * var(--e, 1)); min-height: calc(24px * var(--e, 1));', ecran],
  ['E8', 'elle couvre les puces de la feuille', HU, 'z.liste[6] = puces ? d.places.puces : null;', 'z.liste[6] = null;', ecran],
  ['E9', 'elle couvre la Route entre ses jalons', HU, 'if (u > x - 2 && u < x + l + 2 && v > y - 2 && v < y + h + 2) cachees += POIDS_LOIN;', '', ecran],
  ['E10', 'la bulle d\'une Route parle d\'un Appel', RC, 'a.valeur = P[c + EP_TYPE] === TYPES_EPINGLE.route ? 1 : 0;', 'a.valeur = 0;', ecran],
  ['E11', 'au portrait, la barre garde le texte fixe', HU, 'm.objectifVif = d.panneaux ? null : vifAuPortrait(', 'm.objectifVif = true ? null : vifAuPortrait(', ecran],
  ['E12', 'au portrait, la jauge ne se montre pas', HU, 'if (vif !== null) { montrer(obBarre, true); remplirBarre(vif.progres); }', '', ecran],
  // R : les raccourcis d'une lettre se coupent (WCAG 2.1.4)
  ['R1', 'coupés, une lettre donne encore un ordre', CT, 'if (!lettres && estCaractere(entree.code)) return false;', '', ecran],
  ['R2', 'coupés, rien ne pose la croix', CT, 'if (!lettres && croix === null && vue !== null && entree.maj === true && entree.code in FLECHES) { poserCroix(); return croix !== null; }', '', ecran],
  ['R3', 'coupés, Tab reste aux épingles', CT, 'function tabAuJeu() { return lettres && ', 'function tabAuJeu() { return ', ecran],
  ['R4', 'le choix ne se garde pas', RA, 'memoire.ecrire(CLE_RACCOURCIS, oui ? \'actifs\' : \'coupes\');', '', ecran],
  ['R5', 'la case annonce une lettre qui ne sert plus', BA, 'lettres ? f.c.lettre ?? \'\' : \'\'', 'f.c.lettre ?? \'\'', ecran],
  // T : les mots (164 h, 166 g)
  ['T1', 'le décompte dit « jeton »', A1, '`Appel libre dans ${Math.max(0, Math.ceil(tics / 10))} s`', '`jeton libre dans ${Math.max(0, Math.ceil(tics / 10))} s`', textes],
  ['T2', 'le deux-points passe à la ligne', TY, 'r = t.replace(/ (?=[;:!?»])/g, \'\\u00a0\')', 'r = t', textes],
  ['T3', 'l\'écran écrit un texte sans passer par là', HU, 'const m = document.createTextNode(insecable(t));', 'const m = document.createTextNode(t);', textes],
  ['T4', 'un mot de la carte non plus', LE, 'ctx.fillText(insecable(t), e.x, e.y);', 'ctx.fillText(t, e.x, e.y);', textes],
  ['T5', '« Passage ouvert » manque au lexique', LX, '\'Rien à tenir ici\', \'Passage ouvert\'],', '\'Rien à tenir ici\'],', textes],
  ['T6', 'la carte de défaite dit un nombre écrit d\'avance', 'src/interface/textes/fins.js', 'Azur a pressé ton cœur ${secondes(azur.pas)}, puis', 'Azur a pressé ton cœur 10 s, puis', textes],
  // M : la Morsure qui ne prendra rien, « Azur a faim », le prix et la durée (168 c et d, 169 b)
  ['M1', 'tout acte joue 15 s', FA, 'c !== null && c.type === \'mordre\' && F.refus === 0', 'c !== null && F.refus === 0', aveux],
  ['M2', 'l\'aperçu ne sait jamais ce qu\'elle prendra', FA, 'F.suite = mord || (C.suivi[0] > 0', 'F.suite = (C.suivi[0] > 0', aveux],
  ['M3', 'il le dit au bout d\'un pouls', FA, 'if (!rend && !coupe && F.joues >= FANTOME.prise) {', 'if (!rend && !coupe && F.joues >= FANTOME.tics) {', aveux],
  ['M4', 'le S pris avant l\'ordre compte', FA, 'evolution.morsure - F.pris0 - C.temoin.pris);', 'evolution.morsure);', aveux],
  ['M5', 'l\'écran le garde pour lui', HU, '${tient ? `${MORSURE_TIENT}\\n` : \'\'}', '', aveux],
  ['M6', 'il le dit avant de le savoir', HU, 'A[AA_RAISON] === 0 && A[AA_Y] > 0 && A[AA_K1] <', 'A[AA_RAISON] === 0 && A[AA_K1] <', aveux],
  ['M7', 'une cellule prise se dit « elle tient »', HU, 'export const CELLULE_PRISE = 0.3;', 'export const CELLULE_PRISE = 3;', aveux],
  ['M8', 'sa feuille ne dit pas qu\'Azur a faim', 'src/interface/feuille-azur.js', 'return M[VI_FAIM] === 1 && !(M[VI_RESTE] > 0) ? ligneFaimRivale(nomSouche(souche)) : null;', 'return null;', aveux],
  ['M9', 'elle le dit repue', 'src/interface/feuille-azur.js', 'return M[VI_FAIM] === 1 && !(M[VI_RESTE] > 0)', 'return !(M[VI_RESTE] > 0)', aveux],
  ['M10', 'le déplacement tait sa durée', HU, 'duree: apercu.duree, ', '', aveux],
  ['M11', 'une marche de faim dit « 0 S »', A2, 'cout > 0 ? `${entier(cout / 1000)} S', 'cout >= 0 ? `${entier(cout / 1000)} S', aveux],
  ['M12', '« ou éloigne-le » là où le cœur ne bouge pas', HU, 'ligne: part ? LIGNE_SORT_PART : LIGNE_SORT', 'ligne: LIGNE_SORT_PART', aveux],
  ['M13', 'il ne se dit nulle part', HU, 'ligne: part ? LIGNE_SORT_PART : LIGNE_SORT', 'ligne: LIGNE_SORT', aveux],
  // W : les deux gardes de contre-s1-2a3-b.md, n2' (169 c)
  ['W2', 'seule la première ligne de télégraphe est lue', CO, 'for (let a = 0; a < t.length; a++) if (t[a].genre === GENRES_INTENTION.sort && t[a].cible === id) return true;', 'for (let a = 0; a < 1; a++) if (t[a].genre === GENRES_INTENTION.sort && t[a].cible === id) return true;', coeur],
  ['W3', 'seule la première rivale est lue', CO, 'for (let o = 1; o < O.length; o++) {\n    if (o === id) continue;\n    const t = O[o].etatJ2.telegraphes;', 'for (let o = 1; o < 3; o++) {\n    if (o === id) continue;\n    const t = O[o].etatJ2.telegraphes;', coeur],
  // V : ce que les captures de la vraie page ont montré (tests/captures-s2c2.test.mjs)
  ['V1', 'la bande de l\'aperçu garde la hauteur d\'une ligne', J2, 'd.bandeFantome = h; poserBande();', 'poserBande();', captures],
  ['V2', 'au paysage, elle grandit vers le bas et [Confirmer] descend', HU, 'o.y = d.portrait ? Math.max(0, Math.min(q.y, bas - h)) : q.y + base - h;', 'o.y = q.y;', captures],
  ['V3', 'au portrait, la feuille reste sous l\'aperçu', J2, "attribut(hud, 'data-devis', m.fantome ? '1' : '0');", '', captures],   // (motif refondu, décision 254 b 1 : la feuille se cache, elle ne passe plus dessous)
  ['V4', 'le nom d\'une structure attend une bulle pour connaître les panneaux', J2, 'm.bulle != null || m.emergences?.length > 0', 'm.bulle != null', captures],
  ['V5', 'il se pose sur l\'Objectif', HU, 'F[11] = V !== null && V.objectif.h > 0 ? V.objectif : P.addition;', 'F[11] = P.addition;', captures],
  ['V6', '« Ton cœur ne reçoit rien » s\'écrit sur « Sort d\'Azur dans N s »', LE, 'for (let k = 0; k < annonces.length; k++) F[n++] = annonces[k];\n  for (let k = 0; k < s.vides.length; k++) F[n++] = s.vides[k];\n  const o = s.objectif;', 'for (let k = 0; k < s.vides.length; k++) F[n++] = s.vides[k];\n  const o = s.objectif;', captures],
  ['V7', 'la question couvre la cible qu\'elle demande', CT, 'if (Number.isFinite(c.x) && Number.isFinite(c.y)) garderAuDessus(camera, c.x + 0.5, c.y + 0.5, hFeuille());', '', captures],
  ['V8', 'les mots de la carte passent sous la feuille ouverte', HU, 'if (etat.feuille || etat.question) liste.push(d.places.feuille);', '', captures],
  ['V9', 'et sous la bande de l\'aperçu', HU, 'if (etat.fantome) liste.push(bandeDe(d));', '', captures],
  ['V10', 'un Appel parti reste compté libre', HU, 'm.bandeau, e.enVol | 0, ', 'm.bandeau, 0, ', captures],
  ['V11', 'un nombre quitte ses flocons', A1, '} mange sur ${n === 1 ? \'un seul flocon\' : `${n}\\u00a0flocons`}.`;', '} mange sur ${n === 1 ? \'un seul flocon\' : `${n} flocons`}.`;', captures],   // (décision 253 d ; avant : « son « S » », dans « encore 57 S »)
  ['V12', 'un nom coupé à demi par un panneau s\'écrit quand même', HU, 'if (coupePanneaux(b, places) || coupePosees(b, liste, n))', 'if (coupePosees(b, liste, n))', captures],
  ['V13', '« Pont » s\'écrit sur « Tronc »', HU, 'if (coupePanneaux(b, places) || coupePosees(b, liste, n))', 'if (coupePanneaux(b, places))', captures],
  ['V14', 'un nom couvre la pointe de son voisin, qui n\'a plus de place', HU, '(couvrePointe(b, actives, k, camera) ? 1 : 0)', '0', captures],
  ['V15', 'les quatre côtés pris, un nom se tait', HU, 'if (c === PLACES_PUCE.length && ((choisie >= 0 && moindre < SUR_COEUR) || !sous)) break;', 'if (c === PLACES_PUCE.length) break;', captures],
  ['V16', 'les mots de la carte passent sous les puces de la feuille', HU, 'if (etat.feuille && Array.isArray(etat.feuille.puces) && etat.feuille.puces.length > 0) liste.push(d.places.puces);', '', captures],
  ['V17', 'et sous l\'Objectif', HU, 'if (V.objectif.h > 0) liste.push(V.objectif);', '', captures],
  ['V18', 'et sous la Menace', HU, 'if (V.menace.h > 0) liste.push(V.menace);', '', captures],
  ['V19', 'au portrait, « Azur va dévorer », sans plus', J2, 'm.menace.genre === \'sort\' && d.portrait && !d.panneaux', 'false', captures],
  ['V20', 'un refus s\'écrit sur cette plaque', HU, 'd.alerte ? d.alerte.y + d.alerte.h + ECART : 100', '100', captures],
  ['V21', 'au portrait, « Ton cœur ne reçoit rien » s\'écrit sur « Sort d\'Azur »', LE, 'if (annonces.length + vides.length > 0) cederAuxAnnonces(sortie, t, annonces, echelle, eviterBulle);', '', captures],
  ['V22', 'une étiquette sans place reste sous la feuille', LE, 'if (ecarter(E, F, n, AUCUNE_BOITE, pas) && !sousPlace(E, eviter)) F[n++] = E;', 'if (ecarter(E, F, n, AUCUNE_BOITE, pas)) F[n++] = E;', captures],
  ['V23', 'les panneaux ne se mesurent pas pour les mots de la carte', HU, 'm.motsCarte = etiquettes.length > 0;', 'm.motsCarte = false;', captures],
  ['V24', 'au portrait, l\'étiquette de l\'objectif reste sous la feuille', LE, 'if (sousPlace(E, eviterBulle)) E.cachee = true;', '', captures],
  ['V25', 'le trait d\'Azur barre les mots de la carte', LE, 'if (s.azur) etiquetteAzur(s.azur);', 'if (s.azur) { anneauAzur(s.azur); etiquetteAzur(s.azur); }', captures],
  ['V26', 'la puce choisie laisse voir le corps au travers', HU, 'const ENFONCE = `background: ${COULEURS_BARRE.fondArmee};', 'const ENFONCE = `background: rgba(214, 170, 60, 0.5);', captures],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2c2.mjs <copie> [--json] [--seules=A1,Y9,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2c2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
