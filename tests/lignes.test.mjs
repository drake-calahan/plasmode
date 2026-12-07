// Tests de matière qui mordent (cahier du jalon 1, § 7.3, tâche 8 ; critère J1-04a).
// - Identité du transport, à chaque tic, pour chaque organisme et chaque nutriment : E = Ma − Σσ (ce que la correction des
//   stocks déplace) égale dt·Σr + R, où r = b − A·φ* est le résidu du solveur et R = Σ (terme·dt − transfert compté)
//   + Σ C·min(φ* ; 0) ; et la borne écrite |dt·Σr| ≤ dt·√(Σ A_ii)·√(rᵀD⁻¹r). L'écart du bilan reçoit R à chaque tic.
// - Recalcul : chaque ligne que le transport compte (L0 extraction, L1 détritus repris, L2 entretien, L3 pompe, le
//   périssable de L5, le prélèvement des cœurs, la construction) et chaque compte de cellule (stock mobile, réserve,
//   chantier, sol, biomasse) sont recalculés ici, à part, depuis l'état déclaré au début de l'étape du transport et la
//   solution φ* du solveur (monde.solution), et égalent ce que le code a compté, à 1e-12 en relatif.
// - Mutations : créditer deux fois un transfert, oublier un débit, mettre φ* au dénominateur de s (interrupteurs
//   MUTATIONS de transport.js) : chacune fait échouer ces vérifications.
// - Cas écrits de la correction : Σσ = 0 (rien n'est réparti selon le contenu : Ma va aux cellules selon leur capacité)
//   et Ma < 0 (les stocks sont mis à zéro, le brûlé L2 et l'écart reçoivent Ma, et debordement { stock } est publié).
// L'invariant par nutriment à 1e-12 en relatif, à chaque tic, est dans tests/matiere.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps } from '../src/logique/corps.js';
import { semer, sceneDisqueNourri } from '../src/logique/scenes.js';
import { celluleCoeur, plafondCoeur } from '../src/logique/coeur.js';
import { onde } from '../src/logique/pouls.js';
import { MUTATIONS } from '../src/logique/transport.js';
import { reference, mondeAleatoire, jouerAuHasard, mondeTrois } from './aides.mjs';

const TOL = 1e-12;
const proche = (a, b, echelle = 1) => Math.abs(a - b) <= TOL * Math.max(Math.abs(b), echelle);

/** Les valeurs d'identité que le transport a écrites pour (org, k) au dernier tic (monde.travail.identite). */
function identite(monde, org, k) {
  const I = monde.travail.identite, o = (org.id * monde.K + k) * 8;
  return { E: I[o], dtSr: I[o + 1], R: I[o + 2], borne: I[o + 3], Ma: I[o + 4], sigma: I[o + 5], contenu: I[o + 6], cas: I[o + 7] };
}

/** Enveloppe l'étape du transport : `avant(monde)` juste avant, `apres(monde, photo)` juste après. */
function envelopper(monde, avant, apres) {
  const e = monde.etapes.find(x => x.nom === 'transport'), f = e.fonction;
  e.fonction = m => { const p = avant(m); f(m); apres(m, p); };
}

/** L'état déclaré que lit le transport, copié au début de son étape. */
function photo(monde) {
  const K = monde.K, c = t => Float64Array.from(t), cK = nom => Array.from({ length: K }, (_, k) => c(monde[nom][k]));
  return {
    tic: monde.tic, acte: monde.etat.acte | 0,
    phi: cK('phi'), provision: cK('provision'), chantier: cK('chantier'), reserve: cK('reserve'), richesse: cK('richesse'),
    m: c(monde.m), vol: c(monde.vol), cible: c(monde.cible), front: c(monde.front), tFeu: c(monde.tFeu), score: c(monde.score),
    dirige: c(monde.dirige), elu: c(monde.elu), tDelie: c(monde.tDelie), gisement: c(monde.gisement), proprio: c(monde.proprio),
    orgs: monde.organismes.slice(1).map(o => ({
      id: o.id, n: o.n, liste: Int32Array.from(o.liste.subarray(0, o.n)), smax: o.etat.smax, phiMoy: o.etat.phiMoy,
      cumul: Object.fromEntries(Object.entries(o.etat.cumul).map(([nom, v]) => [nom, v.slice()])),
      ecart: o.etat.bilan.ecart.slice(),
      coeurs: o.etat.coeurs.map(H => ({ cellule: H.cellule, prochain: H.prochain, repu: H.repu.slice(), tresor: H.tresor.slice() })),
    })),
  };
}

