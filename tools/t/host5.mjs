// acte V, « Lui » : joueur scripté. Il contourne le laborantin, se colle dans son dos, puis le mène à la porte.
export default async (a) => {
  const L = Number(process.env.LEVEL || 20), maxT = Number(process.env.MAXT || 500);
  await a.send('Page.reload'); await a.sleep(3500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
  const st = async () => JSON.parse(await a.eval(`(() => { const G = window.__g, g = G.game, H = g.hosts;
    return JSON.stringify({ mode: G.info().mode, state: g.state, t: Math.round(g.time), n: Math.round(g.species[0].count / 1000), hh: Math.round(H.heartHp),
      ctrl: H.ctrl ? [H.ctrl.kind[0], Math.round(H.ctrl.x), Math.round(H.ctrl.y), Math.round(H.ctrl.hp)] : null, bodies: H.bodies().length, queen: (H.list.find(c => c.kind === 'queen') || {}).hp,
      men: g.men.map(m => [Math.round(m.x), Math.round(m.y), +m.angle.toFixed(2), +(m.inf || 0).toFixed(2), !!m.host, m.spray > 0]) }); })()`));
  let shot = 0, shots = 0;
  for (;;) {
    const s = await st();
    if (s.mode !== 'play') { console.log('fin', JSON.stringify(s)); break; }
    if (s.t > maxT) { console.log('temps écoulé', JSON.stringify(s)); break; }
    const foe = s.men.find(m => !m[4]);
    let cmd;
    if (!s.ctrl) cmd = `window.__g.hostAuto(null)`;
    else if (s.ctrl[0] === 'm' && !foe) cmd = `window.__g.auto(null); window.__g.hostGo(3335, 1020)`;
    else if (foe && foe[0] > 2100 && foe[3] < 0.5 && s.ctrl[0] !== 'm') cmd = `window.__g.auto({ x: ${s.ctrl[1]}, y: ${s.ctrl[2]}, mode: 1, r: 200 }); window.__g.hostGo(1700, 700)`;
    else if (foe) {
      // dans son dos, à 55 de lui ; la matière appelée sur lui
      const bx = foe[0] - Math.cos(foe[2]) * 58, by = foe[1] - Math.sin(foe[2]) * 58;
      cmd = `window.__g.auto({ x: ${foe[0]}, y: ${foe[1]}, mode: 1, r: 200 }); window.__g.hostGo(${s.ctrl[0] === 'm' ? foe[0] : bx}, ${s.ctrl[0] === 'm' ? foe[1] : by})`;
    } else cmd = `window.__g.auto({ x: ${s.ctrl[1]}, y: ${s.ctrl[2]}, mode: 1, r: 200 }); window.__g.hostAuto(null)`;
    await a.eval(cmd + '; 1');
    await a.sleep(250);
    if (Math.floor(s.t / 20) > shot) { shot = Math.floor(s.t / 20); await a.shot('host5-' + shot); console.log(JSON.stringify(s).slice(0, 400)); }
    if (s.men.some(m => m[4]) && shots < 3 && s.t % 4 === 0) { shots++; await a.shot('host5-man-' + shots); }
  }
  await a.eval(`window.__g.auto(null); window.__g.hostAuto(null); 1`);
  await a.shot('host5-fin');
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
