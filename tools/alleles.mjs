// PLASMODE v2 — les allèles de la première pioche sous Node (cahier du jalon 2, § 3.10.14, J2-27, J2-28 (f), J2-62b ;
// lot E, tâches 4 et 6). Modes :
//   node tools/alleles.mjs plasticite [--graines 1-20] [--tics 3000]
//       J2-28 (f) : sur l'état de fin de la place de référence (objectif ouvrage, joueur scripté de la scène : l'expert est
//       du lot L), l'aperçu de Plasticité de chaque allèle du locus contre le fantôme de carte de 10 pouls ; par arête,
//       le signe de ΔD de l'aperçu (D*(Q ; μ', Qh') − D) contre celui du fantôme (D au bout − D au départ) ; Choix du
//       cahier : une arête dont |ΔD| au fantôme est sous 1e-9 compte juste si l'aperçu y annonce aussi |ΔD| < 1e-9.
//       Publiée à côté, sans verdict : la lecture appariée (signe de D*(μ', Qh') − D*(μ, Qh) contre celui de D au bout du
//       fantôme de l'allèle moins D au bout du fantôme sauvage).
//       J2-62b (le calcul) : le temps du fantôme de carte de chaque allèle, avancé par appels de 8 ms (le budget plancher
//       du § 6.3), et le budget moyen obtenu par appel.
//   node tools/alleles.mjs parties --locus L --allele A [--graines 1-20] [--tics 9000] --sortie f.json   (locus −1 : sauvage)
//       Les parties de J2-27 (b) et (c) : place de référence, objectif ouvrage, l'allèle exprimé dès le tic 0 (génome porté),
//       joueur scripté de la scène (l'expert est du lot L : ces chiffres sont provisoires, sans verdict), 9 000 tics. À
//       3 000, 6 000 et 9 000 tics : cellules, matière du corps (Σ des nutriments), nourriture laissée (Σ des restes des
//       gisements) ; à 3 000 tics, le vecteur de signature : Longueur du tableau de bord (ossature/ACM), largeur des fronts
//       (largeur moyenne, perpendiculairement à leur cap, des Avancées visibles), période du battement, part de mucus
//       (cellules de la maille sous mucus / cellules vivantes). La teinte de paroi (src/peau/, hors du verdict) n'est pas
//       calculée ici.
//   node tools/alleles.mjs rythme --allele A [--graines 1-20] --sortie f.json      (A : 0 sauvage, 1 à 3)
//       J2-27 (d), Rythme : scène disqueNourri sans commande ; à 150 s, l'arène coupe le Pont visible de plus grand flux
//       (à défaut, la cellule de la veine de plus grand Q) ; revenu cumulé (extrait) de 150 à 300 s.
//   node tools/alleles.mjs largeur --allele A [--graines 1-20] --sortie f.json
//       J2-27 (d), Largeur : scène avancee (ci-dessous) ; tics jusqu'à gisementAtteint du gisement de (52, 20).
//   node tools/alleles.mjs assembler --dossier d
//       Rassemble les sorties : assets/pioche/chiffres.json (allèle moins sauvage, moyenne des graines) et le résumé ;
//       pour Métabolisme, le critère des 900 s (décision 47 : critereMetabolisme, exporté).
//   node tools/alleles.mjs detritus [--graines 1-20] [--tics 9000] [--allele 0|2]
//       Décision 62 (§ 0.10) : avant tout recalage du Charognard, les détritus de la place de référence (objectif ouvrage,
//       joueur scripté, génome porté : sauvage, ou Métabolisme à l'allèle donné, 2 Charognard). À 3 000, 6 000 et 9 000
//       tics, par graine, releveDetritus (exporté) : organismes, détritus de proie (S laissé au sol par les cellules des
//       autres organismes), détritus propres, S repris hors des gisements.
//   node tools/alleles.mjs planches [--graine 1] [--tics 3000]
//       assets/pioche/<locus>-<allele>-A.png (sauvage) et -B.png (allèle), même échelle, à 300 s de la graine 1.
// Toute mesure de temps de ce fichier est prise sous la charge du conteneur (nice -n 19 recommandé).

import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, mondeDe, creerJumelle } from '../src/jeu/partie.js';
import { puissance } from '../src/logique/alea.js';
import { lancerFantomeCarte, avancerFantomeCarte, resultatFantomeCarte } from '../src/logique/evolution/apercus-cartes.js';
import { LOT_PREMIERE_PIOCHE as ALLELES } from '../src/logique/evolution/alleles.js';   // (lot E1 du J3 : les 11 du J2 ; les modes de l'acte II sont au lot E6)

