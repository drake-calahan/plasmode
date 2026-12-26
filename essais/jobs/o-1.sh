git fetch -q --depth 1 origin aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba
git worktree add -q --detach ../avant aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba
node tools/sondes/etat-identique.mjs ../avant . --parties=2 --hors=coups > out/c-octets.jsonl
