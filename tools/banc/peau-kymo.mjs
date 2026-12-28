// Peau : le sens du flux se voit (C8). Kymographe le long d'un tronc, à la définition de l'écran : la luminance de la matière
// seule en chaque pixel du chemin du tronc (moyennée en travers sur ±0,4 cellule), une rangée à chaque pas de peau (1/60 s : ce
// que voit l'œil) pendant deux battements (12 s). Ce qui bouge : chaque rangée moins la moyenne de sa colonne sur l'enregistrement,
// puis un passe-haut le long du chemin ; pour chaque paire de rangées distantes de 0,05 s, le décalage le plus corrélé (−16 à 16
// pixels). Une rangée tous les 4 pas (15 par seconde) ne suffit pas : les traînées des tisserands, à 5 pixels environ l'une de
// l'autre, avancent de 4 pixels d'une rangée à la suivante et se replient en un recul apparent (l'effet de roue de chariot) que
// l'œil, à 60 images par seconde, ne voit pas (à 300 s : 54 % des paires dans le sens du flux au lieu de 100 %).
// Le flux de référence vient de la logique seule : le débit signé (Q, sens donné par phi) le long du chemin, relu à chaque tic.
// Chiffres : vitesse apparente (unités de monde par seconde, positive vers la fin du chemin), part des paires dont le décalage a le
// signe du flux, rapport des corrélations vers l'aval et vers l'amont. Verdict « accord » : même signe que le flux, vitesse d'au
// moins 2 unités/s, au moins 60 % des paires dans le bon sens et un rapport aval/amont d'au moins 1,3 (une pente nulle échoue).
//   node tools/conteneur.mjs tools/banc/peau-kymo.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300" --largeur 839 --hauteur 802
//   options : t (s, défaut 300), lignes (défaut 720), pas (pas de peau entre deux rangées, défaut 1), nom (défaut peau-kymo),
//   ecart (rangées entre les deux d'une paire, défaut 3), temps (passe-haut dans le temps sur ±N rangées, défaut 0 : aucun),
//   lisse (passe-bande le long du chemin, ±N pixels moins ±4N, au lieu du passe-haut ±12 : l'onde du pouls plutôt que la
//   dentelle ; défaut 0), rang (−1, défaut : le plus long des cinq plus gros troncs ; 0 : le plus gros), zoom (le tronc cadré
//   en son milieu, Z fois plus près ; défaut 0 : la vue entière), regler (réglages du pilote, clé=valeur séparées par des virgules :
//   &regler=derive=0,biaisFlux=1)
// Captures : shots/<nom>-<profil>-<t>.jpg (kymographe, temps vers le bas ; à gauche brut, à droite ce qui bouge),
// shots/<nom>-<profil>-<t>-tronc.jpg (le tronc cadré)
import { outils } from './peau-outils.mjs';
import { lireSerie } from './peau-serie.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), lignes = Number(q.get('lignes') || 720), pas = Number(q.get('pas') || 1), nom = q.get('nom') || 'peau-kymo';
  const d = Number(q.get('ecart') || 3), reg = lireSerie('r~' + (q.get('regler') || ''))[0].reglages;   // clés pointées : onde.eclat=3
  await ev('__v2.recommencer(true)');
  if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
  await aller(t, 4);
  const info = await ev('__v2.info()');
  const rang = Number(q.get('rang') || -1);                                  // −1 : le plus long des cinq plus gros troncs ; 0 : le plus gros
  const p0 = await ev(`__v2.profilTronc(${rang})`);
  const cel = JSON.stringify(p0.cellules);
  // le débit signé de la logique le long du chemin (de la cellule k vers la cellule k + 1)
  await ev(`(window.__debit = () => { const M = __v2.monde, W = M.W, c = ${cel}, DX = [1, 0, 1, -1], DY = [0, 1, 1, 1]; let s = 0;
    for (let k = 0; k + 1 < c.length; k++) { const a = c[k], b = c[k + 1];
      for (let e = 0; e < 4; e++) { if (b === a + DX[e] + W * DY[e]) s += M.Q[4 * a + e] * (M.phi[a] >= M.phi[b] ? 1 : -1); else if (a === b + DX[e] + W * DY[e]) s -= M.Q[4 * b + e] * (M.phi[b] >= M.phi[a] ? 1 : -1); } }
    return s; }, 1)`);
  const deb = await ev(`__v2.reel((${p0.cellules[0]} % __v2.monde.W + 0.5) * 8, (Math.floor(${p0.cellules[0]} / __v2.monde.W) + 0.5) * 8)`);
  const fin = await ev(`__v2.reel((${p0.cellules[p0.cellules.length - 1]} % __v2.monde.W + 0.5) * 8, (Math.floor(${p0.cellules[p0.cellules.length - 1]} / __v2.monde.W) + 0.5) * 8)`);
  // &zoom=Z : le tronc cadré en son milieu, Z fois plus près (à la même définition d'écran) ; défaut 0 : la vue entière
  const zk = Number(q.get('zoom') || 0);
  if (zk > 0) await ev(`__v2.vue(${(deb[0] + fin[0]) / 2}, ${(deb[1] + fin[1]) / 2}, ${zk})`);
  const rows = [];
  let flux = 0, tic = await ev('__v2.monde.tick');
  for (let k = 0; k < lignes; k++) {
    const p = await ev(`__v2.profilTronc(0, ${cel})`);
    rows.push(p.prof);
    for (let s = 0; s < pas; s++) { await ev('__v2.avancer(1 / 60)'); const tk = await ev('__v2.monde.tick'); if (tk !== tic) { flux += await ev('window.__debit()'); tic = tk; } }
  }
  const L = Math.min(...rows.map(r => r.length)), R = rows.map(r => r.slice(0, L));
  // le pouls dans l'éclat : la luminance moyenne du chemin, rangée par rangée, lissée sur ±15 rangées (un quart de seconde)
  const mr = R.map(r => r.reduce((u, v) => u + v, 0) / L), ml = mr.map((_, k) => { let s = 0, n = 0; for (let j = k - 15; j <= k + 15; j++) if (j >= 0 && j < mr.length) { s += mr[j]; n++; } return s / n; });
  const eclat = { min: +Math.min(...ml).toFixed(4), max: +Math.max(...ml).toFixed(4), parSeconde: ml.filter((_, k) => k % 60 === 0).map(v => +v.toFixed(4)) };
  // ce qui bouge : chaque rangée moins la moyenne de sa colonne, sur tout l'enregistrement (défaut) ou, avec &temps=N, sur les
  // ±N rangées voisines (un passe-haut dans le temps : la dentelle, qui ne change qu'en quelques secondes, s'efface, et ce qui
  // court le long du tronc reste) ; puis un passe-haut le long du chemin (±12 pixels)
  const nT = Number(q.get('temps') || 0);
  const moyG = Array.from({ length: L }, (_, i) => R.reduce((u, r) => u + r[i], 0) / R.length);
  const moyK = k => { if (!nT) return moyG; const a = Math.max(0, k - nT), b = Math.min(R.length - 1, k + nT); return Array.from({ length: L }, (_, i) => { let s = 0; for (let j = a; j <= b; j++) s += R[j][i]; return s / (b - a + 1); }); };
  // avec &lisse=N, un passe-bande au lieu du passe-haut : moyenne sur ±N pixels moins moyenne sur ±4N (le détail fin de la
  // dentelle s'efface, ce qui bouge en grand reste : l'onde du pouls, longue de 40 unités, soit 68 pixels au téléphone)
  const nL = Number(q.get('lisse') || 0);
  const boite = (u, m) => u.map((_, i) => { let s = 0, n = 0; for (let j = i - m; j <= i + m; j++) if (j >= 0 && j < u.length) { s += u[j]; n++; } return s / n; });
  const hp = (r, k) => { const moy = moyK(k), e = r.map((v, i) => v - moy[i]);
    if (!nL) { const b = boite(e, 12); return e.map((v, i) => v - b[i]); }
    const a = boite(e, nL), b = boite(e, 4 * nL); return a.map((v, i) => v - b[i]); };
  const H = R.map(hp), cumul = new Float64Array(33), hist = {};
  let somme = 0, poids = 0, bons = 0, mauvais = 0;
  const sf = Math.sign(flux);
  for (let k = 0; k + d < H.length; k++) {
    let best = 0, bv = -1e9;
    for (let s = -16; s <= 16; s++) { let c = 0; for (let i = 18; i < L - 18; i++) c += H[k][i] * H[k + d][i + s]; cumul[s + 16] += c; if (c > bv) { bv = c; best = s; } }
    hist[best] = (hist[best] || 0) + 1;
    if (bv > 0) { somme += best * bv; poids += bv; if (best !== 0) { if (Math.sign(best) === sf) bons++; else mauvais++; } }
  }
  let av = 0, am = 0; for (let s = 2; s <= 16; s++) { av += Math.max(0, cumul[s + 16]); am += Math.max(0, cumul[16 - s]); }
  const pente = somme / Math.max(1e-9, poids);                               // pixels par paire (d × pas / 60 s), positif : vers la fin du chemin
  const z = await ev('__v2.ren.view[2]');                                    // pixels par unité de monde
  const vitesse = pente / z / (d * pas / 60);
  const part = bons / Math.max(1, bons + mauvais), rapport = sf >= 0 ? av / Math.max(1e-9, am) : am / Math.max(1e-9, av);
  let mx = 0, mh = 1e-9; for (const r of R) for (const v of r) mx = Math.max(mx, v); for (const r of H) for (const v of r) mh = Math.max(mh, Math.abs(v));
  const img = R.map((r, k) => [...r.map(v => { const g = Math.min(1, v / mx * 1.2); return [g, g * 0.85, g * 0.5]; }), ...Array(6).fill([0, 0, 0]), ...H[k].map(v => { const g = 0.5 + 0.5 * Math.max(-1, Math.min(1, 2 * v / mh)); return [g, g, g]; })]);
  await ev(`__v2.deposer("${nom}-${info.profil}-${t}", ${JSON.stringify(img.map(r => r.map(c => c.map(v => +v.toFixed(3)))))}, 2)`);
  await ev(`__v2.vue(${(deb[0] + fin[0]) / 2}, ${(deb[1] + fin[1]) / 2}, 2.2)`); await ev(`__v2.capture("${nom}-${info.profil}-${t}-tronc")`); await ev('__v2.vue()');
  const accord = Math.sign(vitesse) === sf && sf !== 0 && Math.abs(vitesse) >= 2 && part >= 0.6 && rapport >= 1.3;
  return { t, profil: info.profil, agents: info.agents, D: p0.D, cellules: p0.cellules.length, pixels: L, lignes, dt: +(pas / 60).toFixed(4), duree: +(lignes * pas / 60).toFixed(1),
    debut: deb.map(v => +v.toFixed(1)), fin: fin.map(v => +v.toFixed(1)), fluxLogique: +flux.toFixed(2), signeFlux: sf,
    ecartPaire: +(d * pas / 60).toFixed(4), temps: nT, lisse: nL, rang, zoom: zk, pixelsParUnite: +z.toFixed(3), eclat, regler: reg, pente: +pente.toFixed(3), vitesse: +vitesse.toFixed(2), partDansLeSens: +part.toFixed(3), paires: bons + mauvais, rapportAvalAmont: +rapport.toFixed(2), histogramme: hist, accord, erreurs: await erreurs() };
};
