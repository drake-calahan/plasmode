// PLASMODE v2 — les mutations de la tâche S1-2c3 (décisions 158 d, 161 d, h et k, 163 a, 164 f, 168 e, 172 b, 173 a ; docs/v2/s1/lot-s1-2c3.md), et de S1-2h (188 a à c ; lot-s1-2h.md : O9 à O15, G14 à G16, P23 et P24), sur le
// modèle de mutations-s2c2.mjs. Relevés : docs/v2/s1/releves/s2c3-mutations.jsonl et s2h-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-s2c3.mjs <copie> [--json] [--seules=O1,R3,…]
//         node tools/sondes/mutations-s2c3.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const OD = 'src/logique/odeur.js', IN = 'src/logique/intention.js', SO = 'src/logique/sol.js', OB = 'src/logique/observateur.js', EN = 'src/jeu/enregistrement.js';
const OR = 'src/interface/ordres.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', TO = 'src/interface/trace-ordres.js', LE = 'src/interface/lentilles.js', RE = 'src/interface/ressenti.js';
const PR = 'src/interface/propositions.js', OF = 'src/interface/offre.js', RC = 'src/interface/rencontres.js', BA = 'src/interface/barre.js', SE = 'src/interface/selection.js';
const EC = 'src/interface/automates/ecran.js', automate = ['tests/automate-ecran-j2.test.mjs'];
const odeur = ['tests/odeur-s2c3.test.mjs'], ecran = ['tests/ecran-s2c3.test.mjs'], ordres = ['tests/ordres-s2c3.test.mjs'], gestes = ['tests/gestes-s2c3.test.mjs'], affichage = ['tests/affichage-s2c3.test.mjs'], propose = ['tests/propositions-s2c3.test.mjs'];
const odeur2 = ['tests/odeur-s2h.test.mjs'], gestes2 = ['tests/gestes-s2h.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // O : l'Appel posé sur une odeur suit le flocon (161 k)
  ['O1', 'un lieu sans pousseChoisie suit aussi : ses journaux ne se rejouent plus', OD, 'if (!choisitSaPousse(monde, org)) return;', '', odeur],
  ['O2', 'un flocon qu\'une autre épingle prend déjà compte', OD, ' || (pris !== null && pris(monde, org, g))', '', odeur],
  ['O3', 'tout flocon révélé attire l\'Appel, même hors de sa tache', OD, 'if ((x - lue.cx) * (x - lue.cx) + (y - lue.cy) * (y - lue.cy) > lue.rayon * lue.rayon) continue;', '', odeur],
  ['O4', 'une cible qui attend la fin d\'un verrou ne suit pas', OD, 'if (J[a].etat === VERROUILLE && J[a].x >= 0 && J[a].type === TYPE_ETENDUE && !viseUnCoeur(org, 0, a)) {', 'if (false) {', odeur],
  ['O5', 'la dernière cellule lue l\'emporte sur la plus proche', OD, 'if (d < d2) { d2 = d; mieux = i; }', 'd2 = d; mieux = i;', odeur],
  ['O6', 'la liste du tic se garde pour le suivant', OD, '  T.nSuivis[0] = 0;\n', '', odeur],
  ['O7', 'l\'usure de l\'épingle ne repart pas de zéro', IN, 'org.sansProgres[r] = 0; org.meilleureDist[r] = s >= 0', 'org.meilleureDist[r] = s >= 0', odeur],
  ['O8', 'l\'épingle change de place sans un mot', RE, 'modele.parees.push({ x: a3 % W, y: (a3 - a3 % W) / W, texte, age: 0, t0: t, flocon: a2 });', '', ecran],
  // (S1-2h, 188 a) pas sous une lampe ; puis trois gardes sans essai (contre-s1-2c3, m2 : X13, X22, X23)
  ['O9', 'l\'Appel suit un flocon sous la lampe', OD, ' || sousLampe(monde, i)', '', odeur2],
  ['O10', 'une lampe annoncée ne compte pas encore', OB, 'a.genre !== 2 || a.etat === 2 || a.cx < 0', 'a.genre !== 2 || a.etat !== 1 || a.cx < 0', odeur2],
  ['O11', 'une lampe allumée ne compte plus', OB, 'a.genre !== 2 || a.etat === 2 || a.cx < 0', 'a.genre !== 2 || a.etat !== 0 || a.cx < 0', odeur2],
  ['O12', 'une lampe éteinte compte encore', OB, 'a.genre !== 2 || a.etat === 2 || a.cx < 0', 'a.genre !== 2 || a.cx < 0', odeur2],
  ['O13', 'l\'épingle est sur le flocon, le corps pousse encore vers l\'ancien point (X13)', IN, 'passer(monde, org, t);\n  recalculerAttrait(monde, org);\n  if (!serviceRelatif(monde)) return;', 'passer(monde, org, t);\n  if (!serviceRelatif(monde)) return;', odeur2],
  ['O14', 'l\'Appel suit un flocon dont l\'écran n\'a montré aucune odeur (X22)', OD, 'sansTache[g] === 1 || (pris', '(pris', odeur2],
  ['O15', 'deux cibles en attente finissent sur un même flocon (X23)', OD, 'if (J[a].x >= 0 && J[a].type === TYPE_GISEMENT && gisement[J[a].y * L + J[a].x] === g) return true;', '', odeur2],
  // R : la case [Relier] (158 d, 161 a à c, 164 f, 165)
  ['R1', 'le second bras part comme le premier', OR, 'x2: b[0], y2: b[1] })', 'x2: a[0], y2: a[1] })', ordres],
  ['R2', 'le refus ne dit pas sa cause', OR, 'texteRelierRefuse(a.refus.cause, a.cellules), { cle:', 'BULLES.relierRien, { cle:', ordres],
  ['R3', 'l\'aperçu ne montre pas le passage', OR, 'jalons: points }, chemin: a.chemin });', 'jalons: points } });', ordres],
  ['R4', 'un premier bras mort pendant la visée reste marqué', CT, 'jalons = SANS_JALON; dire(pointsDe(arme).mots.perdu);', '', ordres],
  ['R5', '[Poussée] s\'offre à un passage plein, où elle ne pousse rien', OF, 'if (relierPlein(vue, b)) return REFUS_ECRAN.plein;   // (165)', '//', ordres],
  ['R6', 'la chute d\'un Relier ne dit pas sa cause', RE, 'annonces.push({ cle: \'relierTombe\', texte: texteChuteRelier(a2) });', '', ordres],
  ['R7', '« Passage ouvert » se dit encore trois fois', RE, 'annonces.push({ cle: \'relie\', texte: `${PASSAGE_OUVERT}.` });', 'annonces.push({ cle: \'relie\', texte: `${PASSAGE_OUVERT}.` }); modele.parees.push({ x: a3 % W, y: (a3 - a3 % W) / W, texte: PASSAGE_OUVERT, age: 0, t0: t });', ordres],
  ['R8', 'le refus de la commande perd sa cause', CT, 'if (commande !== COMMANDES.appeler) return null;\n    if (raison === RAISONS.ordreInvalide && a3 >= 16)', 'if (commande !== COMMANDES.appeler) return null;\n    if (false)', ordres],
  ['R9', 'un bras se vise à 3 px de sa ligne, pas là où il est dessiné', OR, 'Math.max(aimant, (PORTEE_PEAU - 0.5) * echelle)', 'aimant', ordres],
  ['R10', 'la croix du clavier attire comme le doigt', OR, '(aimant > 0 ? Math.max(', '(aimant >= 0 ? Math.max(', ordres],
  ['R11', 'la bulle de visée passe sous l\'anneau du scalpel', LE, 'if (sortie.menaces !== undefined) cederMenaces(', 'if (false) cederMenaces(', ordres],
  ['R12', 'poussée hors de la zone, la bulle couvre le point visé', TO, 'dessous = Math.max(Math.ceil(Z.y + (Z.h + B.h) / 2 + BORD_BULLE), Math.round(o.yVise) + pas) | 0', 'dessous = Math.ceil(Z.y + (Z.h + B.h) / 2 + BORD_BULLE) | 0', ordres],
  ['R13', 'la bulle de Relier cache le passage qu\'elle nomme', TO, ' && !(depuis < py && py + pas <= haut);', ';', ordres],
  ['R14', 'le tracé d\'un ordre cache ton cœur', LE, 'tracerJalons(ctx, s.ordres, echelleToile, police, policeGrasse);', 'tracerOrdres(ctx, s.ordres, echelleToile); tracerJalons(ctx, s.ordres, echelleToile, police, policeGrasse);', ordres],
  // C : la case [Cœur] (158 b, 161 a, b, e)
  ['C1', 'aucune cellule permise ne s\'éclaire', OR, 'n += marquerAtteint(vue, C[r], marques);', 'n += 0;', ordres],
  ['C2', 'le second cœur né d\'une coupe se déplace', OR, ' || (vue.coeurs[c + CO_REPU] & REPU_PROVISOIRE) !== 0 ? -1', ' ? -1', ordres],
  ['C3', 'de deux cœurs, le dernier et non le plus proche', OR, 'if (d < dMin) { dMin = d; coeur = r; cible = i; }', 'coeur = r; cible = i;', ordres],
  ['C4', 'au clavier, Entrée rouvre la feuille du cœur sans fin', CT, '&& !attenteCible() && bouton(\'deplacerCoeur\')) return;', '&& false) return;', ordres],
  ['C5', 'sous la croix, la loupe se rouvre sans fin', CT, 'genre !== \'croix\' && loupeOuverte(', 'loupeOuverte(', ordres],
  ['C6', 'l\'aperçu ne marque pas où le cœur va', TO, 'const P = vue.apercuActe;', 'const P = null;', ordres],
  // G : les gestes directs (161 d, 172 b)
  ['G1', 'un glisser de corps à corps pose un Appel sur ta propre cellule', CT, 'if (g !== null) { if (g.r.refus !== null) refuserReponse(g.r); else partir(g.r); return; }', '', gestes],
  ['G2', 'Tenir passe avant Relier', OR, 'if (r !== null && r.refus === null) return { nom: \'relier\'', 'if (!tenir && r !== null && r.refus === null) return { nom: \'relier\'', gestes],
  ['G3', 'un doigt qui tremble sur un bras donne un ordre', OR, '|| Math.hypot(x - dx, y - dy) <= RAYON_BOUT) return null;', ') return null;', gestes],
  ['G4', 'un flocon que ton corps tient ne garde pas l\'Appel', OR, 'if (gisementDe(vue, i) >= 0 || floconDessine(vue, w.x, w.y, w) !== null) return true;', '', gestes],
  ['G5', 'près d\'Azur, l\'écran choisit seul', CT, 'if (d !== null && (m === null || (libres() <= 0 && aRevenir() <= 0))) {', 'if (false) {', gestes],
  ['G6', 'l\'aperçu d\'une Morsure glissée n\'offre pas [Appel ici]', CT, 'demanderMorsure(m, appelProche(sx, sy, m)); return;', 'demanderMorsure(m); return;', gestes],
  ['G7', 'la feuille du doute ne met pas l\'ordre du ruban d\'abord', CT, 'proche: true, dabord: m === null };', 'proche: true, dabord: false };', gestes],
  ['G8', 'sous un doigt immobile, le ruban garde l\'ordre d\'il y a un tic', CT, 'pioche === null && (vue.tic !== rTic || ', 'pioche === null && (false && vue.tic !== rTic || ', gestes],
  ['G9', 'le ruban de Relier ne dit pas sa longueur', LE, '|| e.ruban.genre === \'tenir\' || e.ruban.genre === \'relier\'))', '|| e.ruban.genre === \'tenir\'))', gestes],
  ['G10', 'un ordre du corps à corps refusé se tait', CT, 'if (g.r.refus !== null) refuserReponse(g.r); else', 'if (g.r.refus !== null) ; else', gestes],
  ['G11', 'un lieu où Relier et Tenir sont fermés change de geste', OR, 'if ((!relier && !tenir) || proprioA(', 'if (proprioA(', gestes],
  ['G12', 'un flocon déjà tenu attire le doigt posé sur un bras', OR, 'return c !== null && c.typeAppel === \'gisement\' && tenuDe(vue.gisements[gisementDe(vue, c.y * vue.W + c.x) * GI_LARGEUR + GI_TENU_RAYON]) !== 1;', 'return c !== null && c.typeAppel === \'gisement\';', gestes],
  ['G13', 'l\'étiquette du ruban couvre la goutte du second bras', LE, 's.ordres !== null && s.ordres.jalons.length > 1 ? SOMMET_JALON * s.ordres.echelle + HAUTEUR_ETIQUETTE / 2 + 5 : 28', '28', gestes],
  // (S1-2h, 188 b) le doigt sur une pierre
  ['G14', 'sur une pierre, l\'Appel se cherche depuis la pierre', CT, 'versPart(c) : { x: r.x, y: r.y });', 'versPart(c) : { x: Math.floor(w.x), y: Math.floor(w.y) });', gestes2],
  ['G15', 'sur une pierre, le doute ne se demande pas', CT, 'd = doute(w);   // (188 b)', 'd = m !== null || c !== null ? doute(w) : null;   // (188 b)', gestes2],
  ['G16', 'le ruban d\'un doute sur une pierre se dit refusé', CT, 'valide: morsure || d !== null || cibleAppel(', 'valide: morsure || cibleAppel(', gestes2],
  // A : autour des ordres (172 b 3, 173 a)
  ['A1', 'la place de la croix d\'une bulle partie laisse passer le toucher', HU, 'garde.hidden = false;', '', affichage],
  ['A2', 'l\'étiquette d\'Azur garde sa place à toutes les vues', LE, 'a.place = 0; v[0] = camera.cx;', 'v[0] = camera.cx;', affichage],
  ['A3', '« meurent » se redit sous « Elle tient ici »', HU, 'morts: tient ? [] : morts, sauves, total: tient ? 0 : Math.round', 'morts, sauves, total: Math.round', affichage],
  ['A4', 'la première Morsure n\'a pas sa bulle', RC, 'type === TYPE_MORSURE ? K.morsure : ', '', affichage],
  ['A5', 'l\'automate lâche son Appel sans lire le ruban : il relie ou il tient', EC, 'd.ordre === \'tenir\' ? [] : reprises(C, d)', '[]', automate],
  ['A6', 'une odeur sous son corps : l\'automate y vise encore', EC, '? solPres(C, d.x, d.y) ?? d : d;', '? d : d;', automate],
  ['A7', 'l\'automate se reprend au ras de son corps', EC, 'if (seule) { dm2 = d; m2 = i; }', '', automate],
  // P : les propositions de l'écran (161 h, 168 e)
  ['P1', 'une cause déjà dite se redit', PR, '(k === MORDRE ? demande === null : reste[k] <= 0)', '(k === MORDRE ? demande === null : false)', propose],
  ['P2', 'une proposition se montre pendant une visée', PR, 'if (!occupe(etat) && ctx.carte !== true) {', 'if (ctx.carte !== true) {', propose],
  ['P3', 'elle passe devant une menace datée', PR, 'else if (!danger && (!ctx.rencontre', 'else if ((!ctx.rencontre', propose],
  ['P4', 'elle s\'efface avant d\'être lue', PR, ' && !(p.bouton === null && k === montree && DUREE_PROPOSITION - reste[k] < LECTURE_MIN)', '', propose],
  ['P5', 'un bout de corps d\'une cellule vaut un Relier', PR, 'depuis = part.filter(i => loin[i] >= ECART_COUPE);', 'depuis = part;', propose],
  // (P6 refaite au lot T2b-6, décision 209 : la ligne se tait ; forme d'avant : « [Tenir] se propose là où l'on tient déjà », 'if (deja) continue;' ôté)
  ['P6', '[Tenir] se propose encore', PR, "notion: 'tenir', texte: null, cause: null }),", "notion: 'tenir', texte: 'Ce bras s\\'amincit', cause: () => ({ x: 64, y: 52 }) }),", propose],
  ['P7', '[Cœur] se propose à un cœur déjà près de son flocon', PR, 'if (pas[M[r]] > LOIN_DU_FLOCON)', 'if (pas[M[r]] > 0)', propose],
  ['P8', 'elle s\'use pendant la pause', PR, '!occupe(etat) && etat.pause !== true)', '!occupe(etat))', propose],
  ['P9', 'la case de l\'ordre ne bat pas', BA, 'n === propose ? \'1\' : \'0\'', '\'0\'', propose],
  ['P10', 'ce qui a été dit dans un lieu s\'oublie au chargement', EN, '[lieu]: vues }))', 'oublie: vues }))', propose],
  ['P11', '[Mordre] part sans contact', CT, 'null : contactPres(vue, jusquici);', 'null : { x: jusquici.x, y: jusquici.y };', propose],
  ['P12', 'fermée à la croix, elle revient', PR, 'fermer() { if (montree >= 0) { finir(montree); montree = -1;', 'fermer() { if (montree >= 0) { montree = -1;', propose],
  // (P13 refaite, lot T2b-6 : [D'abord] se tait. Forme d'avant : il se propose à qui l'a déjà donné, « if (O[o + OR_DABORD] === 1) return null; » ôté)
  ['P13', '[D\'abord] se propose à qui l\'a déjà donné, comme à tout le monde', PR, "notion: 'priorite', texte: null, cause: null }),", "notion: 'priorite', texte: 'Tes bras', cause: () => ({ x: 30, y: 60 }) }),", propose],
  ['P14', '[Route] se propose pour un détour ordinaire', PR, 'etape.longueur >= ETAPE_MIN && etape.longueur > ALLONGE * droit', 'etape.longueur > 0', propose],
  ['P15', '[Relier] se propose alors qu\'un passage est déjà posé', PR, 'E[k * EP_LARGEUR + EP_TYPE] === TYPES_EPINGLE.relier) return null;', 'false) return null;', propose],
  ['P16', '[Cœur] se propose à un cœur qui marche déjà', PR, 'pas[r] = places[r] === undefined ? -Infinity : tic;', 'pas[r] = -Infinity;', propose],
  ['P17', '[Cœur] se propose à celui dont l\'ordre vient de partir', PR, 'if (etat.arme === \'coeur\' || etat.fantome) vise = tic;', '', propose],
  ['P18', 'au portrait, la proposition ne se voit pas', HU, 'm.bulle = bulle && (d.u1 === true || d.portrait || proposition) ?', 'm.bulle = bulle && d.u1 === true ?', propose],
  ['P19', 'au portrait, sa bulle couvre le disque', HU, 'if (d.portrait && pire > 0) {', 'if (false) {', propose],
  ['P20', 'au portrait, elle n\'attend pas la première rencontre qui s\'y montre', 'src/jeu/principal.js', 'contexte.rencontre = rencontres !== null && rencontres.montree();', 'contexte.rencontre = d?.u1 === true && rencontres.montree();', propose],
  ['P21', 'la fenêtre change de taille : la bulle garde sa place d\'avant', HU, ' && o.largeur === L && o.hauteur === H, x0 = o.x', ', x0 = o.x', propose],
  ['P22', 'au portrait trapu, elle se pose plus bas que l\'écran', HU, 'couvre = y + h <= H - marge ? couvertureBulle(', 'couvre = true ? couvertureBulle(', propose],
  // (S1-2h, 188 c et e ; le motif de P24 suit la ligne muette de T2b-6) deux gardes sans essai (contre-s1-2c3, m2 : X20, X9)
  ['P23', '[Mordre] ne se propose que si le corps est près de l\'endroit demandé (X20)', 'src/interface/portee-morsure.js', 'return i >= 0 && defautPortee(', 'return i >= 0 && vue.proprio.some((p, k) => p === JOUEUR && Math.max(Math.abs(k % vue.W - demande.x), Math.abs(Math.floor(k / vue.W) - demande.y)) <= RAYON_DEMANDE + 2) && defautPortee(', gestes2],
  ['P24', '[Tenir] passe avant [Cœur] (X9)', PR, "  ligne({ id: 'coeur', ordre: 'coeur', notion: 'deplacerCoeur', cause: causeCoeur, revient: REVIENT_COEUR, calme: vue => coeursMobiles(vue).every((c, r) => c < 0 || !affame(vue, r)) }),\n  ligne({ id: 'tenir', ordre: 'tenir', notion: 'tenir', texte: null, cause: null }),\n", "  ligne({ id: 'tenir', ordre: 'tenir', notion: 'tenir', texte: null, cause: null }),\n  ligne({ id: 'coeur', ordre: 'coeur', notion: 'deplacerCoeur', cause: causeCoeur, revient: REVIENT_COEUR, calme: vue => coeursMobiles(vue).every((c, r) => c < 0 || !affame(vue, r)) }),\n", gestes2],
  // B : un panneau coupé (161, critère 2)
  ['B1', 'au portrait, l\'état Délié est coupé', HU, '(portrait ? DELIE_PORTRAIT : DELIE)(', '(DELIE)(', ecran],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2c3.mjs <copie> [--json] [--seules=O1,R3,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2c3 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