/**
 * Le transport d'un organisme, écrit une seconde fois d'après le modèle (docs/v2/modele.md, § 3) : depuis la photo `av`
 * et φ* (monde.solution après l'étape), rend les comptes de chaque cellule et les lignes du tic. Hors d'un lieu
 * seulement (acte 0 : trésor sans plafond, pas de Lobe gras).
 */
function recalculer(av, monde, org) {
  const P = org.P, K = monde.K, dt = monde.dt, iDt = 1 / dt, tick = av.tic, o = av.orgs.find(x => x.id === org.id);
  const n = o.n, liste = o.liste, L = monde.L;
  assert.equal(av.acte, 0, 'le recalcul est écrit hors d\'un lieu');
  // ce qui ne dépend pas du nutriment : onde, pompe, appétit des pointes (lu sur le nutriment 0), front d'un corps délié
  const per = P.periodePouls | 0, mP0 = P.mPompe0, iMP = 1 / (P.mPompe1 - P.mPompe0);
  const seuil = o.smax - (P.largeur0 + P.largeur1 * o.phiMoy);
  const w = new Float64Array(n), fm = new Float64Array(n), aGt = new Float64Array(n), prt = new Float64Array(n), front = new Float64Array(n);
  for (let a = 0; a < n; a++) {
    const i = liste[a], mi = av.m[i], age = tick - av.tFeu[i], u = age - per, x = (u < 0 ? age : u) / per;
    const wi = age < 2 * per ? (x < 0.5 ? 16 * x * (0.5 - x) : -16 * (x - 0.5) * (1 - x)) : 0;
    w[a] = wi; fm[a] = mi > mP0 && wi !== 0 ? Math.min((mi - mP0) * iMP, 1) : 0;
    front[a] = av.tDelie[i] >= 0 ? 0 : av.front[i];
    if (front[a] === 1) {
      const sc = av.score[i], d = av.dirige[i] !== 0, ph = av.phi[0][i], xx = !d && ph > P.phiExploratrice;
      const servie = d && sc >= seuil && ph > P.phiPointe, expl = xx && av.elu[i] !== 0;
      aGt[a] = servie ? P.gPointe : expl ? P.gExploratrice : 0; prt[a] = servie ? P.phiPointe : expl ? P.phiExploratrice : 0;
    }
  }
  const entretient = k => P.entretien[k] > 0 || P.entretienVeine[k] > 0;
  let nEnt = 0; for (let k = 0; k < K; k++) if (entretient(k)) nEnt++;
  const sigmaC = new Float64Array(n).fill(1);
  if (nEnt > 1) for (let a = 0; a < n; a++) for (let k = 0; k < K; k++) if (entretient(k)) {
    const ph = av.phi[k][liste[a]], phr = ph > 0 ? ph : 0, sk = phr / (P.demiSaturation[k] + phr); if (sk < sigmaC[a]) sigmaC[a] = sk;
  }
  // les cœurs : rang + 1 de chaque cellule, puits sur la phase du cœur, repu
  const coeurDe = new Map(), coeurs = o.coeurs.slice(0, 4);
  coeurs.forEach((H, h) => { if (H.cellule >= 0 && av.proprio[H.cellule] === org.id) coeurDe.set(H.cellule, h + 1); });
  const r = { phi: [], provision: [], chantier: [], reserve: [], s: [], lignes: [], tresor: coeurs.map(() => new Float64Array(K)), E: [] };
  const gain = 1 - P.coutPompe, iTauM = 1 / P.tauTissu;
  for (let k = 0; k < K; k++) {
    const sol = Float64Array.from(av.reserve[k]), cap = P.capacite[k], capV = P.capaciteVeine[k], capR = P.capaciteReserve[k], Kh = P.demiSaturation[k];
    const u0 = P.entretien[k], u1 = P.entretienVeine[k], comp = P.composition[k], perte = P.perte[k] * dt, phiC = P.phiCoeur[k], gC = P.prelevement[k];
    const hKH = [0], repuH = [1];
    coeurs.forEach((H, h) => { hKH.push(gC * (1 + P.modulationCoeur * onde(((tick - H.prochain) % per + per) % per, per))); repuH.push((H.repu[k] === 1) && H.tresor[k] >= 0.9 * plafondCoeur(monde, org, k, h) ? 1 : 0); });
    const phiE = monde.solution[k], C = new Float64Array(n), S = new Float64Array(n), q = [];
    let attendu = 0, base = 0, sorties = 0, provisoire = 0, sC = 0;
    for (let a = 0; a < n; a++) {
      const i = liste[a], mi = av.m[i], vi = av.vol[i], Cm = cap * mi + capV * vi; C[a] = Cm;
      const ph = av.phi[k][i], phr = ph > 0 ? ph : 0, chan = av.chantier[k][i], pv = av.provision[k][i];
      let d0 = u0 * mi + u1 * vi;
      if (nEnt > 1 && entretient(k)) { const sk = phr / (Kh + phr); if (sk > 0) d0 *= sigmaC[a] / sk; }
      const manque = av.cible[i] - mi, besoin = comp * ((manque > 0 ? manque : 0) + (front[a] !== 0 ? P.mNeuve : 0)), ouvert = chan < besoin;
      const dT = manque > 0 && ouvert ? comp * manque * iTauM : 0, ik = 1 / (Kh + phr);
      const aG = aGt[a] > 0 && phr > prt[a] && ouvert ? aGt[a] : 0, pr = prt[a];
      const cR = capR * mi, psi = pv > 0 ? pv / cR : 0;
      let kr = cR * (phr < psi ? 1 / P.tauRestitution : 1 / P.tauRemplissage), J = 0;
      if (fm[a] > 0) { if (w[a] > 0) J = P.pompe * (pv > 0 ? pv : 0) * w[a] * fm[a]; else kr -= cR * P.aspiration * w[a] * fm[a]; }
      J = Math.min(J, (pv > 0 ? pv : 0) * iDt);
      const hh = coeurDe.get(i) || 0, hK = repuH[hh] === 0 && phr > phiC ? hKH[hh] : 0;
      // les transferts, tirés de φ* (un terme borné retenu par le solveur est retrouvé par sa borne)
      const phn = phiE[i], phs = phn > 0 ? phn : 0, s = phs * ik;
      const brule = d0 * s * dt, epais = dT * s * dt;
      const basP = -(chan + epais), linP = aG * (phs - pr) * dt, pointe = aG > 0 ? (linP < basP ? basP : linP) : 0;
      const pvp = pv > 0 ? pv : 0, Jd = Math.min(J * dt, pvp), basR = Jd - pvp, linR = kr * (phs - psi) * dt, ech = linR < basR ? basR : linR;
      const linC = hK * (phs - phiC) * dt, up = hK > 0 ? (linC > 0 ? linC : 0) : 0;
      const netC = epais + pointe;
      attendu += Cm * ph - brule - epais - pointe - ech + gain * Jd - up;
      base += Cm * ph + (-netC > 0 ? -netC : 0) + (-ech > 0 ? -ech : 0) + gain * Jd;
      sorties += brule + (netC > 0 ? netC : 0) + (ech > 0 ? ech : 0) + up;
      S[a] = Cm * phs; provisoire += S[a]; sC += Cm;
      q.push({ i, s, brule, epais, pointe, ech, Jd, up, hh, psi, pv, chan });
    }
    assert.ok(!(sorties > base), 'solveur convergé : aucune sortie réduite (theta = 1)');
    const sigma = provisoire;
    r.E.push(attendu - sigma);
    if (!(provisoire > 0)) for (let a = 0; a < n; a++) S[a] = C[a];
    const facteur = attendu < 0 ? 0 : attendu / (provisoire > 0 ? provisoire : sC);
    const phiN = Float64Array.from(av.phi[k]), provN = Float64Array.from(av.provision[k]), chanN = Float64Array.from(av.chantier[k]), sK = new Float64Array(monde.N);
    let L2 = 0, L3 = 0, per5 = 0, extrait = 0, extraitG = 0;
    for (let a = 0; a < n; a++) {
      const { i, s, brule, epais, pointe, ech, Jd, up, hh, psi } = q[a];
      sK[i] = s; chanN[i] = q[a].chan + epais + pointe;
      let pv = q[a].pv + ech - Jd;
      const rs = sol[i];
      if (rs > 0) {
        const ri = av.richesse[k][i];
        let xa = ri > 0 ? P.absorption * dt * (1 - psi / ri) : 0;
        if (xa > 0) { if (xa > rs) xa = rs; sol[i] = rs - xa; pv += xa; extrait += xa; if (av.gisement[i] !== 0) extraitG += xa; }
      }
      provN[i] = pv;
      let st = S[a] * facteur;
      if (perte > 0) { const ps = st > 0 ? perte * st : 0, pp = pv > 0 ? perte * pv : 0; st -= ps; per5 += ps + pp; provN[i] = pv - pp; }
      phiN[i] = st / C[a];
      L2 += brule; L3 += Jd - gain * Jd;
      if (hh > 0) r.tresor[hh - 1][k] += up;
    }
    const L2n = attendu < 0 ? L2 + attendu : L2;
    r.phi.push(phiN); r.provision.push(provN); r.chantier.push(chanN); r.reserve.push(sol); r.s.push(sK);
    r.lignes.push({ entretien: L2n, pompe: L3, perissable: per5, extrait, extraitGisement: extraitG, construit: 0 });
  }
  // épaississement (loi du minimum) et chantiers devenus inutiles
  const mN = Float64Array.from(av.m), kM = dt * iTauM;
  for (let a = 0; a < n; a++) {
    const i = liste[a];
    let mi = mN[i];
    const manque = av.cible[i] - mi;
    if (manque > 0) {
      let sMax = 0; for (let k = 0; k < K; k++) if (P.composition[k] > 0 && r.s[k][i] > sMax) sMax = r.s[k][i];
      let dm = manque * kM * sMax;
      for (let k = 0; k < K; k++) { const c = P.composition[k]; if (c > 0) { const qk = r.chantier[k][i] / c; if (qk < dm) dm = qk; } }
      if (dm > 0) {
        const mAvant = mi, vi = av.vol[i]; mi += dm; mN[i] = mi;
        for (let k = 0; k < K; k++) {
          const c = P.composition[k]; if (c > 0) { r.chantier[k][i] -= c * dm; r.lignes[k].construit += c * dm; }
          r.phi[k][i] *= (P.capacite[k] * mAvant + P.capaciteVeine[k] * vi) / (P.capacite[k] * mi + P.capaciteVeine[k] * vi);
        }
      }
    }
    const reste = av.cible[i] - mi, prix = front[a] !== 0 ? P.mNeuve : 0;
    for (let k = 0; k < K; k++) {
      const besoin = P.composition[k] * ((reste > 0 ? reste : 0) + prix), ch = r.chantier[k][i];
      if (ch > besoin) { r.chantier[k][i] = besoin; r.phi[k][i] += (ch - besoin) / (P.capacite[k] * mi + P.capaciteVeine[k] * av.vol[i]); }
    }
  }
  r.m = mN;
  return r;
}

