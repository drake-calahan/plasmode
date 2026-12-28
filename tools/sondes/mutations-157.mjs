// PLASMODE v2 — les mutations de la visée mesurée là où c'est dessiné (décision 157 a) et du toucher sur ce qui est déjà appelé
// (157 b), du recousage d'un toucher (157 d), de la faim dite vraie (157 e) de la Lame qui lit tout le trait (157 g), de l'Appel noté (157 h),
// des noms (157 i), des bulles (157 j), des textes (157 k), des numéros (157 l) et du second cœur (157 m ; docs/v2/s1/lot-s1-1.md), sur le modèle de mutations-155.mjs.
//
// Usage : node tools/sondes/mutations-157.mjs <copie> [--json] [--seules=V1,T2,…]
//         node tools/sondes/mutations-157.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SE = 'src/interface/selection.js', CT = 'src/interface/controle.js', CA = 'src/interface/camera.js', VE = 'src/interface/vue-ecran.js', CO = 'src/logique/coeur.js', LE = 'src/interface/lentilles.js', TX = 'src/interface/textes/eveil.js', LO = 'src/logique/coupe.js', OF = 'src/interface/offre.js';
const HU = 'src/interface/hud.js', noter = ['tests/ordres-155.test.mjs', 'tests/controle.test.mjs'];
const T1 = 'src/interface/textes/acte1.js', TR = 'src/interface/textes/ressenti.js', RS = 'src/interface/ressenti.js', RE = 'src/interface/rencontres.js';
const boutons = ['tests/boutons-157.test.mjs'], bulles = ['tests/rencontres-u1.test.mjs'], textes = ['tests/textes-157.test.mjs'], second = ['tests/second-coeur-157.test.mjs'];
const viser = ['tests/viser-dessin-157.test.mjs'], ordres = ['tests/ordres-155.test.mjs', 'tests/viser-dessin-157.test.mjs'], recoudre = ['tests/recoudre-157.test.mjs', 'tests/bras-ecran-257.test.mjs'], faim = ['tests/coeur-155.test.mjs', 'tests/lentilles.test.mjs'], lame = ['tests/coupe-etrangere.test.mjs'], lameEcran = ['tests/lame-155.test.mjs', 'tests/coupe-etrangere.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['V1', 'l\'écart se mesure dans la maille (forme d\'avant)', SE, 'if (vise !== null && vise.versAffiche !== null)', 'if (false)', viser],
  ['V2', 'la tête de l\'épingle n\'est pas grossie dans la loupe', SE, 'vise !== null && vise.echelle > 0 ? echelle / vise.echelle : 1', '1', viser],
  ['V3', 'le cercle dessiné d\'un flocon n\'attire que par l\'aimant', SE, 'if (dessine !== null && (tenir || !corpsTient(vue, gisementDe(vue, dessine.y * W + dessine.x)))) return dessine;', '', viser],
  ['V4', 'le toucher simple ne passe pas le point affiché', CT, 'const w = pointVise(camera, sx, sy), tout = choisir(vue, w, camera.echelle, aimant());\n    // (153 e)', 'const w = versMonde(camera, sx, sy), tout = choisir(vue, w, camera.echelle, aimant());\n    // (153 e)', viser],
  ['T1', 'toucher un flocon déjà appelé pose un second Appel', CT, "if (!c || c.typeAppel !== 'gisement') return effet(() => appel(c), c);", 'return effet(() => appel(c), c);', viser],   // (motif refondu, décision 211 a : lireRien)
  ['T2', 'un Appel qui part déjà est doublé sans un mot', CT, 'if (a !== null) return effet(() => ouvrirAttendue(a));', '{ }', viser],   // (motif refondu, décision 211 a : lireRien)
  ['T3', 'une Morsure plantée sur le flocon compte pour un Appel', CT, '!APPELS_FLOCON.includes(E[b + EP_TYPE]) || ', '', viser],
  ['T4', 'une feuille ouverte, toucher une autre épingle ne fait que fermer', CT, 'if (c.numero !== numero) (lireDispute(sx, sy, w, { candidats }, null) ?? effet(() => ouvrirFeuille(c, [c]))).faire(); else direFermeture(sx, sy, mot, false); return;', 'return;', ordres],
  ['T5', 'toucher l\'épingle de la feuille ouverte la rouvre', CT, 'if (c.numero !== numero) (lireDispute(sx, sy, w, { candidats }, null) ?? effet(() => ouvrirFeuille(c, [c]))).faire(); else direFermeture(sx, sy, mot, false); return;', 'ouvrirFeuille(c, [c]); return;', ordres],
  ['R1', 'l\'Appel qui recoud va sous le doigt, pas sur le bord qui fait face', VE, 'if (libre === 1) return origine.get(c) ?? c; continue;', 'if (libre === 1) return i; continue;', recoudre],
  ['R2', 'toucher deux fois la part détachée pose deux Appels', CT, '(u, v) => bordARecoudre(vue, v * W + u) >= 0', '() => false', recoudre],
  ['R3', 'le trou étroit entre deux bras n\'attire pas le toucher', CT, 'return t === null || Math.hypot', 'return true || Math.hypot', recoudre],   // (motif refondu, T2b-20)
  ['R4', 'toucher une part détachée ouvre la feuille de sa structure', CT, '(vue.delieN >= 1 && bordARecoudre(vue, sel.cellule) >= 0 || passageVersPart', '(false || passageVersPart', recoudre],
  ['F1', 'une marche se date alors que le cœur est à sa cible', CO, '&& cibleMigration(monde, org, monde.corps[c], c) !== c;', ';', faim],
  ['F2', 'l\'alerte se dit sur un corps qui gagne', VE, '? FAIM_MUETTE : -1) : null;', '? -1 : -1) : null;', faim],
  ['F3', 'le cœur qui va partir est dit en marche, sans délai', VE, 'T[b + EC_ETAT] >= 3 && C[c + CO_CIBLE_X] >= 0 ? 0', 'T[b + EC_ETAT] >= 3 ? 0', faim],
  ['F4', 'la feuille dit « Cœur affamé » sur un corps qui gagne', TX, 'faim >= 3 && aFaim(t, surplus) ? ETIQUETTES', 'faim >= 3 ? ETIQUETTES', faim],
  ['F5', 'la flèche ne nomme plus où va le cœur', LE, ': n > 0 ? (affame ? TEXTE_FAIM_VERS : TEXTE_PART_VERS) : affame ? TEXTE_FAIM : TEXTE_CHERCHE;', ': affame ? TEXTE_FAIM : TEXTE_CHERCHE;', faim],
  ['L1', 'la commande ne lit que le premier bout du trait', LO, 's <= n; s += pas) {', 's <= 0; s += pas) {', lame],
  ['L2', 'l\'écran ne lit que le premier bout du trait', OF, 'for (let s = 0; s <= n; s++) {', 'for (let s = 0; s <= 0; s++) {', lameEcran],
  ['L3', 'la règle du trait entier vaut aussi dans un lieu d\'avant la pousse choisie', LO, '=> o === 1 && monde.etatJ2.lieu.pousseChoisie === 1;', '=> true;', lame],
  ['L4', 'un bout du trait posé sur un mur ne compte plus (première forme de 157 g : la brèche d\'Azur ne se coupe plus)', LO, '((bout || !monde.mur[i]) && boutPres', '(!monde.mur[i] && boutPres', lame],
  ['L5', 'le dernier bout, déjà lu au demi-pas d\'avant, est sauté', LO, 'if (i === avant && !bout) continue;', 'if (i === avant) continue;', lame],
  ['L6', 'un mur au milieu du trait compte pour une case à portée', LO, '((bout || !monde.mur[i]) && boutPres', '(boutPres', lame],
  ['L7', 'l\'écran refuse un trait dont un bout est sur un mur', OF, '(bout ? PL_BOUT : PL_TRAIT)', 'PL_TRAIT', lameEcran],
  ['L8', 'l\'écran permet un trait par un mur en son milieu', OF, '(bout ? PL_BOUT : PL_TRAIT)', 'PL_BOUT', lameEcran],
  ['H1', 'la question propose l\'épingle déjà levée', HU, 'if (numero === VIDE || levee(attendus, E[b + EP_X], E[b + EP_Y], numero)) continue;', 'if (numero === VIDE) continue;', noter],
  ['H2', 'toucher l\'épingle levée répond à la question et perd l\'Appel', CT, 'if (c && c.genre === \'epingle\' && enPartance(c.numero)) { question = q; dire(\'questionDabord\'); return; }', '', noter],
  ['H3', 'l\'Appel noté ne part jamais', CT, 'if (libres() > 0) poster(c);\n      else if', 'if', noter],
  ['H4', 'le même jeton est promis à deux Appels', CT, 'let n = rendus + leveesDues.length - appelsDus.length - (morsureDue !== null ? 1 : 0);', 'let n = rendus + leveesDues.length;', noter],   // (motif refondu, T2b-11 : une épingle levée avant d'être posée rend aussi son jeton)
  ['H5', 'l\'épingle levée ne compte pas pour un jeton qui revient', CT, 'for (const a of attendus) if (a.genre === \'lever\') n++;', '', noter],
  ['H6', 'l\'Appel noté s\'abandonne sans un mot', CT, 'dire(\'appelAbandonne\');', ';', noter],
  ['H7', 'la feuille d\'une épingle levée ne se ferme plus (décision 160 c)', CT, 'pour se fermer\n        feuille = null;', 'pour se fermer', noter],
  ['H8', 'la ligne d\'état ne dit pas l\'Appel noté', CT, ': appelsDus.length > 0 ? { cle: \'appelDu\' } : envoye', ': envoye', noter],   // (motif refondu, T2b-20)
  ['H9', '[Lever] deux fois sur la même épingle', CT, 'feuille.genre !== \'epingle\' || enLevee(feuille.numero)) return false;', 'feuille.genre !== \'epingle\') return false;', noter],
  ['H10', 'une Morsure demandée après [Lever] ouvre la question', CT, 'if (aRevenir() > 0) { feuille = null;', 'if (false) { feuille = null;', noter],
  ['B1', 'la puce d\'une rivale, de ses formes et de ses épingles est vide', HU, 'p.org > JOUEUR ? puceAutrui(vue, p) : \'\'', '\'\'', boutons],
  ['B2', 'le bouton qui pose un Appel ici n\'a plus de nom', T1, 'appel: \'Appel ici\',', '', boutons],
  ['B3', 'un bouton refusé garde le style d\'un bouton permis', HU, '.hud .action[data-inactif="1"] {', '.hud .action[data-inactif="x"] {', boutons],
  ['B4', 'la cause d\'un bouton grisé ne dit plus lequel', HU, 'causeBouton(texteBouton(nom), texteRefus(commande, raison, seuilPoussee, raison !== RAISONS.horsTerritoire || brasDeMorsure(vue), null, detailRefus(vue, { raison, detail })))', 'texteRefus(commande, raison, seuilPoussee, true)', boutons],
  ['B5', 'sans contact, la feuille d\'Azur n\'explique pas la Morsure', T1, 'contact === undefined ? []', 'contact == null ? []', boutons],
  ['P1', 'la bulle s\'use pendant la pause', RE, 'if (pause && efface < 0) depuis +=', 'if (false) depuis +=', bulles],
  ['P2', 'la bulle échue disparaît d\'un coup', RE, '{ efface = temps; version++; }', '{ return true; }', bulles],
  ['P3', '« Cœur repu » se pose sur une épingle qui refuse la Poussée', RE, ' || refusPoussee(vue, n, seuilPoussee) !== 0 ||', ' ||', bulles],   // (190 d : une épingle arrêtée aussi est écartée ; forme d'avant : « !== 0) continue; »)
  ['P4', '« Cœur repu » reste quand la Poussée n\'est plus permise', RE, 'if (p >= 0) { tient(K.repu);', 'tient(K.repu); if (p >= 0) {', bulles],   // (refait à T2b-14 : une seule règle pour toutes les bulles)
  ['K1', 'un flocon épuisé n\'a plus de mot', LE, '? FLOCON_VIDE : null;', '? null : null;', textes],
  ['K2', 'le décompte d\'une Morsure ne dit plus de qui', 'src/interface/annonces.js', 'epingleDans(l.genre, souche, l.decompte, l.cible)', 'epingleDans(l.genre, 0, l.decompte, l.cible)', textes],   // (le mot vient d'annonces.js, décision 164 d ; avant, lentilles.js)
  ['K3', 'une Lame mal placée se range sans un mot', CT, 'lame = (malPlacee(raison) || raison === RAISONS.coeur) && arme === null;', 'lame = false;', textes],
  ['K4', 'la condition du Détour se lit comme un état', T1, 'Coupé ? Relie-le en 1:30.', 'Coupé : relie-le en 1:30.', textes],
  ['K5', 'le service se compte sans unité', TR, '`${k} cellule${k > 1 ? \'s\' : \'\'} sur ${n}`', '`${k} sur ${n}`', textes],
  ['N1', 'les épingles qui attendent n\'ont pas de numéro sur la carte', RS, 'const rangs = n > 1 && L.some(', 'const rangs = false && L.some(', textes],
  ['N2', 'une épingle mise d\'abord se dit en attente', RS, 'const garde = dabord ? (prend', 'const garde = dabord && servie ? (prend', textes],
  ['N3', 'la feuille nomme la première servie, pas celle qui passe d\'abord', HU, 'for (const c of [OR_DABORD, OR_SERVIE])', 'for (const c of [OR_SERVIE])', textes],
  ['S1', 'le second cœur naît sans un mot', RS, 'texte: SECOND_NE, grave', 'texte: \'\', grave', second],
  ['S2', 'le second cœur se fond sans un mot', RS, 'texte: SECOND_FONDU, grave', 'texte: \'\', grave', second],
  ['S3', 'le second cœur disparaît sans un mot', RS, 'texte: SECOND_PERDU, grave', 'texte: \'\', grave', second],
  ['S4', 'le second cœur repu parle pour le premier', VE, ' && (vue.coeurs[r * CO_LARGEUR + CO_REPU] & REPU_PROVISOIRE) === 0;', ';', second],
  ['S5', 'le second cœur affamé parle pour le premier', VE, ' || (C[c + CO_REPU] & REPU_PROVISOIRE) !== 0 || ordreDuCoeur', ' || ordreDuCoeur', second],
  ['S6', 'le second cœur ne porte pas son nom', RS, 'L.push({ x: C[b + CO_X], y: C[b + CO_Y], texte: SECOND_COEUR, court: null }); continue;', 'continue;', second],
  ['S10', 'le carnet dit « Cœur repu » pour le second cœur', 'src/interface/carnet.js', '&& !duSecondCoeur(vue, V[b + EV_TYPE], V[b + EV_A1]) && a.si(', '&& a.si(', second],
  ['S7', 'le passage vers la part traverse les murs et les rivales', VE, 'if (P[j] !== 0) continue;\n      marques[j] = g; avant.set(j, c);', 'marques[j] = g; avant.set(j, c);', second],
  ['S8', 'toucher la part du second cœur ne la recoud pas', CT, ' || passageVersPart(vue, sel.cellule) !== null)', ')', second],
  ['S9', 'l\'Appel tiré sur la part du second cœur est refusé', CT, 'return q === null ? c : { x: q.x, y: q.y, typeAppel: \'etendue\' };', 'return c;', second],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-157.mjs <copie> [--json] [--seules=V1,T2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-157 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
