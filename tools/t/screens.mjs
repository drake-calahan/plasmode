// captures des écrans d'interface et essai des capacités au clavier
export default async (a) => {
  await a.send('Page.reload', { ignoreCache: true }); await a.sleep(5000);
  await a.eval('window.__noBlurPause = true; 1');
  const S = async (x, y) => JSON.parse(await a.eval(`JSON.stringify(window.__g.ren.worldToScreen(${x},${y}))`));
  await a.eval(`const s = window.__g.save(); s.unlocked = 6; s.done = {eveil:1,detour:1,contact:1,lampe:1,carmin:1,sel:1}; s.best = {eveil:35,detour:71,contact:188,lampe:140,carmin:226,sel:301}; s.picks = {enzymes:2,membrane:1,fertile:1,cils:1,coeur:1}; window.__g.act('title'); 1`);
  await a.sleep(1200); await a.shot('ui-title');
  await a.eval(`window.__g.act('levels'); 1`); await a.sleep(1200); await a.shot('ui-levels');
  await a.eval(`window.__g.act('options'); 1`); await a.sleep(1200); await a.shot('ui-options');
  await a.eval(`window.__g.act('play', '6'); 1`); await a.sleep(1200); await a.shot('ui-brief7');
  await a.eval(`window.__g.act('go'); 1`); await a.sleep(6000);
  // appel maintenu près du cœur, puis bourgeon, toxine, sursaut
  let p = await S(330, 500);
  await a.move(p[0], p[1]); await a.mouse('mousePressed', p[0], p[1]);
  await a.sleep(7000);
  await a.key('keyDown', 'a', 'KeyQ', 81); await a.key('keyUp', 'a', 'KeyQ', 81);
  await a.sleep(600);
  await a.key('keyDown', 'e', 'KeyE', 69); await a.key('keyUp', 'e', 'KeyE', 69);
  await a.key('keyDown', ' ', 'Space', 32); await a.key('keyUp', ' ', 'Space', 32);
  await a.sleep(900); await a.shot('ui-abilities');
  const st = await a.eval('JSON.stringify({buds: window.__g.game.buds.length, tox: window.__g.game.toxins.length, surge: window.__g.game.species[0].surge > 0, cd: window.__g.game.cd})');
  console.log('capacités', st);
  await a.mouse('mouseReleased', p[0], p[1]);
  // défaite forcée
  await a.eval(`const g = window.__g.game; const h = g.nodes.find(n => n.isHeart && n.home === 0); g.capture(h, 1); 1`);
  await a.sleep(1500); await a.shot('ui-dying'); await a.sleep(6000); await a.shot('ui-lost');
  // contemplation
  await a.eval(`window.__g.act('title'); window.__g.act('watch'); 1`); await a.eval('window.__g.advance(35).then(()=>1)'); await a.sleep(1500); await a.shot('ui-watch');
  await a.eval(`window.__g.act('title'); 1`);
  return await a.eval('window.__errs.join(" | ") || "aucune erreur"');
};
