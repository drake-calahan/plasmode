// Outils de mesure de la peau, purs (cahier du J2, § 7.8, tâche 1) : ils ne lisent que ce qu'on leur passe, si bien qu'ils
// s'essaient sous Node sur des données fabriquées (tests/peau-mesures.test.mjs) et servent tels quels dans la page d'essai
// (src/v2/demo.js les importe) et dans les scripts du banc (par tools/banc/peau-mesures.mjs).
//   fourchette, fourchettes, presDuSeuil : le pire et le meilleur de n tirages ; un critère est « proche de son seuil » quand
//     sa fourchette passe à moins de 10 % du seuil, ou du mauvais côté (§ 2.3 H : il lui faut alors au moins 5 tirages) ;
//   jugerFront : C7 (J2-76) ; rapportChapelet : C6 (J2-75) ; pearson, densiteParCellule : J2-61 (a).

/** Le pire et le meilleur d'une liste de valeurs (les null sont ignorés). */
export function fourchette(valeurs) {
  const v = valeurs.filter(x => x !== null && x !== undefined && Number.isFinite(x));
  if (!v.length) return { min: null, max: null, n: 0 };
  return { min: Math.min(...v), max: Math.max(...v), n: v.length };
}

/** Fourchettes par clé d'une liste d'objets { critère: valeur } (un objet par tirage). */
export function fourchettes(tirages) {
  const cles = [];
  for (const t of tirages) for (const k of Object.keys(t)) if (!cles.includes(k)) cles.push(k);
  const out = {};
  for (const k of cles) out[k] = fourchette(tirages.map(t => t[k]));
  return out;
}

/** Vrai si la fourchette f passe à moins de 10 % du seuil, ou du mauvais côté. sens : '>=' (au moins) ou '<=' (au plus). */
export function presDuSeuil(f, seuil, sens) {
  if (f.min === null) return true;
  return sens === '>=' ? f.min < seuil * 1.1 : f.max > seuil * 0.9;
}

/**
 * C7 (J2-76). poussees : une série par poussée suivie, [{ age, rapport, lum }] (rapport : luminance des cellules nées dans la
 * première demi-seconde, rapportée au tissu mûr ; lum : leur luminance). Allumée : rapport ≥ 0,8 à un âge ≤ 1 s. Gardée : à
 * 1,5, 2 et 3 s, lum ≥ 0,8 × lum à 1 s. Tenu si au moins 3 poussées, toutes allumées et gardées.
 * Rend { poussees, allumees, garde: [[l1.5/l1, l2/l1, l3/l1], …], gardeMin, tenu }.
 */
export function jugerFront(poussees) {
  let allumees = 0, gardeMin = Infinity, toutes = true;
  const garde = [];
  for (const s of poussees) {
    const a = s.find(e => e.age <= 1 + 1e-9 && e.rapport >= 0.8);
    if (a) allumees++; else toutes = false;
    const l1 = (s.find(e => Math.abs(e.age - 1) < 1e-9) || { lum: 0 }).lum;
    const g = [1.5, 2, 3].map(t => { const e = s.find(u => Math.abs(u.age - t) < 1e-9); return e && l1 > 0 ? e.lum / l1 : 0; });
    garde.push(g);
    for (const x of g) { if (x < gardeMin) gardeMin = x; if (x < 0.8) toutes = false; }
  }
  if (!poussees.length) gardeMin = null;
  return { poussees: poussees.length, allumees, garde, gardeMin, tenu: toutes && poussees.length >= 3 };
}

/**
 * C6 (J2-75) sur un tronc. prof : luminance moyennée en travers à chaque échantillon (null aux abords des grains) ; pos : la
 * position de chaque échantillon le long du chemin, en cellules ; carrefours : positions (cellules) des carrefours ; largeur :
 * la largeur affichée du tronc (cellules) ; fenetreMin : la fenêtre la plus courte (2 cellules) ; cellules : longueur du chemin.
 * Règle : la luminance lissée sur max(fenetreMin, largeur), aux points dont la fenêtre tient sur le chemin, sans carrefour (à
 * moins de la demi-fenêtre + 0,5 cellule) ni abord de grain ; il faut 12 points au moins. Repli (Choix du cahier) : un tronc
 * sans tel tronçon se mesure sur son plus long tronçon (sans carrefour ni grain) d'au moins deux fois sa largeur, lissé sur sa
 * largeur. Rend { rapport (max/min), rapport95, px, repli } ; rapport null si rien ne se mesure.
 */