/** Compare le recalcul au compté, organisme par organisme ; rend la liste des écarts (vide si tout égale à 1e-12). */
function comparer(av, monde) {
  const fautes = [], K = monde.K;
  for (const org of monde.organismes.slice(1)) {
    const o = av.orgs.find(x => x.id === org.id);
    if (!o || o.n === 0) continue;
    if (org.etat.reduction !== 0) { fautes.push(`org ${org.id} : sorties réduites (${org.etat.reduction})`); continue; }
    const r = recalculer(av, monde, org);
    for (let k = 0; k < K; k++) {
      for (const nom of ['entretien', 'pompe', 'perissable', 'extrait', 'extraitGisement', 'construit']) {
        const compte = org.etat.cumul[nom][k] - o.cumul[nom][k], attendu = r.lignes[k][nom];
        if (!proche(compte, attendu, 1)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : ligne ${nom} comptée ${compte}, recalculée ${attendu}`);
      }
      o.coeurs.forEach((H, h) => {
        const compte = org.etat.coeurs[h] ? org.etat.coeurs[h].tresor[k] - H.tresor[k] : NaN;
        if (!proche(compte, r.tresor[h][k], 1)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : prélèvement du cœur ${h} compté ${compte}, recalculé ${r.tresor[h][k]}`);
      });
      const I = identite(monde, org, k);
      if (!proche(I.E, r.E[k], Math.max(1, I.contenu))) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : E = Ma − Σσ compté ${I.E}, recalculé ${r.E[k]}`);
      for (let a = 0; a < o.n; a++) {
        const i = o.liste[a];
        for (const nom of ['phi', 'provision', 'chantier', 'reserve']) {
          const v = monde[nom][k][i], x = r[nom][k][i];
          if (!proche(v, x, 1)) { fautes.push(`tic ${av.tic}, org ${org.id}, k ${k}, cellule ${i} : ${nom} ${v}, recalculé ${x}`); break; }
        }
      }
    }
    for (let a = 0; a < o.n; a++) { const i = o.liste[a]; if (!proche(monde.m[i], r.m[i], 1)) { fautes.push(`tic ${av.tic}, org ${org.id}, cellule ${i} : m ${monde.m[i]}, recalculée ${r.m[i]}`); break; } }
  }
  return fautes;
}

/** Vérifie l'identité de chaque organisme et nutriment, et que l'écart du bilan a reçu R ; rend la liste des écarts. */
function verifierIdentite(av, monde) {
  const fautes = [];
  for (const org of monde.organismes.slice(1)) {
    const o = av.orgs.find(x => x.id === org.id);
    if (!o || o.n === 0 || org.n === 0) continue;
    for (let k = 0; k < monde.K; k++) {
      const I = identite(monde, org, k), echelle = Math.max(1, I.contenu);
      if (![I.E, I.dtSr, I.R, I.borne, I.Ma, I.sigma, I.contenu].every(Number.isFinite)) { fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : identité non écrite (${JSON.stringify(I)})`); continue; }
      if (!proche(I.E, I.dtSr + I.R, echelle)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : E ${I.E} ≠ dt·Σr ${I.dtSr} + R ${I.R}`);
      if (!proche(I.E, I.Ma - I.sigma, echelle)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : E ${I.E} ≠ Ma ${I.Ma} − Σσ ${I.sigma}`);
      if (!(Math.abs(I.dtSr) <= I.borne * (1 + 1e-9) + 1e-300)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : |dt·Σr| ${Math.abs(I.dtSr)} > borne ${I.borne}`);
      const recu = org.etat.bilan.ecart[k] - o.ecart[k], attendu = I.R + (I.cas === 2 ? I.Ma : 0);
      if (!proche(recu, attendu, echelle)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : l'écart a reçu ${recu}, attendu R ${attendu}`);
    }
  }
  return fautes;
}

