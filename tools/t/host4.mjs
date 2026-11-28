// acte V : joueur scripté pour « Sous la plinthe ». Piège une ouvrière, recrute, gagne l'entrée.
// Il joue avec les crochets de test (appel automatique, marche par champ) : c'est un essai d'équilibrage, pas d'ergonomie.
export default async (a) => {
  const L = Number(process.env.LEVEL || 17), maxT = Number(process.env.MAXT || 420), NEED = Number(process.env.NEED || (L === 17 ? 3 : 6));
  await a.send('Page.reload'); await a.sleep(3500);
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}); window.__g.skipIntro(); 1`);
  const st = async () => JSON.parse(await a.eval(`(() => { const G = window.__g, g = G.game, H = g.hosts; const d = g.nodes.find(n => n.exit);
    return JSON.stringify({ mode: G.info().mode, state: g.state, t: Math.round(g.time), n: Math.round(g.species[0].count / 1000), hh: Math.round(H.heartHp), rooms: g.level.rooms || [], goal: (() => { const q = H.list.find(c => c.kind === 'queen'); return q ? [q.x - 70, q.y, +q.inf.toFixed(2), q.x, q.y] : d ? [d.x, d.y] : [0, 0]; })(),
      ctrl: H.ctrl ? [H.ctrl.kind[0], Math.round(H.ctrl.x), Math.round(H.ctrl.y), Math.round(H.ctrl.hp), +H.ctrl.dens.toFixed(0)] : null, bodies: H.bodies().length, exit: d ? [d.owner, d.connected] : null,
      wild: H.list.filter(c => c.state === 'wild').map(c => [c.kind[0], Math.round(c.x), Math.round(c.y), +c.dens.toFixed(0), +c.inf.toFixed(2), Math.round(c.hp)]) }); })()`));
  let shot = 0;
  for (;;) {
    const s = await st();
    if (s.mode !== 'play') { console.log('fin', JSON.stringify(s)); break; }
    if (s.t > maxT) { console.log('temps écoulé', JSON.stringify(s)); break; }
    const ants = s.wild.filter(c => c[0] === 'a'), sold = s.wild.filter(c => c[0] === 's');
    if (!s.ctrl) {
      // pas de corps : on tient une nappe sur la piste, et on appelle sur l'ouvrière qui s'y englue
      const near = ants.filter(c => c[3] > 3).sort((p, q) => q[3] - p[3])[0];
      await a.eval(`window.__g.auto({ x: ${near ? near[1] : 900}, y: ${near ? near[2] : 610}, mode: 1, r: 240 }); window.__g.hostAuto(null); 1`);
    } else {
      const [, x, y, hp, dens] = s.ctrl;
      const D = (c) => Math.hypot(c[1] - x, c[2] - y);
      const threat = sold.map(c => ({ c, d: D(c) })).sort((p, q) => p.d - q.d)[0];
      const safeAnt = ants.filter(c => !sold.some(o => Math.hypot(o[1] - c[1], o[2] - c[2]) < (s.bodies >= NEED ? 0 : 400))).sort((p, q) => D(p) - D(q))[0];
      let tx, ty, tg = null, away = null;
      if (threat && threat.d < 470) {
        // un soldat charge : on recule de salle en salle en laissant sa matière derrière soi, et on l'appelle sur lui
        tg = threat.c;
        if (dens < 60 && threat.d > 260) { tx = x; ty = y; }
        else if (threat.d < 190) { away = [x - threat.c[1], y - threat.c[2]]; tx = x; ty = y; }
        else { tx = x; ty = y; }
      }
      else if (s.bodies < NEED && safeAnt) { tx = safeAnt[1]; ty = safeAnt[2]; if (D(safeAnt) < 260) tg = safeAnt; }
      else if (s.bodies < NEED && ants.length && s.t < 200) { tx = x; ty = y; }
      else { tx = s.goal[0]; ty = s.goal[1]; const near = ants.filter(c => D(c) < 240)[0]; if (near) tg = near; if (s.goal.length > 2 && Math.hypot(s.goal[3] - x, s.goal[4] - y) < 260) tg = [0, s.goal[3], s.goal[4]]; }
      await a.eval(`window.__g.auto({ x: ${tg ? tg[1] : x}, y: ${tg ? tg[2] : y}, mode: 1, r: 170 }); ${away ? `window.__g.hostAuto([${away[0]}, ${away[1]}])` : `window.__g.hostGo(${tx}, ${ty})`}; 1`);
    }
    // en passant par une salle, on y laisse un corps posté s'il n'y en a pas déjà un
    await a.eval(`(() => { const g = window.__g.game, H = g.hosts, c = H.ctrl; if (!c) return 0; for (const r of (g.level.rooms || [])) if (Math.hypot(r[0] - c.x, r[1] - c.y) < 130) { const near = H.bodies().some(b => b.hold && Math.hypot(b.hold.x - r[0], b.hold.y - r[1]) < 400); if (!near && H.bodies().filter(b => !b.hold && b !== c).length >= 3) H.postOne(); } return 1; })()`);
    await a.sleep(250);
    if (Math.floor(s.t / 30) > shot) { shot = Math.floor(s.t / 30); await a.shot('host4-' + L + '-' + shot); delete s.rooms; s.wild = s.wild.filter(c => c[0] !== 'a' || c[3] > 5); console.log(JSON.stringify(s).slice(0, 400)); }
  }
  await a.eval(`window.__g.auto(null); window.__g.hostAuto(null); 1`);
  await a.shot('host4-' + L + '-fin');
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
