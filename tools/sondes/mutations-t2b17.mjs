// PLASMODE v2 — les mutations du lot T2b-17, « le doigt » (décisions 240 c, 244 et 245 c du cahier du J3 ; docs/v2/s1/lot-t2b-17.md), sur le modèle de mutations-t2b10.mjs.
// D : la loupe ne s'ouvre que si les cibles proches donnent des ordres différents ; F : le panneau du revenu qui bascule, la vue qui suit ; V : un choix fait à l'arrêt, le verrou compté ; P : parer en
// traçant à travers les ciseaux, d'un bout ou de l'autre ; R : un Relier refusé montre les deux bras touchés ; A : l'appui long lit et ne presse pas ; B : ce qui s'écrit au bas du téléphone ; M : le panneau du
// revenu monté sur le disque ; C : son cœur sort de sous les boutons ; U : la bulle, la cellule que lit une feuille, les quatre coins.
// Relevé : docs/v2/s1/releves/t2b17-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b17.mjs <copie> [--json] [--seules=D1,V1…]
//         node tools/sondes/mutations-t2b17.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const SE = 'src/interface/selection.js', CT = 'src/interface/controle.js', PA = 'src/interface/parer.js', TO = 'src/interface/trace-ordres.js', AB = 'src/interface/appui-bouton.js', BA = 'src/interface/barre.js', EC = 'src/interface/ecran-j2.js',
  HU = 'src/interface/hud.js', VF = 'src/interface/vue-feuille.js', RE = 'src/interface/reperes.js', PR = 'src/jeu/principal.js', RT = 'src/interface/textes/ressenti.js', SI = 'src/interface/signes.js';
