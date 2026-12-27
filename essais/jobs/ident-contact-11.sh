mkdir -p out; git fetch -q --depth 1 origin 16d12880cb4b01c2174daf7057ce96478d84ddbc; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/journaux-lieux.mjs /tmp/avant . --graines={}-{} --lieux=contact > out/p-{}.txt'
cat out/p-*.txt > out/c-ident.jsonl
