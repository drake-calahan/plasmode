git fetch --depth 1 origin 92e3ab0d66b14e626cff22bb65f36e4a402a2e61 && git worktree add /tmp/base FETCH_HEAD && node tools/sondes/etat-identique.mjs /tmp/base . --parties=2 > out/c-identite.jsonl
