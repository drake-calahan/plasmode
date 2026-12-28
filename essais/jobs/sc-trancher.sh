mkdir -p out av; git fetch -q --depth 1 origin c2914b3652cd457f863bd530dc268fc3699482e7 && git archive c2914b3652cd457f863bd530dc268fc3699482e7 | tar -x -C av
seq 4461 4470 | xargs -P 4 -I{} bash -c 'node tools/sondes/sol-260.mjs --corps --avant av --plans trancher --graines {} --ecarts 0,4 --tailles 390x844,360x740,412x915 > out/l-{}.txt'
cat out/l-*.txt > out/c-r2-solcorps-trancher.jsonl; node tools/sondes/sol-260.mjs --resumer out/c-r2-solcorps-trancher.jsonl
