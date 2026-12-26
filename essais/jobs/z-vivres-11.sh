git fetch -q --depth 1 origin aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba
git worktree add -q --detach ../avant aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba
seq 11 20 | xargs -P 4 -I{} bash -c 'node tools/sondes/coups-194.mjs --ajouter 25 --ancien ../avant --graines {} --plans vivres > out/e-{}.txt'; cat out/e-*.txt > out/c-ajouter.jsonl
