// PLASMODE v2 — les mutations de la décision 164, la réunion des deux lots de 163 : le toucher douteux (A), la Morsure hors de portée (B), la
// faim d'une coupe (C), les trois mots (D), et les douze gardes de 163 que contre-163a (n2) a vues sans essai (E) ; docs/v2/s1/lot-164.md. Sur le modèle de mutations-163a.mjs.
//
// Usage : node tools/sondes/mutations-164.mjs <copie> [--json] [--seules=A1,C2,…]
//         node tools/sondes/mutations-164.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt (git worktree add --detach …) ; le dépôt de la sonde lui-même est refusé (code
//   2). Code 1 si un motif manque ou se répète, ou si une mutation survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CT = 'src/interface/controle.js', VI = 'src/interface/visee.js', HU = 'src/interface/hud.js', J2 = 'src/interface/ecran-j2.js', LE = 'src/interface/lentilles.js', EC = 'src/interface/automates/ecran.js';
const PM = 'src/interface/portee-morsure.js', RI = 'src/logique/rivales/rivale.js', RE = 'src/logique/regles.js', TR = 'src/logique/trame.js', RS = 'src/interface/ressenti.js';
const A2 = 'src/interface/textes/acte2.js', PA = 'src/interface/textes/parades.js', A1 = 'src/interface/textes/acte1.js', IN = 'src/logique/intention.js', PR = 'src/jeu/principal.js', OF = 'src/interface/offre.js';
const douteux = ['tests/douteux-164.test.mjs'], portee = ['tests/portee-164.test.mjs'], faim = ['tests/faim-coupee-164.test.mjs'], neuf = ['tests/vivres-coeur-163.test.mjs'], gardes = ['tests/gardes-164.test.mjs'], mots = ['tests/mots-164.test.mjs'], conduites = ['tests/conduite-s1.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'le toucher douteux pose l\'Appel, comme avant', CT, '    if (toucherDouteux(w, camera.echelle, tout.candidats, dansAnneau(sx, sy))) return;   // (164 a)\n', '', douteux],
  ['A2', 'une question ou une feuille ouverte, il pose l\'Appel', CT, '    if (toucherDouteux(w, camera.echelle, candidats, dansAnneau(sx, sy))) return;   // (164 a)\n', '', douteux],
  ['A3', 'sous la loupe, il pose l\'Appel', CT, ' else if ((!choisi || choisi.genre === \'rivale\') && toucherDouteux(w, echelle, selection.candidats, false)) return;', ' else if (false) return;', douteux],
  ['A4', '[Appel au flocon] après [Morsure]', HU, "decisions[feuille.sol?.dabord === true ? 'unshift' : 'push']", "decisions['push']", douteux],
  ['A5', 'le bouton vise le centre du flocon, pas la cellule touchée', VI, 'cible: vue.proprio[sol.cible.y * vue.W + sol.cible.x] === PROPRIO_LIBRE ? sol.cible : celluleLibreDu(vue, sol.flocon), dabord: true', 'cible: celluleLibreDu(vue, sol.flocon), dabord: true', douteux],
  ['A6', 'le flocon n\'y passe plus avant elle : le glisser mord', VI, 'return v === null || v.flocon >= 0 ? null : v.rivale;', 'return v === null ? null : v.rivale;', douteux],
  ['A7', 'l\'automate ouvre la feuille sur la première cellule d\'Azur', EC, 'if (n > mieux) { mieux = n; m = j * C.W + i; }', 'if (m < 0) { mieux = n; m = j * C.W + i; }', douteux],
  ['A8', 'l\'automate ne fuit pas ton corps', EC, 'else if (p === JOUEUR) n -= 3 - Math.max(Math.abs(a), Math.abs(b));', '', douteux],
  ['B1', 'une portée inventée, plus longue que la règle', PM, 'PORTEE_MORSURE * PAS, false)', '(PORTEE_MORSURE + 2) * PAS, false)', portee],
  ['B2', 'une part détachée compte', PM, 'if (dedans[i] === 0 || !relie(i)) continue;', 'if (dedans[i] === 0) continue;', portee],
  ['B3', 'le contact passe un coin fermé', PM, 'if (ouvert(vue, x, y, d) && vue.proprio', 'if (vue.proprio', portee],
  ['B4', 'l\'aperçu ne le dit pas', HU, 'm.fantome = !e.fantome ? null : tropLoin(vue, e.fantome)\n', 'm.fantome = !e.fantome ? null : false\n', portee],
  ['B5', 'la question ne le dit pas', HU, 'tropLoin(vue, q) ? `${MORSURE_LOIN} · ${ETIQUETTES.annonceVerrou}` : ETIQUETTES.annonceVerrou', 'ETIQUETTES.annonceVerrou', portee],
  ['B6', 'Entrée confirme la Morsure perdue', CT, "bouton(tropLoin(vue, fantome) ? 'appelJusquici' : 'confirmer')", "bouton('confirmer')", portee],
  ['B7', '[Appel jusqu\'ici] ne se voit pas', J2, 'montrer(jusquici, loin);', 'montrer(jusquici, false);', portee],
  ['B8', 'l\'Appel vise une cellule que le corps n\'atteint pas', PM, '|| cible[i] >= LOIN || corps[i] >= LOIN) continue;', '|| cible[i] >= LOIN) continue;', portee],
  ['B9', 'la règle change sa portée seule', IN, 'if (dist[k] <= PORTEE_MORSURE * PAS) cou[k] |= bit;', 'if (dist[k] <= 2 * PAS) cou[k] |= bit;', portee],
  ['C1', 'une baisse du tiers l\'affame', RI, '2 * perte > f.avant', '3 * perte > f.avant', faim],
  ['C2', 'une petite perte l\'affame', RI, 'perte >= CONDUITE.perte && ', '', faim],
  ['C3', 'elle ne s\'en remet jamais', RI, 'f.bas = v >= f.bas + CONDUITE.regain ? -1 : Math.min(f.bas, v);', 'f.bas = Math.min(f.bas, v);', faim],
  ['C4', 'son plus bas ne la suit pas', RI, '-1 : Math.min(f.bas, v);', '-1 : f.bas;', faim],
  ['C5', 'partout, pas seulement sous conduite', RI, '  if (!conduite(monde)) return;\n  const O = monde.organismes;', '  const O = monde.organismes;', faim],
  ['C6', 'la coupe ne l\'affame pas', RI, 'return v <= CONDUITE.faim || org.etatJ2.faimCoupe.bas >= 0;', 'return v <= CONDUITE.faim;', neuf],
  ['C7', 'l\'écran ne le dit pas', TR, 'affamee(az, vivres(monde, az)) ? 1 : 0', 'vivres(monde, az) <= 200 ? 1 : 0', neuf],
  ['C8', 'sa conduite n\'en sait rien', RI, 'if (!affamee(org, vivresDe(monde, org, corps))) return;', 'if (vivresDe(monde, org, corps) > CONDUITE.faim) return;', conduites],
  ['C9', 'ses vivres ne se notent pas à chaque tic', RE, '  suivreCoupes(monde);   // (décision 164 c', '  if (monde.tic % 60 === 0) suivreCoupes(monde);   // (décision 164 c', faim],
  ['D1', '« Pourquoi » vide', A1, 'pourquoi: [...paradeAnnonce(genre, libres, faim)],', 'pourquoi: [],', mots],
  ['D2', 'la parade sans regarder les Appels libres', PA, 'p[libres > 0 || p.length === 1 ? 0 : 1]', 'p[0]', mots],
  ['D3', '« affamé » toujours', A2, "g.faim === 0 ? '' : ' affamé'", "' affamé'", mots],
  ['D4', 'le combat s\'écrit sur l\'annonce', RS, 'for (const a of annonces) if (coupent(o, a)) return false;', '', mots],
  ['D5', 'l\'annonce cherchée ailleurs qu\'où elle est tracée', 'src/interface/annonces.js', 'o.y = p.y - HAUT_ANNONCE;', 'o.y = p.y + 3 * HAUT_ANNONCE;', mots],
  ['D6', 'elle vient manger, la feuille ne le dit pas', HU, 'faim: vientMangerLa(vue, l, souche)', 'faim: false', mots],
  ['E1', 'les mots de l\'écran du J2 ne se vident plus d\'une image à l\'autre (Z4)', J2, 'ctx.clearRect(0, 0, L, H); mots.vider();', 'ctx.clearRect(0, 0, L, H);', gardes],
  ['E2', 'la page ne donne pas les mots de l\'écran du J2 (Z12)', PR, 'controle.etiquettes(s.azur ?? null, s, ecranJ2 ? ecranJ2.mots() : null);', 'controle.etiquettes(s.azur ?? null, s, null);', gardes],
  ['E3', 'la page ne dit pas la pause aux puces (Z13)', PR, 'emergences.actives(vue, temps, ligne, etat.pause)', 'emergences.actives(vue, temps, ligne)', gardes],
  ['E4', 'un flocon couvert envoie l\'Appel vers un autre (Z23)', VI, '!== PROPRIO_LIBRE || gisementDe(vue, i) !== r) continue;', '!== PROPRIO_LIBRE || gisementDe(vue, i) < 0) continue;', gardes],
  ['E5', 'sous la loupe, la visée d\'avant (Z7)', CT, "const r = j2 && (!choisi || choisi.genre === 'rivale') ? rivaleVisee(vue, w, echelle, aimant(), selection.candidats) : null;", 'const r = null;', gardes],
  ['E6', 'pendant la question, le mot d\'autre chose ne répond pas (Z8)', CT, '      if (m !== null) { questionGardee = q; toucherEtiquette(x, y, w); return; }\n', '', gardes],   // (S1-2c2 : la question y est gardée ; avant, `if (toucherEtiquette(x, y, w)) return;`)
  ['E7', 'un cœur provisoire paie la Poussée (Z10)', OF, ' && (C[c + CO_REPU] & REPU_PROVISOIRE) === 0) coeurs.push(c);', ') coeurs.push(c);', gardes],
  ['E8', '« couvert par » nomme toujours Azur (Z11)', VI, 'return REFUS_ECRAN.couvert + S[r * SO_LARGEUR + SO_SOUCHE];', 'return REFUS_ECRAN.couvert + 2;', gardes],
  ['E9', 'un site ne passe plus avant elle (Z16)', VI, "'coeur', 'site', 'organe'", "'coeur', 'organe'", gardes],
  ['E10', 'la carte d\'un mot ne se dit plus tenue (Z14)', HU, 'm.tenue = m.lecture !== null && e.lecture.tenue !== undefined;', 'm.tenue = false;', gardes],
  ['E11', 'l\'automate n\'essaie plus [Appel au flocon] (Z15)', EC, "&& !bouton('appel')) bouton('appelFlocon');", ") bouton('appel');", gardes],
  ['E12', 'dans l\'anneau, le mot d\'une épingle nomme l\'anneau (Z18)', RS, 'anneau.r, alerte, true, null, null, p);', 'anneau.r, alerte, true);', gardes],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-164.mjs <copie> [--json] [--seules=A1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-164 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
