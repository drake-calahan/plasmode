// PLASMODE v2 — les mutations de la décision 162 : la conduite d'Azur à Premier contact (A, rivales/rivale.js), le siège compté au cœur (S,
// traiter.js), le champ 51 et l'événement 63 (T, trame.js), ce que l'écran en dit (E) et ce que les joueurs d'essai en lisent (J) ;
// docs/v2/s1/lot-162.md. Sur le modèle de mutations-159.mjs.
//
// Usage : node tools/sondes/mutations-162.mjs <copie> [--json] [--seules=A1,E2,…]
//         node tools/sondes/mutations-162.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RI = 'src/logique/rivales/rivale.js', TR = 'src/logique/traiter.js', TA = 'src/logique/trame.js';
const HU = 'src/interface/hud.js', LE = 'src/interface/lentilles.js', RS = 'src/interface/ressenti.js', VE = 'src/interface/vue-ecran.js', NO = 'src/interface/nourrice.js', FI = 'src/interface/textes/fins.js', A1 = 'src/interface/textes/acte1.js', CA = 'src/interface/carnet.js';
const CO = 'src/interface/automates/coupe-affame.js', PO = 'src/interface/automates/politique-contact.js', VO = 'src/interface/automates/vue-observee.js';
const FA = 'src/jeu/fantome.js', repas = ['tests/repas-218.test.mjs'];
const conduite = ['tests/conduite-s1.test.mjs'], trame = ['tests/vivres-s1.test.mjs'], ecran = ['tests/coeur-azur-s1.test.mjs'], joueurs = ['tests/plans-contact-s1.test.mjs'], scripte = ['tests/scriptes.test.mjs'], signes = ['tests/signes-258.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'elle dépense l\'Appel de ce qu\'elle a annoncé', RI, 'parable(monde) ? jetonsDisponibles(org) > 0 : jetonDans(org, LIBRE) >= 0', 'jetonDans(org, LIBRE) >= 0', conduite],
  ['A2', 'elle appelle à côté de son épingle', RI, 'if (!(reglee && dejaAppele(I, x, y))) ajouter(T, G.appelEtendue', 'ajouter(T, G.appelEtendue', conduite],
  ['A3', 'elle flaire à côté de son épingle', RI, 'if (reglee && dejaAppele(I, t.cx, t.cy)) { if (deSonCote(monde, org, t.cx, t.cy)) chezElle++; continue; }', '', conduite],
  ['A4', 'un flocon presque fini reste le sien', RI, 'const mange = reglee ? sousElle(monde, f, o, corps) > CONDUITE.bouchee : tient(monde, f, o);', 'const mange = tient(monde, f, o);', conduite],
  ['A5', 'elle attend d\'être vide pour avoir faim', RI, 'return v <= CONDUITE.faim || ', 'return v <= 0 || ', conduite],   // (motif refondu, décision 164 c : affamee ; avant, dans affamer)
  ['A6', 'le flocon flairé garde l\'estimation d\'avant', RI, 'else if (c.genre === G.appelFlair) c.U = V[tache(monde, c.cible, T.t).classe] - c.prix;', '', conduite],
  ['A7', 'une annonce refusée se tait', RI, "refuseDepuis(monde, deja, org.id)) publier(monde, 'annonceTombee'", "false) publier(monde, 'annonceTombee'", conduite],
  ['A8', 'la conduite joue dans tous les lieux', RI, 'monde.etatJ2.lieu.conduite === 1', 'true', conduite],
  ['S1', 'un lambeau sans cœur la nourrit encore', TR, 'if (gis[i] === 0 || (lab !== 0 && corps[i] !== 0 && corps[i] !== lab)) continue;', 'if (gis[i] === 0) continue;', conduite],
  ['S2', 'le siège au cœur dans tous les lieux', TR, 'auCoeur = monde.etatJ2.lieu.conduite === 1', 'auCoeur = true', conduite],
  ['T1', 'le reste compte le lambeau', TA, 'vivresDuCoeur(monde, az, cs[h].cellule, VIVRES_COEUR);', 'vivresDuCoeur(monde, az, cs[h].cellule, VIVRES_COEUR); VIVRES_COEUR[0] = Math.ceil(vivres(monde, az));', trame],
  ['T2', 'sa place est écrite avant d\'être vue', TA, 'if (org !== null && org.revele[c] === 1)', 'if (org !== null)', trame],
  ['T3', 'le cœur pressé n\'est pas celui montré', TA, 'if (s[0] >= 0 && (p < s[1] ||', 'if (s[0] >= 0 && (false ||', trame],   // (motif refondu, décision 218 : coeurVise)
  ['T4', 'une rivale qui a un corps se tait hors de l\'objectif rivale', TA, 'if (O[q] && O[q].n > 0 && O[q].etatJ2 && O[q].etatJ2.rivale === true) return O[q];', '', signes],   // (règle refondue, décision 258 a : tout signe vaut pour toute rivale qui a un corps ; avant, « le champ 51 écrit hors de sa donnée » : il ne parlait que sous `conduite: 1`)
  ['E1', 'l\'anneau reste au milieu de son corps', VE, 'return i >= 0 ? i : celluleSouche(vue, soucheMontree(vue));', 'return celluleSouche(vue, soucheMontree(vue));', ecran],   // (motif refondu, décision 258 a : la rivale montrée ; avant, Azur)
  ['E2', 'l\'anneau est sur son cœur et ne le dit pas', LE, 'coeurAzur(vue) >= 0 ? coeurDe(s) : etiquetteRivale(s)', 'etiquetteRivale(s)', ecran],   // (motif refondu, décision 258 a : de la rivale montrée ; décision 244 ; avant, avec son Humeur)
  ['E3', 'l\'Objectif tait ce qu\'elle mange', HU, 'const mange = floconsDuCoeur(vue);', 'const mange = -1;', ecran],   // (décision 253 d ; avant, ce qui lui reste à manger)
  ['E4', 'l\'Objectif perd le moyen', A1, ': `${OBJECTIFS_PANNEAU.rivale.condition}. ${etatFlocons', ': `${etatFlocons', ecran],
  ['E5', '« vient manger ici » sans faim', 'src/interface/annonces.js', 'vue.vivres !== undefined && vue.vivres[VI_FAIM] === 1 && souche', 'souche', ecran],   // (annonces.js, décision 164 d ; avant, lentilles.js)
  // (E6 et E7 refondues, décision 218 c : l'annonce de la Lame est écrite par la logique, fantome.js, et ne doute plus d'une voisine cachée)
  ['E6', '« ne mangera plus » d\'un cœur que tu ne vois pas', FA, 'if (revele[coeur] !== 1) { t.phrase = PHRASES_LAME.pasVu; return; }', '', repas],
  ['E7', '« ne mangera plus » d\'un cœur qui ne mangeait déjà plus', FA, '{ t.phrase = PHRASES_LAME.dejaPlus; return; }', '{ t.phrase = PHRASES_LAME.plus; return; }', repas],
  ['E8', 'une diagonale fermée laisse passer', NO, 'if (u !== 0 && v !== 0 && (ferme(y * W + a) || ferme(b * W + x))) continue;', '', ecran],
  ['E9', 'une annonce parée dans l\'ombre', RS, 'type === EVENEMENTS.annonceTombee && a2 >= 0 && vue.revele[a2] === 1', 'type === EVENEMENTS.annonceTombee && a2 >= 0', ecran],
  ['E10', '« mordues » sans Morsure', RS, 'parElle = parElle || face.mord;', 'parElle = true;', ecran],   // (motif revu, S1-2e : « mordues » ne se dit que du côté que la Morsure mord ; ici le tien, l'autre est U10 de mutations-s2e)
  ['E11', 'une Morsure annoncée compte pour posée', RS, ' || T[b + 5] >= 0 || ', ' || ', ecran],
  ['E12', 'la première faim tue au carnet', CA, 'vue.vivres !== undefined && vue.vivres[VI_FAIM] === 1', 'false', ecran],
  ['E13', 'la carte oublie les flocons d\'avant', VE, 's.flocons |= vue.vivres[VI_FLOCONS];', 's.flocons = vue.vivres[VI_FLOCONS];', ecran],
  ['E14', 'la carte garde la ligne d\'avant', FI, 'azur.serie === 0 ? repas(azur.flocons ?? 0) : tropPeu(azur)', "azur.serie === 0 ? 'Azur a toujours gardé un flocon.' : tropPeu(azur)", ecran],
  ['J1', 'la vue observée tout éclairée', VO, 'v.revele[i] = c.revele ? c.revele[i] : 1;', 'v.revele[i] = 1;', joueurs],
  ['J2', 'le trait emporte le cœur', CO, 'if (!ote(coeur) && !coeurMange(vue, coeur, ote, ombre)) {', 'if (!coeurMange(vue, coeur, ote, ombre)) {', joueurs],
  ['J3', 'le trait hors de portée', CO, 'if (refusCoupe(vue, c) !== RAISONS.horsTerritoire) {\n        const ote = retirees(traitALaPortee(vue, c) ?? c, W);\n', 'if (true) {\n        const ote = retirees(traitALaPortee(vue, c) ?? c, W);\n', joueurs],
  ['J4', 'le lieu à rejoindre pris loin du joueur', CO, 'P[j] === PROPRIO_LIBRE && distances[j] < dLieu', 'P[j] === PROPRIO_LIBRE && (dLieu === Infinity || distances[j] > dLieu)', joueurs],
  ['J5', 'les flocons pris du plus loin d\'elle au plus près', PO, '.sort((p, q) => p.d - q.d ||', '.sort((p, q) => q.d - p.d ||', scripte],
  ['J6', 'le flocon où elle est posée appelé', PO, 'L.filter(v => v.d > CHEZ_ELLE)', 'L', scripte],
  ['J7', 'la coupe qui l\'affame oubliée', PO, 'if (bras.coupe !== null && !memoire.sansCoupe) { sortie.push(bras.coupe); libres--; }', '', scripte],
  ['J8', 'un flocon vu demandé comme un sol', PO, "typeAppel: 'gisement', d: loin(", "typeAppel: 'etendue', d: loin(", scripte],
  ['J9', 'posée sur son flocon, il ne va pas à son cœur', PO, "if (bras.lieu < 0 && bras.coupe === null && bras.etat !== 'affame') presser(", 'if (false) presser(', scripte],
  ['J10', 'perdue de vue, il va à son cœur de départ', PO, 'if (vu >= 0) memoire.coeurAzur = { x: vu % W, y: (vu - (vu % W)) / W };', '', scripte],
  ['J11', 'la même Morsure redonnée aussitôt', PO, 'memoire.mordF2[i] = vue.tic; sortie.push({ type: \'mordre\', cible: AZUR, x, y }); libres--;\n  }', 'sortie.push({ type: \'mordre\', cible: AZUR, x, y }); libres--;\n  }', scripte],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-162.mjs <copie> [--json] [--seules=A1,E2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-162 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