/** Joue `tics` tics de `monde` avec les vérifications choisies ; rend les écarts (au plus `max`). */
function jouer(monde, tics, { recalcul = true, ident = true, matiere: mat = true, avantTic = () => {}, max = 5 } = {}) {
  const fautes = [], K = monde.K, depart = Array.from({ length: K }, (_, k) => matiere(monde, k));
  envelopper(monde, photo, (m, av) => {
    if (fautes.length >= max) return;
    if (ident) fautes.push(...verifierIdentite(av, m));
    if (recalcul) fautes.push(...comparer(av, m));
  });
  for (let t = 0; t < tics && fautes.length < max; t++) {
    avantTic(t);
    avancer(monde);
    if (mat) for (let k = 0; k < K; k++) {
      const e = Math.abs(matiere(monde, k) - depart[k]) / Math.abs(depart[k]);
      if (!(e <= TOL)) fautes.push(`tic ${monde.tic}, k ${k} : matière à ${e} en relatif`);
    }
  }
  return fautes.slice(0, max);
}

/** La partie de référence (graine 1), avec son joueur scripté et une coupe près du cœur toutes les 50 s après 100 s. */
function partie(graine = 1) {
  const { monde, org, joueur } = reference({ graine });
  const avantTic = t => {
    joueur.tic();
    if (t >= 1000 && t % 500 === 0) {
      const c = celluleCoeur(org), L = monde.L, x = c % L, y = (c / L) | 0;
      soumettre(monde, { type: 'couper', org: org.id, x0: x - 6, y0: y + 3, x1: x + 6, y1: y + 5 });
    }
  };
  return { monde, org, avantTic };
}

