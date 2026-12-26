git fetch -q --depth 1 origin 35cd7cb5256e348b25276599c19d0265d1fed4fe && git worktree add -q --detach /tmp/avant FETCH_HEAD && node tools/sondes/etat-identique.mjs /tmp/avant . > out/c-etat.jsonl
