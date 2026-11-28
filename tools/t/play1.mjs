// joue la boîte 1 avec de vrais événements souris
export default async (a) => {
  await a.eval('window.__noBlurPause = true; if (window.__g.info().mode === "pause") window.__g.act("resume"); 1');
  const find = async (act) => JSON.parse(await a.eval(`(()=>{const b=document.querySelector('[data-act="${act}"]'); if(!b) return 'null'; const r=b.getBoundingClientRect(); return JSON.stringify([r.x+r.width/2, r.y+r.height/2]);})()`));
  if ((await a.eval('window.__g.info().mode')) === 'play') await a.eval('window.__g.act("retry"); 1'); else {
  let p = await find('new') || await find('continue'); console.log('bouton', p); if (p) { await a.click(p[0], p[1]); await a.sleep(1500); }
  await a.shot('real-brief');
  p = await find('go'); console.log('go', p); await a.click(p[0], p[1]); }
  let p;
  await a.sleep(2500); await a.shot('real-intro');
  await a.sleep(3000);
  // monde -> écran : échelle 2 en 3440
  const S = async (x, y) => JSON.parse(await a.eval(`JSON.stringify(window.__g.ren.worldToScreen(${x},${y}))`));
  const path = [[540, 250], [760, 480], [1010, 330], [1270, 200], [1440, 440]];
  let cur = await S(300, 340);
  await a.move(cur[0], cur[1]); await a.mouse('mousePressed', cur[0], cur[1]);
  let n = 0;
  for (const t of path) {
    const dst = await S(t[0], t[1]);
    const steps = 60;
    for (let i = 1; i <= steps; i++) { await a.move(cur[0] + (dst[0] - cur[0]) * i / steps, cur[1] + (dst[1] - cur[1]) * i / steps, 1); await a.sleep(90); }
    cur = dst; await a.sleep(3500);
    if (n === 1) await a.shot('real-play');
    n++;
    const st = JSON.parse(await a.eval('JSON.stringify(window.__g.info())'));
    console.log(JSON.stringify(st));
    if (st.mode !== 'play') break;
  }
  await a.mouse('mouseReleased', cur[0], cur[1]);
  await a.sleep(5000); await a.shot('real-result');
  return await a.eval('JSON.stringify(window.__g.info())');
};
