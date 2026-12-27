// Décision 187 du J3 (cahier, § 0.69) : un mot cède-t-il dès qu'il se trompe de remède ? Ce que l'écran écrit sur un Appel arrêté (src/interface/arret.js), tic par
// tic, contre une vérité lue dans le monde. Cette vérité est celle de la seconde contre-épreuve de S1-2e, écrite sans le code de l'écran ni celui
// d'arret-183.mjs : ses distances, son corps relié et ses causes sont refaits ici.
//
//   nice -n 19 node tools/sondes/arret-187.mjs <plan | journal.json> <a-b> [--copie=<arbre>] [--module=<nom>=<arret.js>]… [--raconter=<de>-<à>[:<Appel>]] [--json]
//
//   <plan> : assaut, trancher, vivres… (plans-contact.mjs), joué puis rejoué ; <journal.json> : { ordres: [[tic, commande], …] }, à la graine a.
//   --copie : l'arbre dont la logique joue la partie (par défaut celui-ci) ; un journal ancien ne se rejoue que sur son commit. --module : d'autres arret.js, posés à
//   côté de celui de cet arbre, qui lisent les mêmes trames : l'avant et l'après d'une même partie. --raconter : ce que chacun écrit et ce qui est vrai, à chaque changement.
// 187-1 : (1) `longs`, les suites de plus de trois secondes d'un mot d'un autre remède que la cause vraie, celle-ci vraie sans interruption ; (2) `autres` sur
//   `affiches`, les tics où le mot est d'un autre remède ; (3) `courts`, les mots écrits moins de deux secondes quand leur épingle vit ; (4) `temps`, à plus d'une
//   seconde de celui de la règle, sur les tics où une plaie arrête vraiment le bras et se dit.
// 187-3 : `tranches`, dix secondes sans que le bras approche (183-1) : la cause la plus fréquente, le mot le plus fréquent, et le même en comptant le silence ; `mots`.
//   (Décision 190 a : une tranche dont la cause est « sucre » dure vingt secondes, et ses dix premières peuvent se taire ; 190 b : septième cause, `dabord`.)
// À part : `reprise`, les tics où un mot reste alors que le bras vient d'avancer (moins de cinq secondes) ou qu'il est arrivé.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const REMEDE = Object.freeze({ coupe: 'recoudre', plaie: 'attendre', rivale: 'mordre', usure: 'mordre', mur: 'contourner', dabord: 'servir', sucre: 'nourrir' });
/** Le remède d'une cause ; (208) derrière une épingle qui ne porte pas « d'abord » (`place`), garder moins d'Appels à la fois, comme pour le sucre. */
export const remedeDe = o => (o.cause === 'dabord' && o.place ? REMEDE.sucre : REMEDE[o.cause]);
const LOIN = 1e9, rivale = o => o > 1 && o < 5;
const haut = (o, sinon) => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0] ?? sinon;

/**
 * La vérité du monde `m` : `suivre()`, après chaque tic, rend une Map numéro → null (l'épingle vit, mais n'est pas un Appel) ou { cause (la première vraie dans l'ordre
 * mur, coupe, plaie, rivale, usure, dabord, sucre), vrai (chacune à part), fin (les tics avant que se ferme la plaie que vise sa pointe), arrive, avance (un record à ce
 * tic), marche (un record il y a moins de cinq secondes), ouvre (décision 211-5 : les tics avant que s'ouvre la première des cellules en plaie devant sa tête, 0 sans elle) }.
 */
