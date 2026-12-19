// Tests de matière qui mordent (cahier du jalon 1, § 7.3, tâche 8 ; critère J1-04a).
// - Identité du transport, à chaque tic, pour chaque organisme et chaque nutriment : E = Ma − Σσ (ce que la correction des
//   stocks déplace) égale dt·Σr + R, où r = b − A·φ* est le résidu du solveur et R = Σ (terme·dt − transfert compté)
//   + Σ C·min(φ* ; 0) ; et la borne écrite |dt·Σr| ≤ dt·√(Σ A_ii)·√(rᵀD⁻¹r). L'écart du bilan reçoit R à chaque tic.
// - Recalcul : chaque ligne que le transport compte (L0 extraction, L1 détritus repris, L2 entretien, L3 pompe, le
//   périssable de L5, le prélèvement des cœurs, la construction) et chaque compte de cellule (stock mobile, réserve,
//   chantier, sol, biomasse) sont recalculés ici, à part, depuis l'état déclaré au début de l'étape du transport et la
//   solution φ* du solveur (monde.solution), et égalent ce que le code a compté, à 1e-12 en relatif. Dans un lieu (acte I,
//   arbitrage 7 du directeur sur le lot 0a) : le Lobe gras de chaque cœur (recalculé ici : son corps, à distance ≤ 15),
//   ψ = res/Rc avec Rc = 2·capR·m dans le Lobe, la retenue du Lobe (retenueLobe), le trésor plafonné et le trop-plein du
//   prélèvement versé aux réserves du Lobe.
// - Lignes L4 à L7 (arbitrage 7) : L4 (tissu résorbé et morte entourée, part non recyclée), L5 (autodigestion, à côté du
//   périssable du transport), L6 (trop-plein brûlé à la fonte d'un cœur provisoire ; le gaspillé reste nul), L7 (morte
//   isolée, cellule coupée, trésor d'un cœur tué), et le recyclé, recalculés étape par étape (tissu, enterrer avec le
//   refuge des cœurs, cœurs, commandes) ; à chaque tic, la somme des étapes égale ce que chaque ligne a reçu.
// - Mutations : créditer deux fois un transfert, oublier un débit, mettre φ* au dénominateur de s (interrupteurs
//   MUTATIONS de transport.js) : chacune fait échouer ces vérifications.
// - Cas écrits de la correction : Σσ = 0 (rien n'est réparti selon le contenu : Ma va aux cellules selon leur capacité)
//   et Ma < 0 (les stocks sont mis à zéro, le brûlé L2 et l'écart reçoivent Ma, et debordement { stock } est publié).
// L'invariant par nutriment à 1e-12 en relatif, à chaque tic, est dans tests/matiere.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { creerMonde, avancer, soumettre, matiere, VX, VY } from '../src/logique/monde.js';
import { installerRegles } from '../src/logique/regles.js';
import { creerCorps, naitre } from '../src/logique/corps.js';
import { semer, sceneDisqueNourri } from '../src/logique/scenes.js';
import { celluleCoeur, plafondCoeur, placerCoeur } from '../src/logique/coeur.js';
import { poserGisement } from '../src/logique/sol.js';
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
    dirige: c(monde.dirige), elu: c(monde.elu), tDelie: c(monde.tDelie), gisement: c(monde.gisement), proprio: c(monde.proprio), corps: c(monde.corps), D: c(monde.D),
    orgs: monde.organismes.slice(1).map(o => ({
      id: o.id, n: o.n, liste: Int32Array.from(o.liste.subarray(0, o.n)), smax: o.etat.smax, phiMoy: o.etat.phiMoy,
      cumul: Object.fromEntries(Object.entries(o.etat.cumul).map(([nom, v]) => [nom, v.slice()])),
      ecart: o.etat.bilan.ecart.slice(),
      coeurs: o.etat.coeurs.map(H => ({ cellule: H.cellule, prochain: H.prochain, repu: H.repu.slice(), tresor: H.tresor.slice(), detresse: H.detresse, arme: H.arme })),
    })),
  };
}

/** Plafond du trésor du nutriment k du cœur H, écrit à part (cahier, § 2.2) : sans plafond hors d'un lieu ; 40, 20, 15 pour
 * un cœur provisoire ; à chaque acte, la table des actes (décision 6 du J3 : à l'acte I, [15, 0, 0] ; ancienne forme,
 * plafondActeI de sucre et rien d'autre). */
function plafondDe(monde, org, H, k) {
  const acte = monde.etat.acte | 0;
  if (acte < 1) return Infinity;
  if (k > 2) return 0;
  if (H.provisoire === 1) return [40, 20, 15][k];
  return [[15, 0, 0], [120, 60, 0], [200, 80, 45]][Math.min(acte, 3) - 1][k];
}
const plafondAPart = (monde, org, k, h) => plafondDe(monde, org, org.etat.coeurs[h], k);

/** Le pas de i dans la direction d est-il ouvert (écrit à part : ni mur, ni cellule d'un autre organisme sur la voisine
 * et, pour une diagonale, sur ses deux cellules de coin) ? `proprio` : celui de l'état lu ; `id` : l'organisme qui passe. */
function pasOuvert(monde, proprio, i, d, id = proprio[i]) {
  const L = monde.L, j = i + VX[d] + VY[d] * L, a = i + VX[d], b = i + VY[d] * L;
  const autre = c => proprio[c] !== 0 && proprio[c] !== id;
  return !(monde.mur[j] || monde.mur[a] || monde.mur[b] || autre(j) || autre(a) || autre(b));
}

/**
 * Le Lobe gras du cœur posé sur c, écrit à part (cahier, § 7.3, tâche 1) : les cellules du corps de c (sa composante
 * par les pas ouverts entre cellules de l'organisme, parcourue en entier) à distance de chanfrein ≤ 15 de c (pas 5 et 7,
 * murs et cellules d'un autre organisme bloquants, diagonale fermée par une cellule de coin bloquante ; une cellule vide
 * ou d'un autre corps de l'organisme ne sert que de passage).
 */
