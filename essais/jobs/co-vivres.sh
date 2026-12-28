mkdir -p out; seq 4461 4470 | xargs -P 4 -I{} bash -c "node tools/sondes/sol-260.mjs --corps --plans vivres --graines {} --ecarts 0,4 --tailles 390x844,360x740,412x915 > out/l-{}.txt"
cat out/l-*.txt > out/c-r1-corps-vivres.jsonl; wc -l out/c-r1-corps-vivres.jsonl; node tools/sondes/sol-260.mjs --resumer out/c-r1-corps-vivres.jsonl
