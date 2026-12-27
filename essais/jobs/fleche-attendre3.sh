cat > /tmp/fl.mjs <<'X'
const { mesurer } = await import(process.cwd() + '/tools/sondes/fleche-208.mjs'); console.log(JSON.stringify(mesurer(process.argv[2], Number(process.argv[3]))));
X
seq 301 340 | xargs -P 4 -I{} bash -c 'node /tmp/fl.mjs attendre3 {} > out/f-{}.txt'; cat out/f-*.txt > out/c-fleche-attendre3.jsonl
