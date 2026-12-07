// C12 sur la carte graphique : la carte et le pilote placent la maille au même endroit. Le champ (une passe par tic) est calculé
// par la carte au point logique logique(q) de chaque texel affiché q ; le pilote dit où s'affiche le centre de chaque cellule
// (peau.versEcran). On lit le masque du champ (cible 0, canal R : là où les agents ont le droit d'être) au point que donne le
// pilote (passe 4 : le champ remplace le lit, dont le canal G disait l'intérieur du corps) :
//   - au centre affiché de chaque cellule vivante, il doit valoir 1 (> 0,9) ;
//   - au centre affiché de chaque cellule morte à plus de deux cellules de toute cellule vivante, 0 (< 0,05).
// Témoin : les mêmes lectures sans les ondes (le centre logique pris pour le point affiché) doivent échouer souvent, sinon le
// test ne prouverait rien.
//   node tools/conteneur.mjs tools/banc/peau-ondes.mjs --page v2.html --requete "mute&touch&dpr=2.6" --largeur 839 --hauteur 802
//   option : instants (défaut 300,577)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const instants = (q.get('instants') || '300,577').split(',').map(Number);
  await ev('__v2.recommencer(true)');
  const out = {};
  for (const t of instants) {
    await aller(t, 2);
    out[t] = { etat: await resume(), ...(await ev(`(() => {
      const s = __v2.sim, gl = __v2.gl, P = __v2.peau, M = __v2.monde, W = M.W, H = M.H, LW = s.LW, LH = s.LH, c = 8;
      const px = new Float32Array(LW * LH * 4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.champ.f); gl.readBuffer(gl.COLOR_ATTACHMENT0);
      gl.readPixels(0, 0, LW, LH, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      const at = (X, Y) => { const x = Math.floor(X / s.MW * LW), y = Math.floor(Y / s.MH * LH); return x < 0 || y < 0 || x >= LW || y >= LH ? 0 : px[4 * (y * LW + x)]; };
      const loin = i => { const x = i % W, y = (i - x) / W; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W && v < H && M.alive[v * W + u]) return false; } return true; };
      const r = { vivantes: 0, vivantesOk: 0, mortes: 0, mortesOk: 0, temoinVivantesOk: 0, temoinMortesOk: 0, ecartMoyen: 0, ecartMax: 0 };
      for (let i = 0; i < W * H; i++) {
        const cx = (i % W + 0.5) * c, cy = (Math.floor(i / W) + 0.5) * c, [X, Y] = P.versEcran(cx, cy);
        if (M.alive[i]) {
          r.vivantes++; if (at(X, Y) > 0.9) r.vivantesOk++; if (at(cx, cy) > 0.9) r.temoinVivantesOk++;
          const e = Math.hypot(X - cx, Y - cy) / c; r.ecartMoyen += e; r.ecartMax = Math.max(r.ecartMax, e);
        } else if (loin(i)) { r.mortes++; if (at(X, Y) < 0.05) r.mortesOk++; if (at(cx, cy) < 0.05) r.temoinMortesOk++; }
      }
      r.ecartMoyen = +(r.ecartMoyen / Math.max(1, r.vivantes)).toFixed(3); r.ecartMax = +r.ecartMax.toFixed(3);
      r.partVivantes = +(r.vivantesOk / Math.max(1, r.vivantes)).toFixed(4); r.partMortes = +(r.mortesOk / Math.max(1, r.mortes)).toFixed(4);
      r.temoinVivantes = +(r.temoinVivantesOk / Math.max(1, r.vivantes)).toFixed(4); r.temoinMortes = +(r.temoinMortesOk / Math.max(1, r.mortes)).toFixed(4);
      return r; })()`)) };
  }
  out.erreurs = await erreurs();
  return out;
};
