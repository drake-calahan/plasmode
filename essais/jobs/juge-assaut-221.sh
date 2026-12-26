seq 221 230 | xargs -P 4 -I{} bash -c 'node tools/sondes/juger-194.mjs assaut {} --dire > out/j-{}.txt'
grep -h '"quoi"' out/j-*.txt > out/c-juge-assaut-221.jsonl; grep -hv '^{' out/j-*.txt | sort | jq -Rc '{ecart: .}' > out/c-ecarts-assaut-221.jsonl || true
