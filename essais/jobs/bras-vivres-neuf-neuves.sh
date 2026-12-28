mkdir -p out av; git fetch -q --depth 1 origin d4fdbbe855825156f3a68eb0fdd46b40d5bc0dd6 && git archive d4fdbbe855825156f3a68eb0fdd46b40d5bc0dd6 | tar -x -C av
seq 561 570 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-233.mjs --plans vivres --graines {}-{} --json > out/b-neuf-{}.txt; cd av; node tools/sondes/bras-233.mjs --plans vivres --graines {}-{} --json > ../out/b-avant-{}.txt"; cat out/b-neuf-*.txt | grep '^{"plan"' > out/c-bras-neuf-vivres-neuves.jsonl
cat out/b-avant-*.txt | grep '^{"plan"' > out/c-bras-avant-vivres-neuves.jsonl
