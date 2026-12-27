// PLASMODE v2 — les mutations du lot T2b-19, « les panneaux en mots » (décision 249 c du cahier du J3, § 0.131 ; docs/v2/s1/lot-t2b-19.md), sur le modèle de mutations-t2b18.mjs.
// A : les vivres de son cœur ; B : le Trésor au téléphone ; C : la Lame sans Appel libre ; D : ce qu'Azur t'a pris ; E : « Cœur repu » ; F : l'enceinte et la chair sombre ; G : « Trésor plein » ; H : un flocon
// vide ; I : les deux traits bleus et la vitesse nulle. Une mutation par règle. Relevé : docs/v2/s1/releves/t2b19-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b19.mjs <copie> [--json] [--seules=A1,B2,…]
//         node tools/sondes/mutations-t2b19.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const A1 = 'src/interface/textes/acte1.js', GA = 'src/interface/textes/gain.js', GI = 'src/interface/gain.js', EV = 'src/interface/textes/eveil.js', OR = 'src/interface/textes/ordres.js', RE = 'src/interface/textes/ressenti.js', TS = 'src/interface/textes/signes.js',
  HU = 'src/interface/hud.js', BA = 'src/interface/barre.js', E2 = 'src/interface/ecran-j2.js', SI = 'src/interface/signes.js', PR = 'src/interface/premieres.js', VU = 'src/interface/vue-ecran.js', lot = ['tests/panneaux-249.test.mjs'];

