mkdir -p out; git fetch -q --depth 1 origin 16d12880cb4b01c2174daf7057ce96478d84ddbc; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
node tools/sondes/cout-melee.mjs /tmp/avant . --graines=1-3 --essais=8 > out/c-cout.jsonl
