seq 21 30 | xargs -P 4 -I{} bash -c 'node tools/sondes/carte-204.mjs --plans vivres --graines {}-{} --signes --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{' > out/c-carte-vivres-2.jsonl
