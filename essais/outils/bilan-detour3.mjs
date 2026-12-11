// Le bilan des essais E-D du J3 (cahier du J3, § 0.9, décision 64 b et h ; branche essais/detour-3, jamais fusionnée).
// Il lit le relevé d'un run d'essais (tools/releve-ci.mjs --sortie <dossier> : un .jsonl par fichier de relevé, nommé
// « c-<essai>~<critère>~<lieu>~<variante>~<a>-<b>.jsonl ») et rend, par essai :
//   - Le détour : le Scripté (J2-38) et ses deux variantes de J2-41 (sansPoussee, cranCalme), relus à toute durée de
//     fenêtre sur les intervalles d'évaluations tenues (`f3.tenus`, patch-detour3.py) : le Scripté ne lit pas l'objectif,
//     sa partie est la même quelle que soit la durée ; le novice privé de Poussée et de cran (J2-33), le novice (J2-32),
//     l'expert (J2-18 : J2-32, J2-23 et J2-24), qui lisent l'objectif et ne se relisent pas (`relu`) ;
//   - Premier contact : le Scripté (J2-38 avant 6 000 et avant la fin datée), le novice privé de Trancher (J2-33 coupe),
//     le novice (J2-32), l'expert privé de Trancher (J2-41 sansCoupe).
// Seuils (décision 64 b, lecture de la décision 87 ; cahier du J2, J2-38 et J2-41) : J2-38, graines 1 à 10 gagnées ;
// complet, F3 tenu au moins une fois dans la première fenêtre (18/20) ; sans Poussée, F3 jamais tenu dans la première
// fenêtre (18/20) ; Calme, partie perdue (18/20) ; complet, victoire (18/20). J2-33 : privé, au moins 80 % de défaites.
//   node essais/outils/bilan-detour3.mjs <dossier du relevé> [--durees a,b] [--fin t] [--essai nom]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Les fenêtres [première, dernière évaluation] (multiples de 10) : [t_p + 1, t_p + d] pour chaque prélèvement. */
export function fenetres(prelevements, durees) {
  return prelevements.map((p, k) => { const a = p + 1, b = p + durees[k]; return [a + ((10 - (a % 10)) % 10), b - (b % 10)]; });
}
/** Une évaluation tenue dans la fenêtre [a, b] (intervalles d'évaluations tenues, bornes comprises) ? */
export function fenetreTenue(tenus, [a, b]) {
  return tenus.some(([x, y]) => x <= b && y >= a);
}
/**
 * La partie d'un Scripté relue à d'autres durées de fenêtres : f1, f2 (null si la première est perdue), gagne, et le tic
 * de l'issue (la dernière évaluation de la fenêtre perdue, ou de la dernière). Une partie finie avant (plus de cœur, plus
 * de cellule) n'a pas d'évaluation tenue après sa fin : ses fenêtres suivantes sont perdues.
 */
export function issueScripte(l, prelevements, durees) {
  const W = fenetres(prelevements, durees), T = l.f3?.tenus ?? [];
  const f1 = fenetreTenue(T, W[0]);
  if (!f1) return { f1, f2: null, gagne: false, tic: W[0][1] };
  const f2 = fenetreTenue(T, W[1]);
  return { f1, f2, gagne: f2, tic: W[1][1] };
}

const compte = (L, f) => L.filter(f).length;
const parGraine = L => [...L].sort((a, b) => a.graine - b.graine);

