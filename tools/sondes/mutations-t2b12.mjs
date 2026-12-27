// PLASMODE v2 — les mutations du lot T2b-12 (décision 226 ; docs/v2/s1/lot-t2b-12.md), sur le modèle de mutations-t2b11.mjs.
// W : les attentes du Détour (226 a) ; C : le flocon riche au carnet et à la carte de fin (226 c) ; H : la hauteur de la feuille ; G : où la carte glisse ; A : le trait que l'écran annonce ; V : l'aller et le
// retour ; B : la bulle devant ce trait ; P : la page (226 b) ; T : les lignes du panneau qui se contredisaient (point 4 du lot) ; U : où va un gain que le Trésor ne prend pas (228 e). Relevé : docs/v2/s1/releves/t2b12-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b12.mjs <copie> [--json] [--seules=W1,G2,…]
//         node tools/sondes/mutations-t2b12.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const OB = 'src/logique/lieux/objectifs.js', TR = 'src/logique/trame.js', HU = 'src/interface/hud.js', CA = 'src/interface/carnet.js', CD = 'src/interface/compte-detour.js', FI = 'src/interface/textes/fins.js',
  VF = 'src/interface/vue-feuille.js', GA = 'src/interface/gain.js', TG = 'src/interface/textes/gain.js', VE = 'src/interface/vue-ecran.js', TO = 'src/interface/trace-ordres.js', EJ = 'src/interface/ecran-j2.js', JP = 'src/jeu/principal.js',
  att = ['tests/attente-detour-t2b12.test.mjs'], car = ['tests/carnet-detour-t2b12.test.mjs'], fin = ['tests/fin-detour-t2b11.test.mjs', 'tests/carnet-detour-t2b12.test.mjs'], feu = ['tests/feuille-t2b12.test.mjs'], pan = ['tests/panneau-t2b12.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // W : 226 (a) : les vingt secondes tenues
  ['W1', 'la fin de la fenêtre seule fait gagner, comme avant', OB, 'if (t0 >= 0 && tic - t0 >= o.suite) issue = 1;', '', att],
  ['W2', 'dix secondes suffisent', OB, 'tic - t0 >= o.suite)', '2 * (tic - t0) >= o.suite)', att],
  ['W3', 'ce qui était tenu avant la coupe compte', OB, 'E.depuis > debut ? E.depuis : debut;', 'E.depuis;', att],
  ['W4', 'perdu puis relié, le compte continue depuis la coupe', OB, 'return E.progres !== p || E.depuis < 0 ? t : E.depuis > debut ? E.depuis : debut;', 'return debut;', att],
  ['W5', 'vingt secondes après la première coupe gagnent aussi', OB, 'const k = o.prelevements.length - 1; if (o.suite === undefined || fenetre(o, t) !== k)', 'const k = fenetre(o, t); if (o.suite === undefined || k < 0)', att],
  ['W6', 'la donnée du lieu ne passe pas', OB, 'if (o.suite !== undefined) r.suite = o.suite; ', '', att],
  ['W7', 'l\'écran compte toujours jusqu\'à la fin du lieu', TR, 'finObjectif(lieu, monde.tic)', 'lieu.fin', att],
  ['W8', 'perdu, le compte ne revient pas à la fin du lieu', OB, 'E.progres < 750) return L.fin;', 'E.progres < 500) return L.fin;', att],
  ['W9', 'gagné, la fin annoncée avance encore', OB, 'if (E.progres === 1000) return E.depuis;', '', att],
  ['W10', 'tenu trop tard, elle dépasse celle du lieu', OB, 'return t0 >= 0 && fin < L.fin ? fin : L.fin;', 'return t0 >= 0 ? fin : L.fin;', att],
  ['W11', 'la barre se remplit en quatre-vingt-dix secondes', HU, '1 - reste / SUITE_DETOUR)', '1 - reste / 900)', att],
  ['W12', 'au téléphone, le compte ne dit pas jusqu\'à quoi', HU, 'dernier = O[OB_ETAPE] >= PRELEVEMENTS_DETOUR && O[OB_FIN] >= 0; if (dernier) reste', 'if (O[OB_ETAPE] >= PRELEVEMENTS_DETOUR && O[OB_FIN] >= 0) reste', att],
  ['W13', 'à la fin de la première fenêtre, la trame compte déjà les vingt secondes', OB, 'fenetre(o, t) !== k) return -1;', 'fenetre(o, t) < 0) return -1;', att],
  // C : 226 (c) : le flocon riche au carnet et à la carte de fin
  ['C1', 'le carnet dit « resté relié » dans tous les cas, comme avant', CA, 'ctx) => !ctx.flocon.lache)', 'ctx) => true)', car],
  ['C2', '« relié à temps » même s\'il s\'est détaché à la fin', CA, 'ctx) => ctx.flocon.lache && !ctx.flocon.perdu)', 'ctx) => ctx.flocon.lache)', car],
  ['C3', 'détaché à la fin, le carnet se tait', CA, 'ctx) => ctx.flocon.perdu)', 'ctx) => false)', car],
  ['C4', 'le carnet ne suit pas le flocon', CA, 'suivreFlocon(vue, premiere, ctx.flocon);', '', car],
  ['C5', 'reprise après la coupe, la partie dit « resté relié »', CD, 'if (premiere) S.lache = true;', '', car],
  ['C6', 'délié avant la première coupe, il passe pour lâché', CD, 'O[OB_ETAPE] < 1) return;', 'O[OB_ETAPE] < 0) return;', car],
  ['C7', 'relié de nouveau, il reste perdu', CD, 'S.perdu = p % 500 === 0; if (S.perdu)', 'if (p % 500 === 0) S.perdu = true; if (S.perdu)', car],
  ['C8', 'la carte de fin tait qu\'il s\'est détaché', FI, 'd.perdu === true ? DETOUR_PERDU : ', '', fin],
  ['C9', 'la carte de fin dit « resté relié » quand il a été relié à temps', FI, 'd.lache === true ? DETOUR_RELIE : null', 'null', fin],
  ['C10', 'une partie neuve garde le flocon de l\'autre', CD, 'compte.lache = false; compte.perdu = false; passages.clear();', 'passages.clear();', fin],
  ['C11', 'la carte de fin ne suit pas le flocon', CD, 'suivreFlocon(vue, !suite, compte);', '', fin],
  // H : 226 (b) : la hauteur de la feuille
  ['H1', 'la feuille garde sa place entière, comme avant', VF, 'n = Math.min(h, o.h), y = d.portrait', 'n = o.h, y = d.portrait', feu],
  ['H2', 'elle se resserre vers le haut : son bas monte', VF, 'y = d.portrait ? o.y : T.y + T.h - n;', 'y = o.y;', feu],
  ['H3', 'la place des puces ne la suit pas', VF, 'd.portrait ? T.puces : T.puces + F.y - T.y;', 'T.puces;', feu],
  ['H4', 'les puces ne bougent pas à l\'écran', VF, 'if (puces !== null) puces.style.top = px(d.places.puces.y);', '', feu],
  ['H5', 'la bande de l\'aperçu reste en haut', VF, 'bande.style.top = px(B.y);', '', feu],
  ['H6', 'trop longue, elle déborde au lieu de défiler', VF, 'S.maxHeight = px(monte ? hautMonte(d) : placeOuverte(d, !!m.fantome, B).h);', '', feu],
  ['H7', 'au portrait, elle passe sous la bande de l\'aperçu', VF, 'o.y = d.portrait && bande ?', 'o.y = false ?', feu],
  ['H8', 'une hauteur neuve ne demande pas l\'image qui suit', VF, 'cle = neuve; return change;', 'cle = neuve; return false;', feu],
  ['H9', 'fermée, la place entière ne revient pas', VF, 'avant(d, etat) { if (!ouverte(etat)) resserrer(d, Infinity); },', 'avant() {},', feu],
  ['H10', 'le second clic atteint ce qui était dessous', VF, 'quittee.h = h0; garder(d, t); }', 'quittee.h = h0; }', feu],
  ['H11', 'la garde ne part plus', VF, 'if (garde !== null && !garde.hidden && t >= finGarde) garde.hidden = true;', '', feu],
  ['H12', 'une ligne de moins garde aussi', VF, 'F.h < h0 - RESSERREE)', 'F.h < h0)', feu],
  ['H13', 'la même feuille plus courte garde aussi', VF, 'cle !== null && neuve !== cle && !d.portrait', 'cle !== null && !d.portrait', feu],
  ['H14', 'les boutons bougent avec le texte', HU, 'section.decision { align-self: flex-end; }', 'section.decision { align-self: flex-start; }', feu],
  // G : 226 (b) : où la carte glisse
  ['G1', 'couvert, le trait le reste', VF, 'if (libre(T, 0, 0, R, Z, 0)) return q;', 'return q;', feu],
  ['G2', 'rien ne le couvre, la carte glisse quand même', VF, 'if (libre(T, 0, 0, R, Z, 0)) return q;', '', feu],
  ['G3', 'elle glisse plus loin qu\'il ne faut', VF, 'x * x + y * y < q.dx * q.dx + q.dy * q.dy && libre', 'x * x + y * y > q.dx * q.dx + q.dy * q.dy && libre', feu],
  ['G4', 'les panneaux ne comptent pas', VF, 'for (const nom of [\'objectif\', \'economie\', \'menace\']) if (P[nom]', 'for (const nom of []) if (P[nom]', feu],
  ['G5', 'leur taille est celle de la disposition, pas la vraie', VF, 'V !== null && V[nom].h > 0 ? V[nom] : P[nom]', 'P[nom]', feu],
  ['G6', 'les puces ne comptent pas', VF, 'if (m.puces.length > 0 && !m.question) {', 'if (false) {', feu],
  ['G7', 'la bande de l\'aperçu ne compte pas', VF, 'if (m.fantome) L.push(', 'if (false) L.push(', feu],
  ['G8', 'trop grand, l\'épingle ne passe pas d\'abord', VF, 'R, Z, j)) c += 1e5;', 'R, Z, j)) c += 0;', feu],
  ['G9', 'trop grand, la fin du trait ne passe pas avant son début', VF, 'c += T.pas * (1 + (k + 1) / T.n);', 'c += T.pas;', feu],
  ['G10', 'la carte traverse l\'écran pour quelques pixels', VF, 'Math.hypot(dx, dy) * 0.15;', '0;', feu],
  ['G11', 'la carte sort du terrain', VF, 'const va = (x, y) => bornes === null || (', 'const va = (x, y) => true || (', feu],
  // A : 226 (b) : le trait que l'écran annonce
  ['A1', 'le tour de la Poussée n\'en est pas', VF, 'if (c.genre === \'apercu\') chemin(c);', 'if (false) chemin(c);', feu],
  ['A2', 'la tête de l\'épingle n\'en est pas', VF, 'cles.push([p[0] - RAYON_TETE, p[1] - SOMMET_EPINGLE], [p[0] + RAYON_TETE, p[1] - SOMMET_EPINGLE]);', ';', feu],
  ['A3', 'la Lame n\'en est pas', VF, 'else if (a?.type === \'couper\')', 'else if (a?.type === \'jamais\')', feu],
  ['A4', 'le trajet du cœur n\'en est pas', VF, 'else if (a?.type === \'deplacerCoeur\')', 'else if (a?.type === \'jamais\')', feu],
  ['A5', 'l\'ordre qui attend la réponse à une question n\'en est pas', VF, 'if (c.genre === \'esquisse\')', 'if (false)', feu],
  ['A6', 'l\'épingle en pointillés n\'en est pas', VF, 'if (c.genre === \'attendue\')', 'if (false)', feu],
  ['A7', 'le chemin d\'une autre épingle passe pour le sien', VF, 'if (c.rang === r) {', 'if (true) {', feu],
  ['A8', 'sans chemin, le trait de service ne compte pas', VF, 'if (s !== undefined) {', 'if (false) {', feu],
  ['A9', 'la feuille Traiter ne garde pas le corps qu\'elle montre', VF, 'else if (f?.genre === \'traiter\')', 'else if (f?.genre === \'jamais\')', feu],
  ['A10', 'les chemins ne disent plus leur épingle', TO, 't.rang = r;', '', feu],
  // V : 226 (b) : l'aller et le retour
  ['V1', 'l\'aller dure quatre dixièmes de seconde', VF, 'DUREE_GLISSE = 180', 'DUREE_GLISSE = 400', feu],
  ['V2', 'à basse cadence, il passe le quart de seconde', VF, ' || p + (t - avant) >= BORNE_GLISSE', '', feu],
  ['V3', 'la carte bouge sous le doigt posé', VF, 'if (doigts.size > 0) { va.t0 += t - avant; return false; }', '', feu],
  ['V4', 'un geste annulé laisse le doigt posé', VF, 'gestes.annuler = t => { doigts.clear(); return annuler(t); };', '', feu],
  ['V5', '« moins de mouvement » n\'est pas lu', VF, 'reduit() ? 0 : DUREE_GLISSE', 'DUREE_GLISSE', feu],
  ['V6', 'la carte ne revient pas', VF, 'partir(depart.cx, depart.cy);', '{}', feu],
  ['V7', 'elle revient même si le joueur l\'a bougée', VF, '{ depart = null; laissee = cle; }\n      noter(); if (laissee === cle) return; laissee = null;', '{}\n      noter(); laissee = null;', feu],
  ['V8', 'bougée par le joueur, elle glisse encore sous la même feuille', VF, 'noter(); if (laissee === cle) return; laissee = null;', 'noter(); laissee = null;', feu],
  ['V9', 'd\'une feuille à l\'autre, elle oublie d\'où elle vient', VF, 'if (A.cle !== cle) { cle = A.cle; neuf = true; }', 'if (A.cle !== cle) { cle = A.cle; neuf = true; depart = null; }', feu],
  ['V10', 'elle glisse pendant qu\'elle va à un palier', VF, 'if (camera.cible !== null) { if (depart !== null) { depart = null; laissee = cle; } noter(); return; }', '', feu],
  ['V11', 'le trait se juge en chemin, pas à l\'arrivée', VF, 'ox = va.reste ? (camera.cx - va.cx) * e : 0, oy = va.reste ? (camera.cy - va.cy) * e : 0;', 'ox = 0, oy = 0;', feu],
  ['V12', 'elle bouge encore quand le trait change à peine', VF, 'if (!neuf && p <= perdu * 1.05 + 2 * PAS_TRAIT) return;', '', feu],
  // B : 226 (b) : la bulle
  ['B1', 'elle se pose sur le trait', VF, 'else if (!cede && bulle !== null) eviterTrait(A.trait, datees);', '', feu],
  ['B2', 'faute de place, elle reste dessus', VF, '{ m.bulle = null; cede = true; }', '{}', feu],
  ['B3', 'elle ne revient pas', VF, 'if (A === null) cede = false; else if (!cede', 'if (!cede && A !== null', feu],
  ['B4', 'son temps passe pendant qu\'elle attend', JP, 'cede(rencontres.bulle()) || bulleCede.cede()', 'cede(rencontres.bulle())', feu],
  // P : 226 (b) : la page
  ['P1', 'le contrôle garde le point touché au-dessus de la feuille, comme avant', JP, 'hauteurFeuille: () => NaN', 'hauteurFeuille: () => 0', feu],
  ['P2', 'le glissement ne connaît pas les doigts', JP, 'vueFeuille.suivre(controle.gestes);', ';', feu],
  ['P3', 'l\'image ne le joue pas', JP, 'if (GLISSE) vueFeuille.image(now);', '', feu],
  ['P4', 'la hauteur neuve ne se dessine qu\'au tic suivant', JP, '!feuilleNeuve && ', '', feu],
  ['P5', 'les panneaux ne se mesurent pas sous une feuille', EJ, ' || m.feuille != null', '', feu],
  // T : point 4 : les lignes du panneau qui se contredisaient
  ['T1', '« Trésor plein » lit le compte du dernier pouls seul, comme avant', HU, 'm.bandeau.economie.jauge >= 1000 && ', '', pan],
  ['T2', '« Trésor plein » se dit à neuf dixièmes', HU, 'm.bandeau.economie.jauge >= 1000 && ', 'm.bandeau.economie.jauge >= 900 && ', pan],
  ['T3', '« Trésor plein » se dit dès le premier pouls', HU, 'vue.budget[BP_PLEIN] >= 2 && Array', 'vue.budget[BP_PLEIN] >= 1 && Array', pan],
  ['T4', '« Cœur repu » suit la trame seule, comme avant', HU, ' && C[k * CO_LARGEUR + CO_TRESOR] >= 0.9 * C[k * CO_LARGEUR + CO_PLAFOND]) repu', ') repu', pan],
  ['T5', '« Cœur repu » attend le Trésor plein', HU, 'CO_TRESOR] >= 0.9 * C[k * CO_LARGEUR + CO_PLAFOND]) repu', 'CO_TRESOR] >= C[k * CO_LARGEUR + CO_PLAFOND]) repu', pan],
  ['T6', 'la cause de la baisse ne se relit pas, comme avant', GA, 'if (dit !== null && dementie(vue, dit.cause)) retirer();', '', pan],
  ['T7', 'un flocon qui a de nouveau de quoi donner reste « vide »', GA, 'vue.gisements[b + GI_RESTE] >= VIDE_ECRIT; }', 'false; }', pan],
  ['T8', '« perdu » ne se relit pas', GA, 'c.etat > ETATS_FLOCON.perdu))', 'c.etat >= ETATS_FLOCON.perdu))', pan],
  ['T9', 'des cellules revenues sans lien laissent « perdu »', GA, '(relie[Y * W + X] === 1 || c.etat === ETATS_FLOCON.perdu)', 'relie[Y * W + X] === 1', pan],
  ['T10', 'des cellules sans lien suffisent à démentir « coupé de toi »', GA, '(relie[Y * W + X] === 1 || c.etat === ETATS_FLOCON.perdu)', 'true', pan],
  ['T11', 'recousu, le fragment reste « coupé de toi »', GA, 'return recousu; }', 'return false; }', pan],
  ['T12', 'mort, le fragment passe pour recousu', GA, 'return recousu; }', 'return true; }', pan],
  ['T13', 'la feuille garde la phrase que le panneau a retirée', GA, 'f.vu.slice(enTete)', 'f.vu', pan],
  ['T14', 'la page ne sait pas que la feuille a changé', GA, 'pourquoi: f.pourquoi }; modele.version++;', 'pourquoi: f.pourquoi };', pan],
  // U : 228 (e) : où va un gain que le Trésor ne prend pas ; une seule lecture du Trésor
  ['U1', 'sans gain, il dit aussi où il va', GA, 'if (!gagne(a) || a.frappe', 'if (a.frappe', pan],
  ['U2', 'au pouls où le scalpel frappe, il tranche quand même', GA, ' || a.frappe || b.frappe || 2 *', ' || 2 *', pan],
  ['U3', 'un second cœur prend le gain, et il dit « va au corps »', GA, ' || 2 * (a.tresors - b.tresors) >= a.net', '', pan],
  ['U4', 'le corps épaissit, et il ne le dit pas', GA, 'etat.e === E.grandit || etat.e === E.epaissit ? SENS', 'etat.e === E.grandit ? SENS', pan],
  ['U5', 'le corps garde le sucre, et il ne le dit pas', GA, 'etat.e === E.garde ? SENS_TRESOR.sucre : SENS_TRESOR.reste', 'SENS_TRESOR.reste', pan],
  ['U6', 'le tissu se compte en biomasse, comme avant', GA, 'm = TISSU_S * (a.m - b.m)', 'm = a.m - b.m', pan],
  ['U7', 'une unité de biomasse vaut 1,2 S', GA, 'TISSU_S = 1.5', 'TISSU_S = 1.2', pan],
  ['U8', 'plein se lit sans arrondi', VE, 'L.plein = L.plafond > 0 && L.t >= L.plafond;', 'L.plein = L.plafond > 0 && vue.coeurs[b + CO_TRESOR] >= L.plafond;', pan],
  ['U9', 'plein, le gain en dit encore quelque chose', GA, 'if (lu.plein || lu.plafond <= 0) return 0;', '', pan],
  ['U10', 'au téléphone, la phrase entière déborde des pastilles', TG, 'etroit && senSansJauge(sens) ? SENS_TRESOR.reste : sens', 'sens', pan],
  ['U11', 'au téléphone, où va le gain ne se dit plus', HU, 'montrer(tresorGain, ou !== null);', 'montrer(tresorGain, false);', pan],
  ['U12', 'sa ligne couvre le temps avant un Appel libre', HU, 'const ou = b.decompte === null && a2', 'const ou = a2', pan],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b12.mjs <copie> [--json] [--seules=W1,G2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b12 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
