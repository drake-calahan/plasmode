seq 221 260 | xargs -P 4 -I{} bash -c 'node tools/sondes/coups-194.mjs --compter --graines {} --plans trancher > out/e-{}.txt'; cat out/e-*.txt > out/c-compter.jsonl
