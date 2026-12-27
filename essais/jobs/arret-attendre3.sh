mkdir -p out
git fetch -q --depth 1 origin e81eb9ef453c1f528381be2086b01f4de8e8a55f && git show FETCH_HEAD:src/interface/arret.js > src/interface/arret-avant.js || exit 2
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/arret-187.mjs attendre3 {}-{} --module=avant=src/interface/arret-avant.js --json > out/a-{}.txt"; cat out/a-*.txt > out/c-arret-attendre3.jsonl
