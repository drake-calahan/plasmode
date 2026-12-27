git fetch -q --depth 1 origin 9ccd9a4b24243d2aee770aac2968f392e3ac4d90 && git checkout -q FETCH_HEAD -- src && rm -f src/interface/noms-carte.js
seq 31 40 | xargs -P 4 -I{} bash -c 'node tools/sondes/signes-204.mjs --plans attendre3 --graines {}-{} --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{"plan"' > out/c-avant-attendre3-3.jsonl
