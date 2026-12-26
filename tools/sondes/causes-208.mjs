// Décision 208 du J3 (cahier, § 0.90), lot T2b-4 : ce que l'écran dit d'un bras que rien ne sert est-il vrai ? L'écran, qui ne lit que la trame (arret.js, `arrets` et `causes`), contre les
// pointes de la règle (transport.js) : une pointe dirigée est servie si sa note est à portée de la meilleure de tout le corps et si elle a plus d'un quart d'unité de sucre.
//
//   nice -n 10 node tools/sondes/causes-208.mjs [--plans attendre3,vivres,trancher,assaut] [--graines 1-10] [--json]
//   node tools/sondes/causes-208.mjs --reunir f.jsonl [g.jsonl …]
//
// À chaque demi-seconde, pour chaque Appel et chaque Route que rien ne sert depuis un pouls (la souris le dit), où l'écran dit « sucre » ou « l'épingle N passe d'abord » : `sucre`, une de ses pointes est à
// portée, et le sucre lui manque ; `dabord`, aucune n'est à portée, la meilleure est à une autre épingle ; `servie`, une pointe vient de l'être. `rang` : l'épingle nommée a bien
// une meilleure pointe que lui. `riche` : parmi les bras de `dabord`, ceux qui ont du sucre à une pointe, dont « il attend du sucre » serait faux.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } from '../../src/jeu/partie.js';
import { parametres } from '../../src/logique/parametres.js';
import { creerLecteur, EP_LIGNES, EP_LARGEUR, EP_NUMERO, TYPE_MORSURE } from '../../src/interface/lecteur-trame.js';
import { creerRessenti } from '../../src/interface/ressenti.js';
import { lireLieu } from '../automates/scriptes.mjs';
import { journalDePlan } from './arret-183.mjs';

/** Ce que disent les pointes du monde `m` de l'épingle de rang `r` (0 pour la première) : { cause, riche, notes (la meilleure de chaque épingle, par son rang, 1 pour la première) }. */
export function pointesDe(m, r, { largeur0, largeur1, phiPointe } = parametres()) {
  const O = m.organismes[1], seuil = O.etat.smax - (largeur0 + largeur1 * O.etat.phiMoy), phi = m.phi[0]; const notes = new Float64Array(EP_LIGNES + 1).fill(-Infinity); let haute = false, riche = false, servie = false;
  for (let i = 0; i < m.N; i++) {
    if (m.proprio[i] !== 1 || m.front[i] !== 1 || m.dirige[i] === 0) continue; const n = m.score[i], e = O.epingleDe[i + m.voisin[m.bdir[i]]]; if (n > notes[e]) notes[e] = n; if (e !== r + 1) continue;
    haute ||= n >= seuil; riche ||= phi[i] > phiPointe; servie ||= n >= seuil && phi[i] > phiPointe;
  }
  return { cause: servie ? 'servie' : haute ? 'sucre' : 'dabord', riche, notes };
}
/** Une partie : `dits`, par ce que dit l'écran, combien de fois et combien où le monde en dit autant ; `rang`, `riche` : [fois, sur]. */
export async function mesurerCauses(plan, graine, fin = Infinity) {
  const P = creerPartie(lireLieu('contact'), { graine, journal: await journalDePlan(plan, graine) }), m = mondeDe(P), lecteur = creerLecteur(), R = creerRessenti(), p = parametres(), nes = new Map(), S = { plan, graine, dits: { sucre: [0, 0], dabord: [0, 0] }, rang: [0, 0], riche: [0, 0], sans: 0 };
  while (m.tic < fin && avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    const t = prendreTrame(P); if (!t) break; const v = lecteur.lire(t.buffer); R.trame(v);
    if (v.tic % 5 === 0) for (const q of R.modele.services) {
      if (!nes.has(q.numero)) nes.set(q.numero, v.tic); if (q.type === TYPE_MORSURE || q.etat !== 'attente' || v.tic - nes.get(q.numero) < 10) continue;
      const c = R.modele.arrets.find(a => a.numero === q.numero) ?? R.modele.causes.find(a => a.numero === q.numero); if (c === undefined) { S.sans++; continue; } if (S.dits[c.cause] === undefined || (c.cause === 'dabord' && !c.place)) continue;
      let r = 0; while (r < EP_LIGNES && v.epingles[r * EP_LARGEUR + EP_NUMERO] !== q.numero) r++;
      const w = pointesDe(m, r, p), d = S.dits[c.cause]; d[0]++; if (w.cause === c.cause) d[1]++;
      if (c.cause === 'dabord') { S.rang[1]++; if (w.notes[c.rang] > w.notes[r + 1]) S.rang[0]++; S.riche[1]++; if (w.riche) S.riche[0]++; }
    }
    rendreTrame(P, t.buffer);
  }
  return S;
}
export function resumerCauses(L) {
  const R = { parties: L.length, dits: { sucre: [0, 0], dabord: [0, 0] }, rang: [0, 0], riche: [0, 0], sans: 0 }, plus = (a, b) => { a[0] += b[0]; a[1] += b[1]; };
  for (const p of L) { plus(R.dits.sucre, p.dits.sucre); plus(R.dits.dabord, p.dits.dabord); plus(R.rang, p.rang); plus(R.riche, p.riche); R.sans += p.sans; } return R;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (n, def) => { const k = args.indexOf(`--${n}`); return k >= 0 ? args[k + 1] : def; }, r = args.indexOf('--reunir'), L = [];
  if (r >= 0) { for (const f of args.slice(r + 1)) for (const l of readFileSync(f, 'utf8').split('\n')) if (l.startsWith('{"plan"')) L.push(JSON.parse(l)); console.log(JSON.stringify(resumerCauses(L))); process.exit(0); }
  const [a, b = a] = opt('graines', '1-10').split('-').map(Number);
  for (const plan of opt('plans', 'attendre3,vivres,trancher,assaut').split(',')) for (let g = a; g <= b; g++) { const q = await mesurerCauses(plan, g); L.push(q); if (args.includes('--json')) console.log(JSON.stringify(q)); }
  if (!args.includes('--json')) console.log(JSON.stringify(resumerCauses(L)));
}
