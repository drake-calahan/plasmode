// PLASMODE v2 — les mutations de la tâche S1-2i (décision 190 du cahier du J3, § 0.72 ; docs/v2/s1/lot-s1-2i.md), sur le modèle de mutations-s2f.mjs.
// A : le mot « sucre » ; B : [D'abord] arrête ; C : le temps de l'adversaire jamais sous une bulle ; D : la Poussée vers un bras arrêté ; E : « Rompu ici » ;
// F : un refus s'efface ; G : la page « Les gestes » ; H : quatre lignes ; I : les captures de la clôture. Relevé : docs/v2/s1/releves/s2i-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-s2i.mjs <copie> [--json] [--seules=A1,D2,…]
//         node tools/sondes/mutations-s2i.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const AR = 'src/interface/arret.js', LE = 'src/interface/lentilles.js', AN = 'src/interface/annonces.js', HU = 'src/interface/hud.js', RC = 'src/interface/rencontres.js', EC = 'src/interface/ecran-j2.js', CT = 'src/interface/controle.js';
const RO = 'src/interface/route.js', RE = 'src/interface/ressenti.js', SE = 'src/interface/selection.js', PA = 'src/jeu/principal.js', TE = 'src/interface/textes/ressenti.js', A1 = 'src/interface/textes/acte1.js', A2 = 'src/interface/textes/acte2.js';
const neuf = ['tests/neuf-190.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : « il attend du sucre » attend dix secondes sans progrès (190 a)
  ['A1', 'le sucre se dit après cinq secondes, comme les autres', AR, 'ARRET_SUCRE = 100', 'ARRET_SUCRE = 50', neuf],
  ['A2', 'le compte de la règle suffit au sucre', AR, "S.cause === 'sucre' || (S.cause === 'dabord' && S.place) ? tic - l.t0 >=", "S.cause === 'sucre' || (S.cause === 'dabord' && S.place) ? sans >= ARRET_SUCRE || tic - l.t0 >=", neuf],
  ['A3', 'les autres causes attendent dix secondes aussi', AR, 'ARRET_SUCRE) : sans >= ARRET_DEBUT || tic - l.t0 >= ARRET_DEBUT;', 'ARRET_SUCRE) : tic - l.t0 >= ARRET_SUCRE;', neuf],
  ['A4', 'une partie reprise oublie le temps que la règle a compté', AR, 'l.t0 = neuve ? tic - Math.max(0, sans) : tic;', 'l.t0 = tic;', neuf],
  ['A5', 'une épingle servie dit « sucre » à dix secondes aussi', AR, "servie > 0 && d.cause !== 'sucre' ? ARRET_SERVIE", "false ? ARRET_SERVIE", neuf],
  ['A6', 'le mot écrit s\'efface dès qu\'elle est servie de nouveau', AR, "servie > 0 && d.cause !== 'sucre' ?", 'servie > 0 ?', neuf],
  ['A7', 'là où la règle ne compte pas ses pointes, elle attend comme servie', AR, "servie > 0 && d.cause !== 'sucre' ?", "servie !== 0 && d.cause !== 'sucre' ?", neuf],
  ['A8', 'servie, elle ne dit jamais « sucre »', AR, 'ARRET_SERVIE = 180', 'ARRET_SERVIE = 1800', neuf],
  // B : [D'abord] est la septième cause (190 b)
  ['B1', 'l\'épingle qui attend derrière dit « sucre »', AR, "'usure' : apres !== 0 ? 'dabord' : 'sucre'", "'usure' : 'sucre'", neuf],
  // (T2b-28, 278 b) B2, « celle qui passe d'abord le dit d'elle-même » : la logique le juge maintenant, mutations-t2b28.mjs, R7
  ['B3', 'une épingle mieux servie que celle qui passe d\'abord le dit aussi', AR, '(premiere === 0 || servie === 0 || (servie > 0 && servie < part))', 'true', neuf],
  ['B4', 'elle passe avant l\'usure', AR, "S.org !== 0 ? 'usure' : apres !== 0 ? 'dabord' : 'sucre'", "apres !== 0 ? 'dabord' : S.org !== 0 ? 'usure' : 'sucre'", neuf],
  ['B5', 'son numéro reste celui d\'avant quand une épingle est levée', AR, 'd.rang = apres >= 0 ? rangDe(vue, l.apres) : 0; if (d.rang === 0) d.cause = null;', 'if (apres < 0 || rangDe(vue, l.apres) === 0) d.cause = null;', neuf],
  ['B6', 'le remède ne dit pas de retirer [D\'abord]', TE, "dabord: 'Retire-lui [D\\'abord], ou attends qu\\'elle arrive.'", "dabord: 'Attends qu\\'elle arrive.'", neuf],
  ['B7', 'la feuille le redit deux fois', HU, "cause?.cause === 'dabord' ? null : sansService(vue, feuille.numero, fond !== undefined || mot !== null)", 'sansService(vue, feuille.numero)', neuf],
  ['B8', 'derrière [D\'abord], l\'écran annonce que l\'épingle s\'éteint', RE, 'court = attendDe(O[b + OR_DABORD]) === 0', 'court = true', neuf],
  // C : aucune bulle sur un compte à rebours de l'adversaire (190 c)
  ['C1', 'la bulle ne sait rien des étiquettes datées', HU, 'for (let k = 0; k < datees.length; k++) z.liste[ZONES_FIXES + k] = datees[k];\n  return tronquer(z.liste, ZONES_FIXES + datees.length);', 'return tronquer(z.liste, ZONES_FIXES);', neuf],
  ['C2', 'les mots des rivales manquent', LE, 'if (B[k].datee) poser(B[k]);', 'if (false) poser(B[k]);', neuf],
  ['C3', 'toute étiquette pèse, datée ou non', LE, 'if (B[k].datee) poser(B[k]);', 'poser(B[k]);', neuf],
  ['C4', 'la plaque du scalpel manque', LE, 'poser(datees.sortie[k].plaque);', '', neuf],
  ['C5', 'la page ne donne pas les places', PA, 'entreeHud.bulle === null && entreeHud.etat.refus === null && entreeHud.etat.message === null ? AUCUNE_DATEE : placesDatees(vue, camera, d.e, datees)', 'AUCUNE_DATEE', neuf],
  // D : la Poussée vers un bras arrêté (190 d). (Refondues à la décision 182 (a) et (b), lot T2b-1a : elle est refusée avant de payer, dans les mots de l'alerte. Formes d'avant de D2 et
  // D3 : la liste avec 'dabord' ; D4, « l'aperçu ne dit pas ce qui l'arrête » ; D5, « il promet « rien » d'une cause qui n'est pas une plaie » ; D6, « une plaie qui se ferme pendant la
  // Poussée se dit comme une autre » ; D7, « l'alerte n'est pas rouge » ; D8, « la bande ne prend pas sa hauteur »)
  ['D1', 'la bulle propose de pousser vers un bras arrêté', RC, ' || fermee(arrets, n)) continue;', ') continue;', neuf],
  ['D2', 'elle se tait aussi vers un bras qui attend du sucre', AR, "POUSSEE_VAINE = Object.freeze(['coupe', 'plaie', 'rivale', 'mur'])", "POUSSEE_VAINE = Object.freeze(['coupe', 'plaie', 'rivale', 'mur', 'usure', 'sucre'])", neuf],
  ['D3', '[D\'abord] vers une autre épingle arrête encore une Poussée', AR, "POUSSEE_VAINE = Object.freeze(['coupe', 'plaie', 'rivale', 'mur'])", "POUSSEE_VAINE = Object.freeze(['coupe', 'plaie', 'rivale', 'mur', 'dabord'])", neuf],
  ['D4', 'le refus oublie combien de temps la plaie l\'arrête', HU, 'detail: r.detail ?? 0, tic: vue.tic', 'detail: 0, tic: vue.tic', neuf],
  ['D5', 'il doute de ce que la règle a jugé', TE, "Elle n'y poussera rien : ${mot", "Elle n'y poussera sans doute rien : ${mot", neuf],
  ['D6', 'une plaie s\'y dit sans son temps', TE, 'fin: quoi?.detail ?? 0', 'fin: 0', neuf],
  ['D7', 'la rivale y perd son nom', TE, '${mot ? mot(quoi?.souche ?? 0)', '${mot ? mot(0)', neuf],
  ['D8', 'il ne dit pas quoi faire', TE, 'quoi?.tic ?? 0)}. ${remede}`', 'quoi?.tic ?? 0)}.`', neuf],
  ['D9', 'la page ne dit pas aux bulles ce qui arrête', PA, 'rencontres.trame(vue, temps, controle.etat(), ressenti.modele.arrets);', 'rencontres.trame(vue, temps, controle.etat());', neuf],
  // E : « Rompu ici » ne se dit que d'un morceau de cinq cellules (190 e)
  ['E1', 'toute rupture se dit', RE, 'if (morceauRompu(vue, a2) < ROMPU_MIN && !organePerdu(vue, a2)) tues.push({ c: a2, cause: a3, t }); else rompu(vue, a2, a3);', 'rompu(vue, a2, a3);', neuf],   // (motif refondu, décision 211-6)
  ['E2', 'il en faut six', RE, 'ROMPU_MIN = 5', 'ROMPU_MIN = 6', neuf],
  ['E3', 'il en faut quatre', RE, 'ROMPU_MIN = 5', 'ROMPU_MIN = 4', neuf],
  ['E4', 'deux petits morceaux se comptent ensemble', RO, 'mieux = Math.max(mieux, n - debut);', 'mieux += n - debut;', neuf],
  ['E5', 'le corps relié compte aussi', RO, 'let n = corpsRelieDans(vue, t), mieux = 0;', 't.vu.fill(0); let n = 0, mieux = 0;', neuf],
  // F : un refus s'efface (190 f)
  ['F1', 'un ordre accepté laisse le refus', CT, 'accepter(); montrerEnvoi(c);', 'montrerEnvoi(c);', neuf],   // (motif refondu, T2b-20)
  ['F2', 'un aperçu ouvert laisse le refus', CT, 'function lancer(commande, ici = null, autre = null) { oublierRefus(); fantome', 'function lancer(commande, ici = null, autre = null) { fantome', neuf],
  ['F3', 'un jalon posé laisse le refus', CT, 'jalons = [...jalons, r.jalon]; jalonRefuse = null; accepter(); return;', 'jalons = [...jalons, r.jalon]; jalonRefuse = null; return;', neuf],
  ['F4', 'l\'Appel qui attend un jeton laisse le refus', CT, 'appelsDus = [...appelsDus, { ...c, tic: vue.tic }]; message = null; accepter(); }', 'appelsDus = [...appelsDus, { ...c, tic: vue.tic }]; message = null; }', neuf],
  ['F5', 'un ordre d\'avant qui part seul emporte un refus plus récent', CT, 'if (!parTrame) oublierRefus();', 'oublierRefus();', neuf],
  // G : la page « Les gestes » (190 g)
  ['G1', '[Fermer] défile avec la page', HU, '.tete { position: sticky; top: 0;', '.tete { position: relative; top: 0;', neuf],
  ['G2', 'la tête s\'arrête 48 px plus bas', HU, '.hud .cartePleine[data-role="aide-gestes"] { padding-top: 0; }\n', '', neuf],
  ['G3', '[Fermer] après les lignes', EC, 'remplir(aide, [tete, lignes, ...pageDesSignes(creer, notions), ...pied]);', 'remplir(aide, [lignes, ...pageDesSignes(creer, notions), ...pied, tete]);', neuf],
  ['G4', 'la page rouverte reste où elle avait défilé', EC, ' aide.scrollTop = 0;', '', neuf],
  ['G5', 'elle s\'ouvre sur les gestes d\'avant', A2, 'return [...barre, ...lignes.filter(l => !barre.includes(l))];', 'return lignes;', neuf],
  ['G6', 'le choix des raccourcis passe devant les ordres', EC, 'remplir(aide, [tete, lignes, ...pageDesSignes(creer, notions), ...pied]);', 'remplir(aide, [tete, ...pied, lignes, ...pageDesSignes(creer, notions)]);', neuf],
  // H : quatre lignes (190 h)
  ['H1', 'toucher un cœur fixe ne dit rien, par sa feuille', CT, 'direCoeurTenu(c); return true;', 'return true;', neuf],
  ['H2', 'toucher un cœur fixe ne dit rien, par la loupe', CT, 'direCoeurTenu(sel.candidats[0]); return true;', 'return true;', neuf],
  ['H3', 'ni dans la loupe', CT, 'garderSol(w, echelle); direCoeurTenu(choisi); }', 'garderSol(w, echelle); }', neuf],
  ['H4', '« fixe » se dit là où [Déplacer le cœur] est ouvert', CT, "coeurFixe === true && !ouverte('deplacerCoeur')", 'coeurFixe === true', neuf],
  ['H5', '« fixe » se dit là où il marche de lui-même', CT, "coeurFixe === true && !ouverte('deplacerCoeur')", "!ouverte('deplacerCoeur')", neuf],
  ['H6', 'la page ne donne pas la donnée du lieu au contrôle', PA, '    coeurFixe: lieu.coeurFixe === 1,   // (190 h)', '    // (190 h)', neuf],
  ['H7', 'le devis d\'une coupe tait sa plaie', HU, '${promis}${plaie}`;', '${promis}`;', neuf],
  ['H8', 'une entaille annonce une plaie', HU, "c.type === 'couper' && (morts.length > 0 || F[AF_MEURENT] > 0) ?", "c.type === 'couper' ?", neuf],
  ['H9', 'la plaie dure trente secondes', TE, 'DUREE_PLAIE = 360', 'DUREE_PLAIE = 300', neuf],
  ['H10', '[Épargner] dit l\'écart d\'un pouls', HU, 'humeurVa: epargne ? humeurEpargnee(r.humeur) : \'\'', 'humeurVa: \'\'', neuf],   // (décision 244 : à l'acte II ; avant, humeurDEpargner)
  ['H11', 'l\'Humeur d\'après n\'est pas celle de la règle', A1, 'Math.max(Math.round(h) + 3, 3)', 'Math.round(h) + 3', neuf],
  ['H12', 'la puce « Empreinte » revient', SE, '2, 3, 4, 8, 11]', '2, 3, 4, 8, 10, 11]', neuf],
  // I : les captures de la clôture (190 h)
  ['I1', 'arrivé, la bulle dit encore que ton corps pousse', RC, 'P[b + EP_TYPE] !== TYPES_EPINGLE.route && vue.proprio[P[b + EP_Y] * vue.W + P[b + EP_X]] === JOUEUR', 'false', neuf],
  ['I2', 'arrêté par Azur, elle le dit aussi', RC, 'for (let k = 0; k < arrets.length; k++) if (arrets[k].numero === P[b + EP_NUMERO]) return true;', '', neuf],
  ['I3', 'son épingle levée, elle reste', RC, 'vrai = TOUJOURS;', 'vrai = TOUJOURS | (1 << K.epingle);', neuf],   // (refait à T2b-14 : une seule règle pour toutes les bulles)
  ['I4', 'à son jalon, la bulle d\'une Route s\'en va', RC, 'P[b + EP_TYPE] !== TYPES_EPINGLE.route && vue.proprio', 'vue.proprio', neuf],
  ['I5', 'en attente, elle vient encore après l\'arrivée', RC, 'attente &= vrai;', 'attente &= vrai | (1 << K.epingle);', neuf],   // (refait à T2b-14 : une seule règle pour toutes les bulles)
  // (T2b-4, décision 208 b 4) I6, « au téléphone, son trait traverse [Pause] », est retirée : une bulle n'a plus de trait
  ['I7', 'Entrée répond « Rien n\'est visé » à une Route posée', CT, 'if (r < 0 && jalons.length > 0 && pointsDe(arme)?.envoi) { envoyer(); return; }', '', neuf],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-s2i.mjs <copie> [--json] [--seules=A1,D2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-s2i : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
