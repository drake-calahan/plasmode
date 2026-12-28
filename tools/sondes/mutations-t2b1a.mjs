// PLASMODE v2 — les mutations du lot T2b-1a (décisions 182, 191 et 197 du cahier du J3, § 0.64, 0.73 et 0.79 ; docs/v2/s1/lot-t2b-1a.md), sur le modèle de mutations-s2i.mjs.
// P : la règle de la Poussée, son chemin, son prix, ses refus ; E : ce que l'écran en dit ; C : le cœur, qui ne marche que sur ordre ; F : la fenêtre et la vérification (197 e). Relevé :
// docs/v2/s1/releves/t2b1a-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b1a.mjs <copie> [--json] [--seules=P1,C2,…]
//         node tools/sondes/mutations-t2b1a.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CP = 'src/logique/chemin-poussee.js', PO = 'src/logique/poussee.js', RG = 'src/logique/regles.js', RV = 'src/logique/rivales/rivale.js', CO = 'src/logique/coeur.js', TR = 'src/logique/trame.js', FA = 'src/jeu/fantome.js';
const OF = 'src/interface/offre.js', TO = 'src/interface/trace-ordres.js', TE = 'src/interface/textes/ressenti.js', HU = 'src/interface/hud.js', CT = 'src/interface/controle.js', PR = 'src/interface/propositions.js', CA = 'src/interface/carnet.js', EJ = 'src/interface/ecran-j2.js';
const VO = 'src/interface/automates/vue-observee.js', PC = 'src/interface/automates/politique-contact.js', LC = 'src/logique/lieux/contact.json', LD = 'src/logique/lieux/dedale.json', AR = 'src/interface/arret.js', TM = 'src/interface/textes/ordres.js', A2 = 'src/interface/textes/acte2.js', CM = 'src/logique/commandes.js';
const chemin = ['tests/poussee-chemin.test.mjs'], ecran = ['tests/poussee-ecran.test.mjs'], coeur = ['tests/coeur-ordre-191.test.mjs'], scriptes = ['tests/scriptes.test.mjs'], deplacer = ['tests/deplacer-coeur.test.mjs'], duree = ['tests/duree-coeur-186.test.mjs'], fenetre = ['tests/fenetre-197.test.mjs'], verifie = ['tests/verifier-197.test.mjs'], conseils = ['tests/conseils-209.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; E5 : le motif prend la condition avec lui, ce qui suit n'est plus une instruction seule ; C17, C19, C20, C22 : la même règle, dont la ligne s'est allongée)
  // [id, nom, fichier, motif, remplacement, essais]
  // P : la Poussée fait son chemin (182 a, b, d ; 191 b)
  ['P1', 'le chemin passe contre une rivale', CP, "if ((sans & SANS_RIVALE) === 0 && autreAuContact(monde, id, j) !== 0) return false;", '', chemin],
  ['P2', 'le chemin passe par une plaie', CP, "if ((sans & SANS_PLAIE) === 0 && enPlaie(monde.cicatrice[j], monde.tic) === 1) return false;", '', chemin],
  ['P3', 'le chemin passe le coin d\'un mur', CP, "if (ferme(monde, id, i + monde.pasX[d], sans) || ferme(monde, id, i + monde.pasY[d], sans)) return false;", '', chemin],
  ['P4', 'un gain de deux cellules suffit', PO, 'gain: PAS * POUSSEE_CELLULES_MIN,', 'gain: PAS * 2,', chemin],
  ['P5', 'elle part avec de quoi payer une cellule', PO, 'return max < POUSSEE.cellulesMin ? 0 :', 'return max < 1 ? 0 :', chemin],
  ['P6', 'la cellule ne se paie pas', PO, 'H.tresor[0] -= m; p.paye += m;', 'p.paye += m;', chemin],
  ['P7', 'une cellule à chaque tic', PO, 'tic >= p.fin || (p.fin - tic) % POUSSEE.cadence !== 0', 'tic >= p.fin', chemin],
  ['P8', 'le trésor payé d\'avance', PO, '(H.tresor[0] < quantiteRaid ? H.tresor[0] : quantiteRaid) : 0, au', '(H.tresor[0] < quantiteRaid ? H.tresor[0] : quantiteRaid) : n * prixCellule(org), au', chemin],
  ['P9', 'bouché, le chemin ne se refait pas', PO, "p.but = but;\n    suivre(p, monde.travail.cheminPoussee);\n    if (n === 0) return;", 'return;', chemin],
  ['P10', 'un bras coupé se dit après la plaie', CP, 'if (monde.tDelie[i] >= 0 && W.ouvert[i] < W.dOuvert) W.cause = C.coupe;', '', chemin],
  ['P11', 'la plaie se dit après la rivale', CP, "else if (essai(SANS_RENTRE | SANS_PLAIE)) { W.cause = C.plaie; W.detail = finDesPlaies(monde, W); }\n    else if", 'else if', chemin],   // (motif refait à la réunion de T2b-1b : un bras qui se rétracte se dit avant ; avant, « if (essai(SANS_PLAIE)) … »)
  ['P12', 'le bras déjà là pousse encore', CP, 'else if (W.dCorps < gain) W.cause = C.deja;', 'else if (false) W.cause = C.deja;', chemin],
  ['P13', 'elle paie après les naissances du tic', RG, 'avancerPoussees(monde); bourgeonner(monde);', 'bourgeonner(monde); avancerPoussees(monde);', chemin],
  ['P14', 'Azur annonce une Poussée qui n\'a pas de chemin', RV, 'if (pousseeUtile(monde, org, I[a])) ajouter', 'ajouter', ['tests/front-commun.test.mjs']],
  ['P15', 'la règle d\'un seul arc borne Azur à une cellule', CP, 'return k === 1 ? arcs === 1 && !touchePlusieursCorps(monde, id, j) : arcs === 0;', 'return arcs === 1 && !touchePlusieursCorps(monde, id, j);', chemin],
  // (P16 et P20 refondues à la décision 211 (d) : `remonter` et `chercher` reçoivent leurs distances ; les mêmes fautes, forme d'avant sans `plus` ni `distances.de`)
  ['P16', 'le chemin zigzague', CP, 'if (v < 0 || plus < 0 || (plus === 0 && (d === dir || (v !== dir && d < 4 && v >= 4)))) v = d;', 'if (v < 0) v = d;', chemin],
  // (197 b) elle se juge par le passage ouvert, avant d'être payée
  ['P17', 'elle part sans rien gagner par le passage ouvert', CP, 'if (n > 0 && n >= assez && (passage || avance(W, gain))) return n;', 'if (n > 0 && n >= assez) return n;', chemin],
  ['P18', 'un passage fermé part quand même', CP, 'return W.dOuvert < LOIN && W.dOuvert -', 'return W.dOuvert >= LOIN || W.dOuvert -', chemin],
  ['P19', 'le corps d\'une rivale ne ferme pas le passage', CP, 'F[i] = mur[i] !== 0 || (p !== 0 && p !== id) ? 1 : 0;', 'F[i] = mur[i] !== 0 ? 1 : 0;', chemin],
  ['P20', 'la plaie se dit devant le flanc qui bouche', CP, 'chercher(monde, org, lab, max, gain, sans, monde.travail.distances.de) > 0 && ((sans & SANS_RIVALE) !== 0 || avance(W, gain)));', 'chercher(monde, org, lab, max, gain, sans, monde.travail.distances.de) > 0);', chemin],
  ['P21', 'elle gagne deux cellules par ce passage, et part', CP, 'W.ouvert[W.cellules[W.n - 1]] >= gain; }', 'W.ouvert[W.cellules[W.n - 1]] >= gain - PAS; }', chemin],
  ['P22', 'la rivale au-delà du bout du chemin n\'est pas nommée', CP, 'for (let i = W.cellules[W.n - 1]; de[i] > 0;) {', 'for (let i = W.cellules[W.n - 1]; de[i] < 0;) {', chemin],
  ['P23', 'un reste coupé du même côté de la rivale que le corps passe avant elle', CP, 'W.ouvert[i] < W.dOuvert) W.cause', 'monde.travail.distances.de[i] < W.dCorps) W.cause', chemin],
  // E : ce que l'écran en dit (182 b, c)
  ['E1', 'l\'aperçu ne porte pas le chemin', FA, 'if (refus === 0) { ecrireChemin(m, 1, t, 0); return; }', 'if (refus === 0) return;', ecran],
  ['E2', 'l\'aperçu refusé ne porte pas sa raison', FA, 't[PP_EPINGLE] = c.epingle | 0; t[PP_RAISON] = refus;', '', ecran],
  ['E3', 'l\'aperçu refusé tait le détail', FA, 't[PP_DETAIL] = e.detail | 0;', ';', ecran],
  ['E4', 'la Poussée d\'une rivale entre au champ 56', TR, 'ecrireChemin(monde, 1, po, 0)', 'ecrireChemin(monde, poussee(monde, 1) === null ? 2 : 1, po, 0)', ecran],
  ['E5', 'la carte ne dessine pas le chemin', TO, 'if (vue.cheminsPoussee !== undefined) for (let r = 0; r < PP_LIGNES; r++) poserPoussee(t, vue, camera, r);', '', ecran],
  ['E6', 'les cellules nées ne se remplissent pas', TO, 'c.faites = T[b + PP_FAITES];', 'c.faites = 0;', ecran],
  ['E7', 'aucun prix au bout du chemin', TO, 'if (v === null && T !== undefined && T[A1 + PP_N] > 0) {', 'if (false) {', ecran],
  ['E8', 'le devis dit un prix de quinze cellules', HU, "c.type === 'pousser' ? vue.cheminsPoussee[P + PP_N] : 0;", "c.type === 'pousser' ? 15 : 0;", ecran],
  ['E9', '[Poussée] active quand ton bras y est', OF, "brasDejaLa(vue, b) ? (finDevant(vue, b) > vue.tic ? RAISONS.plaieFraiche : RAISONS.brasDejaLa) : 0;", '0;', ecran],
  ['E10', '[Poussée] grise sur un bras coupé que la règle rejoint', OF, '(relie ??= corpsMarque(vue))[y * W + x] === 1', 'true', ecran],
  ['E11', 'elle se grise à travers un mur', OF, 'vue.proprio[y * W + x] !== PROPRIO_MUR;', 'true;', ecran],
  ['E12', '[Poussée] active sous trois cellules de Trésor', OF, 'Math.max(seuil, POUSSEE_CELLULES_MIN * PRIX_CELLULE)', 'seuil', ecran],
  ['E13', 'le refus ne compte pas le temps de la plaie', TE, 'fin: quoi?.detail ?? 0', 'fin: 0', ecran],
  ['E14', 'le refus ne dit pas quoi faire', TE, 'quoi?.tic ?? 0)}. ${remede}`;', 'quoi?.tic ?? 0)}.`;', ecran],
  ['E15', 'le refus de l\'aperçu perd son détail', CT, 'A[AA_CODE] === COMMANDES.pousser ? v.cheminsPoussee[PP_APERCU * PP_LARGEUR + PP_DETAIL] : 0', '0', ecran],
  ['E16', 'la bande de l\'aperçu couvre l\'épingle', CT, "if (commande.type === 'pousser' && feuille !== null && !estPortrait(camera)) garderAuDessus(", 'if (false) garderAuDessus(', ecran],
  // C : le cœur ne marche que sur ordre (191 a)
  ['C1', 'à Premier contact, il part de lui-même', LC, '"coeurFixe": 1', '"coeurFixe": 0', coeur],
  ['C2', 'au Dédale, il part de lui-même', LD, '"coeurFixe": 1', '"coeurFixe": 0', coeur],
  ['C3', 'là où il est fixe, l\'affamé paie ses pas', CO, 'return org.id === 1 && faimDuTic(monde, org, H) >= 3; }', 'return org.id === 1 && !coeurFixe(monde, org) && faimDuTic(monde, org, H) >= 3; }', coeur],
  ['C4', 'nourri aussi, ses pas sont gratuits', CO, 'return org.id === 1 && faimDuTic(monde, org, H) >= 3; }', 'return org.id === 1; }', coeur],
  ['C5', 'ceux d\'Azur aussi', CO, 'return org.id === 1 && faimDuTic(monde, org, H) >= 3; }', 'return faimDuTic(monde, org, H) >= 3; }', coeur],
  ['C6', 'l\'écran l\'envoie au flocon qu\'une rivale approche', PR, '.filter(i => !rivalePres(vue, i))', '', coeur],
  ['C7', 'sur son flocon, l\'écran l\'y envoie encore', PR, 'if (pas[M[r]] > LOIN_DU_FLOCON) return { coeur', 'if (pas[M[r]] >= 0) return { coeur', coeur],
  ['C8', 'nourri, un endroit se marque', PR, '|| !affame(vue, r) || C[r * CO_LARGEUR + CO_CIBLE_X] >= 0', '|| C[r * CO_LARGEUR + CO_CIBLE_X] >= 0', coeur],
  ['C9', '[Cœur] armé, aucun endroit marqué', TO, "E.conseil = nom === 'coeur' ? conseilCoeur(vue, seul, undefined, MOBILES) : null;", 'E.conseil = null;', coeur],
  // (C10 à C12, lot T2b-6 : [Cœur] se tait, la ligne qui revient est [Lever] ; tests/conseils-209.test.mjs, avant tests/coeur-ordre-191.test.mjs)
  ['C10', 'la proposition ne revient pas', PR, 'if (ouverte[k] && p.revient > 0 && finie(k)) {', 'if (false) {', conseils],
  ['C11', 'elle revient pour la même faim', PR, 'if (calme[k] === 1 && temps', 'if (temps', conseils],
  ['C12', 'elle revient aussitôt', PR, 'REVIENT_LEVER = 60', 'REVIENT_LEVER = 1', conseils],
  ['C13', 'la leçon du Dédale attend un pas qui ne vient plus', CA, "evenement(E.coeurAffame, (a1, a2, a3) => a3 === JOUEUR, vue =>", "evenement(E.coeurDeplace, (a1, a2, a3) => a3 === JOUEUR, vue =>", coeur],
  ['C14', 'l\'automate de l\'écran croit son cœur toujours en route', VO, 'o.coeur.cible?.x ?? -1', 'o.coeur.cible?.x ?? 0', coeur],
  ['C15', 'le Scripté renvoie un cœur déjà sur son flocon', PC, 'if (pas <= LOIN_DU_FLOCON) return;', '', scriptes],
  // (C16 ôtée, lot T2b-6 : la proposition du [Cœur], qui disait que c'est gratuit, se tait)
  // (197 a) l'ordre donné à un cœur affamé est gratuit jusqu'au bout
  ['C17', 'rassasié en route, il paie', CO, 'return H.deplacement.actif === ORDRE_GRATUIT || coeurAffame(monde, org, H);', 'return coeurAffame(monde, org, H);', deplacer],
  ['C18', 'rassasié en route, il garde le pas de la faim', CO, 'coeurAffame(monde, org, org.etat.coeurs[h]) && !coeurPresse', 'pasGratuit(monde, org, org.etat.coeurs[h]) && !coeurPresse', deplacer],
  ['C19', 'l\'ordre donné sans faim est gratuit aussi', CM, 'D.actif = !coeurCourt(monde, org) && coeurAffame(monde, org, cs[h]) ? ORDRE_GRATUIT : 1;', 'D.actif = ORDRE_GRATUIT;', deplacer],
  ['C20', 'l\'aperçu croit arrêté l\'ordre gratuit', FA, 'else if (H === undefined || H.deplacement.actif === 0 ||', 'else if (H === undefined || H.deplacement.actif !== 1 ||', duree],
  ['C21', 'la fiche ne promet gratuit que tant qu\'il a faim', A2, "tu en as ${entier(tresor)}` : 'gratuit';", "tu en as ${entier(tresor)}` : su ? 'gratuit' : 'gratuit tant qu\\'il a faim';", duree],
  ['C22', 'le chemin d\'un ordre gratuit n\'est pas marqué', TR, 'D = cs[h].deplacement, envoye = D.actif !== 0', 'D = cs[h].deplacement, envoye = D.actif === 1', ['tests/coeur-ordonne-186.test.mjs']],
  // F : la fenêtre et la vérification (197 e)
  ['F1', 'le disque du portrait garde toute la largeur', HU, 'Math.max(0, Math.min(L, Math.max(Math.min(DISQUE_PORTRAIT, reste), reste - FEUILLE_PORTRAIT)));', 'L;', fenetre],
  ['F2', 'la bande de l\'aperçu ne remonte pas quand la place manque', HU, 'Math.max(0, Math.min(q.y, bas - h))', 'q.y', fenetre],
  ['F3', 'elle remonte de la fenêtre, pas de la barre d\'ordres', HU, 'const bas = d.places.barre ? d.places.barre.y - ECART_CASE : d.hauteur;', 'const bas = d.hauteur;', fenetre],
  ['F4', 'le disque ne compte pas la barre d\'ordres', HU, '? BOUTON + ECART_CASE + hauteurBarre(', '? 0 * hauteurBarre(', fenetre],
  ['F5', 'le disque cède au téléphone où tout tenait', HU, 'const FEUILLE_PORTRAIT = 150,', 'const FEUILLE_PORTRAIT = 350,', fenetre],
  ['F6', 'la feuille ouverte se lit sous l\'aperçu', EJ, "attribut(hud, 'data-devis', m.fantome ? '1' : '0');", '', fenetre],   // (motif refondu, décision 254 b 1 : elle se cache)
  ['F7', 'la vérification écrit sous un nom fixe', 'tools/construire.mjs', "path.join(dossierVerif, 'verif.mjs')", "path.join(tmpdir(), 'plasmode-verif.mjs')", verifie],
  ['F8', 'son dossier temporaire reste', 'tools/construire.mjs', "process.on('exit', () => rmSync(dossierVerif, { recursive: true, force: true }));", '', verifie],
  ['F9', 'celui des documents reste', 'tools/docs.mjs', "process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));", '', verifie],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b1a.mjs <copie> [--json] [--seules=P1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b1a : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
