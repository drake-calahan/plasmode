mkdir -p out
seq 31 45 | xargs -P 4 -I{} sh -c 'node tools/sondes/ecran-s1.mjs --lieux contact --graines {}-{} --json > out/p-{}.txt'
cat out/p-*.txt | node -e 'for (const l of require("fs").readFileSync(0,"utf8").split("\n")) if (l.startsWith("{")) { const r = JSON.parse(l); console.log(JSON.stringify({ graine: r.graine, coups: r.coups, petits: r.petits, muets: r.muets, interdits: r.interdits })); }' > out/c-ecran.jsonl
