// joueur scripté : joue une boîte avec de vrais événements souris et clavier, comme un humain appliqué.
// Il trace un courant de sa matière vers la cible, relâche, laisse couler, puis recommence.
export default async (a) => {
  const L = Number(process.env.LEVEL || 2), maxT = Number(process.env.MAXT || 420);
  const picks = process.env.PICKS || '{}';
  const NOFLOW = !!process.env.NOFLOW;
  await a.eval(`window.__noBlurPause = true; window.__g.start(${L}, ${picks}); 1`);
  await a.sleep(5000);
  const key = async (k, code, vk) => { await a.key('keyDown', k, code, vk); await a.key('keyUp', k, code, vk); };
  let down = false, shot = 0, lastPos = [1720, 720];
  const press = async (x, y) => { await a.move(x, y, 0); await a.mouse('mousePressed', x, y); down = true; lastPos = [x, y]; };
  const release = async () => { if (down) { await a.mouse('mouseReleased', lastPos[0], lastPos[1]); down = false; } };
  const drag = async (x, y) => { await a.move(x, y, 1); lastPos = [x, y]; };
  for (;;) {
    const st = JSON.parse(await a.eval(`(() => {
      const G = window.__g, g = G.game, me = g.species[0];
      const nodes = g.nodes.map((n, i) => ({ i, x: n.x, y: n.y, o: n.owner, h: n.isHeart, home: n.home, cb: n.capBy, p: n.prog, conn: n.connected, res: n.reserve }));
      const mine = nodes.filter(n => n.o === 0 && n.res > 0);
      let best = null, bs = -1, from = null;
      const threat = nodes.find(n => n.o === 0 && n.cb > 0 && n.p > 0.12 && n.h) || nodes.find(n => n.o === 0 && n.cb > 0 && n.p > 0.3);
      for (const t of nodes) { if (t.o === 0) continue; let dm = 1e9, f = null; for (const m of mine) { const d = g.pathDist[m.i][t.i]; if (d < dm) { dm = d; f = m; } }
        if (dm > 1e8) continue; let sc = 1 / (dm + 60); if (t.o < 0) sc *= 1.6; else { const foe = g.species[t.o]; const ratio = me.count / Math.max(2000, foe.count); sc *= (0.5 + Math.min(2, ratio)) * (t.h ? (((g.nodes[t.i].guard || 0) <= 2 && ratio > 1.1) ? 1.8 : 0.15) : 1); }
        if (sc > bs) { bs = sc; best = t; from = f; } }
      let pt = null, path = [];
      if (threat) pt = { x: threat.x, y: threat.y, mode: 'def' };
      else if (best) {
        // chemin : on descend le champ de distance de la cible depuis le nœud d'origine ;
        // le trait part de la dernière zone tenue et s'arrête 170 px au-delà
        const field = g.nodes[best.i].distField; const C = 1720 * (g.level.world || 1) / 215, LW = 215, LH = 90;
        let ci = Math.floor(from.x / C), cj = Math.floor(from.y / C), gap = 0, startIdx = 0;
        const all = [[from.x, from.y]];
        for (let s = 0; s < 400; s++) {
          let bi = ci, bj = cj, bd = field[cj * LW + ci];
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= LW || nj >= LH) continue; const d = field[nj * LW + ni] + (di && dj ? 0.4 : 0); if (d < bd) { bd = d; bi = ni; bj = nj; } }
          if (bi === ci && bj === cj) break; ci = bi; cj = bj;
          all.push([(ci + 0.5) * C, (cj + 0.5) * C]);
          const here = g.sim.density[(cj * LW + ci) * 4];
          if (here > 3) { gap = 0; startIdx = all.length - 1; } else gap += C;
          if (gap > 170) break;
        }
        const s0 = Math.max(0, startIdx - 14);
        for (let k = s0; k < all.length; k += 4) path.push(G.ren.worldToScreen(all[k][0], all[k][1]));
        const end = all[all.length - 1];
        path.push(G.ren.worldToScreen(end[0], end[1]));
        pt = { x: end[0], y: end[1], mode: best.o < 0 ? 'grow' : 'atk', id: best.i };
      }
      // organes : une épine sur le nœud le plus exposé, un sporange à portée d'un nœud ennemi, un ganglion près du cœur
      let organ = null;
      const foes = nodes.filter(n => n.o > 0 && !g.species[n.o].phage);
      const own = nodes.filter(n => n.o === 0 && !n.h && n.conn);
      const have = t => g.nodes.filter(n => n.owner === 0 && n.organ === t).length;
      if (own.length >= 4 && foes.length) {
        const exposed = own.filter(n => !g.nodes[n.i].organ).map(n => ({ n, d: Math.min(...foes.map(f => Math.hypot(f.x - n.x, f.y - n.y))) })).sort((a, b) => a.d - b.d);
        if (exposed.length) {
          if (g.unlock.includes('epine') && have('epine') < 2) organ = { n: exposed[0].n, key: ['1', 'Digit1', 49] };
          else if (g.unlock.includes('sporange') && have('sporange') < 2 && exposed[0].d < 540) organ = { n: exposed[0].n, key: ['2', 'Digit2', 50] };
        }
      }
      if (organ) organ.scr = G.ren.worldToScreen(organ.n.x, organ.n.y);
      // phage : où est-il le plus dense ?
      let ph = null; const phS = g.species.find(sp => sp.phage);
      if (phS && phS.count > 1500) {
        const D = g.sim.density; let sx = 0, sy = 0, sw = 0;
        for (let j = 0; j < 90; j++) for (let i = 0; i < 215; i++) { const k = (j * 215 + i) * 4; const v = D[k + phS.s]; if (v > 2 && D[k] > 1) { sx += i * v; sy += j * v; sw += v; } }
        if (sw > 300) { const C2 = 1720 * (g.level.world || 1) / 215; ph = G.ren.worldToScreen((sx / sw + 0.5) * C2, (sy / sw + 0.5) * C2); }
      }
      const scr = pt ? G.ren.worldToScreen(pt.x, pt.y) : null;
      return JSON.stringify({ mode: G.info().mode, state: g.state, t: g.time, pt, scr, path, cd: g.cd, unlock: g.unlock, combat: g.combat, organ, ph,
        sp: g.species.filter(s => s.active).map(s => [s.s, Math.round(s.count / 1000), s.nodeCount, s.alive]) });
    })()`));
    if (st.mode !== 'play') { console.log('fin', JSON.stringify(st.sp), st.state, Math.round(st.t)); break; }
    if (st.t > maxT) { console.log('temps écoulé', JSON.stringify(st.sp)); break; }
    if (st.organ && st.organ.scr) {
      // un organe : curseur sur le nœud, puis la touche
      await release();
      await a.move(st.organ.scr[0] + 4, st.organ.scr[1] + 3, 0); await a.sleep(250);
      await key(...st.organ.key); await a.sleep(250);
    }
    if (st.ph) {
      // infection : toxine au plus dense, puis on repousse sa propre matière autour pour affamer le phage
      await release();
      await a.move(st.ph[0], st.ph[1], 0);
      if (st.unlock.includes('toxin') && st.cd.toxin <= 0) await key('e', 'KeyE', 69);
      await a.mouse('mousePressed', st.ph[0], st.ph[1], 'right', 2); await a.sleep(1600); await a.mouse('mouseReleased', st.ph[0], st.ph[1], 'right', 2);
    }
    if (st.scr) {
      if (st.pt.mode === 'def' || NOFLOW) {
        // défense : on tient le curseur sur le nœud menacé (appel radial, pas de courant)
        if (!down) await press(st.scr[0], st.scr[1]); else await drag(st.scr[0], st.scr[1]);
        await a.sleep(900);
        if (st.pt.mode === 'def') await release();
      } else {
        // un geste : appuyer sur sa matière, tirer le trait jusqu'au point d'appel, tenir un instant, relâcher
        await release();
        const p0 = st.path[0] || st.scr;
        await press(p0[0], p0[1]);
        for (const p of st.path) { await drag(p[0], p[1]); await a.sleep(45); }
        if (st.pt.mode === 'atk' && st.combat > 0.12) {
          if (st.unlock.includes('surge') && st.cd.surge <= 0) await key(' ', 'Space', 32);
          if (st.unlock.includes('toxin') && st.cd.toxin <= 0) await key('e', 'KeyE', 69);
        }
        await a.sleep(1500);
        await release();
        await a.sleep(1200);
      }
    } else await a.sleep(700);
    if (Math.floor(st.t / 45) > shot) { shot = Math.floor(st.t / 45); await a.shot('human-' + L + '-' + shot); console.log(Math.round(st.t), JSON.stringify(st.sp)); }
  }
  await release();
  return (await a.eval('window.__errs.join(" | ")')) || 'aucune erreur';
};
