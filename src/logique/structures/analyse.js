// PLASMODE v2 — structures du réseau : analyse du graphe des veines (port de detecter.mjs, § 2).
//   tarjan   : composantes, ponts, points de coupe, nombre de gisements de part et d'autre de chaque coupe (itératif)
//   ossature : le graphe sans les branches pendantes qui ne mènent à aucun gisement, chaînes soudées en liaisons
//   faces    : régions closes par le squelette (remplissage 4-connexe du complément autour des segments sur un cycle)
//   corps    : composantes du corps de l'organisme (deux cellules sont liées si leur arête vit : D > 0)

const EPS = 1e-9, EXT = -1;

export function tarjan(X) {
  const nn = X.nN, ns = X.nS, { adjDeb, adjSeg, adjAutre, disc, low, parSeg, it, pileT, comp, cnt, sepN, sepT, pont, pontBas, nSite, compT, compLen, compVol, compN, compS } = X;
  for (let v = 0; v < nn; v++) { disc[v] = 0; cnt[v] = nSite[v] >= 0 ? 1 : 0; sepN[v] = 0; sepT[v] = 0; }
  for (let s = 0; s < ns; s++) pont[s] = 0;
  let time = 0, nc = 0;
  for (let r = 0; r < nn; r++) {
    if (disc[r]) continue;
    comp[r] = nc; disc[r] = low[r] = ++time; parSeg[r] = -1; it[r] = adjDeb[r]; let sp = 0; pileT[sp++] = r;
    compLen[nc] = 0; compVol[nc] = 0; compN[nc] = 0; compS[nc] = 0;
    while (sp) {
      const v = pileT[sp - 1];
      if (it[v] < adjDeb[v + 1]) {
        const k = it[v]++, s = adjSeg[k], w = adjAutre[k];
        if (s === parSeg[v]) continue;
        if (!disc[w]) { comp[w] = nc; disc[w] = low[w] = ++time; parSeg[w] = s; it[w] = adjDeb[w]; pileT[sp++] = w; }
        else if (disc[w] < low[v]) low[v] = disc[w];
      } else {
        sp--;
        if (sp) {
          const u = pileT[sp - 1]; if (low[v] < low[u]) low[u] = low[v];
          if (low[v] > disc[u]) { pont[parSeg[v]] = 1; pontBas[parSeg[v]] = cnt[v]; }
          if (low[v] >= disc[u]) { if (cnt[v] > 0) sepN[u]++; sepT[u] += cnt[v]; }
          cnt[u] += cnt[v];
        }
      }
    }
    compT[nc] = cnt[r]; nc++;
  }
  X.nComp = nc;
  for (let v = 0; v < nn; v++) { const c = comp[v]; compN[c]++; compVol[c] += X.nVol[v]; }
  for (let s = 0; s < ns; s++) { const c = comp[X.sA[s]]; compS[c]++; compLen[c] += X.sLen[s]; compVol[c] += X.sVol[s]; }
  let best = -1; for (let c = 0; c < nc; c++) if (best < 0 || compT[c] > compT[best] || (compT[c] === compT[best] && compLen[c] > compLen[best])) best = c;
  X.principale = best;
}

