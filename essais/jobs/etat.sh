git fetch -q --depth 1 origin 36ece343ac07fd2f0e2c4e9669fe266140016c54 && git worktree add -q --detach /tmp/avant FETCH_HEAD && node tools/sondes/etat-identique.mjs /tmp/avant . > out/c-etat.jsonl
