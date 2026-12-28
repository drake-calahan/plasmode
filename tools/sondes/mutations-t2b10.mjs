// PLASMODE v2 — les mutations du lot T2b-10 (décisions 217 b, 218, 221 b et 224 du cahier du J3 ; docs/v2/s1/lot-t2b-10.md), sur le modèle de mutations-t2b6.mjs.
// N : ce qui nourrit son cœur, dans la trame et à l'aperçu (218 a et c) ; F : le filet (218 b) ; L : la Lame s'arrête où s'arrête la portée (224 a) ; P : la coupe que l'écran propose (221 b) ;
// A : le trait de la coupe d'Azur (224 d) ; C : la parade se cale sur la portée (224 c) ; I : son cœur arrête la Lame avant toute cellule (essai I7) ;
// G : le geste de la Lame (236) : qui elle coupe, l'aperçu qui le dit, un trait qui se voit, et que le doigt obtient.
// D : d'où mange son cœur, relu par quatre lecteurs (244) : la feuille dit vrai, le point sort de l'anneau et garde sa place, la carte de lecture se pose contre son cœur, le trait évite ton corps.
// Relevé : docs/v2/s1/releves/t2b10-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b10.mjs <copie> [--json] [--seules=N1,L1…]
//         node tools/sondes/mutations-t2b10.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RE = 'src/logique/repas.js', TR = 'src/logique/trame.js', FA = 'src/jeu/fantome.js', FI = 'src/interface/filet-coeur.js', CO = 'src/logique/coupe.js', TF = 'src/logique/trame-format.js', OF = 'src/interface/offre.js',
  CT = 'src/interface/controle.js', TL = 'src/interface/trace-lame.js', CP = 'src/interface/coupe-proposee.js', PR = 'src/interface/propositions.js', EC = 'src/interface/ecran-j2.js', SU = 'tools/sondes/suivre-ecran.mjs', RT = 'src/interface/textes/ressenti.js', PA = 'src/interface/parer.js', PO = 'src/interface/automates/politique-contact.js', SI = 'src/interface/signes.js', TO = 'src/interface/trace-ordres.js', LE = 'src/interface/lentilles.js', HU = 'src/interface/hud.js', PP = 'src/jeu/principal.js',
  FE = 'src/interface/feuille-azur.js', TX = 'src/interface/textes/ordres.js', LU = 'src/interface/lumiere-lame.js', AC = 'src/interface/textes/acte1.js', PX = 'src/interface/textes/parades.js', OB = 'src/interface/observer.js', VO = 'src/interface/automates/vue-observee.js';
