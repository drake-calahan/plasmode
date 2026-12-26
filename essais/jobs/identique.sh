git fetch -q --depth=1 origin aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba; git worktree add -q --detach ../avant FETCH_HEAD
node tools/sondes/etat-identique.mjs $(realpath ../avant) $(pwd) --sauf=comptes > out/c-identique.jsonl