// suit la chaîne de segments de l'ossature qui part du nœud v par le segment s
function liaison(X, v, s) {
  const { adjDeb, adjSeg, segHors, bout2, sA, sB, sLen, sDs, sQ, sVol, lienDe, lSegs, pont, pontBas, comp, compT } = X, Lk = X.nL++; let pos = X.lDeb[Lk];
  X.lA[Lk] = v; let cur = v, seg = s, len = 0, res = 0, q = 0, vol = 0;
  for (;;) {
    lienDe[seg] = Lk; lSegs[pos++] = seg; const l = sLen[seg]; len += l; res += l / (sDs[seg] > EPS ? sDs[seg] : EPS); q += l * sQ[seg]; vol += sVol[seg];
    const w = sA[seg] === cur ? sB[seg] : sA[seg];
    if (bout2[w] || w === v) { X.lB[Lk] = w; break; }
    let nx = -1; for (let k = adjDeb[w]; k < adjDeb[w + 1]; k++) { const s2 = adjSeg[k]; if (!segHors[s2] && s2 !== seg) { nx = s2; break; } }
    if (nx < 0 || lienDe[nx] >= 0) { X.lB[Lk] = w; break; }
    cur = w; seg = nx;
  }
  X.lLen[Lk] = len; X.lRes[Lk] = res; X.lQ[Lk] = len > 0 ? q / len : 0; X.lVol[Lk] = vol; X.lPont[Lk] = pont[s]; X.lDeb[Lk + 1] = pos;
  const T = compT[comp[v]], b = pontBas[s]; X.lIsole[Lk] = pont[s] ? (b < T - b ? b : T - b) : 0;
}
export function ossature(X) {
  const nn = X.nN, ns = X.nS, { adjDeb, adjSeg, adjAutre, deg2, horsOss, segHors, bout2, file, nSite, nDeg, sA, lienDe } = X;
  let h = 0, t = 0;
  for (let v = 0; v < nn; v++) { deg2[v] = nDeg[v]; horsOss[v] = 0; if (nSite[v] < 0) { if (deg2[v] === 1) file[t++] = v; else if (deg2[v] === 0) horsOss[v] = 1; } }
  for (let s = 0; s < ns; s++) { segHors[s] = 0; lienDe[s] = -1; }
  while (h < t) {
    const v = file[h++]; horsOss[v] = 1;
    for (let k = adjDeb[v]; k < adjDeb[v + 1]; k++) {
      const s = adjSeg[k]; if (segHors[s]) continue; segHors[s] = 1; const w = adjAutre[k]; if (w === v) continue;
      deg2[w]--; if (nSite[w] < 0) { if (deg2[w] === 1) file[t++] = w; else if (deg2[w] === 0) horsOss[w] = 1; }
    }
  }
  const coeur = X.noeudCoeur;
  for (let v = 0; v < nn; v++) bout2[v] = (!horsOss[v] && (nSite[v] >= 0 || deg2[v] !== 2 || v === coeur)) ? 1 : 0;
  X.nL = 0; X.lDeb[0] = 0;
  for (let v = 0; v < nn; v++) { if (!bout2[v]) continue; for (let k = adjDeb[v]; k < adjDeb[v + 1]; k++) { const s = adjSeg[k]; if (!segHors[s] && lienDe[s] < 0) liaison(X, v, s); } }
  for (let s = 0; s < ns; s++) if (!segHors[s] && lienDe[s] < 0) { bout2[sA[s]] = 1; liaison(X, sA[s], s); }       // cycle pur, sans gisement ni carrefour
}