export function creerVerite(m) {
  const { L, N } = m, V = [...m.voisin], X = i => i % L, Y = i => (i / L) | 0, avant = new Uint8Array(N), morts = [], B = new Map();
  const plaie = i => { const c = m.cicatrice[i]; if (c === 0) return 0; const r = (c - m.tic) & 0xffff; return r > 0 && r <= 1800 ? r : 0; };
  function distances(cible) {   // de proche en proche, 5 en droite et 7 en diagonale ; seuls les murs arrêtent
    const D = new Float64Array(N).fill(LOIN), seaux = [[cible]]; D[cible] = 0;
    for (let d = 0; d < seaux.length; d++) for (const i of seaux[d] ?? []) {
      if (D[i] !== d) continue;
      for (const k of V) {
        const j = i + k; if (j < 0 || j >= N || m.mur[j] || Math.abs(X(j) - X(i)) > 1) continue;
        const diag = X(j) !== X(i) && Y(j) !== Y(i); if (diag && (m.mur[Y(i) * L + X(j)] || m.mur[Y(j) * L + X(i)])) continue;
        const q = d + (diag ? 7 : 5); if (q < D[j]) { D[j] = q; (seaux[q] ??= []).push(j); }
      }
    }
    return D;
  }
  function relies() {
    const vu = new Uint8Array(N), file = m.organismes[1].etat.coeurs.map(c => c.cellule).filter(i => i >= 0 && m.proprio[i] === 1); for (const i of file) vu[i] = 1;
    for (const i of file) for (const k of V) {
      const j = i + k, a = Y(i) * L + X(j), b = Y(j) * L + X(i); if (m.proprio[j] !== 1 || vu[j]) continue;
      if (a !== i && a !== j && (m.mur[a] || m.mur[b] || m.proprio[a] > 1 || m.proprio[b] > 1)) continue;
      vu[j] = 1; file.push(j);
    }
    return vu;
  }
  // (190 b) une autre épingle passe d'abord, et celle de rang r en a reçu moins depuis un pouls (les six cases de dix tics de la règle) ; (208) sans [D'abord], une autre a reçu dix fois plus
  function derriere(o, r) {
    const d = o.epingleDabord?.[0] ?? 0, I = o.etat.intentions; if (I[r].n === d) return false;
    const s = I.map(() => 0); for (let c = 0; c < 42; c += 7) for (let k = 0; k < s.length; k++) s[k] += o.serviesEpingles[c + k + 1];
    if (d === 0) return s.some(n => 10 * s[r] < n);
    const p = I.findIndex(e => e.n === d); return p >= 0 && (s[r] === 0 || s[r] < s[p]);
  }
  function etat(D, vu, apres) {
    const o = m.organismes[1]; let d = LOIN, detache = LOIN, libres = 0, prises = 0, plaies = 0, vise = false, fin = 0, ouvre = 0;
    for (let k = 0; k < o.n; k++) { const i = o.liste[k]; if (vu[i]) d = Math.min(d, D[i]); else detache = Math.min(detache, D[i]); }
    for (let k = 0; k < o.n; k++) {
      const i = o.liste[k]; if (!vu[i] || D[i] !== d) continue;
      if (m.front[i] === 1 && m.bdir[i] < 8) { const f = plaie(i + V[m.bdir[i]]); if (f > 0) { vise = true; fin = Math.max(fin, f); } }
      for (const q of V) {
        const j = i + q; if (!(D[j] < d)) continue;
        const a = Y(i) * L + X(j), b = Y(j) * L + X(i), diag = a !== i && a !== j;
        if (rivale(m.proprio[j]) || (diag && (rivale(m.proprio[a]) || rivale(m.proprio[b])))) prises++;
        else if (m.mur[j] || (diag && (m.mur[a] || m.mur[b])) || m.proprio[j] === 1) continue; else if (plaie(j)) { plaies++; ouvre = ouvre === 0 ? plaie(j) : Math.min(ouvre, plaie(j)); } else libres++;
      }
    }
    const mortes = morts.some(x => x[1] > m.tic - 100 && D[x[0]] <= d + 10), vrai = { mur: d >= LOIN, coupe: detache < d, plaie: vise || (plaies > 0 && libres === 0), rivale: libres === 0 && plaies === 0 && prises > 0, usure: mortes, dabord: apres };
    vrai.sucre = !vrai.coupe && !vise && libres > 0 && !mortes && !apres;
    return { d, vrai, fin, ouvre, cause: Object.keys(vrai).find(c => vrai[c]) ?? 'sucre' };
  }
  return { suivre() {
    const S = new Map(), org = m.organismes[1]; if (!org) return S;
    for (let i = 0; i < N; i++) if (avant[i] === 1 && m.proprio[i] !== 1 && V.some(k => rivale(avant[i + k]))) morts.push([i, m.tic]);
    avant.set(m.proprio); while (morts.length > 0 && morts[0][1] <= m.tic - 100) morts.shift();
    let vu = null;
    org.etat.intentions.forEach((e, rang) => {
      S.set(e.n, null); if (e.type !== 1 && e.type !== 2) return;
      let q = B.get(e.n); if (q === undefined || q.x !== e.x || q.y !== e.y) B.set(e.n, q = { x: e.x, y: e.y, D: distances(e.y * L + e.x), record: LOIN, t: m.tic });
      const s = etat(q.D, vu ??= relies(), derriere(org, rang)), avance = s.d < q.record; if (avance) { q.record = s.d; q.t = m.tic; }
      S.set(e.n, { cause: s.cause, vrai: s.vrai, fin: s.fin, place: (org.epingleDabord?.[0] ?? 0) === 0, ouvre: s.ouvre, arrive: s.d === 0, avance, marche: s.d > 0 && m.tic - q.t < 50 && !(org.sansProgres[rang] >= 50) });
    });
    return S;
  } };
}

