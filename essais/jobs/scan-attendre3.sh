cat > /tmp/scan.mjs <<'X'
const { verites, reponses } = await import(process.cwd() + '/tools/sondes/verites-204.mjs'); const [, , p, g] = process.argv;
for (const t of [1450, 2050, 2650, 3250, 3850, 4450, 5050]) { try { const v = verites(p, Number(g), t, 160); if (!v.contact) continue; console.log(JSON.stringify({ v, q: reponses(v) })); } catch (e) { console.log(JSON.stringify({ p, g, t, e: String(e) })); } }
X
seq 41 62 | xargs -P 4 -I{} bash -c 'timeout 900 node /tmp/scan.mjs attendre3 {} > out/s-{}.txt'; cat out/s-*.txt > out/c-scan-attendre3.jsonl