const args = process.argv.slice(2), mode = args[0];
const opt = (nom, defaut) => { const k = args.indexOf(`--${nom}`); return k >= 0 ? args[k + 1] : defaut; };
const plage = s => { const [a, b] = String(s).split('-').map(Number); return Array.from({ length: (b ?? a) - a + 1 }, (_, k) => a + k); };

// les arêtes admises de l'organisme 1 (veines.js)
function aretes(m) {
  const org = m.organismes[1], id = org.id, { proprio, voisin, mur, pasX, pasY } = m, r = [];
  for (let a = 0; a < org.n; a++) {
    const i = org.liste[a];
    for (let k = 0; k < 4; k++) {
      const j = i + voisin[2 * k], ca = i + pasX[2 * k], cb = i + pasY[2 * k], pa = proprio[ca], pb = proprio[cb];
      if ((proprio[j] !== id) || ((mur[ca] | mur[cb]) !== 0) || (pa !== 0 && pa !== id) || (pb !== 0 && pb !== id)) continue;
      r.push(4 * i + k);
    }
  }
  return r;
}
const signe = (d, z) => (Math.abs(d) < z ? 0 : d > 0 ? 1 : -1);

function plasticite() {
  const graines = plage(opt('graines', '1-20')), tics = Number(opt('tics', 3000)), Z = 1e-9;
  const cartes = ALLELES.filter(a => a.locus === 0);
  const total = Object.fromEntries(cartes.map(c => [c.nom, { justes: 0, apparies: 0, aretes: 0, temps: [], appels: 0, calcul: 0 }]));
  let cellulesMax = 0;
  for (const graine of graines) {
    const P = creerPartie({ scene: 'reference', objectif: 'ouvrage', joueur: true }, { graine });
    avancerPartie(P, tics, { auDela: true });
    const m = mondeDe(P), org = m.organismes[1], J = creerJumelle(P), A = aretes(m);
    cellulesMax = Math.max(cellulesMax, org.n);
    const C = m.etatJ2.pioche.cartes;
    cartes.forEach((c, r) => { C[r].locus = c.locus; C[r].allele = c.allele; C[r].greffe = 0; });
    // lecture appariée, publiée à côté : le fantôme du génome sauvage (carte 3 : locus 0, allèle 0), D au bout
    C[3].locus = 0; C[3].allele = 0;
    const hS = lancerFantomeCarte(J.monde, m, 3); while (!avancerFantomeCarte(hS, 1e9, () => 0).fini);
    const DS = Float64Array.from(resultatFantomeCarte(hS).D), pw0 = puissance(org.P.mu), Qh0 = org.P.Qh;
    const ligne = [`graine ${graine} : ${org.n} cellules, ${A.length} arêtes`];
    cartes.forEach((c, r) => {
      const mu = c.valeurs.mu, Qh = c.valeurs.Qh, pw = puissance(mu);
      const h = lancerFantomeCarte(J.monde, m, r);
      const t0 = performance.now(); let appels = 0, calcul = 0, R;
      do { const a = performance.now(); R = avancerFantomeCarte(h, 8, () => performance.now()); calcul += performance.now() - a; appels++; } while (!R.fini);
      const duree = performance.now() - t0, F = resultatFantomeCarte(h);
      let justes = 0, apparies = 0;
      for (const e of A) {
        const p = pw(m.Q[e] / Qh), dEt = org.P.Dmin + org.P.Dmax * p / (1 + p), dA = dEt - m.D[e], dF = F.D[e] - F.D0[e];
        justes += signe(dA, Z) === signe(dF, Z) ? 1 : 0;
        const p0 = pw0(m.Q[e] / Qh0), dA2 = dEt - (org.P.Dmin + org.P.Dmax * p0 / (1 + p0)), dF2 = F.D[e] - DS[e];
        apparies += signe(dA2, Z) === signe(dF2, Z) ? 1 : 0;
      }
      const T = total[c.nom]; T.justes += justes; T.apparies += apparies; T.aretes += A.length; T.temps.push(duree); T.appels += appels; T.calcul += calcul;
      ligne.push(`${c.nom} ${(100 * justes / A.length).toFixed(1)} % (${(duree / 1000).toFixed(2)} s, ${appels} appels)`);
    });
    console.log(ligne.join(' ; '));
  }
  const resume = {};
  for (const c of cartes) {
    const T = total[c.nom];
    resume[c.nom] = {
      part: T.justes / T.aretes, justes: T.justes, partAppariee: T.apparies / T.aretes, aretes: T.aretes,
      tempsMax: Math.max(...T.temps) / 1000, tempsMoyen: T.temps.reduce((a, b) => a + b, 0) / T.temps.length / 1000,
      budgetMoyenParAppel: T.calcul / T.appels,
    };
  }
  console.log(JSON.stringify({ mesure: 'J2-28f et J2-62b (calcul)', graines: `${graines[0]}-${graines.at(-1)}`, tics, cellulesMax, resume }, null, 1));
}

