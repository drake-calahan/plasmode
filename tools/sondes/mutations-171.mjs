// PLASMODE v2 — les mutations de la décision 171 (Azur voit venir : la hâte, A ; l'Appel gardé, C ; rivales/rivale.js ; et le
// Scripté qui s'approche du bras avant de reprendre un flocon et tranche deux bras de suite, D ; politique-contact.js, coupe-affame.js), et de la
// décision 175 (un cœur provisoire ne se met pas à merci tant qu'un vrai cœur vit, E ; traiter.js), et de la décision 176 (une rivale sans cœur est
// vaincue, F ; objectifs.js, vue-ecran.js), et des décisions 177 et 179 (d'abord chez elle, G ; pas d'Appel sans effet, H ; rivale.js) ;
// docs/v2/s1/lot-171.md. Sur le modèle de mutations-162.mjs.
//
// Usage : node tools/sondes/mutations-171.mjs <copie> [--json] [--seules=A1,C2,…]
//         node tools/sondes/mutations-171.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const RI = 'src/logique/rivales/rivale.js', essais = ['tests/prevoyance-171.test.mjs'];
const PC = 'src/interface/automates/politique-contact.js', scripte = ['tests/scriptes.test.mjs'], APPROCHE = 'if (bras.lieu >= 0 && libres > 0 && !memoire.sansCoupe && demander(vue, sortie, memoire, etendue(bras.lieu, W), DELAI_BRAS)) { libres--; memoire.approches.push({ i: bras.lieu, vue: false, finie: -1 }); }';
const CA = 'src/interface/automates/coupe-affame.js', TR = 'src/logique/traiter.js', merci = ['tests/traiter.test.mjs'], vivre = ['tests/vivres-coeur-163.test.mjs'];
const OB = 'src/logique/lieux/objectifs.js', VE = 'src/interface/vue-ecran.js', fin = ['tests/objectifs.test.mjs'], carte = ['tests/fin-contact-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'elle ne se presse que par la faim', RI, 'if (reglee && (faim || (!servie(monde, org, corps) && pressee(monde, org)))) affamer(monde, T);', 'if (faim) affamer(monde, T);', essais],
  ['A2', 'servie, elle se presse encore', RI, '(!servie(monde, org, corps) && pressee(monde, org))', '(pressee(monde, org))', essais],
  ['A3', 'un Appel de l\'autre chez lui la presse', RI, 'gisementRevele(monde, k, org) && deSonCote(monde, org, f.x, f.y)) return true;', 'gisementRevele(monde, k, org)) return true;', essais],
  ['A4', 'un Appel de l\'autre dans le vide la presse', RI, 'if (f.reste > 0 && dx * dx + dy * dy <= R * R && gisementRevele', 'if (f.reste > 0 && gisementRevele', essais],
  ['A5', 'le bord du flocon oublié', RI, 'R = f.rayon + CONDUITE.cote;', 'R = f.rayon;', essais],
  ['A6', 'un flocon vidé la presse', RI, 'if (f.reste > 0 && dx * dx', 'if (dx * dx', essais],
  ['A7', 'une bouchée compte pour un flocon', RI, 'sousElle(monde, Gs[k], org.id, corps) > CONDUITE.bouchee) n++;', 'sousElle(monde, Gs[k], org.id, corps) > 0) n++;', essais],
  ['A8', 'une épingle qu\'elle ne voit pas la presse', RI, ' || org.revele[I[a].y * monde.L + I[a].x] !== 1) continue;', ') continue;', essais],
  ['A9', 'un flocon qu\'elle ne connaît pas la presse', RI, 'dx * dx + dy * dy <= R * R && gisementRevele(monde, k, org) &&', 'dx * dx + dy * dy <= R * R &&', essais],
  ['A10', 'une Morsure ou un Tenir la presse', RI, 'if (I[a].type > TYPE_ETENDUE || org', 'if (org', essais],
  ['A11', 'à égale distance, elle se presse', RI, 'return loinDuCoeur(monde, org, x, y) < ux', 'return loinDuCoeur(monde, org, x, y) <= ux', essais],
  ['A12', 'son cœur le plus loin compte, non le plus proche', RI, 'if (d < m) m = d;\n  }\n  return m;', 'if (m === LOIN || d > m) m = d;\n  }\n  return m;', essais],
  ['A13', 'le cœur d\'un bout délié la rapproche', RI, 'if (!coeurCompte(cs, h)) continue;\n    const c = cs[h].cellule, dx', 'if (cs[h].cellule < 0) continue;\n    const c = cs[h].cellule, dx', essais],
  ['A14', 'ce que mange un lambeau la sert', RI, 'sousElle(monde, Gs[k], org.id, corps) > CONDUITE.bouchee', 'sousElle(monde, Gs[k], org.id, 0) > CONDUITE.bouchee', essais],
  ['A15', 'le lieu ne donne plus le départ du joueur', 'src/logique/lieux/charger.js', '  if (d.conduite === 1) L.departJoueur = { x: d.depart.x, y: d.depart.y };\n', '', essais],
  ['A16', 'l\'Appel d\'une autre rivale la presse', RI, 'if (!O[q] || !O[q].joueur || O[q].n === 0) continue;', 'if (!O[q] || q === org.id || O[q].n === 0) continue;', essais],
  ['A17', 'seule sa première épingle la presse', RI, 'if (I[a].type > TYPE_ETENDUE || org.revele', 'if (a > 0) break; if (I[a].type > TYPE_ETENDUE || org.revele', essais],
  ['C1', 'elle dépense son dernier Appel', RI, 'if (libre && !garde && notionOuverte', 'if (libre && notionOuverte', essais],
  ['C2', 'affamée, elle garde encore', RI, 'const garde = reglee && !faim && ', 'const garde = reglee && ', essais],
  ['C3', 'mal servie, elle garde encore', RI, 'jetonsDisponibles(org) < 2 && servie(monde, org, corps);', 'jetonsDisponibles(org) < 2;', essais],
  ['C4', 'un jeton promis à une annonce passe pour gardé', RI, 'const garde = reglee && !faim && jetonsDisponibles(org) < 2', 'const garde = reglee && !faim && org.etat.jetons.filter(j => j.etat === LIBRE).length < 2', essais],
  ['C5', 'l\'Appel gardé retient aussi ses Morsures', RI, "if (nAdv > 0 && libre && !estLichen(org) && notionOuverte(monde, 'morsure')", "if (nAdv > 0 && libre && !garde && !estLichen(org) && notionOuverte(monde, 'morsure')", essais],
  ['D1', 'le Scripté ne s\'approche plus du bras', PC, `  ${APPROCHE}\n`, '', scripte],
  ['D2', 'l\'approche ne compte pas son jeton', PC, APPROCHE, APPROCHE.replace(' libres--;', ''), scripte],
  ['D3', 'au carrefour, aucun premier trait', PC, "bras = { etat: 'nourri', ...coupeQuiPrive(vue, vu, distances, vaine) };", ';', scripte],
  ['D4', 'il s\'approche d\'un bras qui ne mène à rien', CA, 'if (n >= tous || n > restentLieu) continue;', 'if (n > restentLieu) continue;', scripte],
  ['D5', 'au carrefour, il ne s\'approche pas', CA, 'distances[j]; lieu = j; restentLieu = n; }', 'distances[j]; restentLieu = n; }', scripte],
  ['D6', 'privé de la coupe, il s\'approche quand même d\'un bras', PC, 'if (bras.lieu >= 0 && libres > 0 && !memoire.sansCoupe && demander', 'if (bras.lieu >= 0 && libres > 0 && demander', scripte],
  ['D7', 'l\'approche redemandée sans délai', PC, 'etendue(bras.lieu, W), DELAI_BRAS)) {', 'etendue(bras.lieu, W), 0)) {', scripte],
  ['D8', 'il presse son cœur alors qu\'il a un bras à rejoindre', PC, "if (bras.lieu < 0 && bras.coupe === null && bras.etat !== 'affame') presser", "if (bras.coupe === null && bras.etat !== 'affame') presser", scripte],
  ['E1', 'un cœur provisoire compte toujours', TR, "if (coeurs[h].provisoire !== 1) return true;", 'return true;', merci],
  ['E2', 'seul, un cœur provisoire ne compte jamais', TR, 'if (coeurs[h].provisoire !== 1) return true;', 'return coeurs[h].provisoire !== 1;', merci],
  ['E3', 'la garde ne vaut que pour le joueur', TR, 'compte = coeurCompte(coeurs, h);', 'compte = !O[q].joueur || coeurCompte(coeurs, h);', merci],
  ['E4', 'le siège compte un cœur provisoire', TR, 'const siege = presse === 0 && compte && siegeOuvert', 'const siege = presse === 0 && siegeOuvert', merci],
  ['E5', 'un compte commencé garde sa ligne', TR, 'if (c < 0 || proprio[c] !== q) continue;\n      for (let o', 'if (!compte || proprio[c] !== q) continue;\n      for (let o', merci],
  ['E6', 'ses vivres comptent le cœur d\'un bout délié', RI, 'if (!coeurCompte(cs, h)) continue;\n    const c = monde.corps', 'if (cs[h].cellule < 0) continue;\n    const c = monde.corps', vivre],
  ['E7', 'le champ 51 montre le cœur d\'un bout délié', 'src/logique/trame.js', '    if (!coeurCompte(cs, h)) continue;\n    let p = 0;', '    if (cs[h].cellule < 0) continue;\n    let p = 0;', vivre],
  ['E8', 'le voyant de siège lit le cœur d\'un bout délié', TR, 'if (coeurCompte(cs, h)) { vivants++;', 'if (cs[h].cellule >= 0) { vivants++;', vivre],
  ['F1', 'une rivale sans cœur tient encore', OB, ' || sansCoeur(az);', ';', fin],   // (motif refondu, décision 262)
  ['F2', 'un cœur provisoire ne la garde pas en jeu', OB, 'if (cs[h].cellule >= 0) return false;\n  return true;', 'if (cs[h].cellule >= 0 && cs[h].provisoire !== 1) return false;\n  return true;', fin],
  ['F3', 'le cœur mort efface le choix fait', VE, 'else if (s.coeur && s.choix === null) s.choix', 'else if (s.coeur) s.choix', carte],
  ['F4', 'un cœur jamais lu passe pour mort', VE, 'else if (s.coeur && s.choix === null) s.choix', 'else if (s.choix === null) s.choix', carte],
  ['F5', 'la campagne croit vivante une Azur sans cœur', 'src/jeu/partie.js', 'if (o.n === 0 || sansCoeur(o)) return', 'if (o.n === 0) return', ['tests/carnet-acte1.test.mjs']],
  ['F6', 'un seul pas de siège, et la carte parle de faim', 'src/interface/textes/fins.js', "(choix === 'coeurMort' && azur.serie >= azur.pas)", "choix === 'coeurMort'", carte],
  ['G1', 'le flocon du joueur lui fait encore envie', RI, 'if (reglee && chezElle < CONDUITE.sources) dAbordChezElle(monde, org, T);', '', essais],
  ['G2', 'servie chez elle, elle n\'en sort jamais', RI, 'if (reglee && chezElle < CONDUITE.sources) dAbord', 'if (reglee) dAbord', essais],
  ['G3', 'un flocon appelé n\'est pas compté', RI, 'if (reglee && (pris || mange) && deSonCote', 'if (reglee && mange && deSonCote', essais],
  ['G4', 'un flocon mangé n\'est pas compté', RI, 'if (reglee && (pris || mange) && deSonCote', 'if (reglee && pris && deSonCote', essais],
  ['G5', 'un flocon du joueur compte pour un des siens', RI, 'if (reglee && (pris || mange) && deSonCote(monde, org, f.x, f.y)) chezElle++;', 'if (reglee && (pris || mange)) chezElle++;', essais],
  ['G6', 'un flocon appelé où elle le sent n\'est pas compté', RI, '{ if (deSonCote(monde, org, t.cx, t.cy)) chezElle++; continue; }', 'continue;', essais],
  ['G7', 'un flocon chez elle, sans envie, retient quand même', RI, 'envie = vaManger(c) && c.U > 0 && deSonCote', 'envie = vaManger(c) && deSonCote', essais],
  ['G8', 'ce qu\'elle sent ne passe pas devant et n\'est pas retenu', RI, 'const vaManger = c => c.genre === G.appelGisement || c.genre === G.appelFlair;', 'const vaManger = c => c.genre === G.appelGisement;', essais],
  ['G9', 'ses autres gestes sont retenus aussi', RI, 'if (vaManger(c) && c.U > 0 && !deSonCote(monde, org, c.x, c.y)) c.U = 0;', 'if (c.U > 0 && !(vaManger(c) && deSonCote(monde, org, c.x, c.y))) c.U = 0;', essais],
  ['G10', 'un flocon senti compte à sa vraie place, qu\'elle n\'a pas vue', RI, '{ if (deSonCote(monde, org, t.cx, t.cy)) chezElle++; continue; }', '{ if (deSonCote(monde, org, f.x, f.y)) chezElle++; continue; }', essais],
  ['G11', 'un seul flocon de l\'autre côté attend', RI, 'if (vaManger(c) && c.U > 0 && !deSonCote(monde, org, c.x, c.y)) c.U = 0;', 'if (vaManger(c) && c.U > 0 && !deSonCote(monde, org, c.x, c.y)) { c.U = 0; break; }', essais],
  ['H1', 'elle appelle un flocon qu\'elle tient déjà', RI, ' || dejaTenue(monde, org, v % L, (v - v % L) / L, TYPE_GISEMENT)) continue;', ') continue;', essais],
  ['H2', 'touché d\'une cellule, il n\'est plus une cible', RI, 'dejaTenue(monde, org, v % L, (v - v % L) / L, TYPE_GISEMENT)) continue;', 'tient(monde, f, o)) continue;', essais],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-171.mjs <copie> [--json] [--seules=A1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-171 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
