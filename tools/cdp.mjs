// Outil de test : pilote une fenêtre Chrome lancée avec --remote-debugging-port=9333.
// Usage : node tools/cdp.mjs <script.mjs>   (le script exporte default async (api) => {...})
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const port = process.env.CDP_PORT || 9333;
const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = list.find(t => t.type === 'page' && t.url.includes('127.0.0.1:' + (process.env.PLASMODE_PORT || 47821))) || list.find(t => t.type === 'page');
if (!page) { console.error('aucune page'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const api = {
  send,
  sleep: ms => new Promise(r => setTimeout(r, ms)),
  async eval(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    return r.result.result.value;
  },
  async shot(name, quality = 88, clip = null) {
    const r = await send('Page.captureScreenshot', clip ? { format: 'jpeg', quality, clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3], scale: clip[4] || 1 } } : { format: 'jpeg', quality });
    mkdirSync('shots', { recursive: true });
    writeFileSync(path.join('shots', name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    return name;
  },
  mouse: (type, x, y, button = 'left', buttons = 1) => send('Input.dispatchMouseEvent', { type, x, y, button, buttons: type === 'mouseReleased' ? 0 : buttons, clickCount: 1 }),
  move: (x, y, buttons = 0) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: buttons ? 'left' : 'none', buttons }),
  async click(x, y) { await api.move(x, y); await api.mouse('mousePressed', x, y); await api.mouse('mouseReleased', x, y); },
  key: (type, key, code, vk) => send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: vk }),
  wheel: (x, y, dy) => send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: dy }),
};
const mod = await import(pathToFileURL(path.resolve(process.argv[2])).href);
try { const out = await mod.default(api); if (out !== undefined) console.log(typeof out === 'string' ? out : JSON.stringify(out)); }
catch (e) { console.error('ERREUR', e.message); process.exitCode = 1; }
ws.close();
