mkdir -p out
grep -c "tues.push({ c: a2, cause: a3, t });" src/interface/ressenti.js
sed -i "s/tues.push({ c: a2, cause: a3, t });/{ tues.push({ c: a2, cause: a3, t }); ticRupture = t; }/" src/interface/ressenti.js
seq 31 45 | xargs -P 4 -I{} sh -c 'node tools/sondes/ecran-s1.mjs --lieux contact --graines {}-{} --json > out/p-{}.txt'
cat out/p-*.txt | node -e 'for (const l of require("fs").readFileSync(0,"utf8").split("\n")) if (l.startsWith("{")) { const r = JSON.parse(l); console.log(JSON.stringify({ graine: r.graine, petits: r.petits, muets: r.muets })); }' > out/c-tue.jsonl
git diff --stat > out/resume.txt