test('identité du transport : à chaque tic, E = Ma − Σσ égale dt·Σr + R à 1e-12 (rapporté au stock mobile), |dt·Σr| ≤ dt·√(ΣA_ii)·√(rᵀD⁻¹r), l\'écart du bilan reçoit R (partie de référence avec coupes, parties à graine, lieu avec Lobe gras, solveur arrêté tôt)', () => {
  {
    const { monde, avantTic } = partie(1);
    const f = jouer(monde, 2000, { recalcul: false, avantTic });
    assert.deepEqual(f, [], 'partie de référence');
  }
  for (const graine of [1, 2, 3]) {
    const { monde, alea } = mondeAleatoire(graine);
    const fautes = [];
    envelopper(monde, photo, (m, av) => { if (fautes.length < 5) fautes.push(...verifierIdentite(av, m)); });
    jouerAuHasard(monde, alea, 1200, () => {});
    assert.deepEqual(fautes.slice(0, 5), [], `parties à graine, graine ${graine}`);
  }
  {
    const { monde } = sceneDisqueNourri({ graine: 1 });
    assert.ok(monde.etat.acte >= 1, 'un lieu : trésor plafonné, Lobe gras');
    assert.deepEqual(jouer(monde, 900, { recalcul: false }), [], 'disque nourri (acte 1)');
  }
  // solveur arrêté avant d'avoir convergé : les sorties sont réduites (theta) et l'identité tient quand même
  let reduites = 0;
  for (const iterationsMax of [0, 1]) {
    const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 1, nutriments: 2 });
    installerRegles(monde);
    const org = creerCorps(monde, { surcharges: { iterationsMax, composition: [1.5, 0.5] } });
    semer(monde, org, 12, 12, 1, { m: 0.12, phi: 0.65, psi: 0.2 });
    soumettre(monde, { type: 'appeler', org: 1, x: 18, y: 12 });
    org.P.gPointe = 10;   // (avant le premier tic, comme le faisait regler, qui ne le règle plus : cahier du jalon 1, § 7.4, tâche 10)
    const f = jouer(monde, 600, { recalcul: false, avantTic: () => { if (org.etat.reduction > 0) reduites++; } });
    assert.deepEqual(f, [], `iterationsMax ${iterationsMax}`);
  }
  assert.ok(reduites > 0, 'les sorties ont été réduites au moins une fois : le cas éprouve R');
});

