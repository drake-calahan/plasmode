cat > /tmp/scan.mjs <<'X'
const R = process.cwd() + '/', { verites, reponses } = await import(R + 'tools/sondes/verites-204.mjs'), { partieEcranJ2 } = await import(R + 'tools/arene-ecran.mjs'), { mondeDe } = await import(R + 'src/jeu/partie.js'), { joueurDePlan } = await import(R + 'tools/sondes/plans-contact.mjs'), { GENRES_INTENTION } = await import(R + 'src/interface/lecteur-trame.js');
const [, , p, g] = process.argv, jouer = joueurDePlan(p), C = []; let der = { m: -999, c: -999 };
partieEcranJ2('contact', Number(g), { duree: 5400, decider: jouer, suivre: P => {
  const m = mondeDe(P), t = m.tic - 1; if (t < 1200 || t % 10 !== 0) return; const E = m.organismes[1].etat, U = m.etatJ2.lieu.usureMorsure;
  for (const e of E.intentions) if (e.type === 5 && U !== undefined && e.vu !== undefined) { const r = U - (t - e.vu); if (r >= 25 && r <= 80 && t - der.m > 300) { der.m = t; C.push(['m', t]); } }
  const k = m.organismes[2].etatJ2.telegraphes.filter(k => k.genre === GENRES_INTENTION.coupeEtrangere && k.tEffet >= t); if (k.length && k[0].tEffet - t >= 20 && k[0].tEffet - t <= 60 && E.intentions.some(e => e.type <= 2) && t - der.c > 400) { der.c = t; C.push(['c', t]); }
} });
for (const [q, t] of C.slice(0, 14)) { try { const v = verites(p, Number(g), t, 160); if (v.contact) console.log(JSON.stringify({ k: q, v, q: reponses(v) })); } catch (e) { console.log(JSON.stringify({ p, g, t, e: String(e) })); } }
X
seq 41 80 | xargs -P 4 -I{} bash -c 'timeout 1500 node /tmp/scan.mjs trancher {} > out/s-{}.txt'; cat out/s-*.txt > out/c-scan-trancher.jsonl
