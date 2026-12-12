// Le sel et l'habituation de l'acte II (cahier du jalon 3, partie 4 § 2.3 ; § 16 du modèle : « autodigestion
// 0,05(1 − hab) », « hab ± 0,1 / 0,02 par pouls » ; lot L1, J3-61).
//
// Champs :
// - `sel` (Uint8 du sol, champ de l'acte II) : bit 0, le sel du lieu (`sel.zones` du JSON, posé au chargement) ; bit 1,
//   le sel posé par l'intervention 2 du laborantin sur son disque, pour sa durée (observateur.js). Une case est salée si
//   l'un des deux bits est mis. (Choix du lot L1 : deux bits, pour que la fin de l'intervention retire son sel sans
//   toucher aux zones du lieu, J3-61 point 4 et mutation e.)
// - `hab` (Float32 par cellule vivante, champ de l'acte II) : l'habituation, dans [0 ; 1] ; une cellule née prend celle
//   de sa mère (croissance.js), une cellule morte rend la sienne à 0 (champ vivant).
//
// Ordre du tic (cahier, § 3.3) : `autodigerer` à la fin de l'étape du lieu (étape 3) ; `habituer` en tête de la fin de
// pouls (étape 19, tic ≡ 59 mod 60). Rien ne change hors d'une case salée, ni sur une maille sans sel : un lieu de
// l'acte I garde son tic et son empreinte (les deux champs sont neutres à 0).
import { champ } from './monde.js';

/** Les constantes du sel (§ 2.3) : autodigestion par tic (0,05 par seconde), gain et oubli de hab par pouls, bits. */
export const SEL = Object.freeze({ autodigestion: 0.005, gain: 0.1, oubli: 0.02, lieu: 1, pose: 2 });

/** Déclare les champs `sel` (sol) et `hab` (cellule vivante) ; installerRegles, avant les organismes. */
export function installerSel(monde) {
  champ(monde, 'sel', { type: Uint8Array, vivant: false, j3: true });
  champ(monde, 'hab', { type: Float32Array, j3: true });
}

/** Pose le sel du lieu (bit 0) sur les rectangles `zones` ({ x0, y0, x1, y1 }, bornes comprises) ; le chargeur. */
export function poserSelLieu(monde, zones) {
  const L = monde.L, sel = monde.sel;
  for (const z of zones) for (let y = z.y0; y <= z.y1; y++) for (let x = z.x0; x <= z.x1; x++) sel[y * L + x] |= SEL.lieu;
}

/**
 * Étape du lieu (étape 3, en dernier) : chaque cellule vivante sur une case salée perd la part f = 0,005·(1 − hab) de sa
 * biomasse. mt perd la même part (composition·Δm, plus la part f de l'écart, J3-02), qui va au brûlé, sans rien rendre
 * au stock (Choix du § 2.3) ; la concentration suit la capacité, pour que le stock mobile reste le même (comme
 * ajusterTissu). La perte entre aux pertes de l'organisme (cumul `pertes`, et `pertesDelie` pour une cellule déliée),
 * et à son cumul propre, etatJ2.autodigestion (décision 89 g), une part des Pertes.
 * Sans allocation ; rien sur une maille sans sel.
 */
export function autodigerer(monde) {
  if (!(monde.etat.acte >= 2)) return;   // (le sel est de l'acte II : un monde de l'acte I ne lit même pas le champ)
  const sel = monde.sel, hab = monde.hab, proprio = monde.proprio, m = monde.m, vol = monde.vol, K = monde.K, brule = monde.brule;
  const orgs = monde.organismes, tDelie = monde.tDelie, ecart = monde.mtEcart;
  for (let o = 1; o < orgs.length; o++) {
    const org = orgs[o], P = org.P, cu = org.etat.cumul, liste = org.liste, ad = org.etatJ2.autodigestion;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a];
      if (sel[i] === 0 || proprio[i] !== o) continue;
      const h = hab[i], f = SEL.autodigestion * (1 - h);
      if (!(f > 0)) continue;
      const mAvant = m[i], dm = f * mAvant, mi = mAvant - dm, delie = tDelie[i] >= 0, vi = vol[i];
      for (let k = 0; k < K; k++) {
        const ek = ecart[k], e = ek[i], qe = e * f; ek[i] = e - qe;
        const q = P.composition[k] * dm + qe;
        brule[k] += q; cu.pertes[k] += q; ad[k] += q; if (delie) cu.pertesDelie[k] += q;
        const cap = P.capacite[k], capV = P.capaciteVeine[k];
        monde.phi[k][i] *= (cap * mAvant + capV * vi) / (cap * mi + capV * vi);
      }
      m[i] = mi;
    }
  }
}

/**
 * Fin de pouls (tic ≡ 59 mod 60), en tête : hab ← min(1 ; hab + 0,1) sur une case salée, max(0 ; hab − 0,02) ailleurs,
 * pour chaque cellule vivante. Sans allocation.
 */
export function habituer(monde) {
  if (!(monde.etat.acte >= 2)) return;
  const sel = monde.sel, hab = monde.hab, orgs = monde.organismes;
  for (let o = 1; o < orgs.length; o++) {
    const org = orgs[o], liste = org.liste;
    for (let a = 0; a < org.n; a++) {
      const i = liste[a], h = hab[i];
      if (sel[i] !== 0) hab[i] = h + SEL.gain < 1 ? h + SEL.gain : 1;
      else if (h > 0) hab[i] = h - SEL.oubli > 0 ? h - SEL.oubli : 0;
    }
  }
}

/** La moyenne de hab sur les cellules vivantes de `org` (0 sans cellule) : « Souvenir du sel » la lit en fin de lieu. */
export function habMoyenne(monde, org) {
  if (org.n === 0) return 0;
  const hab = monde.hab, liste = org.liste;
  let s = 0;
  for (let a = 0; a < org.n; a++) s += hab[liste[a]];
  return s / org.n;
}
