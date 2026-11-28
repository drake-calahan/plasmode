// joueur scripté : joue une boîte avec de vrais événements souris et clavier, comme un humain appliqué
export default async (a) => {
  const L = Number(process.env.LEVEL || 2), maxT = Number(process.env.MAXT || 420);
  const picks = process.env.PICKS || '{}';
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}, ${picks}); 1`);
  await a.sleep(5000);
  const key = async (k, code, vk) => { await a.key('keyDown', k, code, vk); await a.key('keyUp', k, code, vk); };
  let down = false, shot = 0;
  for (;;) {
    const st = JSON.parse(await a.eval(`(() => {
      const G = window.__g, g = G.game, me = g.species[0];
      const nodes = g.nodes.map((n, i) => ({ i, x: n.x, y: n.y, o: n.owner, h: n.isHeart, home: n.home, cb: n.capBy, p: n.prog, conn: n.connected, res: n.reserve }));
      const mine = nodes.filter(n => n.o === 0 && n.res > 0);
      let best = null, bs = -1, from = null;
      const threat = nodes.find(n => n.o === 0 && n.cb > 0 && n.p > 0.15 && n.h);
      for (const t of nodes) { if (t.o === 0) continue; let dm = 1e9, f = null; for (const m of mine) { const d = g.pathDist[m.i][t.i]; if (d < dm) { dm = d; f = m; } }
        if (dm > 1e8) continue; let sc = 1 / (dm + 60); if (t.o < 0) sc *= 1.6; else { const foe = g.species[t.o]; const ratio = me.count / Math.max(2000, foe.count); sc *= (0.5 + Math.min(2, ratio)) * (t.h ? (ratio > 1.15 ? 1.6 : 0.2) : 1); }
        if (sc > bs) { bs = sc; best = t; from = f; } }
      let pt = null;
      if (threat) pt = { x: threat.x, y: threat.y, mode: 'def' };
      else if (best) {
        // point d'appel : le long du chemin, à 170 px devant la matière la plus avancée
        const field = g.nodes[best.i].distField; const C = 8, LW = 215, LH = 90;
        let ci = Math.floor(from.x / C), cj = Math.floor(from.y / C), x = from.x, y = from.y, lastOwn = [x, y], gap = 0;
        for (let s = 0; s < 400; s++) {
          let bi = ci, bj = cj, bd = field[cj * LW + ci];
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= LW || nj >= LH) continue; const d = field[nj * LW + ni] + (di && dj ? 0.4 : 0); if (d < bd) { bd = d; bi = ni; bj = nj; } }
          if (bi === ci && bj === cj) break; ci = bi; cj = bj;
          const here = g.sim.density[(cj * LW + ci) * 4];
          if (here > 3) gap = 0; else gap += C;
          if (gap > 150) break;
        }
        pt = { x: (ci + 0.5) * C, y: (cj + 0.5) * C, mode: best.o < 0 ? 'grow' : 'atk', tx: best.x, ty: best.y, th: best.h };
      }
      const scr = pt ? G.ren.worldToScreen(pt.x, pt.y) : null;
      return JSON.stringify({ mode: G.info().mode, state: g.state, t: g.time, me: Math.round(me.count), nodes: me.nodeCount, pt, scr, cd: g.cd, unlock: g.unlock, combat: g.combat,
        sp: g.species.filter(s => s.active).map(s => [s.s, Math.round(s.count / 1000), s.nodeCount, s.alive]) });
    })()`));
    if (st.mode !== 'play') { console.log('fin', JSON.stringify(st.sp), st.state, Math.round(st.t)); break; }
    if (st.t > maxT) { console.log('temps écoulé', JSON.stringify(st.sp)); break; }
    if (st.scr) {
      const [x, y] = st.scr;
      await a.move(x, y, down ? 1 : 0);
      if (!down) { await a.mouse('mousePressed', x, y); down = true; }
      if (st.pt.mode === 'atk' && st.combat > 0.15) {
        if (st.unlock.includes('surge') && st.cd.surge <= 0) await key(' ', 'Space', 32);
        if (st.unlock.includes('toxin') && st.cd.toxin <= 0) await key('e', 'KeyE', 69);
      }
    }
    if (Math.floor(st.t / 45) > shot) { shot = Math.floor(st.t / 45); await a.shot('human-' + L + '-' + shot); console.log(Math.round(st.t), JSON.stringify(st.sp)); }
    await a.sleep(700);
  }
  if (down) await a.mouse('mouseReleased', 100, 100);
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
