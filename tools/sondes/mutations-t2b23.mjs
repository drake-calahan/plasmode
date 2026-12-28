// PLASMODE v2 — les mutations du lot T2b-23, « la merci tient parole » (décision 260 d ; docs/v2/s1/lot-t2b-23.md), sur le modèle de mutations-t2b2.mjs.
// R : la règle, un cœur que ta pression va tuer se rend ; D : le compte à rebours, la plus proche des deux fins ; V : l'Objectif et ses deux voies ; L : la plaie sur la carte ; C : ce que la règle relève pour la carte de fin ;
// F : la carte de fin ; H : à 0:00, une merci ouverte retient la fin (décision 262) ; G : pendant sa merci, rien d'autre que ton choix ne le tue (décision 274).
// Relevé : docs/v2/s1/releves/t2b23-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b23.mjs <copie> [--json] [--seules=R1,D2,…]
//         node tools/sondes/mutations-t2b23.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const TR = 'src/logique/traiter.js', KO = 'src/logique/coeur.js', CR = 'src/logique/croissance.js', PH = 'src/logique/rivales/phage.js', CP = 'src/logique/coups.js', TM = 'src/logique/trame.js', TF = 'src/logique/trame-format.js', FR = 'src/interface/front.js', PS = 'src/interface/pression.js', TX = 'src/interface/textes/acte1.js', TS = 'src/interface/textes/signes.js',
  RE = 'src/interface/textes/ressenti.js', VI = 'src/interface/vivres-azur.js', PL = 'src/interface/plaies.js', SI = 'src/interface/signes.js', PR = 'src/interface/premieres.js', QC = 'src/interface/ce-qui-a-compte.js', FI = 'src/interface/textes/fins.js',
  RG = 'src/logique/lieux/regle.js', OB = 'src/logique/lieux/objectifs.js', HU = 'src/interface/hud.js', EJ = 'src/interface/ecran-j2.js', CO = 'src/interface/controle.js', VE = 'src/interface/vue-ecran.js',
  zero = ['tests/horloge-262.test.mjs'], montre = ['tests/horloge-ecran-262.test.mjs'],
  tient = ['tests/merci-tient-260.test.mjs'], garde = ['tests/merci-garde-274.test.mjs'], rebours = ['tests/merci-compte-260.test.mjs'], voies = ['tests/merci-voies-260.test.mjs'], plaie = ['tests/plaie-260.test.mjs'], carte = ['tests/carte-fin-260.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // R : la règle
  ['R1', 'aucun cœur ne se rend', TR, 'const rendu = presse === 1 && seRend(monde, O[o], O[q], c) ? MERCI.pas : 0;', 'const rendu = 0;', tient],
  ['R2', 'le tien aussi se rendrait à elle', TR, 'return o.joueur && !q.joueur && dm > 0 &&', 'return dm > 0 &&', tient],
  ['R3', 'il se rend sans que tu puisses choisir', TR, 'monde.m[c] - dm <= q.P.mMort && choixOuvert(monde, q);', 'monde.m[c] - dm <= q.P.mMort;', tient],
  ['R4', 'il se rend un pas trop tard', TR, 'monde.m[c] - dm <= q.P.mMort', 'monde.m[c] <= q.P.mMort', tient],
  ['R5', 'à ta merci, le contact l\'use encore', TR, '      garder(monde, O[q], h, c);   // (274', '      // (274', tient],
  ['R6', 'le pas qui le met à ta merci le blesse', TR, '      garder(monde, O[q], h, c);   // (274', '      if (!M.some(l => l.fin === tic + MERCI.duree)) garder(monde, O[q], h, c);   // (274', tient],
  ['R7', 'l\'écran annonce encore sa mort', TR, 'T.cDm[c] = 0; monde.contactN[c] = 255; }', 'T.cDm[c] = 0; }', tient],
  ['R8', 'déjà épargnée, elle se rend pour rien', TR, "(acteOuvert(monde, 'epargner') && org.etatJ2.epargnee !== true)", "acteOuvert(monde, 'epargner')", tient],
  // G : à ta merci, rien d'autre que ton choix ne le tue (décision 274)
  ['G1', 'un cœur affamé meurt pendant sa merci', KO, 'const attend = meurt & (1 - bouge) & (tenu(monde, orgs[id], h) ? 1 : 0);', 'const attend = 0;', garde],
  ['G2', 'sa cellule reste derrière lui quand il se réfugie', KO, 'const attend = meurt & (1 - bouge) & (tenu', 'const attend = meurt & (tenu', garde],
  ['G3', 'l\'enterrement ne lit pas qu\'elle attend', CR, 'if (mourante[morts[a]] === 1) mourir(monde, org, morts[a]); }', 'mourir(monde, org, morts[a]); }', garde],
  ['G4', 'le Phage le tue', PH, 'if (mourante[i] === 0) continue;   // (décision 274', '// (décision 274', garde],
  ['G5', 'sous un Pacte, une troisième rivale le tue', TR, '      garder(monde, O[q], h, c);   // (274', '      if (T.unPacte === 0) garder(monde, O[q], h, c);   // (274', garde],
  ['G6', 'une troisième rivale le dévore', TR, "if (acte === 'devorer' && !monde.organismes[o].joueur && choixAttendu(monde, q, monde.tic))", 'if (false)', garde],
  ['G7', 'elle ne le dévore plus jamais, même sans ta merci', TR, '!monde.organismes[o].joueur && choixAttendu(monde, q, monde.tic)', '!monde.organismes[o].joueur', garde],
  ['G8', 'ton Dévorer est refusé aussi', TR, "acte === 'devorer' && !monde.organismes[o].joueur && choixAttendu", "acte === 'devorer' && choixAttendu", garde],
  ['G9', 'un cœur provisoire fond avant ton choix', KO, ' || tenu(monde, org, p)) continue;', ') continue;', garde],
  ['G10', 'un autre cœur qui fond lui prend sa merci', KO, 'if (l.org === org.id && l.coeur >= p) l.coeur =', 'if (l.org === org.id && l.coeur === p) l.coeur =', garde],
  ['G11', 'il tient sans que tu puisses choisir', TR, 'return t && choixOuvert(monde, org);', 'return t;', garde],
  ['G12', 'un compte commencé suffit à le tenir', TR, 'M[a].coeur === h && M[a].fin >= 0 && monde.organismes[M[a].attaquant]?.joueur === true', 'M[a].coeur === h && monde.organismes[M[a].attaquant]?.joueur === true', garde],
  ['G13', 'la merci d\'une autre le tient aussi', TR, 'M[a].fin >= 0 && monde.organismes[M[a].attaquant]?.joueur === true', 'M[a].fin >= 0', garde],
  // D : le compte à rebours
  ['D1', 'le compte à rebours dit toujours six pas', PS, 'Math.min(pas - n, pasAvantMort(vue, h, ici))', 'pas - n', rebours],
  ['D2', 'une cellule meurt à zéro', FR, 'export const MASSE_MORTE = 0.08;', 'export const MASSE_MORTE = 0;', rebours],
  ['D3', 'la mort dite un pas trop loin', FR, 'Math.ceil(m / (PERTE * exces))', 'Math.ceil(m / (PERTE * exces)) + 1', rebours],
  ['D4', 'la fin que dit le pouls ne compte plus', FR, 'Math.max(n - PAR_POULS + 1, Math.ceil', 'Math.max(Math.ceil', rebours],
  ['D5', 'un compte qui redescend a une fin', PS, 'if (etat.sens > 0 && n < pas) etat.dans', 'if (n < pas) etat.dans', rebours],
  ['D6', 'le mot de la carte dit les six pas', TS, 'p.sens > 0 ? versMerci(p.dans)', 'p.sens > 0 ? versMerci(p.pas - p.compte)', rebours],
  ['D7', 'sa phrase dit les six pas', RE, "p.dans > 0 && p.dans < p.pas - p.compte ? ` Il cède", "false ? ` Il cède", rebours],
  // V : l'Objectif
  ['V1', 'l\'autre voie sans son état', VI, 'p.etape = autreVoie(vue, s.flocons === 0 ? 0 : compter(s.montres), dans);', '', voies],
  ['V2', 'pressé, l\'autre voie est encore de le presser', VI, 'if (compte > 0 && !faim && flocons > 0 && sensDuCompte(V) === 0) return AFFAMER(flocons);', '', voies],
  ['V3', 'caché, on dit que tu ne le touches pas', VI, 'if (coeurCache(vue)) return PRESSER(1);', '', voies],
  ['V4', 'tes cellules le touchent, et rien ne le dit', VI, 'if (R[PR_PRESSE] !== 1) return PRESSER(3, R[PR_FORCE], R[PR_TENUE]);', '', voies],
  ['V5', 'à ta merci, l\'Objectif parle encore de presser', VI, 'if (compte >= pas) return CHOISIR_MERCI;', '', voies],
  ['V6', 'il va céder, et la voie ne le dit pas', VI, 'return dans > 0 && dans < pas - compte ? PRESSER(5, dans) : PRESSER(4);', 'return PRESSER(4);', voies],
  ['V7', 'il va céder, et la première ligne dit six', VI, 'p.condition = CEDE(compte, pas, 1, dans);', '', voies],
  ['V8', 'au téléphone, presser ne se dit plus', VI, '| (loinDeLui(vue) ? 128 : 0)', '', voies],
  ['V9', 'au téléphone, le compte dit six', VI, '| (pression !== null ? pression.dans << 8 : 0)', '', voies],
  ['V10', 'ce qui la mène à 0:00 ne se dit plus', TX, 'export const etatFlocons = (n, avant = false, table = false) => (table ?', 'export const etatFlocons = (n, avant = false, table = false) => (false ?', voies],
  ['V11', '« 6 » finit une ligne et « s » commence l\'autre', TX, 'ne mange plus : ${pas}\\u00a0s de suite', 'ne mange plus : ${pas} s de suite', voies],
  ['V12', 'elle a assez, et il ne lui en « reste » plus qu\'un ne se dit pas', TX, '(n === 1 ? (avant ?', '(n === 1 ? (false ?', voies],
  ['V13', 'elle n\'en a jamais eu qu\'un, et il lui en « reste » un', TX, '(n === 1 ? (avant ?', '(n === 1 ? (true ?', voies],
  ['V14', 'au téléphone, son dernier flocon ne se dit pas quand il durera', TX, 'table ? (flocons === 1 && avant ?', 'table ? (false ?', voies],
  ['V15', 'au téléphone, « plus qu\'un » dit d\'une souche qui n\'en a jamais eu deux', TX, 'table ? (flocons === 1 && avant ?', 'table ? (flocons === 1 ?', voies],
  // L : la plaie
  ['L1', 'une plaie ne se voit pas', SI, 'plaies.tracer(ctx, camera, e, C.plaie);', '', plaie],
  ['L2', 'le sol sous une cellule est haché', PL, '|| proprio[i] !== 0 ||', '||', plaie],
  ['L3', 'le sol que tu ne vois pas est haché', PL, '|| revele[i] !== 1) continue;', ') continue;', plaie],
  ['L4', 'la plaie dit l\'heure d\'une autre', PL, 'if (d < pres || (d === pres && T[b + 3] > fin))', 'if (T[b + 3] > fin)', plaie],
  ['L5', 'de deux plaies, la première à se fermer', PL, '(d === pres && T[b + 3] > fin)', '(d === pres && T[b + 3] < fin)', plaie],
  ['L6', 'une trame relue double le sol', PL, 'lue = vue; tic = vue.tic; cases.n = 0;', 'lue = vue; tic = vue.tic;', plaie],
  ['L7', 'une plaie de 36 s dit 30 s', TS, "rebours('Plaie fermée', DUREE_PLAIE / 10)", "rebours('Plaie fermée')", plaie],
  ['L8', 'le mot court s\'efface à la seconde image', SI, 'if (o.courte) enPlace(o, court,', 'if (o.courte && !o.montree) enPlace(o, court,', plaie],
  ['L9', 'au téléphone, la forme longue', SI, 'long > camera.largeurEcran / PART_PLAIE ||', '', plaie],
  ['L10', 'la forme longue, loin de sa plaie', SI, ' || (!o.courte && !tientLa(o, long, aTable))', '', plaie],
  ['L11', 'le mot d\'une plaie passe devant les autres', SI, 'azur(); mange(false); motsPlaies();', 'azur(); mange(false);', plaie],
  ['L12', 'la souris n\'en dit rien', SI, '?? cercleSous(x, y) ?? plaieSous(x, y) ??', '?? cercleSous(x, y) ??', plaie],
  ['L13', 'sa première fois ne se dit pas', SI, "o.genre === 'plaie' ? PLAIE : ", '', plaie],
  ['L14', 'le signe neuf décale les bits de la campagne', PR, "'mur', 'grise', 'plaie']);", "'plaie', 'mur', 'grise']);", plaie],
  ['L15', 'la page « Les signes » la nomme sans la montrer', 'src/interface/legende-signes.js', '  plaie: c => hacherSol(c, SOL_FERME, SOL_FERME.length, 6, CADRE, 1, C.plaie),\n', '', ['tests/signes-clavier-204.test.mjs']],
  ['L16', 'le titre de sa bulle compte à rebours', PR, "titreBulle(cle, souche) ?? (o.nom === 'mot' ? o.texte : null);", "(o.nom === 'mot' ? o.texte : titreBulle(cle, souche));", ['tests/titres-t2b20.test.mjs']],
  ['L17', 'elle n\'a pas de titre', 'src/interface/textes/titres.js', ' plaie: () => TITRE_PLAIE,', '', ['tests/titres-t2b20.test.mjs']],
  // C : le relevé
  ['C1', 'une parade se compte comme une coupe', CP, 'if (paree) { C.parades++; C.pareesTuees += cellules; }', '', carte],
  ['C2', 'toute coupe pendant son annonce est une parade', CP, 'monde.travail.portait[0] === 1 && tient(monde, cible) === 0;', 'monde.travail.portait[0] === 1;', carte],
  ['C3', 'la même annonce, parée deux fois', CP, 'cellules > 0 && monde.travail.portait[0] === 1 && tient(monde, cible) === 0;', 'cellules > 0 && cible.etatJ2.coupe.porteuse >= 0 && tient(monde, cible) === 0;', carte],
  ['C4', 'coupée de son cœur, elle porterait encore', CP, 'if (reliee === 0) return 1;', 'return 1;', carte],
  ['C5', 'un reste gris a un chemin à perdre', CP, 'if (reliee === 0) return 1;', '', carte],
  ['C6', 'une parade utile est une coupe', CP, 'paree ? GENRES_COUP.parade : GENRES_COUP.coupe', 'GENRES_COUP.coupe', carte],
  ['C7', 'ta Morsure ne compte pas ce qu\'elle tue', CP, 'org.etatJ2.coups.mordues += nb;', '', carte],
  ['C8', 'un compte neuf garde la faim du précédent', CP, 'C.faims[a] = 0; C.mordus[a] = 0;', 'C.mordus[a] = 0;', carte],
  ['C9', 'un compte neuf garde la Morsure du précédent', CP, 'C.faims[a] = 0; C.mordus[a] = 0;', 'C.faims[a] = 0;', carte],
  ['C10', 'il a cédé, et la règle n\'en dit rien', CP, '(reel < MERCI.pas ? CJ_CEDE : 0) |', '', carte],
  ['C11', 'une Morsure venue à la fin a tout fait', CP, 'C.mordus[a] > 0 && 2 * C.mordus[a] >= reel', 'C.mordus[a] > 0', carte],
  ['C12', 'une Morsure loin de son cœur le presse', CP, 'mord |= (cou[i] >> q) & 1; }\n  C.mordus', 'mord = 1; }\n  C.mordus', carte],
  ['C13', 'une colonne déborde sur l\'autre', TF, '(a < 4095 ? a : 4095) |', 'a |', carte],
  ['C14', 'la trame oublie ta Morsure', TM, 'coupsEnTrame(C.fortGenre, C.mordues, 0)', 'coupsEnTrame(C.fortGenre, 0, 0)', carte],
  // F : la carte
  ['F1', '« Tes 7 coupes »', QC, 'C[CJ_COUPES] - s.parades;', 'C[CJ_COUPES];', carte],
  ['F2', 'les cellules des parades restent aux coupes', QC, 'tueesDe(C) - pareesTueesDe(C);', 'tueesDe(C);', carte],
  ['F3', 'une parade utile rend une coupe utile', QC, 'utilesDe(C) - s.paradesUtiles;', 'utilesDe(C);', carte],
  ['F4', 'les parades ne se disent pas', FI, 'if (P > 0) l.push(', 'if (false) l.push(', carte],
  ['F5', 'ce que ta Morsure a tué ne se dit pas', FI, 'if (M > 0 && l.length === dejaDit) l.push(`${mordu}.`);', '', carte],
  ['F6', 'ta Morsure est dite deux fois', FI, 'if (M > 0 && l.length === dejaDit)', 'if (M > 0)', carte],
  ['F7', 'une parade qui l\'a affamée est dite une coupe', FI, "compte.parParade ? 'parade' : 'coupe'", "'coupe'", carte],
  ['F8', 'l\'heure de ta parade passe à une coupe', FI, '&& !compte.forteMorsure && !compte.forteParade;', '&& !compte.forteMorsure;', carte],
  ['F9', '« 6 s » d\'un cœur qui a cédé avant', FI, 'if ((merci & CJ_CEDE) !== 0) return', 'if (false) return', carte],
  ['F10', 'ta Morsure absente de la première ligne', FI, 'mord = (merci & CJ_MORD) !== 0;', 'mord = false;', carte],
  ['F11', 'il a cédé, et la carte crédite la faim', FI, 'azur.siege && (azur.compte.merci & CJ_CEDE) === 0 &&', 'azur.siege &&', carte],
  // H : à 0:00, une merci ouverte retient la fin du lieu (décision 262)
  ['H1', 'la merci refermée, le lieu ne finit plus', RG, 'tic >= L.fin - 1', 'tic === L.fin - 1', zero],
  ['H2', 'à 0:00, la merci ne retient rien', RG, 'else if (a0 === 0) perdre(', 'else perdre(', zero],
  ['H3', 'répondu dans la dernière seconde, c\'est perdu', RG, 'if (a0 === 1) evaluer(monde, L, org); else if', 'if', zero],
  ['H4', 'La lampe attend aussi une réponse', OB, 'if (o === null || o.type !== \'rivale\') return 0;\n  const az', 'if (o === null) return 0;\n  const az', zero],
  ['H5', 'une merci ouverte après 0:00 prolonge le lieu', TR, 'l.fin >= 0 && l.fin <= t + MERCI.duree', 'l.fin >= 0', zero],
  ['H6', 'la merci d\'une autre rivale le retient aussi', TR, 'l.org === q && monde.organismes[l.attaquant].joueur && l.fin', 'l.org === q && l.fin', zero],
  ['H7', 'retenu sans rien à choisir', TR, 'l.coeur < org.etat.coeurs.length) return choixOuvert(monde, org);', 'l.coeur < org.etat.coeurs.length) return true;', zero],
  ['H8', 'son cœur mort, le lieu attend encore', TR, 'l.fin <= t + MERCI.duree && l.coeur >= 0 && l.coeur < org.etat.coeurs.length', 'l.fin <= t + MERCI.duree', zero],
  ['H9', 'un compte qui monte retient la fin', TR, '&& l.fin >= 0 && l.fin <= t + MERCI.duree', '&& l.fin <= t + MERCI.duree', zero],
  ['H10', 'l\'écran l\'annonce une seconde trop tard', HU, 'p.retenu = reste < 10;', 'p.retenu = reste <= 0;', montre],
  ['H11', 'à 0:00, « le lieu est perdu »', HU, 'p.issue = p.retenu ? \'\' : ISSUE_RETENUE;', '', montre],
  ['H12', 'une ligne de plus à 0:00', HU, 'p.issue = p.retenu ? \'\' : ISSUE_RETENUE;', 'p.issue = ISSUE_RETENUE;', montre],
  ['H13', 'une merci qui se referme avant 0:00 y décide aussi', HU, '&& M[b + ME_FIN] >= fin && M[b + ME_FIN] > vue.tic', '&& M[b + ME_FIN] > vue.tic', montre],
  ['H14', 'la merci d\'Azur sur ton cœur le dit aussi', HU, 'M[b + ME_ATTAQUANT] === JOUEUR && M[b + ME_FIN] >= fin', 'M[b + ME_FIN] >= fin', montre],
  ['H15', 'à La lampe, ta réponse décide', HU, 'id === OBJECTIFS.rivale && merciAZero(', 'merciAZero(', montre],
  ['H16', 'au téléphone, l\'écran ne le dit pas', VI, 'if (p.retenu === true) {', 'if (false) {', montre],
  ['H17', 'le panneau de la merci ne répond pas', EJ, '=== \'merci\') controle.bouton(\'merci\');', '=== \'merci\') ;', montre],
  ['H18', 'tout panneau de menace ouvre la feuille', EJ, 'if (menace.getAttribute(\'data-genre\') === \'merci\') controle', 'controle', montre],
  ['H19', 'il jette l\'aperçu en attente', CO, '      case \'merci\': {\n        if (fantome || pioche ||', '      case \'merci\': {\n        if (pioche ||', montre],
  ['H20', 'la Lame reste armée sous la feuille', CO, 'rangerLame(); loupe = null; garderQuestion(); feuille = { genre: \'traiter\', org: l.org', 'loupe = null; garderQuestion(); feuille = { genre: \'traiter\', org: l.org', montre],
  ['H21', 'la carte de fin ne dit pas 0:00', FI, 'azur.retenue === true ?', 'false ?', montre],
  ['H22', 'toute merci passée se dit à 0:00', VE, 's.retenue = vue.objectif[OB_FIN] >= 0 && vue.tic >= vue.objectif[OB_FIN];', 's.retenue = true;', montre],
  ['H23', 'la partie dure plus que son lieu', EJ, 'fini >= 0 ? Math.min(carte.tic + 1, fini) : carte.tic + 1', 'carte.tic + 1', montre],
  ['H25', 'au téléphone couché, le panneau couvre [Dévorer]', EJ, 'montrer(menace, !!m.menace && !repond);', 'montrer(menace, !!m.menace);', montre],
  ['H26', 'son aperçu ouvert, le panneau revient dessus', EJ, " || etat?.fantome?.acte === 'devorer' || etat?.fantome?.acte === 'epargner');", ');', montre],
  ['H27', 'la feuille de la merci cache toute menace', EJ, "m.menace && m.menace.genre === 'merci' && ((", 'm.menace && ((', montre],
  ['H28', 'au téléphone couché, la feuille monte sur l\'Objectif', HU, '.hud .feuille-j2[data-cartes="1"][data-serre="1"] { row-gap: 3px; padding-top: 4px; }\n', '', montre],
  ['H29', 'elle se serre à toute taille', EJ, "attribut(duHud.feuille, 'data-serre', d.serre ? '1' : '0');", "attribut(duHud.feuille, 'data-serre', '1');", montre],
  ['H30', 'au portrait, le panneau qui la rouvre est plus bas qu\'un bouton', HU, '.hud .menace[data-genre="merci"]:not(.u1) { min-height: 44px; }\n', '', montre],
  ['H24', 'au téléphone, le doigt traverse la barre', HU, '.hud .menace[data-genre="merci"] { pointer-events: auto; ', '.hud .menace[data-genre="merci"] { ', montre],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b2.mjs <copie> [--json] [--seules=P1,S2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b2 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