test('recalcul : chaque ligne du transport (L0, L1, L2, L3, périssable, prélèvement des cœurs, construction) et chaque compte de cellule, recalculés à part depuis l\'état déclaré et φ*, égalent le compté à 1e-12 (partie de référence avec coupes, parties à graine à deux organismes et deux nutriments)', () => {
  {
    const { monde, avantTic } = partie(1);
    assert.equal(monde.organismes[1].P.departExtrapole, 1, 'φ* est gardé dans monde.solution');
    assert.deepEqual(jouer(monde, 1600, { ident: false, avantTic }), [], 'partie de référence');
  }
  for (const graine of [1, 2]) {
    const { monde, alea } = mondeAleatoire(graine);
    const fautes = [];
    envelopper(monde, photo, (m, av) => { if (fautes.length < 5) fautes.push(...comparer(av, m)); });
    jouerAuHasard(monde, alea, 900, () => {});
    assert.deepEqual(fautes.slice(0, 5), [], `parties à graine, graine ${graine}`);
    const b = monde.organismes[2].etat.cumul, extrait = monde.organismes.slice(1).reduce((t, o) => t + o.etat.cumul.extrait[0] + o.etat.cumul.extrait[1], 0);
    assert.ok(b.perissable[1] > 0 && b.pompe[0] > 0 && extrait > 0, 'périssable, pompe et absorption ont joué');
  }
});

test('mutations : créditer deux fois un transfert, oublier un débit, mettre φ* au dénominateur de s — chacune fait échouer les vérifications de matière', () => {
  const essai = () => { const { monde, avantTic } = partie(1); return jouer(monde, 400, { avantTic, max: 1 }); };
  assert.deepEqual(essai(), [], 'sans mutation, tout passe');
  for (const nom of ['creditDouble', 'debitOublie', 'phiEtoileDenominateur']) {
    assert.ok(nom in MUTATIONS, `interrupteur ${nom}`);
    MUTATIONS[nom] = 1;
    let fautes;
    try { fautes = essai(); } finally { MUTATIONS[nom] = 0; }
    assert.ok(fautes.length > 0, `la mutation ${nom} n'a fait échouer aucune vérification`);
  }
});

