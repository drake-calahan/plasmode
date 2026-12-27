git fetch -q --depth 1 origin $(cat essais/base) && git worktree add -q --detach /tmp/avant FETCH_HEAD && node tools/sondes/cout-melee.mjs /tmp/avant . --graines=3-3 --essais=9 > out/c-melee.jsonl
