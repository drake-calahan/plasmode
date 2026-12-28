// PLASMODE v2 — les mutations du lot T3-3 (docs/v2/s1/lot-t3-3.md), sur le modèle de mutations-t32.mjs.
// S : la suite d'un bras rendu, son nombre et sa ligne ; C : ce que la carte de fin du Dédale retient de la partie ; L : ses lignes ; G : [Garde Forte] dans l'Objectif déplié ;
// E : l'ordre de lecture de la carte de fin, à tous les lieux (décision 250 b et c) ; A : la ligne du carnet s'arrête avec le jeu (250 d et e) ;
// V : rien de neuf depuis deux pouls, [× 4], et la vitesse d'avant au premier événement (242 c) ; N : un flocon garde son nom, un conseil suivi se tait, la flèche Sortie, la page neuve ;
// K : l'aperçu de la Lame annonce le second cœur (242 b).
// Relevé : docs/v2/s1/releves/t33-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t33.mjs <copie> [--json] [--seules=S1,C2,…]
//         node tools/sondes/mutations-t33.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FA = 'src/jeu/fantome.js', HU = 'src/interface/hud.js', TX = 'src/interface/textes/ordres.js', CD = 'src/interface/compte-dedale.js', FI = 'src/interface/textes/fins.js', EC = 'src/interface/ecran-j2.js',
  suite = ['tests/suite-rendre-t33.test.mjs'], fin = ['tests/fin-dedale-t33.test.mjs'], verite = ['tests/verite-t35.test.mjs'],
  LB = 'src/interface/ligne-bas.js', PR = 'src/jeu/principal.js', carte = ['tests/carte-fin-t33.test.mjs'], pause = ['tests/pause-t33.test.mjs'], CA = 'src/interface/calme.js', CT = 'src/interface/controle.js', calme = ['tests/calme-t33.test.mjs'],
  CN = 'src/interface/carnet.js', SI = 'src/interface/signes.js', GA = 'src/interface/gain.js', RE = 'src/interface/reperes.js', PG = 'src/jeu/page.js', suivi = ['tests/conseil-suivi-t33.test.mjs'], noms = ['tests/noms-flocon-t33.test.mjs'], TR = 'src/interface/textes/ressenti.js', second = ['tests/apercu-second-t33.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // S : la suite d'un bras rendu
  ['S1', 'compté au bout de 18 s, que le bras ait fondu ou non', FA, 'fonteMax: 360', 'fonteMax: 180', suite],
  ['S2', 'les cellules marquées ne sont pas regardées', FA, 'm.rendue[i] !== 0) return false; return true; }', 'm.rendue[i] !== 0) return true; return true; }', suite],
  ['S3', 'sans l\'ordre, un autre pouls', FA, 'if (F.sans === F.fondu) F.gain += gainCumule(C);', 'if (F.sans === FANTOME.tics) F.gain += gainCumule(C);', suite],
  ['S4', 'la partie n\'est pas recopiée avant de rejouer sans l\'ordre', FA, 'if (F.sans === 0) { C.copie.region = F.mode === \'local\' ? C.region : null; copierDans(C.J, F.partie, C.copie); }', '', suite],
  ['S5', 'le Revenu seul, pas les quatre termes', FA, 'return t[0] + t[1] + t[2] + t[3]; }', 'return t[0]; }', suite],
  ['S6', 'le nombre d\'un aperçu reste sur le suivant', FA, 'F.gain = 0; F.gainSu = false;', 'F.gain = 0;', suite],
  ['S7', 'le champ 45 ne dit pas que le nombre est su', FA, 'a[5] |= RENDRE_SU; ', '', suite],
  ['S8', 'le nombre sans son signe', FA, 'a[6] = Math.round(1000 * F.gain); }', 'a[6] = Math.round(1000 * Math.abs(F.gain)); }', suite],
  ['S9', 'l\'écran dit aussi ce qui ne coûte rien', HU, 'n >= 1 ? `\\n${apresRendu(n, mange)}` : \'\'', '`\\n${apresRendu(n, mange)}`', suite],
  ['S10', 'avant de savoir, un bras qui ne mange pas parle aussi', HU, '(mange ? `\\n${BRAS_NOURRIT}` : \'\')', '`\\n${BRAS_NOURRIT}`', suite],
  ['S11', '« ce bras mangeait », de tous', TX, '${mange ? \', ce bras mangeait\' : \'\'}.`);', ', ce bras mangeait.`);', suite],
  // C : ce que la carte de fin retient
  ['C1', 'une partie rejouée garde le compte d\'avant', CD, 'if (tic < dernier) vider();', '', fin],
  ['C2', 'un autre cœur compte pour des pas', CD, 'if (d > 0 && marche) { pas[p] += d;', 'if (d > 0) { pas[p] += d;', fin],
  ['C3', 'le premier ordre est le dernier', CD, 'if (ordre && c.ordre < 0) c.ordre = tic;', 'if (ordre) c.ordre = tic;', fin],
  ['C4', 'la Garde Forte quittée compte encore', CD, 'if (!forte) c.forteDe = -1; else if', 'if (forte) if', fin],
  ['C5', 'un petit écart fait deux allures', CD, 'FOIS = 1.7', 'FOIS = 1.2', fin],
  ['C6', 'quelques secondes font une allure', CD, 'const COTE = 10', 'const COTE = 1', fin],
  ['C7', 'la Garde de bien avant est donnée pour la cause', CD, 'PRES = 3 * POULS', 'PRES = 30 * POULS', fin],
  ['C8', 'des deux, toujours la Garde', CD, 'garde <= PRES && garde <= bras', 'garde <= PRES', fin],
  ['C9', 'il attend : compté comme lent', CD, 'else if (a === A.attend) c.attend += dt;', '', fin],
  ['C10', 'le plus long, pas le plus coûteux', CD, 'c.lent * COURT - c.pasLents]', 'c.lent * COURT]', fin],
  ['C11', 'jamais envoyé, lu comme trop tard', CD, 'if (c.ordre < 0) return \'jamais\';', '', fin],
  ['C12', 'arrêté en route, lu comme parti trop tard', CD, '(2 * c.ordre >= c.sans ? \'tard\' : \'sans\')', '\'tard\'', fin],
  ['C13', 'le Trésor vide passe pour le bras', CD, 'if (a === A.vide) c.parVide += dt; else if (a === A.tenir)', 'if (a === A.tenir)', fin],
  ['C14', 'ce qui le ralentissait : le premier, pas le plus fréquent', CD, 'if (vus[k] > plus) {', 'if (vus[k] > 0) {', fin],
  ['C15', 'ton bras n\'est cru que s\'il arrive au moment même', CD, 'REVIENT = 10 * POULS;', 'REVIENT = 0;', fin],
  ['C16', 'ton bras arrivé il y a longtemps est donné pour la cause', CD, 'REVIENT = 10 * POULS;', 'REVIENT = 60 * POULS;', fin],
  ['C17', 'son bras qui recule un instant recommence son heure', CD, 'if (c.brasDe < 0 && ordre && sortie !== null && sortie.tenu === true) c.brasDe = tic;', 'if (!(ordre && sortie !== null && sortie.tenu === true)) c.brasDe = -1; else if (c.brasDe < 0) c.brasDe = tic;', fin],
  ['C18', 'son cœur parti, la dernière image efface le compte', CD, 'if (C[CO_X] < 0) { c.tic = tic; dernier = tic; return; }', '', fin],
  ['C19', 'un flocon de nouveau, la faim continue', CD, 'if (nourri(vue.gisements)) c.faimDe = -1; else if (c.faimDe < 0)', 'if (!nourri(vue.gisements) && c.faimDe < 0)', fin],
  ['C20', 'un flocon vu, tenu ou non, nourrit', CD, ' && tenuDe(G[g * GI_LARGEUR + GI_TENU_RAYON]) === 1) return true;', ') return true;', fin],
  ['C21', 'un flocon vide nourrit encore', CD, 'if (G[g * GI_LARGEUR + GI_RESTE] > 0 && tenuDe(', 'if (tenuDe(', fin],
  ['C22', 'quelques secondes sans flocon l\'ont tué', CD, 'const DIT = 100;', 'const DIT = 1;', fin],
  ['C23', 'affamé puis coupé : la coupe', CD, 'coupe >= faim ? \'coupe\' : \'faim\'', 'coupe > 0 ? \'coupe\' : \'faim\'', fin],
  ['C24', 'coupé, ses flocons avec : la faim', CD, 'coupe >= faim ? \'coupe\' : \'faim\'', 'coupe > faim ? \'coupe\' : \'faim\'', fin],
  // L : les lignes
  ['L1', 'le suivi n\'arrive pas à la carte', FI, 'if (lieu === \'dedale\' && dedale !== null && dedale.compte.tic >= 0) return lignesDedale(cause, dedale);', '', fin],
  ['L2', 'l\'avance comptée depuis le début', FI, '`Ton cœur est sorti avec ${reste(c.tic, c.fin)} d\'avance.`', '`Ton cœur est sorti avec ${duree(c.tic)} d\'avance.`', fin],
  ['L3', 'sans ordre, une allure quand même', FI, 'if (d === null || !datee(c.fin)) return', 'if (!datee(c.fin)) return', fin],
  ['L4', 'ton bras arrivé, sans le dire', FI, ' : d.par === \'bras\' ? `', ' : d.par === \'aucun\' ? `', fin],
  ['L5', 'ce qui a tué ton cœur, sans le dire', FI, '...(tue === undefined ? [] : [`Ce qui a manqué : ${tue()}`]), ', '', fin],
  ['L6', 'le geste d\'un cœur coupé, pour tous', FI, 'GESTES_DEDALE[q === \'coupe\' ? \'coupe\' : \'mort\']', 'GESTES_DEDALE.coupe', fin],
  ['L7', 'les pas qui restaient, sans les dire', FI, 'pas = c.reste > 0 ? ` : il lui restait ${c.reste} pas` : \'\'', 'pas = \'\'', fin],
  ['L8', 'à l\'arrêt, une allure quand même', FI, 'd.avant < ARRET ?', 'd.avant < 0 ?', fin],
  ['L9', 'une ligne se coupe entre un nombre et son mot', FI, 'dedaleEnMots(cause, suivi).map(sansCoupe);', 'dedaleEnMots(cause, suivi);', fin],
  // G : [Garde Forte] dans l'Objectif déplié
  // (refondues, décision 254 c, 2, lot T3-5 : le conseil a son chiffre, sa ligne et son bouton) mêmes trois fautes, dans conseilSortie ; formes d'avant sur REMEDES
  ['G1', 'le conseil, même quand la Garde est Forte', HU, '!(sortie.garde > 0) || gardeForte(vue) ||', '!(sortie.garde > 0) ||', verite],
  ['G2', 'le conseil sans prix dit avant que ton bras soit au bout', HU, 'a === ALLURES.bras || (lent && sortie.tenu) ?', 'a === ALLURES.bras || lent ?', verite],
  ['G3', 'ton bras pousse encore : le conseil ne se dit pas', HU, 'a === ALLURES.bras || (lent && sortie.tenu) ?', 'lent && sortie.tenu ?', verite],
  // E : la carte de fin, dans l'ordre
  ['E1', 'tout a le même poids : pas de première ligne', FI, "genre: k === 0 ? 'premiere' : 'cause'", "genre: 'cause'", carte],
  ['E2', 'le geste dans l\'ordre où il vient, avant la cause', FI, 'return [...causes.map((texte, k) => ({ genre: k === 0 ? \'premiere\' : \'cause\', texte })), ...gestes.map(texte => ({ genre: \'geste\', texte })),', 'return [...gestes.map(texte => ({ genre: \'geste\', texte })), ...causes.map((texte, k) => ({ genre: k === 0 ? \'premiere\' : \'cause\', texte })),', carte],
  ['E3', '« Pour gagner » se perd parmi les causes', FI, 'gestes = phrases.filter(p => p.startsWith(GAGNER))', 'gestes = []', carte],
  ['E4', 'à Premier contact, tes coupes se lisent comme une cause', FI, 'const faits = phrases.filter(p => p.startsWith(FAIT))', 'const faits = []', carte],
  ['E5', 'la carte de fin de l\'acte, ou « Ton profil » : une ligne commence par un point médian', EC, "t.replaceAll(' ·', '\\u00a0·')", 't', carte],
  ['E6', 'une défaite montre ses axes et son Profil', EC, 'if (carte.cause === \'objectif\' && Array.isArray(carte.marques)', 'if (Array.isArray(carte.marques)', carte],
  ['E7', 'une victoire ne les montre plus', EC, 'if (mo.profil.length > 0) {', 'if (mo.profil.length > 99) {', carte],
  ['E8', 'ils sont ouverts d\'emblée', EC, 'plie.hidden = true; lignes.appendChild(plie);', 'plie.hidden = false; lignes.appendChild(plie);', carte],
  ['E9', 'le mot ne dit pas son état', EC, 'plie.hidden = !plie.hidden; mot.setAttribute(\'aria-expanded\', String(!plie.hidden));', 'plie.hidden = !plie.hidden;', carte],
  ['E10', 'le lieu, la durée et les cellules sur trois lignes', EC, 'ligne(\'entete\', mo.lignes.slice(0, ENTETE_FIN).join(\' · \'));', 'for (const l of mo.lignes.slice(0, ENTETE_FIN)) ligne(\'entete\', l);', carte],
  ['E11', '[Carnet] seulement si le cul-de-sac est tombé', EC, 'if (carnetMontre(carte.rang)) bouton(', 'if (etatCarnet.page !== null) bouton(', carte],
  ['E12', 'la première ligne n\'est pas plus grande', HU, 'div[data-genre="premiere"] { font-size: calc(19px * var(--e, 1));', 'div[data-genre="premiere"] { font-size: calc(16px * var(--e, 1));', carte],
  ['E13', 'le geste a la couleur de la cause', HU, 'div[data-genre="geste"] { font-size: var(--t-titre, 16px); color: #ffd27a;', 'div[data-genre="geste"] { font-size: var(--t-titre, 16px); color: #fff;', carte],
  ['E14', 'une cellule, au pluriel', FI, 'cellule${n > 1 ? \'s\' : \'\'} au plus', 'cellules au plus', carte],
  // A : la ligne du carnet s'arrête avec le jeu
  ['A1', 'elle passe pendant la pause', LB, 'carnet.attendre(tue || arret, t);', 'carnet.attendre(tue, t);', pause],
  ['A2', 'elle se tait en pause', LB, 'return bulle !== null || feuille ? null : carnet.ligne();', 'return bulle !== null || feuille || arret ? null : carnet.ligne();', pause],
  ['A3', 'la page ne dit pas l\'arrêt', PR, ' || !!etat.question), arrete(etat))', ' || !!etat.question))', pause],
  ['A4', 'un aperçu ne l\'arrête pas', PR, 'auTemps(e).pause === true || !!e.fantome || !!e.pioche;', 'auTemps(e).pause === true || !!e.pioche;', pause],
  ['A5', 'au rythme des tics, elle attend une reprise qui ne vient pas', PR, '(EN_TICS && e.pause === true ? { ...e, pause: false } : e)', 'e', pause],
  // V : [× 4]
  ['V1', 'un pouls suffit', CA, 'export const CALME = 120;', 'export const CALME = 60;', calme],
  ['V2', 'proposé sans un ordre donné', CA, 'if (ici[6] === 0 && !epingle(vue)) return \'sans ordre\';', '', calme],
  ['V3', 'l\'écran parle, le calme reste', CA, 'if (parle) return \'dit\';', '', calme],
  ['V4', 'le joueur vise, le calme reste', CA, 'if (occupe) return \'occupe\';', '', calme],
  ['V5', 'une coupe datée contre toi le laisse', CA, 'if (dangerDate(vue)) return \'danger\';', '', calme],
  ['V6', 'aucun compte ne le rompt', CA, 'if (ici[k] !== avant[k]) return', 'if (false) return', calme],
  ['V7', 'un cœur qui a faim ne compte pas', CA, 'if (C[c + CO_FAIM] >= FAIM_AFFAME) ici[5]++;', '', calme],
  ['V8', 'un flocon vidé ne compte pas', CA, 'if (!(G[b + GI_RESTE] > 0)) ici[3]++;', '', calme],
  ['V9', 'la coupe entre deux rivales le rompt', CA, 'v === 1 || (v === 2 && E[b + EV_A1] === JOUEUR)', 'v > 0', calme],
  ['V10', 'aucun événement ne le rompt', CA, 'if (v === 1 || (v === 2 && E[b + EV_A1] === JOUEUR)) return', 'if (false) return', calme],
  ['V11', 'une partie rejouée garde le calme d\'avant', CA, 'if (vue.tic < tic) depuis = -1;', '', calme],
  ['V12', 'la phrase revient à chaque fois', CA, 'if (age >= DUREE_BULLE) { lue = true; offert = false; }', 'if (age >= DUREE_BULLE) offert = false;', calme],
  ['V13', 'partie avant d\'être lue, elle ne revient pas', CA, 'else if (vue && age >= LUE) {', 'else if (vue) {', calme],
  ['V14', 'suivie, elle se redit', CA, 'if (suivi) { lue = true; offert = false; }', '', calme],
  ['V15', 'au calme, le bouton donne × 2', CT, 'if (passable()) { retour = vitesse; vitesse = VITESSES.at(-1); memoire = vitesse; regler(vitesse); return; }', '', calme],
  ['V16', 'le jeu reste à × 4', CT, 'if (!oui && retour > 0) {', 'if (false) {', calme],
  ['V17', 'toujours × 1 au retour', CT, 'if (passable()) { retour = vitesse;', 'if (passable()) { retour = 1;', calme],
  ['V18', 'la vitesse choisie par le joueur est reprise aussi', CT, '    retour = 0;\n    if (vitesse === 0)', '    if (vitesse === 0)', calme],
  ['V19', 'en pause, le retour relance le jeu', CT, 'if (vitesse > 0) { vitesse = retour; regler(vitesse); } retour = 0;', 'vitesse = retour; regler(vitesse); retour = 0;', calme],
  ['V20', 'proposé en pause', CT, 'rienDeNeuf && vitesse > 0 && vitesse <', 'rienDeNeuf && vitesse <', calme],
  ['V21', 'le bouton s\'allume et dit encore × 1', HU, 'vm = m.passer ? vb[1] : VITESSE_BOUTON(m.temps.vitesse);', 'vm = VITESSE_BOUTON(m.temps.vitesse);', calme],
  ['V22', 'il bat à chaque fois', HU, '(m.propose === \'vitesse\' ? \'2\' : \'1\')', '\'2\'', calme],
  ['V23', 'la page ne dit pas le calme au contrôle', PR, 'controle.calme(calme.trame(', '(calme.trame(', calme],
  ['V24', 'sa phrase passe devant les autres', PR, 'bulleVue = rencontres && !vise ? propositions.proposition()', 'bulleVue = rencontres && !vise ? calme.bulle() ?? propositions.proposition()', ['tests/propositions-s2c3.test.mjs']],
  // ---- N : un conseil suivi se tait, un flocon garde son nom, la flèche sa place, une page lue n'est pas neuve (245 b, 242 c)
  ['N1', 'un conseil suivi reste à l\'écran', CN, 'if (courante !== null && muette(couranteDef, vue)) courante = null;', '', suivi],
  ['N2', 'dans la file, il sort quand même', CN, 'if (muette(file[k].def, vue)) { declenchees.delete(file[k].id); file.splice(k, 1); }', '', suivi],
  ['N3', 'jamais lu, il ne revient plus', CN, 'if (muette(file[k].def, vue)) { declenchees.delete(file[k].id); file.splice(k, 1); }', 'if (muette(file[k].def, vue)) { file.splice(k, 1); }', suivi],
  ['N4', 'le conseil du départ ne lit pas l\'ordre du cœur', CN, "'dedale.debut': coeurSansOrdre,", '', suivi],
  ['N5', 'la faim ne lit pas l\'ordre du cœur', CN, "'dedale.faim': coeurSansOrdre,", '', suivi],
  ['N6', 'le cul-de-sac parle d\'un bras parti', CN, "'dedale.culDeSac.conseil': brasAuCulDeSac,", '', suivi],
  ['N7', 'un site voué est encore à vouer', CN, 'if (G[b + SG_ETAT] !== ETATS_SITE.mur) continue;', '', suivi],
  ['N8', 'une carte fermée compte', CN, 'n !== undefined && (carte === null || n === carte) && ctx.notions.includes(n)', 'n !== undefined && (carte === null || n === carte)', suivi],
  ['N9', 'à Carmin, toute carte vaut la Citerne', CN, "siteAVouer(vue, ctx, 'citerne')", 'siteAVouer(vue, ctx, null)', suivi],
  ['N10', 'la Curiosité changée, La lampe dit encore 1', CN, "'lampe.debut': vue => Math.round(vue.tableauBord[TB_CURIOSITE]) === 1,", '', suivi],
  ['N11', 'Garde Faible choisie, on la conseille encore', CN, 'RANGEES.garde[2]) > 1e-3', 'RANGEES.garde[2]) > -1', suivi],
  ['N12', 'le conseil de l\'odeur ignore ton Appel', SI, 'phraseOdeur(odeur.prise)', 'phraseOdeur()', suivi],
  ['N13', 'un Appel n\'importe où vaut un Appel sur elle', SI, '<= T[la + TA_RAYON] ** 2) odeur.prise = true;', '< Infinity) odeur.prise = true;', suivi],
  ['N14', 'un nom se prend depuis ton cœur', GA, 'const cx = vue.W / 2, cy = vue.H / 2,', 'const cx = h < 0 ? 0 : vue.coeurs[h + CO_X], cy = h < 0 ? 0 : vue.coeurs[h + CO_Y],', noms],
  ['N15', 'un nom se prend parmi les flocons révélés', GA, 'if (lieu !== null) return lieu; const G', 'const G', noms],
  ['N16', 'sous ton cœur, il change de nom', GA, 'lieu === null && h >= 0 ? floconSous(', 'h >= 0 ? floconSous(', noms],
  ['N17', 'deux du même côté, aucun n\'est « tout à gauche »', GA, 'const pareils = autres.filter(q => huit(q) === huit(b)), ecart = pareils.length === 1 ?', 'const pareils = autres.filter(q => huit(q) === huit(b)), ecart = pareils.length === 9 ?', noms],
  ['N18', 'le plus près est « tout à gauche »', GA, 'ecart >= PLUS_LOIN ? TOUT_AU_BORD', 'ecart <= -PLUS_LOIN ? TOUT_AU_BORD', noms],
  ['N19', 'à la reprise, le flocon du départ perd son nom', GA, 'duDepart = lieu?.find(f => f.depart)?.numero ?? VIDE;', 'duDepart = VIDE;', noms],
  ['N20', 'la page ne passe pas les flocons du lieu', PR, 'const ressenti = creerRessenti(lieuEcran);', 'const ressenti = creerRessenti();', noms],
  ['N21', 'la page ne sait pas lequel est riche', PG, 'riche: classeDe((g.parCellule ?? 0) * cases(g.rayon)) === 2', 'riche: false', noms],
  ['N22', 'la bande d\'un aperçu chasse la flèche', RE, 'if (bande !== null && etait && enPlace(entree.sortie, camera, entree.largeur, entree.hauteur)) { fleche.vue = true; garder(entree.sortie, camera); return; }', '', noms],   // (motif refondu, T2b-20)
  ['N23', 'la carte déplacée, la bande la chasse', RE, 'if (durs[k] !== bande) sansBande.push(durs[k]);', 'sansBande.push(durs[k]);', noms],
  ['N24', 'elle garde sa place sur l\'écran quand la carte bouge', RE, 'mise.cx === c.cx && mise.cy === c.cy && mise.echelle === c.echelle && ', '', noms],
  ['N25', 'la page ne dit pas quelle place est celle de l\'aperçu', PR, 'entreeReperes.bande = etat.fantome ? d.bande : null;', '', noms],
  ['N26', 'la page montrée par la carte de titre est neuve', EC, "montree = 'titre'; pageDonnee(t.rang);", "montree = 'titre';", ['tests/carnet-acte2.test.mjs']],
  ['N27', 'après [Rejouer], elle est neuve', PR, 'ecranJ2.pageDonnee(rangJ2); commencer();', 'commencer();', ['tests/carnet-acte2.test.mjs']],
  ['N28', 'toute page est lue', EC, 'etatCarnet.lue || etatCarnet.donnee === rang', 'true', ['tests/carnet-acte2.test.mjs']],
  ['N29', 'aucun flocon n\'est « du milieu »', GA, 'if (b === central) return NOMS_FLOCON.milieu;', '', noms],   // (T2b-2, N29 à N33)
  ['N30', '« du milieu » jusqu\'à onze cases', GA, 'AU_MILIEU = 10;', 'AU_MILIEU = 11;', noms],
  ['N31', '« du milieu » se lit en largeur seulement', GA, ' && Math.abs(dy(q)) <= AU_MILIEU)', ')', noms],
  ['N32', 'deux flocons « du milieu »', GA, 'central = auMilieu.length === 1 ? auMilieu[0] : null; if (b === central)', 'central = auMilieu.length === 1 ? auMilieu[0] : null; if (auMilieu.includes(b))', noms],
  ['N33', 'celui du milieu compte à gauche : celui du départ est « tout à gauche »', GA, ' && q !== central)', ')', noms],
  // K : l'aperçu de la Lame annonce le second cœur
  ['K1', 'annoncé dès le pouls, sans l\'avoir vu naître', FA, '{ F.promis = dans; F.suite = true; F.mode', '{ F.second = F.promis = dans; return; F.mode', second],
  ['K2', 'aucune suite', FA, '{ F.promis = dans; F.suite = true; F.mode', '{ F.promis = dans; return; F.mode', second],
  ['K17', 'la suite garde φ figé hors de la région', FA, 'F.mode = \'complet\'; m.travail.bordFige = m.appels.bordFige; ', '', second],
  ['K3', 'l\'heure comptée depuis la fin du pouls', FA, 'DELAI_SECOND - (m.tic - F.joues)', 'DELAI_SECOND - m.tic', second],
  ['K4', 'ce que le joueur ne voit pas se dit', FA, '&& (id === 1 || P.vue[p] >= 0) ', '', second],
  ['K5', 'le contact du joueur se tait', FA, 'if (mien !== 0) { F.second = dans; F.secondTouche = true; }', '', second],
  ['K6', 'le contact d\'une autre rivale est le tien', FA, 'if (mien !== 0) { F.second = dans;', '{ F.second = dans;', second],
  ['K7', 'une part touchée attend comme une autre', FA, 'm.tic - P.depuis[mieux] > 12', 'm.tic - P.depuis[mieux] > -1', second],
  ['K8', 'la naissance n\'est pas regardée', FA, 'if (h1 > h0 && detachee(C, org, m.corps[H[H.length - 1].cellule])) F.second', 'F.second', second],
  ['K9', 'le champ 45 ne la porte pas', FA, 'a[2] = F.second; a[3]', 'a[3]', second],
  ['K10', 'ni le contact', FA, 'a[3] = F.secondTouche ? 1 : 0;', '', second],
  ['K11', 'l\'annonce d\'un aperçu reste sur le suivant', FA, 'F.second = 0; F.secondTouche = false; F.promis = 0;', 'F.promis = 0;', second],
  ['K12', 'l\'écran ne la dit pas', HU, "${suite ? `\\n${suite}` : ''}${promis}${plaie}", "${suite ? `\\n${suite}` : ''}${plaie}", second],
  ['K13', 'l\'écran la lit dans l\'acte d\'un autre', HU, "R[AA_CODE] === COMMANDES.couper && R[AA_K1] > 0", 'R[AA_K1] > 0', second],
  ['K14', 'en tics, non en secondes', HU, 'Math.round(R[AA_K1] / 10), R[AA_X] === 1', 'Math.round(R[AA_K1]), R[AA_X] === 1', second],
  ['K15', 'le contact ne se lit pas à l\'écran', HU, ', R[AA_X] === 1)}`', ')}`', second],
  ['K16', 'le tien se dit comme celui d\'une rivale', TR, "souche > 0 ? 'un' : 'ton'", "'un'", second],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t33.mjs <copie> [--json] [--seules=S1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t33 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
