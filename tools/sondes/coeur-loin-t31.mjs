// PLASMODE v2 — lot T3-1, jugement 4 de la décision 230 à Premier contact : le cœur qu'on envoie plus loin que son corps s'y fait-il prendre ? Les mêmes graines sur deux copies du jeu, celle d'avant et
// celle-ci (docs/v2/s1/lot-t3-1.md) ; rien ne change de l'une à l'autre que son code, lu à `racine`.
//
//   nice -n 19 node tools/sondes/coeur-loin-t31.mjs <racine> <scripte | ecran> <a-b> [--duree n]
//   node tools/sondes/coeur-loin-t31.mjs --resume <avant.jsonl> <apres.jsonl>
//
// Le premier cœur du joueur, une ligne par partie : `perdu`, sa mort, null s'il vit ({ t, prise : sa cellule est à une rivale au tic d'après, coupe : son morceau n'était pas le plus gros, attend : il avait un
// ordre, azur : de combien de cellules elle était }) ; `pres`, le plus près d'une cellule d'une rivale ; `loin`, le plus loin de son départ ; `attente`, les pouls où il avait un ordre sans avancer ; `coupe`,
// ceux où il tenait à moins de la moitié de son corps.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { relies } from './rompu-190.mjs';
import { pSigne } from './regles-t30.mjs';

/** Une partie de Premier contact par `joueur`, sur le jeu de la copie `racine`. */
export async function jouer(racine, joueur, graine, { duree = 7200 } = {}) {
  const imp = p => import(pathToFileURL(join(resolve(racine), p)).href), { mondeDe, evenements, etatPartie } = await imp('src/jeu/partie.js');
  const o = { joueur, graine, perdu: null, pres: null, loin: 0, attente: 0, coupe: 0 }; let depart = null, avant = -1, neuf = null, issue, P0 = null, fini = false;
  const suivre = (P, ev) => {
    P0 = P; const m = mondeDe(P), org = m.organismes[1], W = m.L, H = org?.etat.coeurs[0]; if (fini) return;
    const ecart = (a, b) => Math.max(Math.abs(a % W - b % W), Math.abs((a - a % W) / W - (b - b % W) / W)), azur = c => { let d = Infinity; for (let r = 2; r < m.organismes.length; r++) for (let a = 0; a < m.organismes[r].n; a++) d = Math.min(d, ecart(m.organismes[r].liste[a], c)); return d === Infinity ? null : d; };
    const mort = ev.find(e => e.type === 'coeurPerdu' && e.org === 1 && e.coeur === 0);
    if (mort) { fini = true; o.perdu = { t: m.tic, prise: m.proprio[mort.cellule] > 1, coupe: neuf?.coupe ?? false, attend: neuf?.attend ?? false, azur: azur(mort.cellule) }; return; }
    if (!H) return;
    depart ??= H.cellule; const D = H.deplacement;
    if (m.tic % 60 !== 59) return;
    const coupe = 2 * relies(m, [H.cellule]).n < org.n, attend = D.actif !== 0; neuf = { coupe, attend }; if (coupe) o.coupe++; if (attend && avant === H.cellule) o.attente++;
    avant = H.cellule; o.loin = Math.max(o.loin, ecart(H.cellule, depart)); const d = azur(H.cellule); if (d !== null) o.pres = Math.min(o.pres ?? Infinity, d);
  };
  if (joueur === 'scripte') issue = (await imp('tools/automates/scriptes.mjs')).jouerScripte('contact', { graine, duree, suivre }).issue;
  else { (await imp('tools/arene-ecran.mjs')).partieEcranJ2('contact', graine, { duree, suivre: (P, ev) => suivre(P, ev ?? evenements(P)) }); issue = etatPartie(P0); }
  return { ...o, etat: issue.etat, cause: issue.cause ?? null, tic: issue.tic ?? null };
}
/** Deux jeux, les mêmes graines : les parties retournées, et le premier cœur dans chacun, en tout et dans les parties qui divergent. */
export function resumer(A, B) {
  const cle = o => `${o.joueur} ${o.graine}`, a = new Map(A.map(o => [cle(o), o])), P = B.filter(o => a.has(cle(o))).map(o => [a.get(cle(o)), o]), gagne = o => o.etat === 'gagne';
  const de = L => ({ parties: L.length, gagnees: L.filter(gagne).length, perdus: L.filter(o => o.perdu).length, pris: L.filter(o => o.perdu?.prise).length, coupes: L.filter(o => o.perdu?.coupe).length, pres2: L.filter(o => o.pres !== null && o.pres <= 2).length, loin: Math.round(10 * L.reduce((s, o) => s + o.loin, 0) / L.length) / 10,
    attente: Math.round(10 * L.reduce((s, o) => s + o.attente, 0) / L.length) / 10, attente10: L.filter(o => o.attente >= 10).length, coupe: Math.round(10 * L.reduce((s, o) => s + o.coupe, 0) / L.length) / 10 });
  const D = P.filter(([x, y]) => x.tic !== y.tic || x.etat !== y.etat || x.attente !== y.attente || x.loin !== y.loin || x.pres !== y.pres), plus = P.filter(([x, y]) => gagne(y) && !gagne(x)), moins = P.filter(([x, y]) => gagne(x) && !gagne(y));
  return { paires: P.length, plus: plus.length, moins: moins.length, p: Math.round(1000 * pSigne(plus.length, moins.length)) / 1000, avant: de(P.map(p => p[0])), apres: de(P.map(p => p[1])), divergent: { avant: de(D.map(p => p[0])), apres: de(D.map(p => p[1])) }, retournees: [...plus, ...moins].map(([x, y]) => ({ partie: cle(y), avant: x, apres: y })) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [racine, joueur, ab] = process.argv.slice(2), g = /^(\d+)-(\d+)$/.exec(ab ?? ''), k = process.argv.indexOf('--duree'), duree = k < 0 ? 7200 : Number(process.argv[k + 1]);
  if (racine === '--resume') { const lire = f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l)), r = resumer(lire(joueur), lire(ab)); console.log(JSON.stringify(r)); process.exit(0); }
  if (!racine || !['scripte', 'ecran'].includes(joueur) || g === null) { console.error('usage : node tools/sondes/coeur-loin-t31.mjs <racine> <scripte | ecran> <a-b> [--duree n]'); process.exit(2); }
  for (let q = Number(g[1]); q <= Number(g[2]); q++) console.log(JSON.stringify(await jouer(racine, joueur, q, { duree })));
}
