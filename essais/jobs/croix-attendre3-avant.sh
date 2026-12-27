mkdir -p out
git fetch -q --depth 1 origin e81eb9ef453c1f528381be2086b01f4de8e8a55f && git rm -rq --cached src && rm -r src && git checkout FETCH_HEAD -- src || exit 2
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/croix-237.mjs --plans attendre3 --graines {}-{} --json > out/x-{}.txt"; cat out/x-*.txt | grep '^{"plan"' > out/c-croix-avant-attendre3.jsonl
