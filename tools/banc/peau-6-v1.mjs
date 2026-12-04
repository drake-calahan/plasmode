// Référence v1 pour la comparaison de coût : le pas de simulation et l'image de la v1, mesurés comme ceux de la peau
// (tools/banc/peau-6-profils.mjs : boucle serrée, puis lecture d'un texel pour attendre la fin de la carte graphique).
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-6-v1.mjs -Requete "mute&aw=2048&ah=1024&r=1.5"
//   téléphone  : … -Requete "mute&touch&aw=512&ah=512&r=0.75" -Largeur 839 -Hauteur 802
//   une scène chargée : &niveau=7&duree=40 (deux rivales : trois organismes en vie, mesurés après 40 s de jeu)
// Le coût d'un pas de la v1 dépend du nombre d'agents en vie (info.vivants : la matière × agentScale).
export default async (a) => {
  await a.sleep(1500);
  if (!(await a.eval('!!window.__g'))) return { erreurs: await a.eval('(window.__errs || []).join(" | ")') };
  const q = new URLSearchParams(await a.eval('location.search')), niveau = Number(q.get('niveau') || 0), duree = Number(q.get('duree') || 10);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${niveau}); window.__g.skipIntro(); 1`);
  await a.eval(`window.__g.advance(${duree}).then(() => 1)`);
  const r = await a.eval(`new Promise(res => {
    const g = window.__g, sim = g.sim, ren = g.ren, gl = g.gl, f4 = new Float32Array(4), u4 = new Uint8Array(4);
    let P = null, D = null;
    const step = sim.step.bind(sim), draw = ren.draw.bind(ren);
    sim.step = p => { P = p; step(p); }; ren.draw = (...args) => { D = args; draw(...args); };
    const finir = () => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sim.trail.a.f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, f4); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); };
    const attendre = () => {
      if (!P || !D) return setTimeout(attendre, 20);
      sim.step = step; ren.draw = draw;
      finir(); let t0 = performance.now();
      for (let i = 0; i < 120; i++) step(P);
      finir(); const msPas = (performance.now() - t0) / 120;
      t0 = performance.now();
      for (let i = 0; i < 120; i++) draw(...D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, u4);
      const msImage = (performance.now() - t0) / 120;
      res(JSON.stringify({ msPas: +msPas.toFixed(3), msImage: +msImage.toFixed(3), agents: sim.N, piste: [sim.TW, sim.TH], toile: [ren.w, ren.h], info: g.info() }));
    };
    attendre();
  })`);
  const out = JSON.parse(r);
  out.niveau = niveau; out.duree = duree;
  out.vivants = Math.round(out.info.sp.reduce((t, e) => t + e.n, 0) * out.agents / 1048576);
  out.erreurs = await a.eval('window.__errs.join(" | ")');
  return out;
};