/** Le compte d'un écran : `noter(tic, vérités, arrets)` à chaque tic, `tic` celui de la trame, `arrets` sa liste (arret.js, dits) ; `bilan`, les critères. */
export function creerCompte() {
  const R = { affiches: 0, autres: 0, longs: [], pire: 0, courts: [], mots: 0, temps: [0, 0], reprise: 0, tranches: [], paires: {} }, E = new Map();
  function clore(q) { if (q.n > 30) R.longs.push(q.suite); R.pire = Math.max(R.pire, q.n); q.n = 0; }
  return { bilan: R, noter(tic, S, arrets) {
    const A = new Map(arrets.map(a => [a.numero, a]));
    for (const [n, w] of S) {
      let q = E.get(n); if (q === undefined) E.set(n, q = { t0: null, n: 0, cle: '', suite: null, k: 0, muet: 0, neuf: 0, J: {}, K: {} });
      const a = A.get(n) ?? null, t0 = a?.t0 ?? null;
      if (q.t0 !== null && t0 !== q.t0 && tic - q.t0 < 20) R.courts.push([tic, n, tic - q.t0]);
      if (t0 !== null && t0 !== q.t0) R.mots++;
      q.t0 = t0; if (w === null) continue;
      if (w.arrive || w.avance) { q.k = 0; q.muet = 0; q.neuf = 50; q.J = {}; q.K = {}; }
      else {
        q.J[w.cause] = (q.J[w.cause] ?? 0) + 1; if (a === null) q.muet++; else q.K[a.cause] = (q.K[a.cause] ?? 0) + 1;
        // le bras vient d'avancer : cinq secondes de silence sont dues, dix avant « il attend du sucre », ou avant une épingle mieux placée (208)
        const cause = ++q.k < 100 ? null : haut(q.J), lente = cause === 'sucre' || (cause === 'dabord' && w.place), du = lente ? 2 * q.neuf : q.neuf;
        if (q.k === 200 || (cause !== null && !lente)) { R.tranches.push([tic, n, cause, haut(q.K, 'rien'), haut({ ...q.K, rien: Math.max(0, q.muet - du) }, 'rien')]); q.k = 0; q.muet = 0; q.neuf = 0; q.J = {}; q.K = {}; }
      }
      if (a === null) { clore(q); continue; }
      R.affiches++; if (w.arrive || w.marche) R.reprise++;
      if (a.cause === 'plaie' && w.fin > 0) { R.temps[0]++; if (Math.abs(a.fin - tic - w.fin) > 10) R.temps[1]++; }
      if (w.arrive || remedeDe(a) === remedeDe(w)) { clore(q); continue; }
      R.autres++; const paire = `${a.cause} → ${w.cause}`, cle = `${paire} ${t0}`; R.paires[paire] = (R.paires[paire] ?? 0) + 1;
      if (cle !== q.cle) clore(q); q.cle = cle; q.suite = [tic, n, a.cause, w.cause, ++q.n];
    }
    for (const [n, q] of E) if (!S.has(n)) { clore(q); E.delete(n); }
  } };
}

