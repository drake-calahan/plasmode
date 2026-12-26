mkdir -p out; export OUT=$PWD/out; git log -1 --format='tete %h'
for g in $(seq $1 $2); do for p in vivres trancher assaut detour lampe dedale carmin; do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'node tools/sondes/juger-194.mjs $0 $1 --pousser --dire > $OUT/q-$0-$1.txt; grep "^{" $OUT/q-$0-$1.txt > $OUT/p-$0-$1.txt; grep "^  " $OUT/q-$0-$1.txt | sed "s/\\\\/ /g; s/\"/ /g; s/^ */{\"ecart\":\"/; s/$/\"}/" >> $OUT/p-$0-$1.txt'
cat out/p-*.txt > out/c-juger.jsonl
