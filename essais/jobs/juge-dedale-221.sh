seq 221 230 | xargs -P 4 -I{} bash -c 'node tools/sondes/juger-194.mjs dedale {} --dire > out/j-{}.txt'
grep -h '"quoi"' out/j-*.txt > out/c-juge-dedale-221.jsonl; grep -hv '^{' out/j-*.txt | sort | jq -Rc '{ecart: .}' > out/c-ecarts-dedale-221.jsonl || true
