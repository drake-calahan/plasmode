mkdir -p out; seq 4481 4484 | xargs -P 4 -I{} bash -c "node tools/sondes/fermer-254.mjs --plans trancher --graines {} > out/l-{}.txt"
cat out/l-*.txt > out/c-r7-fermer-trancher.jsonl; node tools/sondes/fermer-254.mjs --resumer out/c-r7-fermer-trancher.jsonl
