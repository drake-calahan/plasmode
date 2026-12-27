mkdir -p out
sed -i 's/(tic - l.t0 >= ARRET_PAS || (p.lent \&\& .*$/tic - l.t0 >= ARRET_PAS;/' src/interface/arret.js; git diff --quiet src && exit 3; node --check src/interface/arret.js || exit 4
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-233.mjs --plans attendre3 --graines {}-{} --json > out/b-A-{}.txt"; cat out/b-A-*.txt | grep '^{"plan"' > out/c-bras-A-attendre3.jsonl