function lobeAPart(monde, proprio, c) {
  const L = monde.L, id = proprio[c], dist = new Map([[c, 0]]);
  for (let change = true; change; ) {
    change = false;
    for (const [i, di] of [...dist]) for (let d = 0; d < 8; d++) {
      const j = i + VX[d] + VY[d] * L, nd = di + (d < 4 ? 5 : 7), jx = j % L, jy = (j / L) | 0;
      if (nd > 15 || Math.abs(jx - c % L) > 3 || Math.abs(jy - ((c / L) | 0)) > 3 || !pasOuvert(monde, proprio, i, d, id)) continue;
      if (!dist.has(j) || nd < dist.get(j)) { dist.set(j, nd); change = true; }
    }
  }
  const corps = new Set([c]), file = [c];
  for (let h = 0; h < file.length; h++) for (let d = 0; d < 8; d++) {
    const i = file[h], j = i + VX[d] + VY[d] * L;
    if (proprio[j] === id && !corps.has(j) && pasOuvert(monde, proprio, i, d)) { corps.add(j); file.push(j); }
  }
  return [...dist.keys()].filter(j => proprio[j] === id && corps.has(j)).sort((a, b) => a - b);
}

/** Verse q aux réserves `prov` des cellules `cellules` (capacité Rc = capR2·m) : au prorata de leur place libre, puis au
 * prorata de Rc (`bruler` faux) ; rend ce qui brûle (`bruler` vrai : ce qui dépasse la place libre totale). */
function versLobe(cellules, prov, m, capR2, q, bruler) {
  let libre = 0, rc = 0;
  for (const i of cellules) { const R = capR2 * m[i]; libre += Math.max(0, R - prov[i]); rc += R; }
  const dans = Math.min(q, libre), reste = q - dans, garde = !bruler && rc > 0;
  for (const i of cellules) { const R = capR2 * m[i]; prov[i] += (libre > 0 ? Math.max(0, R - prov[i]) * dans / libre : 0) + (garde ? R * reste / rc : 0); }
  return garde ? 0 : reste;
}

/**
 * Le transport d'un organisme, écrit une seconde fois d'après le modèle (docs/v2/modele.md, § 3) : depuis la photo `av`
 * et φ* (monde.solution après l'étape), rend les comptes de chaque cellule et les lignes du tic. Hors d'un lieu (acte 0 :
 * trésor sans plafond, pas de Lobe gras) comme dans un lieu (acte ≥ 1 : Lobe gras, retenue, trésor plafonné, trop-plein
 * aux réserves du Lobe).
 */
