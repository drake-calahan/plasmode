// PLASMODE v2 — les mutations de la décision 164, la réunion des deux lots de 163 : le toucher douteux (A), la Morsure hors de portée (B), la
// faim d'une coupe (C), les trois mots (D), les douze gardes de 163 que contre-163a (n2) a vues sans essai (E), et les corrections d'après la
// contre-épreuve (F : ses sept gardes sans essai, m1, puis les décisions 165 a, b et 168 a, b) ; docs/v2/s1/lot-164.md. Sur le modèle de mutations-163a.mjs.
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
const A2 = 'src/interface/textes/acte2.js', PA = 'src/interface/textes/parades.js', A1 = 'src/interface/textes/acte1.js', IN = 'src/logique/intention.js', PR = 'src/jeu/principal.js', OF = 'src/interface/offre.js', AN = 'src/interface/annonces.js', CN = 'src/interface/carnet.js', CQ = 'src/interface/ce-qui-a-compte.js', FI = 'src/interface/textes/fins.js';
const douteux = ['tests/douteux-164.test.mjs'], portee = ['tests/portee-164.test.mjs'], faim = ['tests/faim-coupee-164.test.mjs'], neuf = ['tests/vivres-coeur-163.test.mjs'], gardes = ['tests/gardes-164.test.mjs'], mots = ['tests/mots-164.test.mjs'], conduites = ['tests/conduite-s1.test.mjs'];
const gardesB = ['tests/gardes-164b.test.mjs'], glisser = ['tests/glisser-165.test.mjs'], compte163 = ['tests/compte-163.test.mjs'], delais = ['tests/delais-168.test.mjs'];
// (F1 à F3) deux lignes dont l'ordre compte
const SUIVRE = '  suivreCoupes(monde);   // (décision 164 c, à chaque tic : une coupe se voit au tic où elle prend, sous `conduite: 1`)\n';
const ANNONCES = '  suivreAnnonces(monde);   // (décision 215 d, avant ses échéances : une coupe se pare jusqu\'au tic où elle partirait)\n';
const DECIDER = '  // (dès l\'organisme 1 : deux rivales sauvages dans duelMiroir, lot R, tâche 6 ; deciderRivales ne joue que les rivales)\n  if (monde.tic % 10 === PHASE_RIVALES) deciderRivales(monde, monde.travail.decisionRivale);\n';
// (S1-2c2, réunies à la barre : la question que l'un ou l'autre recouvre revient ; forme d'avant : `return` seul)
const MOT_QUESTION = '      if (m !== null && m.c !== null) { questionGardee = q; toucherEtiquette(x, y, w); return; }\n', DOUTE_QUESTION = '      if (toucherDouteux(w, camera.echelle, choisir(vue, w, camera.echelle, aimant()).candidats, dansAnneau(x, y))) { questionGardee = q; return; }   // (164 a)\n';
const MOT_FEUILLE = '    if (toucherEtiquette(sx, sy, w, numero)) { if (feuille === null) direFermeture(sx, sy, mot, false); return; }\n    if (c !== undefined && c.genre === \'epingle\') { if (c.numero !== numero) (lireDispute(sx, sy, w, { candidats }, null) ?? effet(() => ouvrirFeuille(c, [c]))).faire(); else direFermeture(sx, sy, mot, false); return; }   // (260 e) le sol à côté d\'une autre : la loupe, comme au repos\n',
  DUE_FEUILLE = '    const due = attendueSous(w); if (due !== null) { ouvrirAttendue(due); garderSol(w, camera.echelle); return; }   // (T2b-11)\n', DOUTE_FEUILLE = '    if (toucherDouteux(w, camera.echelle, candidats, dansAnneau(sx, sy))) return;   // (164 a)\n';
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  ['A1', 'le toucher douteux pose l\'Appel, comme avant', CT, 'if (d !== null) return effet(() => ouvrirDouteuse(d, w, camera.echelle, tout.candidats));   // (164 a)', '', douteux],   // (motif refondu, décision 211 a : lireRien)
  ['A2', 'une question ou une feuille ouverte, il pose l\'Appel', CT, '    if (toucherDouteux(w, camera.echelle, candidats, dansAnneau(sx, sy))) return;   // (164 a)\n', '', douteux],
  ['A3', 'sous la loupe, il pose l\'Appel', CT, ' else if ((!choisi || choisi.genre === \'rivale\') && toucherDouteux(w, echelle, selection.candidats, false)) return;', ' else if (false) return;', douteux],
  ['A4', '[Appel au flocon] après [Morsure]', HU, "decisions[feuille.sol?.dabord === true ? 'unshift' : 'push']", "decisions['push']", douteux],
  ['A5', 'le bouton vise le centre du flocon, pas la cellule touchée', VI, 'cible: vue.proprio[sol.cible.y * vue.W + sol.cible.x] === PROPRIO_LIBRE ? sol.cible : celluleLibreDu(vue, sol.flocon), dabord: true', 'cible: celluleLibreDu(vue, sol.flocon), dabord: true', douteux],
  ['A6', 'le flocon n\'y passe plus avant elle : le glisser mord', VI, 'return v === null || v.flocon >= 0 ? null : v.rivale;', 'return v === null ? null : v.rivale;', douteux],
  ['A7', 'l\'automate ouvre la feuille sur la première cellule d\'Azur', EC, 'if (n > mieux) { mieux = n; m = j * C.W + i; }', 'if (m < 0) { mieux = n; m = j * C.W + i; }', douteux],
  ['A8', 'l\'automate ne fuit pas ton corps', EC, 'else if (p === JOUEUR) n -= 3 - Math.max(Math.abs(a), Math.abs(b));', '', douteux],
  ['B1', 'une portée inventée, plus longue que la règle', PM, 'PORTEE_MORSURE * PAS, 0);', '(PORTEE_MORSURE + 2) * PAS, 0);', portee],
  ['B2', 'une part détachée compte', PM, 'if (dedans[i] === 0 || !retenue(i)) continue;', 'if (dedans[i] === 0) continue;', portee],
  ['B3', 'le contact passe un coin fermé', PM, 'if (!ouvert(vue, x, y, d)) continue;', '', portee],
  ['B4', 'l\'aperçu ne le dit pas', HU, 'const defaut = e.fantome ? defautPortee(vue, e.fantome) : null;', 'const defaut = null;', portee],
  ['B5', 'la question ne le dit pas', HU, 'const d = defautPortee(vue, q); return d !== null', 'const d = null; return d !== null', portee],
  ['B6', 'Entrée confirme la Morsure perdue', CT, "bouton(tropLoin(vue, fantome) ? 'appelJusquici' : 'confirmer')", "bouton('confirmer')", portee],
  ['B7', '[Appel jusqu\'ici] ne se voit pas', J2, 'montrer(jusquici, loin);', 'montrer(jusquici, false);', portee],
  ['B8', 'l\'Appel vise une cellule que le corps n\'atteint pas', PM, '|| cible[i] >= LOIN || corps[i] >= LOIN) continue;', '|| cible[i] >= LOIN) continue;', portee],
  ['B9', 'la règle change sa portée seule', IN, 'if (dist[k] <= PORTEE_MORSURE * PAS) cou[k] |= bit;', 'if (dist[k] <= 2 * PAS) cou[k] |= bit;', portee],
  ['C1', 'une baisse du tiers l\'affame', RI, '2 * perte > f.avant', '3 * perte > f.avant', faim],
  ['C2', 'une petite perte l\'affame', RI, 'perte >= CONDUITE.perte && ', '', faim],
  ['C3', 'elle ne s\'en remet jamais', RI, 'f.bas = v >= f.bas + CONDUITE.regain ? -1 : Math.min(f.bas, v);', 'f.bas = Math.min(f.bas, v);', faim],
  ['C4', 'son plus bas ne la suit pas', RI, '-1 : Math.min(f.bas, v);', '-1 : f.bas;', faim],
  ['C5', 'partout, pas seulement sous conduite', RI, 'export function suivreCoupes(monde) {\n  if (!conduite(monde)) return;', 'export function suivreCoupes(monde) {', faim],
  ['C6', 'la coupe ne l\'affame pas', RI, 'return v <= CONDUITE.faim || org.etatJ2.faimCoupe.bas >= 0;', 'return v <= CONDUITE.faim;', neuf],
  ['C7', 'l\'écran ne le dit pas', TR, 'affamee(az, vivres(monde, az)) ? 1 : 0', 'vivres(monde, az) <= 200 ? 1 : 0', neuf],
  ['C8', 'sa conduite n\'en sait rien', RI, 'faim = reglee && affamee(org, vivresDe(monde, org, corps));', 'faim = reglee && vivresDe(monde, org, corps) <= CONDUITE.faim;', conduites],
  ['C9', 'ses vivres ne se notent pas à chaque tic', RE, '  suivreCoupes(monde);   // (décision 164 c', '  if (monde.tic % 60 === 0) suivreCoupes(monde);   // (décision 164 c', faim],
  ['D1', '« Pourquoi » vide', A1, 'pourquoi: [...paradeAnnonce(genre, libres, faim, coupe)],', 'pourquoi: [],', mots],
  ['D2', 'la parade sans regarder les Appels libres', PA, 'p[libres > 0 || p.length === 1 ? 0 : 1]', 'p[0]', mots],
  ['D3', '« affamé » toujours', A2, "g.faim === 0 ? 'Peu de sucre arrive à ton cœur' : 'Ton cœur a faim'", "'Ton cœur a faim'", mots],
  ['D4', 'le combat s\'écrit sur l\'annonce', RS, ' || coupeUne(o, ANNONCES)) return false;', ') return false;', mots],
  ['D5', 'l\'annonce cherchée ailleurs qu\'où elle est tracée', 'src/interface/annonces.js', 'o.y = p.y - HAUT_ANNONCE;', 'o.y = p.y + 3 * HAUT_ANNONCE;', mots],
  ['D6', 'elle vient manger, la feuille ne le dit pas', HU, 'faim: vientMangerLa(vue, l, souche)', 'faim: false', mots],
  ['E1', 'les mots de l\'écran du J2 ne se vident plus d\'une image à l\'autre (Z4)', J2, 'ctx.clearRect(0, 0, L, H); mots.vider();', 'ctx.clearRect(0, 0, L, H);', gardes],
  ['E2', 'la page ne donne pas les mots de l\'écran du J2 (Z12)', PR, 'controle.etiquettes(s.azur ?? null, s, ecranJ2 ? ecranJ2.mots() : null);', 'controle.etiquettes(s.azur ?? null, s, null);', gardes],
  ['E3', 'la page ne dit pas la pause aux puces (Z13)', PR, 'emergences.actives(vue, temps, ligne, etat.pause)', 'emergences.actives(vue, temps, ligne)', gardes],
  ['E4', 'un flocon couvert envoie l\'Appel vers un autre (Z23)', VI, '!== PROPRIO_LIBRE || gisementDe(vue, i) !== r) continue;', '!== PROPRIO_LIBRE || gisementDe(vue, i) < 0) continue;', gardes],
  ['E5', 'sous la loupe, la visée d\'avant (Z7)', CT, 'r = j2 && cede ? rivaleVisee(vue, w, echelle, aimant(), selection.candidats) : null;', 'r = null;', gardes],
  ['E6', 'pendant la question, le mot d\'autre chose ne répond pas (Z8)', CT, '      if (m !== null && m.c !== null) { questionGardee = q; toucherEtiquette(x, y, w); return; }\n', '', gardes],   // (S1-2c2 : la question y est gardée ; avant, `if (toucherEtiquette(x, y, w)) return;`)
  ['E7', 'un cœur provisoire paie la Poussée (Z10)', OF, ' && (C[c + CO_REPU] & REPU_PROVISOIRE) === 0) coeurs.push(c);', ') coeurs.push(c);', gardes],
  ['E8', '« couvert par » nomme toujours Azur (Z11)', VI, 'return REFUS_ECRAN.couvert + soucheDe(vue, org);', 'return REFUS_ECRAN.couvert + 2;', gardes],
  ['E9', 'un site ne passe plus avant elle (Z16)', VI, "'coeur', 'site', 'organe'", "'coeur', 'organe'", gardes],
  // (S1-2c3, 172 b, 2) forme d'avant de E10 : « la carte d'un mot ne se dit plus tenue (Z14) » (m.tenue de hud.js, retiré avec cette carte)
  ['E10', 'la carte de lecture du survol prend le doigt', HU, '.hud .menace.u1 { pointer-events: auto; touch-action: none; }', '.hud .menace.u1, .hud .carte { pointer-events: auto; touch-action: none; }', gardes],
  ['E11', 'l\'automate n\'essaie plus [Appel au flocon] (Z15)', EC, "&& !bouton('appel') && !bouton('appelFlocon'))", "&& !bouton('appel'))", gardes],
  ['E12', 'dans l\'anneau, le mot d\'une épingle nomme l\'anneau (Z18)', RS, 'a.r, alerte, true, null, court, p);', 'a.r, alerte, true, null, court);', gardes],
  ['F1', 'm1 : ses vivres notés après sa décision', RE, SUIVRE + ANNONCES + DECIDER, ANNONCES + DECIDER + SUIVRE, gardesB],
  ['F2', 'm1 : pendant la question, le doute lu avant le mot', CT, MOT_QUESTION + DOUTE_QUESTION, DOUTE_QUESTION + MOT_QUESTION, gardesB],
  ['F3', 'm1 : à la fermeture d\'une feuille, le doute lu avant le mot', CT, MOT_FEUILLE + DUE_FEUILLE + DOUTE_FEUILLE, DOUTE_FEUILLE + MOT_FEUILLE + DUE_FEUILLE, gardesB],   // (motif refondu, T2b-11 : l'épingle encore en pointillés se lit entre les deux)
  ['F4', 'm1 : le second cœur du joueur ne mord pas', PM, 'for (let c = 0; c < CO_LIGNES * CO_LARGEUR && relie > VOISINE; c += CO_LARGEUR)', 'for (let c = 0; c < CO_LARGEUR && relie > VOISINE; c += CO_LARGEUR)', gardesB],
  ['F5', 'm1 : les boîtes des annonces d\'avant restent', AN, 'return tronquer(sortie, n);', 'return sortie;', gardesB],
  ['F6', 'm1 : l\'Appel du doute part à l\'étendue', VI, "cible = appel !== null && appel.typeAppel === 'gisement' ? appel :", 'cible = appel !== null ? appel :', gardesB],
  ['F7', 'm1 : dans l\'anneau de son cœur, plus de doute', CT, 'tout.candidats, dansAnneau(sx, sy)); if (d !== null) return', 'tout.candidats, false); if (d !== null) return', gardesB],   // (motif refondu, décision 211 a : lireRien)
  ['F8', '165 a : au glisser, l\'épingle d\'Azur passe encore devant elle', VI, "candidats.filter(c => c.genre === 'epingle' && ", "candidats.filter(c => c.genre === 'epingleRivale' || c.genre === 'epingle' && ", glisser],
  ['F9', '165 a : au glisser, ton épingle ne passe plus devant elle', VI, "candidats.filter(c => c.genre === 'epingle' && ", 'candidats.filter(c => false && ', glisser],
  ['F10', '165 a : au toucher aussi, son épingle ne répond plus', CT, 'candidats, viser = rivaleVisee)', 'candidats, viser = rivaleGlissee)', glisser],
  ['F11', '165 b : un lambeau d\'elle tient un flocon', CQ, ' && C[CE_LARGEUR * i + CE_SAT] !== SAT_LAMBEAU) n++;', ') n++;', compte163],
  ['F12', '165 b : un flocon vide se compte à elle', CQ, 'else if (G[c + GI_RESTE] > 0 && elleTient(', 'else if (elleTient(', compte163],
  ['F13', '165 b : une cellule suffit à le tenir', CQ, 'return n >= TENU_MIN;', 'return n >= 1;', compte163],
  ['F14', '165 b : à égalité, la carte dit que tu en tenais plus', FI, 'if (compte.tiens <= compte.siens)', 'if (compte.tiens < compte.siens)', compte163],
  ['F15', '168 a : le conseil dit 10 s, quoi que dise la donnée', A1, 'dansSecondes(g.morsure)', 'dansSecondes(100)', delais],
  ['F16', '168 a : l\'annonce tombée, il compte encore', CN, 'if (!lue(couranteDef, g) && !couranteDef.grandeurs.includes(\'morsure\')) { courante = null; return; }', 'if (!lue(couranteDef, g)) { if (!couranteDef.grandeurs.includes(\'morsure\')) courante = null; return; }', delais],
  ['F17', '168 a : de deux Morsures annoncées, il dit la dernière', CN, 'if (reste === null || t < reste) reste = t;', 'if (reste === null || t > reste) reste = t;', delais],
  ['F18', '168 b : un bout délié se dit « ton corps ne la touche pas »', PM, "R.delie ? 'delie' : R.presque ? 'presque' : 'loin'", "R.presque ? 'presque' : 'loin'", portee],
  ['F19', '168 b : un bout délié qui ne la touche pas se dit délié', PM, 'R.delie = !R.touche && approche(vue, org, i => P[i] === JOUEUR, R.couloir) < relie;', 'R.delie = !R.touche && R.couloir.some((d, i) => d !== 0 && P[i] === JOUEUR);', portee],
  ['F20', '168 b : à l\'image ne compte pas, il faut que leurs cellules se touchent', PM, 'A_L_IMAGE = PORTEE_PEAU * PORTEE_PEAU;', 'A_L_IMAGE = 0;', portee],
  ['F21', '168 b : leurs peaux se touchent à travers la pierre', PM, 'loin < mieux && ouvert(vue, x1, y1, e) && vue.proprio', 'loin < mieux && vue.proprio', portee],
  ['F22', '168 b : ton corps en est aussi près, le bout délié parle quand même', PM, 'R.couloir) < relie;', 'R.couloir) <= relie;', portee],
  ['F23', '170 a : au glisser, ton cœur passe encore devant elle', VI, "candidats.filter(c => c.genre === 'epingle' && ", "candidats.filter(c => c.genre !== 'epingleRivale' && ", glisser],
  ['F24', '170 b : un coin fermé par une pierre passe pour un contact', PM, 'if (loin > VOISINE && loin <= A_L_IMAGE', 'if (loin <= A_L_IMAGE', portee],
  ['F25', '170 c : les flocons au présent', FI, 'tu tenais ${flocons(compte.tiens)}', 'tu tiens ${flocons(compte.tiens)}', compte163],
  ['F26', '170 h : une cellule libre entre eux se dit « Trop loin »', PM, "R.presque ? 'presque' : 'loin'", "'loin'", portee],
  ['F27', '170 h : un bout délié plus proche se dit « Presque »', PM, 'R.presque = !R.touche && !R.delie && relie < Infinity;', 'R.presque = !R.touche; R.delie = false;', portee],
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