test('cas écrits de la correction : Σσ = 0 (Ma réparti selon la capacité) et Ma < 0 (stocks à zéro, L2 et écart reçoivent Ma, debordement { stock } publié), matière exacte', () => {
  // Σσ = 0 : solveur arrêté avant sa première itération, stock mobile nul, réserve pleine : φ* = 0 partout, la réserve rend
  {
    const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 1, nutriments: 1 });
    installerRegles(monde);
    const org = creerCorps(monde, { surcharges: { iterationsMax: 0 } });
    semer(monde, org, 12, 12, 1, { m: 0.5, phi: 0, psi: 0.8 });
    let vu = null;
    envelopper(monde, photo, (m, av) => {
      if (vu) return;
      const I = identite(m, org, 0), o = av.orgs[0];
      let sC = 0; for (let a = 0; a < o.n; a++) { const i = o.liste[a]; sC += org.P.capacite[0] * av.m[i] + org.P.capaciteVeine[0] * av.vol[i]; }
      vu = { I, phi: Array.from(o.liste, i => m.phi[0][i]), attendu: I.Ma / sC, perte: org.P.perte[0] };
    });
    const depart = matiere(monde, 0);
    avancer(monde);
    assert.ok(vu, 'transport vu');
    assert.equal(vu.I.cas, 1, 'cas Σσ = 0');
    assert.equal(vu.I.sigma, 0, 'Σσ = 0');
    assert.ok(vu.I.Ma > 0, `Ma > 0 (${vu.I.Ma})`);
    for (const p of vu.phi) assert.ok(proche(p, vu.attendu), `φ = Ma/ΣC = ${vu.attendu} dans chaque cellule (${p})`);
    assert.ok(proche(vu.I.E, vu.I.Ma), 'E = Ma − 0');
    assert.ok(Math.abs(matiere(monde, 0) - depart) <= TOL * Math.abs(depart), 'matière exacte');
  }
  // Ma < 0 : un stock mobile négatif écrit dans l'état (sans réserve) : le contenu attendu est négatif
  {
    const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 1, nutriments: 1 });
    installerRegles(monde);
    const org = creerCorps(monde);
    semer(monde, org, 12, 12, 1, { m: 0.5, phi: 0.3, psi: 0 });
    for (let a = 0; a < org.n; a++) monde.phi[0][org.liste[a]] = -0.5;
    let vu = null;
    envelopper(monde, photo, (m, av) => { if (!vu) vu = { I: identite(m, org, 0), av, phi: Array.from(av.orgs[0].liste, i => m.phi[0][i]), entretien: org.etat.cumul.entretien[0], ecart: org.etat.bilan.ecart[0], brule: m.brule[0] }; });
    const depart = matiere(monde, 0), brule0 = monde.brule[0];
    avancer(monde);
    assert.ok(vu, 'transport vu');
    assert.equal(vu.I.cas, 2, 'cas Ma < 0');
    assert.ok(vu.I.Ma < 0, `Ma < 0 (${vu.I.Ma})`);
    for (const p of vu.phi) assert.equal(p, 0, 'φ ← 0 dans chaque cellule');
    const o = vu.av.orgs[0];
    assert.ok(proche(vu.entretien - o.cumul.entretien[0], vu.I.Ma), `L2 reçoit Ma (${vu.entretien - o.cumul.entretien[0]})`);
    assert.ok(proche(vu.ecart - o.ecart[0], vu.I.R + vu.I.Ma), 'l\'écart reçoit R + Ma');
    assert.ok(vu.brule - brule0 < 0, 'le brûlé du monde baisse de |Ma|');
    const d = monde.evenements.filter(e => e.type === 'debordement');
    assert.equal(d.length, 1, 'un débordement publié');
    assert.equal(d[0].debordement, 'stock'); assert.equal(d[0].org, org.id); assert.equal(d[0].k, 0);
    assert.ok(Math.abs(matiere(monde, 0) - depart) <= TOL * Math.abs(depart), `matière exacte (${matiere(monde, 0)} contre ${depart})`);
  }
});

test('J1-04a : 600 s, 3 organismes, K = 3 (graine 2, un gisement de chaque nutriment près de chaque corps) : à chaque tic, l\'invariant de chaque nutriment, l\'identité du transport et le recalcul de chaque ligne tiennent à 1e-12', () => {
  const { monde, orgs } = mondeTrois(2, { nourri: true });
  assert.deepEqual(jouer(monde, 6000), [], '600 s, 3 organismes, K = 3');
  assert.ok(orgs.every(o => o.n > 5), `les trois corps vivent à 600 s (${orgs.map(o => o.n)})`);
  const c = orgs.map(o => o.etat.cumul);
  assert.ok(c[1].pompe[0] > 0 && c[2].perissable[1] > 0 && c.some(x => x.extraitGisement.some(v => v > 0)), 'pompe, périssable et extraction sur gisement ont joué');
});
