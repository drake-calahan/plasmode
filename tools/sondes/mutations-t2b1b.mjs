// PLASMODE v2 — les mutations du lot T2b-1b (décisions 190, 191 c et 192 c du cahier du J3 ; docs/v2/s1/lot-t2b-1b.md), sur le modèle de mutations-s2i.mjs.
// A : viser près d'Azur ; B : la fin d'une Route sur une odeur ; C : recoudre à la croix ; D : la plaie devant un Relier ; E : la branche morte, la règle ;
// F : son aperçu ; G : son toucher et sa feuille ; R : la réunion avec T2b-3 (un bras rétracté n'a qu'une cause, une Poussée n'en part pas). Relevé : docs/v2/s1/releves/t2b1b-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b1b.mjs <copie> [--json] [--seules=A1,D2,…]
//         node tools/sondes/mutations-t2b1b.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const VI = 'src/interface/visee.js', CT = 'src/interface/controle.js', RE = 'src/interface/ressenti.js', CO = 'src/interface/couture.js', OR = 'src/interface/ordres.js', HU = 'src/interface/hud.js', TO = 'src/interface/textes/ordres.js', SE = 'src/interface/selection.js';
const OD = 'src/logique/odeur.js', IN = 'src/logique/intention.js', RL = 'src/logique/relier.js', BR = 'src/logique/branche.js', BE = 'src/interface/branche.js', RN = 'src/logique/rendre.js', CR = 'src/logique/croissance.js', CP = 'src/logique/corps.js', FA = 'src/jeu/fantome.js', EJ = 'src/interface/ecran-j2.js';
const viser = ['tests/viser-t2b1b.test.mjs'], route = ['tests/route-odeur-t2b1b.test.mjs'], couture = ['tests/couture-t2b1b.test.mjs'], branche = ['tests/branche-t2b1b.test.mjs'], relier = ['tests/relier-s1.test.mjs'], ecranT = ['tests/ecran-t2b1b.test.mjs'];
const GA = 'src/interface/gain.js', CH = 'src/logique/chemin-poussee.js', PO = 'src/logique/poussee.js', RE2 = 'src/interface/textes/ressenti.js', reunion = ['tests/reunion-t2b1b.test.mjs'], poussee = ['tests/poussee-chemin.test.mjs'], pousseeE = ['tests/poussee-ecran.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : sur un flocon, une odeur ou une tache, un reste gris laisse passer l'Appel (point 1)
  ['A1', 'un reste gris prend encore le doigt posé sur lui', VI, 'etrangere(vue.proprio[i]) && !grise(i)', 'etrangere(vue.proprio[i])', viser],
  ['A2', 'un reste gris prend encore le doigt posé à côté de lui', VI, '(p !== JOUEUR && !etrangere(p) && !voisine) || grise(y * W + x)', '(p !== JOUEUR && !etrangere(p) && !voisine)', viser],
  ['A3', 'les cellules vives cèdent aussi', VI, 'grise = k => cede(vue, k) && (but ??', 'grise = k => etrangere(vue.proprio[k]) && (but ??', viser],   // (motif refondu, 211-2 : le but se lit en second)
  ['A4', 'un reste gris cède partout, hors d\'un flocon aussi', VI, 'grise = k => cede(vue, k) && (but ?? (but = butSous(vue, w, echelle, aimant)));', 'grise = k => cede(vue, k);', viser],   // (motif refondu, 211-2)
  ['A5', 'une odeur ne compte pas comme un but', VI, ' !== null : tacheDe(vue, i) >= 0;', ' !== null : false;', viser],
  ['A6', 'un flocon couvert en entier laisse passer aussi', VI, 'celluleLibreDu(vue, vue.gisements[gisementDe(vue, i) * GI_LARGEUR + GI_NUMERO]) !== null', 'true', viser],
  ['A7', 'un reste gris près de ton corps fait encore douter le glisser', VI, '|| (but && cede(vue, y * W + x))) continue;', ') continue;', viser],
  ['A8', 'le glisser lâché sur un reste gris mord', CT, 'etrangere(p) && !resteSousBut(vue, w, camera.echelle, aimant())', 'etrangere(p)', viser],
  ['A9', 'l\'épingle d\'un Appel d\'Azur garde le toucher sur un flocon', CT, 'sansAppelRival(v, choisirTout(v, w, echelle, a), w, echelle, a)', 'choisirTout(v, w, echelle, a)', viser],
  ['A10', 'une annonce datée cède aussi', VI, 'APPELS_RIVALE.includes(genreAnnonce(vue, c.rang))', 'true', viser],
  ['A11', 'l\'épingle cédée ne s\'ouvre plus par sa puce', CT, 'ouvrirFeuille(r, [r, ...cedees(w, echelle, candidats),', 'ouvrirFeuille(r, [r,', viser],
  ['A12', 'l\'appui long n\'atteint plus l\'épingle cédée', CT, "c.genre === 'structure' || c.genre === 'epingleRivale')) return false;", "c.genre === 'structure')) return false;", viser],
  ['A13', 'à ta merci, un reste gris cède encore', VI, 'estReste(vue, i) && !aTaMerci(vue, vue.proprio[i])', 'estReste(vue, i)', viser],
  ['A14', 'une merci finie compte encore', VI, ' && M[b + ME_FIN] > vue.tic) return true;', ') return true;', viser],
  ['A15', 'la merci qu\'une autre rivale tient compte aussi', VI, ' && M[b + ME_ATTAQUANT] === JOUEUR', '', viser],
  // B : la fin d'une Route posée sur une odeur tient le flocon (point 3, 192 c)
  ['B1', 'la fin d\'une Route ne suit pas l\'odeur', OD, '} else if (t.type === TYPE_ROUTE) {', '} else if (false) {', route],
  ['B2', 'le jalon courant suit, au lieu du dernier', OD, 'const x = t.jalons[t.jalons.length - 2], y = t.jalons[t.jalons.length - 1], g', 'const x = t.x, y = t.y, g', route],
  ['B3', 'en route vers un jalon d\'avant, elle saute à la fin', IN, '  if (t.jalon < nb) return true;\n', '', route],
  ['B4', 'un flocon trop loin du jalon d\'avant est suivi', IN, 'if (!(d < LOIN && portee - d / PAS > 0)) return false;', '', route],
  ['B5', 'le dernier jalon arrivé garde sa cible d\'avant', IN, '  t.x = J[2 * nb]; t.y = J[2 * nb + 1];\n  if (serviceRelatif(monde)) repartir(monde, org, r);\n  recalculerAttrait(monde, org);\n  if (serviceRelatif(monde)) { const w', '  if (serviceRelatif(monde)) repartir(monde, org, r);\n  recalculerAttrait(monde, org);\n  if (serviceRelatif(monde)) { const w', route],
  ['B6', 'l\'attrait reste à l\'endroit d\'avant', IN, '  t.x = J[2 * nb]; t.y = J[2 * nb + 1];\n  if (serviceRelatif(monde)) repartir(monde, org, r);\n  recalculerAttrait(monde, org);\n', '  t.x = J[2 * nb]; t.y = J[2 * nb + 1];\n  if (serviceRelatif(monde)) repartir(monde, org, r);\n', route],
  ['B7', 'une Route laisse un flocon déjà pris', OD, 'if (c < 0 && !odeurCachee(monde, org, x, y)) c = floconSuivi(monde, org, x, y, n, null);', '', route],
  ['B8', 'elle quitte une odeur encore cachée pour un flocon déjà pris', OD, 'if (c < 0 && !odeurCachee(monde, org, x, y)) c', 'if (c < 0) c', route],
  ['B11', 'révélés ensemble, deux Routes vont au même flocon', OD, 'let c = floconSuivi(monde, org, x, y, n, dejaVise);', 'let c = floconSuivi(monde, org, x, y, n, null);', route],
  ['B12', 'une fin sur un flocon connu saute au suivant', OD, 'if (g !== 0 && gisementRevele(monde, g, org) && !vientDeSeMontrer(monde, g, n)) return;', '', route],
  ['B13', 'la fin posée sur le flocon caché même ne le dit pas', OD, ' && !vientDeSeMontrer(monde, g, n)) return;', ') return;', route],
  ['B14', 'un Appel laisse le flocon à la Route', OD, 'const c = floconSuivi(monde, org, t.x, t.y, n, dejaAppele);', 'const c = floconSuivi(monde, org, t.x, t.y, n, dejaVise);', route],
  ['B15', 'la fin d\'une Route ne compte pas comme une prise', OD, 'if (liste[r].type === TYPE_ROUTE) {\n    const J', 'if (false) {\n    const J', route],
  ['B16', 'un Appel ne compte pas comme une prise', OD, '  return dejaAppele(monde, org, g);', '  return false;', route],
  ['B17', 'une odeur d\'un flocon déjà montré compte comme cachée', OD, 'if (sansTache[g] === 1 || gisementRevele(monde, g, org)) continue;', 'if (sansTache[g] === 1) continue;', route],
  ['B20', 'un flocon caché dont l\'écran ne montre aucune odeur retient la Route', OD, 'if (sansTache[g] === 1 || gisementRevele(monde, g, org)) continue;', 'if (gisementRevele(monde, g, org)) continue;', route],
  ['B18', 'deux étiquettes au même flocon', RE, 'if (!modele.parees.some(p => p.t0 === t && p.flocon === a2)) {', '{', ecranT],
  ['B19', 'deux flocons, une étiquette', RE, 'p.t0 === t && p.flocon === a2', 'p.t0 === t', ecranT],
  // H : [D'abord] sur la tête d'une Route en attente (neuf-s1-1-g, contact 42)
  ['H1', 'la tête d\'un jalon en attente ne se touche pas', CT, 'a.jalons.some(([jx, jy]) => surGoutte(w, jx, jy, camera.echelle, true))', 'false', ecranT],
  ['H2', 'seul le premier jalon se touche', CT, 'a.jalons.some(([jx, jy]) => surGoutte(w, jx, jy, camera.echelle, true))', 'surGoutte(w, a.x, a.y, camera.echelle, true)', ecranT],
  ['H3', 'la tête d\'un jalon a la taille de celle d\'un Appel', SE, '(jalon ? TETE_JALON * e : TETE_EPINGLE)', '(TETE_EPINGLE)', ecranT],
  ['H4', 'la tête ne suit pas l\'échelle de l\'écran', SE, 'const e = jalon && vise.ecran > 0 ? vise.ecran : 1;', 'const e = 1;', ecranT],
  ['H5', 'un mur sous la tête répond avant elle', OR, "  const goutte = enRoute(x, y);\n  if (goutte !== null) return parti(goutte);\n", '', ecranT],
  ['B9', 'la carte dit que c\'est un Appel', RE, 'texte = route ? ODEUR_SUIVIE_ROUTE : ODEUR_SUIVIE', 'texte = ODEUR_SUIVIE', route],
  ['B10', 'l\'écran propose encore la Route comme un raccourci', TO, "route: I('La Route est un Appel qui passe par où tu veux')", "route: I('La roche allonge le chemin : trace-le toi-même')", ['tests/propositions-s2c3.test.mjs']],
  // C : recoudre à la croix d'une rupture (point 4)
  ['C1', 'la croix ne se touche pas', CT, 'croisee = formes ? lireCroix(sx, sy, w) : null;', 'croisee = null;', couture],   // (motif refondu, décision 211 a : lireRien)
  ['C2', 'la croix passe avant une épingle', CT, 'croisee = formes ? lireCroix(sx, sy, w) : null;', 'croisee = lireCroix(sx, sy, w);', couture],   // (motif refondu, décision 211 a : lireRien)
  ['C3', 'le glisser jusqu\'à la croix pose un Appel', CT, "if (c !== null && c.refus === null) return { nom: 'relier', r: direPrise(reponseCouture(c)), depart: [c.a] };", '', couture],
  ['C4', 'là où Relier est fermé, la croix répond', CT, 'j2 && ouverte(ORDRE_COUTURE) ?', 'j2 ?', couture],
  ['C5', 'refermée, la croix répond encore', CT, ' && vue.proprio[k.y * vue.W + k.x] !== JOUEUR) { dMin = d; mieux = k; }', ') { dMin = d; mieux = k; }', couture],
  ['C6', 'un glisser refusé ne dit pas pourquoi', CT, 'const k = croixRompue(sx, sy); if (k !== null) direCouture(coutureMemo(k));', '', couture],
  ['C7', 'un toucher refusé ne dit pas pourquoi', CT, 'effet(() => { e.faire(); if (c !== null || !k.boucle) direCouture(c); }, e.appel)', 'effet(() => { e.faire(); }, e.appel)', couture],   // (motif refondu, décisions 211 a : lireRien, et 211-6)
  ['C8', 'un toucher refusé ne pose pas l\'Appel', CT, 'effet(() => { e.faire(); if (c !== null || !k.boucle) direCouture(c); }, e.appel)', 'effet(() => { if (c !== null || !k.boucle) direCouture(c); }, e.appel)', couture],   // (motif refondu, décisions 211 a : lireRien, et 211-6)
  ['C9', 'la feuille n\'offre pas l\'Appel ordinaire', HU, "decision('recoudre'), ...(a !== null && a.cible !== null ? [decision(a.nom)] : [])]", "decision('recoudre')]", couture],
  ['C10', 'la feuille de la croix ne trace pas le passage', CT, "if (feuille?.genre === 'rupture' && fantome === null) {", 'if (false) {', couture],
  ['C11', 'la feuille reste quand les bras se sont joints', CT, 'if (c === null || c.refus !== null) feuille = null; else if (c !== feuille.couture)', 'if (c === null || c.refus !== null) { /* rien */ } else if (c !== feuille.couture)', couture],
  ['C12', 'la croix d\'une rivale morte se touche aussi', RE, 'if (o.soi === true) s.coutures.push', 'if (true) s.coutures.push', couture],
  ['C13', 'le trou devant un bras ne se touche pas', RE, 'const p = versEcran(o.x, o.y, PC); s.coutures.push({ x: o.x, y: o.y, px: p.x, py: p.y, r: RAYON_COUTURE * e });', 'const p = versEcran(o.x, o.y, PC);', couture],
  ['C14', 'un éclat de deux cellules fait un bras', CO, 'if (assez(vue, g.i)) bras.push(g);', 'bras.push(g);', couture],
  ['C15', 'un bras loin de la croix compte', CO, 'PORTEE_COUTURE = 14', 'PORTEE_COUTURE = 40', couture],
  ['C16', 'l\'ordre part avec les cellules mais sans ses deux bras', OR, 'jalons: [k.a, k.b] }, chemin: k.chemin });', 'jalons: [k.a, k.a] }, chemin: k.chemin });', couture],
  // D : une plaie devant les deux têtes d'un Relier (point 4)
  ['D1', 'il s\'use pendant la plaie', IN, ' || plaieDevant(monde, org.id, t) ? 0 : 10);', ' ? 0 : 10);', relier],
  ['D2', 'une seule tête fermée suffit', RL, 'enPlaie(cicatrice[T[0]], monde.tic) === 1 && enPlaie(', 'enPlaie(cicatrice[T[0]], monde.tic) === 1 || enPlaie(', relier],
  // E : la branche morte, la règle et son miroir (point 5)
  ['E1', 'un flocon vide sert encore', BR, 'G[g].reste > 0 && gisementRevele', 'gisementRevele', branche],
  ['E2', 'un flocon où il reste à manger ne sert pas', BR, 'if (g !== 0 && G[g].reste > 0 && gisementRevele(monde, g, org)) utile[i] = 1;', '', branche],
  ['E3', 'une épingle ne sert pas', BR, '    noterPres(monde, org, W, t.y * L + t.x);\n', '', branche],
  ['E4', 'la remontée passe le cœur', BR, '    if (coeur) break;\n', '', branche],
  ['E5', 'le passage d\'un Relier ne sert pas', BR, 'if (t.chemin === undefined) continue;', 'continue;', branche],
  ['E6', 'la branche s\'arrête à la cellule touchée', BR, '    p = s;\n', '    break;\n', branche],
  ['E7', 'elle remonte au-delà de ce qui sert', BR, '      if (sert) break;\n', '', branche],
  ['E8', 'elle laisse la coupe au corps', BR, 'if (pas[i] >= 0 && vu[i] === 0 && (boule[i] === 0 || !tient(monde, id, vu, i))) cellules', 'if (pas[i] >= 0 && vu[i] === 0 && boule[i] === 0) cellules', branche],
  ['E9', 'elle mord sur le tronc', BR, 'if (pas[i] >= 0 && vu[i] === 0 && (boule[i] === 0 || !tient(monde, id, vu, i))) cellules', 'if (pas[i] >= 0 && vu[i] === 0) cellules', branche],
  ['E10', 'un moignon se rétracte', BR, 'BRANCHE_MIN = 5', 'BRANCHE_MIN = 1', branche],
  ['E11', 'sans branche morte, la raison est celle d\'une structure', RN, "cellule ? 'cible invalide' : 'structure inconnue'", "'structure inconnue'", branche],
  ['E12', 'une cellule hors du lieu n\'est pas vérifiée', RN, 'n = dedans ? brancheMorte', 'n = true ? brancheMorte', branche],   // (motif refondu, T2b-20)
  ['E13', 'l\'écran croit qu\'un flocon vide sert', BE, 'if (g >= 0 && vue.gisements[g * GI_LARGEUR + GI_RESTE] > 0) utile[i] = 1;', 'if (g >= 0) utile[i] = 1;', branche],
  ['E14', 'l\'écran oublie les épingles', BE, 'points.push(vue.epingles[b + EP_Y] * W + vue.epingles[b + EP_X]);', '', branche],
  ['E15', 'l\'écran coupe sans les voisines', BE, 'if (j >= 0) boule[j] = 1; }', 'if (j >= 0) boule[j] = 0; }', branche],
  ['E16', 'l\'écran laisse la coupe au corps', BE, 'if (boule[i] === 0 || !tient(vue, vu, i)) aval.push(i); }', 'if (boule[i] === 0) aval.push(i); }', branche],
  ['E17', 'la règle coupe sans les voisines', BR, 'if (proprio[j] === id && ouvert(monde, id, p, d)) boule[j] = 1; }', 'if (proprio[j] === id && ouvert(monde, id, p, d)) boule[j] = 0; }', branche],
  // (refondu au lot T3-2, décision 242 b : une structure porte les mêmes rangs. Forme d'avant : « cellule ? Math.min(RANG_MAX, pas[i] - fourche + 1) : 1; »)
  ['E18', 'le bras meurt par son milieu', RN, 'rendue[i] = pas[i] < 0 ? 1 : Math.min(RANG_MAX, pas[i] - fourche + 1);', 'rendue[i] = 1;', branche],
  ['E19', 'le bras meurt par la fourche', RN, 'pas[i] - fourche + 1)', 'RANG_MAX - pas[i] + fourche)', branche],
  // (refondu au lot T3-2 : à rang égal, celle qui n'a plus d'appui part d'abord. Forme d'avant : « (r > 0) & (rendue[j] > r) »)
  ['E20', 'sous le seuil, une cellule n\'attend pas', CR, '(r > 0) & ((rendue[j] > r) | ', '0 & ((rendue[j] > r) | ', branche],
  ['E21', 'elle fond de tout son rang', RN, 'ri = rendue[i] === 0 ? 0 : 1;', 'ri = rendue[i];', branche],
  ['E22', 'elle lègue de tout son rang', CP, 'rr = monde.rendue[i] === 0 ? 0 : 1', 'rr = monde.rendue[i]', branche],
  ['E23', 'les murs ne se contournent pas', BR, 'distances.calculer(monde.mur, source, 1)', 'distances.calculer(new Uint8Array(monde.N), source, 1)', branche],
  ['E24', 'une part détachée mène à l\'épingle', BR, 'if (pas[i] >= 0 && (d < dm', 'if ((d < dm', branche],
  ['E25', 'une Poussée en cours ne garde pas son bras', BR, 'if (p !== null && p.epingle === t.n && p.faites < p.n)', 'if (false)', branche],
  ['E26', 'elle le garde, son chemin fait', BR, ' && p.faites < p.n) noterPres(monde, org, W, p.chemin[p.faites])', ') noterPres(monde, org, W, p.chemin[Math.min(p.faites, p.n - 1)])', branche],
  ['E27', 'elle le garde, son épingle levée', BR, '  for (const t of E.intentions) {\n', '  if (p !== null) noterPres(monde, org, W, p.chemin[p.faites]);\n  for (const t of E.intentions) {\n', branche],
  ['E28', 'l\'écran croit qu\'une part détachée y mène', BE, 'proprio[i] === JOUEUR && pas[i] >= 0 && dist[i] < dm', 'proprio[i] === JOUEUR && dist[i] < dm', branche],
  ['E29', 'l\'écran oublie la Poussée', BE, 'P[PP_FAITES] < P[PP_N]) points.push(P[PP_PREMIER + P[PP_FAITES]]);', 'false) points.push(0);', branche],
  ['E30', 'l\'écran la lit au début de son chemin', BE, 'points.push(P[PP_PREMIER + P[PP_FAITES]]);', 'points.push(P[PP_PREMIER]);', branche],
  ['E31', 'l\'écran la garde, son chemin fait', BE, ' && P[PP_FAITES] < P[PP_N]) points', ') points', branche],
  ['E32', 'l\'écran la garde pour une autre épingle', BE, 'P[PP_EPINGLE] === vue.epingles[b + EP_NUMERO] && ', '', branche],
  // F : l'aperçu de [Rétracter] (point 5)
  ['F1', 'le champ 45 ne dit rien', FA, 'F.acteCode = COMMANDES.rendre; F.acteX = RENDU[0]; F.acteK1 = Math.round(1000 * RENDU[2]);', '', branche],
  ['F2', 'il promet toute la matière du bras', FA, 'F.acteK1 = Math.round(1000 * RENDU[2])', 'F.acteK1 = Math.round(1000 * RENDU[1])', branche],
  ['F3', 'seules les cellules déjà mortes se montrent', FA, '(rentre && vu[i] !== 0 ? direct[i] & 2 : 0)', '0', branche],
  ['F4', 'les cellules du bras se comptent aussi comme mortes', FA, 'const i = C.morts[a]; if (!rentre || (direct[i] & 2) === 0) { b[i] |= 1; k0++; }', 'const i = C.morts[a]; { b[i] |= 1; k0++; }', branche],
  ['F5', 'la ligne ne dit pas combien partent', HU, '${rentre || `${tete}${termes}`}${suite', '${`${tete}${termes}`}${suite', branche],
  ['F6', 'à l\'aperçu, le bras rentré rougeoie comme une chute', EJ, "etat.fantome?.type === 'rendre' ? COULEURS.rentre : COULEURS.tombe", 'COULEURS.tombe', branche],
  // G : toucher un bras mort (point 5)
  ['G1', 'le toucher ne l\'ouvre pas', CT, 'if (mort !== null && sel.candidats.length === 0) return effet(() => ouvrirBras(mort.y * vue.W + mort.x, w));', '', branche],   // (motif refondu, décision 211 a : lireRien)
  ['G2', 'là où Rendre est fermé, la feuille s\'ouvre', CT, "if (!j2 || !ouverte('rendre')) return -1;", 'if (!j2) return -1;', branche],   // (motif refondu, T2b-20)
  ['G3', 'le sol à trois cellules l\'ouvre aussi', CT, 'const PORTEE_BRAS = 1.25;', 'const PORTEE_BRAS = 3.5;', branche],
  ['G4', 'un flocon ou une tache à côté du bras cède', CT, "if (!seul && (c === null || (!vide && (c.typeAppel !== 'etendue' || c.x !== x || c.y !== y)) || tacheDe(vue, y * W + x) >= 0)) return -1;", '', branche],   // (motif refondu, T2b-20, puis T2b-24)
  ['G5', 'l\'appui long ne le trouve pas à l\'aimant', CT, 'Math.max(PORTEE_BRAS, aimant() / camera.echelle)', 'PORTEE_BRAS', branche],
  ['G6', 'un flocon vide sur le bras prend l\'Appel', CT, 'if (mort === null && j2 && appelSurCorps(sel) && (sel.proprio !== JOUEUR || sousMontre(sel.cellule, w)))', 'if (j2 && appelSurCorps(sel))', branche],   // (motif refondu, T2b-20)
  ['G7', 'sur une forme, [Rétracter] rend la branche aval', CT, 'if (b !== null) feuille.branche = b;', '', branche],
  ['G8', 'la feuille reste quand le bras est parti', CT, "if (b.refus === 'part') feuille = null; else if (b.appels", 'if (b.appels', branche],   // (motif refondu, T2b-20 ; 257 : un bras qui sert de nouveau garde sa feuille, qui le dit)
  ['G9', 'la feuille d\'une forme ne dit pas que le bras est mort', HU, 'if (mort !== null) base.vu = [ligneBrasMort(mort.n), ...base.vu];', '', branche],
  ['G10', 'la feuille n\'a pas son bouton', HU, "...(feuille.refus === null && ouverte('rendre') ? [decision('retracter')] : [])", '', branche],   // (motif refondu, T2b-20)
  ['G11', 'la feuille tait ce que devient le bras laissé', TO, " Laissé, il s\\'amincit seul, le plus souvent.", '', branche],
  ['G12', 'le sol d\'un flocon vide, à côté du bras, y pose encore un Appel', CT, "if (!seul && (c === null || (!vide && (c.typeAppel", "if (!seul && (c === null || ((c.typeAppel", branche],   // (motif refondu, T2b-24)
  ['G13', 'un flocon où il reste à manger cède aussi au bras', CT, 'vue.gisements[g * GI_LARGEUR + GI_RESTE] <= 0', 'true', branche],
  // R : la réunion de T2b-1b et de T2b-3 (§ 0.83) — un bras rétracté n'a qu'une cause, et une Poussée n'en part pas
  ['R1', 'le rang d\'une cellule rétractée multiplie ce que sa mort compte', CP, 'const rr = monde.rendue[i] === 0 ? 0 : 1,', 'const rr = monde.rendue[i],', reunion],
  ['R2', 'la rangée du gain dit encore que le corps maigrit', GA, 'e.e === ETATS_GAIN.maigrit && R[0].part[F + FA.rendue] < 0', 'false', reunion],
  ['R3', 'la branche se dit même quand le corps grandit', GA, 'e.e === ETATS_GAIN.maigrit && R[0].part[F + FA.rendue] < 0', 'R[0].part[F + FA.rendue] < 0', reunion],
  ['R4', 'tout corps qui maigrit se dit rétracté', GA, 'e.e === ETATS_GAIN.maigrit && R[0].part[F + FA.rendue] < 0', 'e.e === ETATS_GAIN.maigrit', reunion],
  ['R5', 'la feuille dit où des cellules maigrissent pendant que le bras fond', GA, '-x[F + FA.maigre], lieuFonte(vue, a, -x[F + FA.maigre])', '-x[F + FA.maigre], lieuDe(vue, fonte, -x[F + FA.maigre])', reunion],
  ['R6', 'la cause le dit aussi', GA, 'c.lieu = lieuFonte(vue, a, b.part[f] - a.part[f])', 'c.lieu = lieuDe(vue, fonte, b.part[f] - a.part[f])', reunion],
  ['R7', 'où des cellules maigrissent ne se dit plus jamais', GA, '(a.part[F + FA.rendue] < 0 ? -1 : lieuDe(vue, fonte, s))', '-1', reunion],
  ['R8', 'une cellule du bras qui attend son tour est « sauvée »', FA, 'if (!rentre || (direct[i] & 2) === 0) b[i] |= FANTOME_SAUVEE;', 'b[i] |= FANTOME_SAUVEE;', reunion],
  ['R9', 'une Poussée part d\'un bras qui se rétracte', CH, 'monde.tDelie[i] < 0 && monde.rendue[i] === 0; }', 'monde.tDelie[i] < 0; }', poussee],
  ['R10', 'son chemin continue depuis une cellule qui se rétracte', PO, ' && tDelie[i] < 0 && rendue[i] === 0 ?', ' && tDelie[i] < 0 ?', poussee],
  ['R11', 'ce qu\'elle gagne se compte du bras qui part', CH, 'if (reliee(monde, id, i) && (lab === 0 || monde.corps[i] === lab)) M[i] = 1;', 'if (monde.tDelie[i] < 0 && (lab === 0 || monde.corps[i] === lab)) M[i] = 1;', poussee],   // (motif refait, lot T2b-22 : la même réponse, moins chère)
  ['R12', '« ton bras y est déjà » d\'un bras qui part', CH, 'if (reliee(monde, id, i) && (lab === 0 || corps[i] === lab) && de[i] < dCorps)', 'if (monde.tDelie[i] < 0 && (lab === 0 || corps[i] === lab) && de[i] < dCorps)', poussee],
  ['R13', 'le bras qui bouche seul se dit un mur', CH, 'if (essai(SANS_RENTRE)) W.cause = C.rentre;', 'if (essai(SANS_RENTRE)) W.cause = C.mur;', poussee],
  ['R14', 'une plaie derrière lui ne se dit plus', CH, 'essai(SANS_RENTRE | SANS_PLAIE))', 'essai(SANS_PLAIE))', poussee],
  ['R15', 'une rivale derrière lui non plus', CH, 'essai(SANS_RENTRE | SANS_PLAIE | SANS_RIVALE)', 'essai(SANS_PLAIE | SANS_RIVALE)', poussee],
  ['R16', 'le chemin passe par n\'importe quelle cellule du corps', CH, '(sans & SANS_RENTRE) === 0 || monde.rendue[j] === 0', '(sans & SANS_RENTRE) === 0', poussee],
  ['R17', 'le bout d\'un Relier qui se rétracte se dit coupé', CH, '? C.rentre : C.coupe', '? C.coupe : C.coupe', poussee],
  ['R18', 'l\'écran prend ce refus pour un mur', RE2, "[R.brasSeRetracte]: { mot: () => 'le bras qui y mène se rétracte', remede: 'Attends qu\\'il soit parti.' }", "[R.brasSeRetracte]: { cause: 'mur', remede: REMEDES_ARRET.mur }", pousseeE],
  ['R19', 'le second cœur fondu dit encore avoir rendu son sucre', RE2, 'ton second cœur a fondu dans le premier.', 'ton second cœur a rendu son sucre au premier.', reunion],
  ['R20', 'sa naissance promet encore tout son sucre', RE2, 'ce que ton Trésor peut tenir.', 'son sucre.', reunion],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b1b.mjs <copie> [--json] [--seules=A1,D2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b1b : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
