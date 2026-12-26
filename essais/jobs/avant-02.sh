mkdir -p out; O=$PWD/out/c-alloc.jsonl
git fetch -q --depth=1 origin aacbc1cef59b0559f50ecea06a38f62d9b6cb5d5 && git worktree add -q --detach /tmp/avant FETCH_HEAD && cd /tmp/avant
for i in $(seq 1 90); do node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0 2>&1 | grep -o "tenu ([^)]*)\|manqué ([^)]*)" | sed 's/[^0-9]*\([0-9]*\).*/{"q":"avant","o":\1}/' >> $O; done; wc -l $O
