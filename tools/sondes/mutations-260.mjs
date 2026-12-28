// PLASMODE v2 — les mutations de la passe des deux joueurs neufs sur T2b-2 (décision 260 a du cahier du J3 ; docs/v2/s1/lot-t2b-2.md, § 9), sur le modèle de mutations-t2b16.mjs.
// A : un ordre annulé à l'écran l'est dans la partie ; R : une menace datée chasse le refus, qui ne prend jamais le doigt ; M : aucun toucher muet ; H : le cœur d'Azur est dessiné sur son cœur ;
// K : une coupe réussie n'est pas refusée ; L : la ligne du bas dit maintenant. Relevé : docs/v2/s1/releves/t2b2-mutations-260.jsonl.
//
// Usage : node tools/sondes/mutations-260.mjs <copie> [--json] [--seules=A1,H2,…]
//         node tools/sondes/mutations-260.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CT = 'src/interface/controle.js', HU = 'src/interface/hud.js', EC = 'src/interface/ecran-j2.js', VE = 'src/interface/vue-ecran.js', SI = 'src/interface/signes.js', EG = 'src/interface/ecarter-gouttes.js', SE = 'src/interface/selection.js', LE = 'src/interface/lentilles.js',
  VI = 'src/interface/visee.js', CN = 'src/interface/carnet.js', LB = 'src/interface/ligne-bas.js', RE = 'src/interface/ressenti.js', MO = 'src/logique/monde.js', PA = 'src/jeu/partie.js', CO = 'src/logique/commandes.js', CP = 'src/logique/coupe.js', PR = 'src/jeu/principal.js',
  annule = ['tests/annule-260.test.mjs'], refus = ['tests/refus-260.test.mjs'], muets = ['tests/muets-260.test.mjs'], coeur = ['tests/coeur-azur-260.test.mjs'], coupe = ['tests/coupe-260.test.mjs'], ligne = ['tests/ligne-260.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // A : [Lever] une épingle « pas encore posée », et les autres ordres qui attendent leur tic
  ['A1', 'l\'ordre effacé de l\'image part quand même (la forme d\'avant)', CT, ' || !partis.includes(p) || !retirer(p.c)) return false;', ' || !partis.includes(p)) return false;', annule],
  ['A2', 'le journal garde l\'ordre repris', PA, '{ J.splice(k, 1); break; }', 'break;', annule],
  ['A3', 'la file vidée, son étape reste due', MO, 'attente.splice(k, 1); suivreFile(monde);', 'attente.splice(k, 1);', annule],
  ['A4', 'l\'Appel qu\'il prenait reste pris', CT, '    if (prendJeton(p.c)) enVol--;\n    compte[', '    compte[', annule],
  ['A5', 'l\'épingle levée pour lui ne revient pas', CT, '    reprendre(p.leve);\n    return true;', '    return true;', annule],
  ['A6', 'changée puis levée au même tic, les deux ordres partent', CT, 'if (change) oublierRemplacement(c.epingle);', '', annule],
  ['A7', 'Échap ne rend pas l\'épingle levée pour la Morsure', CT, 'else if (morsureDue) { reprendre(morsureDue.leve); morsureDue = null;', 'else if (morsureDue) { morsureDue = null;', annule],
  ['A8', 'la question propose une épingle dont un ordre prend déjà la place', CT, 'return enLevee(numero) || attendus.some(a => a.remplace === numero);', 'return enLevee(numero);', annule],
  ['A9', 'toutes prises, la question s\'ouvre vide', CT, "else if (appelsQuiRestent()) poserQuestion(c); else dire('sansJeton');", 'else poserQuestion(c);', annule],
  ['A10', 'une Route notée puis oubliée, l\'épingle levée pour elle part', CT, "if (a.etat === 'note') reprendre(du.leve);", '', annule],
  ['A11', 'la page des choix propose encore l\'épingle remplacée', HU, 'if (attendus[k].remplace === numero || (attendus[k]', 'if ((attendus[k]', annule],
  // R : une menace datée chasse tout refus, et un refus ne prend jamais le doigt
  ['R1', 'une menace qui arrive laisse le refus (la forme d\'avant)', CT, 'if (menaceArrivee(v, menacesVues) && (refus !== null || message !== null)) { oublierRefus(); message = null; }', '', refus],
  ['R2', 'une menace déjà là chasse tout, à chaque trame', VE, 'quand) <= 1)) return;\n    neuve = true;', 'quand) <= 1)) break;\n    neuve = true;', refus],
  ['R3', 'une menace qui change de cellule passe pour une autre', VE, '(avant[4 * k + 2] === ou || Math.abs(avant[4 * k + 3] - quand) <= 1)', 'avant[4 * k + 2] === ou', refus],
  ['R4', 'le bandeau du refus prend le doigt (la forme d\'avant)', HU, '.hud .menace.u1 { pointer-events: auto; touch-action: none; }', '.hud .menace.u1, .hud .refus > span { pointer-events: auto; touch-action: none; }', refus],
  ['R5', 'un refus né pendant une menace se pose sur elle', HU, 'm.refusEcarte = ligneRefus === null || m.refusMuet || surDisque(d, m.pouls ?? null) ? null : refusEcarte(d, ligneRefus, m.hautRefus, m.basPris, datees);', 'm.refusEcarte = null;', refus],
  ['R6', 'il laisse le mot, et couvre les ciseaux', HU, 'const MARGE_CISEAUX = 34;', 'const MARGE_CISEAUX = 0;', refus],
  ['R7', 'le bandeau garde sa première place', EC, ' || refusEcarte !== (m.refusEcarte ?? null) || refusPuces', ' || refusPuces', refus],
  // M : aucun toucher ne se perd sans un mot
  ['M1', 'sur Azur, ce qui était ouvert se ferme sans un mot (la forme d\'avant)', CT, ' else dire(`${mot}Ici`);', '', muets],
  ['M2', 'il promet un Appel là où le suivant n\'en poserait pas', CT, 'appelle = viseeSous(sx, sy) !== null) {', 'appelle = true) {', muets],
  ['M3', 'sur un mur, rien', CT, 'proprioSous(x, y) === PROPRIO_MUR) direSansCible(sx, sy); else dire(', 'proprioSous(x, y) === PROPRIO_MUR) return; else dire(', muets],
  ['M4', 'la Lame se range sans un mot', CT, "if (vue) direFermeture(g.x, g.y, 'lameRangee');", "if (vue && viseeSous(g.x, g.y) !== null) dire('lameRangee');", muets],
  ['M5', 'l\'aperçu se ferme sans un mot', CT, "if (vue) direFermeture(g.x, g.y, 'apercuFerme');", "if (vue && viseeSous(g.x, g.y) !== null) dire('apercuFerme');", muets],
  ['M6', 'la question ouverte avale le toucher', CT, "enPartance(c.numero)) { question = q; dire('questionDabord'); return; }", 'enPartance(c.numero)) { question = q; return; }', annule],
  ['M7', 'l\'épingle de la feuille, touchée de nouveau, la ferme sans un mot', CT, 'ouvrirFeuille(c, [c]))).faire(); else direFermeture(sx, sy, mot, false); return; }', 'ouvrirFeuille(c, [c]))).faire(); return; }', muets],
  // H : son losange est sur son cœur, et le reste s'écarte
  ['H1', 'le losange se met à 60 px de son cœur (la forme d\'avant)', SI, 'o.dx = o.dy = 0; o.x = o.ax;', 'o.dx = 60; o.dy = 0; o.x = o.ax + 60;', coeur],
  ['H2', 'aucune goutte ne s\'écarte', SI, 'ecarterGouttes(camera, vue, etat, la, r, e);', 'ecarterGouttes(camera, vue, etat, -1, r, e);', coeur],
  ['H3', 'un ordre en attente reste sur lui', EG, 'for (let k = 0; k < A.length; k++) goutte(A[k].x, A[k].y, false);', '', coeur],
  ['H4', 'un ordre qui part reste sur lui', EG, 'if (J === undefined) goutte(P[k].x, P[k].y, false); else for', 'if (J !== undefined) for', coeur],
  ['H5', 'les jalons d\'une Route restent sur lui', EG, 'else for (let j = 0; j < J.length; j++) goutte(J[j][0], J[j][1], true);', '', coeur],
  ['H6', 'une goutte écartée se pose sur une autre', EG, ' || surUneAutre(k, x, y, R)) continue;', ') continue;', coeur],
  ['H7', 'posée sur son cœur même, l\'épingle va de côté', EG, 'y0 = x0 === 0 && py[k] === 0 ? -R : py[k];', 'y0 = py[k];', coeur],
  ['H8', 'le doigt cherche l\'épingle écartée à sa cellule', SE, 'if (k >= 0) { ECART[0] -=', 'if (k > 1e9) { ECART[0] -=', coeur],
  ['H9', 'la toile la dessine à sa cellule', LE, '    if (camera.ecarts) placerGoutte(camera, P[b + EP_X], P[b + EP_Y], p);', '', coeur],
  ['H10', 'aucun fil ne la tient à sa cellule', LE, 'o.trace = K.x[k] !== K.cx || K.y[k] !== K.cy;', 'o.trace = false;', coeur],
  ['H11', 'le doigt sur le losange trouve l\'épingle d\'abord', CT, '&& surLosange(w) ? coeurAzur(vue) : -1;', '&& surLosange(w) ? -1 : -1;', coeur],
  ['H12', 'il paraît sous un mot, qui garde sa seconde', SI, ' && !surLui(x, y, o.l, o.h) && Math.hypot(', ' && Math.hypot(', coeur],
  ['H13', 'pressé, ses parts dorées ne comptent pas dans sa place', SI, ' + (presse ? 7 * e : 0);', ';', coeur],
  ['H14', 'au bord de l\'écran, il se tait', SI, 'o.montree = !dehors(o.x, o.y, 0, 0) &&', 'o.montree = !dehors(o.x, o.y, 4 * o.l, 4 * o.h) &&', coeur],
  ['H15', 'il se trace sur un panneau', SI, ' && !sousPanneau(o.x, o.y); o.proche', '; o.proche', coeur],
  ['H16', 'les autres signes se tracent par-dessus lui', SI, '    if (lui !== null && lui.montree) pastille(ctx, lui);   // (260 a, 4) par-dessus tout\n', '', coeur],
  ['H17', 'la page ne le dit pas à la carte', PR, 'const coeurLa = signesMontres && ecarterDuCoeur(', 'const coeurLa = signesMontres && Boolean(', coeur],
  ['H18', 'la zone d\'une épingle Tenir part avec sa goutte', LE, '    centreDans(camera, P[b + EP_X], P[b + EP_Y], p);\n    if (P[b + EP_TYPE] === TYPES_EPINGLE.tenir', '    placerGoutte(camera, P[b + EP_X], P[b + EP_Y], centreDans(camera, P[b + EP_X], P[b + EP_Y], p));\n    if (P[b + EP_TYPE] === TYPES_EPINGLE.tenir', coeur],
  // K : une coupe qui a pris une cellule n'est pas refusée
  ['K1', 'ta coupe arrêtée au bord de ton cœur est refusée (la forme d\'avant)', CO, 'if (partiel === 1 && cellules === 0) refuser(', 'if (partiel === 1) refuser(', coupe],
  ['K2', 'ta coupe chez Azur, arrêtée au bord du sien, aussi', CP, '&& partiel === 1 && cellules === 0) refuser(', '&& partiel === 1) refuser(', coupe],
  ['K3', 'une coupe vaine n\'est plus refusée', CP, 'if (aEntailler === 0 && partiel === 1 && cellules === 0) refuser(', 'if (false) refuser(', coupe],
  // L : la ligne du bas
  ['L1', 'une phrase peut attendre une minute', CN, 'export const PERIME = 60;', 'export const PERIME = 600;', ligne],
  ['L2', 'une phrase qui a une vérité vieillit aussi', CN, 'a.tient === undefined && tic !== null && a.tic', 'tic !== null && a.tic', ligne],
  ['L3', 'une phrase qui n\'est plus vraie sort', CN, 'while (perimee(a) || a.tient?.() === false);', 'while (perimee(a));', ligne],
  ['L4', 'à l\'écran, son nombre ne bouge plus', CN, 'passer(t); if (neuve) relire(); return', 'passer(t); return', ligne],
  ['L5', 'à sa sortie, elle dit le nombre de sa naissance', CN, 'tient: a.tient ?? TOUJOURS };\n    relire();', 'tient: a.tient ?? TOUJOURS };', ligne],
  ['L6', 'ce qui arrive à ton cœur attend derrière les autres', CN, 'a.grave === true ? file.findIndex(o => o.grave !== true) : -1;', '-1;', ligne],
  ['L7', 'cachée par une bulle, elle revient, si vieille soit-elle', CN, 'else if (perimee(courante.source)) finir(Math.min(t, courante.fin)); }', '}', ligne],
  ['L8', 'la bulle fermée, rien ne se relit', LB, 'depuis = null; c.reprendre?.(dessous(t)); }', 'depuis = null; }', ligne],
  ['L9', 'un aparté du carnet sort, si vieux soit-il', CN, 'const l = file.shift(); if (!sort(l)) { declenchees.delete(l.id); continue; }', 'const l = file.shift();', ligne],
  ['L10', 'tu, il ne se redira jamais', CN, 'if (!sort(l)) { declenchees.delete(l.id); continue; }', 'if (!sort(l)) continue;', ligne],
  ['L11', 'sa grandeur partie, la ligne garde son dernier nombre', CN, "if (!lue(couranteDef, g) && !couranteDef.grandeurs.includes('morsure')) { courante = null; return; }", '', ligne],
  ['L12', '« une plaie l\'arrête encore N » garde le N de sa naissance', RE, 'tient: () => celui() !== undefined, relire: () => ecrire(derniere, celui()) });', 'tient: () => celui() !== undefined });', ligne],
  ['L13', 'la ligne tue à la reprise se lit encore une image', LB, 'carnet.ligne();   // relue', 'dite;   // relue', ligne],
  ['L14', 'l\'annonce finie, l\'aparté qu\'elle cachait revient', CN, 'if (courante === null) c.reprendre?.(dessous(fin)); }', '}', ligne],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-260.mjs <copie> [--json] [--seules=C1,V2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-260 : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
