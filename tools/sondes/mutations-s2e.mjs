// PLASMODE v2 — les mutations de la tâche S1-2e, « les causes » (décision 172 c, cahier du J3, § 0.54 ; docs/v2/s1/lot-s1-2e.md), sur le modèle de
// mutations-s2c2.mjs ; D : les mots de la décision 181 ; E : la décision 184 ; F : la décision 183 ; H : la décision 185 ; K : la décision 187. Relevé : docs/v2/s1/releves/s2e-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-s2e.mjs <copie> [--json] [--seules=P1,R4,…]
//         node tools/sondes/mutations-s2e.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const FA = 'src/jeu/fantome.js', CO = 'src/logique/coeur.js', CP = 'src/logique/coupe.js', TA = 'src/logique/trame.js', HU = 'src/interface/hud.js', RE = 'src/interface/ressenti.js', GA = 'src/interface/gain.js', LE = 'src/interface/lentilles.js';
const LU = 'src/interface/lumiere-lame.js', OF = 'src/interface/offre.js', BA = 'src/interface/barre.js', CT = 'src/interface/controle.js', J2 = 'src/interface/ecran-j2.js', VE = 'src/interface/vue-ecran.js';
const EV = 'src/interface/textes/eveil.js', TR = 'src/interface/textes/ressenti.js', OR = 'src/interface/textes/ordres.js', PO = 'src/interface/portee-morsure.js', AR = 'src/interface/arret.js', PR = 'src/jeu/principal.js';
const apercu = ['tests/apercu-172.test.mjs'], lame = ['tests/lame-172.test.mjs'], usures = ['tests/usures-172.test.mjs'], gain = ['tests/gain-172.test.mjs'], coeur = ['tests/coeur-172.test.mjs'], mots = ['tests/mots-181.test.mjs'], causes = ['tests/causes-184.test.mjs'], arret = ['tests/arret-183.test.mjs'], plaie = ['tests/plaie-185.test.mjs'], captures = ['tests/captures-s2e.test.mjs'], cede = ['tests/arret-187.test.mjs'];
const large = ['tests/lentilles.test.mjs', 'tests/etiquettes-163.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; C4 : la flèche a une part pleine, jusqu'à m, et une part en tirets)
  // [id, nom, fichier, motif, remplacement, essais]
  // P : la prévision ne compte que ce que l'acte change (point 1)
  ['P1', 'l\'aperçu ne joue plus le pouls sans l\'acte', FA, 'F.finTemoin = c === null ? 0 : mord && mordDeja(o1) ? FANTOME.prise : tics;', 'F.finTemoin = 0;', apercu],
  ['P2', 'ce qui serait mort de toute façon compte', FA, ' || (seul & (T.mort[i] | T.tombe[i] & (proprio[i] === avant[i] ? 1 : 0))) !== 0) continue;', ') continue;', apercu],
  ['P3', 'ce qui serait tombé de toute façon compte', FA, 'T.mort[i] | T.tombe[i] & (proprio[i] === avant[i] ? 1 : 0)', 'T.mort[i]', apercu],
  ['P4', 'les termes sont ceux de tout le pouls', FA, 's = seul === 1 ? T.termes : t0;', 's = t0;', apercu],
  ['P5', 'l\'Humeur qui monte seule est mise au compte de l\'acte', FA, 'const h0 = seul === 1 ? T.humeur : C.humeur0;', 'const h0 = C.humeur0;', apercu],
  ['P6', 'le témoin joue l\'acte lui aussi', FA, 'copierDans(J, F.partie, C.copie); T.copie = maintenant() - t; }', 'copierEtAppliquer(C, F.partie, F.commande, region); T.copie = maintenant() - t; }', apercu],
  ['P7', 'l\'acte part de la partie déjà vieille d\'un pouls', FA, '  copierEtAppliquer(C, F.partie, F.commande, region);\n}', '}', apercu],
  ['P8', 'une seconde Morsure se compte ce que la première prendra', FA, 'T.pris = F.finTemoin > F.tics ? m.organismes[1].etatJ2.evolution.morsure - F.pris0 : 0;', 'T.pris = 0;', apercu],
  ['P9', 'le progrès oublie le témoin', FA, 'progression: (F.temoin + F.joues) / (F.finTemoin + F.tics)', 'progression: F.joues / F.tics', apercu],
  ['P10', 'la trame publie le pouls entier', FA, 'const A = F.change;', 'const A = F.addition;', apercu],
  ['P11', 'un terme qui ne bouge pas s\'écrit « ± 0 »', EV, '.filter(t => t.x !== 0)', '', apercu],
  ['P12', 'l\'image qui recopie la partie oublie ce que la copie coûte', FA, '(F.temoin === F.finTemoin - 1 ? C.temoin.copie : 0)', '0', apercu],
  // L : la Lame montre où elle coupe (point 2)
  ['L1', 'tout le sol s\'éclaire', LU, 'if ((porteeLame[i] & ZONE) === 0 || proprio[i] === PROPRIO_MUR) continue;', 'if (proprio[i] === PROPRIO_MUR) continue;', lame],
  ['L2', 'les cellules d\'Azur se confondent avec le sol', LU, 'F[n++] = q === PROPRIO_LIBRE ? 0 : 1;', 'F[n++] = 0;', lame],
  ['L3', 'la zone s\'éclaire sans Appel libre', LU, 'if (vue.porteeLame === undefined || vue.jetons[JE_LIBRES] <= 0) return;', 'if (vue.porteeLame === undefined) return;', lame],
  ['L4', 'l\'écran arme la Lame et n\'éclaire rien', J2, 'if (etat !== null && etat !== undefined && etat.lame === true) tracerLumiereLame(ctx, vue, camera, d.e);', '', lame],
  ['L5', 'la zone oublie le bras d\'une Morsure', CP, 'couloir[i] !== 0 ? chez | PL_BRAS : ', '', lame],
  ['L6', 'un trait qui passe sur un mur est promis', CP, '(mur[i] ? PL_BOUT : chez) : ECARTEE;', 'chez : ECARTEE;', lame],
  ['L7', 'la zone s\'arrête à une cellule de ton corps', CP, 'AUTOUR = (COUPE.acceptation / 5) | 0;', 'AUTOUR = 1;', lame],
  ['L8', 'l\'écran juge le milieu d\'un trait comme un de ses bouts', OF, '(bout ? PL_BOUT : PL_TRAIT)', 'PL_BOUT', lame],
  ['L9', 'le long d\'une Morsure trop jeune, « Trop loin » sans plus', OF, 'return pasEncorePrise(vue, c) || RAISONS.horsTerritoire;', 'return RAISONS.horsTerritoire;', lame],
  ['L10', 'ses secondes montent au lieu de descendre', OF, '(POULS - vue.tic % POULS - 1 || POULS) / 10', '(vue.tic % POULS + 1) / 10', lame],
  ['L11', '« ou le long du bras d\'une Morsure » se dit toujours', TR, 'raison === R.horsTerritoire && !bras ? TROP_LOIN_DU_CORPS', 'raison === R.horsTerritoire && false ? TROP_LOIN_DU_CORPS', lame],
  ['L12', 'la ligne de refus ne regarde pas s\'il y a un bras', HU, 'e.refus.raison !== RAISONS.horsTerritoire || brasDeMorsure(vue)', 'true', lame],
  ['L13', 'le bouton tait qu\'il n\'y a plus d\'Appel libre', BA, 'const prive = n === \'lame\' && !(libres > 0) ? lameSansAppel(attente) : null;', 'const prive = null;', lame],
  ['L14', 'la ligne d\'aide promet « 1 Appel chez une rivale »', OR, 'if (nom === \'lame\' && !(libres > 0)) return', 'if (false) return', lame],
  ['L15', 'la barre ne reçoit pas le compte des Appels libres', J2, 'vue ? vue.jetons[JE_LIBRES] : 1, vue', '1, vue', lame],
  ['L16', 'une Morsure trop jeune range la Lame', CT, ' || morsurePasPrise(raison)', '', lame],
  // U : à qui est ce qui s'use (point 3)
  ['U1', 'les cellules d\'en face ne se comptent plus', RE, 'leurs: haut - fait - miennes', 'leurs: 0', usures],
  ['U2', 'un reste gris passe pour Azur', RE, 'face.gris += estReste(vue, j) ? 1 : -1;', 'face.gris -= 1;', usures],
  ['U3', 'ta Morsure mord tes cellules', RE, 'if ((bras[j] & (1 << o)) !== 0) face.mord = true;', 'if (((bras[j] & (1 << o)) | (vue.porteeLame[j] & PL_BRAS)) !== 0) face.mord = true;', usures],
  ['U4', 'ce qui use Azur ne se dit pas « contre toi »', RE, 'contreMoi: face.moi', 'contreMoi: false', usures],
  ['U5', 'une épingle « s\'use dans 0:00 »', TR, '${tics >= 10 ? ` dans ${temps(tics)}` : \'\'}', ' dans ${temps(tics)}', usures],   // (motifs de U5, F24 et F32 refondus, décision 206 b, 4 : `temps` dit la durée ; forme d'avant : « duree »)
  ['U6', 'une Route qui s\'use se dit « Ton Appel »', RE, 'use: dans === null ? null : suse(dans, type, mot)', 'use: dans === null ? null : suse(dans, undefined, mot)', usures],
  ['U7', 'à l\'étroit, le combat n\'a pas de mot plus court', RE, 'court: combat(dit, true), soi', 'court: combat(dit), soi', usures],
  ['U8', 'sous la lentille Solidité, une cellule d\'Azur est à toi', LE, 'tombeDans(nb[k], vue.proprio[i] === JOUEUR)', 'tombeDans(nb[k])', usures],
  ['U9', 'deux rivales à la fois : la dernière lue est accusée seule', RE, '      face.org = face.org === 0 || face.org === o ? o : -1;\n', '      face.org = o;\n', usures],
  ['U10', 'les cellules d\'Azur se disent mordues par toi sans Morsure', RE, 'parToi = parToi || face.mord;', 'parToi = true;', usures],
  // G : un flocon vide se relie au gain (point 4)
  // (refondues à la décision 194 b du J3, § 0.76 : la règle vit dans gain.js, une seule pour toutes les causes ; formes d'avant : direVide et direGrandi de ressenti.js, DUREE_GAIN, le carnet)
  ['G1', 'le nombre est ce que le flocon donnait, pas ce qu\'il donne de moins', GA, 'part: Math.max(1, Math.round(b.part[f] - a.part[f]))', 'part: Math.max(1, Math.round(b.part[f]))', gain],
  ['G2', 'deux S de moins se disent déjà', 'src/interface/textes/gain.js', 'SEUIL_DIT = 3', 'SEUIL_DIT = 2', gain],   // (décision 198 e : le seuil y est écrit une seule fois ; forme d'avant : BAISSE, gain.js)
  ['G3', 'la phrase s\'efface au bout de deux pouls', GA, 'PLAFOND = 5', 'PLAFOND = 1', gain],
  ['G4', 'tout flocon est « de départ »', GA, 'if (dessous === numero) return NOMS_FLOCON.sous;', 'return NOMS_FLOCON.depart;', gain],
  ['G5', 'le carnet le dit aussi', RE, 'gain.trame(vue, neuve);', "gain.trame(vue, neuve); if (modele.gain.cause !== null) annonces.push({ cle: 'gain', texte: modele.gain.texte });", gain],
  ['G6', 'une cause plus légère prend la place de la plus lourde', GA, 'if (d > x) { x = d; k = f; }', 'if (d > x) k = f;', gain],
  ['G7', 'des veines qui épaississent passent pour des cellules', GA, '3 * v >= 2 * tout ? ETATS_ENTRETIEN.veines : ', '', gain],
  ['G8', 'à parts égales, les cellules sont accusées', GA, '3 * t >= 2 * tout && a.n > b.n', 'a.n > b.n', gain],
  ['G9', 'un corps qui n\'a pas une cellule de plus a grandi', GA, '3 * t >= 2 * tout && a.n > b.n', '3 * t >= 2 * tout', gain],
  ['G10', 'l\'Économie n\'écrit pas la cause', HU, 'gain !== null && gain.texte !== \'\' ? gain.texte : null', 'null', gain],
  ['G11', 'l\'Économie ne se fait pas plus haute pour elle', HU, '  if (ec.cause) n++;', '', gain],
  ['G12', 'une partie neuve garde la cause de l\'ancienne', GA, 'if (t < dernier) remettre();', '', gain],
  // R : les restes gris ont un nom (point 5)
  ['R1', 'un reste qui te touche perd son nom au bout de trois pouls', RE, 'const f = promise ? 0 : touche > 0 ? N + touche + (garde ? N : 0) : t - ne', 'const f = promise ? 0 : t - ne', usures],
  ['R2', 'un reste que rien ne touche garde son nom', RE, 't - ne <= DUREE_RESTE ? n : 0;', 'n;', usures],
  ['R3', 'le nom saute d\'un reste à l\'autre', RE, 'N + touche + (garde ? N : 0)', 'N + touche', usures],
  ['R4', 'le combat et le reste disent deux fois la même chose', RE, 'if (!ditReste || o.compte === true) etiquette(', 'etiquette(', usures],
  ['R5', 'son temps se dit quand la trame ne le sait pas', RE, 'long = long < 0 || K[c] === 0 || K[c] === CONTACT_SANS_PERTE ? -1 : Math.max(long, K[c]);', 'long = Math.max(long, K[c]);', usures],
  ['R6', 'la feuille d\'une cellule grise parle d\'Azur entière', HU, 'if (feuille.x >= 0 && feuille.y >= 0 && estReste(vue, feuille.y * vue.W + feuille.x)) f.pourquoi = [phraseReste(r.souche, resteUse(vue, feuille.y * vue.W + feuille.x)), ...f.pourquoi];', '', usures],
  ['R7', 'l\'anneau qui montre le reste n\'est pas placé', RE, 'if (o.compte !== true) s.restes.push({ x: p.x, y: p.y, r: Math.max(Math.round(9 * e), 1.6 * ech) });', '', captures],
  ['R8', 'il est placé, et n\'est pas tracé', RE, 'if (s.restes) for (let k = 0;', 'if (false) for (let k = 0;', captures],
  ['R9', 'une rupture contre un reste accuse Azur', RE, 'reste = souche > 0 && resteAutour(vue, c);', 'reste = false;', captures],
  ['R10', 'une rupture contre Azur vivante accuse un reste', RE, 'n += estReste(vue, j) ? 1 : -1; }', 'n += 1; }', captures],
  ['R11', 'une cellule à toi coupée du cœur passe pour un reste', VE, 'vue.proprio[i] > JOUEUR && vue.proprio[i] !== PROPRIO_MUR && vue.cellules !== undefined', 'vue.cellules !== undefined', usures],
  // C : la flèche du cœur suit son chemin (point 6)
  ['C1', 'le chemin d\'un cœur que la règle retient se publie', CO, 'return affame && irait && vraie ? n : 0;', 'return n;', coeur],
  ['C2', 'le chemin part de la cible au lieu du cœur', CO, 'distancesCorps(monde, T, id, t, c, SANS_BORNE);\n  let n = 0;', 'distancesCorps(monde, T, id, c, t, SANS_BORNE);\n  let n = 0;', coeur],
  ['C3', 'les pas se rangent l\'un sur l\'autre', TA, '<< (3 * (k % PAS_PAR_ENTIER)); }', '<< (2 * (k % PAS_PAR_ENTIER)); }', coeur],
  ['C4', 'la flèche est un trait droit', LE, 'for (let k = 1; k <= m; k++) ctx.lineTo(X[k], Y[k]); ctx.stroke();', 'ctx.lineTo(f.x1, f.y1); ctx.stroke();', coeur],
  ['C5', 'l\'étiquette ne dit pas qu\'il a faim', EV, '\'Ton cœur a faim : il part vers ce qui te nourrit\'', '\'Ton cœur → ce qui te nourrit\'', mots],
  ['C6', 'avant son premier pas non plus', EV, '`${affame ? \'Ton cœur a faim : il\' : \'Peu de sucre arrive ici : ton cœur\'} part dans', '`Ton cœur part dans', coeur],
  ['C7', 'au téléphone, l\'étiquette longue déborde', LE, '(repu || 3 * f.l > 2 * camera.largeurEcran)', 'repu', coeur],
  ['C8', 'une flèche d\'un pas est trop courte pour se voir', LE, 'if (n < FLECHE_MIN) {', 'if (false) {', large],
  ['C9', 'l\'étiquette sans place n\'essaie pas l\'autre côté du chemin', LE, 'for (let k = 0; k < 5; k++) {\n    f.x = x; f.y = (k & 1)', 'for (let k = 0; k < 0; k++) {\n    f.x = x; f.y = (k & 1)', large],
  // V : ce que les captures de la vraie page ont montré
  ['V1', 'au téléphone, « Ton cœur a faim » couvre le « vide » d\'un flocon', LE, '  for (let k = 0; k < s.vides.length; k++) F[n++] = s.vides[k];\n  tronquer(F, n);', '  tronquer(F, n);', captures],
  ['V2', 'une puce de structure le couvre', LE, 'if (Array.isArray(s.vides)) for (let k = 0; k < s.vides.length; k++) liste[n++] = s.vides[k];', '', captures],
  ['V3', 'au téléphone, « Tronc » couvre une cause', LE, 'liste.fortes = u1 || s.ressenti ? n : 0;', 'liste.fortes = u1 ? n : 0;', captures],
  // (V4, E9 et E10 refondues à la décision 194 b : le ton de la rangée, et la part des veines ou des cellules dans gain.js)
  ['V4', 'où en est le corps s\'écrit de la couleur d\'une chute', HU, "m.bandeau.economie.causeTon = gain !== null ? gain.ton : 'etat';", "m.bandeau.economie.causeTon = 'perte';", captures],
  ['V5', '« Tronc » couvre la flèche du cœur en marche', LE, 'liste[n++] = B[k]; }', 'n += 0; }', captures],
  ['V6', 'au téléphone, la flèche du cœur couvre le nombre d\'un combat', LE, 'if (s.fleche && s.fleche.trait) { const B = boitesDuTrajet(s.fleche); for (let k = 0; k < s.fleche.pas; k++) boite(B[k].x, B[k].y, B[k].l, B[k].h); }', '', captures],
  ['V7', 'sans place libre, un mot couvre la flèche plutôt qu\'un flocon', RE, '(rang === 1 && coupeUne(o, EVITES, K.nTrajet)) || ', '', captures],
  // D : les trois mots de la décision 181 (a, b, c)
  ['D1', '« a faim » se dit de tout cœur en route', LE, '(affame ? TEXTE_FAIM_VERS : TEXTE_PART_VERS)', 'TEXTE_FAIM_VERS', mots],
  ['D2', 'avant son premier pas aussi', RE, 'etiquetteDepart(s, affame)', 'etiquetteDepart(s)', mots],
  ['D3', 'au téléphone aussi', LE, 'affame ? COEUR_FAIM_COURT : COEUR_PART_COURT;', 'COEUR_FAIM_COURT;', mots],
  ['D4', 'la première faim annonce un départ qui n\'a pas lieu', VE, '    if (C[c + CO_FAIM] < 2) return null;\n', '', mots],
  ['D5', 'la deuxième se tait aussi', VE, 'if (C[c + CO_FAIM] < 2) return null;', 'if (C[c + CO_FAIM] < 3) return null;', mots],
  ['D6', 'une dépense garde son signe dans l\'aperçu', EV, 'depense: k === 1 || k === 2', 'depense: false', mots],
  ['D7', 'une dépense qui baisse se dit « de plus »', EV, 't.x > 0 ? \'moins\' : \'plus\'', 't.x > 0 ? \'plus\' : \'moins\'', mots],
  ['D8', 'les Pertes gardent leur signe', EV, 'depense: k === 1 || k === 2', 'depense: k === 1', mots],
  ['D9', 'à l\'étroit, le départ n\'a pas de mot plus court', RE, 'court: affame ? null : departCourt(s)', 'court: null', mots],
  ['D10', '« effet : Entretien : »', EV, 'l.length > 0 && l[0].depense ? \'\' : \'effet : \'', '\'effet : \'', mots],
  // E : la décision 184, ce que la contre-épreuve a trouvé (docs/v2/s1/contre-s1-2e.md) ; E18 à E23 : ses sabotages X1, X12, X13, X15, X17 et X19, qui survivaient
  ['E1', 'une Morsure posée mord toute cellule qui te touche, son bras ou non', RE, 'if ((vue.porteeLame[j] & PL_BRAS) !== 0) face.mord = true;', 'face.mord = true;', causes],
  ['E2', 'la Morsure d\'une rivale mord dès qu\'elle est posée, avant la fin du pouls', RE, 'if (!neuve || vue.tic % POULS !== POULS - 1) return;', 'if (!neuve) return;', causes],
  ['E3', 'une Morsure seulement annoncée mord déjà (X10)', RE, ' || T[b + 5] >= 0 || ', ' || ', causes],
  ['E4', 'le bras d\'une rivale est celui du joueur', PO, 'if (tracer(vue, de, x, y))', 'if (tracer(vue, JOUEUR, x, y))', causes],
  ['E5', 'l\'aperçu d\'une Poussée tait son prix', HU, 'c.type === \'pousser\' ? effetPoussee', 'c.type === \'poussee\' ? effetPoussee', causes],
  ['E6', 'autant de grises que de vives : une rupture se dit d\'un reste', RE, 'return n > 0;', 'return n >= 0;', causes],
  ['E7', 'une seule cellule grise, et le combat se dit contre un reste', RE, 'face.gris += estReste(vue, j) ? 1 : -1;', 'face.gris += estReste(vue, j) ? 1 : 0;', causes],
  ['E8', 'un combat des deux côtés se dit contre un reste (X9)', RE, 'reste = face.gris > 0 && miennes === haut - fait;', 'reste = face.gris > 0;', causes],
  ['E9', '« Tes veines ont épaissi » porte aussi la part du tissu', GA, 'c.etat === ETATS_ENTRETIEN.veines ? v : t', 'c.etat === ETATS_ENTRETIEN.veines ? v + t : t', causes],
  ['E10', '« Ton corps a grandi » porte aussi la part des veines', GA, 'c.etat === ETATS_ENTRETIEN.veines ? v : t', 'c.etat === ETATS_ENTRETIEN.veines ? v : v + t', [...causes, ...gain, ...captures]],
  ['E11', 'la Lame dit « Passe par la lumière » quand ton corps seul est éclairé', LU, 'proprio[i] > JOUEUR && proprio[i] !== PROPRIO_MUR && proprio[i] !== org)', 'proprio[i] >= JOUEUR && proprio[i] !== PROPRIO_MUR && proprio[i] !== org)', causes],
  ['E12', 'un reste use toujours ce qui le touche', RE, 'perd = perd || (K[j] > 0 && K[j] !== CONTACT_SANS_PERTE);', 'perd = true;', causes],
  ['E13', 'la feuille d\'un reste aussi', HU, 'phraseReste(r.souche, resteUse(vue, feuille.y * vue.W + feuille.x))', 'phraseReste(r.souche)', causes],
  ['E14', 'chaque place essayée refait ses objets', RE, 'const dx = LIEUX[2 * k], dy = LIEUX[2 * k + 1];', 'const [dx, dy] = [...LIEUX].slice(2 * k, 2 * k + 2);', ['tests/ecran-allocations.test.mjs']],
  ['E15', 'le mot d\'un reste se pose sur la flèche du cœur en marche', RE, 'const dernier = genre === \'reste\' || propre ? 1 : 2;', 'const dernier = 2;', captures],
  ['E16', 'un cœur repu en marche n\'a pas de mot', LE, '      if (f.texte !== \'\') texte(f.texte, placer(f.x, f.y, f.l));   // (lot U1d', '      if (f.texte !== \'\' && !f.repu) texte(f.texte, placer(f.x, f.y, f.l));   // (lot U1d', causes],
  ['E17', 'un cœur repu porte le mot long', LE, 'if (n > 0 && (repu || 3 * f.l', 'if (n > 0 && (3 * f.l', causes],
  ['E18', 'un cœur se dit en marche dès la deuxième faim (X1)', CO, 'affame = H.faim >= 3, essai', 'affame = H.faim >= 2, essai', causes],
  ['E19', 'un reste neuf passe avant celui qui te touche (X12)', RE, 'touche > 0 ? N + touche + (garde ? N : 0)', 'touche > 0 ? touche + (garde ? N : 0)', causes],
  ['E20', 'une Morsure qui a pris dit encore « pas encore pris » (X13)', OF, ' || (vue.porteeLame[y * vue.W + x] & PL_BRAS) !== 0) continue;', ') continue;', causes],
  ['E21', 'le bouton gris conseille toujours le bras d\'une Morsure (X15)', HU, 'texteRefus(commande, raison, seuilPoussee, raison !== RAISONS.horsTerritoire || brasDeMorsure(vue), null, quoi)', 'texteRefus(commande, raison, seuilPoussee, true, null, quoi)', causes],
  // (E22 refondue à la décision 194 b : la phrase, et le côté qu'elle nomme, sont à gain.js)
  ['E22', 'est et sud échangés dans « Flocon de droite… » (X17)', GA, 'Math.atan2(dy, dx) / (Math.PI / 4)', 'Math.atan2(dx, dy) / (Math.PI / 4)', ['tests/gain-194.test.mjs']],
  ['E23', 'la lumière de la Lame garde le tic d\'avant (X19)', LU, 'M.tic !== vue.tic || ', '', causes],
  // F : ce qui arrête un Appel (décision 183)
  // (190-1 : le motif de F1 suit le code ; forme d'avant : « ? tic - l.t0 >= ARRET_SUCRE : »)
  ['F1', 'la cause se dit dès que le bras marque le pas', AR, 'const arrete = S.cause === \'sucre\' || (S.cause === \'dabord\' && S.place) ? tic - l.t0 >= (servie > 0 && d.cause !== \'sucre\' ? ARRET_SERVIE : ARRET_SUCRE) : sans >= ARRET_DEBUT || tic - l.t0 >= ARRET_DEBUT;', 'const arrete = true;', arret],
  // (décision 187 a : le pouls ne tient plus qu'entre deux causes du même remède, d'où d'autres motifs pour F2, F4, F7, F8, F9, F27 et H5)
  ['F2', 'une cause part avant son pouls', AR, '(d.cause !== null && tic - d.t0 < ARRET_TENUE) || ', '', cede],
  ['F3', 'une plaie qui se ferme dans la seconde s\'annonce', AR, '    if (cause === \'plaie\' && d.cause !== \'plaie\' && S.fin > 0 && S.fin - tic < ARRET_TENUE) cause = null;\n', '', arret],
  ['F4', 'une plaie ne se dit que si toutes les cellules devant sont fermées', AR, 'if (S.bute) {', 'if (S.bute && libres === 0) {', arret],
  // (lot T2b-13, décision 233 a : F5 et F11 suivent le code ; formes d'avant : « if (libres === 0 && barrees > 0) » et « tic - mort[i] < ARRET_USURE && »)
  ['F5', 'une rivale barre dès qu\'elle touche la tête', AR, 'const ferme = libres === 0 && barrees > 0;', 'const ferme = barrees > 0;', arret],
  ['F6', 'un coin tenu par Azur laisse passer en diagonale', AR, 'coin = v < 4 ? 0 : rivale(a) ? a : rivale(b) ? b : 0;', 'coin = 0;', arret],
  ['F7', 'un bras coupé cherche une autre raison', AR, 'const coupe = detache < tete;', 'const coupe = false;', arret],
  ['F8', 'la rivale passe avant la plaie', AR, 'if (S.bute) {', 'if (S.bute && barrees === 0) {', arret],
  ['F9', 'un Appel dans un enclos attend du sucre', AR, '    if (!coupe && tete >= INATTEIGNABLE) { S.cause = \'mur\'; S.ferme = true; return; }\n', '', arret],
  ['F10', 'une cellule morte loin de toute rivale s\'est usée contre elle', AR, 'let org = 0, n = 0;', 'let org = 2, n = 0;', arret],
  ['F11', 'une usure d\'il y a plus de dix secondes compte encore', AR, 'tic - mort[i] < (S.ferme ? ARRET_PAS : ARRET_USURE) && ', '', arret],
  ['F12', 'une seule cellule grise, et le bras s\'use contre un reste', AR, 'n += estReste(vue, j) ? 1 : -1;', 'n += estReste(vue, j) ? 1 : 0;', arret],
  ['F13', 'arrivé, l\'Appel dit encore ce qui l\'arrête', AR, 'if (tete === 0 || tete === Infinity) return;', 'if (tete === Infinity) return;', arret],
  ['F14', 'une cellule morte au contact de l\'autre côté du corps use ce bras', AR, ' && D[i] <= tete + PRES_TETE', '', arret],
  ['F15', 'deux rivales barrent : la première est nommée', AR, 'if (voisines[o] > voisines[S.org]) S.org = o;', 'if (S.org === 0 && voisines[o] > 0) S.org = o;', arret],
  ['F16', 'Relier dit une cause qu\'il ne suit pas', AR, ' || (o !== PRENDRE && o !== EXPLORER && o !== TYPES_EPINGLE.route)', '', arret],
  ['F17', 'le jalon suivant d\'une Route garde la cause du premier', AR, ' || l.x !== x || l.y !== y', '', arret],
  ['F18', 'le mot de service reste à côté de la cause', RE, 'if (t && !o.mots) epingle(\'service\'', 'if (t) epingle(\'service\'', arret],
  ['F19', 'le carnet répète chaque cause du même Appel', RE, '    if (ditsArret.has(arret.numero)) return;\n', '', arret],
  ['F20', 'pendant une question, la cause répète le numéro', RE, '(question ? o.motsNus : o.mots)', '(o.mots)', arret],
  ['F21', 'la cause se pose sur la flèche du cœur en marche', RE, 'genre === \'reste\' || propre ? 1 : 2', 'genre === \'reste\' ? 1 : 2', captures],
  ['F22', 'la feuille ne dit pas quoi faire', HU, 'if (cause !== undefined) base.pourquoi', 'if (false) base.pourquoi', arret],
  ['F23', 'la page ne donne pas la cause à la feuille', PR, 'arrets: ressenti.modele.arrets, ', '', arret],
  ['F24', 'le temps d\'une plaie compte depuis le début de la partie', TR, '` ${temps(fin - tic)}`', '` ${temps(fin)}`', arret],
  ['F25', '« Mords-la » d\'un reste, qui est « le »', TR, 'arret.cause === \'usure\' && arret.reste ? ', 'false ? ', arret],
  ['F26', 'une Route attend « il »', TR, '${route ? \'elle\' : \'il\'} attend du sucre', 'il attend du sucre', arret],
  ['F27', 'le mot suit le dernier tic, pas la cause la plus fréquente', AR, "(cause !== null && cause !== 'coupe' && !frequente(l, tic, cause, d.cause === null))", 'false', [...arret, ...cede]],
  ['F28', 'le bras n\'est arrêté que si le compteur de la règle court', AR, ' || tic - l.t0 >= ARRET_DEBUT', '', arret],
  ['F29', 'une cellule tenue de plus n\'est pas un progrès', AR, 'if (S.tete < l.record || tenues > l.tenues)', 'if (S.tete < l.record)', arret],
  ['F30', 'les causes d\'il y a plus de huit secondes comptent encore', AR, 'if (l.quand[k] > tic - ARRET_COMPTE) ', '', arret],
  ['F31', 'une plaie fermée garde son mot tant qu\'elle est la plus fréquente', AR, ' && !(d.cause === \'plaie\' && d.fin <= tic)', '', arret],
  ['F32', 'une plaie « l\'arrête encore 0:00 »', TR, '${fin - tic >= 10 ? ` ${temps(fin - tic)}` : \'\'}', ' ${temps(fin - tic)}', arret],
  ['F33', 'en lieu encombré, la cause se cache au lieu de chercher une rangée de plus', RE, '(genre === \'usure\' ? PLACES : PLACES - 2)', 'PLACES - 2', ['tests/captures-s2e.test.mjs']],
  // H : la règle dit elle-même qu'une plaie arrête une pointe (décision 185)
  ['H1', 'écrire la trame efface une plaie finie', CP, 'enPlaie(cicatrice[i + voisin[d & 7]], tic));', '(naissanceCicatrice(monde, 1, i + voisin[d & 7]) ? 0 : 1));', plaie],
  ['H2', 'une cellule qui n\'est pas une pointe bute aussi', CP, '(front[i] === 1 ? 1 : 0) & (d < 8 ? 1 : 0)', '(d < 8 ? 1 : 0)', plaie],
  ['H3', 'une plaie finie arrête encore une pointe', CP, ' & (reste <= COUPE.lectureCicatrice ? 1 : 0); }', '; }', plaie],
  ['H4', 'le bit attend que la coupe soit ouverte', TA, 'monde.cicatrice !== undefined) { plaiesVisees', 'monde.cicatrice !== undefined && notionOuverte(monde, \'coupe\')) { plaiesVisees', plaie],   // (motif refondu, décision 211-5)
  ['H5', 'le temps d\'une plaie vient du premier cercle, pas du plus proche', 'src/interface/plaies.js', 'if (d < pres || (d === pres && T[b + 3] > fin)) {', 'if (pres === Infinity) {', arret],   // (motif refondu, décision 260 d)
  ['H6', 'une plaie sans cercle au champ 28 ne se dit pas', AR, '&& S.fin > 0 && S.fin', '&& S.fin', arret],
  // K : un mot cède dès qu'il se trompe de remède (décision 187). K1 à K7 : les mutations M1 à M5, M7 et M13 de la seconde contre-épreuve, qui survivaient
  ['K1', 'de deux plaies sous deux pointes de la tête, la dernière lue donne le temps (M1)', AR, 'S.fin = Math.max(S.fin, finPlaie(vue, x, y));', 'S.fin = finPlaie(vue, x, y);', cede],
  ['K2', 'un bout détaché aussi loin que la tête coupe le bras (M2)', AR, 'const coupe = detache < tete;', 'const coupe = detache <= tete;', cede],
  ['K3', 'le temps d\'une plaie déjà dite ne se relit plus (M3)', AR, '    if (d.cause === \'plaie\' && S.bute) d.fin = S.fin;', '    ', cede],
  ['K4', 'une cellule morte derrière la tête n\'use pas ce bras (M4)', AR, 'PRES_TETE = 10;', 'PRES_TETE = 0;', cede],
  ['K5', 'un Appel neuf garde les causes de celui dont il prend la place (M5)', AR, 'l.tenues = -1; l.g = 0; l.n = 0;', 'l.tenues = -1; l.g = 0;', cede],
  ['K6', 'le reste gris au bras d\'une Morsure d\'Azur te mord (M7)', TR, 'mordue = parElle && souche !== 0 && !reste;', 'mordue = parElle && souche !== 0;', causes],
  ['K7', 'l\'aperçu compte les cellules d\'Azur dans le noir (M13)', FA, 'if (vu[i] === 0 || avant[i] === 0', 'if (avant[i] === 0', apercu],
  ['K8', 'un mot faux part sans avoir été lu deux secondes', AR, 'tic - d.t0 < ARRET_LU || ', '', cede],
  ['K9', 'un mot d\'un autre remède que la cause vraie tient son pouls, comme avant', AR, 'tic - d.t0 < ARRET_LU || ', 'tic - d.t0 < ARRET_TENUE || ', cede],
  ['K10', 'un mot cède à une cause vraie d\'un seul tic', AR, 'tic - l.depuis < ARRET_SURE', 'false', cede],
  ['K11', 'une cause interrompue garde son compte', AR, 'if (cause !== l.vraie) {', 'if (cause !== l.vraie && cause !== d.cause) {', cede],
  ['K12', 'barré et usé ont deux remèdes', AR, 'usure: \'mordre\'', 'usure: \'contourner\'', cede],
  ['K13', 'coupé, le bras garde le temps d\'avant de sa plaie', AR, 'if (coupe && l.dit.cause !== \'plaie\')', 'if (coupe)', cede],
  ['K14', 'de deux plaies l\'une sur l\'autre, le premier cercle donne le temps', 'src/interface/plaies.js', 'd < pres || (d === pres && T[b + 3] > fin)', 'd < pres', cede],   // (motif refondu, décision 260 d)
  ['K15', 'un mot attend une seconde entière, comme la décision l\'écrivait', AR, 'ARRET_SURE = 5,', 'ARRET_SURE = 10,', cede],
  ['K16', 'le bras avance, son mot finit son pouls', AR, 'if (d.cause !== null && (remede(cause, S.place)', 'if (cause !== null && d.cause !== null && (remede(cause, S.place)', cede],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2e.mjs <copie> [--json] [--seules=P1,R4,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2e : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
