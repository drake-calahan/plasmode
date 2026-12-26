# gain199.sh <de> <a> [plans] [options] : 199-1, la ligne du gain contre le livre du monde, avant (l'écran joué par le septième joueur neuf, 86a410d9) et après (la tête) ; même juge, mêmes graines, mêmes parties
mkdir -p out; export OUT=$PWD/out OPT="$4"; A=$(cat essais/avant); git fetch -q --depth 1 origin $A; git worktree add -q --detach ../avant HEAD; git -C ../avant checkout -q $A -- src/interface; git log -1 --format='tete %h'
git -C ../avant diff --stat HEAD | tail -1
un() { v=$1; [ $v = avant ] && cd ../avant; node tools/sondes/juger-194.mjs $2 $3 --dire $OPT > $OUT/q-$v-$2-$3.txt; grep '^{"quoi"' $OUT/q-$v-$2-$3.txt | sed "s/^{/{\"v\":\"$v\",/" > $OUT/p-$v-$2-$3.txt; grep "^  " $OUT/q-$v-$2-$3.txt | sed "s/\\\\/ /g; s/\"/ /g; s/^ */{\"v\":\"$v\",\"ecart\":\"/; s/\$/\"}/" >> $OUT/p-$v-$2-$3.txt; }
export -f un
for g in $(seq $1 $2); do for p in ${3:-vivres trancher assaut ordres}; do for v in avant apres; do echo "$v $p $g"; done; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1 $2'
cat out/p-*.txt > out/c-gain.jsonl
