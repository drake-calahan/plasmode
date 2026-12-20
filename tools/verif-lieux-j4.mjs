// PLASMODE v2 — l'outil des lieux des actes III et IV (cahier du J4, § 4.1 et § 4.9 ; un seul outil pour les sept lieux,
// sur le modèle de tools/verif-dedale.mjs) ; lot L11, tâche 2 : le relevé du corps du Noir, lancé seul depuis l'état
// porté type, sans joueur et avec le scripté minimal. `--verdict`, `--prochain` et les variantes du Scripté et de la
// parade (`complet`, `relevé` de J4-47) viennent à l'étape 3 du lot.
//
//   nice -n 19 node tools/verif-lieux-j4.mjs --lieu noir --variante sansJoueur|minimal [--graines a-b] [--duree t]
//        [--essai <nom>]
//
// Sans --essai, les lignes vont à la sortie ; avec, elles s'ajoutent à docs/v2/j4/verif-<lieu>-<essai>.jsonl (en-tête
// d'abord, à la création du fichier). Une ligne par partie : graine (de campagne), variante, duree, issue, ticGagne ;
// tic0 (cellules, jetons, trésor, gisements révélés au tic 0, après le départ pré-simulé) ; reveles (pour chaque gisement
// du lieu, le tic de la partie où il est révélé au joueur, 0 s'il l'est au tic 0, null jamais) ; listes (le tic où le
// k-ième gisement de la liste de l'objectif est vu, k = 1 à 8) ; M (matière M du joueur : trésor des cœurs, stock du corps,
// prélevé des calcites ; à chaque minute et à la fin) ; cellules (à chaque minute) ; azur (cellules d'Azur à la fin) ;
// matiere.ecartMax (l'écart relatif le plus grand de la matière de chaque nutriment au tic 0, § 2 de J4-47) ; empreinteFin.
import { appendFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mondeDe } from '../src/jeu/partie.js';
import { matiere } from '../src/logique/monde.js';
import { jouerPartieActes34, lireLieuActes34 } from './arene-actes34.mjs';

/** Les variantes du relevé de ce lot et leur automate. */
export const VARIANTES = Object.freeze({ sansJoueur: 'inerte', minimal: 'minimal' });
const MINUTE = 600, KM = 2;

// la matière M du joueur : trésors de ses cœurs, et stock de ses cellules (réserve, stocks mobiles, chantier)
function matiereM(monde) {
  const org = monde.organismes[1];
  let tresor = 0, corps = 0;
  if (!org || monde.K <= KM) return { tresor, corps };
  for (const c of org.etat.coeurs) tresor += c.tresor[KM];
  const P = org.P, cap = P.capacite[KM], capV = P.capaciteVeine[KM], pv = monde.provision[KM], phi = monde.phi[KM], ch = monde.chantier[KM];
  for (let a = 0; a < org.n; a++) { const i = org.liste[a]; corps += pv[i] + (cap * monde.m[i] + capV * monde.vol[i]) * phi[i] + ch[i]; }
  return { tresor, corps };
}
// le M prélevé des calcites du lieu (initial − reste, numéros du lieu)
const preleveCalcites = (monde, d) => d.gisements.filter(g => g.nature === 'calcite').reduce((s, g) => { const G = monde.etat.gisements[g.numero + 1]; return s + (G.initial - G.reste); }, 0);
const arrondi = v => Math.round(v * 1000) / 1000;

