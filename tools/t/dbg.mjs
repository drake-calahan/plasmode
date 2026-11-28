export default async (a) => {
  await a.eval(`window.__ev=[]; for (const t of ['mousedown','mouseup','click','pointerdown']) addEventListener(t, e=>window.__ev.push(t+':'+e.target.tagName+':'+e.clientX+','+e.clientY), true); 1`);
  await a.click(1720, 793); await a.sleep(800);
  return a.eval(`JSON.stringify({ev: window.__ev, cur: window.__g.ui.current, mode: window.__g.info().mode})`);
};
