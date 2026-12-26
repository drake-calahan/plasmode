git fetch -q --depth=1 origin aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba; git worktree add -q --detach ../avant FETCH_HEAD
node tools/sondes/cout-melee.mjs ../avant . --graines=1-3 > out/c-cout.jsonl
