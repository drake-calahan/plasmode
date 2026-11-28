// Serveur statique minimal pour PLASMODE (aucune dépendance).
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = __dirname;
const port = Number(process.env.PLASMODE_PORT || 47821);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
// le jeu signale qu'il est ouvert ; sans nouvelles pendant 45 s après le premier signe, le serveur s'arrête seul
let lastPing = 0;
setInterval(() => { if (lastPing && Date.now() - lastPing > 45000) process.exit(0); }, 5000);
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/__alive') { lastPing = Date.now(); res.writeHead(204); return res.end(); }
  if (req.method === 'POST' && p === '/__capture') {
    // capture d'écran demandée par le joueur (touche C) : rangée dans le dossier captures/
    const d = new Date(), z = n => String(n).padStart(2, '0');
    const name = `plasmode-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}.png`;
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => { fs.mkdirSync(path.join(root, 'captures'), { recursive: true }); fs.writeFileSync(path.join(root, 'captures', name), Buffer.concat(chunks)); res.writeHead(200); res.end(name); });
    return;
  }
  if (req.method === 'POST' && p.startsWith('/__shot/')) {
    // outil de développement : enregistre une capture envoyée par la page
    const name = p.slice(8).replace(/[^a-zA-Z0-9_-]/g, '');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => { fs.mkdirSync(path.join(root, 'shots'), { recursive: true }); fs.writeFileSync(path.join(root, 'shots', name + '.jpg'), Buffer.concat(chunks)); res.writeHead(200); res.end('ok'); });
    return;
  }
  if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(root, p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});
server.on('error', e => { if (e.code === 'EADDRINUSE') { console.log('deja lance'); process.exit(0); } throw e; });
server.listen(port, '127.0.0.1', () => console.log('PLASMODE sur http://127.0.0.1:' + port));
