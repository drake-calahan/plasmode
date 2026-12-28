// Sonde de la décision 203 (d) du J3 (cahier § 0.85 ; 203-3) : ce que l'écran dit du cœur d'Azur pressé est-il vrai ? Un plan joue Premier contact, l'écran lit chaque trame
// (ressenti.js, pression.js), et chaque étiquette est relue dans le monde, à l'étape des contacts, par un code qui n'est pas celui de l'écran :
//   le compte   celui de la ligne de merci du joueur sur ce cœur ; « pressé » : à ce pas, ta force passe sa tenue ; « sans flocon » : aucune de ses cellules sur un flocon plein ;
//   la force    une cellule d'Azur contre son cœur, touchée par les tiennes, a cette force et cette tenue, et aucune ne cède ;
//   la chute    sa cause : le cœur a changé de cellule ; une coupe d'Azur a pris ou détaché de tes cellules collées ; elles sont mortes, et combien ; la sienne est morte ; ta force
//               ne passe plus sa tenue ; il mange de nouveau, ou il a mangé depuis le pas d'avant (une cellule de son corps sur un flocon qui n'est pas vide).
//   (décision 210-1) « Il redescend » : le compte a perdu un pas et il en reste ; « Retour à 0 » : il n'en reste rien. La cause est celle du premier pas perdu ; tant que le compte descend, elle reste ;
//   chutes muettes : le compte descend et l'écran, qui voit ce cœur, n'en dit pas la cause.
//   node tools/sondes/verite-presser-203.mjs [--graines 1-40] [--plans vivres,trancher,assaut,attendre3]
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { autourDuCoeur, passage } from './presser-203.mjs';
import { joueurDePlan } from './plans-contact.mjs';

const JOUEUR = 1, AZUR = 2, VOISINES = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];

