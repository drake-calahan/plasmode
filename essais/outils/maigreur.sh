mkdir -p out; export OUT=$PWD/out Q=$1
seq $2 $3 | xargs -P 4 -I{} bash -c 'node essais/outils/maigreur.mjs $Q {} --par=2 | grep "^{" > $OUT/p-$Q-{}.txt'
cat out/p-*.txt > out/c-maigre.jsonl
