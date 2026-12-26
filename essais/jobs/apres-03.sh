mkdir -p out
for i in $(seq 1 90); do node --expose-gc tools/alloc.mjs --scene duelMiroir --chauffe 2000 --tics 5000 --profil 0 2>&1 | grep -o "tenu ([^)]*)\|manqué ([^)]*)" | sed 's/[^0-9]*\([0-9]*\).*/{"q":"apres","o":\1}/' >> out/c-alloc.jsonl; done; wc -l out/c-alloc.jsonl
