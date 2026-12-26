git fetch -q --depth=1 origin aa27cf0af1f5c34c75372bb88ae86ca4e387e3ba; git worktree add -q --detach ../avant FETCH_HEAD
node essais/outils/empreintes.mjs $(realpath ../avant) > out/av.txt & node essais/outils/empreintes.mjs $(pwd) > out/ap.txt; wait; cmp out/av.txt out/ap.txt && echo "{\"empreintes\":\"identiques\",\"parties\":$(wc -l < out/ap.txt)}" > out/c-empreintes.jsonl
cat out/ap.txt >> out/c-empreintes.jsonl
