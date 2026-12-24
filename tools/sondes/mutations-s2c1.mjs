// PLASMODE v2 — les mutations de la barre d'ordres, première moitié (tâche S1-2c1, décision 161 a, b, c, e, f, g, i ;
// docs/v2/s1/lot-s1-2c1.md), et de la barre sous la décision 163 (V ; tâche S1-2c1b), sur le modèle de mutations-160.mjs.
//
// Usage : node tools/sondes/mutations-s2c1.mjs <copie> [--json] [--seules=A1,R2,…]
//         node tools/sondes/mutations-s2c1.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RC = 'src/interface/rencontres.js', TX = 'src/interface/textes/ordres.js';
const OR = 'src/interface/ordres.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', BA = 'src/interface/barre.js', TO = 'src/interface/trace-ordres.js', PR = 'src/jeu/principal.js', LE = 'src/interface/lentilles.js', RE = 'src/interface/ressenti.js', SE = 'src/interface/selection.js', OF = 'src/interface/offre.js';
const table = ['tests/ordres-s2c1.test.mjs'], ecran = ['tests/barre-s2c1.test.mjs'], posee = ['tests/route-ecran-s2c1.test.mjs'], bulle = ['tests/rencontres-u1.test.mjs'], corr = ['tests/corrections-s2c1.test.mjs'], viser = ['tests/barre-163.test.mjs'], AU = 'src/interface/automates/ecran.js', epaisse = ['--test-name-pattern=164 \\(a\\)', 'tests/robot-ecran-j2.test.mjs'], partie = ['--test-name-pattern=sous les règles de S1', 'tests/automate-ecran-lieux-j2.test.mjs'], alloc = ['tests/ecran-allocations.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : les cases et leurs visées
  ['A1', 'une place réservée se rend aux autres', OR, 'if (!c.reserve.some(n => notions.includes(n))) continue;', 'if (!notions.includes(c.notion)) continue;', table],
  ['A2', 'la barre naît à l\'Éveil, qui n\'a que l\'Appel et « d\'abord »', OR, 'return utile ? places : SANS_BARRE;', 'return places;', table],
  ['A3', '[Relier], sans règle d\'écran, se montre', OR, 'const ouverte = c.ecrite && notions.includes(c.notion);', 'const ouverte = notions.includes(c.notion);', table],
  ['A4', '[Tenir] sur un flocon déjà appelé prend un second jeton', OR, 'if (r < 0 && convient && c.typeAppel === \'gisement\') r = epingleDuFlocon(vue, c.x, c.y);', '', table],
  ['A5', '[D\'abord] sur une cible neuve pose un Appel qui ne passe pas d\'abord', OR, '{ commande: appeler(c), dabord: true }', '{ commande: appeler(c) }', table],
  ['A6', '[Tenir] accepte le sol nu', OR, 'if (convient) {\n', 'if (c !== null) {\n', table],
  // O : un ordre armé
  ['O1', 'une cible refusée désarme l\'ordre', CT, '    if (r.refus !== null) {\n', '    if (r.refus !== null) {\n      if (r.refus.cle !== \'jalon\') arme = null;\n', table],
  ['O2', 'un ordre armé vaut deux fois', CT, 'const { type, ...c } = r.commande;\n    oublierOrdre();', 'const { type, ...c } = r.commande;', table],
  ['O3', 'armer une case laisse la feuille ouverte', CT, 'fermerTout(); questionGardee = null; oublierOrdre();', 'questionGardee = null; oublierOrdre();', table],
  ['O4', 'la case armée retouchée ne désarme pas', CT, 'else if (!meme && nom !== \'appel\') arme = nom;', 'else if (nom !== \'appel\') arme = nom;', table],
  ['O5', 'la pioche laisse armer', CT, 'if (pioche !== null || !(cases.includes(nom)', 'if (!(cases.includes(nom)', table],
  ['O6', 'une case fermée dans le lieu s\'arme', CT, 'if (pioche !== null || !(cases.includes(nom) || (nom === \'lame\' && ouverte(\'coupe\')))) return false;', 'if (pioche !== null) return false;', table],
  ['O7', 'la bulle d\'une cible refusée s\'en va au toucher', CT, 'else if (genre !== \'croix\') { viserEn(sx, sy);', 'else if (genre === \'\') { viserEn(sx, sy);', table],
  ['O8', 'au doigt, elle reste après sa cause', CT, 'pointe.refus = genre === \'doigt\';', 'pointe.refus = false;', table],
  ['O9', 'la ligne d\'aide se coupe dans le prix', TX, '\'1\\u00a0Appel\'', '\'1 Appel\'', table],
  // R : la Route
  ['R1', 'un jalon refusé compte', OR, 'if (j.cause !== null) return refuse(', 'if (j.cause === undefined) return refuse(', table],
  ['R2', 'le dernier jalon retouché n\'envoie pas', OR, '{ envoi: true, ...a }', 'a', table],
  ['R3', 'un cinquième jalon s\'ajoute', OR, 'if (n >= JALONS_MAX) return refuse(', 'if (n > JALONS_MAX) return refuse(', table],
  ['R4', 'une Route d\'un seul jalon part', CT, 'if (jalons.length < JALONS_MIN) { dire(\'routeCourte\'); return false; }', '', table],
  ['R5', 'Retour arrière n\'ôte rien', CT, 'jalons = jalons.length > 1 ? jalons.slice(0, -1) : SANS_JALON; jalonRefuse = null;', 'jalonRefuse = null;', table],
  ['R6', 'Maj relâchée range la Route au lieu de l\'envoyer', CT, 'if (jalons.length > 0) envoyer(); else arme = null;', 'arme = null;', table],
  ['R7', 'la question refusée perd la Route', CT, 'if (q !== null && q.ordre === \'route\') {', 'if (q === undefined) {', table],
  ['R8', 'une Route commencée se range sans un mot', CT, 'oublierOrdre(); if (commencee) dire(\'routeRangee\');', 'oublierOrdre();', table],
  // C : la croix du clavier
  ['C1', 'Maj et les flèches ne mènent la croix que d\'une cellule', CT, 'const pas = maj ? PAS_CROIX_MAJ : PAS_CROIX;', 'const pas = PAS_CROIX;', table],
  ['C2', 'la croix sort du lieu', CT, 'x: Math.min(vue.W - 1, Math.max(0, croix.x + dx * pas))', 'x: croix.x + dx * pas', table],
  ['C3', 'la vue ne suit pas la croix hors de l\'écran', CT, 'viser(camera, { cx: croix.x + 0.5, cy: croix.y + 0.5 });', ';', table],
  // Q : la question qui se referme seule
  ['Q1', 'la question se referme sans un mot', CT, 'question = null; poster(q); dire(\'ordreServi\');', 'question = null; poster(q);', table],
  ['Q2', 'l\'ordre qui attendait la question se perd', CT, 'question = null; poster(q); dire(\'ordreServi\');', 'question = null; dire(\'ordreServi\');', table],
  ['Q3', 'la Morsure servie ne le dit pas', CT, 'if (fantome !== null) dire(\'morsureServie\');', '', table],
  // D : la disposition
  ['D1', 'les cases du portrait descendent sous 54 px', HU, 'CASE_MIN = 54', 'CASE_MIN = 40', ecran],
  ['D2', 'la carte ne sait pas que la barre la couvre', HU, 'marges: { ...marges, bas } };', 'marges };', ecran],
  ['D3', 'la feuille du portrait passe sous la barre', HU, 'Math.max(0, y - ECART_CASE - bas - b)', 'Math.max(0, H - bas - b)', ecran],
  ['D4', 'la ligne d\'aide se pose sur la barre', HU, 'places.carnet = rect(c.x, y - ECART - c.h, c.l, c.h);', 'places.carnet = rect(c.x, y, c.l, c.h);', ecran],
  ['D5', 'la question garde la hauteur de la feuille : son troisième choix se coupe', HU, 'const hq = Math.max(places.feuille.h, hauteurQuestion(e))', 'const hq = places.feuille.h', ecran],
  ['D6', 'la consigne d\'un ordre garde la largeur de la ligne du carnet', HU, 'places.aide = rect(Math.round((L - la) / 2), places.carnet.y, la, places.carnet.h);', 'places.aide = places.carnet;', ecran],
  ['D7', 'au portrait, pendant la question, la ligne du carnet s\'écrit sur les boutons', HU, 'if (coupePlace(q.x, q.y, q.l, q.h, b) !== 0) q.y = b.y - ECART - p.h;', '', ecran],
  // W : la barre dans la page
  ['W1', '[Route] ne devient pas [Envoyer]', BA, 'envoi = arme === \'route\' && etat.jalons.length > 0;', 'envoi = false;', ecran],
  ['W2', 'la lettre de la touche se lit au doigt', BA, 'montrer(f.touche, etat.clavier === true && f.c.lettre !== null);', 'montrer(f.touche, f.c.lettre !== null);', ecran],
  ['W3', 'un lecteur d\'écran ne sait pas quelle case est armée', BA, 'n === arme ? \'true\' : \'false\'', '\'false\'', ecran],
  ['W4', '[Annuler] a la taille de son mot', BA, 'annuler.style.minWidth = \'44px\'; annuler.style.minHeight = \'44px\';', '', ecran],
  ['W5', 'le rang de la barre prend le toucher entre ses cases', BA, 'racine.style.cssText = \'pointer-events: none\';', '', ecran],
  ['W6', 'la barre reste sous la pioche', BA, 'montrer(racine, !cachee);', '', ecran],
  ['W7', '« Aucun Appel : touche un endroit » parle pendant un ordre armé', HU, 'const corps = ligneRefus === null && !ordreEnCours(e) ?', 'const corps = ligneRefus === null ?', ecran],
  ['W8', '« Un Appel s\'est libéré » a la couleur d\'un refus', 'src/interface/ecran-j2.js', 'm.refus == null || m.nouvelle === true', 'm.refus == null', ecran],
  // T : la toile
  ['T1', 'un jalon refusé se montre sans sa cause', TO, 'refus.x, refus.y, t.texteRefus);', 'refus.x, refus.y, null);', ecran],
  ['T2', 'le chemin d\'une Route posée ne se voit pas', TO, 'poserChemin(t, camera, W, cheminDe(vue, m, m.jalons), R[b + OR_SERVIE] === 0 ? \'attente\' : \'route\');', '', ecran],
  ['T3', 'les jalons d\'une Route envoyée ne se voient qu\'au tic suivant', TO, 'for (let k = 0; k < js.length; k++) poserJalon(t, camera, mesurer, k + 1, \'attendu\', js[k][0], js[k][1], null);', '', ecran],
  // E : une Route posée sur la carte
  ['E1', 'la petite épingle couvre le rang du jalon courant', LE, ' || tetesDe(vue, r, TETES).route) continue;', ') continue;', posee],
  ['E2', 'un trait droit double le chemin d\'une Route', RE, 'if (o.route || (o.x0 === o.x1 && o.y0 === o.y1)) continue;', 'if (o.x0 === o.x1 && o.y0 === o.y1) continue;', posee],
  ['E3', 'le rang d\'un jalon ne se touche pas là où il est dessiné', SE, 'haut = T.route ? TETE_JALON * jalon : TETE_EPINGLE', 'haut = TETE_EPINGLE', posee],
  ['E4', 'le mot d\'une Route se pose sur son rang', RE, 'o.route ? SOMMET_JALON * e : Math.max(14, 8 * e)', 'Math.max(14, 8 * e)', posee],
  ['E5', 'la bulle de première rencontre couvre un jalon', HU, 'haut = T.route ? SOMMET_JALON * e : SOMMET_EPINGLE;', 'haut = 0;', posee],
  ['E6', 'une Route qui attend se dessine comme une Route servie', TO, 'R[b + OR_SERVIE] === 0 ? \'attente\' : \'route\'', '\'route\'', posee],
  ['E7', 'la ligne du carnet couvre le rang d\'un jalon', HU, 'goutte = T.route ? SOMMET_JALON * (e > 1 ? e : 1) : 0;', 'goutte = 0;', posee],
  ['E8', 'le rang de la question se pose sur celui du jalon', LE, 'sommet = tetesDe(vue, choix[k], TETES).route ? SOMMET_JALON * echelle : SOMMET_EPINGLE;', 'sommet = SOMMET_EPINGLE;', posee],
  ['E9', 'la bulle de visée couvre l\'étiquette de l\'objectif', LE, 'if (sortie.objectif) cederBulle(sortie.ordres, sortie.objectif.etiquette, camera, eviterBulle);', '', posee],
  ['E10', 'la bulle de visée passe toujours sous le point visé', TO, 'if (B === null || E.cachee || !coupent(B, E)) return;', 'if (B === null) return;', posee],
  // B : la bulle « Cœur repu » sur une Route
  ['B1', 'la bulle « Cœur repu » reste au jalon passé', RC, 'if (p >= 0) { a.numero = E[p + EP_NUMERO];', 'if (p >= 0 && libre(K.repu)) { a.numero = E[p + EP_NUMERO];', bulle],
  ['B2', 'la bulle « Cœur repu » saute d\'une épingle à l\'autre', RC, '(p >= 0 && n !== a.numero)', 'p >= 0', bulle],
  // P : la page
  ['P1', 'la ligne du carnet parle pendant un ordre', PR, 'dite = vise ? null : carnet.ligne()', 'dite = carnet.ligne()', ecran],
  ['P2', 'la bulle de première rencontre s\'use pendant un ordre', PR, 'e.pause || ordreEnCours(e)', 'e.pause', ecran],
  // Les corrections après la contre-épreuve (docs/v2/s1/contre-s1-2c1.md)
  // F : D1 et m1, ce que « d'abord » fera, et l'Appel déjà parti
  ['F1', 'la bulle dit « Servir d\'abord » à l\'épingle qui l\'est déjà', OR, 'const mot = deja => (deja ? BULLES.plusServir : BULLES.servir),', 'const mot = () => BULLES.servir,', corr],
  ['F2', '« d\'abord » s\'ôte sans un mot', CT, 'if (sienne) dire(\'dabordOte\');', '', corr],
  ['F3', 'à la pause, la bulle oublie le « d\'abord » qu\'on vient de donner', CT, 'const porteuse = () => (porteuseDue >= 0 ? porteuseDue : epinglePremiere(vue));', 'const porteuse = () => epinglePremiere(vue);', corr],
  ['F4', '[Tenir] sur un Appel déjà parti prend un second jeton', OR, 'if (a === null || a.route) return reponse(', 'if (a !== undefined) return reponse(', corr],
  ['F5', '[D\'abord] sur un Appel déjà parti prend un second jeton', OR, '  if (a !== null) return parti(a);\n  return reponse(', '  return reponse(', corr],
  ['F6', '« d\'abord » redonné à l\'Appel qui part ne s\'ôte pas', OR, 'dabord: !a.dabord', 'dabord: true', corr],
  ['F7', '« d\'abord » n\'attend pas l\'épingle remplacée qui renaît', CT, 'a.y === d.y) || appelEnRoute(d.x, d.y) !== null) { d.tic = v.tic; return; }', 'a.y === d.y)) { d.tic = v.tic; return; }', corr],
  ['F8', '« d\'abord » repris à l\'Appel promis s\'ôte aussi de l\'épingle qui l\'avait', CT, 'if (promis && sienne) return;', '', corr],
  ['F9', 'la bulle de visée s\'écrit sous un panneau', TO, 'const x = ecarter(t, x0, y, l, h, min, max), a', 'const x = x0, a', ecran],
  ['F10', 'couverte au-dessus du point, elle ne passe pas dessous', TO, 'for (let k = 0; k < 2 && aire !== 0; k++) {', 'for (let k = 0; k < 1; k++) {', ecran],
  ['F11', 'elle évite le bandeau, pas les boutons ni la barre', LE, 'optionsScene.eviterBulle = eviterRessenti;', 'optionsScene.eviterBulle = eviter;', ecran],
  ['F12', 'en cédant à l\'étiquette de l\'objectif, elle va sous un panneau', TO, ' || sousPanneau(B, eviter)) B.y = y;', ') B.y = y;', ecran],
  // G : D2, la question recouverte revient ; ce qui se ferme le dit
  ['G1', 'la pioche qui s\'ouvre perd la question', CT, 'loupe = null; garderQuestion();\n      } else pioche.nombre', 'loupe = null; question = null;\n      } else pioche.nombre', corr],
  ['G2', 'Azur à merci perd la question', CT, 'rangerLame(); loupe = null; garderQuestion();', 'rangerLame(); loupe = null; question = null;', corr],
  ['G3', 'à la pause, la feuille refermée ne rend pas la question', CT, 'rendreQuestion(); majVisee();', 'majVisee();', corr],
  ['G4', 'la question rendue attend une trame pour servir l\'ordre d\'un jeton libre', CT, 'version++; servirQuestion(vue);', 'version++;', corr],
  ['G5', 'un glisser perdu perd la question', CT, 'garderQuestion(); loupe = null; feuille = null; feuilleGardee = null;', 'question = null; loupe = null; feuille = null; feuilleGardee = null;', corr],
  ['G6', 'une case armée annule la question recouverte sans un mot', CT, 'question !== null || questionGardee !== null ? \'questionFermee\'', 'question !== null ? \'questionFermee\'', corr],
  ['G7', 'la Lame se range sans un mot quand l\'écran s\'ouvre', CT, 'boutTrait = null; dire(\'lameRangee\'); } }', 'boutTrait = null; } }', corr],
  ['G8', 'l\'aperçu se ferme sans un mot à Azur à merci', CT, 'if (fantome) { annuler(); dire(\'apercuFerme\'); }', 'if (fantome) annuler();', corr],
  ['G9', 'un Tenir promis prend la place de la question ouverte', CT, 'v.tic > d.tic && (libres() > 0 || (question === null && questionGardee === null))', 'v.tic > d.tic', corr],
  ['G10', 'l\'addition touchée perd la question', CT, 'case \'bilan\': loupe = null; garderQuestion();', 'case \'bilan\': loupe = null; question = null;', corr],
  // H : D3, une Route n'alloue rien par image (long : tests/ecran-allocations.test.mjs)
  ['H1', 'les points d\'un chemin s\'écrivent dans des listes neuves à chaque image', TO, 'const c = t.chemins[t.nChemins] ?? (t.chemins[t.nChemins] = {', 'const c = (t.chemins[t.nChemins] = {', alloc],
  ['H2', 'le jalon refusé garde la cause du refus d\'avant', TO, 'if (t.refus !== refus) {', 'if (t.refus === null) {', corr],
  // X : m2, les numéros de la contre-épreuve
  ['X2', 'une suite de flèches vise de nouveau à chaque pas', CT, 'const c = camera.cible ?? camera, p', 'const c = camera, p', corr],
  ['X4', 'le tracé d\'un ordre passe par-dessus les étiquettes', LE, 'tracerVisee(ctx, s.ordres, echelleToile);', 'tracerOrdres(ctx, s.ordres, echelleToile, police, policeGrasse); tracerVisee(ctx, s.ordres, echelleToile);', ecran],
  ['X7', 'la Route envoyée garde son jalon refusé', CT, 'jalons = SANS_JALON; jalonRefuse = null; boutTrait = null;', 'jalons = SANS_JALON; boutTrait = null;', corr],
  ['X9', 'Retour arrière garde le jalon refusé', CT, 'jalons.slice(0, -1) : SANS_JALON; jalonRefuse = null;', 'jalons.slice(0, -1) : SANS_JALON;', corr],
  ['X11', '« d\'abord » d\'un Appel sans épingle ne s\'oublie jamais', CT, 'if (r < 0) { if (v.tic - d.tic > FENETRE_REFUS) dabordDu = null; return; }', 'if (r < 0) return;', corr],
  ['X12', 'la Lame rangée garde le premier bout de son trait', CT, 'jalonRefuse = null; boutTrait = null; majRoute = false; }', 'jalonRefuse = null; majRoute = false; }', corr],
  ['X13', 'la fenêtre qui perd la main garde Maj tenue', CT, 'gestes.annuler = t => { majRoute = false; ', 'gestes.annuler = t => { ', corr],
  // V : la barre sous la décision 163, à la fusion (tâche S1-2c1b, docs/v2/s1/lot-s1-2c1b.md)
  ['V1', 'l\'ordre armé ne lit pas la rivale visée', CT, 'rivale: nomme !== null ? null : rivaleSous(sx, sy, w, tout.candidats), jalons', 'rivale: null, jalons', viser],
  ['V2', 'la bulle de la croix annonce un Appel sur la peau d\'Azur', OR, 'if (rivale !== null || (candidats.length > 0', 'if ((candidats.length > 0', viser],
  ['V3', '[Tenir] prend le flocon par-dessus Azur', OR, 'const c = rivale !== null ? null : cibleTenir(', 'const c = cibleTenir(', viser],
  ['V4', '[D\'abord] pose un Appel sur la peau d\'Azur', OR, 'if (rivale !== null) return refuse(x, y, BULLES.dabordRien, { cle: \'dabordCible\' });', '', viser],
  ['V5', 'la case ne dit pas qu\'il n\'y a qu\'un Appel', OR, 'non === JAMAIS ? BULLES.dabordRien : BULLES.dabordSeul', 'BULLES.dabordRien', viser],
  ['V6', 'la case ne compte pas l\'Appel en route', CT, 'autres: autresAppels(), enRoute', 'autres: 0, enRoute', viser],
  ['V7', 'F et deux touchers ne comptent pas l\'Appel en route', CT, 'refusDabord(vue, numero, autresAppels())', 'refusDabord(vue, numero)', viser],
  ['V8', 'le bouton gris ne compte pas l\'Appel en route', HU, 'refusDabord(vue, feuille.numero, appelsEnRoute(vue, attendus))', 'refusDabord(vue, feuille.numero)', viser],
  ['V9', 'l\'Appel qu\'un jeton sous verrou attend ne compte pas', OF, 'if (vue.jetons[b + JE_X] >= 0 && attireA(', 'if (vue.jetons[b + JE_X] < -1 && attireA(', viser],
  ['V10', 'l\'épingle remplacée compte deux fois', OF, 'a.genre === \'appel\' && a.remplace === undefined && ', 'a.genre === \'appel\' && ', viser],
  ['V11', 'l\'ordre donné au mot d\'une épingle va dessous', CT, 'candidats: nomme !== null ? [nomme, ...formes] : formes', 'candidats: formes', viser],
  ['V12', 'la croix lit le mot posé sur sa cellule', CT, 'const e = genre === \'croix\' ? null : etiquetteSous(', 'const e = etiquetteSous(', viser],
  ['V13', 'le mot « Azur » prend la croix', CT, 'if (a === null || genre === \'croix\') return false;', 'if (a === null) return false;', viser],
  ['V14', 'la question se perd au toucher d\'un mot', CT, 'questionGardee = q; toucherEtiquette(x, y, w); return;', 'toucherEtiquette(x, y, w); return;', viser],
  ['V15', 'un « d\'abord » promis à une cible neuve se perd s\'il est seul', CT, 'refusDabord(v, n) !== JAMAIS && porteuse() !== n', 'refusDabord(v, n) === 0 && porteuse() !== n', viser],
  // l'automate à l'écran, 164 (a) : Azur à merci en lambeaux
  ['V16', '[Traiter] vise la première cellule d\'Azur, son lambeau', AU, '(i - (i % C.W)) / C.W, true);', '(i - (i % C.W)) / C.W);', partie],
  ['V17', 'la plus mince passe pour la plus épaisse', AU, 'if (n > nm) { nm = n; m = j * C.W + i; }', 'if (m < 0 || n < nm) { nm = n; m = j * C.W + i; }', epaisse],
  ['V18', 'la Morsure quitte la cellule de sa décision', AU, 'export function auCoeurDe(C, org, x, y, mince = false) {', 'export function auCoeurDe(C, org, x, y, mince = true) {', epaisse],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2c1.mjs <copie> [--json] [--seules=A1,R2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2c1 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