const repas = ['tests/repas-218.test.mjs'], filet = ['tests/filet-218.test.mjs'], portee = ['tests/portee-lame-224.test.mjs'], propose = ['tests/proposer-lame-221.test.mjs'], azur = ['tests/trait-azur-224.test.mjs'], bras = ['tests/bras-coupe-228.test.mjs'], parer = ['tests/parer-ecran-215.test.mjs'], automate = ['tests/plans-contact-s1.test.mjs'], geste = ['tests/geste-lame-236.test.mjs'], page = ['tests/doigt-236.test.mjs'], mange = ['tests/coeur-mange-244.test.mjs'], causes = ['tests/causes-184.test.mjs'], observe = ['tests/observer-j2.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // N : ce qui nourrit son cœur (218 a et c, 217-2)
  ['N1', 'le chemin passe une diagonale fermée', RE, ' || !ouverte(monde, i, d)) continue;', ') continue;', repas],
  ['N2', 'un flocon vide nourrit encore', RE, 'if (r > 0) { bits', 'if (r >= 0) { bits', repas],
  ['N3', 'l\'annonce lit une cellule cachée', RE, '(revele !== null && revele[j] !== 1 && montre[j] === 0) || ', '', repas],
  ['N4', 'l\'annonce oublie les cellules des chemins montrés', RE, 'revele[j] !== 1 && montre[j] === 0', 'revele[j] !== 1', repas],
  // (forme d'avant : la garde seule ôtée ; elle survivait, le parcours parti d'une case hors du monde ne trouvant rien)
  ['N5', 'son cœur caché, son repas paraît', TR, 'if (az === null || vi[VI_X] < 0) return;\n  const n = cheminsDuRepas(monde, az.id, vi[VI_Y] * monde.L + vi[VI_X],', 'if (az === null) return;\n  const n = cheminsDuRepas(monde, az.id, az.etat.coeurs[0].cellule,', repas],
  ['N6', 'l\'aperçu parle d\'un cœur que tu ne vois pas', FA, 'if (revele[coeur] !== 1) { t.phrase = PHRASES_LAME.pasVu; return; }', '', repas],
  ['N7', 'l\'aperçu promet une faim déjà là', FA, 'if (cheminsDuRepas(src, az.id, coeur, null, null, W.montre, 0) === 0) { t.phrase = PHRASES_LAME.dejaPlus; return; }', 'cheminsDuRepas(src, az.id, coeur, null, null, W.montre, 0);', repas],
  ['N8', 'il dit toujours « ne mangera plus »', FA, 't.phrase = t.n > 0 ? PHRASES_LAME.encore : PHRASES_LAME.plus;', 't.phrase = PHRASES_LAME.plus;', repas],
  ['N9', 'une coupe arrêtée au cœur avant toute cellule promet un repas', FA, "c.type !== 'couper' || refus !== 0) return;", "c.type !== 'couper' || (refus !== 0 && refus !== 3)) return;", repas],   // (refondue, 260 a, 5 ; forme d'avant : « un trait arrêté au cœur ne dit rien », quand sa coupe réussie portait cette raison)
  // F : le filet (218 b)
  ['F1', 'le filet se montre toujours', FI, 'if (!filetDit(vue)) return false;\n', 'if (!filetDit(vue)) return false;\n  if (vue !== null) return true;\n', filet],
  ['F2', 'un autre ordre que la Lame l\'appelle', FI, 'return etat.lame === true ||', "return etat.lame === true || etat.arme !== undefined ||", filet],
  ['F3', 'jamais vue, la case n\'est plus pâle', FI, '!== 0 ? VU : PALE);\n  for (let i', '!== 0 ? VU : VU);\n  for (let i', filet],
  ['F4', 'le chemin coupé garde son trait plein', FI, 'ici - 1, apercu ? COUPE : vu(i, ici - 1)', 'ici - 1, vu(i, ici - 1)', filet],
  ['F5', 'la vue bouge, le filet reste', FI, " || M.cx !== camera.cx || M.cy !== camera.cy", '', filet],
  ['F6', 'il se montre avec toute bulle', FI, '(bulle.signe === SIGNE_REPAS || bulle.id === \'lame\')', 'true', propose],
  // L : la Lame s'arrête où s'arrête la portée (224 a)
  ['L1', 'le trait coupe sur toute sa longueur', CO, 'if (bornee && toutLeTrait(monde, o)', 'if (false && toutLeTrait(monde, o)', portee],
  ['L2', 'une rivale aussi est bornée', CO, 'if (bornee && toutLeTrait(monde, o)', 'if (bornee', portee],
  ['L3', 'le trait reprend après l\'ombre', TF, 'if (!porte(y * W + x)) { if (dedans) break; continue; }', 'if (!porte(y * W + x)) continue;', portee],
  ['L4', 'il part de son départ, éclairé ou non', TF, 'if (!dedans) { dedans = true; s[0] = x; s[1] = y; s[4] = k / n; }', 'if (!dedans) { dedans = true; s[0] = x0; s[1] = y0; s[4] = 0; }', portee],
  ['L5', 'l\'écran ne raccourcit pas', OF, 'return { ...c, x0: MORCEAU[0], y0: MORCEAU[1], x1: MORCEAU[2], y1: MORCEAU[3], de: MORCEAU[4], a: MORCEAU[5] };', 'return c;', portee],
  ['L6', 'il raccourcit dans un lieu qui ne le fait pas', OF, '  if (!suit && !Z.some(z => (z & PL_TRAIT) !== 0)) return c;\n', '', portee],
  ['L7', 'une coupe qui ne prend rien part quand même', OF, ' : court !== c && !prend(vue, court)) return REFUS_ECRAN.courte;', ' : false) return REFUS_ECRAN.courte;', portee],
  ['L8', '[Trancher] part sans prendre sa cellule', OF, 'x >= 0 ? !surLaLame(court, x, y)', 'x >= 0 ? false', portee],
  ['L9', 'le trait sous le doigt reste plein au-delà', CT, 'de = court?.de ?? 0, a = court?.a ?? 1; return', 'de = 0, a = 1; return', portee],
  ['L10', 'une coupe trop courte range la Lame', CT, ' || raison === REFUS_ECRAN.courte || morsurePasPrise', ' || morsurePasPrise', portee],
  ['L11', 'aucune barre où elle s\'arrête', TL, "  if (a < 1) ligne(ctx, vx - bx, vy - by, vx + bx, vy + by, COULEURS_LAME.trait, PLEIN, e);\n", '', portee],
  ['L12', 'le refus ne dit pas quoi faire', RT, ' : approche ton corps.', '.', portee],
  // P : la coupe que l'écran propose (221 b)
  // (P1, « elle se propose sans Appel libre », ôtée : refusCoupe le refuse aussi ; la garde de traitQuiAffame n'évite que la recherche)
  ['P2', 'elle se propose quand un autre flocon le nourrit', CP, ' || mangeEncore(vue, coeur, c)) continue;', ') continue;', propose],
  ['P3', 'un flocon que tu n\'as pas vu ne compte pas', CP, 'if (F[r * RF_LARGEUR + RF_NUMERO] >= 0) sol[', 'if (false) sol[', propose],
  ['P4', 'un flocon à une case ne compte pas', CP, 'const TOUT_PRES = 1;', 'const TOUT_PRES = 0;', propose],
  ['P5', 'une case libre entre deux bouts ne se referme pas', CP, ' && !(sienne && P[j] === PROPRIO_LIBRE)) continue;', ') continue;', propose],
  ['P6', 'ta cellule ferme une diagonale pour toujours', CP, '(P[y * W + a] === PROPRIO_MUR || P[b * W + x] === PROPRIO_MUR)', '((P[y * W + a] !== 0 && P[y * W + a] !== org) || (P[b * W + x] !== 0 && P[b * W + x] !== org))', propose],
  ['P7', 'un mur ne ferme plus la diagonale', CP, '      if (PAS_X[d] !== 0 && PAS_Y[d] !== 0 && (P[y * W + a] === PROPRIO_MUR || P[b * W + x] === PROPRIO_MUR)) continue;\n', '', propose],
  ['P8', 'le trait proposé se casse en route', CP, 'traitALaPortee(vue, c) !== c || ', '', propose],
  ['P9', 'l\'ombre de son corps se lit', CP, 'if (P[j] !== org && (repas[j] & RP_MASQUE) === 0', 'if (P[j] !== org', propose],
  ['P10', 'sa ligne n\'est pas la dernière', PR, 'const MORDRE = 0, LAME = PROPOSITIONS.length - 1', 'const MORDRE = 0, LAME = PROPOSITIONS.length - 2', propose],
  ['P11', 'la Lame armée, la bulle reste', PR, "arme = etat.lame === true ? 'lame' : etat.arme;", 'arme = etat.arme;', propose],
  ['P12', 'elle ne revient jamais', PR, 'cause: traitQuiAffame, revient: REVIENT_LAME,', 'cause: traitQuiAffame, revient: 0,', propose],
  ['P13', 'elle se redit au même trait', PR, 'calme: (vue, etat, echelle) => traitQuiAffame(vue, etat, echelle) === null }', 'calme: () => true }', propose],
  ['P14', 'la Lame armée, le trait s\'efface', PR, "if (!vue || !ouverte[LAME] || etat?.lame !== true || etat.fantome)", 'if (true)', propose],
  ['P15', 'il couvre l\'aperçu d\'une coupe', PR, ' || etat.fantome) { guide', ') { guide', propose],
  ['P16', 'l\'écran ne le dessine pas', EC, '    if (trait !== null) tracerTraitPropose(ctx, camera, trait, d.e);', '', propose],
  ['P17', 'il se dessine en tirets, comme un bras à recoudre', TL, 'ligne(ctx, R.x0, R.y0, R.x1, R.y1, COULEURS_LAME.trait, PLEIN, e);\n  ligne(', 'ligne(ctx, R.x0, R.y0, R.x1, R.y1, COULEURS_LAME.trait, TIRETS, e);\n  ligne(', propose],
  ['P18', 'qui suit l\'écran ne la joue pas', SU, 'else donner(c); return; }', 'return; }', propose],
  // A : le trait de la coupe d'Azur se dessine (224 d)
  ['A1', 'le trait dit aussi ce qui est caché', TR, '!morceauAPortee(l.x, l.y, l.x1, l.y1, L, vueDuJoueur, TRAIT)', '!morceauAPortee(l.x, l.y, l.x1, l.y1, L, () => true, TRAIT)', azur],
  ['A2', 'l\'annonce cachée montre son trait', TR, 'if (REVELE[caseAnnonce(monde, o, l)] !== 1 || !morceauAPortee', 'if (!morceauAPortee', azur],
  ['A3', 'une Morsure annoncée a un trait', TR, 'if (l.genre !== GENRES_INTENTION.coupeEtrangere || l.cible !== 1 || l.acte !== 0) continue;', 'if (l.genre === 0 || l.cible !== 1 || l.acte !== 0) continue;', azur],
  ['A4', 'la coupe d\'une autre se dessine sur toi', TR, 'l.cible !== 1 || l.acte !== 0) continue;', 'l.acte !== 0) continue;', azur],
  ['A5', 'le trait reste après la coupe', TR, 't.fill(-1); if (org === null) return;', 'if (org === null) return;', azur],
  ['A6', 'la page ne le dessine pas', EC, '    tracerTraitsAnnonces(ctx, camera, vue, d.e);', '    void tracerTraitsAnnonces;', azur],
  ['A7', 'il se dessine en tirets, comme refusé', TL, 'ctx.setLineDash(PLEIN); ctx.strokeStyle = COULEURS_LAME.noir; ctx.lineWidth = FOND_RAILS * e;', 'ctx.setLineDash(TIRETS); ctx.strokeStyle = COULEURS_LAME.noir; ctx.lineWidth = FOND_RAILS * e;', azur],
  ['A8', 'il est à une demi-case', TL, 'versEcranDans(camera, 2 * T[b + TC_X0] + 1, 2 * T[b + TC_Y0] + 1, p, 0.5)', 'versEcranDans(camera, 2 * T[b + TC_X0], 2 * T[b + TC_Y0], p, 0.5)', azur],
  // (A9, « sa ligne vide se dessine », ôtée : une ligne vide a ses deux bouts au même point, et un trait sans longueur ne se dessine pas)
  ['A10', 'il a la couleur du tien', TL, 'ctx.strokeStyle = COULEURS_LAME.sienne;', 'ctx.strokeStyle = COULEURS_LAME.trait;', azur],
  ['A11', 'ses deux rails n\'en font qu\'un', TL, 'const RAIL = 2.6,', 'const RAIL = 1.2,', azur],
  ['A12', 'la tige des ciseaux passe sur le trait', SI, 'if (aCote(x, y, o.ax, o.ay, u, w) < PRES_TRAIT * e) return false;', '', azur],
  ['A13', 'sans place qui le laisse voir, les ciseaux ne se montrent plus', SI, 'return la === -2 ? trouver(o, false) : la; }', 'return barree(o) ? la : trouver(o, false); }', azur],
  // (227) un mot ne se fait jamais barrer par un signe
  ['A14', 'le mot du trait tracé ne voit pas la tige', SI, 'else if (file(o)) long(liste, o.ax, o.ay, milieu(o), o.y, 8 * e);', '', azur],
  ['A15', 'il ne voit pas le trait d\'Azur', SI, "if (o.genre === 'coupeAzur' && barree(o)) long(liste, barre.x0, barre.y0, barre.x1, barre.y1, 10 * e);", '', azur],
  ['A16', 'la tige barre un mot de la carte', SI, 'R[4 * k + 3] / 2 + 4 * e)) return false;', 'R[4 * k + 3] / 2 + 4 * e)) break;', azur],
  ['A17', 'le mot ne va ni de côté en haut, ni de côté en bas', TO, 'for (let k = 0; k < 6; k++) { B.x = x1 + (k % 2', 'for (let k = 6; k < 6; k++) { B.x = x1 + (k % 2', azur],
  ['A18', 'la toile n\'a pas les places du ruban', LE, ': 28, eviterRuban, eviterFilet);', ': 28, eviterRessenti, eviterFilet);', azur],
  ['A19', 'le mot du trait tracé reste sous le filet', LE, 'if (!sousPanneau(MOT_RUBAN, filet)) eviter = filet;', '', filet],
  ['A20', 'le filet ne tient que le bout de ses pas', FI, 'for (let q = 0; q <= pas; q++) { if (n === PRISES.length)', 'for (let q = 0; q <= pas; q += pas) { if (n === PRISES.length)', filet],
  ['A21', 'la lumière de la Lame passe sur le mot du trait', EC, '    if (mot !== null) ctx.clearRect(mot.x - mot.l / 2, mot.y - mot.h / 2, mot.l, mot.h);\n', '', filet],
  ['A22', 'sans trait, la place du dernier mot reste vide', LE, 's.ressenti = null; s.motRuban = null;', 's.ressenti = null; s.motRuban = MOT_RUBAN;', filet],
  // réunion avec T2b-4 (228 a) : « Bras coupé », son fil et la croix de son bras
  ['A23', 'le mot du trait tracé ne voit pas le fil de « Bras coupé »', SI, 'if (attache(o)) long(liste, lien.x0, lien.y0, lien.x1, lien.y1, 8 * e); }', '}', bras],
  ['A24', 'il ne voit pas la croix d\'un bras coupé', SI, 'if (q.coupe) tenue(liste, q.xc, q.yc, 2 * DEMI_CROIX * e, 2 * DEMI_CROIX * e);', '', bras],
  // (235) « Coupe » reste contre son trait
  ['A25', 'barré au-dessus du doigt, le mot du trait s\'en va à côté du doigt', TO, "if (r.genre === 'lame' && contreLeTrait(B, r, largeur, hauteur, eviter)) return B;", '', azur],
  ['A26', 'contre son trait, il se met sous le doigt', TO, '- B.h / 2)) >= RAYON_DOIGT && !sousPanneau(B, eviter)) return true;', '- B.h / 2)) >= 0 && !sousPanneau(B, eviter)) return true;', azur],
  ['A27', 'il ne voit pas la flèche d\'un combat', SI, 'long(liste, o.tx - c, o.ty - s, o.tx + c, o.ty + s, 1.5 * o.r);', '', bras],
  ['A28', 'il ne voit pas l\'épingle d\'Azur', SI, "tenue(liste, o.x, o.y, o.l, o.h); if (o.genre === 'ordreAzur') continue;", "if (o.genre === 'ordreAzur') continue; tenue(liste, o.x, o.y, o.l, o.h);", bras],
  // C : la parade se cale sur la portée (224 c)
  ['C1', 'la parade ne regarde pas où la Lame s\'arrête', PA, 'const r = refusCoupe(vue, q, x, y);', 'const r = refusCoupe(vue, q);', parer],
  // (C2, forme d'avant : la parade avait sa propre lecture du cœur ; elle est à l'offre, avec le tracé, depuis I7)
  ['C2', 'un cœur dans l\'ombre arrête la parade', OF, 'const arret = arretDuCoeur(vue, court);\n  if (arret <= 1 && (x >= 0 ? !(projection(court, x, y) < arret)', 'const arret = arretDuCoeur(vue, c);\n  if (arret <= 1 && (x >= 0 ? !(projection(c, x, y) < arret)', parer],
  ['C3', '« trop loin » perd sa phrase', PA, 'raison === RAISONS.horsTerritoire && r !== REFUS_ECRAN.courte) raison = r;', 'raison === RAISONS.horsTerritoire) raison = r;', parer],
  // (C4, « son cœur » passe devant une Morsure qui n'a pas pris, ôtée : aucun essai ne tenait cet ordre, et la première raison lue suffit, T2b-10, après I7)
  // I : son cœur arrête la Lame avant toute cellule (essai I7)
  ['I1', 'le trait que son cœur arrête part quand même', OF, 'if (arret <= 1 && (x >= 0', 'if (false && (x >= 0', portee],
  ['I2', 'un trait qui prend une cellule avant son cœur se refuse', OF, '!prend(vue, court, arret))) return', 'true)) return', portee],
  ['I3', 'son second cœur ne compte pas', OF, 'if (S !== undefined) for (', 'if (false) for (', portee],
  ['I4', 'un cœur qui n\'est pas né arrête la Lame', OF, 'S[b + SC_ETAT] >= ETATS_SECOND.ne', 'S[b + SC_ETAT] >= 0', portee],
  ['I5', 'la Lame se range', CT, 'lame = (malPlacee(raison) || raison === RAISONS.coeur) && arme === null;', 'lame = malPlacee(raison) && arme === null;', portee],
  ['I6', 'la phrase n\'est pas mesurée avec les autres', RT, 'texteCoupeRefusee(R.coeur, true), ', '', portee],
  // (J2-52) observer() dit les seconds cœurs que la carte dessine, et l'automate à l'écran les lit là
  ['I7', 'observer() tait les seconds cœurs', OB, 'if (Se !== undefined) for (', 'if (false) for (', observe],
  ['I8', 'observer() dit né un cœur qui ne l\'est pas', OB, 'Se[b + SC_ETAT] >= ETATS_SECOND.ne)', 'Se[b + SC_ETAT] >= ETATS_SECOND.attend)', observe],
  ['I9', 'la vue observée ne les refait pas', VO, '(o.coeursSeconds ?? [])', '([])', observe],
  ['I10', 'un cœur parti reste dans la vue observée', VO, 'const Se = remplir(v.seconds, 0);', 'const Se = v.seconds;', observe],
  // U : l'automate de Premier contact s'approche du bras, puis de son cœur (224 a)
  ['U1', 'il redemande l\'endroit où l\'Appel s\'est usé', PO, '    if (a.finie >= 0) L.push(a.i);\n', '', automate],
  ['U2', 'une approche usée, il ne va pas à son cœur', PO, 'if (bras.etat === \'nourri\' && bras.coupe === null && memoire.approches.some(a => a.finie >= 0)) libres = presser(', 'if (false) libres = presser(', automate],
  ['U3', 'il va à son cœur sans attendre qu\'une approche s\'use', PO, 'bras.coupe === null && memoire.approches.some(a => a.finie >= 0)) libres', 'bras.coupe === null) libres', automate],
  // G : le geste de la Lame (236)
  ['G1', 'le trait qui croise les deux corps coupe le joueur', OF, 'cible = q.rivale > 0 ? q.rivale : q.moi ? JOUEUR : q.loin;', 'cible = q.moi ? JOUEUR : q.rivale > 0 ? q.rivale : q.loin;', geste],
  ['G2', 'la Lame arrêtée avant elle, le trait retombe sur le joueur', OF, ' if (rivale === 0) { compter(vue, c, true); rivale = plusGros(); }', '', geste],
  ['G3', 'de deux rivales, la première venue', OF, ' || COMPTE[p] > COMPTE[q])) q = p;', ')) q = p;', geste],
  ['G4', 'l\'aperçu dit « Trancher », sans dire qui', HU, "c.type === 'couper' ? `${quiEstCoupe(soucheCoupee(vue, c))} · ` : nom", 'nom', geste],
  ['G5', 'rien n\'offre l\'autre corps', HU, 'if (e.autreCorps && m.fantome !== null) {', 'if (false) {', geste],
  ['G6', 'le bouton ne change pas de corps', CT, 'annulerFantome(); lancer(o.autre, null, o.acte); return true;', 'return true;', geste],
  ['G7', 'sans Appel libre, la coupe passe au joueur sans le dire', CT, '    lancer(c, null, autre);', '    if (raison !== 0) lancer(autre); else lancer(c, null, autre);', geste],
  ['G8', 'sans Appel libre, elle se confirme', CT, 'if (offreCoupe()?.sansAppel === true) return refuserIci(COMMANDES.couper, RAISONS.aucunJeton);', '', geste],
  ['G9', 'sans Appel libre, la jumelle ferme l\'aperçu', CT, 'if (A[AA_RAISON] === RAISONS.aucunJeton && offreCoupe() !== null) return;', '', geste],
  ['G10', 'un Appel revenu, l\'aperçu reste grisé', CT, 'if (offreCoupe()?.sansAppel === true && libres() > 0) {', 'if (false) {', geste],
  ['G11', 'l\'écran n\'a pas le bouton', EC, ' montrer(autre, corps);', '', geste],
  ['G12', 'un trait d\'une case se propose', CP, 'if (l >= cases) return c;', 'return c;', propose],
  ['G13', 'la Lame armée, le trait oublie l\'échelle de la carte', PR, 'traitQuiAffame(vue, etat, echelle)?.coupe', 'traitQuiAffame(vue)?.coupe', propose],
  ['G14', 'le tracé garde les cases du doigt', CT, 'if (s !== null) return s;', '', page],
  ['G15', 'il ne suit que dans un sens', CT, 'if (pres(b, sx0, sy0) && pres(a, sx1, sy1)) return { coupe: c, envers: true };', '', page],
  ['G16', 'un seul bout suffit', CT, 'if (pres(a, sx0, sy0) && pres(b, sx1, sy1)) return', 'if (pres(a, sx0, sy0)) return', geste],
  ['G17', 'à l\'envers, le ruban dit les parts de l\'endroit', CT, 'de: s.envers ? 1 - a : de, a: s.envers ? 1 - de : a };', 'de, a };', geste],
  ['G18', 'la proposition change sous le doigt', CT, 'for (const c of [proposee, suivie]) {', 'for (const c of [proposee]) {', geste],
  ['G19', 'la page ne la donne pas au contrôle', PP, '      controle.proposer(optionsEcranJ2.trait);', '      void controle.proposer;', page],
  ['G20', 'la croix du clavier s\'aimante', CT, "const r = genre === 'croix' ? 1 : AIMANT_DOIGT;", 'const r = AIMANT_DOIGT;', geste],
  // (G21, « prolongé, il coupe autre chose d'un bout », ôtée : le tracé s'aimante au trait, son sens ne compte plus)
  ['G22', 'une rivale croisée dans l\'ombre se coupe', OF, 'compter(vue, c, true)', 'compter(vue, c)', geste],
  ['G23', 'le trait proposé n\'a pas de mot sur la carte', LE, 'else if (motDuTrait(trait, camera, largeur, hauteur, eviterRuban, eviterFilet, etat.lame === true)) s.motRuban = MOT_RUBAN;', '', geste],
  ['G24', 'son mot saute d\'une place à l\'autre', TO, 'for (let k = rang >= 0 ? -1 : 0; k < PLACES_MOT.length + AUTOUR; k++)', 'for (let k = 0; k < PLACES_MOT.length + AUTOUR; k++)', geste],
  ['G25', 'un signe barre son mot', TO, 'if (libre && !sousPanneau(B, eviter)) return q;', 'if (libre) return q;', geste],
  ['G26', 'la page ne dit pas au mot où sont les signes', PP, 'const ecrit = etat.ruban || entreeLentilles.trait !== null;', 'const ecrit = etat.ruban;', geste],
  ['G27', 'au portrait, la bande de l\'aperçu s\'écrit sur la ligne du carnet', HU, 'const B = d.portrait && e.fantome ? bandeDe(d) : null;', 'const B = null;', geste],
  ['G28', 'une épingle à toi près des ciseaux prend le doigt', CT, '    if (c.distance <= aimant()) return c;', '', parer],
  ['G30', 'Lame en main, le trait ne dit pas la suite', LE, 'if (k % 2 === 0 && !suite) continue;', 'if (k % 2 === 0) continue;', geste],
  ['G31', 'sans la place de la phrase, plus aucun mot', LE, 'if (k % 2 === 0 && !suite) continue;', 'if ((k % 2 === 0) !== suite) continue;', geste],
  ['G32', 'une phrase large reste loin de son trait', TO, 'for (let k = 0; k < 8; k++) { const q = (de + a) / 2;', 'for (let k = 0; k < 0; k++) { const q = (de + a) / 2;', geste],
  ['G33', 'ses douze places prises, le mot se tait', TO, 'k < PLACES_MOT.length + AUTOUR; k++) {\n    const q', 'k < PLACES_MOT.length; k++) {\n    const q', geste],
  ['G34', 'en plein combat, le mot se tait', TO, '  if (loin) {\n', '  if (loin) return -1;\n  if (loin) {\n', geste],
  ['G35', 'le mot écarté, sans fil', LE, '{ rangLoin = rang; filDuMot(); }', '{ rangLoin = rang; }', geste],
  ['G29', 'le trait proposé, touché, range la Lame', CT, '        if (lame && traitTouche(g.x, g.y)) return true;\n', '', geste],
  // D : d'où mange son cœur (244)
  ['D1', 'sa feuille dit qu\'elle cherche un flocon pendant qu\'elle mange', FE, '&& !(M[VI_RESTE] > 0) ?', '?', mange],
  ['D2', '« ici », où qu\'on l\'ait touchée', FE, 'ici = pres(x, y, M[VI_X], M[VI_Y]);', 'ici = true;', mange],
  ['D3', '« ici » pour un flocon au loin', FE, 'n++; ici = ici && pres(c % W, (c - c % W) / W, M[VI_X], M[VI_Y]);', 'n++;', mange],
  ['D4', 'sa feuille, touchée ailleurs, ne montre pas le filet', CT, 'feuille.org === vue.proprio[i]) return true;', 'feuille.x === x && feuille.y === y) return true;', mange],
  ['D5', 'le point reste sous l\'anneau de son cœur', FI, 'if (l < SORTI * e) {', 'if (l < 0) {', mange],
  ['D6', 'il en sort sans filet', FI, ' M.segments[b + 2] = x; M.segments[b + 3] = y; M.sortes[M.n++] = sorte;\n    }', '\n    }', mange],
  ['D7', 'il sort vers le flocon d\'à côté', FI, 'coeur, F[b + RF_NUMERO] - 1, e);', 'coeur, F[b + RF_NUMERO], e);', mange],
  ['D8', 'il sort sans compter l\'échelle de l\'écran', FI, 'if (l < SORTI * e) {', 'if (l < SORTI) {', mange],
  ['D9', 'la page ne garde pas la place du point', PP, 'boutsDuFilet(entreeSignes.bouts, vue, camera, d.e);', '', mange],
  ['D10', 'ses mots de toile ne la fuient pas', PP, 'for (const p of entreeSignes.bouts) entreeLentilles.eviterRessenti.push(p);', '', mange],
  ['D11', 'les signes ne la gardent pas', SI, 'for (let k = 0; k < bouts.length; k++) coin(bouts[k]);', '', mange],
  ['D12', 'un mot déjà là attend sa seconde pour la quitter', SI, ' || surCroix(o.ax + o.dx, o.ay + o.dy, o.l, o.h)', '', mange],   // (motif refondu, réunion avec T2b-16 : les croix et les points du filet se gardent ensemble)
  ['D13', 'la carte de lecture se pose à la souris, comme ailleurs', HU, '<= PORTEE_COEUR) placeCarteAuCoeur(', '< 0) placeCarteAuCoeur(', mange],
  ['D14', 'elle couvre le bout du filet', HU, 'for (const q of BOUTS_COEUR) a += 100 *', 'for (const q of BOUTS_COEUR) a += 0 *', mange],
  ['D15', 'elle couvre les corps', HU, 'C[k] += c * c;', 'C[k] += 0;', mange],
  ['D16', 'couverte partout, elle ne va jamais au bord', HU, '(k < bord ? 0 : TROP_COUVERT * W * h)', '(k < bord ? 0 : Infinity)', mange],
  ['D17', 'le trait trop court se prolonge à travers ton corps', CP, 'if (n < sur && tient(vue, coeur, m, x, y)) { mieux = m; sur = n; }', 'if (mieux === null && tient(vue, coeur, m, x, y)) { mieux = m; sur = n; }', mange],
  ['D18', 'le trait trop long traverse ton corps', CP, 'm === c ? horsDuJoueur(vue, coeur, c, x, y, cases) : m', 'm', mange],
  ['D19', 'raccourci, il ne prend plus les mêmes cellules', CP, 'sur < miennes.length && siennes.every(([u, w, prise]) => surLaLame(m, u, w) === prise)', 'sur < miennes.length', mange],
  ['D20', 'la ligne de la Lame ne nomme pas Azur', TX, 's > 1 ? nomSouche(s) : \'Une rivale\'', '\'Une rivale\'', causes],
  ['D21', 'deux rivales éclairées, elle en nomme une', LU, 'if (org > 0) return 0; org =', 'org =', causes],
  ['D22', 'l\'écran ne lui dit pas qui est éclairé', EC, '? soucheEclairee(vue) : 0, m.propose', '? 0 : 0, m.propose', causes],
  // 246 : une chose, une phrase
  ['D23', 'la barre du téléphone le dit avec d\'autres mots', AC, ': \'Le cœur d\\\'Azur mange sur un seul flocon\')', ': \'Azur mange un seul flocon\')', mange],
  ['D24', 'la barre dit qu\'elle a faim quand il reste peu', AC, ': \'Le cœur d\\\'Azur mange sur un seul flocon\')', ': \'Azur a faim\')', mange]   /* (253 d : la barre ne reçoit plus ce qui lui reste à manger) */,
  ['D25', 'le panneau dit qu\'elle a faim quand un seul flocon la nourrit', AC, ': \'Un seul flocon nourrit son cœur.\')', ': \'Azur a faim : un seul flocon nourrit son cœur.\')', mange],
  ['D26', 'la feuille de l\'endroit où elle va manger dit qu\'elle a faim', PX, '\'Elle vient manger ici.\'', '\'Elle a faim et vient manger ici.\'', mange],
  ['D27', 'la ligne du carnet dit qu\'elle a faim', AC, '\'Contre Azur, trois moyens. ', '\'Azur a faim. ', mange],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b10.mjs <copie> [--json] [--seules=N1,L1…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b10 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
