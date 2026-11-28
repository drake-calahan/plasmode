export default async (a) => {
  await a.sleep(9000);
  const info = await a.eval(`JSON.stringify({w:innerWidth,h:innerHeight,dpr:devicePixelRatio,cw:document.getElementById('c').width, ch:document.getElementById('c').height, info:window.__g.info(), gpu:(()=>{const gl=window.__g.gl;const e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e.UNMASKED_RENDERER_WEBGL)})(), N:window.__g.sim.N, R:window.__g.sim.R})`);
  await a.shot('real-title');
  return info;
};
