// Sonde du sprint S1, lot S1-1a (docs/v2/s1/SPEC.md § 2.1, § 2.2 et § 4.9, critère S1-08 ; mesure E1 du cahier ; sa fumée :
// tests/sondes-s1.test.mjs) : deux Appels (ou plus) posés au même tic poussent-ils ensemble ? Personne d'autre ne joue.
// Pour chaque graine, les Appels vers `--cibles` sont soumis au tic `--tic` ; par épingle, dans l'ordre des cibles (A, B…) :
//   d0      : la distance du corps à la cible, par le chemin (chanfrein 5-7, murs compris), au moment de la pose ;
//   premier : les tics depuis la pose quand cette distance a baissé de 2 cellules (relevée une fois par seconde, après le
//             tic ≡ 9 ; null si jamais) : sa première croissance ;
//   atteint : les tics depuis la pose à l'événement intentionAtteinte ; usee : à l'événement epingleUsee (null sinon).
// Avec --dabord, « D'abord » (prioriser) est posé sur la seconde épingle (B) dès qu'elle existe.
// Une ligne par graine, puis un résumé : la médiane des `premier` de B et le nombre de graines où B est atteinte avant A.
//   nice -n 19 node tools/sondes/file-appels-s1.mjs --lieu eveil --graines 1-10 --tic 300 --cibles 68,52 72,30
//     [--dabord] [--usure n] [--duree n] [--donnees avant|lieu|s1] [--json]        (--donnees : voir usure-s1.mjs)
// --usure n remplace le délai d'usure du lieu (une mesure pour le directeur ; les données livrées ne changent pas).
import { fileURLToPath } from 'node:url';
import { creerPartie, avancerPartie, soumettreJoueur, mondeDe, evenements } from '../../src/jeu/partie.js';
import { creerDistances, PAS, LOIN } from '../../src/logique/distances.js';
import { SCRIPTES } from '../automates/scriptes.mjs';
import { donneesDe, DONNEES } from './usure-s1.mjs';

