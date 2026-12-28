// PLASMODE v2 — lot T3-2 (décision 242 b) : [Rétracter] rompt-il le bras qu'il rend, et rend-il le sucre que l'aperçu promet ? (docs/v2/s1/lot-t3-2.md)
//
//   nice -n 19 node tools/sondes/rendre-t32.mjs <lieu> <a-b> [--racine copie] [--duree tics] [--termes | --dit | --ecran]
//   node tools/sondes/rendre-t32.mjs --resume <relevé.jsonl>
//
// Le Scripté du lieu joue jusqu'à un tic tiré par la graine. Un doigt tiré par la graine touche alors une cellule du corps, et [Rétracter] part comme l'écran le donne (controle.js) : le bras mort de cette cellule,
// ou la structure qui la porte. Deux copies de cet instant avancent sans autre ordre, `--duree` tics (600) : l'une avec l'ordre, l'autre sans. Une ligne par partie :
//   tic, genre ('mort' | 'structure', null si le doigt ne trouve rien), n (cellules), S (leur matière), promis (l'aperçu, « rendent N S en 18 s ») ;
//   rendu18, rendu60 : ce que la règle a rendu (le recyclage de ce qui a fondu) moins ce que ses mortes ont laissé au sol ; reste18, reste60 : ce que le reste du corps et le Trésor ont de plus que sans l'ordre ;
//   ruptures : [tic après l'ordre, cellules du bras coupées, cause] où une de ses mortes a coupé le corps (cause 0 : la fonte de l'ordre ; 7, l'usure d'une rivale : CAUSES_RUPTURE) ; sol : ce que ses mortes ont laissé au sol ; fini : au bout de combien de tics il n'en reste rien (null) ;
//   deliees : les cellules du bras déjà coupées du cœur à l'ordre ; coeur : son cœur vit-il encore, et vivait-il sans l'ordre.
//   --termes : mange et mangeTout, ce que le bras et le corps entier mangent à ce tic (S par seconde) ; à la fin de chaque pouls, `seul`, les termes cumulés sans l'ordre (Revenu, Entretien, Pertes, Échanges, recyclé, brûlé), et `cumuls`, ce que l'ordre y change.
//   --ecran (T3-5) : tresor18, tresor60, ce que l'ordre met de plus au Trésor ; `croix`, les ruptures que l'écran dit après l'ordre et pas sans lui (ressenti.js) : [tic après l'ordre, sa clé, la phrase].
//   --dit (T3-3) : --termes, en court : `dit`, ce que l'aperçu de l'écran a mis au champ 45, sa suite finie : [y, les bits RENDRE_*, coût en S], `suite`, ses tics joués derrière la première ligne, `ms`, leur temps, et `gains`, ce que l'ordre change au gain (la somme des quatre termes) de chaque pouls.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = fileURLToPath(new URL('../..', import.meta.url)), FENETRES = { eveil: [600, 2400], detour: [600, 3000], contact: [900, 3600], lampe: [900, 4200], dedale: [900, 4800], carmin: [900, 4800] };
// un tirage par graine et par rang, le même sur toutes les copies
const tirer = (graine, k) => { let x = (graine * 2654435761 + k * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };

/** Une partie du lieu `lieu` sur le jeu de la copie `racine` : sa ligne. */
export async function jouer(lieu, graine, { racine = ICI, duree = 600, termes = false, dit = false, ecran = false } = {}) {
  const imp = p => import(pathToFileURL(join(resolve(racine), p)).href), { jouerScripte, lireLieu } = await imp('tools/automates/scriptes.mjs'), PA = await imp('src/jeu/partie.js'), { lireStructures } = await imp('src/logique/structures/api.js');
  const { brancheMorte } = await imp('src/logique/branche.js'), [a, b] = FENETRES[lieu], quand = a + Math.floor(tirer(graine, 0) * (b - a)); let photo = null, bouche = null;
  jouerScripte(lieu, { graine, duree: quand, suivre: P => { if (PA.mondeDe(P).tic === quand) { photo = PA.instantanePartie(P); bouche = PA.mondeDe(P).travail.absorbe.slice(); } } });
  const o = { lieu, graine, tic: quand, genre: null }; if (photo === null) return { ...o, tic: null };
  const copie = () => PA.restaurerPartie(lireLieu(lieu), photo), A = copie(), T = copie(), m = PA.mondeDe(A), org = m.organismes[1], W = m.L;
  const S = [], ns = lireStructures(m, org, S), coeurDans = s => org.etat.coeurs.some(h => s.cellules.subarray(0, s.nCellules).includes(h.cellule));
  let ordre = null, B = null;
  for (let k = 1; k <= 40 && ordre === null; k++) {
    const c = org.liste[Math.floor(tirer(graine, k) * org.n)], n = m.tDelie[c] < 0 ? brancheMorte(m, org, c) : 0;
    if (n > 0) { ordre = { type: 'rendre', x: c % W, y: (c - c % W) / W }; o.genre = 'mort'; break; }
    const portent = S.slice(0, ns).filter(s => s.nCellules > 0 && s.cellules.subarray(0, s.nCellules).includes(c) && !coeurDans(s)); if (portent.length === 0) continue;
    const s = portent[Math.floor(tirer(graine, 100 + k) * portent.length)]; ordre = { type: 'rendre', structure: s.id, x: c % W, y: (c - c % W) / W }; o.genre = 'structure'; o.type = s.id.replace(/\d+$/, '');
  }
  if (ordre === null) return o;
  // l'aperçu de l'ordre qui part, cellule touchée comprise ; une copie d'avant ne la connaît pas
  const ap = new Float64Array(4); PA.apercuRetracter(A, o.genre === 'mort' ? { x: ordre.x, y: ordre.y } : racine === ICI ? { structure: ordre.structure, x: ordre.x, y: ordre.y } : ordre.structure, ap);
  // (T3-3) l'aperçu de l'écran, jusqu'au bout de sa suite, sur une copie à part ; ce que le bras mange au dernier tic n'est pas dans une photo : il y est remis
  if (dit) {
    const FA = await imp('src/jeu/fantome.js'), P = copie(); PA.mondeDe(P).travail.absorbe.set(bouche); const c = o.genre === 'mort' ? { type: 'rendre', x: ordre.x, y: ordre.y } : { ...ordre }, F = FA.lancerFantome(P, c, { mode: 'complet' });
    while (!F.fini) FA.avancerFantome(F, 1000); const t0 = performance.now(), n0 = F.joues; while (F.suite) FA.avancerFantome(F, 1000);
    o.ms = Math.round(performance.now() - t0); o.suite = F.joues - n0 + F.sans; FA.ecrireFantome(P, F); const t = PA.prendreTrame(P), a = (await imp('src/interface/lecteur-trame.js')).creerLecteur().lire(t.buffer).apercuActe; o.dit = [a[5], a[6] / 1000]; PA.rendreTrame(P, t.buffer);
  }
  // le reste du corps : ses cellules reliées hors du bras, et ses Trésors ; ce que tient la cellule i
  const c0 = org.P.composition[0], tissu = (w, i) => c0 * w.m[i] + w.mtEcart[0][i], tient = (w, g, i) => tissu(w, i) + (g.P.capacite[0] * w.m[i] + g.P.capaciteVeine[0] * w.vol[i]) * w.facteurC[i] * w.phi[0][i] + w.provision[0][i] + w.chantier[0][i];
  const reste = P => { const w = PA.mondeDe(P), g = w.organismes[1]; let q = 0; if (!g) return 0; for (let k = 0; k < g.n; k++) { const i = g.liste[k]; if (w.tDelie[i] < 0 && !B.has(i)) q += tient(w, g, i); } for (const h of g.etat.coeurs) q += h.tresor[0]; return q; };
  if (o.genre === 'mort') delete ordre.structure; const demande = { ...ordre }; if (o.genre === 'structure' && racine !== ICI) { delete demande.x; delete demande.y; }
  PA.evenements(A); PA.soumettreJoueur(A, demande); PA.avancerPartie(A, 1); PA.avancerPartie(T, 1);
  const pris = PA.evenements(A).find(e => e.type === 'retracte' && e.org === 1); if (!pris) return { ...o, genre: 'refus' };
  B = new Set(); for (let k = 0; k < org.n; k++) if (m.rendue[org.liste[k]] !== 0) B.add(org.liste[k]);
  if (termes) { const mange = l => { let q = 0; for (const i of l) q += m.travail.absorbe[i]; return Math.round(q * 1000) / 1000; }; o.mange = mange(B); o.mangeTout = mange(org.liste.subarray(0, org.n)); o.cumuls = []; o.seul = []; }
  o.n = B.size; o.S = ap[1]; o.promis = ap[2]; o.ruptures = []; o.sol = 0; o.fini = null; const recy = ap[1] > 0 ? ap[2] / ap[1] / 0.950212931632136 : 0.8; let M0 = 0;
  // ce qui est coupé du cœur ne lui rend rien : ces cellules-là ne comptent ni dans ce qui est rendu, ni dans ce qui tombe au sol
  const reliee = new Set([...B].filter(i => m.tDelie[i] < 0)); o.deliees = B.size - reliee.size; for (const i of reliee) M0 += tissu(m, i);
  const vives = new Set(B), sols = new Map([...B].map(i => [i, m.reserve[0][i]])), fondu = () => { let q = 0; for (const i of vives) if (reliee.has(i)) q += tissu(m, i); return M0 - q; };
  const yeux = ecran ? await regards(imp, PA, A, T) : null, tresorDe = P => (PA.mondeDe(P).organismes[1]?.etat.coeurs ?? []).reduce((q, h) => q + h.tresor[0], 0);
  for (let t = 2; t <= duree; t++) {
    if (PA.avancerPartie(A, 1) === 0) break; PA.avancerPartie(T, 1); if (yeux !== null) yeux.lire(t); const ev = PA.evenements(A); PA.evenements(T);
    for (const i of vives) if (m.proprio[i] !== 1) { if (reliee.has(i)) o.sol += Math.max(0, m.reserve[0][i] - sols.get(i)); vives.delete(i); } else sols.set(i, m.reserve[0][i]);
    for (const e of ev) if (e.type === 'rupture' && B.has(e.cellule)) o.ruptures.push([t, detachees(m, org, vives), e.cause]);
    if (o.fini === null && vives.size === 0) o.fini = t;
    if (termes && t % 60 === 0) { const x = lesTermes(m.organismes[1]), y = lesTermes(PA.mondeDe(T).organismes[1]); o.cumuls.push(x.map((v, k) => arrondi(v - y[k]))); o.seul.push(y.map(arrondi)); }
    if (t === 180 || t === duree) { const n = t === 180 ? '18' : '60'; o[`rendu${n}`] = recy * fondu() - o.sol; o[`reste${n}`] = reste(A) - reste(T); if (ecran) o[`tresor${n}`] = arrondi(tresorDe(A) - tresorDe(T)); }
  }
  if (yeux !== null) o.croix = yeux.croix;
  o.coeur = [A, T].map(P => PA.mondeDe(P).organismes[1]?.etat.coeurs.length ?? 0);
  for (const k of ['S', 'promis', 'rendu18', 'rendu60', 'reste18', 'reste60', 'sol']) if (o[k] !== undefined) o[k] = Math.round(o[k] * 100) / 100;
  return o;
}
// (T3-5) l'écran des deux copies : les ruptures qu'il dit sur l'une (l'ordre donné) et pas sur l'autre, à dix tics près
async function regards(imp, PA, A, T) {
  const { creerRessenti } = await imp('src/interface/ressenti.js'), { creerLecteur } = await imp('src/interface/lecteur-trame.js'), vus = [A, T].map(P => ({ P, R: creerRessenti(), L: creerLecteur(), dits: [] })), croix = [];
  return { croix, lire(t) {
    for (const v of vus) { const p = PA.prendreTrame(v.P); if (!p) continue; v.R.trame(v.L.lire(p.buffer)); for (const a of v.R.annonces()) if (a.cle.startsWith('rupture.')) v.dits.push([t, a.cle, a.texte]); PA.rendreTrame(v.P, p.buffer); }
    const [a, b] = vus; for (const d of a.dits) if (d[0] === t && !b.dits.some(q => q[1] === d[1])) croix.push(d);
  } };
}
// les termes du bilan depuis le début de la partie (fantome.js, termesS), puis le recyclé et le brûlé
function lesTermes(g) {
  if (!g) return [0, 0, 0, 0, 0, 0]; const cu = g.etat.cumul, cx = g.etatJ2.contact;
  return [cu.extrait[0], -(cu.entretien[0] + cu.pompe[0]), -(cu.pertes[0] + cu.faim[0] + cu.perissable[0] + cu.tropPlein[0] + cu.gaspille[0] + cu.detritus[0] + cx.sol[0]), cx.recu[0] - cx.cede[0] - cu.depense[0] + cx.sol[0], cu.recycle[0], cu.pertes[0]];
}
// combien de cellules vives du bras n'atteignent plus un cœur, par les pas ouverts du corps
function detachees(m, org, vives) {
  const vu = new Set(), file = []; for (const h of org.etat.coeurs) if (h.cellule >= 0 && m.proprio[h.cellule] === 1) { vu.add(h.cellule); file.push(h.cellule); }
  const libre = i => m.mur[i] === 0 && (m.proprio[i] === 0 || m.proprio[i] === 1);
  for (let q = 0; q < file.length; q++) for (let d = 0; d < 8; d++) { const i = file[q], j = i + m.voisin[d]; if (m.proprio[j] === 1 && !vu.has(j) && libre(i + m.pasX[d]) && libre(i + m.pasY[d])) { vu.add(j); file.push(j); } }
  let n = 0; for (const i of vives) if (!vu.has(i)) n++; return n;
}

/** Ce que rendre un bras change au pouls (relevé --termes), un pouls après la fin de la fonte, parmi les bras qui mangent (`mangeurs`) : combien font baisser le Revenu, combien le gain (la somme des quatre termes) ; et parmi les autres, combien font baisser le Revenu de plus de 2 S. */
export function resumerTermes(L) {
  const r = { mesures: 0, mangeurs: 0, revenu: 0, gain: 0, autres: 0, quandMeme: 0 };
  for (const l of L) {
    const k = l.fini ? Math.ceil(l.fini / 60) : -1; if (k < 1 || !l.cumuls[k]) continue; const p = l.cumuls[k].map((v, a) => v - l.cumuls[k - 1][a]); r.mesures++;
    if (l.mange > 0) { r.mangeurs++; r.revenu += p[0] < -0.5; r.gain += p[0] + p[1] + p[2] + p[3] < -0.5; } else { r.autres++; r.quandMeme += p[0] < -2; }
  }
  return r;
}

const MANGE = 1, SU = 2;
/** (T3-3) Une ligne de --termes en court : ce que l'aperçu a dit, et `gains`, le gain que l'ordre change, pouls par pouls. */
export function enCourt(l) {
  const { lieu, graine, tic, genre, type, n, mange, fini, dit, suite, ms } = l, g = l.cumuls?.map(c => c[0] + c[1] + c[2] + c[3]);
  return { lieu, graine, tic, genre, type, n, mange, fini, dit, suite, ms, gains: g?.map((v, k) => arrondi(v - (k > 0 ? g[k - 1] : 0))) };
}
/** La seconde ligne de l'aperçu contre le jeu, sur le pouls qui suit la fonte ; par classe (`mange` ou `autre`, puis `dit` ou `tu` : la ligne se tait sous 1 S) : le compte, ceux à 2 S près, ceux du bon signe, et les écarts plus grands ; `sansFin`, un bras pas fondu, ou la partie finie avant. */
export function resumerDit(L) {
  const r = { parties: L.length, sansFin: 0, ms: null, suite: 0 }, ms = [];
  for (const l of L) {
    if (!l.dit) continue; ms.push(l.ms); r.suite = Math.max(r.suite, l.suite); const vrai = l.fini && (l.dit[0] & SU) ? l.gains[Math.ceil(l.fini / 60)] : undefined; if (vrai === undefined) { r.sansFin++; continue; }
    const n = Math.round(-l.dit[1]), c = (r[`${l.dit[0] & MANGE ? 'mange' : 'autre'} ${n >= 1 ? 'dit' : 'tu'}`] ??= { n: 0, justes: 0, signe: 0, ecarts: [] }); c.n++; c.signe += vrai < 0;
    if (Math.abs(-n - vrai) <= 2) c.justes++; else c.ecarts.push([l.lieu, l.graine, -n, vrai]);
  }
  r.ms = [mediane(ms), ms.sort((a, b) => a - b)[Math.floor(0.95 * ms.length)] ?? null]; return r;
}

const mediane = l => { const t = [...l].sort((a, b) => a - b); return t.length === 0 ? null : t[Math.floor((t.length - 1) / 2)]; }, arrondi = x => (x === null ? null : Math.round(x * 100) / 100);
const parOrdre = r => r[2] === 0;
/** Par lieu et par genre, puis en tout : parties, rompues par la fonte de l'ordre, rompues par autre chose (`autres`), à 10 % près de l'aperçu, le sol, et le reste du corps par S promis. */
export function resumer(L) {
  const r = {}, de = l => ({ parties: l.length, rompues: l.filter(o => o.ruptures.some(parOrdre)).length, autres: l.filter(o => o.ruptures.length > 0 && !o.ruptures.some(parOrdre)).length, coupees: mediane(l.filter(o => o.ruptures.some(parOrdre)).map(o => Math.max(...o.ruptures.map(x => x[1])))), justes: l.filter(o => o.rendu18 !== undefined && Math.abs(o.rendu18 - o.promis) <= 0.1 * o.promis).length,
    part18: arrondi(mediane(l.filter(o => o.promis > 0 && o.rendu18 !== undefined).map(o => o.rendu18 / o.promis))), reste60: arrondi(mediane(l.filter(o => o.promis > 0 && o.reste60 !== undefined).map(o => o.reste60 / o.promis))), sol: arrondi(l.reduce((s, o) => s + o.sol, 0) / l.reduce((s, o) => s + o.S, 0)), fini: mediane(l.filter(o => o.fini !== null).map(o => o.fini)), restent: l.filter(o => o.fini === null).length });
  const l = L.filter(o => o.genre === 'mort' || o.genre === 'structure');
  for (const g of ['mort', 'structure']) { r[g] = de(l.filter(o => o.genre === g)); for (const lieu of new Set(l.map(o => o.lieu))) r[`${lieu} ${g}`] = de(l.filter(o => o.genre === g && o.lieu === lieu)); }
  return { ...r, tout: de(l), rien: L.length - l.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), usage = () => { console.error('usage : node tools/sondes/rendre-t32.mjs <lieu> <a-b> [--racine copie] [--duree tics] [--termes | --dit | --ecran] | --resume <relevé.jsonl>'); process.exit(2); };
  const opt = (nom, d) => { const k = args.indexOf(nom); if (k < 0) return d; const v = args[k + 1]; args.splice(k, 2); return v; };
  if (args[0] === '--resume') { if (args.length !== 2) usage(); const L = readFileSync(args[1], 'utf8').trim().split('\n').map(x => JSON.parse(x)); console.log(JSON.stringify(L.some(l => l.gains) ? resumerDit(L) : resumer(L), null, 1)); process.exit(0); }
  const ecran = args.includes('--ecran') && args.splice(args.indexOf('--ecran'), 1).length === 1, dit = args.includes('--dit') && args.splice(args.indexOf('--dit'), 1).length === 1, termes = args.includes('--termes') && args.splice(args.indexOf('--termes'), 1).length === 1, racine = opt('--racine', ICI), duree = Number(opt('--duree', 600)), [lieu, plage] = args, g = /^(\d+)-(\d+)$/.exec(plage ?? '');
  if (args.length !== 2 || FENETRES[lieu] === undefined || g === null || !(duree >= 180)) usage();
  for (let k = Number(g[1]); k <= Number(g[2]); k++) { const l = await jouer(lieu, k, { racine, duree, termes: termes || dit, dit, ecran }); console.log(JSON.stringify(dit ? enCourt(l) : l)); }
}
