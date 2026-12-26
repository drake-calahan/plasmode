seq 221 260 | xargs -P 4 -I{} bash -c 'node tools/sondes/gestes-194.mjs --graines {} --plans attendre3 --avance 1200  > out/e-{}.txt'; cat out/e-*.txt > out/c-gestes1200.jsonl
