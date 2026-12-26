# paires.sh <quoi> <de> <a> [plans] : les mêmes graines dans les deux copies, la version en ligne (aa27cf0a, ../base) et la tête réunie (.), quatre parties à la fois ; une ligne JSON par partie
R=$(cat essais/base); git fetch -q --depth 1 origin $R && git worktree add -q --detach ../base $R; git -C ../base log -1 --format='base %h'; git log -1 --format='reunie %h'
quoi=$1; de=$2; a=$3; plans=${4:-attendre3 trancher assaut vivres attendre ordres}; export OUT=$PWD/out
jouer() { v=$1; q=$2; p=$3; g=$4; [ $v = base ] && cd ../base
  case $q in
    plans) node tools/sondes/plans-contact.mjs --graines $g --plans $p | grep '^{"plan"' | sed "s/^{/{\"v\":\"$v\",/" > $OUT/p-$v-$p-$g.txt;;
    ecran) node tools/sondes/merci-contact-v1.mjs --graines $g --joueurs ecran --json | grep '^{' | sed "s/^{/{\"v\":\"$v\",/" > $OUT/p-$v-$p-$g.txt;;
    j238) node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines $g-$g --sortie $OUT/j-$v-$g.jsonl > /dev/null; sed "s/^{/{\"v\":\"$v\",/" $OUT/j-$v-$g.jsonl > $OUT/p-$v-$p-$g.txt;;
  esac; }
export -f jouer
[ $quoi = plans ] || plans=x
for g in $(seq $de $a); do for p in $plans; do for v in base reunie; do echo "$v $quoi $p $g"; done; done; done | xargs -P 4 -L 1 bash -c 'jouer $0 $1 $2 $3'
cat out/p-*.txt > out/c-$quoi.jsonl
