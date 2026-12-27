# mutations-lots.sh <lot>=<id,id,…> … : les mutations nommées de plusieurs lots, dans une seule copie jetable ; une ligne JSON par mutation, le lot en tête
git worktree add -q --detach ../copie HEAD
for a in "$@"; do l=${a%%=*}; node tools/sondes/mutations-$l.mjs ../copie --json --seules=${a#*=} | grep '^{' | sed "s/^{/{\"lot\":\"$l\",/" >> out/c-lots.jsonl || true; done
