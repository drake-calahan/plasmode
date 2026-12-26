seq 1 5 | xargs -P 4 -I{} bash -c 'node tools/sondes/coeur-affame-s1.mjs --graines {}-{} > out/t-{}.txt'; cat out/t-*.txt | grep '^{' | grep -v '"resume":true' > out/c-coeur-affame.jsonl
