// PLASMODE v2 — les mutations de la tâche S1-2e, « les causes » (décision 172 c, cahier du J3, § 0.54 ; docs/v2/s1/lot-s1-2e.md), sur le modèle de
// mutations-s2c2.mjs ; D : les mots de la décision 181. Relevé : docs/v2/s1/releves/s2e-mutations.jsonl.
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

const FA = 'src/jeu/fantome.js', CO = 'src/logique/coeur.js', CP = 'src/logique/coupe.js', TA = 'src/logique/trame.js', HU = 'src/interface/hud.js', RE = 'src/interface/ressenti.js', LE = 'src/interface/lentilles.js';
const LU = 'src/interface/lumiere-lame.js', OF = 'src/interface/offre.js', BA = 'src/interface/barre.js', CT = 'src/interface/controle.js', J2 = 'src/interface/ecran-j2.js', VE = 'src/interface/vue-ecran.js';
const EV = 'src/interface/textes/eveil.js', TR = 'src/interface/textes/ressenti.js', OR = 'src/interface/textes/ordres.js';
const apercu = ['tests/apercu-172.test.mjs'], lame = ['tests/lame-172.test.mjs'], usures = ['tests/usures-172.test.mjs'], gain = ['tests/gain-172.test.mjs'], coeur = ['tests/coeur-172.test.mjs'], mots = ['tests/mots-181.test.mjs'], captures = ['tests/captures-s2e.test.mjs'];
const large = ['tests/lentilles.test.mjs', 'tests/etiquettes-163.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // P : la prévision ne compte que ce que l'acte change (point 1)
  ['P1', 'l\'aperçu ne joue plus le pouls sans l\'acte', FA, 'F.finTemoin = c === null ? 0 : F.suite && mordDeja(o1) ? FANTOME.prise : tics;', 'F.finTemoin = 0;', apercu],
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
  ['L3', 'la zone s\'éclaire sans Appel libre', LU, ' || vue.jetons[JE_LIBRES] <= 0', '', lame],
  ['L4', 'l\'écran arme la Lame et n\'éclaire rien', J2, 'if (etat !== null && etat !== undefined && etat.lame === true) tracerLumiereLame(ctx, vue, camera, d.e);', '', lame],
  ['L5', 'la zone oublie le bras d\'une Morsure', CP, 'couloir[i] !== 0 ? chez | PL_BRAS : ', '', lame],
  ['L6', 'un trait qui passe sur un mur est promis', CP, 'sortie[i] = mur[i] ? PL_BOUT : chez;', 'sortie[i] = chez;', lame],
  ['L7', 'la zone s\'arrête à une cellule de ton corps', CP, 'AUTOUR = (COUPE.acceptation / 5) | 0;', 'AUTOUR = 1;', lame],
  ['L8', 'l\'écran juge le milieu d\'un trait comme un de ses bouts', OF, '(bout ? PL_BOUT : PL_TRAIT)', 'PL_BOUT', lame],
  ['L9', 'le long d\'une Morsure trop jeune, « Trop loin » sans plus', OF, 'return pasEncorePrise(vue, c) || RAISONS.horsTerritoire;', 'return RAISONS.horsTerritoire;', lame],
  ['L10', 'ses secondes montent au lieu de descendre', OF, '(POULS - vue.tic % POULS - 1 || POULS) / 10', '(vue.tic % POULS + 1) / 10', lame],
  ['L11', '« ou le long du bras d\'une Morsure » se dit toujours', TR, 'raison === R.horsTerritoire && !bras ? TROP_LOIN_DU_CORPS', 'raison === R.horsTerritoire && false ? TROP_LOIN_DU_CORPS', lame],
  ['L12', 'la ligne de refus ne regarde pas s\'il y a un bras', HU, 'e.refus.raison !== RAISONS.horsTerritoire || brasDeMorsure(vue)', 'true', lame],
  ['L13', 'le bouton tait qu\'il n\'y a plus d\'Appel libre', BA, 'const prive = n === \'lame\' && !(libres > 0);', 'const prive = false;', lame],
  ['L14', 'la ligne d\'aide promet « 1 Appel chez une rivale »', OR, 'if (nom === \'lame\' && !(libres > 0)) return', 'if (false) return', lame],
  ['L15', 'la barre ne reçoit pas le compte des Appels libres', J2, 'vue ? vue.jetons[JE_LIBRES] : 1);', '1);', lame],
  ['L16', 'une Morsure trop jeune range la Lame', CT, ' || morsurePasPrise(raison)', '', lame],
  // U : à qui est ce qui s'use (point 3)
  ['U1', 'les cellules d\'en face ne se comptent plus', RE, 'leurs: haut - fait - miennes', 'leurs: 0', usures],
  ['U2', 'un reste gris passe pour Azur', RE, 'if (!estReste(vue, j)) face.vif = true;', 'face.vif = true;', usures],
  ['U3', 'ta Morsure mord tes cellules', RE, 'parElle = parElle || presDe(siennesPosees, x, y);', 'parElle = parElle || presDe(miennesPosees, x, y);', usures],
  ['U4', 'ce qui use Azur ne se dit pas « contre toi »', RE, 'contreMoi: face.moi', 'contreMoi: false', usures],
  ['U5', 'une épingle « s\'use dans 0:00 »', TR, '${tics >= 10 ? ` dans ${duree(tics)}` : \'\'}', ' dans ${duree(tics)}', usures],
  ['U6', 'une Route qui s\'use se dit « Ton Appel »', RE, 'const use = sUse ? suse(O[b + OR_RESTE], E[e + EP_TYPE]) : null', 'const use = sUse ? suse(O[b + OR_RESTE]) : null', usures],
  ['U7', 'à l\'étroit, le combat n\'a pas de mot plus court', RE, 'court: combat(dit, true), soi', 'court: combat(dit), soi', usures],
  ['U8', 'sous la lentille Solidité, une cellule d\'Azur est à toi', LE, 'tombeDans(nb[k], vue.proprio[i] === JOUEUR)', 'tombeDans(nb[k])', usures],
  ['U9', 'deux rivales à la fois : la dernière lue est accusée seule', RE, '      face.org = face.org === 0 || face.org === o ? o : -1;\n', '      face.org = o;\n', usures],
  ['U10', 'les cellules d\'Azur se disent mordues par toi sans Morsure', RE, 'parToi = parToi || presDe(miennesPosees, x, y);', 'parToi = true;', usures],
  // G : un flocon vide se relie au gain (point 4)
  ['G1', 'le nombre est ce que le flocon donnait, même si le revenu a moins baissé', RE, 'Math.round(Math.min(donnait, revenu - la.revenu))', 'Math.round(donnait)', gain],
  ['G2', 'un flocon vide se dit même sans baisse du revenu', RE, 'if (s < PERTE_FLOCON) return false;', '', gain],
  ['G3', 'la ligne s\'efface au bout de deux pouls', RE, '(g.flocon ? DUREE_GAIN : DUREE_GRANDI)', 'DUREE_GRANDI', gain],
  ['G4', 'tout flocon vide est « de départ »', RE, 'modele.gain.texte = floconVideGain(numero === depart, dx, dy, s);', 'modele.gain.texte = floconVideGain(true, dx, dy, s);', gain],
  ['G5', 'le carnet se tait', RE, 'annonces.push({ cle: \'gain\', texte: ligneFloconVide(numero === depart, dx, dy, s) });', '', gain],
  ['G6', 'un corps qui grandit efface le flocon vide', RE, 'if (p === undefined || (modele.gain.texte !== \'\' && modele.gain.flocon)) return;', 'if (p === undefined) return;', gain],
  ['G7', 'des veines qui épaississent passent pour des cellules', RE, 'veines > tissu ? veinesEpaissies(s) : corpsGrandi(la.n - p.n, s)', 'corpsGrandi(la.n - p.n, s)', gain],
  ['G8', 'une hausse que ni l\'un ni l\'autre n\'explique se dit quand même', RE, ' || 2 * (veines + tissu) < s', '', gain],
  ['G9', 'une baisse qui vient du revenu est mise au compte du corps', RE, ' || 2 * s < baisse', '', gain],
  ['G10', 'l\'Économie n\'écrit pas la cause', HU, 'gain !== null && gain.texte !== \'\' ? gain.texte : null', 'null', gain],
  ['G11', 'l\'Économie ne se fait pas plus haute pour elle', HU, '  if (ec.cause) n += Math.ceil(longueur(ec.cause) * 7.4 / LIGNE_ETAT);\n', '', gain],
  ['G12', 'une partie neuve garde la cause de l\'ancienne', RE, 'modele.gain.texte = \'\'; passe = []; vides = []; ', '', gain],
  // R : les restes gris ont un nom (point 5)
  ['R1', 'un reste qui te touche perd son nom au bout de trois pouls', RE, 'const f = touche > 0 ? N + touche + (garde ? N : 0) : t - ne', 'const f = t - ne', usures],
  ['R2', 'un reste que rien ne touche garde son nom', RE, 't - ne <= DUREE_RESTE ? n : 0;', 'n;', usures],
  ['R3', 'le nom saute d\'un reste à l\'autre', RE, 'N + touche + (garde ? N : 0)', 'N + touche', usures],
  ['R4', 'le combat et le reste disent deux fois la même chose', RE, 'if (!ditReste) for (const o of m.restes ?? []) etiquette(', 'for (const o of m.restes ?? []) etiquette(', usures],
  ['R5', 'son temps se dit quand la trame ne le sait pas', RE, 'long = long < 0 || K[c] === 0 || K[c] === CONTACT_SANS_PERTE ? -1 : Math.max(long, K[c]);', 'long = Math.max(long, K[c]);', usures],
  ['R6', 'la feuille d\'une cellule grise parle d\'Azur entière', HU, 'if (feuille.x >= 0 && feuille.y >= 0 && estReste(vue, feuille.y * vue.W + feuille.x)) f.pourquoi = [phraseReste(r.souche), ...f.pourquoi];', '', usures],
  ['R7', 'l\'anneau qui montre le reste n\'est pas placé', RE, 's.restes.push({ x: p.x, y: p.y, r: Math.max(Math.round(9 * e), 1.6 * ech) });', '', captures],
  ['R8', 'il est placé, et n\'est pas tracé', RE, 'for (const o of s.restes ?? []) for (const [c, l] of', 'for (const o of []) for (const [c, l] of', captures],
  ['R9', 'une rupture contre un reste accuse Azur', RE, 'reste = souche > 0 && resteAutour(vue, a2);', 'reste = false;', captures],
  ['R10', 'une rupture contre Azur vivante accuse un reste', RE, 'if (o > JOUEUR && o <= SO_LIGNES && !estReste(vue, j)) return false; }', '}', captures],
  ['R11', 'une cellule à toi coupée du cœur passe pour un reste', VE, 'vue.proprio[i] > JOUEUR && vue.proprio[i] !== PROPRIO_MUR && vue.cellules !== undefined', 'vue.cellules !== undefined', usures],
  // C : la flèche du cœur suit son chemin (point 6)
  ['C1', 'le chemin d\'un cœur que la règle retient se publie', CO, 'return affame && irait && vraie ? n : 0;', 'return n;', coeur],
  ['C2', 'le chemin part de la cible au lieu du cœur', CO, 'distancesCorps(monde, T, id, t, c, SANS_BORNE);\n  let n = 0;', 'distancesCorps(monde, T, id, c, t, SANS_BORNE);\n  let n = 0;', coeur],
  ['C3', 'les pas se rangent l\'un sur l\'autre', TA, '<< (3 * (k % PAS_PAR_ENTIER)); }', '<< (2 * (k % PAS_PAR_ENTIER)); }', coeur],
  ['C4', 'la flèche est un trait droit', LE, 'for (let k = 1; k <= n; k++) ctx.lineTo(X[k], Y[k]); ctx.stroke();', 'ctx.lineTo(f.x1, f.y1); ctx.stroke();', coeur],
  ['C5', 'l\'étiquette ne dit pas qu\'il a faim', EV, '\'Ton cœur a faim : il part vers ce qui te nourrit\'', '\'Ton cœur → ce qui te nourrit\'', mots],
  ['C6', 'avant son premier pas non plus', EV, '`${affame ? \'Ton cœur a faim : il\' : \'Peu de sucre arrive ici : ton cœur\'} part dans', '`Ton cœur part dans', coeur],
  ['C7', 'au téléphone, l\'étiquette longue déborde', LE, 'if (n > 0 && 3 * f.l > 2 * camera.largeurEcran) {', 'if (false) {', coeur],
  ['C8', 'une flèche d\'un pas est trop courte pour se voir', LE, 'if (n < FLECHE_MIN) {', 'if (false) {', large],
  ['C9', 'l\'étiquette sans place n\'essaie pas l\'autre côté du chemin', LE, 'for (let k = 0; k < 5; k++) {\n    f.x = x; f.y = (k & 1)', 'for (let k = 0; k < 0; k++) {\n    f.x = x; f.y = (k & 1)', large],
  // V : ce que les captures de la vraie page ont montré
  ['V1', 'au téléphone, « Ton cœur a faim » couvre le « vide » d\'un flocon', LE, '  for (let k = 0; k < s.vides.length; k++) F[n++] = s.vides[k];\n  tronquer(F, n);', '  tronquer(F, n);', captures],
  ['V2', 'une puce de structure le couvre', LE, 'if (Array.isArray(s.vides)) for (let k = 0; k < s.vides.length; k++) liste[n++] = s.vides[k];', '', captures],
  ['V3', 'au téléphone, « Tronc » couvre une cause', LE, 'liste.fortes = u1 || s.ressenti ? n : 0;', 'liste.fortes = u1 ? n : 0;', captures],
  ['V4', 'un corps qui coûte plus s\'écrit en rouge', HU, 'm.bandeau.economie.causeAlerte = gain !== null && gain.flocon === true;', 'm.bandeau.economie.causeAlerte = gain !== null;', captures],
  ['V5', '« Tronc » couvre la flèche du cœur en marche', LE, 'liste[n++] = B[k]; }', 'n += 0; }', captures],
  ['V6', 'au téléphone, la flèche du cœur couvre le nombre d\'un combat', LE, 'if (s.fleche && s.fleche.trait) { const B = boitesDuTrajet(s.fleche); for (let k = 0; k < s.fleche.pas; k++) boite(B[k].x, B[k].y, B[k].l, B[k].h); }', '', captures],
  ['V7', 'sans place libre, un mot couvre la flèche plutôt qu\'un flocon', RE, 'rang === 1 ? !surTrajet(o) : !couvre', 'rang === 1 ? true : !couvre', captures],
  // D : les trois mots de la décision 181 (a, b, c)
  ['D1', '« a faim » se dit de tout cœur en route', LE, '(affame ? TEXTE_FAIM_VERS : TEXTE_PART_VERS)', 'TEXTE_FAIM_VERS', mots],
  ['D2', 'avant son premier pas aussi', RE, 'etiquetteDepart(m, affame)', 'etiquetteDepart(m)', mots],
  ['D3', 'au téléphone aussi', LE, 'f.court = affame ? COEUR_FAIM_COURT : COEUR_PART_COURT;', 'f.court = COEUR_FAIM_COURT;', mots],
  ['D4', 'la première faim annonce un départ qui n\'a pas lieu', VE, '    if (C[c + CO_FAIM] < 2) return null;\n', '', mots],
  ['D5', 'la deuxième se tait aussi', VE, 'if (C[c + CO_FAIM] < 2) return null;', 'if (C[c + CO_FAIM] < 3) return null;', mots],
  ['D6', 'une dépense garde son signe dans l\'aperçu', EV, 'depense = t => t.k === 1 || t.k === 2;', 'depense = () => false;', mots],
  ['D7', 'une dépense qui baisse se dit « de plus »', EV, 't.x > 0 ? \'moins\' : \'plus\'', 't.x > 0 ? \'plus\' : \'moins\'', mots],
  ['D8', 'les Pertes gardent leur signe', EV, 't.k === 1 || t.k === 2', 't.k === 1', mots],
  ['D9', 'à l\'étroit, le départ n\'a pas de mot plus court', RE, 'court: affame ? null : departCourt(m)', 'court: null', mots],
  ['D10', '« effet : Entretien : »', EV, 'l.length > 0 && depense(l[0]) ? \'\' : \'effet : \'', '\'effet : \'', mots],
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
