// PLASMODE v2 — les mutations de la décision 163, lot A « Viser juste » : la rivale visée là où on la voit (A), le flocon qu'elle couvre
// (B), toucher une étiquette (C), le trait de Lame parti d'un panneau (D), « D'abord » et le prix de la Poussée (E) ;
// docs/v2/s1/lot-163a.md. Sur le modèle de mutations-162.mjs.
//
// Usage : node tools/sondes/mutations-163a.mjs <copie> [--json] [--seules=A1,C2,…]
//         node tools/sondes/mutations-163a.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const VI = 'src/interface/visee.js', ET = 'src/interface/etiquettes.js', CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', OF = 'src/interface/offre.js', J2 = 'src/interface/ecran-j2.js', LE = 'src/interface/lentilles.js', EC = 'src/interface/automates/ecran.js';
const viser = ['tests/viser-163.test.mjs'], mots = ['tests/etiquettes-163.test.mjs'], lame = ['tests/lame-dabord-163.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'la peau comptée d\'une cellule', VI, 'export const PORTEE_PEAU = 2.25;', 'export const PORTEE_PEAU = 1;', viser],
  ['A2', 'la portée débordant sur le sol nu', VI, 'export const PORTEE_PEAU = 2.25;', 'export const PORTEE_PEAU = 3.5;', viser],
  ['A3', 'une cellule à toi plus proche cède', VI, '|| dToi < dElle) return null;', ') return null;', viser],
  ['A4', 'une épingle cède', VI, "Object.freeze(['epingle', 'epingleRivale', 'coeur',", "Object.freeze(['coeur',", viser],
  ['A5', 'un flocon libre cède', VI, 'return v === null || v.flocon >= 0 ? null : v.rivale;', 'return v === null ? null : v.rivale;', viser],   // (A5, A9 : motifs refondus, décision 164 a ; avant : « if (dedans && … dNue <= dElle && (… floconSous(vue, w) >= 0)) return null; »)
  ['A6', 'une cellule voisine de la plus proche', VI, 'if (d < dNue) { dNue = d; nue = y * W + x; } } else if (p === JOUEUR) { if (d < dToi) dToi = d; } else if (d < dElle) {', 'if (d < dNue) { dNue = d; nue = y * W + x; } } else if (p === JOUEUR) { if (d < dToi) dToi = d; } else if (d <= portee) {', viser],   // (S1-2c3 : le motif commence plus haut, glisserDouteux mesure de même)
  ['A7', 'le glisser ne lit plus la visée', CT, 'const r = rivaleSous(sx, sy, w, choisir(vue, w, camera.echelle, aimant()).candidats, rivaleGlissee);', 'const r = null;', viser],
  ['A8', 'le toucher ne lit plus la visée', CT, 'const r = rivaleSous(sx, sy, w, tout.candidats), sel = sansRivale(tout)', 'const r = null, sel = sansRivale(tout)', viser],
  ['A9', 'au bord d\'un flocon, la cellule des règles et non celle qu\'on voit', VI, '=== PROPRIO_LIBRE && dNue <= dElle) {', '=== PROPRIO_LIBRE) {', viser],
  ['A10', 'le ruban d\'une Morsure écrit « Appel »', LE, "lame: TEXTE_COUPE, morsure: 'Morsure', ", 'lame: TEXTE_COUPE, ', viser],
  ['A11', 'l\'automate ouvre la feuille ailleurs qu\'où son doigt s\'est relevé', EC, 'fermer(); toucher(b);', 'fermer(); toucher(point(d.x, d.y));', viser],
  ['A12', 'au front, la feuille de ton corps perd la puce d\'Azur', CT, 'ouvrirSous(sx, sy, w, { ...sel, candidats: q.candidats }, tout);', 'ouvrirSous(sx, sy, w, { ...sel, candidats: q.candidats });', viser],   // (motif refondu, décision 211 a : lireRien ; puis T2b-24 : lireFormes)
  ['B1', 'le flocon couvert oublié', CT, 'flocon: floconCouvert(vue, w) };', 'flocon: -1 };', viser],
  ['B2', 'la cellule libre la plus loin du centre', VI, 'if (d < dMin) { dMin = d; mieux = { x, y, typeAppel', 'if (d > dMin || mieux === null) { dMin = d; mieux = { x, y, typeAppel', viser],
  ['B3', 'le bouton gris sans sa cause', HU, 'causes.push(texteRefus(COMMANDES.appeler, refusCouvert(vue, feuille.org)));', '', viser],
  ['B4', 'le bouton gris pressé se tait', CT, 'if (s.cible === null) return refuserIci(COMMANDES.appeler, refusCouvert(vue, feuille.org));', 'if (s.cible === null) return false;', viser],
  ['C1', 'les étiquettes ne prennent pas le doigt', CT, 'if (m !== null && m.c !== null && m.e !== SIGNE_DU_COEUR) return effet(() => ouvrirFeuille(m.c, [m.c]));', '', mots],   // (motif refondu, décision 211 a : lireRien)
  ['C2', 'un mot du J2 non noté', J2, 'mots.noter(genre, t, x, y, l, hauteurEtiquette, o);', '', mots],
  ['C3', 'les chiffres de Flux lus avant « vide »', ET, "const CHIFFRES = Object.freeze(['gisement', 'revenu', 'troncon']);", 'const CHIFFRES = Object.freeze([]);', mots],
  ['C4', 'le mot passe avant l\'épingle dessinée dessous', CT, "return la !== undefined && (la.genre === 'epingle' || la.genre === 'epingleRivale' || la.genre === 'coeur') ? null :", 'return', mots],
  // (S1-2c3, décision 172 b, 2) un mot sans feuille laisse le toucher passer. Formes d'avant : C5 « la carte de lecture n'est pas tenue », C6 « la carte
  // de lecture ne suit pas la vue » (tenueIci, versEcranDans de controle.js, retirés avec elle)
  ['C5', 'un mot qui n\'ouvre rien avale l\'ordre', CT, 'if (c === null) return false;\n    if (m.e === SIGNE_DU_COEUR)', 'if (c === null) return m !== null;\n    if (m.e === SIGNE_DU_COEUR)', mots],
  ['C6', 'le repos de la souris n\'ouvre plus la carte de lecture', CT, 'compte.lectures++; lecture = { x: g.x, y: g.y, doigt: false }; break;', 'break;', mots],
  ['C7', 'la puce vieillit pendant l\'arrêt', HU, 'if (pause && temps > vuA) for', 'if (false) for', mots],
  ['C8', 'l\'étiquette d\'une annonce ouvre la carte de lecture', ET, "intention: 'epingleRivale'", 'intention: null', mots],
  ['C9', 'le numéro d\'une épingle ne la nomme plus dans la question', CT, "m !== null && m.c !== null && m.c.genre === 'epingle' ? m.c : sel.candidats[0];", 'false ? m.c : sel.candidats[0];', mots],
  ['D1', 'le panneau garde le doigt, la Lame armée', J2, "attribut(hud, 'data-lame', B.lameArmee ? '1' : '0');", "attribut(hud, 'data-lame', '0');", lame],
  ['D2', 'le panneau Économie oublié', HU, ':is(.objectif, .menace, .economie, .legende,', ':is(.objectif, .menace, .legende,', lame],
  ['E1', '« D\'abord » offert sur un Appel seul', OF, 'return n + autres > 1 ? 0 : REFUS_ECRAN.seul;', 'return 0;', lame],
  ['E2', 'une Morsure compte pour un Appel', OF, '!== VIDE && attire(vue, r * EP_LARGEUR)) n++;', '!== VIDE) n++;', lame],
  // (décision 182 a : la feuille dit les cellules que le Trésor paie ; forme d'avant de E3, « s: Math.round(Math.min(POUSSEE_MAX, t)) » devenu « s: POUSSEE_MAX »)
  ['E3', 'le prix de la Poussée sans le Trésor', OF, 'Math.min(POUSSEE_CELLULES, Math.floor(C[paie + CO_TRESOR] / PRIX_CELLULE + 1e-6))', 'POUSSEE_CELLULES', lame],
  ['E4', 'le prix pris au premier cœur', OF, 'if (d < dMin) { dMin = d; paie = c; }', '', lame],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-163a.mjs <copie> [--json] [--seules=A1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-163a : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
