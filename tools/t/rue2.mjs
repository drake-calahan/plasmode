// épilogue, « La rue » : joueur scripté. Il rattrape les passants, contourne les agents ou les prend à plusieurs, puis descend au métro.
export default async (a) => {
  const maxT = Number(process.env.MAXT || 420);
  await a.send('Page.reload'); await a.sleep(3500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(20); window.__g.skipIntro(); 1`);
  const st = async () => JSON.parse(await a.eval(`(() => { const G = window.__g, g = G.game, H = g.hosts;
    return JSON.stringify({ mode: G.info().mode, state: g.state, t: Math.round(g.time), n: Math.round(g.species[0].count / 1000), hh: Math.round(H.heartHp),
      ctrl: H.ctrl ? [H.ctrl.kind, Math.round(H.ctrl.x), Math.round(H.ctrl.y), Math.round(H.ctrl.hp)] : null, bodies: H.bodies().length,
      per: H.wild('person').map(c => [Math.round(c.x), Math.round(c.y), +c.inf.toFixed(2)]), ag: H.wild('agent').map(c => [Math.round(c.x), Math.round(c.y), +c.a.toFixed(2), +c.inf.toFixed(2), c.spray > 0]) }); })()`));
  let shot = 0;
  for (;;) {
    const s = await st();
    if (s.mode !== 'play') { console.log('fin', JSON.stringify(s)); break; }
    if (s.t > maxT) { console.log('temps écoulé', JSON.stringify(s)); break; }
    let cmd = `window.__g.hostAuto(null)`;
    if (s.ctrl) {
      const [, x, y] = s.ctrl, D = c => Math.hypot(c[0] - x, c[1] - y);
      const ag = s.ag.slice().sort((p, q) => D(p) - D(q))[0];
      const safe = s.per.filter(c => !s.ag.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < 480)).sort((p, q) => D(p) - D(q))[0];
      if (ag && D(ag) < 520 && s.bodies >= 4) cmd = `window.__g.hostGo(${ag[0] - Math.cos(ag[2]) * 55}, ${ag[1] - Math.sin(ag[2]) * 55})`;          // à plusieurs : dans son dos
      else if (ag && D(ag) < 450) cmd = `window.__g.hostAuto([${x - ag[0]}, ${y - ag[1]}])`;                                                    // seul : on s'écarte
      else if (s.bodies < 16 && safe) cmd = `window.__g.hostGo(${safe[0]}, ${safe[1]})`;
      else if (s.bodies >= 16) cmd = `window.__g.hostGo(3250, 720)`;
      cmd = `window.__g.auto({ x: ${x}, y: ${y}, mode: 1, r: 170 }); ` + cmd;
    }
    await a.eval(cmd + '; 1');
    await a.sleep(250);
    if (Math.floor(s.t / 20) > shot) { shot = Math.floor(s.t / 20); await a.shot('rue2-' + shot); console.log(JSON.stringify(s).slice(0, 330)); }
  }
  await a.eval(`window.__g.auto(null); window.__g.hostAuto(null); 1`);
  await a.shot('rue2-fin');
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
