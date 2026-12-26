# phrases.sh <verite|juger> <de> <a> : une partie par processus, quatre à la fois, une ligne JSON par partie
quoi=$1; export OUT=$PWD/out; git log -1 --format='tete %h'
un() { case $1 in
  verite) node tools/sondes/verite-194.mjs --graines $3-$3 --plans $2;;
  juger) node tools/sondes/juger-194.mjs $2 $3-$3 --dire;;
esac | grep '^{' > $OUT/p-$1-$2-$3.txt; }
export -f un
[ $quoi = verite ] && l="attendre attendre3 vivres trancher assaut" || l="vivres trancher assaut detour lampe dedale carmin"
for g in $(seq $2 $3); do for p in $l; do echo "$quoi $p $g"; done; done | xargs -P 4 -L 1 bash -c 'un $0 $1 $2'
cat out/p-*.txt > out/c-$quoi.jsonl
