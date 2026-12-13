// PLASMODE v2 — la sonde de jeu du lot R3 du J3 (le Lichen : lumière, ni Morsure ni Dévorer, garde du gué ; lot-r3.md),
// versée au dépôt par les décisions 78 (f) et 86 (j) du cahier du J3. Elle joue la scène duelMiroir nourrie à l'acte II
// (K = 1), l'organisme 1 mené par le joueur scripté à intentions de scenes.js (creerJoueurIntentions), l'organisme 2 fait
// Lichen par marquerRivale (souche 4, pouls de 120 tics ; posé après la scène, donc après placerCoeur : le premier
// battement du Lichen tombe au tic 60 de la scène, les suivants tous les 120 tics), la lumière 1 sur toute la maille et
// un gué au centre (60, 60) (monde.etatJ2.lieu.gue, comme le chargeur le pose). Elle relève par graine, sur T tics :
// - les cellules et la biomasse vivante des deux organismes, et la part du duel de l'organisme 1 (règle de l'arène du
//   J2, comme tools/sondes/carmin-r2.mjs) ;
// - le sucre de lumière du Lichen, compté à part (Σ 0,0015·m·lum de ses cellules de m ≥ 0,5, m lu au début du tic,
//   comme l'essai J3-21 (2)) et apporte[0] du monde à la fin (égal au sucre si la scène n'a pas d'autre apport) ;
// - les gardes du gué (télégraphes de coupe du Lichen), en coupe (acte 1) et en entaille (acte 2) (décision 104 a, lot
//   R34b), leurs actions (entailles ou coupes du Lichen) et ses refus publiés ; aux premières décisions de ses pouls,
//   combien avaient un jeton libre ;
// - les pouls où le joueur tient le gué (au moins une de ses cellules dans la zone du gué, le carré de demi-côté
//   RAYON_GUE, à la décision du pouls) et, parmi eux, ceux où le Lichen pose une garde ; une graine est « gardée » si le
//   joueur y tient le gué et que chacun de ces pouls a sa garde (la mesure de la décision 104 a, qui se fait à L5) ; parmi
//   ces pouls, ceux où la veine est vue (veineDuGue rend une arête au début du tic : les deux cellules révélées au
//   Lichen, Choix confirmé par la décision 104 c) ;
// - le plus fort calibre D d'une arête du joueur, celui d'une arête du joueur dans la zone du gué, et le plus grand
//   nombre d'arêtes du joueur de D ≥ 0,25·Dmax (le seuil de coupe du gué, décision 104 a ; avant le lot R34b, le seuil de
//   la veine 0,5·Dmax de la partie 2 § 2.3), relevés tous les 10 tics ;
// - les Morsures et les sorts Dévorer du Lichen (0 attendu), ses actions par genre ; l'empreinte du monde à la fin.
//
// Usage : node tools/sondes/lichen-r3.mjs [--graines a-b] [--tics T] [--json]
//   Une ligne par graine (JSON avec --json), puis une ligne de bilan (`bilan: true`). Code 2 sur un usage faux.
import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opts = { graines: [1, 10], tics: 6000, json: false };
const usage = m => { console.error(`lichen-r3 : ${m}\nusage : node tools/sondes/lichen-r3.mjs [--graines a-b] [--tics T] [--json]`); process.exit(2); };
for (let a = 0; a < args.length; a++) {
  const v = args[a];
  if (v === '--json') opts.json = true;
  else if (v === '--graines') { const m = /^(\d+)-(\d+)$/.exec(args[++a] ?? ''); if (!m || +m[1] < 1 || +m[2] < +m[1]) usage('graines a-b (1 ≤ a ≤ b)'); opts.graines = [+m[1], +m[2]]; }
  else if (v === '--tics') { const t = Number(args[++a]); if (!(Number.isInteger(t) && t >= 1)) usage('tics : un entier ≥ 1'); opts.tics = t; }
  else usage(`option inconnue ${v}`);
}