/** Joue une partie du relevé : lieu `d` (données), graine de campagne, variante ; rend sa ligne. */
export function releverPartie({ d, graine, variante, duree = null }) {
  if (!Object.hasOwn(VARIANTES, variante)) throw new RangeError(`relevé : variante « ${variante} » (${Object.keys(VARIANTES).join(', ')})`);
  const nG = d.gisements.length, liste = d.objectif && Array.isArray(d.objectif.gisements) ? d.objectif.gisements : [];
  const reveles = Array(nG).fill(null), minutes = [];
  let m0 = null, tic0 = null, ecartMax = 0;
  const releverRevele = (monde, t) => { for (let g = 0; g < nG; g++) if (reveles[g] === null && ((monde.etat.gisementsReveles[g + 1] ?? 0) & 1) !== 0) reveles[g] = t; };
  const vus = () => liste.filter(g => reveles[g] !== null).length;
  const auDepart = P => {
    const monde = mondeDe(P), org = monde.organismes[1];
    m0 = Array.from({ length: monde.K }, (_, k) => matiere(monde, k));
    releverRevele(monde, 0);
    tic0 = { cellules: org.n, jetons: org.etat.jetons.length, tresor: Array.from(org.etat.coeurs[0].tresor, arrondi), reveles: reveles.map((t, g) => (t === 0 ? g : -1)).filter(g => g >= 0) };
  };
  const suivre = (P, ev, t) => {
    const monde = mondeDe(P);
    for (let k = 0; k < monde.K; k++) ecartMax = Math.max(ecartMax, Math.abs(matiere(monde, k) - m0[k]) / Math.max(1, Math.abs(m0[k])));
    releverRevele(monde, t + 1);
    if ((t + 1) % MINUTE === 0) {
      const M = matiereM(monde);
      minutes.push({ tic: t + 1, cellules: monde.organismes[1].n, vus: vus(), M: { tresor: arrondi(M.tresor), corps: arrondi(M.corps), calcites: arrondi(preleveCalcites(monde, d)) } });
    }
  };
  const l = jouerPartieActes34({ source: d, graine, automate: VARIANTES[variante], duree, auDepart, suivre });
  const listes = liste.map(g => reveles[g]).filter(t => t !== null).sort((a, b) => a - b);
  return {
    lieu: d.nom, variante, graine, duree: l.duree, issue: l.issue, ticGagne: l.ticGagne, tic0, reveles, listes, vusFin: listes.length,
    minutes, M: minutes.length ? minutes[minutes.length - 1].M : null, cellulesFin: l.cellules, azurFin: l.azur,
    matiere: { ecartMax }, empreinte0: l.empreinte0, empreinteFin: l.empreinte, temps: arrondi(l.temps),
  };
}

function lireOptions(argv) {
  const o = { lieu: null, variante: null, graines: [1, 10], duree: null, essai: null };
  for (let a = 0; a < argv.length; a++) {
    const v = argv[a], x = argv[++a];
    if (v === '--lieu') o.lieu = x;
    else if (v === '--variante') o.variante = x;
    else if (v === '--graines') { const [g0, g1] = x.split('-').map(Number); o.graines = [g0, g1 ?? g0]; }
    else if (v === '--duree') o.duree = Number(x);
    else if (v === '--essai') o.essai = x;
    else throw new RangeError(`verif-lieux-j4 : option inconnue ${v}`);
  }
  if (o.lieu === null || o.variante === null) throw new RangeError('verif-lieux-j4 : --lieu et --variante sont requis');
  if (o.essai !== null && !/^[a-z0-9-]+$/.test(o.essai)) throw new RangeError(`verif-lieux-j4 : essai « ${o.essai} » (minuscules, chiffres, tirets)`);
  return o;
}

async function principal() {
  const o = lireOptions(process.argv.slice(2)), d = lireLieuActes34(o.lieu);
  const fichier = o.essai === null ? null : fileURLToPath(new URL(`../docs/v2/j4/verif-${o.lieu}-${o.essai}.jsonl`, import.meta.url));
  const ecrire = l => { const t = JSON.stringify(l); if (fichier) appendFileSync(fichier, t + '\n'); else console.log(t); };
  if (fichier && !existsSync(fichier)) writeFileSync(fichier, JSON.stringify({ entete: { outil: 'tools/verif-lieux-j4.mjs', lieu: o.lieu, essai: o.essai, porte: 'etatPorteType(3)', note: 'graine de campagne ; la graine du lieu est graineDuLieu(graine, 10) ; temps en s, sous charge' } }) + '\n');
  for (let g = o.graines[0]; g <= o.graines[1]; g++) ecrire(releverPartie({ d, graine: g, variante: o.variante, duree: o.duree }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  principal().catch(e => { console.error(e instanceof RangeError ? e.message : e); process.exit(2); });
}
