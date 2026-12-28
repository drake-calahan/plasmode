// Piste C : kymographe le long du plus gros tronc (C8). La luminance de la matière seule le long du chemin du tronc (en pixels de
// l'écran, moyennée en travers sur ±0,4 cellule), une ligne toutes les 1/15 s pendant deux battements (12 s) ; image : temps vers le bas.
// La pente des traînées dit dans quel sens la matière avance ; on la compare au sens du flux net sur le chemin (pilote : qNet).
//   node tools/conteneur.mjs tools/banc/pisteC-kymo.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300" --largeur 839 --hauteur 802
// Captures : shots/pisteC-kymo-<t>.jpg (×2 en hauteur), -mobile.jpg (la part qui bouge : moyenne temporelle de chaque colonne
// retirée), et shots/pisteC-kymo-<t>-tronc.jpg (le tronc ; le chemin va du début vers la fin rendus dans le résultat)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), lignes = Number(q.get('lignes') || 180), pas = Number(q.get('pas') || 4);
  await ev('__v2.recommencer(true)');
  await aller(t, 4);
  const p0 = await ev('__v2.profilTronc(-1)');
  const cel = JSON.stringify(p0.cellules);
  const rows = [], flux = [];
  for (let k = 0; k < lignes; k++) {
    const p = await ev(`__v2.profilTronc(0, ${cel})`);
    rows.push(p.prof); flux.push(p.flux);
    await ev(`__v2.avancer(${pas} / 60)`);
  }
  const L = Math.min(...rows.map(r => r.length));
  const R = rows.map(r => r.slice(0, L));
  // traînées : décalage (pixels) qui accorde le mieux la ligne k à la ligne k + 3 (0,2 s), sur le profil débarrassé de sa moyenne locale
  // la part immobile (moyenne de chaque colonne dans le temps : parois, trous qui ne bougent pas) est retirée d'abord
  const moy = Array.from({ length: L }, (_, i) => R.reduce((u, r) => u + r[i], 0) / R.length);
  const hp = r => r.map((v, i) => { let s = 0, n = 0; for (let j = i - 12; j <= i + 12; j++) if (j >= 0 && j < r.length) { s += r[j] - moy[j]; n++; } return v - moy[i] - s / n; });
  const H = R.map(hp), d = 3, hist = {}, cumul = new Float64Array(33);
  let somme = 0, poids = 0;
  for (let k = 0; k + d < H.length; k++) {
    let best = 0, bv = -1e9;
    for (let s = -16; s <= 16; s++) { let c = 0; for (let i = 18; i < L - 18; i++) c += H[k][i] * H[k + d][i + s]; cumul[s + 16] += c; if (c > bv) { bv = c; best = s; } }
    hist[best] = (hist[best] || 0) + 1;
    if (bv > 0) { somme += best * bv; poids += bv; }
  }
  // corrélation cumulée selon le décalage : part de la corrélation positive portée par les décalages vers l'aval (s ≥ 2) rapportée à
  // celle des décalages vers l'amont (s ≤ −2) ; au-dessus de 1, les traînées descendent vers la fin du chemin
  let av = 0, am = 0; for (let s = 2; s <= 16; s++) { av += Math.max(0, cumul[s + 16]); am += Math.max(0, cumul[16 - s]); }
  const pente = somme / Math.max(1e-9, poids);                          // pixels par 0,2 s, positif : vers la fin du chemin
  const fluxMoyen = flux.reduce((u, v) => u + v, 0) / flux.length;
  // l'image : luminance (0..1) renforcée, deux pixels par ligne
  const mx = Math.max(...R.flat());
  await ev(`__v2.deposer("pisteC-kymo-${t}", ${JSON.stringify(R.map(r => r.map(v => +(Math.min(1, v / mx * 1.2)).toFixed(3))))}, 2)`);
  // la part qui bouge seule (moyenne temporelle retirée), en gris autour de 0,5
  const mh = Math.max(...H.flat().map(Math.abs));
  await ev(`__v2.deposer("pisteC-kymo-${t}-mobile", ${JSON.stringify(H.map(r => r.map(v => +(0.5 + 0.5 * v / mh).toFixed(3))))}, 2)`);
  // le tronc, cadré
  const deb = await ev(`__v2.reel((${p0.cellules[0]} % __v2.monde.W + 0.5) * 8, (Math.floor(${p0.cellules[0]} / __v2.monde.W) + 0.5) * 8)`);
  const fin = await ev(`__v2.reel((${p0.cellules[p0.cellules.length - 1]} % __v2.monde.W + 0.5) * 8, (Math.floor(${p0.cellules[p0.cellules.length - 1]} / __v2.monde.W) + 0.5) * 8)`);
  await ev(`__v2.vue(${(deb[0] + fin[0]) / 2}, ${(deb[1] + fin[1]) / 2}, 2.2)`); await ev(`__v2.capture("pisteC-kymo-${t}-tronc")`); await ev('__v2.vue()');
  return { t, D: p0.D, cellules: p0.cellules.length, pixels: L, lignes, dt: pas / 60, debut: deb, fin, fluxMoyen: +fluxMoyen.toFixed(3), pente: +pente.toFixed(3),
    vitesse: +(pente / (d * pas / 60)).toFixed(1), histogramme: hist, aval: +(av / Math.max(1e-9, am)).toFixed(2),
    correlation: Array.from(cumul, v => +(v / Math.max(1e-9, Math.max(...cumul))).toFixed(3)),
    accord: Math.sign(pente) === Math.sign(fluxMoyen) && (av > am) === (fluxMoyen > 0), erreurs: await erreurs() };
};
