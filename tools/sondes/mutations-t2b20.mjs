// PLASMODE v2 — les mutations du lot T2b-20, « les fiches au doigt » (décision 254 b du cahier du J3 ; docs/v2/s1/lot-t2b-20.md), sur le modèle de mutations-t2b17.mjs.
// H : la hauteur et la place d'une fiche au téléphone (point 1). F : le toucher qui ferme (point 2). B : le bras vivant, la règle et sa feuille (point 3, décision 257). A : un ordre donné à l'arrêt (point 4).
// D : le devis qui se refuse (point 5). S : « Sortie » ne quitte pas sa place (point 6). T : le titre d'une bulle (point 7). Z : deux choses se disputent le doigt, la marge des boutons, l'aide (décision 260 e). E : le panneau de droite au téléphone couché.
// Relevé : docs/v2/s1/releves/t2b20-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b20.mjs <copie> [--json] [--seules=H1,H2…]
//         node tools/sondes/mutations-t2b20.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FD = 'src/interface/feuille-doigt.js', VF = 'src/interface/vue-feuille.js', HU = 'src/interface/hud.js', EC = 'src/interface/ecran-j2.js', PR = 'src/jeu/principal.js', CT = 'src/interface/controle.js';
const BR = 'src/logique/branche.js', RE = 'src/logique/rendre.js', RT = 'src/interface/retrait.js', TO = 'src/interface/textes/ordres.js', RS = 'src/interface/textes/ressenti.js', A1 = 'src/interface/textes/acte1.js', A2 = 'src/interface/textes/acte2.js', RP = 'src/interface/reperes.js',
  DI = 'src/interface/dispute.js', FA = 'src/jeu/fantome.js', PA = 'src/jeu/page.js', TI = 'src/interface/textes/titres.js', PF = 'src/interface/premieres.js', SI = 'src/interface/signes.js', RI = 'src/interface/ressenti.js';
