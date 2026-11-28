// vérification à la vraie souris et au vrai clavier : menus, carnet, souches, organes, ganglion, zoom, capture
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(5000);
  const ev = (x) => a.eval(x);
  const find = async (sel) => JSON.parse(await ev(`(()=>{const b=document.querySelector('${sel}'); if(!b) return 'null'; const r=b.getBoundingClientRect(); return JSON.stringify([r.x+r.width/2, r.y+r.height/2]);})()`));
  const key = async (k, code, vk, mod = 0) => { await a.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, modifiers: mod }); await a.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, modifiers: mod }); };
  await ev(`window.__noBlurPause = true; const s = window.__g.save(); s.unlocked = 16; for (const id of ['eveil','detour','contact','lampe','carmin','sel','fievre','trois','dedale','etau','noir','leviathan','finale','couvercle','siphon','reserve']) { s.done[id] = 1; s.best[id] = 200; } s.picks = { enzymes: 2, membrane: 1, fertile: 2, venin: 1, spores: 1 }; window.__g.act('title'); 1`);
  await a.sleep(1500); await a.shot('u-title');
  let p = await find('[data-act="levels"]'); await a.click(p[0], p[1]); await a.sleep(1500); await a.shot('u-levels');
  p = await find('[data-act="title"]'); await a.click(p[0], p[1]); await a.sleep(900);
  p = await find('[data-act="carnet"]'); await a.click(p[0], p[1]); await a.sleep(1500); await a.shot('u-carnet');
  p = await find('[data-act="title"]'); await a.click(p[0], p[1]); await a.sleep(900);
  p = await find('[data-act="free"]'); await a.click(p[0], p[1]); await a.sleep(1500); await a.shot('u-strains');
  console.log('écran', await ev('window.__g.ui.current'));
  p = await find('[data-act="title"]'); await a.click(p[0], p[1]); await a.sleep(900);
  // dédale : ganglion et tracé mémorisé
  await ev(`window.__g.start(8, window.__g.save().picks); window.__g.skipIntro(); 1`);
  await a.sleep(1500);
  const S = async (x, y) => JSON.parse(await ev(`JSON.stringify(window.__g.ren.worldToScreen(${x},${y}))`));
  // prendre un premier nœud à la souris
  let h = await S(210, 360), n1 = await S(300, 140);
  await a.move(h[0], h[1]); await a.mouse('mousePressed', h[0], h[1]);
  for (let i = 1; i <= 20; i++) { await a.move(h[0] + (n1[0] - h[0]) * i / 20, h[1] + (n1[1] - h[1]) * i / 20, 1); await a.sleep(60); }
  await a.sleep(6000); await a.mouse('mouseReleased', n1[0], n1[1]);
  console.log('nœud pris', await ev(`JSON.stringify(window.__g.game.nodes.filter(n => n.owner === 0).map(n => [n.x, n.y]))`));
  // ganglion sur ce nœud (touche 3 au survol)
  await a.move(n1[0] + 5, n1[1] + 4); await a.sleep(500); await a.shot('u-tip');
  await key('"', 'Digit3', 51); await a.sleep(400);
  console.log('organe', await ev(`JSON.stringify(window.__g.game.nodes.filter(n => n.organ).map(n => [n.organ, +n.growing.toFixed(1)]))`));
  await a.sleep(7600);
  // tracer depuis le ganglion vers un autre nœud, relâcher : le courant doit être mémorisé
  const n2 = await S(300, 590);
  await a.move(n1[0], n1[1]); await a.mouse('mousePressed', n1[0], n1[1]);
  for (let i = 1; i <= 30; i++) { await a.move(n1[0] + (n2[0] - n1[0]) * i / 30, n1[1] + (n2[1] - n1[1]) * i / 30, 1); await a.sleep(40); }
  await a.mouse('mouseReleased', n2[0], n2[1]); await a.sleep(600);
  console.log('mémoire', await ev(`JSON.stringify(window.__g.game.nodes.filter(n => n.organ).map(n => [n.organ, n.memo ? n.memo.length : 0]))`));
  await a.sleep(5000); await a.shot('u-ganglion');
  // capture d'écran (touche C)
  await key('c', 'KeyC', 67); await a.sleep(1500);
  // laboratoire : zoom Ctrl + molette
  await ev(`window.__g.start(15, window.__g.save().picks); window.__g.skipIntro(); 1`);
  await a.sleep(1200);
  const c = await S(330, 270);
  for (let i = 0; i < 7; i++) { await a.send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: c[0], y: c[1], deltaX: 0, deltaY: -120, modifiers: 2 }); await a.sleep(80); }
  await a.sleep(2500); await a.shot('u-zoom');
  console.log('caméra', await ev('JSON.stringify(window.__g.cam)'));
  await ev(`window.__g.act('title'); 1`);
  return (await ev('window.__errs.join(" | ")')) || 'aucune erreur';
};
