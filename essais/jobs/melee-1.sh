mkdir -p out; git fetch -q --depth 1 origin v2 && git worktree add -q -f /tmp/avant FETCH_HEAD
git -C /tmp/avant log --oneline -1 > out/avant.txt
node tools/sondes/cout-melee.mjs /tmp/avant $PWD --graines=1-3 --essais=10 > out/melee.txt 2>&1; tail -4 out/melee.txt