/** Une partie : { plan, graine, issue, dits: { mot: trames }, faux, nFaux, chutes: { cause: fois }, muettes }. */
export function mesurerVeritePresser(plan, graine) {
  const r = creerRessenti(), faux = [], dits = {}, chutes = {}; let pose = false, premiere = true, coupe = -1, compte = null, muettes = 0, suites = 0, nFaux = 0, chute = null, dite = '', tombes = 0, M0 = null, mange = -1;
  const p = partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), suivre: P => {
    const m = M0 = mondeDe(P);
    // son cœur a de quoi manger à cet instant : une cellule de son corps sur un flocon qui n'est pas vide
    { const az = m.organismes[AZUR], c = az?.etat.coeurs.find(h => h.cellule >= 0)?.cellule; if (c !== undefined) for (let k = 0; k < az.n; k++) { const i = az.liste[k], g = m.gisement[i]; if (g !== 0 && !m.etat.gisements[g].epuise && m.corps[i] === m.corps[c]) { mange = m.tic - 1; break; } } }
    for (const e of evenements(P)) if (e.type === 'coupe' && e.org === JOUEUR && e.attaquant === AZUR) coupe = m.tic - 1;
    if (pose) return; pose = true;
    const E = m.etapes.find(e => e.nom === 'contacts'), contacts = E.fonction;
    E.fonction = m => {
      const Q = m.proprio.slice(), D = m.tDelie.slice(), az = m.organismes[AZUR]; contacts(m);
      if (m.tic % 10 !== 1 || az === undefined) return;
      const T = m.travail, C = new Map();
      for (let h = 0; h < az.etat.coeurs.length; h++) {
        const c = az.etat.coeurs[h].cellule; if (c < 0) continue;
        const A = autourDuCoeur(m, Q, c).filter(a => a.n > 0).map(a => ({ j: a.j, n: a.n, force: 100 * (a.f - T.cF[a.j]), tenue: 100 * T.contactTenue[a.j], presse: a.f > a.r && passage(m, c, a.j, Q), mes: VOISINES.map(([u, w]) => a.j + u + w * m.L).filter(i => Q[i] === JOUEUR) }));
        const l = m.etatJ2.mercis.find(x => x.org === AZUR && x.attaquant === JOUEUR && x.coeur === h);
        C.set(h, { c, A, compte: l?.compte ?? 0, fin: l?.fin ?? -1 });
      }
      const n = { t: m.tic, C, D, max: Math.max(0, ...[...C.values()].map(x => Math.min(6, x.compte))) };
      if (compte !== null && compte.max > 0 && compte.max < 6 && n.max < compte.max) { chute = { avant: compte, apres: n, premiere }; premiere = false; } else if (compte !== null && n.max > compte.max) premiere = true;
      if (n.max === 0) premiere = true;
      compte = n;
    };
  }, voir: v => {
    r.trame(v); const e = r.modele.pression, mot = e.texte.replaceAll('\u00a0', ' ');
    dits[mot.replace(/\d+/g, 'N')] = (dits[mot.replace(/\d+/g, 'N')] ?? 0) + 1;
    const dire = q => { nFaux++; if (faux.length < 20) faux.push([v.tic, mot, q]); };
    if (compte === null) return;
    // (le cœur que le compte visait meurt au pas même : sa ligne n'a plus de cœur, la trame dit encore son compte ce tic-là ; compté à part, comme dans verite-feuille-203)
    if (M0.etatJ2.mercis.some(z => z.org === AZUR && z.attaquant === JOUEUR && z.coeur < 0)) { tombes++; chute = null; dite = mot; return; }
    const x = v.vivres[0], y = v.vivres[1], L = v.W, moi = [...compte.C.values()].find(h => h.c === y * L + x);
    if (mot === '') { if (chute !== null && x >= 0) { muettes++; dire(`chute muette de ${chute.avant.max}`); } chute = null; dite = ''; return; }
    if (x < 0) dire('caché'); 
    // (la merci peut finir entre deux pas, par le joueur qui choisit : sa ligne n'est plus là)
    if (!M0.etatJ2.mercis.some(z => z.org === AZUR && z.attaquant === JOUEUR && z.compte > 0)) compte.max = 0;
    if (e.compte !== compte.max) dire(`compte ${compte.max}`);
    const k = mot.match(/(\d+)\/6$/);
    if (k !== null && +k[1] !== compte.max) dire(`dit ${k[1]}, vrai ${compte.max}`);
    if (/^Cœur.* pressé/.test(mot) && !(moi === undefined || moi.A.some(a => a.presse))) dire('rien ne presse');
    if (/^Cœur d'Azur : \d/.test(mot) && !(v.vivres[2] > 0)) dire('il ne mange pas'); if (/sans flocon/.test(mot) && v.vivres[2] !== 0) dire('il mange');
    const f = mot.match(/^Cœur.*ta force (\d+), sa tenue (\d+)$/);
    if (f !== null && moi !== undefined && !(moi.A.some(a => Math.abs(Math.max(0, a.force) - f[1]) <= 0.51 && Math.abs(a.tenue - f[2]) <= 0.51) && !moi.A.some(a => a.presse))) dire(JSON.stringify(moi.A.map(a => [a.n, +a.force.toFixed(1), +a.tenue.toFixed(1), a.presse])));
    const descend = /^(Retour à 0|Il redescend) : /.exec(mot);
    // (à son premier mot : « Retour à 0 » reste trois secondes, même si le compte repart, tests/pression-203)
    if (descend !== null && mot !== dite && (descend[1] === 'Retour à 0') !== (compte.max === 0)) dire(`reste ${compte.max}`);
    // (un pas perdu de plus, dans la même chute : la cause est toujours celle du premier)
    if (descend !== null && chute !== null && !chute.premiere && mot.replace(/^.*? : /, '') === dite.replace(/^.*? : /, '')) { suites++; chute = null; }
    if (descend !== null && mot !== dite && chute !== null) {
      const q = mot.replace(/^.*? : /, ''), a = [...chute.avant.C.values()].find(h => h.compte > 0), b = [...chute.apres.C.values()], meme = b.find(h => h.c === a.c), P = v.proprio;
      const colles = a.A.filter(z => z.presse).flatMap(z => z.mes), mortes = new Set(colles.filter(i => P[i] !== JOUEUR)), deliees = colles.filter(i => P[i] === JOUEUR && chute.apres.D[i] >= 0);
      const vrai = /bougé/.test(q) ? meme === undefined : /coupé/.test(q) ? coupe >= chute.avant.t && mortes.size + deliees.length > 0 : /mange de nouveau/.test(q) ? mange >= v.tic - 1 : /encore mangé/.test(q) ? mange >= chute.avant.t
        : /à toi/.test(q) ? mortes.size >= (+(q.match(/^\d+/)?.[0] ?? 1)) : /sa cellule que tu pressais/.test(q) ? a.A.some(z => z.presse && P[z.j] !== AZUR) : meme !== undefined && meme.A.length > 0 && !meme.A.some(z => z.presse);
      const nom = q.replace(/\d+/g, 'N'); chutes[nom] = (chutes[nom] ?? 0) + 1; if (!vrai) dire(JSON.stringify({ avant: chute.avant.max, a, b: b.map(h => h.c), coupe, t: chute.apres.t, mortes: mortes.size, deliees: deliees.length }));
      chute = null;
    } else if (chute !== null) { if (x >= 0 && descend === null) { muettes++; dire(`chute muette de ${chute.avant.max}`); } chute = null; }
    dite = mot;
  } });
  return { plan, graine, issue: p.issue.etat, dits, faux, nFaux, chutes, suites, muettes, tombes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lire = (nom, defaut) => { const i = process.argv.indexOf(`--${nom}`); return i < 0 ? defaut : process.argv[i + 1]; };
  const [a, b = a] = lire('graines', '1-40').split('-').map(Number);
  for (const plan of lire('plans', 'vivres,trancher,assaut,attendre3').split(',')) for (let g = a; g <= b; g++) console.log(JSON.stringify(mesurerVeritePresser(plan, g)));
}
