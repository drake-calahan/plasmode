seq 201 240 | xargs -P 4 -I{} bash -c 'node tools/sondes/verite-194.mjs --plans assaut --graines {}-{} > out/i-{}.txt'; cat out/i-*.txt > out/c-verite-assaut.jsonl