const depot = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
const src = f => pathToFileURL(join(depot, 'src/logique', f)).href;
const { sceneDuelMiroir, creerJoueurIntentions } = await import(src('scenes.js'));
const { avancer, empreinteMonde } = await import(src('monde.js'));
const { GENRES_INTENTION: G } = await import(src('trame-format.js'));
const { PHASE_RIVALES } = await import(src('rivales/rivale.js'));
const { marquerRivale } = await import(src('rivales/carmin.js'));
const { SOUCHE_LICHEN, estLichen, RAYON_GUE, SEUIL_COUPE_GUE, veineDuGue } = await import(src('rivales/lichen.js'));
const { jetonDans, LIBRE } = await import(src('intention.js'));
const nomGenre = Object.fromEntries(Object.entries(G).map(([k, v]) => [v, k]));
const GUE = { x: 60, y: 60 };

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
  marquerRivale(b, SOUCHE_LICHEN);
  monde.lumiere.fill(1);
  monde.etatJ2.lieu.gue = { x: GUE.x, y: GUE.y };
  // (lot R34b, décision 104 a : le seuil de coupe 0,25·Dmax ; forme d'avant : « seuil = 0.5 * j.P.Dmax », le seuil de la veine)
  const script = creerJoueurIntentions(monde, j), parGenre = {}, seuil = SEUIL_COUPE_GUE * j.P.Dmax;
  let gardesCoupe = 0, gardesEntaille = 0, actionsGue = 0, refus = 0, morsures = 0, devorer = 0, actions = 0, poulsDecisions = 0, poulsJetonLibre = 0;
  let maxD = 0, maxVeines = 0, maxDGue = 0, sucre = 0, poulsGueTenu = 0, poulsTenusAgis = 0, poulsVeineVue = 0;
  const segment = new Float64Array(4);
  const L = monde.L, dansGue = i => { const x = i % L, y = (i - x) / L; return Math.abs(x - GUE.x) <= RAYON_GUE && Math.abs(y - GUE.y) <= RAYON_GUE; };
  const per = b.P.periodePouls;
  for (let t = 0; t < opts.tics; t++) {
    script.tic();
    const tic = monde.tic, decide = tic % 10 === PHASE_RIVALES;
    const pouls = tic % per === PHASE_RIVALES && b.n > 0;
    let tenu = false, garde = false;
    if (pouls) {
      poulsDecisions++; if (jetonDans(b, LIBRE) >= 0) poulsJetonLibre++;
      for (let a = 0; a < j.n && !tenu; a++) if (dansGue(j.liste[a])) tenu = true;
      if (tenu) { poulsGueTenu++; if (veineDuGue(monde, b.id, GUE, segment) >= 0) poulsVeineVue++; }
    }
    for (let a = 0; a < b.n; a++) { const i = b.liste[a], m = monde.m[i]; if (m >= 0.5) sucre += 0.0015 * m * monde.lumiere[i]; }
    monde.evenements.length = 0;
    avancer(monde);
    for (const e of monde.evenements) {
      if (e.type === 'telegraphe' && e.org === b.id && e.genre === G.coupeEtrangere) {
        const l = b.etatJ2.telegraphes.find(x => x.genre === G.coupeEtrangere && x.tEffet === e.tEffet);
        if (l && l.acte === 1) { gardesCoupe++; garde = true; }
        if (l && l.acte === 2) { gardesEntaille++; garde = true; }
      }
      if ((e.type === 'entaille' || e.type === 'coupe') && e.attaquant === b.id) actionsGue++;
      if (e.type === 'refus' && e.org === b.id) refus++;
      if (e.type === 'sortAnnonce' && e.org === b.id && e.acte === 'devorer') devorer++;
    }
    if (pouls && tenu && garde) poulsTenusAgis++;
    if (tic % 10 === 0) {
      let m = 0, c = 0, mg = 0;
      for (let a = 0; a < j.n; a++) {
        const i = j.liste[a], zi = dansGue(i);
        for (let k = 0; k < 4; k++) {
          const d = monde.D[4 * i + k]; if (d > m) m = d; if (d >= seuil) c++;
          if (zi && d > mg && monde.proprio[i + monde.voisin[2 * k]] === j.id && dansGue(i + monde.voisin[2 * k])) mg = d;
        }
      }
      if (m > maxD) maxD = m; if (c > maxVeines) maxVeines = c; if (mg > maxDGue) maxDGue = mg;
    }
    if (!decide || b.n === 0) continue;
    const s = monde.travail.decisionRivale, genre = s[16];
    if (genre === 0) continue;
    actions++;
    const nom = nomGenre[genre] ?? String(genre);
    parGenre[nom] = (parGenre[nom] ?? 0) + 1;
    if (genre === G.morsure) morsures++;
  }
  const n1 = j.n, n2 = b.n, b1 = biomasse(monde, j), b2 = biomasse(monde, b);
  return {
    graine, tics: opts.tics, lichen: estLichen(b), periode2: per,
    cellules1: n1, cellules2: n2, biomasse1: +b1.toFixed(6), biomasse2: +b2.toFixed(6), part1: part(n1, n2, b1, b2),
    sucre2: +sucre.toFixed(6), apporte: +monde.apporte[0].toFixed(6), coupesGue: gardesCoupe + gardesEntaille, gardesCoupe, gardesEntaille,
    actionsGue, refus2: refus, poulsDecisions, poulsJetonLibre, rayonGue: RAYON_GUE, poulsGueTenu, poulsVeineVue, poulsTenusAgis,
    gardee: poulsGueTenu > 0 && poulsTenusAgis === poulsGueTenu,
    maxDJoueur: +maxD.toFixed(1), maxDGue: +maxDGue.toFixed(1), seuilCoupe: seuil, maxVeinesJoueur: maxVeines,
    morsures2: morsures, devorer2: devorer, actions2: actions, parGenre2: parGenre, empreinte: empreinteMonde(monde),
  };
}