// Pas diagonaux du fond par une brèche : là où deux cellules du masque en diagonale ne sont pas adjacentes (diagonale
// coupée au coin d'un mur, extraction.js), le fond passe entre elles : ses deux cellules de coin c et c2 (dont au moins un
// mur) sont voisines. La coupe est lue dans les bits posés avant l'amincissement (X.coupe de l'une des deux cellules du
// masque), pas refaite sur le squelette : une diagonale que l'amincissement a pu prendre parce que l'autre cellule de coin
// était dans le masque n'ouvre pas de brèche (le graphe et les faces voient le même squelette). Rend la nouvelle hauteur
// de la pile.
// Après le test du mur (rare), les conditions sont toutes lues, sans court-circuit : une brèche qu'une partie rencontre
// pour la première fois ne désoptimise pas les faces (elle le faisait vers la 500e passe de la scène à obstacle).
function breches(monde, X, c, f, sp) {
  const m = X.m, face = X.face, pile = X.pile, mur = monde.mur, cp = X.coupe, L = X.L, mc = mur[c];
  let c2 = c - L + 1; if ((mc || mur[c2]) && ((m[c2] === 0) & (face[c2] === 0) & (m[c + 1] !== 0) & (m[c - L] !== 0) & ((cp[c - L] & 2) !== 0))) { face[c2] = f; pile[sp++] = c2; }   // NE : diagonale SE de c − L
  c2 = c + L + 1; if ((mc || mur[c2]) && ((m[c2] === 0) & (face[c2] === 0) & (m[c + 1] !== 0) & (m[c + L] !== 0) & ((cp[c + 1] & 4) !== 0))) { face[c2] = f; pile[sp++] = c2; }      // SE : diagonale SO de c + 1
  c2 = c + L - 1; if ((mc || mur[c2]) && ((m[c2] === 0) & (face[c2] === 0) & (m[c - 1] !== 0) & (m[c + L] !== 0) & ((cp[c - 1] & 2) !== 0))) { face[c2] = f; pile[sp++] = c2; }      // SO : diagonale SE de c − 1
  c2 = c - L - 1; if ((mc || mur[c2]) && ((m[c2] === 0) & (face[c2] === 0) & (m[c - 1] !== 0) & (m[c - L] !== 0) & ((cp[c - L] & 4) !== 0))) { face[c2] = f; pile[sp++] = c2; }      // NO : diagonale SO de c − L
  return sp;
}