/** Une partie jouée par l'arbre `copie` (une URL), ses mots par chaque module de `modules` ([nom, creerArrets]) : [nom, bilan]. `raconter` : { de, a, appel }. */
export async function jugerMots(copie, graine, ordres, modules, raconter = null) {
  const imp = p => import(new URL(p, copie).href), { avancerPartie, creerPartie, mondeDe, prendreTrame, rendreTrame } = await imp('src/jeu/partie.js'), { creerLecteur } = await imp('src/interface/lecteur-trame.js'), { lireLieu } = await imp('tools/automates/scriptes.mjs');
  const P = creerPartie(lireLieu('contact'), { graine, journal: ordres }), m = mondeDe(P), verite = creerVerite(m), lecteur = creerLecteur(), M = modules.map(([nom, creer]) => ({ nom, ecran: creer(), compte: creerCompte() })); let dit = '';
  while (avancerPartie(P, 1) !== 0 && m.organismes[1]) {
    const S = verite.suivre(), t = prendreTrame(P); if (!t) break;
    const v = lecteur.lire(t.buffer); for (const { ecran, compte } of M) { ecran.suivre(v); compte.noter(v.tic, S, ecran.dits); }
    if (raconter !== null && v.tic >= raconter.de && v.tic <= raconter.a) {
      const l = [...S].filter(([n, w]) => w !== null && (raconter.appel === null || n === raconter.appel)).map(([n, w]) => { const d = M.map(({ nom, ecran }) => { const a = ecran.dits.find(q => q.numero === n); return `${nom} ${a === undefined ? 'rien' : a.cause}${a?.cause === 'plaie' ? `, encore ${Math.floor((a.fin - v.tic) / 10)} s` : ''}`; }); return [`${n} : vrai ${w.arrive ? 'arrivé' : w.cause}`, w.vrai.plaie ? `, plaie de ${Math.floor(w.fin / 10)} s` : '', ` | ${d.join(' | ')}`]; });
      const cle = l.map(x => x.join('').replace(/\d+ s/g, '')).join(' ; '); if (cle !== dit) { console.log(`${Math.floor(v.tic / 600)}:${String(Math.floor(v.tic % 600 / 10)).padStart(2, '0')} (tic ${v.tic})  ${l.map(x => x.join('')).join(' ; ')}`); dit = cle; }
    }
    rendreTrame(P, t.buffer);
  }
  return M.map(({ nom, compte }) => [nom, compte.bilan]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), [plan, ab] = args.filter(a => !a.startsWith('--')), bornes = /^(\d+)-(\d+)$/.exec(ab ?? ''), lire = o => args.filter(a => a.startsWith(`--${o}=`)).map(a => a.slice(o.length + 3)), json = args.includes('--json');
  const r = /^(\d+)-(\d+)(?::(\d+))?$/.exec(lire('raconter')[0] ?? ''), raconter = r === null ? null : { de: Number(r[1]), a: Number(r[2]), appel: r[3] === undefined ? null : Number(r[3]) };
  if (!plan || !bornes) { console.error('usage : node tools/sondes/arret-187.mjs <plan | journal.json> <a-b> [--copie=<arbre>] [--module=<nom>=<arret.js>]… [--raconter=<de>-<à>[:<Appel>]] [--json]'); process.exit(2); }
  const copie = lire('copie')[0] === undefined ? new URL('../../', import.meta.url) : pathToFileURL(`${lire('copie')[0].replace(/\/$/, '')}/`), modules = [];
  for (const [nom, f] of [['écran', new URL('src/interface/arret.js', copie).href], ...lire('module').map(x => [x.slice(0, x.indexOf('=')), pathToFileURL(x.slice(x.indexOf('=') + 1)).href])]) modules.push([nom, (await import(f)).creerArrets]);
  const T = new Map(modules.map(([nom]) => [nom, { parties: 0, affiches: 0, autres: 0, longs: 0, pire: 0, courts: 0, mots: 0, temps: [0, 0], reprise: 0, tranches: 0, justes: 0, silence: 0 }]));
  for (let g = Number(bornes[1]); g <= Number(bornes[2]); g++) {
    const ordres = plan.endsWith('.json') ? JSON.parse(readFileSync(plan, 'utf8')).ordres.map(([tic, commande]) => ({ tic, commande })) : await (await import(new URL('tools/sondes/arret-183.mjs', copie).href)).journalDePlan(plan, g);
    for (const [nom, b] of await jugerMots(copie, g, ordres, modules, raconter)) {
      if (json) console.log(JSON.stringify({ plan, graine: g, module: nom, ...b }));
      const t = T.get(nom); t.parties++; for (const k of ['affiches', 'autres', 'mots', 'reprise']) t[k] += b[k]; for (const k of [0, 1]) t.temps[k] += b.temps[k];
      t.longs += b.longs.length; t.courts += b.courts.length; t.pire = Math.max(t.pire, b.pire); t.tranches += b.tranches.length; t.justes += b.tranches.filter(x => x[2] === x[3]).length; t.silence += b.tranches.filter(x => x[2] === x[4]).length;
    }
  }
  if (!json) for (const [nom, t] of T) console.log(JSON.stringify({ plan, graines: ab, module: nom, ...t }));
}