const mediane = v => { if (v.length === 0) return null; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

/** La partie d'une graine : { lieu, graine, donnees, usure (tics, null sans la règle), dabord, pose, res: [{ cible, d0, premier, atteint, usee }] }. */
export function mesurerFile(nom, graine, { tic = 300, cibles, dabord = false, duree = 4800, donnees = 'lieu', usure = null }) {
  const source = donneesDe(nom, donnees);
  if (usure !== null) source.usure = usure;
  const P = creerPartie(source, { graine }), M = mondeDe(P), org = M.organismes[1];
  const calcul = creerDistances(M.L, M.H);
  const res = cibles.map(cible => ({ cible, d0: null, premier: null, atteint: null, usee: null }));
  const champs = cibles.map(([x, y]) => {
    calcul.calculer(M.mur, Int32Array.of(y * M.L + x), 1, 400 * PAS, M.bruitLongueur > 0 ? M.facteurLongueur : null);
    return calcul.dist.slice();
  });
  const distance = k => { let d = LOIN; for (let a = 0; a < org.n; a++) d = Math.min(d, champs[k][org.liste[a]]); return d / PAS; };
  const numeros = cibles.map(() => null);
  for (let t = 0; t < duree; t++) {
    if (t === tic) cibles.forEach(([x, y], k) => { res[k].d0 = distance(k); soumettreJoueur(P, { type: 'appeler', x, y }); });
    avancerPartie(P, 1, { auDela: true });
    const depuis = t - tic;
    if (depuis >= 0 && numeros.includes(null)) {
      for (const p of org.etat.intentions) { const k = cibles.findIndex(([x, y]) => x === p.x && y === p.y); if (k >= 0 && numeros[k] === null) { numeros[k] = p.n; if (dabord && k === 1) soumettreJoueur(P, { type: 'prioriser', epingle: p.n }); } }
    }
    for (const e of evenements(P)) {
      if (e.org !== 1 || (e.type !== 'intentionAtteinte' && e.type !== 'epingleUsee')) continue;
      const k = numeros.indexOf(e.epingle), cle = e.type === 'epingleUsee' ? 'usee' : 'atteint';
      if (k >= 0 && res[k][cle] === null) res[k][cle] = depuis;
    }
    if (depuis > 0 && t % 10 === 9) res.forEach((r, k) => { if (r.premier === null && distance(k) <= r.d0 - 2) r.premier = depuis; });
    if (depuis > 0 && res.every(r => r.atteint !== null || r.usee !== null)) break;
  }
  return { lieu: nom, graine, donnees, usure: source.usure ?? null, dabord, pose: tic, res };
}

/** B atteinte, et A non atteinte ou après elle. */
export const bAvantA = l => l.res[1].atteint !== null && (l.res[0].atteint === null || l.res[1].atteint < l.res[0].atteint);

/** Le résumé des parties. */
export function resumer(lignes) {
  return { resume: true, parties: lignes.length, medianePremierB: mediane(lignes.map(l => l.res[1].premier).filter(v => v !== null)),
    sansPremierB: lignes.filter(l => l.res[1].premier === null).length, bAvantA: lignes.filter(bAvantA).length, useesA: lignes.filter(l => l.res[0].usee !== null).length, useesB: lignes.filter(l => l.res[1].usee !== null).length };
}

function options(args) {
  const o = { lieu: 'eveil', a: 1, b: 10, tic: 300, cibles: [], dabord: false, duree: 4800, donnees: 'lieu', usure: null, json: false };
  for (let i = 0; i < args.length; i++) {
    const x = args[i], v = args[i + 1] ?? '';
    if (x === '--json') o.json = true;
    else if (x === '--dabord') o.dabord = true;
    else if (x === '--cibles') { while (/^\d+,\d+$/.test(args[i + 1] ?? '')) o.cibles.push(args[++i].split(',').map(Number)); }
    else if (x === '--lieu' && SCRIPTES.includes(v)) { o.lieu = v; i++; }
    else if (x === '--graines' && /^\d+-\d+$/.test(v)) { [o.a, o.b] = v.split('-').map(Number); i++; }
    else if (x === '--tic' && /^\d+$/.test(v)) { o.tic = Number(v); i++; }
    else if (x === '--duree' && /^\d+$/.test(v)) { o.duree = Number(v); i++; }
    else if (x === '--usure' && /^[1-9]\d*$/.test(v)) { o.usure = Number(v); i++; }
    else if (x === '--donnees' && DONNEES.includes(v)) { o.donnees = v; i++; }
    else return null;
  }
  return o.a >= 1 && o.b >= o.a && o.cibles.length >= 2 && o.duree > o.tic ? o : null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const o = options(process.argv.slice(2));
  if (o === null) {
    console.error('usage : file-appels-s1.mjs --lieu <lieu> --graines a-b --tic t --cibles x1,y1 x2,y2 [--dabord] [--usure n] [--duree n] [--donnees avant|lieu|s1] [--json]');
    process.exit(2);
  }
  const lignes = [];
  for (let g = o.a; g <= o.b; g++) {
    const l = mesurerFile(o.lieu, g, o);
    lignes.push(l);
    console.log(o.json ? JSON.stringify(l) : `graine ${g} : ${l.res.map((r, k) => `${String.fromCharCode(65 + k)} à ${r.d0.toFixed(1)} cellules, premier pas ${r.premier ?? '—'}, ${r.usee !== null ? `usée ${r.usee}` : `atteinte ${r.atteint ?? '—'}`}`).join(' ; ')}`);
  }
  const r = resumer(lignes);
  console.log(o.json ? JSON.stringify(r) : `résumé : premier pas de B, médiane ${r.medianePremierB} tics (jamais : ${r.sansPremierB}) ; B avant A ${r.bAvantA}/${r.parties} ; A usée ${r.useesA}, B usée ${r.useesB}`);
}
