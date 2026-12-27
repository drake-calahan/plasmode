mkdir -p out
for g in $(seq 3471 3480); do for j in scripte route ecran laroute; do echo "$g $j"; done; done | xargs -P 4 -L 1 bash -c 'node tools/sondes/regles-t31.mjs $0-$0 --joueurs $1 > out/p-$0-$1.txt'
cat out/p-*.txt > out/c-regles.jsonl
