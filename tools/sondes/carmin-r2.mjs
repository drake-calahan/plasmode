// PLASMODE v2 — la sonde de jeu du lot R2 du J3 (Carmin : trésor sans plafond, pouls de 3 s ; lot-r2.md), versée au
// dépôt par les décisions 78 (f) et 86 (j) du cahier du J3. Elle joue la scène duelMiroir nourrie à l'acte II (K = 1),
// l'organisme 1 mené par le joueur scripté à intentions de scenes.js (creerJoueurIntentions), l'organisme 2 rivale de la
// souche 3 aux poids de Carmin (décide aux tics ≡ 2 mod 10), et relève par graine, à la fin (T tics) :
// - les cellules et la biomasse vivante des deux organismes, et la part du duel de l'organisme 1 (la règle de
//   l'arène du J2, vainqueurDuel de tools/arene-j2-suite.mjs : sans cellule perd ; sinon la plus grande biomasse gagne ;
//   égales à 1e-9 près, nul, 0,5) ;
// - le trésor S de Carmin (le plus haut et le dernier), ses actions par genre (GENRES_INTENTION) et ses Morsures sur
//   l'organisme 1 ;
// - la période du pouls de Carmin et l'empreinte du monde à la fin.
// Le dépôt lu est celui de la sonde, ou `--depot <chemin>` (une copie à un autre commit, git worktree add --detach) : la
// rivale y est posée par marquerRivale (rivales/carmin.js) s'il existe, sinon par le seul drapeau etatJ2.rivale (le code
// d'avant R2 : mêmes poids, pouls de 60 tics et plafond de l'acte). Les deux bras se comparent graine à graine.
//
// Usage : node tools/sondes/carmin-r2.mjs [--depot <chemin>] [--graines a-b] [--tics T] [--json]
//   Une ligne par graine (JSON avec --json), puis une ligne de bilan (`bilan: true`). Code 2 sur un usage faux.
import { existsSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opts = { depot: realpathSync(fileURLToPath(new URL('../..', import.meta.url))), graines: [1, 10], tics: 6000, json: false };
const usage = m => { console.error(`carmin-r2 : ${m}\nusage : node tools/sondes/carmin-r2.mjs [--depot <chemin>] [--graines a-b] [--tics T] [--json]`); process.exit(2); };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--json') opts.json = true;
  else if (v === '--depot') { const p = args[++a]; if (!p || !existsSync(join(p, 'src/logique/scenes.js'))) usage(`dépôt ${p}`); opts.depot = realpathSync(p); }
  else if (v === '--graines') { const m = /^(\d+)-(\d+)$/.exec(args[++a] ?? ''); if (!m || +m[1] < 1 || +m[2] < +m[1]) usage('graines a-b (1 ≤ a ≤ b)'); opts.graines = [+m[1], +m[2]]; }
  else if (v === '--tics') { const t = Number(args[++a]); if (!(Number.isInteger(t) && t >= 1)) usage('tics : un entier ≥ 1'); opts.tics = t; }
  else usage(`option inconnue ${v}`);
}

const src = f => pathToFileURL(join(opts.depot, 'src/logique', f)).href;
const { sceneDuelMiroir, creerJoueurIntentions } = await import(src('scenes.js'));
const { avancer, empreinteMonde } = await import(src('monde.js'));
const { GENRES_INTENTION: G } = await import(src('trame-format.js'));
const { PHASE_RIVALES } = await import(src('rivales/rivale.js'));
const avecCarmin = existsSync(join(opts.depot, 'src/logique/rivales/carmin.js'));
const carmin = avecCarmin ? await import(src('rivales/carmin.js')) : null;
const nomGenre = Object.fromEntries(Object.entries(G).map(([k, v]) => [v, k]));

const biomasse = (monde, org) => { let s = 0; for (let a = 0; a < org.n; a++) s += monde.m[org.liste[a]]; return s; };
function part(n1, n2, b1, b2) {
  if (n1 === 0 && n2 === 0) return 0.5;
  if (n1 === 0) return 0;
  if (n2 === 0) return 1;
  if (Math.abs(b1 - b2) <= 1e-9 * Math.max(1, b1, b2)) return 0.5;
  return b1 > b2 ? 1 : 0;
}

function jouer(graine) {
  const { monde, orgs: [j, b] } = sceneDuelMiroir({ graine, nourri: true });
  monde.etat.acte = 2;
  if (avecCarmin) carmin.marquerRivale(b, 3); else b.etatJ2.rivale = true;
  const script = creerJoueurIntentions(monde, j), parGenre = {};
  let tresorMax = 0, morsuresJoueur = 0, actions = 0;
  for (let t = 0; t < opts.tics; t++) {
    script.tic();
    const decide = monde.tic % 10 === PHASE_RIVALES;
    avancer(monde);
    const H = b.etat.coeurs[0];
    if (H !== undefined && H.tresor[0] > tresorMax) tresorMax = H.tresor[0];
    if (!decide || b.n === 0) continue;
    const s = monde.travail.decisionRivale, genre = s[16];
    if (genre === 0) continue;
    actions++;
    const nom = nomGenre[genre] ?? String(genre);
    parGenre[nom] = (parGenre[nom] ?? 0) + 1;
    if (genre === G.morsure && s[19] === 1) morsuresJoueur++;
  }
  const n1 = j.n, n2 = b.n, b1 = biomasse(monde, j), b2 = biomasse(monde, b), H = b.etat.coeurs[0];
  return {
    graine, tics: opts.tics, marquerRivale: avecCarmin, periode2: b.P.periodePouls,
    cellules1: n1, cellules2: n2, biomasse1: +b1.toFixed(6), biomasse2: +b2.toFixed(6), part1: part(n1, n2, b1, b2),
    tresorMax2: +tresorMax.toFixed(6), tresorFin2: H !== undefined ? +H.tresor[0].toFixed(6) : null,
    actions2: actions, parGenre2: parGenre, morsuresSurJoueur: morsuresJoueur, empreinte: empreinteMonde(monde),
  };
}

const lignes = [];
for (let g = opts.graines[0]; g <= opts.graines[1]; g++) {
  const l = jouer(g); lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : `graine ${g} : cellules ${l.cellules1} / ${l.cellules2}, part 1 ${l.part1}, trésor de Carmin max ${l.tresorMax2} fin ${l.tresorFin2}, actions ${l.actions2} ${JSON.stringify(l.parGenre2)}`);
}
const n = lignes.length, moy = f => +(lignes.reduce((s, l) => s + f(l), 0) / n).toFixed(3);
const bilan = {
  bilan: true, graines: n, tics: opts.tics, marquerRivale: avecCarmin, partJoueur: moy(l => l.part1), victoiresCarmin: lignes.filter(l => l.part1 === 0).length,
  carminEteinte: lignes.filter(l => l.cellules2 === 0).length, cellules1: moy(l => l.cellules1), cellules2: moy(l => l.cellules2),
  tresorMax2: moy(l => l.tresorMax2), tresorMax2Plus: Math.max(...lignes.map(l => l.tresorMax2)), actions2: moy(l => l.actions2), morsuresSurJoueur: moy(l => l.morsuresSurJoueur),
};
console.log(opts.json ? JSON.stringify(bilan) : `bilan : ${JSON.stringify(bilan)}`);
