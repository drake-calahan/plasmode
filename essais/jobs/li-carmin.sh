mkdir -p out; seq 4464 4467 | xargs -P 4 -I{} bash -c "node tools/sondes/sol-260.mjs --lieux --lieu carmin --graines {} --ecarts 0,4 --tailles 390x844,360x740,412x915 > out/l-{}.txt"
cat out/l-*.txt > out/c-r1-lieux-carmin.jsonl; wc -l out/c-r1-lieux-carmin.jsonl; node tools/sondes/sol-260.mjs --resumer out/c-r1-lieux-carmin.jsonl