export function rapportChapelet({ prof, pos, carrefours, largeur, fenetreMin = 2, cellules }) {
  const lisser = (demi, garde) => {
    const exclu = q => carrefours.some(j => Math.abs(pos[q] - j) < garde);
    const lisse = [];
    for (let q = 0; q < prof.length; q++) {
      if (exclu(q) || prof[q] === null) continue;
      let v = 0, m = 0, ok = true;
      for (let r = q; r >= 0 && pos[q] - pos[r] <= demi; r--) { if (prof[r] === null || exclu(r)) { ok = false; break; } v += prof[r]; m++; }
      for (let r = q + 1; ok && r < prof.length && pos[r] - pos[q] <= demi; r++) { if (prof[r] === null || exclu(r)) { ok = false; break; } v += prof[r]; m++; }
      if (ok && pos[q] >= demi && pos[q] <= cellules - 1 - demi) lisse.push(v / m);
    }
    return lisse;
  };
  const resultat = (lisse, repli) => {
    const tri = [...lisse].sort((u, v) => u - v), pc = f => tri[Math.min(tri.length - 1, Math.floor(f * tri.length))];
    return { rapport: tri[tri.length - 1] / Math.max(1e-3, tri[0]), rapport95: pc(0.95) / Math.max(1e-3, pc(0.05)), px: lisse.length, repli };
  };
  const demi = Math.max(fenetreMin, largeur) / 2;
  const normal = lisser(demi, demi + 0.5);
  if (normal.length >= 12) return resultat(normal, false);
  // repli : les tronçons, suites d'échantillons sans grain ni carrefour (même garde de 0,5 cellule autour d'un carrefour)
  const libre = q => prof[q] !== null && !carrefours.some(j => Math.abs(pos[q] - j) < 0.5);
  let best = null;
  for (let q = 0; q < prof.length;) {
    if (!libre(q)) { q++; continue; }
    let r = q; while (r + 1 < prof.length && libre(r + 1)) r++;
    if (!best || pos[r] - pos[q] > pos[best[1]] - pos[best[0]]) best = [q, r];
    q = r + 1;
  }
  if (!best || pos[best[1]] - pos[best[0]] < 2 * largeur) return { rapport: null, rapport95: null, px: 0, repli: true };
  const [a, b] = best, d = largeur / 2, lisse = [];
  for (let q = a; q <= b; q++) {
    if (pos[q] - pos[a] < d || pos[b] - pos[q] < d) continue;
    let v = 0, m = 0;
    for (let r = a; r <= b; r++) if (Math.abs(pos[r] - pos[q]) <= d) { v += prof[r]; m++; }
    lisse.push(v / m);
  }
  if (lisse.length < 3) return { rapport: null, rapport95: null, px: lisse.length, repli: true };
  return resultat(lisse, true);
}

/** Coefficient de corrélation de Pearson ; null si l'une des deux séries est constante. */
export function pearson(x, y) {
  const n = Math.min(x.length, y.length);
  if (n < 2) return null;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += x[i]; my += y[i]; }
  mx /= n; my /= n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { const a = x[i] - mx, b = y[i] - my; sxy += a * b; sxx += a * a; syy += b * b; }
  if (sxx <= 0 || syy <= 0) return null;
  return sxy / Math.sqrt(sxx * syy);
}

/**
 * Agents par cellule. A, B : les deux textures d'agents (RGBA : position x, y affichée ; état, …), n agents ; un agent mort a un
 * état < −0,5. Sa cellule est celle du point logique que montre sa position (versLogique), en unités de monde (cell par cellule).
 */
export function densiteParCellule(A, B, n, { W, H, cell, versLogique }) {
  const d = new Uint32Array(W * H);
  for (let i = 0; i < n; i++) {
    if (B[4 * i] < -0.5) continue;
    const [lx, ly] = versLogique(A[4 * i], A[4 * i + 1]), x = Math.floor(lx / cell), y = Math.floor(ly / cell);
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    d[y * W + x]++;
  }
  return d;
}