function recalculer(av, monde, org) {
  const P = org.P, K = monde.K, dt = monde.dt, iDt = 1 / dt, tick = av.tic, o = av.orgs.find(x => x.id === org.id);
  const n = o.n, liste = o.liste, L = monde.L;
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
  // dans un lieu, le Lobe gras de chaque cœur vivant (une cellule à portée de deux cœurs va au premier de coeurs[])
  const lobeDe = new Map(), lobes = coeurs.map(() => []);
  if (av.acte >= 1) coeurs.forEach((H, h) => {
    if (!coeurDe.has(H.cellule)) return;
    for (const j of lobeAPart(monde, av.proprio, H.cellule)) if (!lobeDe.has(j)) { lobeDe.set(j, h + 1); lobes[h].push(j); }
  });
  // cœur en détresse (arbitrage 1 du directeur sur la correction 3 du lot A, révisé par l'arbitrage 2 sur la correction 4 ;
  // modele.md, § 3.9) : le corps de sa cellule (étiquette du dernier calcul des corps, 0 : pas encore calculé, l'état
  // reste) compte t cellules vivantes de l'organisme ; armé dès t ≥ 20 ; armé, il entre en détresse sous 15 et en sort à
  // t ≥ 20 (hystérésis, l'état d'avant le tic : av.coeurs)
  const detresse = coeurs.map(H => {
    if (!coeurDe.has(H.cellule)) return false;
    const lab = av.corps[H.cellule]; let t = 0;
    for (let a = 0; a < n; a++) t += av.corps[liste[a]] === lab ? 1 : 0;
    const connu = lab > 0, grand = connu && t >= 20, arme = H.arme === 1 || grand;
    const d = !grand && (H.detresse === 1 || (arme && connu && t < 15));
    COUVERTURE.detresse += d ? 1 : 0;
    return d;
  });
  // les corps du tic (cahier du jalon 2, § 3.10.11 : la correction de matière se fait corps par corps) : les composantes de
  // l'organisme par les pas ouverts (une diagonale dont une cellule de coin est un mur ou une cellule d'un autre
  // organisme est fermée), recalculées ici sur la photo
  const posA = new Map(); for (let a = 0; a < n; a++) posA.set(liste[a], a);
  const corpsDe = new Int32Array(n).fill(-1); let nCorps = 0;
  for (let a0 = 0; a0 < n; a0++) {
    if (corpsDe[a0] >= 0) continue;
    const pile = [a0]; corpsDe[a0] = nCorps;
    while (pile.length) {
      const i = liste[pile.pop()];
      for (let d = 0; d < 8; d++) {
        const j = i + monde.voisin[d], ca = i + monde.pasX[d], cb = i + monde.pasY[d], pa = av.proprio[ca], pb = av.proprio[cb];
        const ouvert = (monde.mur[ca] | monde.mur[cb]) === 0 && (pa === 0 || pa === org.id) && (pb === 0 || pb === org.id);
        const b = posA.get(j);
        if (b !== undefined && corpsDe[b] < 0 && ouvert) { corpsDe[b] = nCorps; pile.push(b); }
      }
    }
    nCorps++;
  }
  // M (k = 2 quand K ≥ 3 ; cahier du J4, § 3.8.1) : seuls les pas ouverts dont l'arête a D ≥ 100 le portent ; les corps de M
  // sont les composantes par ces pas, et une cellule sans aucun de ces pas (hors de V_M) n'en absorbe pas. (Refondu au lot
  // L11 du J4, tâche 1a, commit 791f26e ; forme d'avant : les mêmes corps du tic pour chaque nutriment, et l'absorption sans
  // V_M, soit, à 67f6812 (inchangé jusqu'à c757ab7), l. 205, 230, 233, 240, 249 et 256 :
  //     const attC = new Float64Array(nCorps), proC = new Float64Array(nCorps), capC = new Float64Array(nCorps);
  //       attC[corpsDe[a]] += Cm * ph - brule - epais - pointe - ech + gain * Jd - up;
  //       S[a] = Cm * phs; provisoire += S[a]; sC += Cm; proC[corpsDe[a]] += S[a]; capC[corpsDe[a]] += Cm;
  //     for (let a = 0; a < n; a++) if (!(proC[corpsDe[a]] > 0)) S[a] = C[a];
  //       const rs = av.tDelie[i] >= 0 ? 0 : sol[i];
  //       let st = S[a] * facteurC[corpsDe[a]];
  // et, l. 55, la photo sans D (« corps: c(monde.corps), » en fin de ligne). Citation complétée après la contre-épreuve,
  // contre-l11-1a.md, m6.)
  const areteDe = (i, d) => (d & 1 ? 4 * (i + monde.voisin[d]) : 4 * i) + (d >> 1);
  const corpsM = new Int32Array(n).fill(-1), dansVM = new Uint8Array(n); let nCorpsM = 0;
  for (let a0 = 0; a0 < n; a0++) {
    if (corpsM[a0] >= 0) continue;
    const pile = [a0]; corpsM[a0] = nCorpsM;
    while (pile.length) {
      const a = pile.pop(), i = liste[a];
      for (let d = 0; d < 8; d++) {
        const j = i + monde.voisin[d], b = posA.get(j);
        if (b === undefined || !pasOuvert(monde, av.proprio, i, d, org.id) || !(av.D[areteDe(i, d)] >= 100)) continue;
        dansVM[a] = 1; dansVM[b] = 1;
        if (corpsM[b] < 0) { corpsM[b] = nCorpsM; pile.push(b); }
      }
    }
    nCorpsM++;
  }
  const r = { phi: [], provision: [], chantier: [], reserve: [], s: [], lignes: [], tresor: coeurs.map(() => new Float64Array(K)), coeur: new Float64Array(K), E: [] };
  const gain = 1 - P.coutPompe, iTauM = 1 / P.tauTissu;
  for (let k = 0; k < K; k++) {
    const sol = Float64Array.from(av.reserve[k]), cap = P.capacite[k], capV = P.capaciteVeine[k], capR = P.capaciteReserve[k], Kh = P.demiSaturation[k];
    const u0 = P.entretien[k], u1 = P.entretienVeine[k], comp = P.composition[k], perte = P.perte[k] * dt, phiC = P.phiCoeur[k], gC = P.prelevement[k];
    const hKH = [0], repuH = [1], retientH = [0], phiK = Float64Array.from(av.phi[k]);
    coeurs.forEach((H, h) => {
      const haut = H.tresor[k] >= 0.9 * plafondAPart(monde, org, k, h);
      const hk = gC * (1 + P.modulationCoeur * onde(((tick - H.prochain) % per + per) % per, per));
      // un cœur en détresse n'a pas de puits (et pas de dégel : son trésor reste gelé)
      hKH.push(detresse[h] ? 0 : hk); repuH.push((H.repu[k] === 1) && haut ? 1 : 0);
      retientH.push(P.retenueLobe === 1 && haut ? 1 : 0);
    });
    const phiE = monde.solution[k], C = new Float64Array(n), S = new Float64Array(n), q = [];
    let attendu = 0, base = 0, sorties = 0, provisoire = 0, sC = 0;
    const estM = k === 2 && K >= 3, cD = estM ? corpsM : corpsDe, nC = estM ? nCorpsM : nCorps;
    const attC = new Float64Array(nC), proC = new Float64Array(nC), capC = new Float64Array(nC);
    for (let a = 0; a < n; a++) {
      const i = liste[a], mi = av.m[i], vi = av.vol[i], Cm = cap * mi + capV * vi; C[a] = Cm;
      const ph = phiK[i], phr = ph > 0 ? ph : 0, chan = av.chantier[k][i], pv = av.provision[k][i];
      let d0 = u0 * mi + u1 * vi;
      if (nEnt > 1 && entretient(k)) { const sk = phr / (Kh + phr); if (sk > 0) d0 *= sigmaC[a] / sk; }
      const manque = av.cible[i] - mi, besoin = comp * ((manque > 0 ? manque : 0) + (front[a] !== 0 ? P.mNeuve : 0)), ouvert = chan < besoin;
      const dT = manque > 0 && ouvert ? comp * manque * iTauM : 0, ik = 1 / (Kh + phr);
      const aG = aGt[a] > 0 && phr > prt[a] && ouvert ? aGt[a] : 0, pr = prt[a];
      // dans le Lobe gras, la réserve a pour capacité Rc = 2·capR·m (ψ = res/Rc)
      const dansLobe = lobeDe.get(i) || 0, cR = (dansLobe > 0 ? 2 : 1) * capR * mi, psi = pv > 0 ? pv / cR : 0;
      let kr = cR * (phr < psi ? 1 / P.tauRestitution : 1 / P.tauRemplissage), J = 0;
      if (fm[a] > 0) { if (w[a] > 0) J = P.pompe * (pv > 0 ? pv : 0) * w[a] * fm[a]; else kr -= cR * P.aspiration * w[a] * fm[a]; }
      // retenue du Lobe : trésor à 0,9 du plafond, hors famine (s ≥ sFaim), la réserve ne rend rien (φ < ψ)
      if (retientH[dansLobe] === 1 && phr * ik >= P.sFaim && phr < psi) { kr = 0; COUVERTURE.retenue++; }
      J = Math.min(J, (pv > 0 ? pv : 0) * iDt);
      // (refondu au lot L11 du J4, tâche 1b, décision 52 (c) du directeur, cahier du J4, § 0.6 : un cœur hors de V_M ne
      // prélève pas de M ; forme d'avant, à 9e72a90, l. 250 : « const hh = coeurDe.get(i) || 0, hK = repuH[hh] === 0 && phr > phiC ? hKH[hh] : 0; »)
      const hh = coeurDe.get(i) || 0, hK = (repuH[hh] === 0 && phr > phiC ? hKH[hh] : 0) * (estM && dansVM[a] === 0 ? 0 : 1);
      // les transferts, tirés de φ* (un terme borné retenu par le solveur est retrouvé par sa borne)
      const phn = phiE[i], phs = phn > 0 ? phn : 0, s = phs * ik;
      const brule = d0 * s * dt, epais = dT * s * dt;
      const basP = -(chan + epais), linP = aG * (phs - pr) * dt, pointe = aG > 0 ? (linP < basP ? basP : linP) : 0;
      const pvp = pv > 0 ? pv : 0, Jd = Math.min(J * dt, pvp), basR = Jd - pvp, linR = kr * (phs - psi) * dt, ech = linR < basR ? basR : linR;
      const linC = hK * (phs - phiC) * dt, up = hK > 0 ? (linC > 0 ? linC : 0) : 0;
      const netC = epais + pointe;
      attendu += Cm * ph - brule - epais - pointe - ech + gain * Jd - up;
      attC[cD[a]] += Cm * ph - brule - epais - pointe - ech + gain * Jd - up;
      base += Cm * ph + (-netC > 0 ? -netC : 0) + (-ech > 0 ? -ech : 0) + gain * Jd;
      sorties += brule + (netC > 0 ? netC : 0) + (ech > 0 ? ech : 0) + up;
      S[a] = Cm * phs; provisoire += S[a]; sC += Cm; proC[cD[a]] += S[a]; capC[cD[a]] += Cm;
      q.push({ i, s, brule, epais, pointe, ech, Jd, up, hh, psi, pv, chan });
    }
    assert.ok(!(sorties > base), 'solveur convergé : aucune sortie réduite (theta = 1)');
    const sigma = provisoire;
    r.E.push(attendu - sigma);
    // chaque corps reçoit la correction de son propre écart (Ma du corps / Σσ du corps ; selon les capacités si Σσ = 0)
    for (let a = 0; a < n; a++) if (!(proC[cD[a]] > 0)) S[a] = C[a];
    const facteurC = Array.from(attC, (att, c) => att < 0 ? 0 : att / (proC[c] > 0 ? proC[c] : capC[c]));
    const phiN = Float64Array.from(phiK), provN = Float64Array.from(av.provision[k]), chanN = Float64Array.from(av.chantier[k]), sK = new Float64Array(monde.N);
    let L2 = 0, L3 = 0, per5 = 0, extrait = 0, extraitG = 0;
    for (let a = 0; a < n; a++) {
      const { i, s, brule, epais, pointe, ech, Jd, up, hh, psi } = q[a];
      sK[i] = s; chanN[i] = q[a].chan + epais + pointe;
      let pv = q[a].pv + ech - Jd;
      // une cellule d'un corps délié n'absorbe pas (arbitrage 1 a du directeur sur la correction du lot A)
      const rs = av.tDelie[i] >= 0 || (estM && dansVM[a] === 0) ? 0 : sol[i];
      if (rs > 0) {
        const ri = av.richesse[k][i];
        let xa = ri > 0 ? P.absorption * dt * (1 - psi / ri) : 0;
        if (xa > 0) { if (xa > rs) xa = rs; sol[i] = rs - xa; pv += xa; extrait += xa; if (av.gisement[i] !== 0) extraitG += xa; }
      }
      provN[i] = pv;
      let st = S[a] * facteurC[cD[a]];
      if (perte > 0) { const ps = st > 0 ? perte * st : 0, pp = pv > 0 ? perte * pv : 0; st -= ps; per5 += ps + pp; provN[i] = pv - pp; }
      phiN[i] = st / C[a];
      L2 += brule; L3 += Jd - gain * Jd;
      if (hh > 0) r.tresor[hh - 1][k] += up;
    }
    // le prélèvement de chaque cœur va à son trésor jusqu'au plafond ; le reste aux réserves de son Lobe gras, au prorata
    // de leur place libre (Rc − res)⁺, puis, au-delà de la place libre totale, au prorata de Rc (rien ne brûle)
    coeurs.forEach((H, h) => {
      const q = r.tresor[h][k], place = plafondAPart(monde, org, k, h) - H.tresor[k], vers = Math.max(0, Math.min(q, place));
      r.tresor[h][k] = vers; r.coeur[k] += q; COUVERTURE.lobeTropPlein += q > vers ? 1 : 0;
      versLobe(lobes[h], provN, av.m, 2 * capR, q - vers, false);
    });
    const L2n = L2 + attC.reduce((t, att) => t + (att < 0 ? att : 0), 0);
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
  // J3-01 (cahier du jalon 3, partie 1 § 2.1) : à la fin du transport, le chantier de chaque cellule et le trésor de
  // chaque cœur périssent à la perte de l'organisme (perirHorsTissu, perir.js), comptés au périssable. (Forme d'avant :
  // le recalcul s'arrêtait aux chantiers devenus inutiles, et le trésor n'avait que le prélèvement : rien ne périssait
  // hors du stock mobile et de la réserve.)
  for (let k = 0; k < K; k++) {
    const pk = P.perte[k] * dt;
    if (!(pk > 0)) continue;
    for (let a = 0; a < n; a++) { const i = liste[a], c = r.chantier[k][i]; if (c > 0) { const q = pk * c; r.chantier[k][i] = c - q; r.lignes[k].perissable += q; } }
    coeurs.forEach((H, h) => { const t = H.tresor[k] + r.tresor[h][k]; if (t > 0) { const q = pk * t; r.tresor[h][k] -= q; r.lignes[k].perissable += q; } });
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
      const cC = org.etat.cumul.coeur[k] - o.cumul.coeur[k];
      if (!proche(cC, r.coeur[k], 1)) fautes.push(`tic ${av.tic}, org ${org.id}, k ${k} : prélèvement des cœurs (cumul.coeur) compté ${cC}, recalculé ${r.coeur[k]}`);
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

// ---------------------------------------------------------------- lignes L4 à L7, étape par étape (arbitrage 7)

/** Ce que les recalculs ont vu jouer (pour que l'essai vérifie que chaque cas a été recalculé au moins une fois). */
const COUVERTURE = { resorbee: 0, digeree: 0, entouree: 0, isolee: 0, refuge: 0, coeurTue: 0, coupee: 0, fonteBrule: 0, retenue: 0, lobeTropPlein: 0, detresse: 0 };

const LIGNES = ['pertes', 'faim', 'perissable', 'tropPlein', 'gaspille', 'detritus', 'recycle', 'coeur', 'entretien', 'pompe', 'extrait', 'construit'];
const copieK = (monde, nom) => Array.from({ length: monde.K }, (_, k) => Float64Array.from(monde[nom][k]));
const cumuls = org => Object.fromEntries(LIGNES.map(nom => [nom, org.etat.cumul[nom].slice()]));

/** Enveloppe l'étape `nom` : `avant(monde)` juste avant, `apres(monde, photo)` juste après. */
function envelopperEtape(monde, nom, avant, apres) {
  const e = monde.etapes.find(x => x.nom === nom), f = e.fonction;
  e.fonction = m => { const p = avant(m); f(m); apres(m, p); };
}

/** L'étape du tissu, écrite à part (tissu.js ; docs/v2/modele.md, § 3) : depuis l'état du début de l'étape, la cible
 * qu'elle a posée et la satisfaction s_k du transport (recalculée), la résorption (L4 et recyclé) et l'autodigestion (L5). */
function recalculerTissu(av, monde, org, sK) {
  const P = org.P, K = monde.K, kM = monde.dt / P.tauTissu, kF = P.kFaim * monde.dt, recy = P.recyclage, sLow = P.sFaim;
  const ent = k => P.entretien[k] > 0 || P.entretienVeine[k] > 0;
  const l = { pertes: new Float64Array(K), faim: new Float64Array(K), recycle: new Float64Array(K) }, cel = [];
  for (const i of av.liste) {
    const mA = av.m[i], t = monde.cible[i], prov = Array.from({ length: K }, (_, k) => av.provision[k][i]);
    let mi = mA, sat = 1;
    for (let k = 0; k < K; k++) if (ent(k) && sK[k][i] < sat) sat = sK[k][i];
    if (t < mi) {
      const dm = (mi - t) * kM; mi -= dm; COUVERTURE.resorbee++;
      for (let k = 0; k < K; k++) { const q = P.composition[k] * dm; prov[k] += recy * q; l.recycle[k] += recy * q; l.pertes[k] += q - recy * q; }
    }
    const dm = kF * Math.max(0, 1 - sat / sLow) * mi; mi -= dm; COUVERTURE.digeree += dm > 0 ? 1 : 0;
    for (let k = 0; k < K; k++) { const q = P.composition[k] * dm, brule = ent(k) && sK[k][i] < sLow; l.faim[k] += brule ? q : 0; prov[k] += brule ? 0 : q; }
    const phi = Array.from({ length: K }, (_, k) => av.phi[k][i] * (P.capacite[k] * mA + P.capaciteVeine[k] * av.vol[i]) / (P.capacite[k] * mi + P.capaciteVeine[k] * av.vol[i]));
    cel.push({ i, m: mi, prov, phi });
  }
  return { lignes: l, cel };
}

/**
 * La phase 2 des morts, écrite à part (croissance.js, enterrer ; corps.js, leguer ; coeur.js, refuge) : chaque cœur dont
 * la cellule meurt passe sur sa voisine ouverte du même organisme, vivante après la phase 2, sans cœur, de plus grand m
 * (départage par indice), sinon il est tué et son trésor va au sol (L7). Chaque mourante donne sa matière à parts égales
 * à ses voisines ouvertes qui survivent, sa biomasse moins la part non recyclée (L4) ; sans telle voisine, tout va au
 * sol (L7). Rend les lignes, les réserves attendues des voisines et le sol attendu.
 */
function recalculerEnterrer(av, monde, org) {
  const P = org.P, K = monde.K, L = monde.L, id = org.id, recy = P.recyclage;
  const l = { pertes: new Float64Array(K), detritus: new Float64Array(K), recycle: new Float64Array(K) };
  const prov = new Map(), sol = new Map(), tissu = new Map(), cellules = [];
  const provDe = (k, j) => prov.get(k * monde.N + j) ?? av.provision[k][j], solDe = (k, j) => sol.get(k * monde.N + j) ?? av.reserve[k][j];
  for (const H of av.coeurs) {
    const c = H.cellule; if (c < 0 || av.proprio[c] !== id || av.mourante[c] !== 1) continue;
    let b = -1;
    for (let d = 0; d < 8; d++) {
      const j = c + VX[d] + VY[d] * L;
      if (!pasOuvert(monde, av.proprio, c, d) || av.proprio[j] !== id || av.mourante[j] === 1 || (tissu.get(j) ?? av.tissu[j]) !== 0) continue;
      if (b < 0 || av.m[j] > av.m[b] || (av.m[j] === av.m[b] && j < b)) b = j;
    }
    if (b >= 0) { tissu.set(c, 0); tissu.set(b, 1); cellules.push({ coeur: H.ref, vers: b }); COUVERTURE.refuge++; }
    else { COUVERTURE.coeurTue++; cellules.push({ coeur: H.ref, vers: -1 }); for (let k = 0; k < K; k++) { l.detritus[k] += H.tresor[k]; sol.set(k * monde.N + c, solDe(k, c) + H.tresor[k]); } }
  }
  for (const i of av.liste) {
    if (av.mourante[i] !== 1) continue;
    const vivantes = [];
    for (let d = 0; d < 8; d++) { const j = i + VX[d] + VY[d] * L; if (av.proprio[j] === id && av.mourante[j] !== 1 && pasOuvert(monde, av.proprio, i, d)) vivantes.push(j); }
    if (vivantes.length === 0) COUVERTURE.isolee++; else COUVERTURE.entouree++;
    for (let k = 0; k < K; k++) {
      const bio = P.composition[k] * av.m[i], stock = (P.capacite[k] * av.m[i] + P.capaciteVeine[k] * av.vol[i]) * av.phi[k][i];
      if (vivantes.length === 0) {
        const tout = bio + stock + av.provision[k][i] + av.chantier[k][i];
        l.detritus[k] += tout; sol.set(k * monde.N + i, solDe(k, i) + tout);
      } else {
        const donne = recy * bio + stock + av.provision[k][i] + av.chantier[k][i];
        l.pertes[k] += bio - recy * bio; l.recycle[k] += recy * bio;
        for (const j of vivantes) prov.set(k * monde.N + j, provDe(k, j) + donne / vivantes.length);
      }
    }
  }
  return { lignes: l, prov, sol, coeurs: cellules };
}

/** Une cellule retirée par une commande (la coupe : coupe.js, mourirAuSol) laisse au sol tout ce qu'elle porte (L7) ; un
 * cœur tué, son trésor. */
function recalculerRetraits(av, monde, org) {
  const P = org.P, K = monde.K, l = { detritus: new Float64Array(K) };
  for (const i of av.liste) {
    if (monde.proprio[i] === org.id) continue;
    COUVERTURE.coupee++;
    for (let k = 0; k < K; k++) l.detritus[k] += P.composition[k] * av.m[i] + (P.capacite[k] * av.m[i] + P.capaciteVeine[k] * av.vol[i]) * av.phi[k][i] + av.provision[k][i] + av.chantier[k][i];
  }
  for (const H of av.coeurs) if (!org.etat.coeurs.includes(H.ref)) { COUVERTURE.coeurTue++; for (let k = 0; k < K; k++) l.detritus[k] += H.tresor[k]; }
  return { lignes: l };
}

/** Photo d'une étape, pour un organisme (état déclaré qu'elle lit). */
function photoEtape(monde, org) {
  const c = t => Float64Array.from(t);
  return {
    liste: Int32Array.from(org.liste.subarray(0, org.n)), m: c(monde.m), vol: c(monde.vol), proprio: c(monde.proprio), tissu: c(monde.tissu),
    mourante: c(monde.travail.mourante), phi: copieK(monde, 'phi'), provision: copieK(monde, 'provision'), chantier: copieK(monde, 'chantier'),
    reserve: copieK(monde, 'reserve'), cumul: cumuls(org),
    coeurs: org.etat.coeurs.map(H => ({ ref: H, cellule: H.cellule, tresor: H.tresor.slice(), provisoire: H.provisoire })),
  };
}

/**
 * Suit les lignes L4 à L7 (et le recyclé, le prélèvement des cœurs et les lignes du transport) étape par étape : à chaque
 * étape recalculée, les lignes et les comptes de cellule touchés égalent le recalcul à 1e-12 ; à la fin de chaque tic, ce
 * que chaque ligne a reçu égale la somme des étapes (aucune autre étape n'y écrit). Écrit les écarts dans `fautes`.
 */
function suivreLignes(monde, fautes, max = 5, vu = COUVERTURE) {
  const K = monde.K, orgs = () => monde.organismes.slice(1), attendu = new Map(), sTransport = new Map(), debut = new Map();
  const ajouter = (org, nom, v) => { const a = attendu.get(org.id); for (let k = 0; k < K; k++) a[nom][k] += v[k]; };
  const ecart = (org, av, nom, v, quoi) => { for (let k = 0; k < K; k++) { const c = org.etat.cumul[nom][k] - av.cumul[nom][k]; if (!proche(c, v[k], 1)) fautes.push(`tic ${monde.tic}, org ${org.id}, k ${k} : ${quoi}, ligne ${nom} comptée ${c}, recalculée ${v[k]}`); } };
  envelopperEtape(monde, 'jetons', m => { for (const o of orgs()) { debut.set(o.id, cumuls(o)); attendu.set(o.id, Object.fromEntries(LIGNES.map(n => [n, new Float64Array(K)]))); } }, () => {});
  // commandes : la coupe
  envelopperEtape(monde, 'commandes', m => orgs().map(o => photoEtape(m, o)), (m, avs) => orgs().forEach((o, a) => {
    const r = recalculerRetraits(avs[a], m, o); ecart(o, avs[a], 'detritus', r.lignes.detritus, 'commandes'); ajouter(o, 'detritus', r.lignes.detritus);
  }));
  // transport : les lignes qu'il compte (recalculer), et s_k pour le tissu
  envelopperEtape(monde, 'transport', photo, (m, av) => { for (const o of orgs()) {
    const ao = av.orgs.find(x => x.id === o.id);
    if (!ao || ao.n === 0 || o.etat.reduction !== 0) { sTransport.delete(o.id); for (const nom of LIGNES) ajouter(o, nom, Array.from({ length: K }, (_, k) => o.etat.cumul[nom][k] - ao?.cumul[nom][k] || 0)); continue; }
    const r = recalculer(av, m, o); sTransport.set(o.id, r.s);
    for (const nom of ['entretien', 'pompe', 'perissable', 'extrait', 'construit']) ajouter(o, nom, r.lignes.map(x => x[nom]));
    ajouter(o, 'coeur', r.coeur);
  } });
  // croissance : chaque cellule neuve coûte comp_k·mNeuve, pris au chantier de sa mère (construit)
  envelopperEtape(monde, 'croissance', m => orgs().map(o => photoEtape(m, o)), (m, avs) => orgs().forEach((o, a) => {
    let neuves = 0; for (let b = 0; b < o.n; b++) neuves += avs[a].proprio[o.liste[b]] === o.id ? 0 : 1;
    const v = o.P.composition.slice(0, K).map(c => c * o.P.mNeuve * neuves);
    ecart(o, avs[a], 'construit', v, 'croissance'); ajouter(o, 'construit', v);
  }));
  // tissu : résorption (L4, recyclé) et autodigestion (L5)
  envelopperEtape(monde, 'tissu', m => orgs().map(o => photoEtape(m, o)), (m, avs) => orgs().forEach((o, a) => {
    const av = avs[a], sK = sTransport.get(o.id);
    if (av.liste.length === 0) return;
    if (!sK) { for (const nom of ['pertes', 'faim', 'recycle']) ajouter(o, nom, Array.from({ length: K }, (_, k) => o.etat.cumul[nom][k] - av.cumul[nom][k])); return; }
    const r = recalculerTissu(av, m, o, sK);
    for (const nom of ['pertes', 'faim', 'recycle']) { ecart(o, av, nom, r.lignes[nom], 'tissu'); ajouter(o, nom, r.lignes[nom]); }
    for (const x of r.cel) {
      if (!proche(m.m[x.i], x.m, 1)) { fautes.push(`tic ${m.tic}, org ${o.id}, cellule ${x.i} : m après le tissu ${m.m[x.i]}, recalculée ${x.m}`); break; }
      for (let k = 0; k < K; k++) if (!proche(m.provision[k][x.i], x.prov[k], 1) || !proche(m.phi[k][x.i], x.phi[k], 1)) { fautes.push(`tic ${m.tic}, org ${o.id}, k ${k}, cellule ${x.i} : réserve ou φ après le tissu`); break; }
    }
  }));
  // enterrer : refuge des cœurs, puis morts (L4, L7, recyclé), trésor d'un cœur tué (L7)
  envelopperEtape(monde, 'enterrer', m => orgs().map(o => photoEtape(m, o)), (m, avs) => orgs().forEach((o, a) => {
    const av = avs[a], r = recalculerEnterrer(av, m, o);
    for (const nom of ['pertes', 'detritus', 'recycle']) { ecart(o, av, nom, r.lignes[nom], 'enterrer'); ajouter(o, nom, r.lignes[nom]); }
    for (const [cle, v] of r.prov) { const k = Math.floor(cle / m.N), j = cle % m.N; if (!proche(m.provision[k][j], v, 1)) fautes.push(`tic ${m.tic}, org ${o.id}, k ${k}, cellule ${j} : réserve après les morts ${m.provision[k][j]}, recalculée ${v}`); }
    for (const [cle, v] of r.sol) { const k = Math.floor(cle / m.N), j = cle % m.N; if (!proche(m.reserve[k][j], v, 1)) fautes.push(`tic ${m.tic}, org ${o.id}, k ${k}, cellule ${j} : sol après les morts ${m.reserve[k][j]}, recalculé ${v}`); }
    for (const { coeur, vers } of r.coeurs) {
      const vit = o.etat.coeurs.includes(coeur);
      if (vers >= 0 ? !vit || coeur.cellule !== vers : vit) fautes.push(`tic ${m.tic}, org ${o.id} : cœur ${vers >= 0 ? `attendu en refuge sur ${vers}, trouvé ${vit ? coeur.cellule : 'tué'}` : 'attendu tué, trouvé vivant'}`);
    }
  }));
  // cœurs : la fonte d'un cœur provisoire (trésor au cœur qui le reçoit jusqu'à son plafond, puis son Lobe, le reste brûle : L6)
  envelopperEtape(monde, 'coeurs', m => ({ vus: m.evenements.length, av: orgs().map(o => photoEtape(m, o)) }), (m, { vus, av: avs }) => orgs().forEach((o, a) => {
    // (la fonte ne lit que l'état du début de l'étape, que les fontes précédentes du même tic ont pu remplir)
    const av = avs[a], tropPlein = new Float64Array(K), coeurs = av.coeurs.map(H => ({ ...H, tresor: H.tresor.slice() })), prov = av.provision;
    for (const e of m.evenements.slice(vus)) {
      if (e.type !== 'coeurFondu' || e.org !== o.id) continue;
      const P = coeurs[e.coeur], R = coeurs[e.recoit], lobe = (m.etat.acte | 0) >= 1 ? lobeAPart(m, m.proprio, R.cellule) : [];
      for (let k = 0; k < K; k++) {
        const t = P.tresor[k], vers = Math.max(0, Math.min(t, plafondDe(m, o, R.ref, k) - R.tresor[k]));
        R.tresor[k] += vers; const b = versLobe(lobe, prov[k], av.m, 2 * o.P.capaciteReserve[k], t - vers, true); tropPlein[k] += b; COUVERTURE.fonteBrule += b > 0 ? 1 : 0;
      }
      coeurs.splice(e.coeur, 1);
    }
    ecart(o, av, 'tropPlein', tropPlein, 'fonte'); ajouter(o, 'tropPlein', tropPlein);
    for (let k = 0; k < K; k++) for (const H of coeurs) {
      const vrai = o.etat.coeurs.includes(H.ref) ? H.ref.tresor[k] : NaN;
      if (o.etat.coeurs.includes(H.ref) && !proche(vrai, H.tresor[k], 1)) fautes.push(`tic ${m.tic}, org ${o.id}, k ${k} : trésor après la fonte ${vrai}, recalculé ${H.tresor[k]}`);
    }
  }));
  envelopperEtape(monde, 'bilans', () => {}, () => { if (fautes.length >= max) return; for (const o of orgs()) {
    const d = debut.get(o.id), a = attendu.get(o.id); if (!d) continue;
    for (const nom of LIGNES) for (let k = 0; k < K; k++) { const c = o.etat.cumul[nom][k] - d[nom][k]; if (!proche(c, a[nom][k], 1)) fautes.push(`tic ${monde.tic}, org ${o.id}, k ${k} : la ligne ${nom} a reçu ${c} dans le tic, la somme des étapes recalculées ${a[nom][k]}`); }
  } });
}

/** Joue `tics` tics de `monde` avec les vérifications choisies ; rend les écarts (au plus `max`). */
function jouer(monde, tics, { recalcul = true, ident = true, lignes = false, matiere: mat = true, avantTic = () => {}, max = 5 } = {}) {
  const fautes = [], K = monde.K, depart = Array.from({ length: K }, (_, k) => matiere(monde, k));
  if (lignes) suivreLignes(monde, fautes, max);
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

// Décision 64 (c) du cahier du J2 : « les trois corps vivent à 600 s » est une précondition de la scène, non le critère
// (les invariants à 1e-12 à chaque tic). Sous le pavage centré de blocDe, l'ancien montage, mondeTrois(2, { nourri: true })
// (les trois gisements posés à 6 cellules de chaque corps), ne la tenait plus (0, 11, 302 cellules à 600 s : « un » meurt
// au tic 3 858). Le montage change, non le nom ni les seuils : les gisements sont posés à 4 cellules de chaque corps
// (écart 4) ; les trois corps vivent à 600 s (graine 2 : 108, 148, 249 cellules ; graines 1, 3, 4, 5 aussi).
test('J1-04a : 600 s, 3 organismes, K = 3 (graine 2, un gisement de chaque nutriment près de chaque corps) : à chaque tic, l\'invariant de chaque nutriment, l\'identité du transport et le recalcul de chaque ligne tiennent à 1e-12', () => {
  const { monde, orgs } = mondeTrois(2, { nourri: true, ecart: 4 });
  assert.deepEqual(jouer(monde, 6000, { lignes: true }), [], '600 s, 3 organismes, K = 3');
  assert.ok(orgs.every(o => o.n > 5), `les trois corps vivent à 600 s (${orgs.map(o => o.n)})`);
  const c = orgs.map(o => o.etat.cumul);
  assert.ok(c[1].pompe[0] > 0 && c[2].perissable[1] > 0 && c.some(x => x.extraitGisement.some(v => v > 0)), 'pompe, périssable et extraction sur gisement ont joué');
});

// Arbitrage 7 du directeur sur le lot 0a : J1-04a en entier. Les lignes L4 à L7 et l'acte I (Lobe gras, retenue,
// trésor plafonné, trop-plein) recalculés à part, à 1e-12, sur une partie avec coupes, un lieu (disque nourri, acte I),
// une fonte qui déborde (L6) et le monde à trois organismes et trois nutriments.
test('recalcul, lignes L4 à L7 et acte I : résorption et autodigestion (tissu), morts entourées et isolées, refuge et cœur tué (enterrer), coupe (commandes), trop-plein d\'une fonte (cœurs), Lobe gras, retenue et trésor plafonné (transport), recalculés à part à 1e-12 ; chaque ligne reçoit dans le tic la somme des étapes', () => {
  {
    const { monde, org, avantTic } = partie(1);
    assert.deepEqual(jouer(monde, 1600, { ident: false, lignes: true, avantTic }), [], 'partie de référence avec coupes');
    const c = org.etat.cumul;
    assert.ok(c.pertes[0] > 0 && c.detritus[0] > 0 && c.recycle[0] > 0, `L4, L7 et le recyclé ont joué (${c.pertes[0]}, ${c.detritus[0]}, ${c.recycle[0]})`);
  }
  {
    const { monde, org } = sceneDisqueNourri({ graine: 1 });
    assert.equal(monde.etat.acte, 1, 'un lieu');
    assert.deepEqual(jouer(monde, 900, { ident: false, lignes: true }), [], 'disque nourri (acte I)');
    const H = org.etat.coeurs[0];
    assert.ok(H.tresor[0] >= 0.9 * plafondCoeur(monde, org, 0, 0), `le trésor a atteint 0,9 du plafond : retenue et repu ont joué (${H.tresor[0]})`);
    assert.ok(org.etat.cumul.coeur[0] > H.tresor[0] + 1, `le trop-plein du prélèvement est allé au Lobe (${org.etat.cumul.coeur[0]} prélevé, ${H.tresor[0]} au trésor)`);
  }
  {
    // une fonte qui déborde : le cœur provisoire porte 40 de sucre, le cœur de départ est à 1 de son plafond (60) et son
    // Lobe est plein ; le reste brûle (L6)
    const monde = creerMonde({ largeur: 44, hauteur: 14, graine: 4 });
    installerRegles(monde);
    monde.etat.acte = 1;
    const L = monde.L, org = creerCorps(monde, { surcharges: { gExploratrice: 0 } });
    for (let y = 0; y < monde.H; y++) monde.mur[y * L + 15] = 1;
    const remplir = (x0, x1) => { for (let y = 4; y <= 8; y++) for (let x = x0; x <= x1; x++) { const i = y * L + x; naitre(monde, org, i, 1); monde.phi[0][i] = 1; monde.provision[0][i] = 2 * org.P.capaciteReserve[0]; } };
    remplir(3, 9); remplir(20, 25);   // le corps sans cœur (30 cellules) touche un gisement : un cœur provisoire au tic 189
    poserGisement(monde, { k: 0, x: 24, y: 6, rayon: 4, quantite: 400, richesse: 1.5, odorat: 0 });
    placerCoeur(monde, org, 6 * L + 6);
    const f = jouer(monde, 200, { ident: false, lignes: true });
    assert.deepEqual(f, [], 'avant la fonte');
    assert.equal(org.etat.coeurs.length, 2, 'un cœur provisoire');
    org.etat.coeurs[0].tresor[0] = 59; org.etat.coeurs[1].tresor[0] = 40;
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; monde.provision[0][i] = 2 * org.P.capaciteReserve[0] * monde.m[i]; }
    for (let x = 10; x <= 19; x++) { const i = 6 * L + x; monde.mur[i] = 0; if (monde.proprio[i] === 0) { naitre(monde, org, i, 1); monde.phi[0][i] = 1; } }
    assert.deepEqual(jouer(monde, 20, { ident: false, lignes: true }), [], 'la fonte');
    assert.equal(org.etat.coeurs.length, 1, 'le cœur provisoire a fondu');
    assert.ok(org.etat.cumul.tropPlein[0] > 1, `le trop-plein a brûlé (L6 : ${org.etat.cumul.tropPlein[0]})`);
  }
  {
    // une famine : un corps sans gisement, à jeun (φ 0,02, réserve vide), se digère (L5), ses cellules meurent de maigreur,
    // entourées puis isolées (L4, L7) ; le cœur se réfugie sur une voisine plus épaisse, puis meurt (son trésor au sol, L7)
    const monde = creerMonde({ largeur: 24, hauteur: 24, graine: 3, nutriments: 1 });
    installerRegles(monde);
    const org = creerCorps(monde, { surcharges: { gExploratrice: 0 } });
    semer(monde, org, 12, 12, 3, { m: 0.3, phi: 0.02, psi: 0 });
    for (let a = 0; a < org.n; a++) { const i = org.liste[a]; monde.m[i] = 0.12 + 0.01 * (i % 7); }
    monde.m[12 * monde.L + 12] = 0.082;   // la cellule du cœur, la plus maigre : elle meurt la première
    org.etat.coeurs[0].tresor[0] = 5;
    assert.deepEqual(jouer(monde, 1500, { ident: false, lignes: true }), [], 'famine');
  }
  console.log(`# couverture des recalculs : ${JSON.stringify(COUVERTURE)}`);
  for (const [cas, n] of Object.entries(COUVERTURE)) assert.ok(n > 0, `le cas « ${cas} » n'a jamais été recalculé`);
});
