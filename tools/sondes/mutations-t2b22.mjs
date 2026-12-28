// PLASMODE v2 — les mutations du lot T2b-22 (docs/v2/s1/lot-t2b-22.md), sur le modèle de mutations-t35.mjs.
// H : la règle de [Hâter] (266 a) ; L : la donnée du lieu (266 a, 277) ; P : [Poussée] dit vrai, champ 63 (266 c) ; C : la même réponse, moins chère ; O : ce que l'écran offre (266 d) ; B : le bouton, ses mots et son appui ; D : le bouton au téléphone debout (270 d) ; G : le prix au bilan et au détail du gain ; F : la fiche de la plaie (266 d, 271) et le cadre de « 1 coupé » (277 e).
// Relevé : docs/v2/s1/releves/t2b22-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b22.mjs <copie> [--json] [--seules=H1,P2,…]
//         node tools/sondes/mutations-t2b22.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const HA = 'src/logique/hater.js', TF = 'src/logique/trame-format.js', TR = 'src/logique/trame.js', PO = 'src/logique/poussee.js', CP = 'src/logique/chemin-poussee.js', DI = 'src/logique/distances.js', CH = 'src/logique/lieux/charger.js', CJ = 'src/logique/lieux/contact.json',
  OF = 'src/interface/offre.js', IH = 'src/interface/hater.js', TH = 'src/interface/textes/hater.js', HU = 'src/interface/hud.js', CT = 'src/interface/controle.js', GA = 'src/interface/gain.js', RT = 'src/interface/textes/ressenti.js',
  regle = ['tests/hater-266.test.mjs'], vraie = ['tests/poussee-vraie-266.test.mjs'], ecran = ['tests/hater-ecran-266.test.mjs'], loin = ['tests/distances.test.mjs'], fiche = ['tests/hater-plaie-266.test.mjs'], cadre = ['tests/coupe-cadre-277.test.mjs'], EJ = 'src/interface/ecran-j2.js';
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // H : la règle
  ['H1', 'le prix arrondi par défaut', TF, 'Math.max(1, Math.round(tics * taux / 1000))', 'Math.max(1, Math.floor(tics * taux / 1000))', regle],
  ['H2', 'un compte presque fini ne coûte rien', TF, 'Math.max(1, Math.round(tics * taux / 1000))', 'Math.round(tics * taux / 1000)', regle],
  ['H3', 'une part ôte un tic de trop', TF, 'Math.floor(1000 * s / taux)', 'Math.ceil(1000 * s / taux)', regle],
  ['H4', 'sans le prix entier, rien ne se peut', TF, 'sortie.s = entier ? p : a;', 'sortie.s = entier ? p : 0;', regle],
  ['H5', 'le Trésor lu par défaut : 6,6 S s\'écrivent 7 et n\'en paient que 6', TF, 'const a = Math.round(Math.fround(tresor))', 'const a = Math.floor(Math.fround(tresor))', regle],
  ['H6', 'une rivale hâte', HA, 'monde.etatJ2.lieu.hater === undefined || c.org !== 1', 'monde.etatJ2.lieu.hater === undefined', regle],
  ['H7', 'ouvert dans tous les lieux', HA, 'if (monde.etatJ2.lieu.hater === undefined || c.org !== 1)', 'if (c.org !== 1)', regle],
  ['H8', 'le prix passe par les Échanges, « Pris par Azur »', HA, ' org.etat.bilan.matiere0[0] -= q;', '', regle],
  ['H9', 'le S payé se perd', HA, ' monde.brule[0] += q;', '', regle],
  ['H10', 'il prend plus que ce que le bouton disait', HA, 'c.s === undefined ? T : Math.min(T, c.s)', 'T', regle],
  ['H11', 'une épingle posée se hâte', HA, '(J.etat !== VERROUILLE && J.etat !== IMMOBILISE) || ', '', regle],
  ['H12', 'sans terme (une Morsure), il paie', HA, ' || J.fin <= tic) {', ') {', regle],
  ['H13', 'la Lame : l\'autre compte de l\'Appel ne bouge pas', HA, ' if (J.etat === IMMOBILISE) J2.fin = J.fin;', '', regle],
  ['H14', 'une plaie loin de lui se hâte', HA, 'if (parcourirPlaie(monde, org, f, ligne, -1) < 0) { refuser(monde, c, 1, \'hors de portée\'); return; }', '', regle],
  ['H15', 'la plaie se ferme, son cercle reste', HA, ' if (ligne !== null) ligne.fin -= ote;', '', regle],
  ['H16', 'une plaie sœur du même tic se ferme aussi', HA, '(x - cx) * (x - cx) + (y - cy) * (y - cy) > r * r', 'false', regle],
  ['H17', 'la fin d\'une plaie dépasse 65 536', HA, 'const fin16de = fin => (fin & 0xffff) || 1;', 'const fin16de = fin => fin || 1;', regle],
  ['H18', 'au passage du compte, une part payée ferme tout', HA, '(fin & 0xffff) || 1', 'fin & 0xffff', regle],
  ['H19', 'le Trésor d\'un cœur mort paie', HA, 'if (C[h].cellule >= 0) return h;', 'return h;', regle],
  ['H20', 'une cellule sans plaie se hâte', HA, 'if (enPlaie(f, tic) === 0) { refuser(monde, c, 1, \'invalide\'); return; }', '', regle],
  // L : la donnée du lieu
  ['L1', '0,5 S par seconde', CJ, '"hater": 75', '"hater": 50', regle],
  ['L3', 'un prix de 0 se charge', CH, 'd.hater >= 1 && ', '', regle],
  // P : [Poussée] dit vrai
  ['P1', 'la réponse vieille de dix tics', TR, 'PERIODE_REFUS = 5;', 'PERIODE_REFUS = 10;', vraie],
  ['P2', 'une épingle déplacée garde la réponse d\'avant', TR, ' || d.x !== e.x || d.y !== e.y', '', vraie],
  ['P3', 'une plaie fermée se refuse encore', TR, '|| (d.code === RAISONS[\'plaie fraîche\'] && d.detail <= tic)', '', vraie],
  ['P4', 'sans la notion, le bouton se dit libre', TR, 'avec ? refusAvantChemin(monde, org, e) : \'notion fermée\'', 'refusAvantChemin(monde, org, e)', vraie],
  ['P5', 'l\'écran ne lit pas le refus', OF, 'if (P !== undefined && P[d + PD_RAISON] !== 0) return P[d + PD_RAISON];', '', vraie],
  ['P6', 'ce que la règle accepte, l\'écran le refuse encore', OF, ' if (P !== undefined && P[d + PD_DETAIL] > 0) return 0;', '', vraie],
  ['P7', 'le bouton grisé ne nomme pas la rivale', HU, ', null, detailRefus(vue, { raison, detail })));', ', null, detailRefus(vue, { raison, detail: 0 })));', vraie],
  ['P8', 'pressé, il ne dit pas dans combien la plaie se ferme', CT, 'refuserIci(COMMANDES.pousser, raison, detailPoussee(vue, feuille.numero))', 'refuserIci(COMMANDES.pousser, raison)', vraie],
  ['P9', 'la réponse oublie le détail du chemin', PO, 'sortie.detail = n > 0 ? n : W.cause === 0 ? 0 : W.detail;', 'sortie.detail = n > 0 ? n : 0;', vraie],
  ['P10', 'la règle juge sans Appel libre', PO, 'if (jetonDans(org, LIBRE) < 0) return \'aucun jeton\';', '', vraie],
  ['P11', 'le taux du lieu n\'est pas dans la trame', TR, 'v.tauxHate[0] = monde.etatJ2.lieu.hater !== undefined ? monde.etatJ2.lieu.hater : 0;', 'v.tauxHate[0] = 0;', [...vraie, ...ecran]],
  ['P12', 'une plaie se dit touchée là où [Hâter] est fermé', TR, 'hate = org !== null && J.lieu.hater !== undefined;', 'hate = org !== null;', vraie],
  ['P13', 'les plaies finies gardent leur case', TR, 'pt[r] = -1; mc[b] = VIDE;', 'mc[b] = VIDE;', vraie],
  // C : la même réponse, moins chère
  ['C1', 'un mur change, les distances gardées restent', CP, 'if (i < vu.length) { vu.set(mur); G.vers.fill(-1); }', '', vraie],
  ['C2', 'refaites à chaque fois', CP, 'if (G.vers[k] === c) return G.de[k];', 'if (false) return G.de[k];', vraie],
  ['C3', 'une seule épingle gardée', CP, 'G.suivant = (k + 1) % MURS_GARDES;', 'G.suivant = 0;', vraie],
  ['C4', 'le tour arrêté au corps : un chemin parti de plus loin se perd', CP, 'Math.max(0, DIAGONALE * max - gain)', '0', vraie],
  ['C11', 'la marge du tour payée à chaque réponse', CP, 'lirePassage(monde, c, 0);', 'lirePassage(monde, c, DIAGONALE * 15);', vraie],
  ['C12', 'le bras qui se rétracte ne se dit plus', CP, 'if (monde.rendue[i] !== 0) W.rentre = true; ', '', ['tests/poussee-chemin.test.mjs']],
  ['C5', 'le bras mort compte encore', CP, 'M.fill(0); W.rentre', 'W.rentre', vraie],
  ['C6', 'chez une rivale, l\'épingle se ferme', CP, 'F[c] = 0; M.fill(0); W.rentre = false;', 'M.fill(0); W.rentre = false;', vraie],
  ['C7', 'la dernière cellule cherchée fait la distance', DI, 'if (cible[i] !== 0 && premiere === LOIN) {', 'if (cible[i] !== 0) {', loin],
  ['C8', 'un pas en diagonale entre deux murs', DI, 'if ((bloque[j] | bloque[i + coinX[v]] | bloque[i + coinY[v]]) !== 0 || nd >= de[j] || nd > max) continue;\n        de[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;\n      }\n    }\n  }\n  return premiere;', 'if (bloque[j] !== 0 || nd >= de[j] || nd > max) continue;\n        de[j] = nd; const t = nd & 7; seaux[t][taille[t]++] = j; attente++;\n      }\n    }\n  }\n  return premiere;', loin],
  ['C9', 'la marge oubliée', DI, 'max = d + marge;', 'max = d;', loin],
  ['C10', 'une recherche arrêtée laisse sa file à la suivante', DI, 'jusqua(bloque, source, cible, marge) { this.de.fill(LOIN); this.taille.fill(0);', 'jusqua(bloque, source, cible, marge) { this.de.fill(LOIN);', loin],
  // O : ce que l'écran offre
  ['O1', 'le prix d\'un tic de trop', IH, 'reste = fin - vue.tic - 1;', 'reste = fin - vue.tic;', ecran],
  ['O2', 'l\'Appel le plus lointain', IH, 'f < fin)) { r = j;', 'f > fin)) { r = j;', ecran],
  ['O3', 'un compte sans terme s\'offre', IH, ' && f > vue.tic + 1 && ', ' && ', ecran],
  ['O4', 'l\'Appel bloqué ne s\'offre pas', IH, '(e === IMMOBILISE || e === VERROUILLE)', '(e === VERROUILLE)', ecran],
  ['O5', 'une épingle posée s\'offre', IH, '(e === IMMOBILISE || e === VERROUILLE) && ', '', ecran],
  ['O6', 'une part dit 0 s', IH, 'JUGE.entier ? 0 : JUGE.s === 0', 'JUGE.s > 0 ? 0 : JUGE.s === 0', ecran],
  ['O7', 'le Trésor du premier rang, même mort', IH, 'let h = 0; while (h < CO_LIGNES && vue.coeurs[h * CO_LARGEUR + CO_X] < 0) h++;', 'const h = 0;', ecran],
  ['O8', 'un Appel qui se pose se dit libre', IH, 'o.pose = T[(JJ_PREMIERE + r) * EJ_LARGEUR + JJ_ETAT] === VERROUILLE && vue.jetons[JE_PREMIER + r * JE_LARGEUR + JE_X] >= 0;', 'o.pose = false;', ecran],
  ['O9', 'les secondes qui restent, arrondies par défaut', IH, 'Math.ceil((reste - JUGE.ote) / 10) | 0', 'Math.floor((reste - JUGE.ote) / 10) | 0', ecran],
  ['O10', 'le compte d\'avant perd une seconde', IH, 'Math.ceil((reste + 1) / 10) | 0', 'Math.ceil((reste - 9) / 10) | 0', ecran],
  // B : le bouton, ses mots, son appui
  ['B1', 'une part ne se dit pas', TH, '${entier ? \'\' : \', tout ton Trésor\'}', '', ecran],
  ['B2', 'le Trésor vide se dit − 0 S', TH, 's === 0 ? \'Trésor vide\' : ', '', ecran],
  ['B3', '« 18 s → 0 s » se coupe au téléphone', TH, '.replace(/ s$/, \'\\u00a0s\')', '', ecran],
  ['B4', 'rien n\'est ôté, et il écrit une flèche', TH, 'apres === avant ? \'\' : ', '', ecran],
  ['B5', 'l\'écran compte l\'Appel deux fois', HU, '; m.bandeau.decompte = null;\n  return d.portrait', ';\n  return d.portrait', ecran],
  ['B6', 'vide, il a l\'air de marcher', HU, 'o.inactif = o.s === 0 || e.hate === true;', 'o.inactif = e.hate === true;', ecran],
  ['B7', 'pressé, il a l\'air de pouvoir l\'être encore', HU, 'o.inactif = o.s === 0 || e.hate === true;', 'o.inactif = o.s === 0;', ecran],
  ['B8', 'moins de 44 px sous le doigt', HU, 'width: 100%; min-height: 44px; margin-top: 4px;', 'width: 100%; min-height: 34px; margin-top: 4px;', ecran],
  ['B9', 'le presser ouvre le bilan', HU, 'for (const type of [\'pointerdown\', \'click\']) hateurB.addEventListener(type, ev => { if (ev && typeof ev.stopPropagation === \'function\') ev.stopPropagation(); });', '', ecran],
  ['B10', 'au portrait, il reste dans un panneau qui ne s\'y voit pas', HU, 'if (d.portrait) { if (hateurB.parentNode !== hud)', 'if (false) { if (hateurB.parentNode !== hud)', ecran],
  ['B11', 'sans compte, il reste', HU, 'montrer(hateurB, ht !== null);', 'montrer(hateurB, true);', ecran],
  ['B12', 'deux appuis, deux prix', CT, 'pioche || vue === null || hateParti() ? null', 'pioche || vue === null ? null', ecran],
  ['B13', 'la garde ne finit pas', CT, 'vue.tic >= hateAu && vue.tic < hateAu + GARDE_HATE', 'vue.tic >= hateAu', ecran],
  ['B14', 'un aperçu ouvert garde son vieux prix', CT, 'if (fantome) annuler();\n        if (!soumettre({ type: \'hater\'', 'if (!soumettre({ type: \'hater\'', ecran],
  ['B15', 'vide, il part quand même', CT, '        if (o.s === 0) return refuserIci(COMMANDES.hater, RAISONS.tresorVide);\n        if (fantome) annuler();', '        if (fantome) annuler();', ecran],
  ['B16', 'le prix lu ne part pas', CT, 'jeton: o.jeton, s: o.s })', 'jeton: o.jeton })', ecran],
  ['B17', 'à l\'arrêt, il ne dit pas ce qui part', RT, 'hater: I(`Ton Trésor paie ${DES_QUE}`), ', '', ecran],
  ['B18', 'vide, il ne dit pas pourquoi', RT, '[R.tresorVide]: \'Trésor vide : il faut 1 S au moins pour hâter.\', ', '', ecran],
  ['B19', 'quand il paraît, « 1 bras coupé » glisse sous le doigt', HU, ' || hateurB.nextSibling) { chezLui', ') { chezLui', ecran],
  // G : le prix, au bilan et au détail du gain
  // D : debout, la bande des fiches et la ligne du Trésor (270 d)
  ['D1', 'debout, une fiche ouverte ne la lui prend pas', HU, 'if (e.feuille || e.question || e.fantome || (ordreEnCours(e)', 'if ((ordreEnCours(e)', ecran],
  ['D2', 'un aperçu le laisse sous [Confirmer]', HU, 'if (e.feuille || e.question || e.fantome || (ordreEnCours(e)', 'if (e.feuille || e.question || (ordreEnCours(e)', ecran],
  ['D3', 'une question le laisse sous ses choix', HU, 'if (e.feuille || e.question || e.fantome || (ordreEnCours(e)', 'if (e.feuille || e.fantome || (ordreEnCours(e)', ecran],
  ['D4', 'le second toucher de [Pousser] paie un Appel', HU, 'return temps - t.bandePrise >= GARDE_BANDE;', 'return true;', ecran],
  ['D5', 'il ne revient jamais', HU, 'const GARDE_BANDE = 1;', 'const GARDE_BANDE = 10;', ecran],
  ['D6', 'sous la consigne d\'un ordre armé, sur un petit écran', HU, ' || (ordreEnCours(e) && a !== undefined && coupePlace(q.x, q.y, q.l, q.h, a) === 1)) {', ') {', ecran],
  ['D7', 'un ordre armé le chasse partout', HU, '(ordreEnCours(e) && a !== undefined && coupePlace(q.x, q.y, q.l, q.h, a) === 1)', 'ordreEnCours(e)', ecran],
  ['D8', 'une fiche l\'a pris, et le compte ne se lit plus nulle part', HU, 'if (!libre) { m.bandeau.decompte = (o.pose ? DECOMPTE_POSE : DECOMPTE)(o.avant); return null; }', 'if (!libre) return null;', ecran],
  ['D9', 'la bulle se pose dessus', HU, '  z.liste[11] = hater;', '  z.liste[11] = null;', ecran],
  ['D10', 'la ligne du carnet s\'écrit dessus, sur un petit écran', HU, 'if (h !== undefined && coupePlace(q.x, q.y, q.l, q.h, h) === 1) q.y = d.places.lentille.y - ECART - q.h;', '', ecran],
  ['D11', 'un refus s\'écrit dessus', HU, 'e.fantome || placeHater !== null || (m.feuille', 'e.fantome || (m.feuille', ecran],
  ['D12', 'il sort de la bande', HU, 'if (portrait && places.feuille.h >= HATER_BANDE.h + 8)', 'if (portrait)', ecran],
  ['D13', 'tourné, il emporte sa place de l\'autre sens', HU, 'chezLui.appendChild(hateurB); deplacer(hateurB);', 'chezLui.appendChild(hateurB);', ecran],
  ['D14', 'par-dessus une fiche et la carte de fin', HU, 'hud.insertBefore(hateurB, feuille)', 'hud.appendChild(hateurB)', ecran],
  ['D15', 'la troisième goutte sort de l\'écran', HU, 'margin-left: calc(-50px * var(--e, 1)); min-width: calc(230px * var(--e, 1));', 'margin-left: calc(-26px * var(--e, 1)); min-width: calc(206px * var(--e, 1));', ecran],
  ['D16', 'la ligne du Trésor couvre « Dépensé »', HU, 'const ADDITION_ETROITE = 130,', 'const ADDITION_ETROITE = 180,', ecran],
  ['D17', 'une cause se coupe à la place étroite de l\'addition', HU, 'd.portrait && !(gp !== null && gp.dansAddition) ? \'1\' : \'0\'', 'd.portrait ? \'1\' : \'0\'', ecran],
  ['D18', 'faute de place, le verbe reste et chasse une goutte', HU, 'b.tresor = TRESOR(lu.t, lu.plafond, 0); b.sens = 0;', '', ecran],
  ['D19', 'le compte d\'un Appel qui se pose va à la ligne, sur l\'Objectif', HU, 'b.sens > 0 || (b.large === true && b.decompte !== null)', 'b.sens > 0', ecran],
  ['G1', 'le détail ne dit pas que le Trésor a payé', GA, 'if (a.hate > 0) vu.push(TRESOR_HATE);', '', ecran],
  ['G2', 'un pouls hâté se lit « Ton corps puise dans son sucre »', GA, 'a.tresors + a.hate - b.tresors', 'a.tresors - b.tresors', ecran],
  ['G3', 'payé une fois, il se dit à chaque pouls', GA, 'phi = 0; hate = 0; frappe = false; pousse = false; fonte.fill(0);\n      }', 'phi = 0; frappe = false; pousse = false; fonte.fill(0);\n      }', ecran],
  ['F1', 'une plaie que ton corps ne touche pas s\'offre à hâter', IH, 'c = r < 0 ? -1 : vue.plaiesTouchees[r]', 'c = r < 0 ? -1 : i', fiche],
  ['F2', 'la fiche s\'ouvre sur un sol jamais vu', IH, ' || vue.revele[i] !== 1) return null;', ') return null;', fiche],
  ['F3', 'la commande nomme la case du doigt, pas celle que le corps touche', CT, 'x: o.c % vue.W, y: Math.floor(o.c / vue.W), s: o.s', 'x: feuille.x, y: feuille.y, s: o.s', fiche],
  ['F4', 'un flocon dessiné sur la plaie cède la place à la fiche', CT, ' || gisementDe(vue, y * vue.W + x) >= 0 || floconDessine(vue, w.x, w.y, w) !== null) return null;', ') return null;', fiche],
  ['F5', 'la fiche reste quand la plaie s\'est fermée', CT, 'if (offrePlaie(v, feuille.x, feuille.y, PLAIE) === null) feuille = null;', '', fiche],
  ['F6', 'un double appui paie deux fois', CT, "|| hateParti() ? null : offrePlaie(", "? null : offrePlaie(", fiche],
  ['F13', 'sur une plaie, trésor vide, il part quand même', CT, '        if (o.s === 0) return refuserIci(COMMANDES.hater, RAISONS.tresorVide);\n        if (!soumettre({ type: \'hater\', x: o.c % vue.W, y: Math.floor(o.c / vue.W), s: o.s })) return false;', '        if (!soumettre({ type: \'hater\', x: o.c % vue.W, y: Math.floor(o.c / vue.W), s: o.s })) return false;', fiche],
  ['F7', '[Hâter] passe avant [Appel ici]', HU, "decisions.push({ nom: 'haterIci'", "decisions.unshift({ nom: 'haterIci'", fiche],
  ['F8', 'Trésor vide, le bouton de la plaie reste vif', HU, 'inactif: o.s === 0 || hate, vif: true', 'inactif: hate, vif: true', fiche],
  ['F9', 'le bouton est refait à chaque seconde', HU, 'inactif: o.s === 0 || hate, vif: true', 'inactif: o.s === 0 || hate', fiche],
  ['F10', 'le texte du bouton ne court plus', EJ, "texte(b, D[k].texte); attribut(b, 'aria-disabled', i", "attribut(b, 'aria-disabled', i", fiche],
  ['F11', 'la fiche de la croix n\'offre pas [Hâter]', HU, 'feuilleCouture(n), haterPlaie([', 'feuilleCouture(n), (x => x)([', fiche],
  ['F12', '« 1 coupé, −1 S » flotte sans cadre', HU, '.hud .etage2[data-touche="1"] { pointer-events: auto; background: rgba(22, 19, 14, 0.74); border: 1px solid rgba(236, 229, 208, 0.32);', '.hud .etage2[data-touche="1"] { pointer-events: auto;', cadre],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b22.mjs <copie> [--json] [--seules=H1,P2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b22 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
