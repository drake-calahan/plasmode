mkdir -p out; git fetch -q --depth 1 origin 14bca0edca6cf2a5c1ba50c8c90c85b81941bad6; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/journaux-lieux.mjs /tmp/avant . --graines={}-{} --lieux=contact > out/p-{}.txt'
cat out/p-*.txt > out/c-ident.jsonl
