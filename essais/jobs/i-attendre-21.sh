git fetch -q --depth 1 origin aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba
git worktree add -q --detach ../avant aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba
seq 21 40 | xargs -P 4 -I{} bash -c '(cd ../avant && node tools/sondes/plans-contact.mjs --graines {} --plans attendre | grep -v resume | sed "s/^{/{\"copie\":\"avant\",/") > out/e-a-{}.txt; node tools/sondes/plans-contact.mjs --graines {} --plans attendre | grep -v resume | sed "s/^{/{\"copie\":\"apres\",/" > out/e-b-{}.txt'
cat out/e-*.txt > out/c-identique.jsonl
