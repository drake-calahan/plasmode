mkdir -p out
git fetch --depth 1 origin $(cat essais/avant.txt)
git worktree add --detach /tmp/avant $(cat essais/avant.txt)
for g in $(seq 3541 3564); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/coeur-loin-t31.mjs /tmp/avant ecran {}-{} > out/a-{}.txt; node tools/sondes/coeur-loin-t31.mjs . ecran {}-{} > out/n-{}.txt'
cat out/a-*.txt > out/c-avant.jsonl; cat out/n-*.txt > out/c-apres.jsonl