/** Le bilan du Détour sur les lignes d'un essai (voir l'en-tête). */
export function bilanDetour(L, { prelevements = [3599, 5399], durees = [900, 900], dureesRun = [900, 900] } = {}) {
  const de = (c, v) => parGraine(L.filter(l => l.lieu === 'detour' && l.critere === c && l.variante === v));
  const relu = durees[0] === dureesRun[0] && durees[1] === dureesRun[1];
  const sc = de('J2-38', 'scripte').map(l => ({ graine: l.graine, ...issueScripte(l, prelevements, durees) }));
  const sp = de('J2-41', 'sansPoussee').map(l => ({ graine: l.graine, ...issueScripte(l, prelevements, durees) }));
  const cc = de('J2-41', 'cranCalme').map(l => ({ graine: l.graine, ...issueScripte(l, prelevements, durees) }));
  const v20 = sc.filter(x => x.graine <= 20), s20 = sp.filter(x => x.graine <= 20), c20 = cc.filter(x => x.graine <= 20);
  const ligne = (x, k, s = 18) => ({ k, n: x.length, passe: x.length === 20 && k >= s });
  const prive = v => { const x = de('J2-33', v); return { n: x.length, defaites: compte(x, l => !l.gagne) }; };
  const nov = de('J2-32', 'novice'), ex = de('J2-18', 'expert');
  const moy = a => (a.length ? +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(4) : null);
  const g110 = sc.filter(x => x.graine <= 10);
  return {
    durees,
    scripte: { n: sc.length, victoires: compte(sc, x => x.gagne), g1_10: compte(g110, x => x.gagne), perdues: sc.filter(x => !x.gagne).map(x => x.graine) },
    sansPoussee: { n: sp.length, f1Jamais: compte(sp, x => !x.f1), victoires: compte(sp, x => x.gagne) },
    calme: { n: cc.length, perdues: compte(cc, x => !x.gagne), f1: compte(cc, x => x.f1) },
    seuils: {
      j238: { k: compte(g110, x => x.gagne), n: g110.length, passe: g110.length === 10 && g110.every(x => x.gagne) },
      complet1: ligne(v20, compte(v20, x => x.f1)),
      sansPoussee: ligne(s20, compte(s20, x => !x.f1)),
      calme: ligne(c20, compte(c20, x => !x.gagne)),
      victoire: ligne(v20, compte(v20, x => x.gagne)),
    },
    privePoussee: { ...prive('poussee'), relu },
    priveCran: { ...prive('cran'), relu },
    novice: { n: nov.length, victoires: compte(nov, l => l.gagne), relu },
    expert: { n: ex.length, victoires: compte(ex, l => l.gagne), j24: moy(ex.filter(l => l.j24).map(l => l.j24.part)), relu },
  };
}

/** J2-23 (lieux 2 à 4 réunis par graine : Σ dépense / Σ prélèvement, moyenne des graines) sur des lignes J2-18. */
export function j23(L) {
  const g = [...new Set(L.map(l => l.graine))], r = [];
  for (const x of g) { const y = L.filter(l => l.graine === x && l.lieu !== 'eveil' && l.j23); const pr = y.reduce((s, l) => s + l.j23.prelevement, 0); if (y.length === 3 && pr > 0) r.push(y.reduce((s, l) => s + l.j23.depense, 0) / pr); }
  return { graines: r.length, moyenne: r.length ? +(r.reduce((s, x) => s + x, 0) / r.length).toFixed(4) : null };
}

/** Le bilan de Premier contact à la fin datée `fin` (voir l'en-tête). */
export function bilanContact(L, { fin = 7200 } = {}) {
  const de = (c, v) => parGraine(L.filter(l => l.lieu === 'contact' && l.critere === c && l.variante === v));
  const sc = de('J2-38', 'scripte'), limite = Math.min(6000, fin), ok = l => l.gagne && l.ticGagne < limite, g110 = sc.filter(l => l.graine <= 10);
  const pc = de('J2-33', 'coupe'), nov = de('J2-32', 'novice'), sk = de('J2-41', 'sansCoupe');
  return {
    fin,
    scripte: { n: sc.length, victoires: compte(sc, ok), g1_10: compte(g110, ok), manquees: g110.filter(l => !ok(l)).map(l => l.graine), perdues: sc.filter(l => !ok(l)).map(l => l.graine) },
    priveCoupe: { n: pc.length, defaites: compte(pc, l => !l.gagne) },
    novice: { n: nov.length, victoires: compte(nov, l => l.gagne) },
    sansCoupe: { n: sk.length, k: compte(sk, l => l.dansAnneauAvant5400 === null) },
  };
}

/** Les lignes d'un relevé (dossier de tools/releve-ci.mjs), rangées par essai d'après le nom des fichiers. */
export function lireReleve(dossier) {
  const r = {};
  for (const f of readdirSync(dossier).sort()) {
    const m = /^c-([^~]+)~/.exec(f);
    if (!m || !f.endsWith('.jsonl')) continue;
    for (const t of readFileSync(join(dossier, f), 'utf8').split('\n')) {
      if (!t.trim()) continue;
      const l = JSON.parse(t);
      if (l.resume) continue;
      (r[m[1]] ??= []).push(l);
    }
  }
  return r;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), val = (k, v) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : v; };
  const R = lireReleve(a[0]), durees = val('--durees', '900,900').split(',').map(Number), fin = Number(val('--fin', 7200));
  const dureesRun = val('--run', '900,900').split(',').map(Number), seul = val('--essai', null);
  for (const [essai, L] of Object.entries(R)) {
    if (seul && essai !== seul) continue;
    const o = { essai };
    if (L.some(l => l.lieu === 'detour')) o.detour = bilanDetour(L, { durees, dureesRun });
    if (L.some(l => l.lieu === 'contact' && l.critere !== 'J2-18')) o.contact = bilanContact(L, { fin });
    if (L.some(l => l.critere === 'J2-18')) o.j23 = j23(L.filter(l => l.critere === 'J2-18'));
    console.log(JSON.stringify(o));
  }
}
