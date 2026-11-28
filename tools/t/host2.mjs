// acte V : piège, contamination, marche. Appel maintenu sur la piste, puis on pilote l'hôte vers la droite.
export default async (a) => {
  const L = Number(process.env.LEVEL || 17);
  await a.send('Page.reload'); await a.sleep(3500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
  const st = () => a.eval(`(() => { const g = window.__g.game, H = g.hosts; return JSON.stringify({ t: Math.round(g.time), n: Math.round(g.species[0].count / 1000), ctrl: H.ctrl ? [H.ctrl.kind, Math.round(H.ctrl.x), Math.round(H.ctrl.y), Math.round(H.ctrl.hp)] : null, bodies: H.bodies().length,
    crit: H.list.filter(c => c.state === 'wild').map(c => [c.kind[0], Math.round(c.x), Math.round(c.y), +c.dens.toFixed(1), +c.inf.toFixed(2)]) }); })()`);
  await a.eval(`window.__g.auto({ x: 900, y: 610, mode: 1, r: 260 }); 1`);
  let got = false;
  for (let k = 0; k < 30 && !got; k++) {
    await a.eval(`window.__g.advance(3)`);
    const s = JSON.parse(await st()); console.log(JSON.stringify(s));
    // on suit l'ouvrière la plus proche de la matière
    const near = s.crit.filter(c => c[0] === 'a' && c[1] < 1500).sort((p, q) => p[1] - q[1])[0];
    if (near && near[3] > 3) await a.eval(`window.__g.auto({ x: ${near[1]}, y: ${near[2]}, mode: 1, r: 220 }); 1`); else await a.eval(`window.__g.auto({ x: 900, y: 610, mode: 1, r: 260 }); 1`);
    got = !!s.ctrl;
  }
  await a.sleep(400); await a.shot('host2-a');
  if (got) {
    await a.eval(`window.__g.auto(null); window.__g.hostGo(1960, 640); 1`);
    await a.sleep(2500); await a.shot('host2-b');
    await a.sleep(4000); await a.shot('host2-c'); console.log(await st());
    await a.sleep(6000); await a.shot('host2-d'); console.log(await st());
    await a.eval(`window.__g.hostGo(2930, 700); 1`);
    await a.sleep(9000); await a.shot('host2-e'); console.log(await st());
  }
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