const fiches = ['tests/fiches-t2b20.test.mjs'], fermer = ['tests/fermer-t2b20.test.mjs'], regle = ['tests/bras-vivant-257.test.mjs'], bras = ['tests/bras-ecran-257.test.mjs'], arret = ['tests/arret-t2b20.test.mjs'], sortie = ['tests/sortie-t2b20.test.mjs'], doigt = ['tests/doigt-260.test.mjs'], titres = ['tests/titres-t2b20.test.mjs'], couche = ['tests/panneau-couche-t2b20.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // H : au téléphone, une fiche montre ses boutons (254 b 1)
  ['H1', 'une fiche trop longue reste sous la rangée, comme avant', FD, 'if (q.contenu <= sous) {', 'if (true) {', fiches],
  ['H2', 'elle couvre la rangée des boutons à moitié', FD, 'sur = Z.bas - Z.haut;', 'sur = sous + 20;', fiches],
  ['H3', 'elle ne monte pas pour ses boutons', FD, 'q.boutons > 0 ? q.boutons + TETE + suite : 0, ', '', fiches],
  ['H4', 'ses boutons passent sous la pause', FD, "e.setAttribute('data-trou', y === null ? '0' : '1');", "e.setAttribute('data-trou', '0');", fiches],
  ['H5', 'elle s\'ouvre où le doigt avait laissé l\'autre', FD, 'e.scrollTop = 0; ', '', fiches],
  ['H6', 'elle saute de part et d\'autre de la rangée quand une ligne change', FD, 'mesurer, F.trou !== null, R)', 'mesurer, false, R)', fiches],
  ['H7', 'sa hauteur se cherche à chaque image', FD, 'if (!neuve && q.contenu === contenu && q.boutons === dernier) return F;', '', fiches],
  ['H8', 'elle couvre la pause', FD, '${HAUTE} > .temps { z-index: 2; }', '${HAUTE} > .temps { z-index: 0; }', fiches],
  ['H9', 'elle passe devant la carte de fin', FD, ":not(:has(> .cartePleine:not([hidden])))', TROU", "', TROU", fiches],
  ['H10', 'le texte passe avant les boutons', FD, 'feuille.insertBefore(titre, vu); feuille.insertBefore(decisions, vu);', '', fiches],
  ['H11', 'plus grande que ce qu\'il lui faut', FD, 'if (faut(v) <= v) { h = v; break; }', 'if (false) { h = v; break; }', fiches],
  ['H12', 'le second toucher confirme', VF, 'neuve !== lue && fait !== acte)', 'false)', fiches],
  ['H13', 'la garde prend aussi la pause', VF, "racine.setAttribute('data-garde', '1');", '', fiches],
  ['H14', 'les puces restent sous la fiche haute', VF, 'd.places.puces.y = Math.min(T.puces, F.y - PUCES_SUR);', '', fiches],
  ['H15', 'le reste de l\'écran la croit à sa place d\'avant', VF, 'else { F.y = q.y; F.h = q.h; }', '', fiches],
  ['H16', 'une bulle s\'écrit sur les choix de la question', HU, ' : m.question ? d.places.question ?? d.places.feuille : null;', ' : null;', fiches],
  ['H17', 'une bulle sans autre place s\'écrit sur la fiche', VF, ' || (fiche !== null && surFiche(fiche, m.bulle))', '', fiches],
  ['H18', 'un refus s\'écrit sur les puces', EC, ' || refusPuces !== d.places.puces.y', '', fiches],
  ['H19', 'le titre d\'une fiche se tait', EC, "texte(ficheTitre, m.feuille.vu[0]); attribut", 'attribut', fiches],   // (motif refondu, T3-6 : le titre garde ses deux lignes)
  ['H20', 'une fiche sans bouton ne montre que ce que la rangée laisse', FD, 'Math.min(q.contenu, FICHE_BASSE)', '0', fiches],
  ['H21', 'à l\'Éveil, les parties de la fiche s\'étirent côte à côte', FD, '.hud .feuille:not([data-forme]) { flex-direction: column; gap: 8px; }', '', fiches],
  ['H22', 'à l\'Éveil, elle ne fait pas le tour de la pause', FD, '.hud .feuille:not([data-forme])[data-trou="1"] { padding-right: calc(14px + var(--trou-l)); }', '', fiches],
  ['H23', 'un aperçu se centre dans sa boîte, et descend sous la pause', EC, " fantome.style.alignContent = d.portrait ? 'normal' : 'center';", '', fiches],
  ['H24', 'une menace envoie le refus sur les crans du panneau Pouls', HU, ' || surDisque(d, m.pouls ?? null) ? null : refusEcarte(', ' ? null : refusEcarte(', ['tests/refus-260.test.mjs']],
  ['H25', 'dans un lieu sans notions, un refus au téléphone casse l\'écran', HU, 'surDisque(d, m.pouls ?? null) ? null', 'surDisque(d, m.pouls) ? null', ['tests/refus-260.test.mjs']],
  ['H26', 'sous une fiche haute, la garde prend la pause une demi-seconde', FD, '${HAUTE}[data-garde="1"] > .temps { z-index: 6; }\n', '', fiches],
  ['H27', 'une menace envoie le refus sur les puces de la fiche', HU, 'pris === 2 ? Math.min(d.places.lentille.y, d.places.puces.y) : d.places.lentille.y', 'd.places.lentille.y', ['tests/refus-260.test.mjs']],
  // F : fermer une fiche n'envoie pas un bras où le joueur n'a rien visé (254 b 2)
  ['F1', 'fermer sur une tache floue appelle', CT, 'return cible === null ? null : { cible, nette: montre(cible) };', "return cible === null ? null : { cible, nette: cible.typeAppel === 'gisement' || tacheDe(vue, i) >= 0 };", fermer],
  ['F2', 'fermer sur un flocon vide appelle', CT, 'return g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0; };', 'return g >= 0; };', fermer],
  ['F3', 'Entrée qui ferme la loupe sur une tache floue appelle', CT, 'if (v !== null && !v.nette) { dire(\'feuilleFermee\'); return; } }', '}', fermer],
  ['F4', 'fermer tout contre un bras promet un Appel que le toucher suivant ne pose pas', CT, 'if (cible !== null && !montre(cible) && formes.candidats.length === 0 && brasPres(w) >= 0) return null;', '', bras],
  // B : un bras à toi s'ouvre du premier toucher, et se rétracte (254 b 3, 257)
  ['B1', 'un bras vivant ne se rétracte pas', RE, 'brancheMorte(monde, org, c) || brancheVive(monde, org, c)', 'brancheMorte(monde, org, c)', regle],
  ['B2', 'une boucle se rétracte', BR, '|| !unSeulEndroit(monde, org, W, s, p)) return 0;', ') return 0;', regle],
  ['B3', 'un petit trou est une boucle', BR, 'export const TROU_BRAS = 4;', 'export const TROU_BRAS = 0;', regle],
  ['B4', 'toucher un moignon rétracte le bras qui le porte', BR, '(s !== c && n > BOUT_MAX) || ', '', regle],
  ['B5', 'le bout d\'un bras ne se rétracte pas', BR, 's = m;', 's = -1; break;', regle],
  ['B6', 'il prend aussi ce qui est plus près du cœur', BR, 'vu[j] === 0 && pas[j] >= p && ouvert', 'vu[j] === 0 && pas[j] >= p - 6 && ouvert', regle],
  ['B7', 'un bras vivant touché dit « C\'est ton corps »', CT, "(celluleDuBras(w, 0) < 0 ? effet(() => dire('corps')) : effet(() => ouvrirBras(i, w)));", "effet(() => dire('corps'));", bras],
  ['B8', 'tout contre un bras, un doigt pose un Appel', CT, 'const pres = croix ? -1 : brasPres(w);', 'const pres = -1;', bras],
  ['B9', 'dans un grand lieu, à 4 px d\'un bras, un doigt pose un Appel', CT, 'Math.max(PORTEE_BRAS, PRES_BRAS / camera.echelle)', 'PORTEE_BRAS', bras],
  ['B10', 'à côté d\'un bras, l\'aimant mène à un flocon vide', CT, 'const g = c !== null ? gisementDe(vue, c.y * W + c.x) : -1, vide', 'const g = c !== null && gisementDe(vue, y * W + x) >= 0 ? gisementDe(vue, c.y * W + c.x) : -1, vide', bras],
  ['B11', 'une souris, à côté d\'un bras, l\'ouvre au lieu d\'appeler', CT, "genre === 'doigt' ? Math.max(PORTEE_BRAS", "true ? Math.max(PORTEE_BRAS", bras],
  ['B12', 'un flocon vide sous ton bras appelle', CT, 'if (c !== null && montre(c)) return lireAppel(c);', 'if (c !== null) return lireAppel(c);', bras],
  ['B13', 'à côté d\'un bras, [Appel ici] n\'est plus offert', CT, "...(c === null ? null : { sol: { x: u, y: v, cible: c, flocon: -1, proche: true, premier } }) };", '};', bras],
  ['B14', 'une boucle offre [Rétracter] sans le faire', HU, "...(feuille.refus === null && ouverte('rendre') ? [decision('retracter')] : [])", "...(ouverte('rendre') ? [decision('retracter')] : [])", bras],
  ['B15', 'le bras qui rentre déjà s\'offre encore', RT, "if (P !== undefined && cellules.every(i => (P[i] & PL_RENDUE) !== 0)) { r.refus = 'deja'; return r; }", '', bras],
  ['B16', 'la feuille tait ce que le bras mange', RT, 'r.mange = cellules.some(', 'r.mange = false && cellules.some(', bras],
  ['B17', 'l\'aperçu tait l\'Appel qui le renverrait', RT, 'appels: appelsServis(vue, pas) }; }', 'appels: [] }; }', bras],
  ['B18', 'tout le corps part sans que rien le dise', RT, "if (reste < BRANCHE_MIN) return 'tout';", '', bras],
  ['B19', 'à droite et à gauche se confondent', RT, "(dx > 0 ? 'droite' : 'gauche')", "(dx < 0 ? 'droite' : 'gauche')", bras],
  ['B20', 'un corps des deux côtés du cœur n\'en dit qu\'un', RT, "if (Math.hypot(dx, dy) < 0.5 * loin / n) return 'deux';", '', bras],
  ['B21', '[Lever et rétracter] ne lève pas', CT, "for (const a of l) { soumettre({ type: 'rappeler', epingle: a.numero }); compte.levees++; } return true;", 'return true;', bras],
  ['B22', '[Lever et rétracter] lève d\'abord', CT, "const c = fantome; fantome = null; feuille = null; confirmerFantome(c); if (!soumettre(c)) return true;", "const c = fantome; fantome = null; feuille = null; confirmerFantome(c); for (const a of l) soumettre({ type: 'rappeler', epingle: a.numero }); if (!soumettre(c)) return true;", bras],
  ['B23', 'un Appel déjà levé se nomme encore', CT, 'renvoientLus = l.filter(a => !enLevee(a.numero));', 'renvoientLus = l;', bras],
  ['B24', 'le bouton [Lever et rétracter] reste caché', EC, 'montrer(lever, leve);', '', bras],
  ['B25', 'la feuille ne suit pas le bras qui pousse', CT, 'else if (b.appels !== feuille.appels) feuille = { ...feuille, ...b }; }', '}', bras],
  // A : à l'arrêt, la réponse qu'il aurait en marche (254 b 4)
  ['A1', 'l\'ordre refusé part quand même', CT, 'if (!REGLAGES.has(c.type) && refusee(c, 0, change ? remplacementDe(c.epingle)?.c : null)) return false;', '', arret],
  ['A2', 'la séance ne juge rien', PA, 'refusPrevu(P, c, sans)),', 'null),', arret],
  ['A3', 'le refus d\'un ordre d\'avant passe pour le sien', FA, 'if (l.length <= avant) return null;', 'if (l.length === 0) return null;', arret],
  ['A4', 'l\'acte pris à l\'arrêt ne se dit pas', CT, 'accepter(); montrerEnvoi(c); sortir(c); return true;', 'accepter(); sortir(c); return true;', arret],
  ['A5', 'il se dit encore quand le temps avance', CT, 'partis = AUCUN_ATTENDU; envoye = null;', 'partis = AUCUN_ATTENDU;', arret],
  ['A6', 'le trajet du cœur s\'efface à la confirmation', CT, 'trajet: S.slice(s0, s0 + TJ_LARGEUR)', 'trajet: null', arret],
  ['A7', 'une question s\'ouvre pour un Appel que la règle refuserait', CT, "if (sort !== 'part' && refusee(commandeAppel(auCoeur(c)), RAISONS.aucunJeton)) return;", '', arret],
  ['A8', 'le refus se tait', CT, 'poserRefus(COMMANDES[c.type] ?? COMMANDES.autre, r.raison, r.detail, vue.tic); causeDite = false;', 'causeDite = false;', arret],
  ['A9', 'un second ordre sur la même épingle se juge comme si le premier partait aussi', FA, 'if (sans !== null) retirerCommande(m, sans);', '', arret],
  ['A10', 'le contrôle ne dit pas quel ordre est remplacé', CT, 'change ? remplacementDe(c.epingle)?.c : null', 'null', arret],
  ['A11', 'un cœur que l\'on arrête « part »', CT, '; return; }\n    const S = vue.trajets, s0', '; }\n    const S = vue.trajets, s0', arret],   // (réunion avec T3-5, 261 f)
  ['A12', 'sans ordre à effacer, il se dit arrêté', CT, 'if (arrete !== null || (envoye !== null && envoye.trajet !== null)) envoye', 'envoye', arret],
  ['A13', 'envoyé puis arrêté au même arrêt, il part encore', CT, ' || (envoye !== null && envoye.trajet !== null)) envoye', ') envoye', arret],
  // D : un devis se refuse (254 b 5)
  ['D1', 'un devis n\'a pas [Annuler]', EC, "  bouton('action', 'annulerDevis', fantome, ANNULER, () => controle.bouton('annulerDevis'));", '', fermer],
  ['D2', '[Annuler] ne fait rien', CT, 'fantome = null; annulerFantome(); return true;', 'return true;', fermer],
  ['D3', '[Annuler] ferme aussi la feuille', CT, 'fantome = null; annulerFantome(); return true;', 'fantome = null; feuille = null; annulerFantome(); return true;', fermer],
  ['D4', 'il perd les choix du Troc', CT, "if (feuille !== null && feuille.genre === 'troc' && feuille.etape === 4) return boutonJ2('retour');", '', fermer],
  // S : « Sortie » ne quitte pas sa place (254 b 6)
  ['S1', 'elle revient au milieu du dédale', RP, 'r = (q.rayon ?? 0) * camera.echelle;', 'r = 0;', sortie],
  ['S2', 'une bulle la chasse', PR, 'entreeReperes.durs.length = 0; for (const r of entreeLentilles.eviterRessenti) entreeReperes.durs.push(r);', 'entreeReperes.durs.length = 0; for (const r of entreeLentilles.eviterRessenti) entreeReperes.durs.push(r); if (mImage !== null && mImage.bulle !== null) entreeReperes.durs.push(mImage.bulle);', sortie],
  ['S3', 'la bulle couvre l\'ouverture', VF, 'if (garde !== null && bulle !== null) datees.push(garde);', '', sortie],
  ['S4', 'sans autre place, elle la couvre encore', VF, ' || (garde !== null && surFiche(garde, m.bulle))', '', sortie],
  ['S5', 'la ligne la couvre', PR, 'ressenti.modele.ruptures, gardeSortie, ligne', 'ressenti.modele.ruptures, null, ligne', sortie],
  ['S6', 'la garde oublie l\'ouverture, elle ne tient que la flèche', RP, 'if (!fleche.ici) return garde;', 'return garde;', sortie],
  ['S7', 'couverte par un panneau, elle s\'éloigne du mur', RP, 'if (longerMur(q, milieu, r, o, L, H, e, durs, tetes, Infinity) || longerMur(q, milieu, r, o, L, H, e, durs, null, Infinity)) return tourner(o, x, y);', '', sortie],
  ['S8', 'faute de place contre le mur, elle se pose dans le dédale', RP, '(r === 0 || horsDisque(i, j, milieu, r, e)) && ', '', sortie],
  // T : le titre d'une bulle nomme ce qui arrive, et à qui (254 b 7)
  ['T1', 'un titre nomme encore le dessin', TI, "avance: () => 'Tu avances ici'", "avance: () => 'Flèche jaune'", titres],
  ['T2', 'le second cœur a le titre du premier', TI, 'secondAzur: titreSecond', 'secondAzur: duCoeur', titres],
  ['T3', 'le cœur que tu ne vois plus a le titre du premier', TI, '`${duCoeur(s)}, hors de vue`', 'duCoeur(s)', titres],
  ['T4', 'la phrase redit son titre', PF, 'dit = phraseSousTitre(cle, souche, signes.phraseDuSigne(o))', 'dit = signes.phraseDuSigne(o)', titres],
  ['T5', 'le titre seul reste sans phrase', TI, "RIEN_DE_PLUS[cle] ?? dit", "''", titres],
  ['T6', 'la phrase qui suit commence par une minuscule', TI, 'suite[1][0].toUpperCase()', 'suite[1][0]', titres],
  ['T7', 'toute rivale s\'appelle Azur : son épingle', SI, 'if (l.x === o.wx && l.y === o.wy) return soucheDe(vue, l.org); } }\n      return', 'if (l.x === o.wx && l.y === o.wy) return SOUCHE_AZUR; } }\n      return', titres],
  ['T8', 'toute rivale s\'appelle Azur : son bras coupé', SI, 'if (o === griseVue) return soucheDe(', 'if (o === griseVue) return SOUCHE_AZUR || soucheDe(', titres],
  ['T9', 'toute rivale s\'appelle Azur : sa coupe, son second cœur', SI, 'return (o.org > 0 ? soucheDe(vue, o.org) : 0) || soucheMontree(vue);', 'return SOUCHE_AZUR;', titres],
  ['T10', 'l\'écran ne sait plus qui t\'a coupé', RI, 'q.par = rivales.get(coupePar)', 'q.par = 0 * rivales.get(coupePar)', titres],
  ['T11', 'toute rupture est la sienne', RI, 'q.t0 === t && q.cause === CAUSES_RUPTURE.coupeEtrangere && t - coupeA <= APPARIEMENT', 'q.t0 === t', titres],
  // Z : deux choses se disputent le doigt, la marge des boutons, l'aide (260 e)
  ['Z1', 'l\'aimant de l\'épingle prend le sol', DI, "return c.bord > DESSUS && (g < 0 || g !== gisementDe(vue, c.y * vue.W + c.x)) ? sel.candidats : null; }", 'return null; }', doigt],
  ['Z2', 'l\'aimant d\'Azur prend le sol', DI, 'return rivale.distance > PORTEE_PEAU ? ', 'return false ? ', doigt],
  ['Z3', 'sur le fil même, la loupe', DI, 'rivale.distance > PORTEE_PEAU ?', 'rivale.distance > 0 ?', doigt],
  ['Z4', 'sur l\'épingle même, la loupe', DI, 'return c.bord > DESSUS && ', 'return ', doigt],
  ['Z5', 'l\'épingle et son flocon se disputent le doigt', DI, '(g < 0 || g !== gisementDe(vue, c.y * vue.W + c.x))', 'true', doigt],
  ['Z6', 'la loupe s\'ouvre sur une grande carte', DI, '!(echelle < ECHELLE_LOUPE) || ', '', doigt],
  ['Z7', 'la loupe s\'ouvre sans dire comment choisir', CT, "dire('loupe', { souche: C[0].genre === 'epingle' ? 0 : soucheDe(vue, C[0].org) });", '', doigt],
  ['Z8', 'elle nomme l\'épingle pour Azur', RS, "message.souche > 0 ? nomSouche(message.souche) : 'l\\'épingle'", "'l\\'épingle'", doigt],
  ['Z17', 'elle prend la couleur d\'un refus', RS, ", 'acteDu', 'loupe']", ", 'acteDu']", doigt],
  ['Z18', 'une fiche qui se ferme à côté d\'une autre épingle ouvre la sienne', CT, '(lireDispute(sx, sy, w, { candidats }, null) ?? effet(() => ouvrirFeuille(c, [c]))).faire()', 'ouvrirFeuille(c, [c])', doigt],
  ['Z19', 'dans la loupe du sol disputé, la structure d\'Azur prend le doigt posé sur son fil', CT, " || (choisi.genre === 'structureAutre' && l.candidats[0].genre === 'rivale')", '', doigt],
  // E : le panneau de droite au téléphone couché (vu à la passe T2b-2)
  ['E1', 'une longue phrase élargit le panneau, comme avant', HU, "if (serre) return Math.max(l, LARGEUR_ECONOMIE * e);", '', couche],
  ['E2', 'il s\'élargit à l\'écran', HU, "economie.style.maxWidth = d.serre ? economie.style.minWidth : '';", "economie.style.maxWidth = '';", couche],
  ['E3', 'la règle tient à toute taille', HU, 'serre: u1 && !portrait && H < COUCHE,', 'serre: u1 && !portrait,', couche],
  ['E4', 'sa phrase ne passe pas à la ligne', HU, ':is(.cause, .puceEtat) { white-space: normal; text-wrap: balance; }', ':is(.cause, .puceEtat) { text-wrap: balance; }', couche],
  ['E5', 'la bulle ignore la rangée de plus', HU, 'if (serre) n += enPlus(longueur(ec.cause) * 7, TEXTE_SERRE) + enPlus((longueur(ec.puces.delie) + 2) * 7, PUCE_SERREE);', '', couche],
  ['E6', 'ses rangées gardent leur hauteur : il descend sur le zoom', HU, '.hud .economie.u1[data-serre="1"] { line-height: 1.2; } ', '', couche],
  ['Z9', 'le vide d\'une fiche appuie sur le bouton d\'à côté', FD, 'if (Math.max(r.left - x, x - r.right, r.top - y, y - r.bottom) > MARGE) { e.stopImmediatePropagation(); e.preventDefault(); }', '', doigt],
  ['Z10', 'la zone neutre prend le bord du bouton', FD, 'const MARGE = 4,', 'const MARGE = 0,', doigt],
  ['Z11', 'elle prend aussi la souris', FD, "doigt = e.pointerType === 'touch';", 'doigt = true;', doigt],
  ['Z12', 'elle prend le clavier', FD, 'if (!doigt || !(e.detail > 0)) return;', 'if (!doigt) return;', doigt],
  ['Z13', 'elle prend la croix d\'une bulle', FD, 'if (!f || f === racine) return; const r', 'const r', doigt],
  ['Z14', 'la page l\'oublie', PR, 'zoneNeutre(hud.racine);', '', doigt],
  ['Z15', 'l\'aide tait le geste du doigt', A1, 'au doigt, glisse depuis le sol vide ; ', '', doigt],
  ['Z16', 'la ligne de la vue se cache au premier lieu', A2, 'vue: gele([]),', "vue: gele(['cran']),", doigt],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b20.mjs <copie> [--json] [--seules=H1,H2…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b20 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
