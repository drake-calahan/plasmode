# mutations.sh <fichier> <part> <parts> [filtre] : quatre copies jetables, chacune ses mutations ; une ligne par mutation
f=$1; p=$2; n=$3; filtre=${4:-.}
node tools/sondes/$f.mjs . --verifier --json | jq -r .id | grep -E "$filtre" | awk -v p=$p -v n=$n 'NR % n == p' > ids.txt; wc -l ids.txt
for k in 0 1 2 3; do ids=$(awk -v k=$k 'NR % 4 == k' ids.txt | paste -sd,); [ -z "$ids" ] && continue
  mkdir ../m$k; tar cf - --exclude=.git --exclude=out . | tar xf - -C ../m$k; node tools/sondes/$f.mjs ../m$k --json --seules=$ids > out/m-$k.jsonl & done; wait
cat out/m-*.jsonl > out/c-$f.jsonl
