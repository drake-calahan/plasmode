// essai « la même faim pour les deux cœurs » : une ligne par partie. --plans, --graines, --coeur ; la règle par l'environnement (FAIM=A|B|C, RAYON, DELAI, FONTE : traiter.js)
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { joueurDePlan, PLANS } from './plans-contact.mjs';
import { suivreEcran } from './suivre-ecran.mjs';
import { evenements, mondeDe } from '../../src/jeu/partie.js';
import { assiegee, coeurCompte, loinDuFlocon, vivresDuCoeur, FAIM } from '../../src/logique/traiter.js';
import { marcheDuCoeur } from '../../src/interface/vue-ecran.js';
import * as F from '../../src/logique/trame-format.js';
const lire = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, [a, b = a] = lire('graines', '501').split('-').map(Number), coeur = process.argv.includes('--coeur');
for (const plan of lire('plans', 'vivres').split(',')) for (let g = a; g <= b; g++) {
  const S = suivreEcran('contact', { suit: PLANS[plan].suit === true || coeur, coeur }), loinsAzur = [], s = [], ev1 = [], sieges = [], loins = [], w = [0, 0]; let M = null, siege = null, loin = null, avant = 0, loinA = null;
  // la plus courte distance (à vol d'oiseau) du corps au flocon non vide le plus proche, et son numéro
  const pres = () => { const L = M.L, gis = M.gisement, org = M.organismes[1]; let d = 1e9, n = 0; for (let i = 0; i < gis.length; i++) { if (gis[i] === 0) continue; let r = 0; for (const q of M.reserve) r += q[i]; if (!(r > 0)) continue; const x = i % L, y = (i - x) / L; for (let k = 0; k < org.n; k++) { const j = org.liste[k], u = j % L - x, v = (j - j % L) / L - y, e = u * u + v * v; if (e < d) { d = e; n = gis[i] - 1; } } } return [Math.round(Math.sqrt(d)), n]; };
  const p = partieEcranJ2('contact', g, { decider: joueurDePlan(plan),
    suivre: P => {
      const ev = evenements(P); S.suivre(P, ev); M = mondeDe(P); const t = M.tic, org = M.organismes[1];
      for (const e of ev) {
        if (e.type === 'coupe') ev1.push([t, e.attaquant === 1 ? 'coupe1' : 'coupe2']);
        else if ((e.type === 'coeurAMerci' || e.type === 'merciLeve') && e.org === 1) ev1.push([t, e.type]);
        else if (e.type === 'sortAnnonce') ev1.push([t, 'sort' + e.cible, e.acte, e.tEffet]);
        else if (e.type === 'devore') ev1.push([t, 'devore' + e.org]);
        else if (['coeurPerdu', 'coeurFondu', 'coeurProvisoire', 'coeurSuccede', 'organismeMort'].includes(e.type) && e.org === 1) ev1.push([t, e.type]);
        else if (e.type === 'rupture') ev1.push([t, 'rupture', e.cause ?? null]);
      }
      if (t % 10 !== 1) return;
      { const o = M.organismes[2], q = o?.etat.coeurs ?? []; let k = -1; for (let h = 0; h < q.length && k < 0; h++) if (coeurCompte(q, h)) k = q[h].cellule; if (k >= 0 && loinDuFlocon(M, o, k)) { if (loinA === null) loinsAzur.push(loinA = [t, t]); loinA[1] = t; } else loinA = null; }
      let c = -1; const cs = org.etat.coeurs; for (let h = 0; h < cs.length && c < 0; h++) if (coeurCompte(cs, h)) c = cs[h].cellule;
      if (c < 0) return;
      const x = assiegee(M, org, null, c), y = loinDuFlocon(M, org, c);
      if (x) { if (siege === null) sieges.push(siege = { t0: t, n: org.n, tresor: Math.round(cs[0].tresor[0]), faim: cs[0].faim, pres: pres(), avant }); siege.t1 = t; siege.n1 = org.n; } else { siege = null; vivresDuCoeur(M, org, c, w); avant = w[1]; }
      if (y) { if (loin === null) loins.push(loin = [t, t]); loin[1] = t; } else loin = null;
    },
    voir: v => {
      S.voir(v); if (v.tic % 100 !== 0) return; const C = v.coeurs; let n = 0; for (let i = 0; i < v.N; i++) if (v.proprio[i] === 1) n++;
      const tenus = []; for (let r = 0; r < F.GI_LIGNES; r++) { const k = r * F.GI_LARGEUR; if (v.gisements[k + F.GI_NUMERO] >= 0 && (v.gisements[k + F.GI_TENU_RAYON] & 1)) tenus.push(v.gisements[k + F.GI_NUMERO]); }
      s.push([v.tic / 10, C[F.CO_X], C[F.CO_Y], Math.round(C[F.CO_TRESOR]), C[F.CO_FAIM], n, tenus.join(''), marcheDuCoeur(v, 0) === -1 ? 1 : 0, loin !== null ? 1 : 0]);
    } });
  console.log(JSON.stringify({ faim: process.env.NOM ?? (FAIM || 'base'), plan: plan + (coeur ? '+coeur' : ''), graine: g, ...p.issue, fonte: M.travail.fontes?.[1]?.[3] ?? 0, fonteAzur: M.travail.fontes?.[2]?.[3] ?? 0, sieges, loins, loinsAzur, ev: ev1, propositions: S.propositions, s }));
}
