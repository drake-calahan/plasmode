# juge.sh <de> <a> : 211 (d), lot T2b-1d ; les trois joueurs qui poussent, règle contre règle d'avant (essais/base, v2 = f1d0b5ea), puis les bornes de 191 (d) sur les mêmes graines ; quatre parties à la fois
R=$(cat essais/base); git fetch -q --depth 1 origin $R && git worktree add -q --detach ../base $R; git -C ../base log -1 --format='base %h'; git log -1 --format='essais %h'
cp tools/sondes/poussee-211.mjs ../base/tools/sondes/; diff -rq src ../base/src
de=$1; a=$2; export OUT=$PWD/out
jouer() { v=$1; p=$2; g=$3
  case $v in
    juge) node essais/outils/juge.mjs $p $g > $OUT/j-${p/:/_}-$g.txt;;
    copies) node essais/outils/juge.mjs copies:$p $g > $OUT/k-$p-$g.txt;;
    *) [ $v = base ] && cd ../base; node tools/sondes/plans-contact.mjs --graines $g-$g --plans $p | grep '^{"plan"' | sed "s/^{/{\"v\":\"$v\",/" > $OUT/p-$v-$p-$g.txt;;
  esac; }
export -f jouer
{ for g in $(seq $de $a); do
    for p in vivres+ trancher+ assaut; do echo "juge $p $g"; done
    for p in vivres ordres trancher attendre3 attendre assaut; do for v in base reunie; do echo "$v $p $g"; done; done
    [ $g -le 2660 ] && for p in trancher vivres; do echo "copies $p $g"; done
  done; } | xargs -P 4 -L 1 bash -c 'jouer $0 $1 $2'
cat out/j-*.txt > out/c-juge.jsonl; cat out/p-*.txt > out/c-plans.jsonl; cat out/k-*.txt > out/c-copies.jsonl 2>/dev/null; wc -l out/c-*.jsonl
