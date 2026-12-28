// PLASMODE v2 — la sonde de topologie du corps délié de Carmin (décision 145 d du cahier du J3, lot L3, tâche 5), versée
// au dépôt par les décisions 78 (f) et 86 (j). Une partie de Carmin jouée par le Scripté (comme tools/sondes/carmin-l32.mjs,
// par tools/verif-carmin.mjs, scripteCarmin) ; à chaque événement `delie` du joueur (organisme 1) de `seuil` cellules ou
// plus (10 par défaut, celui de carmin-l32), au tic de la composition des corps (coeur.js, composerCorps, tic ≡ 9 mod 10),
// elle relève ce que porte la branche déliée et ce qui l'a séparée :
//   - deliee et avecCoeur (le corps du premier cœur non provisoire du joueur) : cellules, cellules sur C1 et sur C2
//     (gisements 7 et 8 du lieu), cellules de Citerne (facteurC 4), stock de P (la formule de stockCompte,
//     objectifs-acte2.js, cellule par cellule : provision + (capacité·m + capacitéVeine·vol)·facteurC·φ + chantier) ;
//   - lien : les paires de cellules voisines (8 directions) l'une de la branche, l'autre du corps du cœur, et ce qui ferme
//     chaque pas (mur, cellule d'un autre organisme sur un coin du pas diagonal ; `ouvertes` reste 0 pour un délié) ;
//   - perdues : les cellules du joueur à la composition d'avant (10 tics plus tôt) dans le corps qui portait la branche et
//     le cœur, qui ne sont plus au joueur, par nouveau propriétaire (0 libre, 2 Carmin…) ; `pont` : celles d'entre elles
//     voisines à la fois de la branche et du corps du cœur (x, y, propriétaire, gisement du lieu ou −1) ;
//   - coeurs : les cœurs du joueur (cellule, corps, provisoire) ; evenements : ceux du joueur et de Carmin des 600 tics
//     d'avant (coeurDeplace, coeurAffame, retracte, morsurePosee, morsureLevee, intervention) et les commandes du joueur
//     au journal sur la même fenêtre.
// Option `suivre` : des cellules [x, y] dont elle relève, tous les 10 tics (tic ≡ 9 mod 10), le propriétaire, la biomasse
// m, le volume de veine vol, et les cellules du joueur dans le carré 5 × 5 centré (`historique`, par cellule) : la mort
// d'une cellule de pont (m ≤ mMort, croissance.js, releverMorts) et l'amincissement du col qui la précède.
// Elle lit la logique (sonde, hors de la frontière des Scriptés) et ne change rien.
//
// Usage : node tools/sondes/delie-carmin-l35.mjs [--graine=8] [--duree=7210] [--seuil=10] [--options='{...}'] [--suivre=x,y[;x,y]]
//         [--json]
import { creerPartie, avancerPartie, etatPartie, mondeDe, evenements, journal } from '../../src/jeu/partie.js';
import { prendrePiochePassable } from '../automates/pioche-passable.mjs';
import { FACTEUR_C_CITERNE } from '../../src/logique/organes/organes.js';
import { lieuCarmin, scripteCarmin } from '../verif-carmin.mjs';

/** Les colonies (numéros du lieu ; le monde les numérote + 1). */
export const C1 = 7, C2 = 8;
/** Les options du Scripté qui jouent la partie sans l'étape qui garde le corps relié (décision 145 d) : aucune à ce jour. */
export const OPTIONS_SANS_RELIER = Object.freeze({});
const FENETRE = 600, TYPES = new Set(['coeurDeplace', 'coeurAffame', 'retracte', 'morsurePosee', 'morsureLevee', 'intervention']);

// le stock de P d'une cellule, la formule de stockCompte (objectifs-acte2.js)
function stockCellule(monde, org, i) {
  const k = 1, P = org.P;
  return monde.provision[k][i] + (P.capacite[k] * monde.m[i] + P.capaciteVeine[k] * monde.vol[i]) * monde.facteurC[i] * monde.phi[k][i] + monde.chantier[k][i];
}

function bilanCorps(monde, org, lab) {
  const { corps, gisement, facteurC } = monde;
  const r = { corps: lab, cellules: 0, surC1: 0, surC2: 0, citerne: 0, stockP: 0 };
  if (lab <= 0) return r;
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    if (corps[i] !== lab) continue;
    r.cellules++;
    if (gisement[i] === C1 + 1) r.surC1++; else if (gisement[i] === C2 + 1) r.surC2++;
    if (facteurC[i] === FACTEUR_C_CITERNE) r.citerne++;
    r.stockP += stockCellule(monde, org, i);
  }
  r.stockP = +r.stockP.toFixed(2);
  return r;
}

