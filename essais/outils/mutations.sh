# mutations.sh <liste> <id,id,…> : les mutations nommées, chacune dans une copie jetable ; une ligne JSON par mutation
git worktree add -q --detach ../copie HEAD
node tools/sondes/mutations-$1.mjs ../copie --json --seules=$2 | grep '^{' > out/c-mutations-$1.jsonl