const MUTATIONS = [
  ['A1', 'le panneau dit encore « Son cœur mange : encore 406 S »', A1, 'aManger = mange => `Azur a ${resteAManger(mange)}`;', 'aManger = mange => `Son cœur mange : encore ${mange}\\u00a0S`;', lot],
  ['A2', 'le reste perd « à manger »', A1, 'const resteAManger = mange => `encore ${mange}\\u00a0S à manger`', 'const resteAManger = mange => `encore ${mange}\\u00a0S`', lot],
  ['A3', 'un cœur hors de vue garde le moyen, et perd « pas en vue »', A1, '`${cache ? COEUR_PAS_EN_VUE : `${OBJECTIFS_PANNEAU.rivale.condition}.`} ${aManger(mange)}.`', '`${OBJECTIFS_PANNEAU.rivale.condition}. ${aManger(mange)}.`', lot],
  ['A4', 'au téléphone, un cœur hors de vue ne se dit plus', A1, 'cache ? `Cœur hors de vue, ${resteAManger(mange)}` : aManger(mange)', 'aManger(mange)', lot],
  ['A5', 'un flocon trouvé reste « un flocon de plus »', A1, '`Azur a trouvé un flocon : ${mange}\\u00a0S à manger`', '`Son cœur a un flocon de plus : encore ${mange}\\u00a0S`', lot],
  ['A6', 'le nombre d\'un flocon trouvé quitte son S à la ligne', A1, '`Azur a trouvé un flocon : ${mange}\\u00a0S à manger`', '`Azur a trouvé un flocon : ${mange} S à manger`', lot],
  ['A7', 'le sucre de plus reste « couvre plus de sucre »', A1, '`Azur s\'étend : ${resteAManger(mange)}`', '`Azur couvre plus de sucre : ${resteAManger(mange)}`', lot],
  ['A8', 'son cœur « mange de nouveau »', A1, '`Azur a de nouveau ${mange}\\u00a0S à manger`', '`Son cœur mange de nouveau : encore ${mange}\\u00a0S`', lot],
  ['A9', 'sa feuille garde l\'ancien tour', A1, ': \'aux bouts du filet bleu\'} : ${resteAManger(mange)}.`', ': \'aux bouts du filet bleu\'} : encore ${mange}\\u00a0S.`', lot],
  ['B1', 'au téléphone, la ligne perd le mot Trésor', GA, '? 0 : sens](nombre));', '? 0 : sens](nombre)).slice(etroit ? 7 : 0);', lot],
  ['B2', '« monte à 0 » s\'écrit', GA, ' || (sens === SENS_TRESOR.monte && nombre.startsWith(\'0 \'))', '', lot],
  ['B3', 'une baisse à 0 se tait aussi', GA, '(sens === SENS_TRESOR.monte && nombre.startsWith(\'0 \'))', 'nombre.startsWith(\'0 \')', lot],
  ['B4', 'au téléphone, la ligne dit aussi où va le gain, qui a la sienne', GA, '(etroit && senSansJauge(sens)) || ', '', lot],
  ['B5', 'dix se prend pour zéro', GA, 'nombre.startsWith(\'0 \')', 'nombre.includes(\'0 \')', lot],
  ['C1', 'la case garde son dessin sans compte', BA, 'f.signe.textContent = prive.compte; ', '', lot],
  ['C2', 'l\'Appel venu, son dessin ne revient pas', BA, 'else { dessiner(document, f.signe, f.c.signe); if', 'else { if', lot],
  ['C3', 'son compte ne passe pas à la barre', E2, 'm.propose ?? null, m.bandeau?.attente ?? -1);', 'm.propose ?? null);', lot],
  ['C4', 'un Appel qu\'un autre attend compte pour libre', HU, 'f >= 0 && vue.jetons[b + JE_X] < 0 && (fin < 0', 'f >= 0 && (fin < 0', lot],
  ['C5', 'le verrou le plus lointain, non le plus proche', HU, '(fin < 0 || f < fin)) fin = f;', '(fin < 0 || f > fin)) fin = f;', lot],
  ['C6', 'la seconde entamée se perd', HU, 'Math.max(0, Math.ceil((fin - vue.tic) / 10)) | 0;', 'Math.max(0, Math.floor((fin - vue.tic) / 10)) | 0;', lot],
  ['C7', 'sans verrou, « 0 s »', OR, '(attente >= 0 ? ATTENTES', '(attente >= -1 ? ATTENTES[Math.max(0, attente)] ?? ATTENTES', lot],
  ['C8', 'le lecteur d\'écran n\'entend plus pourquoi', BA, ' f.b.setAttribute(\'aria-label\', prive.nom); }', ' }', lot],
  ['C9', 'le lecteur d\'écran l\'entend encore, l\'Appel venu', BA, 'dessiner(document, f.signe, f.c.signe); if (typeof f.b.removeAttribute === \'function\') f.b.removeAttribute(\'aria-label\'); }', 'dessiner(document, f.signe, f.c.signe); }', lot],
  ['C10', 'la ligne du bas ne dit plus jusqu\'à quand', OR, 'texte: lameSansAppel(attente).aide', 'texte: LAME_SANS_APPEL.aide', lot],
  ['C11', 'le compte garde la place d\'un dessin de 22 px', BA, 'attribut(f.signe, \'data-compte\', prive !== null ? \'1\' : \'0\');', 'attribut(f.signe, \'data-compte\', \'1\');', lot],
  ['D1', '« Échanges » revient', HU, 'nutrimentsEnJeu(vue) >= 2 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', 'nutrimentsEnJeu(vue) >= 1 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', lot],
  ['D2', 'à l\'acte II, un Troc est « pris »', HU, 'nutrimentsEnJeu(vue) >= 2 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', 'nutrimentsEnJeu(vue) >= 3 ? ADDITION_NOMMEE(r, e, p, x) : ADDITION_DITE', lot],
  ['D3', 'le mot dit l\'inverse', GA, 'x > 0 ? echangesAvec(souche).pris : echangesAvec(souche).cede', 'x < 0 ? echangesAvec(souche).pris : echangesAvec(souche).cede', lot],
  ['D4', 'rien de pris s\'écrit « ± 0 »', GA, '(x === 0 ? \'\' : I(`${majuscule(x > 0', '(x === 0.5 ? \'\' : I(`${majuscule(x > 0', lot],
  ['D5', 'de deux rivales, l\'écran en nomme une', VU, 'if (qui !== 0) return 0; qui', 'qui', lot],
  ['D6', 'le terme vide garde son point', EV, '${dernier === \'\' ? \'\' : ` · ${dernier}`}', ' · ${dernier}', lot],
  ['D7', 'une perte se lit au mauvais nombre', HU, 'termeEchanges((q - souche) / 8, souche)', 'termeEchanges(Math.trunc(q / 8), souche)', lot],
  ['E1', 'le bandeau du téléphone redit « Cœur repu »', HU, '  b.alterne = delies < 1 ? null :', '  b.alterne = delies < 1 ? (premier >= 0 && coeurRepu(vue, premier) ? \'Cœur repu\' : null) :', lot],
  ['E2', 'la bulle garde « Cœur repu »', A1, '`Ton Trésor est plein, ton cœur n\'en prend plus. Touche', '`Cœur repu : ton Trésor est plein, ton cœur ne tire plus. Touche', lot],
  ['F1', 'le bord du plat compte pour l\'enceinte', SI, 'if (dedans[i] === MUR_INTERIEUR) enceinte.push(i);', 'if (P[i] === PROPRIO_MUR) enceinte.push(i);', lot],
  ['F2', 'le mur le plus loin, non le plus proche', SI, 'if (d < mieux && ici(murVu', 'if ((la < 0 || d > mieux) && ici(murVu', lot],
  ['F3', 'un mur sous un panneau parle', SI, 'if (dehors(p.x, p.y, 0, 0) || touche(o, p.x, p.y, panneaux)) return null; o.x = p.x;', 'if (dehors(p.x, p.y, 0, 0)) return null; o.x = p.x;', lot],
  ['F4', 'l\'enceinte parle pendant que le carnet parle', PR, '((k === ODEUR || k === MUR) && !calme)', '(k === ODEUR && !calme)', lot],
  ['F5', 'l\'enceinte passe devant l\'épingle bleue', PR, '\'coeurPerdu\', \'ordreAzur\', \'grise\', \'odeur\', \'mur\'].map(', '\'coeurPerdu\', \'mur\', \'ordreAzur\', \'grise\', \'odeur\'].map(', lot],
  ['F6', 'la chair sombre n\'a pas de première phrase', SI, 'premiers[GRISE] = laGrise();', '', lot],
  ['F7', 'revenue à son cœur, elle se dit encore coupée', SI, 'o === griseVue ? resteLa(o.wx, o.wy)', 'o === griseVue ? phraseReste(soucheDe(vue, vue.proprio[o.wy * vue.W + o.wx]), false)', lot],
  ['F8', 'une part tranchée qui porte un compte a deux phrases', SI, 'o === null || o.compte === true ? null : ici(griseVue', 'o === null ? null : ici(griseVue', lot],
  ['G1', '« dépense-le » revient', RE, 'I(`Trésor plein : ${DEPENSER[gestes[0]]()}`)', '`Trésor plein : dépense-le (${gestes.join(\', \')})`', lot],
  ['G2', 'le dernier geste, non le premier', RE, 'DEPENSER[gestes[0]]()', 'DEPENSER[gestes.at(-1)]()', lot],
  ['H1', 'un flocon vide garde sa part, et ne dit pas quoi faire', GA, 'c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && !c.hausse', 'c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && c.hausse', lot],
  ['H2', 'tout flocon qui baisse dit d\'en viser un autre', GA, 'c.famille === FAMILLES.flocon && c.etat === ETATS_FLOCON.vide && !c.hausse', 'c.famille === FAMILLES.flocon && !c.hausse', lot],
  ['H3', 'le flocon du départ garde son nom', GI, '    if (b < 0 || h < 0) return NOMS_FLOCON.un;', '    if (numero === depart) return NOMS_FLOCON.depart; if (b < 0 || h < 0) return NOMS_FLOCON.un;', lot],
  ['H4', 'celui d\'où tu es parti, sans côté qui le montre, perd son nom', GI, ': numero === depart ? NOMS_FLOCON.depart : riche(b)', ': riche(b)', lot],
  ['H5', 'le flocon sous ton cœur compte parmi ceux des côtés', GI, '!== VIDE && q !== b && G[q + GI_NUMERO] !== dessous && f(q) === f(b)', '!== VIDE && q !== b && f(q) === f(b)', lot],
  ['H6', '« ton flocon sous ton cœur »', GA, '${nom === NOMS_FLOCON.depart ? \'ton\' : \'le\'}', '${nom === NOMS_FLOCON.depart || nom === NOMS_FLOCON.sous ? \'ton\' : \'le\'}', lot],
  ['I1', 'les deux traits ne répondent pas', SI, 'barree(l) && aCote(x, y, barre.x0, barre.y0, barre.x1, barre.y1) <= 8 * e)', 'barree(l) && aCote(x, y, barre.x0, barre.y0, barre.x1, barre.y1) < 0)', lot],
  ['I2', 'ils répondent de loin', SI, 'barre.x1, barre.y1) <= 8 * e) return epingleLa', 'barre.x1, barre.y1) <= 200 * e) return epingleLa', lot],
  ['I3', 'les ciseaux ne nomment pas leurs traits', SI, ', trait: barree(q) });', ' });', lot],
  ['I4', 'ils les nomment quand la carte n\'en montre pas', SI, ', trait: barree(q) });', ', trait: true });', lot],
  ['I5', 'la vitesse nulle redevient « × 0 »', EV, 'VITESSE_NULLE = \'arrêt\';', 'VITESSE_NULLE = \'× 0\';', lot],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b19.mjs <copie> [--json] [--seules=A1,B2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b19 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