// ---------------------------------------------------------------- tâche 6

import { writeFileSync, readFileSync, readdirSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { soumettreJoueur, evenements } from '../src/jeu/partie.js';
import { tableauDeBord, lireStructures } from '../src/logique/structures/index.js';
import { couperSegment } from '../src/logique/coupe.js';
import { image, ecrireImage } from './voir.mjs';
import { LOCUS } from '../src/logique/evolution/genome.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const genomeDe = (locus, allele) => { const g = new Array(LOCUS).fill(0); if (locus >= 0) g[locus] = allele; return g; };
const porteDe = (locus, allele) => (locus >= 0 ? { porte: { genome: genomeDe(locus, allele) } } : {});
const ecrire = (f, o) => { writeFileSync(f, JSON.stringify(o)); console.log(f); };

/** La scène avancee (§ 2.2, Choix du lot E) : un objet de lieu passé à creerPartie. « Sans mur » : la boîte ronde, que le
 * chargeur exige, a un rayon (66, le plus grand permis) qui couvre toute la maille (seul le bord de la maille est en murs). 299 S = 23 S × 13 cellules
 * (disque de rayon 2) ; 715 S = 55 S × 13. */
export const AVANCEE = Object.freeze({
  nom: 'avancee', refLieu: 9001, acte: 1, largeur: 100, hauteur: 40,
  murs: { boiteRonde: { cx: 50, cy: 20, rayon: 66 } }, depart: { x: 12, y: 20 }, goutte: 40,
  gisements: [
    { numero: 0, x: 12, y: 20, rayon: 2, parCellule: 23, richesse10: 10, odorat: 6 },
    { numero: 1, x: 52, y: 20, rayon: 2, parCellule: 55, richesse10: 10, odorat: 6 },
  ],
  notions: ['appel'], fin: 3000, objectif: null, observateur: null, vigilanceDepart: 0, curiositeDepart: 1, zonesCachees: [],
});

// largeur moyenne des Avancées visibles, perpendiculairement à leur cap (null sans Avancée)
const avancees = [];
function largeurFronts(m, org) {
  const n = lireStructures(m, org, avancees); let s = 0, k = 0;
  for (let a = 0; a < n; a++) {
    const st = avancees[a]; if (st.type !== 'avancee') continue;
    const dx = st.a.dx, dy = st.a.dy, nn = Math.hypot(dx, dy); if (!(nn > 0)) continue;
    const px = -dy / nn, py = dx / nn; let lo = Infinity, hi = -Infinity;
    for (let c = 0; c < st.nCellules; c++) { const i = st.cellules[c], v = (i % m.L) * px + ((i / m.L) | 0) * py; if (v < lo) lo = v; if (v > hi) hi = v; }
    s += hi - lo + 1; k++;
  }
  return k > 0 ? s / k : null;
}

function releve(m) {
  const org = m.organismes[1], G = m.etat.gisements;
  let matiere = 0; for (let k = 0; k < m.K; k++) matiere += org.etat.bilan.matiere[k];
  let nourriture = 0; for (let g = 1; g < G.length; g++) nourriture += G[g].reste;
  return { cellules: org.n, matiere, nourriture };
}

function parties() {
  const locus = Number(opt('locus', -1)), allele = Number(opt('allele', 0)), graines = plage(opt('graines', '1-20')), tics = Number(opt('tics', 9000));
  const res = [];
  for (const graine of graines) {
    const P = creerPartie({ scene: 'reference', objectif: 'ouvrage', joueur: true }, { graine, ...porteDe(locus, allele) });
    const m = mondeDe(P), org = m.organismes[1], r = { graine };
    for (const t of [3000, 6000, 9000]) {
      if (t > tics) break;
      avancerPartie(P, t - m.tic, { auDela: true }); evenements(P);
      r[`t${t / 10}`] = releve(m);
      if (t === 3000) {
        const tb = tableauDeBord(m, org, {});
        let mucus = 0; for (let i = 0; i < m.N; i++) mucus += m.mucus[i] > 0 ? 1 : 0;
        r.signature = { longueur: tb.longueur, largeurFronts: largeurFronts(m, org), periode: org.P.periodePouls, mucus: org.n > 0 ? mucus / org.n : null };
      }
    }
    res.push(r);
  }
  ecrire(opt('sortie'), { mode: 'parties', locus, allele, tics, res });
}

function rythme() {
  const allele = Number(opt('allele', 0)), graines = plage(opt('graines', '1-20')), res = [];
  for (const graine of graines) {
    const P = creerPartie({ scene: 'disqueNourri' }, { graine, ...porteDe(allele > 0 ? 1 : -1, allele) });
    const m = mondeDe(P), org = m.organismes[1];
    avancerPartie(P, 1500, { auDela: true }); evenements(P);
    // le Pont visible de plus grand flux ; à défaut, la cellule de l'arête de plus grand Q
    const st = []; const n = lireStructures(m, org, st); let cible = -1, meilleur = -1, quoi = 'veine';
    for (let a = 0; a < n; a++) if (st[a].type === 'pont' && Math.abs(st[a].a.flux) > meilleur) { meilleur = Math.abs(st[a].a.flux); cible = st[a].cellules[st[a].nCellules >> 1]; quoi = 'pont'; }
    if (cible < 0) { let q = -1; for (let a = 0; a < org.n; a++) { const i = org.liste[a]; for (let k = 0; k < 4; k++) if (m.Q[4 * i + k] > q) { q = m.Q[4 * i + k]; cible = i; } } }
    const x = cible % m.L, y = (cible / m.L) | 0;
    const coupees = couperSegment(m, org, x, y, x, y);
    const r0 = org.etat.cumul.extrait[0];
    avancerPartie(P, 1500, { auDela: true }); evenements(P);
    res.push({ graine, coupe: quoi, coupees, revenu: org.etat.cumul.extrait[0] - r0 });
  }
  ecrire(opt('sortie'), { mode: 'rythme', allele, res });
}

function largeur() {
  const allele = Number(opt('allele', 0)), graines = plage(opt('graines', '1-20')), res = [];
  for (const graine of graines) {
    const P = creerPartie(AVANCEE, { graine, ...porteDe(allele > 0 ? 2 : -1, allele) });
    const m = mondeDe(P);
    soumettreJoueur(P, { type: 'appeler', org: 1, x: 52, y: 20, typeAppel: 'gisement' });
    let atteint = -1, refus = null;
    for (let t = 0; t < 3000 && atteint < 0; t++) {
      avancerPartie(P, 1, { auDela: true });
      for (const e of evenements(P)) {
        // (le gisement de (52, 20) n'est pas révélé au tic 0 : l'Appel de gisement est refusé, « invalide » ; l'arène pose
        // alors, au tic suivant, l'Appel sans type, que la logique tire de la cible : une étendue ; Choix noté au rapport)
        if (e.type === 'refus' && refus === null) { refus = e.raison; soumettreJoueur(P, { type: 'appeler', org: 1, x: 52, y: 20 }); }
        if (e.type === 'gisementAtteint' && e.x === 52 && e.y === 20 && e.org === 1) atteint = e.tic;
      }
    }
    res.push({ graine, tics: atteint, refus });
    void m;
  }
  ecrire(opt('sortie'), { mode: 'largeur', allele, res });
}

/** Le seuil du critère des 900 s de Métabolisme (décision 47) : 15 % de cellules ou de matière. */
export const GAIN_METABOLISME = 0.15;
const GRAINES_METABOLISME = 20;

/**
 * Le critère des 900 s de Métabolisme (§ 0.9, décision 47) sur deux listes de parties ({ graine, t900: { cellules,
 * matiere } }), sauvage et allèle, appariées par graine. Pour chaque grandeur : gain = moyenne des différences appariées
 * (allèle − sauvage) / moyenne du sauvage apparié ; min et max : le plus petit et le plus grand écart relatif d'une
 * graine ((a − s)/s). Atteint si l'un des deux gains vaut au moins 15 %, sur 20 graines appariées au moins. Rend
 * { graines, sansPaire, cellules: { gain, min, max }, matiere: { … }, atteint, verdict }.
 */
export function critereMetabolisme(sauvage, allele) {
  const parGraine = new Map(sauvage.filter(r => r.t900).map(r => [r.graine, r.t900]));
  const paires = [], vus = new Set();
  for (const r of allele) if (r.t900 && parGraine.has(r.graine)) { paires.push([parGraine.get(r.graine), r.t900]); vus.add(r.graine); }
  const sansPaire = [...new Set([...sauvage, ...allele].map(r => r.graine))].filter(g => !vus.has(g)).sort((a, b) => a - b);
  const grandeur = cle => {
    if (paires.length === 0) return { gain: null, min: null, max: null };
    let d = 0, t = 0, min = Infinity, max = -Infinity;
    for (const [s, a] of paires) {
      d += a[cle] - s[cle]; t += s[cle];
      const e = s[cle] !== 0 ? (a[cle] - s[cle]) / s[cle] : null;
      if (e !== null) { if (e < min) min = e; if (e > max) max = e; }
    }
    return { gain: t !== 0 ? d / t : null, min: Number.isFinite(min) ? min : null, max: Number.isFinite(max) ? max : null };
  };
  const cellules = grandeur('cellules'), matiere = grandeur('matiere');
  const assez = paires.length >= GRAINES_METABOLISME;
  const vaut = g => g !== null && g >= GAIN_METABOLISME;
  const atteint = assez && (vaut(cellules.gain) || vaut(matiere.gain));
  return { graines: paires.length, sansPaire, cellules, matiere, atteint, verdict: !assez ? 'graines insuffisantes' : atteint ? 'atteint' : 'manqué' };
}

const moyenne = a => { const v = a.filter(x => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const ecart = (a, s) => (a === null || s === null || s === 0 ? null : Math.abs(a - s) / Math.abs(s));

function assembler() {
  const dossier = opt('dossier'), lus = readdirSync(dossier).filter(f => f.endsWith('.json')).sort().map(f => JSON.parse(readFileSync(path.join(dossier, f), 'utf8')));
  // les tranches de graines d'un même (mode, locus, allèle) sont réunies, triées par graine
  const groupes = new Map();
  for (const f of lus) {
    const cle = `${f.mode}|${f.locus ?? ''}|${f.allele}`, g = groupes.get(cle);
    if (g) g.res.push(...f.res); else groupes.set(cle, { ...f, res: [...f.res] });
  }
  const fichiers = [...groupes.values()];
  for (const f of fichiers) f.res.sort((a, b) => a.graine - b.graine);
  const P = fichiers.filter(f => f.mode === 'parties'), sauvage = P.find(f => f.locus < 0);
  const chiffres = {}, signatures = {}, distinction = {};
  const moy = (f, t, cle) => moyenne(f.res.map(r => r[t]?.[cle]));
  const sig = (f, cle) => moyenne(f.res.map(r => r.signature?.[cle]));
  for (const f of P.filter(f => f.locus >= 0)) {
    const nom = ALLELES.find(a => a.locus === f.locus && a.allele === f.allele).nom;
    const c = {};
    for (const t of ['t300', 't600', 't900']) c[t] = Object.fromEntries(['cellules', 'matiere', 'nourriture'].map(k => [k, moy(f, t, k) - moy(sauvage, t, k)]));
    (chiffres[f.locus] ??= {})[f.allele] = c;
    signatures[nom] = Object.fromEntries(['longueur', 'largeurFronts', 'periode', 'mucus'].map(k => [k, { allele: sig(f, k), sauvage: sig(sauvage, k), ecart: ecart(sig(f, k), sig(sauvage, k)) }]));
    if (f.locus === 0) distinction[nom] = { mesure: 'Longueur/ACM à 300 s', ecart: ecart(sig(f, 'longueur'), sig(sauvage, 'longueur')) };
    if (f.locus === 4) distinction[nom] = { mesure: 'critère des 900 s (décision 47) : gain apparié de cellules ou de matière ≥ 15 %', t900: c.t900, critere: critereMetabolisme(sauvage.res, f.res) };
  }
  for (const mode of ['rythme', 'largeur']) {
    const F = fichiers.filter(f => f.mode === mode), s = F.find(f => f.allele === 0); if (!s) continue;
    const cle = mode === 'rythme' ? 'revenu' : 'tics', ms = moyenne(s.res.map(r => r[cle] >= 0 ? r[cle] : null));
    for (const f of F.filter(f => f.allele > 0)) {
      const nom = ALLELES.find(a => a.locus === (mode === 'rythme' ? 1 : 2) && a.allele === f.allele).nom, ma = moyenne(f.res.map(r => r[cle] >= 0 ? r[cle] : null));
      distinction[nom] = { mesure: mode === 'rythme' ? 'revenu cumulé 150-300 s après la coupe (disqueNourri)' : 'tics jusqu\'à gisementAtteint (avancee)', allele: ma, sauvage: ms, ecart: ecart(ma, ms),
        atteints: mode === 'largeur' ? f.res.filter(r => r.tics >= 0).length : undefined, atteintsSauvage: mode === 'largeur' ? s.res.filter(r => r.tics >= 0).length : undefined };
    }
  }
  mkdirSync(path.join(RACINE, 'assets/pioche'), { recursive: true });
  writeFileSync(path.join(RACINE, 'assets/pioche/chiffres.json'), JSON.stringify(chiffres, null, 1) + '\n');
  console.log(JSON.stringify({ graines: sauvage.res.length, signatures, distinction }, null, 1));
}

function planches() {
  const graine = Number(opt('graine', 1)), tics = Number(opt('tics', 3000)), dossier = path.join(RACINE, 'assets/pioche');
  mkdirSync(dossier, { recursive: true });
  const rendu = (locus, allele) => {
    const P = creerPartie({ scene: 'reference', objectif: 'ouvrage', joueur: true }, { graine, ...porteDe(locus, allele) });
    avancerPartie(P, tics, { auDela: true });
    return image(mondeDe(P), { S: 4 });
  };
  const A = rendu(-1, 0);
  for (const a of ALLELES) {
    ecrireImage(path.join(dossier, `${a.locus}-${a.allele}-A.png`), A);
    ecrireImage(path.join(dossier, `${a.locus}-${a.allele}-B.png`), rendu(a.locus, a.allele));
    console.log(`${a.locus}-${a.allele} ${a.nom}`);
  }
}

/**
 * Les détritus vus par l'organisme o (décision 62, § 0.10) : { organismes (numéros d'organisme du monde), proie (S laissé
 * au sol par les cellules des autres organismes : leurs morts au sol et leurs coupes, Σ cumul.detritus[0]), propre (le S
 * que o a laissé au sol), repris (le S que o a pris hors des gisements, cumul.extrait − cumul.extraitGisement : le sol des
 * détritus, où la règle du Charognard lit richesseDetritus fois la richesse) }.
 */
export function releveDetritus(monde, o) {
  const O = monde.organismes;
  let proie = 0;
  for (let q = 1; q < O.length; q++) if (q !== o) proie += O[q].etat.cumul.detritus[0];
  const c = O[o].etat.cumul;
  return { organismes: O.length - 1, proie, propre: c.detritus[0], repris: c.extrait[0] - c.extraitGisement[0] };
}

function detritus() {
  const allele = Number(opt('allele', 0)), graines = plage(opt('graines', '1-20')), tics = Number(opt('tics', 9000)), res = [];
  for (const graine of graines) {
    const P = creerPartie({ scene: 'reference', objectif: 'ouvrage', joueur: true }, { graine, ...porteDe(allele > 0 ? 4 : -1, allele) });
    const m = mondeDe(P), r = { graine };
    for (const t of [3000, 6000, 9000]) {
      if (t > tics) break;
      avancerPartie(P, t - m.tic, { auDela: true }); evenements(P);
      r[`t${t / 10}`] = { ...releveDetritus(m, 1), extrait: m.organismes[1].etat.cumul.extrait[0], cellules: m.organismes[1].n };
    }
    res.push(r); console.log(JSON.stringify(r));
  }
  const fin = `t${Math.min(9000, tics) / 10}`, somme = cle => res.reduce((a, r) => a + (r[fin]?.[cle] ?? 0), 0);
  console.log(JSON.stringify({ mesure: 'détritus de la place de référence (décision 62)', allele, graines: `${graines[0]}-${graines.at(-1)}`, tics,
    organismesMax: Math.max(...res.map(r => r[fin]?.organismes ?? 0)), proie: somme('proie'), propre: somme('propre'), repris: somme('repris'), extrait: somme('extrait') }));
}

const modes = { plasticite, parties, rythme, largeur, assembler, planches, detritus };
// lancé en ligne de commande seulement (les essais importent critereMetabolisme)
if (process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!modes[mode]) { console.error(`modes : ${Object.keys(modes).join(', ')}`); process.exit(2); }
  modes[mode]();
}
