// PLASMODE v2 — les mutations du lot T3-1 (décisions 230 et 231 ; docs/v2/s1/lot-t3-1.md), sur le modèle de mutations-t2b12.mjs.
// O : l'ordre du cœur dans les règles (230 a et b, 231 a) ; C : l'affamé qui a de quoi payer court (230 c) ; E : l'ordre à l'écran, son trajet, ses fins, la visée (230 a, b et h) ; D : ce que l'aperçu dit et les
// phrases fausses (230 d et g) ; R : les repères, ce qui reste et les maturités (230 e) ; L : la ligne du carnet et la feuille du [Cœur] (230 h, 226 b) ; P : l'Objectif se plie au téléphone ; F : rien ne part seul (230 f). Relevé : docs/v2/s1/releves/t31-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t31.mjs <copie> [--json] [--seules=O1,R2,…]
//         node tools/sondes/mutations-t31.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CO = 'src/logique/coeur.js', CM = 'src/logique/commandes.js', TR = 'src/logique/trame.js', CH = 'src/logique/lieux/charger.js', DD = 'src/logique/lieux/dedale.json', FA = 'src/jeu/fantome.js', PA = 'src/jeu/page.js', JP = 'src/jeu/principal.js', CL = 'src/interface/controle.js',
  SE = 'src/interface/selection.js', LE = 'src/interface/lentilles.js', RE = 'src/interface/ressenti.js', TO = 'src/interface/trace-ordres.js', HU = 'src/interface/hud.js', SI = 'src/interface/signes.js', RP = 'src/interface/reperes.js', VE = 'src/interface/vue-ecran.js',
  LB = 'src/interface/ligne-bas.js', VF = 'src/interface/vue-feuille.js', A2 = 'src/interface/textes/acte2.js', TX = 'src/interface/textes/ordres.js',
  ordre = ['tests/ordre-coeur-t31.test.mjs'], ecran = ['tests/ordre-coeur-ecran-t31.test.mjs'], court = ['tests/coeur-court-t31.test.mjs'], dit = ['tests/phrases-t31.test.mjs'], rep = ['tests/reperes-t31.test.mjs'], seul = ['tests/rien-seul-t31.test.mjs'], pli = ['tests/objectif-plie-t31.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // O : l'ordre dans les règles
  ['O1', 'l\'ordre s\'éteint quand la cible quitte le corps, comme avant', CO, 'return org.id === 1 ? solDepuis(monde, org, t, X) : -1;', 'return -1;', ordre],
  ['O2', 'un cœur qui attend compte comme arrivé', CO, 'if (but === c) continue;', 'if (but === c) { D.actif = 0; finirOrdre(monde, id, h, t, \'coeurArrive\'); continue; }', ordre],
  ['O3', 'plus de chemin : l\'ordre finit sans un mot', CO, 'if (but < 0) { D.actif = 0; finirOrdre(monde, id, h, t, \'coeurArrete\'); continue; }', 'if (but < 0) { D.actif = 0; continue; }', ordre],
  ['O4', 'l\'arrivée d\'un pas payé ne se dit pas', CO, 'if (j === t && !gratuit) { D.actif = 0; finirOrdre(monde, id, h, t, \'coeurArrive\'); }', 'if (j === t && !gratuit) D.actif = 0;', ordre],
  ['O5', 'l\'arrivée d\'un pas gratuit ne se dit pas', CO, 'if (c === t) finirOrdre(monde, id, h, t, \'coeurArrive\'); continue; }', 'continue; }', ordre],
  ['O6', 'une rivale cachée ferme le passage, et se trahit', CO, '(p !== id) & revele[i])) !== 0; }', '(p !== id))) !== 0; }', ordre],
  ['O7', 'une rivale vue ne ferme rien', CO, 'return (mur[i] | ((p !== 0) & (p !== id) & revele[i])) !== 0; }', 'return mur[i] !== 0; }', ordre],
  ['O8', 'les coins des murs ne ferment pas', CO, ' || solFerme(mur, proprio, r, o, i + monde.pasX[d]) || solFerme(mur, proprio, r, o, i + monde.pasY[d]));', ');', ordre],
  ['O9', 'la règle vaut aussi pour les rivales', CO, 'return org.id === 1 ? solDepuis(monde, org, t, X) : -1;', 'return solDepuis(monde, org, t, X);', ordre],
  ['O10', 'la fin d\'un ordre d\'une rivale se publie', CO, '{ if (id === 1) publier(monde, type,', '{ publier(monde, type,', ordre],
  ['O11', 'une cible sans passage est acceptée', CM, '  if (butDuCoeur(monde, org, cs[h].cellule, i) < 0) { refuser(monde, c, org.id, \'cible invalide\'); return; }\n', '', ordre],
  ['O12', 'donné où il est, l\'ordre d\'avant court encore', CM, 'if (i === cs[h].cellule) { D.actif = 0; return; }', 'if (i === cs[h].cellule) return;', ordre],
  ['O13', 'à pas égaux vers la cible, la cellule la plus loin du cœur', CO, 'X.dist[i] < X.dist[but] ||', 'X.dist[i] > X.dist[but] ||', ordre],
  // C : l'affamé court
  ['C1', 'la clé se lit comme toujours posée', CO, 'return org.id === 1 && monde.etatJ2.lieu.coeurCourt === 1; }', 'return org.id === 1; }', court],
  ['C2', 'la clé ne se lit jamais', CO, 'return org.id === 1 && monde.etatJ2.lieu.coeurCourt === 1; }', 'return false; }', court],
  ['C3', 'la règle vaut aussi pour les rivales', CO, 'return org.id === 1 && monde.etatJ2.lieu.coeurCourt === 1; }', 'return monde.etatJ2.lieu.coeurCourt === 1; }', court],
  ['C4', 'il lui faut plus de 2 S pour payer un pas', CO, 'if (coeurCourt(monde, org)) return !(H.tresor[0] >= PRIX_PAS_COEUR) ||', 'if (coeurCourt(monde, org)) return !(H.tresor[0] > PRIX_PAS_COEUR) ||', court],
  ['C5', 'sans Trésor, il court quand même', CO, 'return H.tresor[0] >= PRIX_PAS_COEUR || affamePresse(monde, org, H) ? TICS_PAS : org.P.pasFaim | 0; }', 'return TICS_PAS; }', court],
  ['C6', 'avec de quoi payer, il va au pas de la faim', CO, 'return H.tresor[0] >= PRIX_PAS_COEUR || affamePresse(monde, org, H) ? TICS_PAS : org.P.pasFaim | 0; }', 'return org.P.pasFaim | 0; }', court],
  ['C7', 'affamé et pressé, il paie', CO, 'return !(H.tresor[0] >= PRIX_PAS_COEUR) || affamePresse(monde, org, H);', 'return !(H.tresor[0] >= PRIX_PAS_COEUR);', court],
  ['C8', 'l\'ordre donné affamé reste gratuit jusqu\'au bout, là aussi', CO, '  if (coeurCourt(monde, org)) return !(H.tresor[0] >= PRIX_PAS_COEUR) || affamePresse(monde, org, H);\n', '', court],
  ['C9', 'toute valeur de la clé se charge', CH, 'if (d.coeurCourt !== undefined && d.coeurCourt !== 0 && d.coeurCourt !== 1) throw', 'if (false) throw', court],
  ['C10', 'le Dédale n\'a plus la clé', DD, '"coeurFixe": 1, "coeurCourt": 1,', '"coeurFixe": 1,', court],
  // E : l'ordre à l'écran
  ['E1', 'une rivale cachée ferme le sol à l\'écran', SE, 'p > JOUEUR && (p === PROPRIO_MUR || vue.revele[i] === 1); };', 'p > JOUEUR; };', ecran],
  ['E2', 'une rivale vue ne ferme rien à l\'écran', SE, 'p > JOUEUR && (p === PROPRIO_MUR || vue.revele[i] === 1); };', 'p === PROPRIO_MUR; };', ecran],
  ['E3', 'les coins des murs laissent passer à l\'écran', SE, ' || (dx !== 0 && dy !== 0 && (solClos(vue, iy * W + nx) || solClos(vue, ny * W + ix)))) continue;', ') continue;', ecran],
  ['E4', 'le sol relié se marque comme ton corps', SE, 'marques[i] = M[i] === g ? 1 : 2; }', 'marques[i] = 1; }', ecran],
  ['E5', 'à côté, rien n\'est pris', SE, 'export const AIMANT_COEUR = 24;', 'export const AIMANT_COEUR = 0;', ecran],
  ['E6', 'à côté, tout est pris', SE, 'export const AIMANT_COEUR = 24;', 'export const AIMANT_COEUR = 60;', ecran],
  ['E7', 'un mur entre le doigt et le bras ramène au bras', SE, '(i < 0 || (i !== c && murEntre(vue, x, y, i)))', 'i < 0', ecran],
  ['E8', 'la plus loin des cellules à portée est prise', SE, 'if (d <= portee && d < dMin)', 'if (d <= portee && (dMin === Infinity || d > dMin))', ecran],
  ['E9', 'le trajet s\'arrête au bout du corps, à la flèche', LE, 'entier ? Math.min(PAS_FLECHE, T[c + TJ_PAS] + T[c + TJ_AU_DELA])', 'entier ? Math.min(PAS_FLECHE, T[c + TJ_PAS])', ecran],
  ['E10', 'tout le trajet en trait plein', LE, 'f.plein = entier ? Math.min(n, T[c + TJ_PAS]) : n;', 'f.plein = n;', ecran],
  ['E11', 'au bout de son corps, l\'écran dit encore qu\'il y va', VE, 'vue.trajets[r * TJ_LARGEUR + TJ_ETAT] === ETATS_TRAJET.attend;', 'false;', ecran],
  ['E12', 'l\'attente se redit à chaque trame', RE, 'attentes[r] !== cible) {', 'true) {', ecran],
  ['E13', 'l\'arrivée ne se dit pas', RE, 'annonces.push({ cle: \'coeur.arrive\', texte: COEUR_ARRIVE });', ';', ecran],
  ['E14', 'l\'arrêt ne se dit pas', RE, 'annonces.push({ cle: \'coeur.arrete\', texte: COEUR_ARRETE });', ';', ecran],
  ['E15', 'la fin d\'un ordre d\'une rivale entre dans la trame', TR, 'case \'coeurArrive\': case \'coeurArrete\': if ((e.org | 0) === 1) ranger(', 'case \'coeurArrive\': case \'coeurArrete\': ranger(', ecran],
  ['E16', 'les pas qui restent, ceux de son corps seuls', VE, 'return T[t + TJ_PAS] + T[t + TJ_AU_DELA];', 'return T[t + TJ_PAS];', ecran],
  ['E17', 'l\'aperçu ne trace que ton corps', TO, 'if (n > pas) poserChemin(t, camera, W, l, \'coeurLoin\', Math.min(pas, n), n + 1);', '', ecran],
  ['E18', 'l\'aperçu part du coin de la carte au lieu du cœur', TO, 'let i = vue.coeurs[h + CO_Y] * W + vue.coeurs[h + CO_X]; l[0] = i;', 'let i = 0; l[0] = i;', ecran],
  // D : ce que l'aperçu dit, et les phrases fausses
  ['D1', 'l\'aperçu tait ce que ton corps doit encore pousser', A2, '${auDela > 0 ? `, puis il attend que ton corps avance : encore ${entier(auDela)} pas` : \'\'}`;', '`;', ecran],
  ['D2', 'les pas payés et les gratuits ne se distinguent pas', A2, 'moitie = su && payes > 0 && payes < pas,', 'moitie = false,', court],
  ['D3', 'au-delà de trois minutes, un prix qu\'il ne paiera pas', A2, 'court && duree >= MARCHE_LONGUE ?', 'false ?', court],
  ['D4', 'l\'aide de [Cœur] dit « gratuit s\'il a faim » là où il paie', TX, 'AIDES[nom](etat.jalons ? etat.jalons.length : 0, etat.coeurCourt === true)', 'AIDES[nom](etat.jalons ? etat.jalons.length : 0, false)', court],
  ['D5', 'envoyé plus loin que son corps, l\'aperçu le croit toujours en route', FA, '(F.acteLoin && faits >= F.actePas)', 'false', court],
  ['D6', 'la lampe à deux octants promet encore de brûler un flocon', HU, 'octants = a.cellules[0] < 0 && a.cx >= 0;', 'octants = false;', dit],
  ['D7', 'la lampe d\'Azur ne brûle plus rien', HU, 'octants = a.cellules[0] < 0 && a.cx >= 0;', 'octants = true;', dit],
  ['D8', 'son cercle se trace au coin de l\'écran', LE, 'if (!(a.cellules[0] >= 0) && !(a.cellules[1] >= 0) && !(a.cellules[2] >= 0)) continue;', '', dit],
  ['D9', 'le second cœur est toujours celui d\'Azur', SI, 'const s = soucheDe(vue, o.org) || SOUCHE_AZUR; return o.nom', 'const s = SOUCHE_AZUR; return o.nom', dit],
  ['D10', 'l\'humeur d\'Azur sous un autre nom', SI, 'phraseAzur(s, humeurSouche(vue, s), true)', 'phraseAzur(s, humeurAzur(vue), true)', dit],
  ['D11', 'une planche absente passe pour livrée', HU, '(PLANCHES_LIVREES.has(`${locus}-${allele}`)', '(true', dit],
  ['D12', 'une planche livrée ne se montre plus', HU, 'new Set([\'0-1\', \'0-2\',', 'new Set([\'0-1\',', dit],
  // R : les repères
  ['R1', 'le compte des pas passe les murs', RP, 'dist[j] >= 0 || mur[j] === PROPRIO_MUR ||', 'dist[j] >= 0 ||', rep],
  ['R2', 'les coins des murs ne ferment pas le compte', RP, ' || mur[iy * W + x] === PROPRIO_MUR || mur[y * W + ix] === PROPRIO_MUR) continue;', ') continue;', rep],
  ['R3', 'le compte se lit une fois', RP, 'if (c !== de || dist.length !== vue.N)', 'if (de < 0)', rep],
  ['R4', 'la flèche tournée vers le centre', RP, 'o.ux = (o.x - zone.cx) / l;', 'o.ux = (zone.cx - o.x) / l;', rep],
  ['R5', 'la sortie saute quand ton cœur marche', RP, 'if (premier < 0 || tient) return;', 'if (premier < 0) return;', rep],
  ['R6', 'la flèche se pose sous un panneau', RP, 'if (q !== null && q !== undefined && b.x < q.x + q.l && q.x < b.x + b.l && b.y < q.y + q.h && q.y < b.y + b.h) return false; }', '}', rep],
  ['R7', 'la flèche sort de l\'écran', RP, 'if (b.x < MARGE || b.y < MARGE || b.x + b.l > L - MARGE || b.y + b.h > H - MARGE) return false;', '', rep],
  ['R8', 'hors de sa place, elle ne montre plus la sortie', RP, 'o.ux = (x - o.x) / d; o.uy = (y - o.y) / d; return o; }', 'return o; }', rep],
  ['R9', 'la brèche sous un panneau, la flèche fait comme si elle y était', RP, '&& !dessous(x, y, durs)) for', '&& true) for', rep],
  ['R10', 'ton cœur n\'a plus son signe', RP, 'if (coeurs.length > 0) tracerPastille(', 'if (false) tracerPastille(', rep],
  ['R11', 'un second cœur prend le signe', RP, 'coeurs.push(boite); break;', 'coeurs.push(boite);', rep],
  ['R12', 'un cœur qui naît porte le signe', RP, 'if (T[b + CO_X] < 0 || (T[b + CO_REPU] & REPU_PROVISOIRE) !== 0) continue;', 'if (T[b + CO_X] < 0) continue;', rep],
  ['R13', 'ton cœur ne se trace plus par-dessus les signes', JP, 'hud.image(m); reperes.tracer(ecranJ2.contexte()); }', 'hud.image(m); }', rep],
  ['R14', 'les maturités partout, comme avant', RE, 'const q = m.sites[k], t = q.numero === site ? q.mot : organe && q.mur ? q.texte : null;', 'const q = m.sites[k], t = q.mot;', rep],
  ['R15', 'le site touché ne dit plus sa maturité', RE, 't = q.numero === site ? q.mot : organe', 't = organe', rep],
  ['R16', '« mûr » se tait quand l\'écran conseille un organe', RE, 'q.numero === site ? q.mot : organe && q.mur ? q.texte : null;', 'q.numero === site ? q.mot : null;', rep],
  ['R17', 'l\'Objectif ne dit plus ce qui reste', HU, 'p.etape = sortie && sortie.pas > 0 ? ETAPE_SORTIE(sortie.pas) : \'\';', 'p.etape = \'\';', rep],
  ['R18', 'la page ne sait pas où est la sortie', PA, 'lieu.objectif.type === \'sortie\' ? lieu.objectif.zone : null,', 'lieu.objectif.type === \'rien\' ? lieu.objectif.zone : null,', rep],
  // L : la ligne et la feuille
  ['L1', 'sous une feuille, la ligne monte sur la carte, comme avant', LB, 'return bulle !== null || feuille ? null : dite;', 'return bulle !== null ? null : dite;', rep],
  ['L2', 'sous une feuille, elle se perd au lieu d\'attendre', LB, ': feuille && dite?.presse !== true;', ': false;', rep],
  ['L3', 'la ligne d\'une coupe attend et se dit après coup', LB, ': feuille && dite?.presse !== true;', ': feuille;', rep],
  ['L4', 'la page ne dit pas à la ligne qu\'une feuille est ouverte', JP, 'ligneDuBas(carnet, bulleVue, temps, acteII && (!!etat.feuille || !!etat.question))', 'ligneDuBas(carnet, bulleVue, temps)', rep],
  ['L5', 'la feuille du [Cœur] ne garde visible que la ligne droite', VF, 'if (c.genre === g) { chemin(c); vus++; }', '{}', rep],
  ['L6', 'elle ne garde que ce qui est dans ton corps', VF, 'for (const g of [\'coeur\', \'coeurLoin\'])', 'for (const g of [\'coeur\'])', rep],
  // P : l'Objectif se plie, au téléphone
  ['P1', 'il ne se plie jamais', CL, 'objectifPlie: pli ?? ordonne,', 'objectifPlie: false,', pli],
  ['P2', 'il est plié avant le premier ordre', CL, 'let ordonne = false, pli = null;', 'let ordonne = true, pli = null;', pli],
  ['P3', 'le toucher ne le rouvre pas', CL, 'pli = !(pli ?? ordonne); return true;', 'return true;', pli],
  ['P4', 'rouvert, l\'ordre d\'après le laisse sur le disque', CL, '{ ordonne = true; pli = null; }', '{ ordonne = true; }', pli],
  ['P5', 'un réglage du Pouls le plie', CL, 'if (!REGLAGES.has(c.type)) {', 'if (true) {', pli],
  ['P6', 'une partie reprise l\'ouvre sur le disque', CL, 'if (!ordonne) ordonne = dejaOrdonne(v);', '', pli],
  ['P7', 'reprise, un cœur envoyé ne compte pas', CL, 'if (v.trajets) for', 'if (false) for', pli],
  ['P8', 'il se plie au paysage', HU, 'm.objectifCourt = d.portrait && d.panneaux &&', 'm.objectifCourt = d.panneaux &&', pli],
  ['P9', 'plié, il ne dit plus le temps', A2, 'court: (n, tics) => `Encore ${entier(n)} pas · ${duree(tics)}`', 'court: n => `Encore ${entier(n)} pas`', pli],
  ['P10', 'ses lignes restent sous la sienne', HU, 'plie = pliable && ferme, vu = titre && !plie;', 'plie = pliable && ferme, vu = titre;', pli],
  ['P11', 'son toucher ouvre encore la feuille', HU, 'controle.bouton(pliable ? \'plierObjectif\' : \'objectif\')', 'controle.bouton(\'objectif\')', pli],
  // F : rien ne part seul
  ['F1', 'la Curiosité au départ explore', DD, '"curiositeDepart": 0', '"curiositeDepart": 1', seul],
  ['F2', '[Tenir] reste fermé', DD, '"relier", "tenir"],', '"relier"],', seul],
  ['F3', '[D\'abord] reste fermé', DD, '"route", "priorite"],', '"route"],', seul],
  ['F4', 'l\'usure n\'y est pas', DD, '"service": "relatif", "usure": 300,', '"service": "relatif",', seul],
  ['F5', 'l\'Appel droit, qui y fait perdre', DD, '"service": "relatif", "usure": 300,', '"service": "relatif", "usure": 300, "appelDroit": 1,', seul],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t31.mjs <copie> [--json] [--seules=O1,R2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t31 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