/**
 * Une partie de Carmin (graine, durée en tics, seuil de cellules d'un délié, options du Scripté) : { graine, options,
 * delies: [relevé par délié], evenementsDelie: [{ tic, corps, cellules }] (les événements delie du joueur au seuil), fin }.
 */
export function sonderDelie({ graine = 8, duree = 7210, seuil = 10, options = {}, suivre = [], source = null } = {}) {
  if (!(Number.isInteger(graine) && graine >= 1)) throw new RangeError(`delie-carmin-l35 : graine ${graine} (un entier ≥ 1)`);
  if (!(Number.isInteger(duree) && duree >= 1)) throw new RangeError(`delie-carmin-l35 : durée ${duree}`);
  if (!(Number.isInteger(seuil) && seuil >= 1)) throw new RangeError(`delie-carmin-l35 : seuil ${seuil}`);
  const A = scripteCarmin(options);
  const P = creerPartie(source ?? lieuCarmin(), { graine }), monde = mondeDe(P), joueur = monde.organismes[1], L = monde.L;
  const { proprio, corps, voisin, pasX, pasY, mur, gisement } = monde;
  // la composition d'avant : les cellules du joueur et leur corps
  let avantN = 0;
  const avantCell = new Int32Array(proprio.length), avantCorps = new Int32Array(proprio.length);
  const garder = () => { avantN = joueur.n; for (let a = 0; a < joueur.n; a++) { const i = joueur.liste[a]; avantCell[a] = i; avantCorps[a] = corps[i]; } };
  const recents = [], delies = [], evenementsDelie = [];
  for (const c of suivre) if (!(Array.isArray(c) && c.length === 2 && c.every(v => Number.isInteger(v) && v >= 0) && c[0] < L && c[1] < monde.H)) throw new RangeError(`delie-carmin-l35 : cellule à suivre ${JSON.stringify(c)}`);
  const historique = suivre.map(([x, y]) => ({ x, y, releves: [] }));
  const releverSuivies = () => {
    for (const h of historique) {
      const i = h.y * L + h.x;
      let n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = h.x + dx, Y = h.y + dy; if (X >= 0 && Y >= 0 && X < L && Y < monde.H && proprio[Y * L + X] === 1) n++; }
      h.releves.push({ tic: monde.tic - 1, proprio: proprio[i], m: +monde.m[i].toFixed(4), vol: +monde.vol[i].toFixed(4), carre5: n });
    }
  };
  evenements(P);
  for (let t = 0; t < duree; t++) {
    const t0 = monde.tic;
    if (avancerPartie(P, 1) === 0) break;
    const ev = evenements(P);
    for (const e of ev) if (TYPES.has(e.type) && (e.org === 1 || e.org === 2 || e.type === 'intervention')) recents.push(e);
    while (recents.length > 0 && recents[0].tic < t0 - FENETRE) recents.shift();
    const dl = ev.filter(e => e.type === 'delie' && e.org === 1 && e.cellules >= seuil);
    for (const e of dl) {
      evenementsDelie.push({ tic: e.tic, corps: e.corps, cellules: e.cellules });
      const cs = joueur.etat.coeurs, coeurs = cs.map(H => ({ cellule: H.cellule, corps: H.cellule >= 0 ? corps[H.cellule] : 0, provisoire: H.provisoire !== 0 }));
      const H0 = coeurs.find(c => !c.provisoire), labC = H0 ? H0.corps : 0, labD = e.corps;
      const lien = { paires: 0, mur: 0, autre: 0, ouvertes: 0 };
      const dansD = i => proprio[i] === 1 && corps[i] === labD, dansC = i => proprio[i] === 1 && corps[i] === labC;
      for (let a = 0; a < joueur.n; a++) {
        const i = joueur.liste[a];
        if (corps[i] !== labD) continue;
        for (let d = 0; d < 8; d++) {
          const j = i + voisin[d];
          if (!dansC(j)) continue;
          const ca = i + pasX[d], cb = i + pasY[d], pa = proprio[ca], pb = proprio[cb];
          lien.paires++;
          if ((mur[ca] | mur[cb]) !== 0) lien.mur++;
          else if ((pa !== 0 && pa !== 1) || (pb !== 0 && pb !== 1)) lien.autre++;
          else lien.ouvertes++;
        }
      }
      // les perdues : du corps d'avant qui portait la branche et le cœur
      const labsAvant = new Set();
      for (let a = 0; a < avantN; a++) { const i = avantCell[a]; if (dansD(i) || dansC(i)) labsAvant.add(avantCorps[a]); }
      const perdues = { total: 0, parProprio: {}, pont: [] };
      for (let a = 0; a < avantN; a++) {
        const i = avantCell[a];
        if (!labsAvant.has(avantCorps[a]) || proprio[i] === 1) continue;
        perdues.total++;
        const p = String(proprio[i]); perdues.parProprio[p] = (perdues.parProprio[p] ?? 0) + 1;
        let vD = false, vC = false;
        for (let d = 0; d < 8; d++) { const j = i + voisin[d]; vD ||= dansD(j); vC ||= dansC(j); }
        if (vD && vC) perdues.pont.push({ x: i % L, y: (i / L) | 0, proprio: proprio[i], gisement: gisement[i] > 0 ? gisement[i] - 1 : -1 });
      }
      const cmd = journal(P).filter(j => j.tic >= e.tic - FENETRE && j.commande !== null && typeof j.commande === 'object' && (j.commande.org ?? 1) === 1)
        .map(j => ({ tic: j.tic, type: j.commande.type }));
      delies.push({
        tic: e.tic, corps: labD, cellules: e.cellules, cellulesJoueur: joueur.n, labsAvant: labsAvant.size,
        deliee: bilanCorps(monde, joueur, labD), avecCoeur: bilanCorps(monde, joueur, labC), lien, perdues, coeurs,
        evenements: recents.filter(x => x.tic >= e.tic - FENETRE).map(x => ({ ...x })), commandes: cmd,
      });
    }
    if (t0 % 10 === 9) { garder(); if (historique.length > 0) releverSuivies(); }
    A.apres(P, ev);
    prendrePiochePassable(P);
    if (etatPartie(P).etat !== 'enCours') break;
  }
  const f = etatPartie(P);
  return { graine, options, delies, evenementsDelie, historique, mMort: joueur.P.mMort, fin: { issue: f.etat, cause: f.cause ?? null, tic: monde.tic } };
}

