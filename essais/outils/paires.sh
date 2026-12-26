# paires.sh <de> <a> <plans> : second-203 avec ses rejeux sans second cœur, quatre parties à la fois
mkdir -p out; export OUT=$PWD/out; git log -1 --format='tete %h'
un() { node tools/sondes/second-203.mjs --graines $2-$2 --plans $1 --paires > $OUT/p-$1-$2.txt; }
export -f un
for g in $(seq $1 $2); do for p in $3; do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1'
cat out/p-*.txt > out/c-second.jsonl
