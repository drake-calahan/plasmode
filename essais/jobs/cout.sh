mkdir -p out; git fetch -q --depth 1 origin 14bca0edca6cf2a5c1ba50c8c90c85b81941bad6; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
node tools/sondes/cout-melee.mjs /tmp/avant . --graines=1-3 --essais=8 > out/c-cout.jsonl
