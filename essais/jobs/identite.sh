git fetch --depth 1 origin claude/t2b-1a && git worktree add /tmp/base FETCH_HEAD && node tools/sondes/etat-identique.mjs /tmp/base . --parties=2 > out/c-identite.jsonl
