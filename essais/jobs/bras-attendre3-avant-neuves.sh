mkdir -p out
git fetch -q --depth 1 origin e81eb9ef453c1f528381be2086b01f4de8e8a55f && git rm -rq --cached src && rm -r src && git checkout FETCH_HEAD -- src || exit 2
seq 571 580 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-233.mjs --plans attendre3 --graines {}-{} --json > out/b-avant-{}.txt"; cat out/b-avant-*.txt | grep '^{"plan"' > out/c-bras-avant-attendre3-neuves.jsonl
