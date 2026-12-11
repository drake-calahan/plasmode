// PLASMODE v2 — bilan des essais de La lampe, passe de conception de l'acte I (cahier du J3, § 0.8, décision 2 ; branche
// essais/lampe-3 seulement, jamais fusionnée). Chaque tâche des essais imprime une ligne « @@ <essai> <json> » par partie
// (essais/outils/lampe3.sh) ; le json : { v (variante de tools/verif-lampe.mjs), g (graine), tg (tic de victoire ou null),
// c (cause de l'issue), ft (tics où F6 est tenu pendant la première lampe), fr (tic de révélation de F6), j (coût J2-15 ou
// null), e (tic de l'étape 4), s (secondes) }.
//
//   node essais/outils/bilan-lampe3.mjs journal1.log [journal2.log ...]   (un verdict par essai, en JSON)
//
// Le verdict, sur les graines communes au Scripté complet et à chaque bras :
//   J2-38  le Scripté gagne avant 6 000 sur les graines 1 à 10 (10 sur 10) ; publié aussi sur toutes les graines ;
//   ruée   la ruée perd ou gagne au moins 10 % plus tard que le Scripté sur la même graine (10·t ≥ 11·t_Scripté) dans au
//          moins 80 % des graines (16 sur 20 ; décision 89 c du J2) ;
//   a      Curiosité 0 (variante force0), même mesure, dans au moins 90 % des graines (18 sur 20 ; décision 2) ;
//   b      F6 tenu à au moins un tic de la première lampe dans au moins 50 % des parties du Scripté (décision 2) ;
//   j215   coût moyen sans parade ≥ 2 × coût moyen avec la parade (Scripté complet), celui-ci ≤ 20 %, au plus 10 % des
//          graines sans lampe (décision 89 c ; 2 sur 20) ;
//   prive  victoires du novice privé (publiées).
import { readFileSync } from 'node:fs';

/** Les objets des lignes « @@ <essai> <json> » d'un texte (journal horodaté de GitHub Actions ou non). */
export function lireArroba(texte) {
  const r = [];
  for (const l of texte.split('\n')) {
    const k = l.indexOf('@@ ');
    if (k < 0) continue;
    const reste = l.slice(k + 3), j = reste.indexOf('{');
    if (j < 0) continue;
    try { r.push(JSON.parse(reste.slice(j))); } catch { /* ligne coupée : ignorée */ }
  }
  return r;
}

const gagne = l => l.tg !== null && l.tg !== undefined;
const moyenne = v => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const mediane = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; };

/** Le verdict d'un essai (voir l'en-tête) ; les lignes d'une même variante et d'une même graine en double comptent une fois. */
export function verdict(lignes) {
  const par = {};
  for (const l of lignes) (par[l.v] ??= new Map()).set(l.g, l);
  const C = par.complet ?? new Map();
  const graines = v => [...(par[v] ?? new Map()).keys()].filter(g => C.has(g)).sort((a, b) => a - b);
  const plusTard = v => {
    const G = graines(v); let t = 0;
    for (const g of G) { const l = par[v].get(g), c = C.get(g); if (!gagne(l) || (gagne(c) && 10 * l.tg >= 11 * c.tg)) t++; }
    return { tenues: t, n: G.length, victoires: G.filter(g => gagne(par[v].get(g))).length, mediane: mediane(G.map(g => par[v].get(g)).filter(gagne).map(l => l.tg)) };
  };
  const Cg = [...C.keys()].sort((a, b) => a - b), cl = Cg.map(g => C.get(g));
  const avant = l => gagne(l) && l.tg < 6000;
  const j238 = { g1_10: cl.filter(l => l.g <= 10 && avant(l)).length, n1_10: cl.filter(l => l.g <= 10).length, avant6000: cl.filter(avant).length, victoires: cl.filter(gagne).length, n: cl.length, mediane: mediane(cl.filter(gagne).map(l => l.tg)) };
  j238.passe = j238.n1_10 === 10 && j238.g1_10 === 10;
  const ruee = plusTard('ruee'); ruee.passe = ruee.n > 0 && ruee.tenues >= 0.8 * ruee.n;
  const a = plusTard('force0'); a.passe = a.n > 0 && a.tenues >= 0.9 * a.n;
  const b = { tenues: cl.filter(l => (l.ft ?? 0) > 0).length, n: cl.length, revele: cl.filter(l => l.fr !== undefined && l.fr !== null && l.fr >= 0).length, ticsMoyens: moyenne(cl.map(l => l.ft ?? 0)) };
  b.passe = b.n > 0 && b.tenues >= 0.5 * b.n;
  const SP = [...(par.sansParade ?? new Map()).values()];
  const cs = SP.filter(l => l.j !== null && l.j !== undefined).map(l => l.j), ca = cl.filter(l => l.j !== null && l.j !== undefined).map(l => l.j);
  const j215 = { sans: moyenne(cs), avec: moyenne(ca), sansLampe: SP.length - cs.length, n: SP.length, ruee: moyenne([...(par.ruee ?? new Map()).values()].filter(l => l.j !== null && l.j !== undefined).map(l => l.j)) };
  j215.passe = SP.length > 0 && j215.sans !== null && j215.avec !== null && j215.sansLampe <= 0.1 * SP.length && j215.avec <= 0.20 + 1e-12 && j215.sans >= 2 * j215.avec - 1e-12;
  const PR = [...(par.prive ?? new Map()).values()];
  const prive = { victoires: PR.filter(gagne).length, n: PR.length };
  const tient = { j238: j238.passe, ruee: ruee.passe, a: a.passe, b: b.passe, j215: j215.passe };
  const manques = Object.keys(tient).filter(k => !tient[k]);
  return { passe: manques.length === 0, manques, j238, ruee, a, b, j215, prive };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const essais = {};
  for (const f of process.argv.slice(2)) {
    for (const l of readFileSync(f, 'utf8').split('\n')) {
      const k = l.indexOf('@@ '); if (k < 0) continue;
      const reste = l.slice(k + 3), nom = reste.split(' ')[0], j = reste.indexOf('{'); if (j < 0) continue;
      try { (essais[nom] ??= []).push(JSON.parse(reste.slice(j))); } catch { /* ignorée */ }
    }
  }
  for (const [nom, lignes] of Object.entries(essais)) console.log(JSON.stringify({ essai: nom, ...verdict(lignes) }));
}