const reperes = ['tests/reperes-t31.test.mjs'], coinsVus = ['tests/trait-azur-224.test.mjs'], doigt = ['tests/doigt-240.test.mjs'], boutons = ['tests/boutons-245.test.mjs'], cibles = ['tests/scripte-ecran-j2.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // D : la loupe (240 c)
  ['D1', 'la loupe à chaque toucher qui a deux candidats', SE, "  if (c.genre !== 'epingle') return true;", '  return true;', doigt],
  ['D2', 'son cœur demande toujours', SE, "  if (c.genre === 'coeur') { const bord", "  if (c.genre === 'coeur') return true; { const bord", doigt],
  ['D3', 'son cœur ne demande jamais', SE, "  if (c.genre === 'coeur') { const bord", "  if (c.genre === 'coeur') return false; { const bord", doigt],
  ['D4', 'à côté du cœur, la puce doit être plus près que lui', SE, 'q.puce < (bord > DESSUS ? bord + HESITE : bord)', 'q.puce < bord', doigt],
  ['D5', 'le doigt sur le cœur, la puce presque aussi près fait hésiter', SE, 'q.puce < (bord > DESSUS ? bord + HESITE : bord)', 'q.puce < bord + HESITE', doigt],
  ['D6', 'deux épingles de la même case font hésiter', SE, "q === c || (q.genre === 'epingle' && q.x === c.x && q.y === c.y)", 'q === c', doigt],
  ['D7', 'une épingle d\'une autre case ne fait pas hésiter', SE, "if (q.genre === 'epingle' || (q.genre === 'epingleRivale'", "if ((q.genre === 'epingleRivale'", doigt],
  ['D8', 'à côté de la goutte, plus rien ne fait hésiter', SE, 'return autre && c.bord > DESSUS;', 'return false;', doigt],
  ['D9', 'sur la goutte, le corps fait hésiter', SE, 'return autre && c.bord > DESSUS;', 'return autre;', doigt],
  ['D10', 'l\'épingle d\'une rivale ne fait pas hésiter', SE, "(q.genre === 'epingleRivale' && q.distance - RAYON_EPINGLE < c.bord + HESITE) || ", '', doigt],
  ['D11', 'son cœur contre l\'épingle ne fait pas hésiter', SE, " || (q.genre === 'coeur' && q.distance - RAYON_COEUR_GONFLE * echelle < c.bord + HESITE)", '', doigt],
  ['D12', 'plus de quatre choses sous le doigt : la dernière se perd, l\'épingle d\'Azur comprise', CT, 'C.length > PUCES; k--) if (C[k].genre', 'false; k--) if (C[k].genre', cibles],
  // F : les feuilles et la vue (245 c)
  ['F1', 'la case du revenu ne referme pas', CT, "feuille = feuille?.genre === 'bilan' ? null : { genre: 'bilan', puces: [] };", "feuille = { genre: 'bilan', puces: [] };", doigt],
  ['F2', 'glisser la vue ferme la feuille sans la bouger', CT, '        feuille = null;   // (245 c) elle se ferme', '        if (feuille) { feuille = null; consommeVue = true; return true; }   // (245 c) elle se ferme', doigt],
  // V : un choix fait à l'arrêt, et le verrou (245 c)
  ['V1', 'à l\'arrêt, le choix part aussitôt', CT, 'if (vitesse === 0 && vue) {', 'if (false) {', doigt],
  ['V2', 'la reprise n\'envoie rien', CT, '    if (reglagesTenus === null) return;\n', '    return;\n', doigt],
  ['V3', 'revenir au réglage tenu l\'envoie quand même', CT, 'if (pres(vue.tableauBord[COLONNES_REGLAGE[k]], t)) {', 'if (false) {', doigt],
  ['V4', 'le refus ne compte pas les secondes', RT, 'commande === C.regler && raison === R.verrou && quoi?.detail > 0', 'false', doigt],
  ['V5', 'le panneau dit « au prochain pouls » d\'un choix qui attend la reprise', HU, 'tenus?.[p] !== undefined ? REGLAGE_TENU : enAttente(p)', 'enAttente(p)', doigt],
  ['V6', 'un choix à l\'arrêt verrouille son réglage', CT, ' && reglagesTenus?.[p] === undefined;', ';', doigt],
  ['V7', 'le verrou fini, son décompte reste', CT, 'refus.detail > 0 && refus.detail <= v.tic) refus = null;', 'false) refus = null;', doigt],
  // P : parer en traçant soi-même (240 c)
  ['P1', 'la parade part toujours du premier bout', PA, 'for (const q of [c, retourne(c)]) { const r = refusCoupe(vue, q, a.x, a.y); if (r === 0', 'for (const q of [c]) { const r = refusCoupe(vue, q, a.x, a.y); if (r === 0', doigt],
  ['P2', 'un trait qui ne passe pas aux ciseaux compte pour une parade', PA, 'const r = refusCoupe(vue, q, a.x, a.y); if (r === 0', 'const r = refusCoupe(vue, q); if (r === 0', doigt],
  ['P3', 'le trait sous le doigt se montre par l\'autre bout', CT, 'de: s.envers ? 1 - a : de, a: s.envers ? 1 - de : a', 'de, a', doigt],
  // R : un Relier refusé (240 c)
  ['R1', 'le second bras touché ne se montre pas', TO, 'else if (vise !== null && vise.refus && k.corps', 'else if (false && k.corps', doigt],
  ['R2', 'le sol touché se montre comme un bras', TO, ' && vue.proprio[vise.y * W + vise.x] === JOUEUR) poserJalon', ') poserJalon', doigt],
  // A : l'appui long sur un bouton (245 c)
  ['A1', 'l\'appui long lit, puis presse', AB, 'if (controle?.aEteLu?.(b) !== true) action();', 'action();', doigt],
  ['A2', 'la souris aussi lit', AB, "ev?.pointerType === 'touch' && !surCarte(b)", '!surCarte(b)', doigt],
  ['A3', 'une lecture tait aussi le toucher d\'après', CT, 'const lu = tenuLu && b === tenuDuDoigt; tenuDuDoigt = null; tenuLu = false; return lu;', 'return tenuLu && b === tenuDuDoigt;', doigt],
  ['A4', 'levé avant une image, l\'appui long presse', CT, 'if (b !== tenuDuDoigt) return; lireTenu(t); if', 'if (b !== tenuDuDoigt) return; if', doigt],
  ['A5', 'la case d\'un ordre ne dit que son nom', BA, 'b.lireHud = lireOrdre(c.nom, c.mot);', '', doigt],
  ['A6', 'un réglage ne dit pas ce qu\'il fait', EC, 'b.lireHud = lireReglage(cr.nom, cr.fait || cr.detail);', '', doigt],
  // B : le bas du téléphone (245 c)
  ['B1', 'un refus s\'écrit sur les boutons', HU, '  if (y >= bas || y + h <= b.y) return y;', '  return y;', boutons],
  ['B2', 'un refus s\'écrit sur la feuille', HU, '  if (pris === 2) return Math.min(b.y, P.puces.y) - h - 4;\n', '', boutons],
  ['B3', 'un refus s\'écrit sur les puces de la feuille', HU, 'return Math.min(b.y, P.puces.y) - h - 4;', 'return b.y - h - 4;', boutons],
  ['B4', 'un refus s\'écrit sur la ligne du carnet', HU, 'return pris === 0 && P.barre !== undefined', 'return P.barre !== undefined', boutons],
  ['B5', 'rien en bas, un refus couvre la carte', HU, 'bas + 2 + h <= P.barre.y ? bas + 2 : b.y - h - 4;', 'false ? bas + 2 : b.y - h - 4;', boutons],
  ['B6', 'l\'état du corps s\'écrit sous une feuille ou à côté du carnet', EC, 'refusPortrait && pris === 0 ?', 'refusPortrait ?', boutons],
  ['B7', 'la place du refus ne suit pas ce qui se lit en bas', EC, ' || refusPris !== pris || refusPuces', ' || refusPuces', boutons],   // (motif refondu, T2b-20)
  ['B8', 'le chemin tenu, l\'écran demande encore un Appel', HU, " && versSortie?.tenu !== true ? etatCorps", ' ? etatCorps', boutons],
  ['B9', 'le chemin n\'est jamais dit tenu', RE, ' o.tenu = tenu;   // sorti', '   // sorti', ['tests/boutons-245.test.mjs', 'tests/reperes-t31.test.mjs']],
  // M : le panneau du revenu, au téléphone du dédale (245 c)
  ['M1', 'il garde ses cinq lignes', HU, 'd.portrait && d.panneaux && d.places.barre !== undefined;', 'false;', boutons],
  ['M2', 'il monte aussi à l\'acte I', HU, 'd.portrait && d.panneaux && d.places.barre !== undefined;', 'd.portrait && d.places.barre !== undefined;', boutons],
  ['M3', 'il monte jusque sur les panneaux du haut', VF, 'F.h = Math.min(h, hautMonte(d));', 'F.h = h;', boutons],
  ['M4', 'la ligne du carnet se tait derrière lui', PR, "(!!etat.feuille && !(etat.feuille.genre === 'bilan' && revenuMonte(d)))", '!!etat.feuille', boutons],
  ['M5', 'la ligne du carnet monte sur lui', HU, "e.feuille && !(e.feuille.genre === 'bilan' && revenuMonte(d)) && d.places.puces.y", 'e.feuille && d.places.puces.y', boutons],
  ['M6', 'l\'Objectif reste déplié dessus', HU, " || (e.feuille?.genre === 'bilan' && revenuMonte(d));", ';', boutons],
  // C : son cœur sous un bouton flottant (245 c)
  ['C1', 'la carte ne bouge pas', VF, 'if (C !== null) sortir(C); else jugeX = NaN; return;', 'return;', boutons],
  ['C2', 'à moitié couvert, il y reste', VF, 'sous = b !== undefined && p.x > b.x - r && p.x < b.x + b.l + r && p.y > b.y - r && p.y < b.y + b.h + r;', 'sous = b !== undefined && p.x > b.x && p.x < b.x + b.l && p.y > b.y && p.y < b.y + b.h;', boutons],
  ['C3', 'la carte glisse sous le doigt', VF, '      if (doigts.size > 0) { va.t0 += t - avant; return false; }\n', '', boutons],
  ['C4', 'elle glisse pendant qu\'un ordre est armé', VF, ' || ordreEnCours(etat) || !(vue.coeurs', ' || !(vue.coeurs', boutons],
  ['C5', 'elle glisse pendant que la loupe est ouverte', VF, ' || etat.loupe || etat.ruban', ' || etat.ruban', boutons],
  ['C6', 'elle glisse derrière le panneau Pouls', VF, '  if (etat.feuille || etat.question || etat.fantome', '  if (etat.question || etat.fantome', boutons],
  ['C7', 'revenu à la même place de l\'écran, il y reste', VF, 'sortir(C); else jugeX = NaN; return;', 'sortir(C); return;', boutons],
  // U : la bulle, la cellule que lit une feuille, les quatre coins
  ['U1', 'la bulle ne garde pas la place du cœur lu', VF, 'if (T.n === 0) for (let k = 0; k < T.nc; k++) liste.push(', 'if (false) for (let k = 0; k < T.nc; k++) liste.push(', boutons],
  ['U2', 'posée sur lui, elle n\'attend pas', VF, 'const surTrait = (T, b) => { if (T.n === 0) for', 'const surTrait = (T, b) => { if (false) for', boutons],
  // et le mot sur la carte cède aux quatre coins de ce que la phrase désigne (227)
  ['U3', 'les quatre coins ne tiennent pas leur place', SI, '    if (cadre.l > 0) tenue(liste, cadre.x, cadre.y, cadre.l, cadre.h);', '', coinsVus],
  ['U4', 'la phrase partie, ils la tiennent encore', SI, '    cadre.l = 0; if (bulle', '    if (bulle', coinsVus],
  // et ce que le bandeau de l'acte II écrit sous les étages : la flèche de la sortie s'y posait, le panneau du revenu monté
  ['U5', 'le P stocké ne tient pas sa place', HU, 'liste.push(a.icones.place); if (a.stock !== null) liste.push(a.stock.place);', 'liste.push(a.icones.place);', reperes],
  ['U6', 'la page ne les dit pas à la carte', PR, ' if (mImage !== null) placesActe2(mImage.bandeau, entreeLentilles.eviterRessenti);', '', reperes],
  ['U7', 'l\'Objectif plié garde ses 136 px', HU, 'mesure = plie === true && d.portrait && V !== null && V.objectif.h > 0;', 'mesure = false;', reperes],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b17.mjs <copie> [--json] [--seules=D1,V1…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b17 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