const lignes = [];
for (let g = opts.graines[0]; g <= opts.graines[1]; g++) {
  const l = jouer(g); lignes.push(l);
  console.log(opts.json ? JSON.stringify(l) : `graine ${g} : cellules ${l.cellules1} / ${l.cellules2}, part 1 ${l.part1}, sucre ${l.sucre2}, gardes du gué ${l.gardesCoupe} coupes et ${l.gardesEntaille} entailles, pouls tenus ${l.poulsTenusAgis}/${l.poulsGueTenu} gardés (veine vue ${l.poulsVeineVue}), D max du joueur ${l.maxDJoueur} (au gué ${l.maxDGue}, seuil de coupe ${l.seuilCoupe}), jeton libre ${l.poulsJetonLibre}/${l.poulsDecisions}, actions ${l.actions2} ${JSON.stringify(l.parGenre2)}`);
}
const n = lignes.length, moy = f => +(lignes.reduce((s, l) => s + f(l), 0) / n).toFixed(3);
const bilan = {
  bilan: true, graines: n, tics: opts.tics, partJoueur: moy(l => l.part1), victoiresLichen: lignes.filter(l => l.part1 === 0).length,
  lichenEteint: lignes.filter(l => l.cellules2 === 0).length, cellules1: moy(l => l.cellules1), cellules2: moy(l => l.cellules2),
  sucre2: moy(l => l.sucre2), coupesGue: lignes.reduce((s, l) => s + l.coupesGue, 0), actionsGue: lignes.reduce((s, l) => s + l.actionsGue, 0),
  maxDJoueur: Math.max(...lignes.map(l => l.maxDJoueur)), grainesAvecVeine: lignes.filter(l => l.maxVeinesJoueur > 0).length,
  poulsJetonLibre: lignes.reduce((s, l) => s + l.poulsJetonLibre, 0), poulsDecisions: lignes.reduce((s, l) => s + l.poulsDecisions, 0),
  gardesCoupe: lignes.reduce((s, l) => s + l.gardesCoupe, 0), gardesEntaille: lignes.reduce((s, l) => s + l.gardesEntaille, 0),
  poulsGueTenu: lignes.reduce((s, l) => s + l.poulsGueTenu, 0), poulsVeineVue: lignes.reduce((s, l) => s + l.poulsVeineVue, 0), poulsTenusAgis: lignes.reduce((s, l) => s + l.poulsTenusAgis, 0),
  grainesTenues: lignes.filter(l => l.poulsGueTenu > 0).length, grainesGardees: lignes.filter(l => l.gardee).length,
  morsures2: lignes.reduce((s, l) => s + l.morsures2, 0), devorer2: lignes.reduce((s, l) => s + l.devorer2, 0), actions2: moy(l => l.actions2),
};
console.log(opts.json ? JSON.stringify(bilan) : `bilan : ${JSON.stringify(bilan)}`);
