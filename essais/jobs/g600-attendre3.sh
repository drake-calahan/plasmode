seq 221 260 | xargs -P 4 -I{} bash -c 'node tools/sondes/gestes-194.mjs --graines {} --plans attendre3 --avance 600  > out/e-{}.txt'; cat out/e-*.txt > out/c-gestes600.jsonl
