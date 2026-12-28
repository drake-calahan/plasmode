// Captures du lot I4 (J3-93, première passe) : chaque scène de tools/banc/i4-ecran.mjs, capturée dans Chromium sans tête.
//   node tools/conteneur.mjs tools/banc/i4-captures.mjs --page tools/banc/i4-ecran.html --largeur 823 --hauteur 707
// Les images vont dans shots/i4-<scène>-<L>x<H>.jpg ; la sortie donne, par scène, la feuille ouverte et le plus petit
// corps de texte vu (px), pour la règle de 14 px (décision 125 e).
export default async function (api) {
  const taille = await api.eval('[innerWidth, innerHeight]');
  for (let k = 0; k < 100 && !(await api.eval('!!window.__i4')); k++) await api.sleep(200);
  const scenes = await api.eval('window.__i4.scenes'), sortie = [];
  for (const s of scenes) {
    const r = await api.eval(`window.__i4.scene(${JSON.stringify(s)})`);
    await api.sleep(150);
    const nom = await api.shot(`i4-${s}-${taille[0]}x${taille[1]}`);
    const min = r.textes.reduce((m, x) => Math.min(m, x.px), Infinity);
    sortie.push({ scene: s, image: nom, feuille: r.feuille, pxMin: min, textes: r.textes.map(x => x.texte).slice(0, 40) });
  }
  return sortie;
}