// Faces : seulement quand le graphe a un cycle, et seulement dans la boîte englobante des segments qui sont sur un cycle
// (les ponts n'enferment rien). Étiquettes entières : 0 non vu, −1 extérieur, 1..maxFaces faces. Le fond est 4-connexe,
// plus les brèches des diagonales coupées au coin d'un mur.
export function faces(monde, X) {
  const ns = X.nS, { sF1, sF2, pont } = X; X.nF = 0; X.debordeFaces = 0;
  for (let s = 0; s < ns; s++) { sF1[s] = 0; sF2[s] = 0; }
  if (ns - X.nN + X.nComp <= 0 || X.nK === 0) return;
  const { face, m, L, pile, segCells, scDeb, scFin, sA, sB, nCell, nSite, siteDeb, siteCells, fAire, fMur, fFood, fCorps, fVide, fSx, fSy, o4 } = X;
  const mur = monde.mur, gis = monde.gisement, proprio = monde.proprio, id = X.id, nIdx = X.nGisIndex, siteGis = X.siteGis, gVivant = X.gVivant, K = monde.K, reserve = monde.reserve;
  // boîte : cellules des segments hors ponts et de leurs nœuds — toutes les cellules d'un nœud fusionné (ses proto-nœuds ;
  // la cellule qui les joignait est entre elles), tout le disque d'un gisement
  let x0 = 1 << 30, x1 = -1, y0 = 1 << 30, y1 = -1; const marque = X.it;
  for (let v = 0; v < X.nN; v++) marque[v] = 0;
  for (let s = 0; s < ns; s++) {
    if (pont[s]) continue;
    for (let c = scDeb[s]; c < scFin[s]; c++) { const q = segCells[c], y = (q / L) | 0, x = q - y * L; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (let b = 0; b < 2; b++) {
      const v = b ? sB[s] : sA[s], g = nSite[v]; marque[v] = 1;
      if (g < 0) { const q = nCell[v], y = (q / L) | 0, x = q - y * L; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      else for (let k = siteDeb[g]; k < siteDeb[g + 1]; k++) { const q = siteCells[k], y = (q / L) | 0, x = q - y * L; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  if (x1 < 0) return;
  for (let a = 0; a < X.nProto; a++) {
    const q = X.pnCell[a]; if (q < 0 || !marque[X.pnId[a]]) continue;
    const y = (q / L) | 0, x = q - y * L; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  // remise à zéro de la boîte ; son pourtour (élargi d'une cellule, toujours dans la maille : la boîte ne touche pas le
  // bord, qui est fait de murs) est l'extérieur, qu'on inonde vers l'intérieur
  for (let y = y0; y <= y1; y++) face.fill(0, y * L + x0, y * L + x1 + 1);
  face.fill(EXT, (y0 - 1) * L + x0 - 1, (y0 - 1) * L + x1 + 2); face.fill(EXT, (y1 + 1) * L + x0 - 1, (y1 + 1) * L + x1 + 2);
  for (let y = y0; y <= y1; y++) { face[y * L + x0 - 1] = EXT; face[y * L + x1 + 1] = EXT; }
  let sp = 0;
  for (let x = x0; x <= x1; x++) { let c = y0 * L + x; if (!m[c] && !face[c]) { face[c] = EXT; pile[sp++] = c; } c = y1 * L + x; if (!m[c] && !face[c]) { face[c] = EXT; pile[sp++] = c; } }
  for (let y = y0; y <= y1; y++) { let c = y * L + x0; if (!m[c] && !face[c]) { face[c] = EXT; pile[sp++] = c; } c = y * L + x1; if (!m[c] && !face[c]) { face[c] = EXT; pile[sp++] = c; } }
  while (sp) {
    const c = pile[--sp]; let r;
    r = c - L; if (!m[r] && !face[r]) { face[r] = EXT; pile[sp++] = r; }
    r = c + L; if (!m[r] && !face[r]) { face[r] = EXT; pile[sp++] = r; }
    r = c - 1; if (!m[r] && !face[r]) { face[r] = EXT; pile[sp++] = r; }
    r = c + 1; if (!m[r] && !face[r]) { face[r] = EXT; pile[sp++] = r; }
    sp = breches(monde, X, c, EXT, sp);
  }
  // faces : régions non extérieures au contact (4-voisinage) d'une cellule d'un segment qui est sur un cycle
  let nF = 0; const MF = X.CF;
  for (let s = 0; s < ns; s++) {
    if (pont[s]) continue;
    for (let k = scDeb[s]; k < scFin[s]; k++) {
      const q = segCells[k];
      for (let d = 0; d < 4; d++) {
        const c0 = q + o4[d]; if (m[c0] || face[c0]) continue;
        if (nF >= MF) { X.debordeFaces++; face[c0] = EXT; continue; }
        const f = ++nF; let aire = 0, nmur = 0, fd = 0, corps = 0, rival = 0, vide = 0, sx = 0, sy = 0; sp = 0; face[c0] = f; pile[sp++] = c0;
        while (sp) {
          const c = pile[--sp]; aire++; sx += c % L; sy += (c / L) | 0;
          if (mur[c]) nmur++; else if (proprio[c] === id) corps++; else if (proprio[c] !== 0) rival++; else vide++;
          // nourriture : une cellule d'un gisement vivant qui garde de la réserve ; lu sans branche (la première face qui
          // enferme un gisement désoptimisait faces : scène de croissance, tic 7 300 ; cahier du jalon 1, § 7.4, tâche 12)
          const g = gis[c], ok = (g > 0 ? 1 : 0) & (g <= nIdx ? 1 : 0), sg = siteGis[ok === 1 ? g : 0], viv = (sg >= 0 ? 1 : 0) & gVivant[sg >= 0 ? sg : 0];
          let garde = 0; for (let qq = 0; qq < K; qq++) garde |= reserve[qq][c] > 0 ? 1 : 0;
          fd += ok & viv & garde;
          let r;
          r = c - L; if (!m[r] && !face[r]) { face[r] = f; pile[sp++] = r; }
          r = c + L; if (!m[r] && !face[r]) { face[r] = f; pile[sp++] = r; }
          r = c - 1; if (!m[r] && !face[r]) { face[r] = f; pile[sp++] = r; }
          r = c + 1; if (!m[r] && !face[r]) { face[r] = f; pile[sp++] = r; }
          sp = breches(monde, X, c, f, sp);
        }
        fAire[f] = aire; fMur[f] = nmur; fFood[f] = fd; fCorps[f] = corps; X.fRival[f] = rival; fVide[f] = vide; fSx[f] = sx / aire; fSy[f] = sy / aire;
      }
    }
  }
  X.nF = nF; if (!nF) return;
  // bord de chaque face : les segments (hors ponts) qui la touchent
  const { fDeb, fSegs, fPos } = X;
  for (let f = 0; f <= nF + 1; f++) fDeb[f] = 0;
  for (let s = 0; s < ns; s++) {
    if (pont[s]) continue; let a = 0, b = 0;
    for (let c = scDeb[s]; c < scFin[s]; c++) { const q = segCells[c]; for (let d = 0; d < 4; d++) { const f = face[q + o4[d]]; if (f > 0 && f !== a && f !== b) { if (!a) a = f; else if (!b) b = f; } } }
    sF1[s] = a; sF2[s] = b; if (a) fDeb[a + 1]++; if (b) fDeb[b + 1]++;
  }
  for (let f = 1; f <= nF + 1; f++) fDeb[f] += fDeb[f - 1];
  for (let f = 0; f <= nF; f++) fPos[f] = fDeb[f];
  for (let s = 0; s < ns; s++) { if (sF1[s]) fSegs[fPos[sF1[s]]++] = s; if (sF2[s]) fSegs[fPos[sF2[s]]++] = s; }
}

// Composantes du corps : deux cellules de l'organisme sont liées si l'arête qui les joint vit (D > 0) ; c'est le
// voisinage 8-connexe du prototype tant que toutes les arêtes entre cellules voisines d'un organisme vivent, et cela
// reste juste si le corps ferme certaines arêtes (diagonales au coin d'un mur). Refait à chaque passe. Puis les
// composantes qui portent un cœur (un élément de coeurs[] : cœur de départ, cœur provisoire ; les relais, quand il y en
// aura) : celles qui n'en portent aucun sont les Fragments (tissus.js ; cahier du jalon 1, § 7.4, tâche 11).
export function corps(monde, X) {
  const { cellules, cLab, pile, cTaille, cSx, cSy, vDecal, aDecal } = X, n = X.nCellules, D = monde.D, L = X.L, proprio = monde.proprio, id = X.id;
  for (let a = 0; a < n; a++) cLab[cellules[a]] = -1;
  let nc = 0, best = -1, masse = 0; const m = monde.m;
  for (let a = 0; a < n; a++) masse += m[cellules[a]];
  for (let a = 0; a < n; a++) {
    const i0 = cellules[a]; if (cLab[i0] >= 0) continue;
    const c = nc++; let sp = 0, taille = 0, sx = 0, sy = 0; cLab[i0] = c; pile[sp++] = i0;
    while (sp) {
      const i = pile[--sp]; taille++; sx += i % L; sy += (i / L) | 0;
      const e = 4 * i;
      for (let d = 0; d < 8; d++) { if (!(D[e + aDecal[d]] > 0)) continue; const j = i + vDecal[d]; if (cLab[j] === -1 && proprio[j] === id) { cLab[j] = c; pile[sp++] = j; } }
    }
    cTaille[c] = taille; cSx[c] = sx / taille; cSy[c] = sy / taille; if (best < 0 || taille > cTaille[best]) best = c;
  }
  X.nCompCorps = nc; X.corpsPrincipal = best; X.biomasse = masse; X.biomasseVive = masse > 0 ? 1 : 0;   // (entier lu par isthmes : décision 60)
  const cC = X.cCoeur, org = monde.organismes[id], coeurs = org && org.etat ? org.etat.coeurs : null, N = monde.N;
  for (let c = 0; c < nc; c++) cC[c] = 0;
  let avec = 0;
  if (coeurs) for (let h = 0; h < coeurs.length; h++) {
    const c = coeurs[h].cellule; if (!(c >= 0 && c < N) || proprio[c] !== id) continue;
    const k = cLab[c]; avec += cC[k] === 0 ? 1 : 0; cC[k] = 1;
  }
  X.nCompCoeur = avec;
}
