// PLASMODE v2 — les mutations du lot T3-6 (docs/v2/s1/lot-t3-6.md), sur le modèle de mutations-t33.mjs : l'écran de la décision 258.
// V : le champ 62, où elle vient et ce que l'Objectif compte ; R : la rivale montrée ; S : les lignes, une à la fois, une fois par venue ; H : l'Objectif ; G : la carte ; N : les noms ; T : la rangée du gain au téléphone ; C : la croix d'une rupture ; E : l'outil de la borne de l'attente ; J : le lieu et sa rivale (263) ; K : la dernière minute (267).
// Relevé : docs/v2/s1/releves/t36-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t36.mjs <copie> [--json] [--seules=V1,S2,…]
//         node tools/sondes/mutations-t36.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const VE = 'src/logique/venues.js', TR = 'src/logique/trame.js', VR = 'src/interface/venues-rivale.js', HU = 'src/interface/hud.js', SI = 'src/interface/signes.js', GA = 'src/interface/gain.js', TG = 'src/interface/textes/gain.js',
  TV = 'src/interface/textes/venues.js', PG = 'src/jeu/page.js', CO = 'src/interface/couture.js',
  champ = ['tests/venues-258.test.mjs'], ecran = ['tests/venues-ecran-258.test.mjs'], noms = ['tests/venues-ecran-258.test.mjs', 'tests/noms-flocon-t33.test.mjs'], rangee = ['tests/panneaux-249.test.mjs'], part = ['tests/couture-part-258.test.mjs'], GS = 'tools/sondes/gestes-t36.mjs', sonde = ['tests/sondes-t36.test.mjs'];
const RV = 'src/logique/rivales/rivale.js', RC = 'src/logique/rivales/carmin.js', ES = 'src/logique/rivales/estimateurs.js', CH = 'src/logique/lieux/charger.js', LC = 'src/logique/lieux/carmin.json', LA = 'src/logique/lieux/contact.json',
  LS = 'tools/moteurs/lieux-s1.js', TA = 'src/interface/textes/acte2.js', TF = 'src/interface/textes/fins.js', ST = 'tools/sondes/carmin-t34.mjs', livre = ['tests/carmin-263.test.mjs'], sonde263 = ['tests/sondes-t36.test.mjs'];
