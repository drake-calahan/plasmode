seq 31 40 | xargs -P 4 -I{} bash -c 'node tools/sondes/carte-204.mjs --plans attendre3 --graines {}-{} --signes --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{' > out/c-carte-attendre3-3.jsonl
