// Diagnostic de la peau (réglages) : la piste des tisserands telle quelle. Partie de référence (joueur scripté) jusqu'à t, puis,
// pour chaque jeu de réglages : population réelle (lecture des agents), statistiques de la piste dans le lit, une image de la piste
// brute autour d'un lieu et la vue composée au même endroit.
//   node tools/conteneur.mjs tools/banc/peau-diag.mjs --page v2.html --requete "mute&touch&dpr=2.6&t=300" --largeur 839 --hauteur 802
//   options de la requête : t (s, défaut 300), pose (s, défaut 3), lieu (tronc, cordon, front, grain ; défaut tronc), zoom (défaut 4),
//   nom (préfixe, défaut diag), essais (jeux de réglages séparés par « ; », chacun en clé=valeur séparées par des virgules ;
//   clé pointée pour un réglage imbriqué : tisse.capteur=5)
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const t = Number(q.get('t') || 300), pose = Number(q.get('pose') || 3), nom = q.get('nom') || 'diag', lieu = q.get('lieu') || 'tronc', zoom = Number(q.get('zoom') || 4);
  const essais = (q.get('essais') || '').split(';');
  const lire = s => { const o = {}; for (const kv of s.split(',').filter(x => x.includes('='))) { const [k, v] = kv.split('='), [a1, b1] = k.split('.'); if (b1) (o[a1] = o[a1] || {})[b1] = Number(v); else o[a1] = Number(v); } return o; };
  const out = [];
  for (let e = 0; e < essais.length; e++) {
    await ev('__v2.recommencer(true)');
    await ev('__v2.defaut()');
    const reg = lire(essais[e]);
    if (Object.keys(reg).length) await ev(`__v2.regler(${JSON.stringify(reg)})`);
    await aller(t, pose);
    const r = { essai: essais[e], compte: await ev('__v2.compter()') };
    const i = await ev('__v2.info()'); r.actives = i.actives; r.estimes = i.estimes;
    r.piste = await ev(`(() => { const s = __v2.sim, gl = __v2.gl, px = new Float32Array(s.TW * s.TH * 4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, s.TW, s.TH, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      let n = 0, sr = 0, max = 0; const hist = new Array(12).fill(0);
      for (let i = 0; i < s.TW * s.TH; i++) { const r = px[4 * i], g = px[4 * i + 1]; if (g > 0.5) { n++; sr += r; max = Math.max(max, r); hist[Math.min(11, Math.floor(r / 0.25))]++; } }
      return { texelsDansLit: n, moyenne: +(sr / n).toFixed(3), max: +max.toFixed(2), histogramme: hist.map(v => +(v / n).toFixed(3)) }; })()`);
    await ev(`(async () => { const s = __v2.sim, gl = __v2.gl, r = __v2.reperes()['${lieu}'], f = s.finesse, n = 160;
      const x0 = Math.max(0, Math.min(s.TW - n, Math.round(r[0] * f - n / 2))), y0 = Math.max(0, Math.min(s.TH - n, Math.round(r[1] * f - n / 2)));
      const px = new Float32Array(n * n * 4);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(x0, y0, n, n, gl.RGBA, gl.FLOAT, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
      const lignes = []; for (let y = 0; y < n; y++) { const l = []; for (let x = 0; x < n; x++) { const o = 4 * (y * n + x); l.push([px[o] / 3, px[o] / 3, px[o] / 3 + 0.25 * px[o + 1]]); } lignes.push(l); }
      await __v2.deposer('${nom}${e}-piste-${lieu}-${t}', lignes, 4); })()`);
    await ev(`__v2.vue(...__v2.reperes()['${lieu}'].slice(0, 2), ${zoom})`);
    await ev(`__v2.capture("${nom}${e}-vue-${lieu}-${t}")`);
    await ev('__v2.vue()');
    if (q.has('boite')) await ev(`__v2.capture("${nom}${e}-boite-${t}")`);
    out.push(r);
  }
  return { essais: out, erreurs: await erreurs() };
};