const OB = 'src/logique/lieux/objectifs-acte2.js', FS = 'src/interface/fin-stock.js', FT = 'src/interface/textes/fin-stock.js', RS = 'src/interface/ressenti.js', EJ = 'src/interface/ecran-j2.js', KT = 'src/interface/controle.js', PR = 'src/jeu/principal.js',
  regle267 = ['tests/objectifs-acte2.test.mjs'], lieu267 = ['tests/carmin-267.test.mjs'], suivi267 = ['tests/fin-stock-267.test.mjs'], ecran267 = ['tests/fin-ecran-267.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // V : le champ 62
  ['V1', 'elle vient dès qu\'elle est près, même immobile', VE, '>= (colonie ? VENUE.gagneColonie : VENUE.gagne) ?', '>= -99 ?', champ],
  ['V2', 'ses cellules coupées de son cœur viennent aussi', VE, 'if (tDelie[i] >= 0) continue;\n    const x', 'const x', champ],
  ['V3', 'un flocon vide se dit encore', VE, 'if (!(G[g].reste > 0)) continue;', '', champ],
  ['V4', 'tout flocon est de ton côté', VE, 'auPlusPres(org, G[g], L) <= auPlusPres(az, G[g], L) ? 1 : 0', '1', champ],
  ['V5', 'une colonie coupée compte encore', VE, 'compte[g] > 0 ? ETATS_COLONIE.reliee : ETATS_COLONIE.coupee', 'ETATS_COLONIE.reliee', champ],
  ['V6', 'arrivée au bord et arrêtée, elle n\'est plus dite', VE, 'if (d <= VENUE.bord * VENUE.bord) return ETATS_VENUE.bord;', '', champ],
  ['V7', 'une colonie se juge d\'aussi loin qu\'un flocon', VE, 'const loin = colonie ? VENUE.loinColonie : VENUE.loin;', 'const loin = VENUE.loin;', champ],
  // R : la rivale montrée
  ['R1', 'la seule rivale que nomme l\'objectif', TR, 'if (visee !== null || monde.etatJ2 === undefined) return visee;', 'return visee;', champ],
  // S : les lignes
  ['S1', 'la même venue se redit aussitôt', VR, 'tic - (mange ? repas : dits)[g] < SILENCE_VENUE', 'false', ecran],
  ['S2', 'arrêtée au bord, elle vient encore toutes les minutes', VR, 'if (tic - la[g] > PATIENCE_VENUE) arrive[g] = 1;', 'arrive[g] = 1;', ecran],
  ['S3', 'un ralentissement fait taire la ligne', VR, 'PATIENCE_VENUE = 30', 'PATIENCE_VENUE = 1', ecran],
  ['S4', 'la carte dit « vient » tant qu\'elle est au bord', VR, ' || tic - dits[i.numero] >= DUREE_VIENT', '', ecran],
  ['S5', 'ce qu\'elle fait chez elle se dit', VR, ' || (!tien && V[b + VN_COTE] !== 1)', '', ecran],
  ['S6', 'de deux, celle qui vient avant celle qui mange', VR, '(mange ? 8 : V[b', '(mange ? 0.5 : V[b', ecran],
  ['S7', 'de deux, le tien ne passe plus avant', VR, ' + (tien ? 4 : 0)', '', ecran],
  ['S8', 'l\'autre ligne couvre celle d\'une colonie partie', VR, '{ libre = tic + LIGNE; lignes.push(partie); }', 'lignes.push(partie);', ecran],
  ['S9', 'une colonie partie attend son tour', VR, 'presse: true, tient: () => parties', 'tient: () => parties', ecran],
  ['S10', 'la ligne reste quand la colonie est revenue', VR, 'tient: () => parties.every((o, k) => o.partie && o.fois === fois[k])', 'tient: () => true', ecran],
  ['S11', 'repartie dans les six secondes, elle se tait', VR, ' && o.fois === fois[k]', '', ecran],
  ['S12', 'une colonie que tu n\'as jamais eue est partie', VR, 'if (o.comptee) { o.comptee = false;', 'if (!o.partie) { o.comptee = false;', ecran],
  ['S13', 'hors d\'un objectif de stock, elle parle', VR, ' || !sousStock(vue)', '', ecran],
  ['S14', 'une partie reprise redit ce qui dure', VR, 'suivre(vue, neuf);', 'suivre(vue, false);', ecran],
  ['S15', 'là où ton corps est, la carte propose un Appel', VR, 'modele.ici.tienne = V[mieux + VN_TIENS] >= TENU_MIN;', 'modele.ici.tienne = false;', ecran],
  ['S16', 'une case à toi, et la carte n\'en propose plus', VR, 'modele.ici.tienne = V[mieux + VN_TIENS] >= TENU_MIN;', 'modele.ici.tienne = V[mieux + VN_TIENS] >= 1;', ecran],
  ['S17', 'une ou deux cases mortes disent « coupée »', VR, 'o.morte = e === ETATS_COLONIE.sans;', 'o.morte = false;', ecran],
  // H : l'Objectif
  ['H1', 'il baisse sans dire laquelle est partie', HU, 'if (n > 0) p.condition = n > 1 ? motPlusieurs(n) : motPartie(partie.nom, partie.morte);', '', ecran],
  ['H2', 'sa pastille ne se grise pas', HU, 'grises |= 1 << k; ', '', ecran],
  ['H3', 'la pastille grisée d\'un lieu passe au suivant', HU, 'p.pastilles.total = ob.nombre; sansGrises(p.pastilles);', 'p.pastilles.total = ob.nombre;', ecran],
  // G : la carte
  ['G1', 'le mot n\'est pas sur la carte', SI, 'if (quoi === 1) venue();', '', ecran],
  ['G2', 'le même mot partout, qu\'elle vienne ou qu\'elle mange', SI, 'motVenue(i.souche, i.mange)', 'motVenue(i.souche, true)', ecran],
  ['G3', 'la souris propose toujours un Appel', SI, 'phraseVenue(i.souche, i.mange, i.tienne)', 'phraseVenue(i.souche, i.mange)', ecran],
  // N : les noms
  ['N1', 'une colonie se nomme parmi les flocons', GA, 'b.colonie !== true) return', 'b !== null) return', noms],
  ['N2', 'la page ne sait plus laquelle est une colonie', PG, '...(g.colonie ? { colonie: true } : {}), ', '', noms],
  ['N3', 'une colonie « coupé de toi »', TG, '(estColonie(c.nom) ? FL_ELLE : FL)[c.etat]', 'FL[c.etat]', noms],
  ['N5', 'une colonie vide se remplace par une autre', TG, '${estColonie(c.nom) ? \'vise un flocon\' : \'vises-en un autre\'}', 'vises-en un autre', ecran],
  ['N6', '« la colonie est coupé »', TG, 'est coupé${estColonie(c.nom) ? \'e\' : \'\'} de ton cœur', 'est coupé de ton cœur', ecran],
  ['N4', '« ton » et « le » se confondent', TV, '`${tienne ? \'ton\' : \'le\'} ${nomFlocon(nom)}`', '`le ${nomFlocon(nom)}`', ecran],
  // C : la croix d'une rupture
  ['T1', 'au téléphone, un nom long déborde encore', TG, 'ligne.length > DEUX_LIGNES ? sansSonNom(c)', 'ligne.length > 99 ? sansSonNom(c)', rangee],
  ['T2', 'une colonie y perd son genre', TG, "n = elle ? 'Colonie' : 'Flocon'", "n = 'Flocon'", rangee],
  ['T3', 'une hausse y devient une chute', TG, 'I(c.hausse ? `${n} te nourrit', 'I(false ? `${n} te nourrit', rangee],
  ['C1', 'elle joint deux bras de la même part coupée', CO, 'if (part && bras[h].tient === bras[k].tient)', 'if (false)', part],
  ['C2', 'le bras de l\'autre côté, quatrième, n\'est pas essayé', CO, 'if (autre >= BRAS_MAX) bras[BRAS_MAX - 1] = bras[autre]; ', '', part],
  ['C3', 'elle refuse sans dire pourquoi', CO, 'refus: r.refus ?? REFUS_PART', 'refus: r.refus', part],
  // E : l'outil de la borne de l'attente (256 b 3)
  ['E1', 'le journal entier perd les ordres dont l\'épingle naît un pouls plus tard', GS, 'if (sans >= 0 && c.epingle !== undefined', 'if (c.epingle !== undefined', sonde],
  ['E2', 'la pioche de fin de lieu arrête le rejeu', GS, '{ choisirCarte(P, { carte: c.carte }); continue; }', 'continue;', sonde],
  ['E3', 'une partie perdue faute de stock se lit à 0 P', GS, " || e.cause === 'stockInsuffisant'", '', sonde],
  ['E4', 'une reprise ne retrouve pas les épingles nées après elle', GS, 'if (q !== null) noms.set(q[0], e.n);', '', sonde],
  // (J, décisions 263 et 264 : le lieu livré)
  ['J1', 'elle pose son dernier Appel libre', RV, 'monde.etatJ2.lieu.appelDeCoupe === 1 ||', 'false ||', livre],
  ['J2', 'elle en garde deux', RV, 'const garde = jetonsDisponibles(org) < 2 &&', 'const garde = jetonsDisponibles(org) < 3 &&', livre],
  ['J3', 'le chargeur ne pose pas la donnée', CH, '  if (d.appelDeCoupe === 1) L.appelDeCoupe = 1;\n', '', livre],
  ['J4', 'à 0, la donnée vaut 1', CH, 'if (d.appelDeCoupe === 1) L.appelDeCoupe = 1;', 'if (d.appelDeCoupe !== undefined) L.appelDeCoupe = 1;', livre],
  ['J5', 'la donnée ne se vérifie pas', CH, 'for (const c of [\'coupeAnnoncee\', \'appelDeCoupe\'])', 'for (const c of [\'coupeAnnoncee\'])', livre],
  ['J6', 'les ciseaux ne se vérifient pas', CH, 'for (const c of [\'coupeAnnoncee\', \'appelDeCoupe\'])', 'for (const c of [\'appelDeCoupe\'])', livre],
  ['J7', 'le prix d\'une coupe ne se vérifie pas', CH, 'if (d.prixCoupe !== undefined && !(', 'if (false && !(', livre],
  ['J8', 'sa Curiosité ne se vérifie pas', CH, 'if (r.curiositeDepart !== undefined && !REGLAGES.curiosite.includes(r.curiositeDepart))', 'if (false)', livre],
  ['J9', 'sa Curiosité est celle du joueur', CH, 'poserCuriosite(org, r.curiositeDepart ?? curiosite);', 'poserCuriosite(org, curiosite);', livre],
  ['J10', 'le prix du lieu n\'est pas lu', ES, 'c.prix = monde.etatJ2.lieu.prixCoupe ?? D.prixCoupe;', 'c.prix = D.prixCoupe;', livre],
  ['J11', 'la coupe du raid ne s\'annonce pas', RC, 'if (annoncer !== null) annoncer(', 'if (false) annoncer(', livre],
  ['J12', 'le raid coupe encore à la Morsure', RC, 'if (annoncer === null) couperRaid(monde, r, R, T, pacte);', 'couperRaid(monde, r, R, T, pacte);', livre],
  ['J13', 'le raid coupe encore une fois après', RC, 'if (annoncer === null) couperRaid(monde, r, R, T, sousPacte(monde, r));', 'couperRaid(monde, r, R, T, sousPacte(monde, r));', livre],
  ['J14', 'aucune cellule ne porte sa coupe', RV, 'acte === 0 && parable(monde)) porter(', 'acte === 0 && conduite(monde)) porter(', livre],
  ['J15', 'la Lame ne fait pas tomber ses ciseaux', RV, '  if (!parable(monde)) return;', '  if (!conduite(monde)) return;', livre],
  ['J16', 'l\'Appel de sa coupe annoncée n\'est pas compté', RV, ': parable(monde) ? jetonsDisponibles(org) > 0 :', ': reglee ? jetonsDisponibles(org) > 0 :', livre],
  ['J17', 'La moisson oublie l\'Appel gardé', LC, '"appelDeCoupe": 1', '"appelDeCoupe": 0', livre],
  ['J18', 'Premier contact ne dit plus rien de l\'Appel gardé', LA, '"appelDeCoupe": 0, ', '', livre],
  ['J19', 'Premier contact prend la règle', LA, '"appelDeCoupe": 0', '"appelDeCoupe": 1', livre],
  ['J20', 'une coupe lui coûte 15', LC, '"prixCoupe": 0', '"prixCoupe": 15', livre],
  ['J21', 'le flocon d\'en haut à droite revient à sa place', LC, '"x": 76, "y": 35,', '"x": 80, "y": 30,', livre],
  ['J22', 'elle a quatre Appels', LC, '"jetons": 3, "humeur"', '"jetons": 4, "humeur"', livre],
  ['J23', 'le joueur en a trois', LC, '"jetonsJoueur": 4', '"jetonsJoueur": 3', livre],
  ['J24', 'le lieu d\'avant garde le flocon déplacé', LS, 'g.x = 80; g.y = 30;', '', livre],
  ['J25', 'le lieu d\'avant garde ses quatre Appels de joueur', LS, 'for (const c of [\'ordres\', \'jetonsJoueur\',', 'for (const c of [\'ordres\',', livre],
  ['J26', 'le carnet dit encore 100 P', TA, 'il te faut en même temps 75 P en stock', 'il te faut en même temps 100 P en stock', livre],
  ['J27', 'la carte de fin dit encore 100 P', TF, 'STOCK_CARMIN = 75', 'STOCK_CARMIN = 100', livre],
  ['J28', 'le carnet ne dit plus [Piller]', TA, ', ou remplis ton stock à 1:00 avec [Piller].', '.', livre],
  ['J29', 'la sonde lit le lieu d\'avant pour le lieu livré', ST, 'livre: d => { Object.assign(d, lieuCarminLivre()); }, juge264', 'livre: () => {}, juge264', sonde263],
  ['J30', 'le joueur simulé n\'a plus son cœur au lieu livré', ST, ' || lieu.aides.includes(\'deplacerCoeur\')', '', sonde263],
  // K : la dernière minute (décision 267)
  ['K1', 'jugé à 0:00 seulement, comme avant', OB, ' || (o.ouvre !== undefined && tic >= o.ouvre && cause === 1)', '', regle267],
  ['K2', 'à 1:00, ce qui manque perd aussitôt', OB, 'tic >= o.ouvre && cause === 1)) issue', 'tic >= o.ouvre)) issue', regle267],
  ['K3', 'une dernière minute après la fin se charge', CH, 'o.ouvre < o.a && ', '', regle267],
  ['K4', 'le cran de départ du lieu ne se lit pas', CH, 'if (d.retenueDepart !== undefined) org.retenue.fill(d.retenueDepart);', '', lieu267],
  ['K5', 'le joueur part encore à [Piller]', LC, '"retenueDepart": 1', '"retenueDepart": 2', lieu267],
  ['K6', 'il faut encore 90 P', LC, '"quantite": 75', '"quantite": 90', lieu267],
  ['K7', 'la dernière minute en dure deux', LC, '"ouvre": 4800', '"ouvre": 4200', lieu267],
  ['K8', 'le lieu jugé en 264 garde le cran de 267', LS, "for (const c of ['retenueDepart', ...COMMANDE_279]) delete d[c];", 'for (const c of COMMANDE_279) delete d[c];', lieu267],
  ['K9', 'le lieu d\'avant 263 garde le cran de 267', LS, "'prixCoupe', 'retenueDepart', ...COMMANDE_279", "'prixCoupe', ...COMMANDE_279", lieu267],
  ['K10', 'la page ne sait pas quand elle s\'ouvre', PG, '...(ob.ouvre === undefined ? null : { ouvre: ob.ouvre }),', '', ecran267],
  ['K11', 'personne ne suit la dernière minute', RS, ' finStock.trame(vue);', '', ecran267],
  ['K12', 'l\'Objectif n\'en dit rien', HU, 'p.conseil = derniere ? fin.texte : \'\';', 'p.conseil = \'\';', ecran267],
  ['K13', 'la barre suit le stock du dernier pouls', HU, 'manque = ouverte ? fin.manque : Math.ceil(q - stock)', 'manque = Math.ceil(q - stock)', ecran267],
  ['K14', 'le stock atteint trop tôt se dit tenu', HU, 'ob.ouvre === undefined || vue.tic >= ob.ouvre ? \'\' :', 'true ? \'\' :', ecran267],
  ['K15', 'à 1:00, il se dit encore à juger', HU, ' || vue.tic >= ob.ouvre ? \'\'', ' ? \'\'', ecran267],
  ['K16', 'la ligne mène à la Garde', HU, 'if (n >= 0) controle.bouton(\'conseilColonie\', n); else controle', 'controle', ecran267],
  ['K17', 'l\'aperçu en cours reste sous la feuille', KT, 'feuille.numero === k) return true;\n        if (fantome) annuler();', 'feuille.numero === k) return true;', ecran267],
  ['K18', 'la toucher deux fois oublie le cran pressé', KT, 'if (feuille !== null && feuille.genre === \'gisement\' && feuille.numero === k) return true;', '', ecran267],
  ['K19', 'une colonie inconnue ouvre une feuille', KT, ' || colonieDe(vue, k) < 0) return false;\n        if (feuille !== null && feuille.genre === \'gisement\'', ') return false;\n        if (feuille !== null && feuille.genre === \'gisement\'', ecran267],
  ['K20', 'la feuille ne dit pas la colonie la plus basse', HU, 'if (fin !== null && fin.feuille !== \'\') f.vu.unshift(fin.feuille);', '', ecran267],
  ['K21', 'la ligne parle avant 1:00', FS, 'M.ouvert = tic >= ob.ouvre && ', 'M.ouvert = ', suivi267],
  ['K22', 'l\'heure se dit de loin, où elle est fausse', FS, 'DITE = 8', 'DITE = 20', suivi267],
  ['K23', '[Piller] se conseille à une colonie déjà basse', FS, 'HAUTE = 75', 'HAUTE = 0', suivi267],
  ['K24', '[Piller] se conseille quand tout est pressé', FS, 'if (sien) pille = true; else { reste = true;', 'reste = true; if (sien) pille = true; else {', suivi267],
  ['K25', 'la toucher ouvre toujours la plus basse', FS, 'M.ouvrir = M.sous || haut < 0 ? bas : haut;', 'M.ouvrir = bas;', suivi267],
  ['K26', 'le débit se lit d\'une trame à l\'autre', FS, 'if (a >= FENETRE && a < age)', 'if (a > 0 && a < age)', suivi267],
  ['K27', 'une partie reprise garde le débit d\'avant', FS, 'if (vue.tic < tic) vider();', '', suivi267],
  ['K28', 'une colonie à 59,9 P se lit 60', FS, 'M.basse.p = Math.floor(p);', 'M.basse.p = Math.round(p);', suivi267],
  ['K29', 'à 0:00, ce qui manquait est oublié', FS, 'if (tic < ob.ouvre) { M.manque = 0;', 'if (!M.ouvert) { M.manque = 0;', suivi267],
  ['K30', 'la carte de fin ne dit pas ce qui manquait', TF, 'JUGEES.has(cause) ? causeFin(fin, SEUIL_COLONIE) : \'\'', 'false ? causeFin(fin, SEUIL_COLONIE) : \'\'', ecran267],
  ['K31', 'elle ne dit que le stock quand les deux manquaient', FT, 'manque > 0 && sous ?', 'false ?', ecran267],
  ['K32', 'elle écrit à côté le stock du dernier pouls', EJ, ' && (stock === null || !JUGEES.has(carte.cause))', '', ecran267],
  ['K33', 'la page ne lui donne pas ce qui manquait', PR, 'stock: ressenti.modele.fin, ', '', ecran267],
  ['K34', 'le P passe seul à la ligne', FT, 'const P = n => `${n}\\u00a0P`;', 'const P = n => `${n} P`;', suivi267],
  ['K35', 'l\'appui long colle les mots d\'un cran', EJ, 'b.lireHud = lireReglage(x.texte, [x.apercu, x.apercuEquilibre].filter(t => t !== undefined).join(\', \'));', '', ecran267],
  ['K36', 'gagné, il manque encore 1 P', FS, 'M.manque = gagne || (M.sous && progres >= 999) ? 0 :', 'M.manque = M.sous && progres >= 999 ? 0 :', suivi267],
  ['K37', 'entre deux jugements, le stock dit suit la colonie qui baisse', FS, 'if (tic % 10 === 0 || progres !== juge) {', '{', suivi267],
  // vu à 390 × 844
  ['K38', 'au téléphone, la colonie basse passe sous les boutons', HU, 'f.vu.unshift(fin.feuille)', 'f.vu.push(fin.feuille)', ecran267],
  ['K39', 'sous [Piller], la ligne redevient trop longue pour le téléphone', FT, '(sous ? `Ta ${nom} :', '(sous ? `La plus basse, à 60 P ou moins, ne compte pas : ta ${nom},', suivi267],
  // la Citerne, un chemin sur deux (décision 269)
  ['K41', 'l\'ouverture ordonne encore la Citerne', TA, 'garde-le dans une Citerne, ou remplis ton stock à 1:00 avec [Piller].', 'garde-le dans une Citerne. À 1:00, [Piller] remplit ton stock.', lieu267],
  ['K42', 'le site mûr l\'ordonne encore', TA, 'P perdu ÷ 2 dedans. Pour en faire une : touche-le, la carte Citerne, puis [Confirmer].\'),', 'P perdu ÷ 2 dedans. Touche-le, la carte Citerne, puis [Confirmer].\'),', lieu267],
  // le lieu jugé en 264, dans les sondes
  ['K43', 'la sonde joue le lieu livré pour le lieu jugé', ST, 'Object.assign(d, avant267(lieuCarminLivre()));', 'Object.assign(d, lieuCarminLivre());', sonde263],
  ['K44', 'la place livre demande encore 90 P', 'tools/sondes/carmin-t36.mjs', 'livre: { livre: 1, but: 75 }', 'livre: { livre: 1, but: 90 }', sonde263],
  ['K45', 'l\'ouverture part au bout de 6 s', 'src/interface/carnet.js', 'ancrages[l.id]?.debut === true ? dureeOuverture(l.texte) : DUREE_LIGNE', 'DUREE_LIGNE', lieu267],
  ['K46', 'toute ligne suit ses mots', 'src/interface/carnet.js', 'ancrages[l.id]?.debut === true ? dureeOuverture(l.texte) : DUREE_LIGNE', 'dureeOuverture(l.texte)', lieu267],
  ['K47', 'la ligne d\'après se croit partie six secondes plus tôt', 'src/interface/carnet.js', 'const fin = courante.debut + duree;', 'const fin = courante.debut + DUREE_LIGNE;', lieu267],
  ['K48', 'une ouverture sans fin', 'src/interface/carnet.js', 'Math.min(DUREE_OUVERTURE, Math.max(', 'Math.min(60, Math.max(', lieu267],
  ['K49', 'la ponctuation compte pour un mot', 'src/interface/carnet.js', '.filter(m => MOT.test(m))', '', lieu267],
  ['K50', 'l\'Objectif touché redit l\'ancienne fin', 'src/interface/textes/acte2.js', "pourquoi.push(LIGNES_ACTE_II.find(l => l.id === 'carmin.debut').texte)", 'pourquoi.push(`À la fin : un stock d’au moins ${entier(seuil)} dans ton corps.`)', lieu267],
  ['K51', 'la fiche dit un avancement que la barre contredit', 'src/interface/textes/acte2.js', 'vu: type === 7 ? [TITRES_OBJECTIF[type]] : [', 'vu: [', lieu267],
  ['K40', 'presser [Piller] déplace les boutons sous le doigt', HU, 'fin !== null && fin.suit ? 2 : 1', '1', ecran267],
  // L : ce que l'écran promet (276 b et c, 279) ; M : les règles de commande (279 a, b)
  ['L1', 'l\'annonce de [Piller] oublie que la réserve se remplit', 'src/logique/retenue.js', 'V[b] = s - xa; V[b + 1] = reste > 0 ? reste : 0; prise += xa;', 'V[b] = s - xa; prise += xa;', ['tests/annonces-t36.test.mjs']],
  ['L2', 'la Menace promet la lampe qui ne s\'allume qu\'à la fin', HU, 'a.etat === 0 && fin > 0 && a.tEffet + 60 > fin', 'false', ['tests/annonces-t36.test.mjs', 'tests/carmin-i5.test.mjs']],
  ['L3', 'la coupe annoncée ne passe plus avant le raid', HU, 'if (coupes) { const c = coupeAnnoncee(vue); if (c !== null) {', 'if (coupes) { const c = null; if (c !== null) {', ['tests/annonces-t36.test.mjs', 'tests/phrases-t36.test.mjs']],
  ['L4', 'le lieu ne dit plus que Carmin annonce ses coupes', 'src/jeu/page.js', 'lieu && lieu.coupeAnnoncee === 1 && Array.isArray', 'lieu && lieu.coupeAnnoncee === 2 && Array.isArray', ['tests/annonces-t36.test.mjs', 'tests/carmin-i5.test.mjs']],
  ['L5', 'un corps inconnu de la liste reste sans nom', 'src/interface/vue-ecran.js', 'return org > JOUEUR && !ailleurs ? montree : 0;', 'return 0;', ['tests/noms-t36.test.mjs']],
  ['L23', 'une autre rivale, absente de la liste, prend le nom de celle que l\'écran montre', 'src/interface/vue-ecran.js', 'org > JOUEUR && !ailleurs ? montree', 'org > JOUEUR ? montree', ['tests/azur-206.test.mjs']],
  ['L6', 'une colonie se compte en S sur la carte', 'src/interface/lentilles.js', "R[r * RE_LARGEUR + RE_COLONIE] >= 0 ? COLONIES : RESTES", "R[r * RE_LARGEUR + RE_COLONIE] >= 999 ? COLONIES : RESTES", ['tests/noms-t36.test.mjs']],
  ['L7', 'l\'ouverture redit « Dès 1:00 »', 'src/interface/textes/acte2.js', "'conseil', 'Pendant la dernière minute, il te faut", "'conseil', 'Dès 1:00, il te faut", ['tests/phrases-t36.test.mjs']],
  ['L8', 'la carte de fin redit « dès 1:00 »', 'src/interface/textes/fins.js', 'carmin: `pendant la dernière minute, il', 'carmin: `dès 1:00, il', ['tests/phrases-t36.test.mjs']],
  ['L9', 'un stock atteint se dit tenu avant l\'heure', 'src/interface/textes/acte2.js', "juge === '' ? 'Stock tenu' : `Jugé dans ${juge}`", "'Stock tenu'", ['tests/phrases-t36.test.mjs']],
  ['L10', 'le prix d\'une Citerne oublie ce que la chair a déjà', 'src/logique/organes/vouer.js', 'prix += Math.max(0, surcout * m[i] - ecart[i]);', 'prix += 1.3 * surcout * m[i];', ['tests/citerne-276.test.mjs']],
  ['L11', 'la Citerne promet un stock qui ne pourrit plus', 'src/logique/organes/vouer.js', 'export const PART_GARDEE = 0.57;', 'export const PART_GARDEE = 3;', ['tests/citerne-276.test.mjs']],
  ['L12', 'l\'aperçu ne porte pas le prix', 'src/jeu/fantome.js', "c.carte === 'citerne' && F.refus === 0", "c.carte === 'citerne' && F.refus === 99", ['tests/citerne-276.test.mjs']],
  ['L13', 'l\'écran tait le prix de la Citerne', HU, "return c.type === 'vouer' && A !== undefined && A[AA_CODE]", "return c.type === 'vouerx' && A !== undefined && A[AA_CODE]", ['tests/citerne-276.test.mjs']],
  ['L14', 'une Citerne active ne dit plus ce qu\'elle garde', 'src/interface/textes/acte2.js', 'vocation === 1 && etat === 3 ? ceQuElleGarde(garde)', 'vocation === 1 && etat === 9 ? ceQuElleGarde(garde)', ['tests/citerne-276.test.mjs']],
  ['L15', 'les cellules d\'un organe en construction ne se comptent pas', 'src/interface/vue-ecran.js', '(t & TI_TYPE) !== TISSU_ORGANE && (t & TI_ATTENTE) === 0', '(t & TI_TYPE) !== TISSU_ORGANE', ['tests/citerne-276.test.mjs']],
  ['L16', 'un rond se remplit d\'une colonie vue', HU, 'if (n > ob.colonies && tienne(vue, r)) tenues++;', 'if (n > ob.colonies) tenues++;', ['tests/ecran-279.test.mjs']],
  ['L17', 'une réserve de P se survole en S', HU, "vue.retenue[g * RE_LARGEUR + RE_CRAN] >= 0 ? 'P' : 'S'", "vue.retenue[g * RE_LARGEUR + RE_CRAN] >= 9 ? 'P' : 'S'", ['tests/ecran-279.test.mjs']],
  ['L18', 'l\'épingle de Carmin reprend le doigt posé sur ta colonie', 'src/interface/selection.js', 'if (e >= 0 && g > e &&', 'if (e >= 9 && g > e &&', ['tests/ecran-279.test.mjs']],
  ['L19', 'la coupe à parer passe sous ta colonie', 'src/interface/selection.js', "&& !C.some(c => c.genre === 'epingleRivale' && c.parer))", ')', ['tests/ecran-279.test.mjs']],
  ['L20', 'une colonie qui n\'est pas la tienne passe devant', 'src/interface/selection.js', 'tenuDe(G[C[g].rang * GI_LARGEUR + GI_TENU_RAYON]) === 1', 'true', ['tests/ecran-279.test.mjs']],
  ['L21', 'la fiche de Carmin redonne des coordonnées', 'src/interface/textes/acte1.js', "${souche === 3 ? '' : ` · cible", "${souche === 9 ? '' : ` · cible", ['tests/ecran-279.test.mjs']],
  ['L22', '[Piller] promet au dixième là où il ne sait pas', HU, '&& !entiereEtSeul(vue, r) });', '&& false });', ['tests/ecran-279.test.mjs']],
  ...[['service', '"service": "relatif"', '"service": "max"'], ['usure', '"usure": 300', '"usure": 301'], ['usureMorsure', '"usureMorsure": 300', '"usureMorsure": 301'], ['appelDroit', '"appelDroit": 1', '"appelDroit": 0'], ['tresorMinJoueur', '"tresorMinJoueur": 5', '"tresorMinJoueur": 1']].map(([k, a, b], r) => [`M${r + 1}`, `Carmin perd la règle ${k}`, LC, a, b, ['tests/regles-commande-279.test.mjs']]),
  ['M6', 'le dédale perd son trésor minimal', 'src/logique/lieux/dedale.json', '"tresorMinJoueur": 5', '"tresorMinJoueur": 1', ['tests/regles-commande-279.test.mjs']],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t36.mjs <copie> [--json] [--seules=V1,S2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t36 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
