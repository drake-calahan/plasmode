mkdir -p out; git fetch -q --depth 1 origin e81eb9ef453c1f528381be2086b01f4de8e8a55f && git rm -rq --cached src && rm -r src && git checkout FETCH_HEAD -- src || exit 2
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans attendre3 --graines {}-{} --json > out/i-avant-{}.txt"; cat out/i-avant-*.txt | grep '^{"plan"' > out/c-signes-avant-attendre3.jsonl
