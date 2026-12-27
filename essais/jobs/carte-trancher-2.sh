seq 21 30 | xargs -P 4 -I{} bash -c 'node tools/sondes/carte-204.mjs --plans trancher --graines {}-{} --signes --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{' > out/c-carte-trancher-2.jsonl