// ------------------------------------------------------------------------------------------- ligne de commande

if (import.meta.url === `file://${process.argv[1]}`) {
  const o = { graine: 8, duree: 7210, seuil: 10, options: {}, suivre: [], json: false };
  let faux = false;
  for (const a of process.argv.slice(2)) {
    const m = /^--(graine|duree|seuil)=(\d+)$/.exec(a);
    if (m) o[m[1]] = Number(m[2]);
    else if (a.startsWith('--options=')) { try { o.options = JSON.parse(a.slice(10)); } catch { faux = true; } }
    else if (/^--suivre=\d+,\d+(;\d+,\d+)*$/.test(a)) o.suivre = a.slice(9).split(';').map(c => c.split(',').map(Number));
    else if (a === '--json') o.json = true;
    else faux = true;
  }
  let r;
  try { if (faux) throw new RangeError('option inconnue'); r = sonderDelie(o); } catch (e) {
    console.error(`${e.message}\nusage : node tools/sondes/delie-carmin-l35.mjs [--graine=8] [--duree=7210] [--seuil=10] [--options='{...}'] [--suivre=x,y[;x,y]] [--json]`);
    process.exit(2);
  }
  if (o.json) console.log(JSON.stringify(r));
  else {
    for (const d of r.delies) {
      console.log(`tic ${d.tic} : délié de ${d.cellules} cellules (joueur ${d.cellulesJoueur})`);
      console.log(`  branche   ${JSON.stringify(d.deliee)}`);
      console.log(`  avec cœur ${JSON.stringify(d.avecCoeur)}`);
      console.log(`  lien ${JSON.stringify(d.lien)} ; perdues ${JSON.stringify({ total: d.perdues.total, parProprio: d.perdues.parProprio })}`);
      console.log(`  pont ${JSON.stringify(d.perdues.pont)}`);
      console.log(`  cœurs ${JSON.stringify(d.coeurs)}`);
      for (const x of d.evenements) console.log(`  ${JSON.stringify(x)}`);
      console.log(`  commandes ${JSON.stringify(d.commandes)}`);
    }
    for (const h of r.historique) {
      console.log(`cellule (${h.x}, ${h.y}), mMort ${r.mMort} :`);
      let p = null;
      for (const x of h.releves) {
        const k = `${x.proprio}|${x.carre5}`;
        if (x.tic % 300 === 299 || k !== p) console.log(`  ${JSON.stringify(x)}`);
        p = k;
      }
    }
    console.log(JSON.stringify({ graine: r.graine, options: r.options, fin: r.fin }));
  }
}
