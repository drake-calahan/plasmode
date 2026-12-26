seq 1 40 | xargs -P 4 -I{} bash -c 'node tools/sondes/causes-208.mjs --plans attendre3 --graines {}-{} --json > out/i-{}.txt'; cat out/i-*.txt > out/c-causes-attendre3.jsonl
