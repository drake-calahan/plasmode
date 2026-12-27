// PLASMODE v2 — les mutations du lot T2b-1d (décision 211 du cahier du J3, § 0.93 ; docs/v2/s1/lot-t2b-1d.md), sur le modèle de mutations-t2b1c.mjs.
// S : le trait au survol (211 a), ce qu'il montre, ce qu'il dit, quand il se tait et quand il se relit ; C : la carte de lecture ; M : les mots de la carte ne bougent pas sous la souris ; T : ses toiles, qui ne refont pas la carte.
// Relevé : docs/v2/s1/releves/t2b1d-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b1d.mjs <copie> [--json] [--seules=S1,C2,…]
//         node tools/sondes/mutations-t2b1d.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CO = 'src/interface/controle.js', LE = 'src/interface/lentilles.js', TO = 'src/interface/trace-ordres.js', SU = 'src/interface/survol.js', JP = 'src/jeu/principal.js', EJ = 'src/interface/ecran-j2.js', vu = ['tests/survol-211.test.mjs'];
const MUTATIONS = [
  // [id, nom, fichier, motif, remplacement, essais]
  // S : le trait au survol
  ['S1', 'à la souris, aucun trait avant le clic, comme avant', CO, "&& caseMaj !== null) ? 'survol' : null;", '&& caseMaj !== null) ? null : null;', vu],
  ['S2', 'Maj tenue, il promet l\'Appel que le clic ne posera pas', CO, "droit && !(majTenue && genre === 'souris' && caseMaj !== null) ? 'survol'", "droit ? 'survol'", vu],
  ['S3', 'Maj tenue, il se tait où elle ne commence aucune Route', CO, "genre === 'souris' && caseMaj !== null) ? 'survol'", "genre === 'souris') ? 'survol'", vu],
  ['S4', 'une feuille ouverte, il se trace encore', CO, '    if (feuille !== null) return null;\n', '', vu],
  ['S5', 'là où l\'Appel ne va pas droit, il en promet un', CO, "? 'appel' : droit && !(majTenue", "? 'appel' : !(majTenue", vu],
  ['S6', 'sans Appel libre, il promet', CO, 'const pose = sortAppel() !== null,', 'const pose = true,', vu],
  ['S7', 'un Appel qui revient dans la seconde ne compte pas', CO, 'const pose = sortAppel() !== null,', "const pose = sortAppel() === 'part',", vu],
  ['S8', 'sans Appel libre, il ne dit rien', CO, '!pose ? ETIQUETTES.question :', '!pose ? null :', vu],
  ['S9', 'trop loin, il ne dit rien', CO, ': loin ? BULLES.tropLoin : limite ? BULLES.limite : null, x: c.x', ': limite ? BULLES.limite : null, x: c.x', vu],
  ['S10', 'à la limite, il ne dit rien', CO, ': loin ? BULLES.tropLoin : limite ? BULLES.limite : null, x: c.x', ': loin ? BULLES.tropLoin : null, x: c.x', vu],
  ['S11', 'trop loin, son mot n\'est pas un refus', CO, 'refus: pose && loin,', 'refus: false,', vu],
  ['S12', 'à la limite, son trait est doré', CO, 'limite: pose && limite, survol: true', 'limite: false, survol: true', vu],
  ['S13', 'la croix d\'une rupture ne montre pas son passage', CO, 'if (e.couture !== null) return { ...viseeCouture(e.couture), survol: true };', '', vu],
  ['S14', 'une couture refusée ne montre pas l\'Appel que le clic pose', CO, 'effet(() => { e.faire(); direCouture(c); }, e.appel)', 'effet(() => { e.faire(); direCouture(c); })', vu],
  ['S15', 'un flocon déjà appelé promet un second Appel', CO, "return effet(() => dire('dejaAppele'));", "return effet(() => dire('dejaAppele'), c);", vu],
  ['S16', 'la part détachée se recoud sans aperçu', CO, "const c = { x: t.x, y: t.y, typeAppel: 'etendue' }; return effet(() => appel(c), c);", "const c = { x: t.x, y: t.y, typeAppel: 'etendue' }; return effet(() => appel(c));", vu],
  ['S17', 'il ne se relit qu\'une fois par seconde', CO, 'tic = survol ? vue.tic : Math.floor(vue.tic / 10)', 'tic = Math.floor(vue.tic / 10)', vu],
  ['S18', 'un mot de la carte passe sous la souris, il ne le voit pas', CO, ' && (!survol || dessins === vDessins)', '', vu],
  ['S19', 'à la pause, il se retrace sans fin', CO, 'if (!memeVisee(v, visee)) poserVisee(v); return;', 'poserVisee(v); return;', vu],
  ['S20', 'la croix du clavier garde la main, la souris bouge en vain', CO, 'survole = { x: g.x, y: g.y }; viserEn(g.x, g.y);', 'survole = { x: g.x, y: g.y }; if (parCroix) pointe = survole; else viserEn(g.x, g.y);', vu],
  ['S21', 'la souris sortie de la table, il reste', CO, 'survole = null; pointe = null;', 'survole = null;', vu],
  ['S22', 'Maj relâchée ailleurs que sur la table, il ne revient pas', CO, "{ majTenue = entree.phase === 'bas'; if (!majTenue) relacherMaj(); }", "{ if (entree.phase !== 'bas') relacherMaj(); }", vu],
  ['S23', 'la souris bouge Maj tenue, il ne le voit pas', CO, 'genre = entree.genre; majTenue = entree.maj === true;', 'genre = entree.genre;', vu],
  // C : la carte de lecture
  ['C1', 'la carte s\'ouvre encore sur le sol nu', CO, 'if (arme !== null || solNu(g.x, g.y)) break;', 'if (arme !== null) break;', vu],
  ['C2', 'elle reste ouverte quand le bras n\'y est plus', CO, 'if (lecture !== null && !lecture.doigt && solNu(lecture.x, lecture.y)) lecture = null;', '', vu],
  ['C3', 'une tache ne se lit plus', CO, ' && gisementDe(vue, i) < 0 && tacheDe(vue, i) < 0;', ' && gisementDe(vue, i) < 0;', vu],
  ['C4', 'un flocon ne se lit plus', CO, ' && gisementDe(vue, i) < 0 && tacheDe(vue, i) < 0;', ' && tacheDe(vue, i) < 0;', vu],
  ['C5', 'ton corps ne se lit plus', CO, 'return proprioSous(x, y) === PROPRIO_LIBRE && gisementDe', 'return gisementDe', vu],
  ['C6', 'au doigt, la carte du sol se ferme', CO, 'lecture !== null && !lecture.doigt && solNu(', 'lecture !== null && solNu(', vu],
  // M : les mots de la carte
  ['M1', 'accepté, il porte une bulle vide', TO, 'if (v.mot === null) return o;', '', vu],
  ['M2', 'la carte ne sait pas que le passage d\'une rupture est un survol', TO, 'o.survol = v !== null && v.survol === true;', '', vu],
  ['M3', 'sa bulle pousse les puces', LE, 'if (s.ordres && !s.ordres.survol) {', 'if (s.ordres) {', vu],
  ['M4', 'le passage d\'une rupture pousse les mots de la carte', LE, " && !(s.ordres.survol && (j.genre === 'pose' || j.genre === 'vise'))", '', vu],
  ['M5', 'le passage d\'une rupture ne se dit pas un survol', CO, 'return { ...viseeCouture(e.couture), survol: true };', 'return viseeCouture(e.couture);', vu],
  ['M6', 'l\'aperçu d\'un Appel se trace encore avec la carte', CO, 'limite: pose && limite, survol: true };', 'limite: pose && limite };', vu],
  // T : ses toiles (211-2, 211-3)
  ['T1', 'chaque pixel de la souris refait la carte', CO, "if (g.type !== 'survol' || lecture !== null) version++;", 'version++;', vu],
  ['T2', 'l\'aperçu qui change refait la carte', CO, 'if (!aPart(visee) || !aPart(v)) version++; visee = v;', 'version++; visee = v;', vu],
  ['T3', 'le passage d\'une rupture ne la refait pas', CO, 'if (!aPart(visee) || !aPart(v)) version++; visee = v;', 'visee = v;', vu],
  ['T4', 'la carte de lecture fermée reste peinte', CO, "if (g.type !== 'survol' || lecture !== null) version++;", "if (g.type !== 'survol') version++;", vu],
  ['T5', 'le trait passe par-dessus les épingles et les cœurs', SU, 'racine.insertBefore(toile, sous);', 'racine.insertBefore(toile, sous.nextSibling);', vu],
  ['T6', 'ses toiles prennent la souris', SU, "toile.style.pointerEvents = mot.style.pointerEvents = 'none';", '', vu],
  ['T7', 'elles naissent sans souris', SU, "      const v = apercuDuClic(etat.visee);\n", "      const v = apercuDuClic(etat.visee); if (toile === null) naitre();\n", vu],
  ['T8', 'il se retrace à chaque image', SU, 'if (!refait && v === vu && camera.cx === vx', 'if (false && camera.cx === vx', vu],
  ['T9', 'la caméra bouge, il reste', SU, 'v === vu && camera.cx === vx && ', 'v === vu && ', vu],
  ['T10', 'la carte refaite, il ne se replace pas', SU, 'if (!refait && v === vu', 'if (v === vu', vu],
  ['T11', 'la souris sortie, son trait reste peint', SU, 'vu = null; effacer(); cacherMot();', 'vu = null; cacherMot();', vu],
  ['T12', 'la souris sortie, son mot reste', SU, 'vu = null; effacer(); cacherMot();', 'vu = null; effacer();', vu],
  ['T13', 'le trait d\'avant reste sous le neuf', SU, "ctx.lineJoin = 'round'; } else effacer();", "ctx.lineJoin = 'round'; }", vu],
  ['T14', 'il n\'en efface que le milieu', SU, 'const c = montre.chemins[0], m = Math.ceil(4 * echelle) + MARGE;', 'const c = montre.chemins[0], m = -9;', vu],
  ['T15', 'son mot se réécrit à chaque image', SU, 'if (b.texte !== texte || b.refus !== refus || d !== dMot || echelle !== eMot) {', '{', vu],
  ['T16', 'accepté, le mot d\'avant reste', SU, 'poserMot(montre.bulle); else cacherMot();', 'poserMot(montre.bulle);', vu],
  ['T17', 'son mot couvre l\'étiquette de l\'objectif', TO, 'if (E !== null) cederBulle(o, E, camera, eviter);', '', vu],
  ['T18', 'la page ne le montre que si la carte se refait', JP, 'if (pareil) { survol.image(etat, camera, d.e, entreeLentilles.eviterRessenti, sceneVue); return ts; }', 'if (pareil) return ts;', vu],
  ['T19', 'la ligne « Aucun Appel : … » couvre son mot : elle ne donne pas sa place', EJ, 'd.ligneDite = dit !== null && montree === null && !muet ? ligneDite : null;', 'd.ligneDite = null;', vu],
  ['T20', 'la ligne partie, sa place reste prise', EJ, 'd.ligneDite = dit !== null && montree === null && !muet ? ligneDite : null;', 'd.ligneDite = ligneDite;', vu],
  ['T21', 'muette à l\'œil, elle garde sa place', EJ, 'd.ligneDite = dit !== null && montree === null && !muet ?', 'd.ligneDite = dit !== null && montree === null ?', vu],
  ['T22', 'la page ne lit pas cette place', JP, 'if (d.ligneDite) entreeLentilles.eviterRessenti.push(d.ligneDite);', '', vu],
  ['T23', 'son mot couvre une épingle', TO, 'for (let k = 0; k < e.length; k++) n = boite(', 'for (let k = 0; k < 0; k++) n = boite(', vu],
  ['T24', 'il couvre une épingle qui part', TO, 'for (let k = 0; k < a.length; k++) n = boite(', 'for (let k = 0; k < 0; k++) n = boite(', vu],
  ['T25', 'il couvre un cœur', TO, 'for (let k = 0; k < c.length; k++) n = boite(', 'for (let k = 0; k < 0; k++) n = boite(', vu],
  ['T26', 'pour éviter une épingle, il passe sous un panneau', TO, 'if (t.eviter !== eviter && sousPanneau(t.bulle, eviter)) {', 'if (false) {', vu],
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
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b1d.mjs <copie> [--json] [--seules=S1,C2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b1d : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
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
