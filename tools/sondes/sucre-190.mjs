// Décision 190 (a) du J3 (cahier, § 0.72) : « N'avance plus : il attend du sucre » est-il vrai ? Le sixième joueur neuf le lisait dès la première seconde, pendant que
// son bras avançait. Pour chaque mot « sucre » que l'écran écrit (src/interface/arret.js), dans combien de temps le bras avance-t-il ? La vérité est lue dans le
// monde, par creerVerite (arret-187.mjs), sans le code de l'écran.
//
//   nice -n 19 node tools/sondes/sucre-190.mjs <plan | journal.json> <a-b> [--module=<nom>=<arret.js>]… [--liste] [--json]
//
//   <plan> : vivres, assaut… (plans-contact.mjs), joué puis rejoué ; <journal.json> : { ordres: [[tic, commande], …], azur } (tests/donnees/neuf-*.json), à la graine a.
//   --module : d'autres arret.js, qui lisent les mêmes trames : l'avant et l'après d'une même partie. --liste : un mot par ligne.
// Critère 190-1, graines 11 à 30, vivres et assaut : `en2s`, les mots suivis d'une avance dans les deux secondes, sous 10 % ; `avant10s`, les mots écrits avant 0:10, aucun.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { creerLecteur } from '../../src/interface/lecteur-trame.js';
import { creerArrets } from '../../src/interface/arret.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { rendreAzur } from '../../tests/aides/rejeu-neuf.mjs';
import { creerVerite } from './arret-187.mjs';
import { journalDePlan } from './arret-183.mjs';

/** Tics : une avance dans les deux secondes dément le mot ; aucun mot avant dix secondes de partie. */
export const DEMENTI = 20, PREMIER = 100;

/** Le manque de sucre, sous ses deux noms : « il attend du sucre », et (décision 208, lot T2b-4) « l'épingle N passe d'abord » quand une autre, mieux placée, mange tout. Derrière un « d'abord » que le joueur a donné, non. */
const manque = d => d.cause === 'sucre' || (d.cause === 'dabord' && d.place === true);
/**
 * Les mots « sucre » d'une partie, par chaque module ([nom, creerArrets]) : [nom, [{ n, t, vrai, suite, dt }]]. `n` l'Appel, `t` le tic où le mot s'écrit, `vrai` la
 * cause vraie à ce tic ; `suite`, ce qui vient ensuite : 'avance' (le bras bat son record), 'arrive', 'fin' (l'épingle n'est plus là) ou 'partie', au bout de `dt` tics.
 */
export function motsSucre(graine, ordres, modules = [['écran', creerArrets]], { azur = null, fin = Infinity } = {}) {
  const P = creerPartie(lireLieu('contact'), { graine, journal: ordres }), m = mondeDe(P), verite = creerVerite(m), lecteur = creerLecteur();
  if (azur !== null) { m.etapes.find(e => e.nom === 'odeurs').periode = 1 << 30; rendreAzur(m, azur); }
  const E = modules.map(([nom, creer]) => ({ nom, ecran: creer(), vifs: new Map(), mots: [] })), clore = (e, n, suite, tic) => { const q = e.vifs.get(n); q.suite = suite; q.dt = tic - q.t; e.vifs.delete(n); };
  while (m.tic <= fin && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    const S = verite.suivre(), t = prendreTrame(P); if (!t) break;
    const v = lecteur.lire(t.buffer);
    for (const e of E) {
      e.ecran.suivre(v);
      for (const n of [...e.vifs.keys()]) { const w = S.get(n) ?? null; if (w === null) clore(e, n, 'fin', v.tic); else if (w.arrive || w.avance) clore(e, n, w.arrive ? 'arrive' : 'avance', v.tic); }
      for (const d of e.ecran.dits) if (d.neuf && manque(d) && !e.vifs.has(d.numero)) { const q = { n: d.numero, t: v.tic, vrai: S.get(d.numero)?.cause ?? null, suite: null, dt: 0 }; e.vifs.set(d.numero, q); e.mots.push(q); }
    }
    rendreTrame(P, t.buffer);
  }
  for (const e of E) for (const n of [...e.vifs.keys()]) clore(e, n, 'partie', m.tic);
  return E.map(e => [e.nom, e.mots]);
}

/** Le compte des mots `L` : combien, combien sont suivis d'une avance dans la seconde, les deux, les dix secondes, combien s'écrivent avant 0:10. */
export function compter(L) {
  const avance = d => L.filter(q => (q.suite === 'avance' || q.suite === 'arrive') && q.dt <= d).length;
  return { mots: L.length, en1s: avance(10), en2s: avance(DEMENTI), en10s: avance(100), eteints: L.filter(q => q.suite === 'fin').length, avant10s: L.filter(q => q.t < PREMIER).length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), [plan, ab] = args.filter(a => !a.startsWith('--')), bornes = /^(\d+)-(\d+)$/.exec(ab ?? ''), json = args.includes('--json'), liste = args.includes('--liste');
  if (!plan || !bornes) { console.error('usage : node tools/sondes/sucre-190.mjs <plan | journal.json> <a-b> [--module=<nom>=<arret.js>]… [--liste] [--json]'); process.exit(2); }
  const modules = [['écran', creerArrets]], T = new Map();
  for (const a of args.filter(x => x.startsWith('--module='))) { const [nom, f] = [a.slice(9, a.indexOf('=', 9)), a.slice(a.indexOf('=', 9) + 1)]; modules.push([nom, (await import(pathToFileURL(f).href)).creerArrets]); }
  for (let g = Number(bornes[1]); g <= Number(bornes[2]); g++) {
    const j = plan.endsWith('.json') ? JSON.parse(readFileSync(plan, 'utf8')) : null, ordres = j === null ? await journalDePlan(plan, g) : j.ordres.map(([tic, commande]) => ({ tic, commande }));
    for (const [nom, L] of motsSucre(g, ordres, modules, { azur: j?.azur ?? null })) {
      T.set(nom, [...(T.get(nom) ?? []), ...L]);
      if (json) console.log(JSON.stringify({ plan, graine: g, module: nom, ...compter(L) }));
      if (liste) for (const q of L) console.log(JSON.stringify({ plan, graine: g, module: nom, ...q }));
    }
  }
  for (const [nom, L] of T) console.log(JSON.stringify({ resume: true, plan, graines: ab, module: nom, ...compter(L) }));
}
