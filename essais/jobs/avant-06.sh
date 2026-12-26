git fetch -q --depth=1 origin aacbc1cef59b0559f50ecea06a38f62d9b6cb5d5 && git worktree add -q --detach /tmp/avant FETCH_HEAD && cd /tmp/avant
for i in $(seq 1 40); do node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0 2>&1 | grep -o "tenu ([^)]*)\|manqué ([^)]*)" | sed 's/^/@@ avant /'; done; cd -; mkdir -p out; echo '{}' > out/vide.jsonl
