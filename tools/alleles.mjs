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
//   node tools/alleles.mjs chiffres --locus L --allele A [--graines 1-20] [--sortie fichier.json]
//   node tools/alleles.mjs planches | distinction ... (voir plus bas)
// Toute mesure de temps de ce fichier est prise sous la charge du conteneur (nice -n 19 recommandé).

import { performance } from 'node:perf_hooks';
import { creerPartie, avancerPartie, mondeDe, creerJumelle } from '../src/jeu/partie.js';
import { puissance } from '../src/logique/alea.js';
import { lancerFantomeCarte, avancerFantomeCarte, resultatFantomeCarte } from '../src/logique/evolution/apercus-cartes.js';
import { ALLELES } from '../src/logique/evolution/alleles.js';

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

const modes = { plasticite };
if (!modes[mode]) { console.error(`modes : ${Object.keys(modes).join(', ')}`); process.exit(2); }
modes[mode]();
