mkdir -p out
(for g in $(seq 3681 3700); do for x in moyenne forte faible puis; do echo "$g $x"; done; done) | xargs -P 4 -L 1 bash -c 'node tools/sondes/allure-t31.mjs $0-$0 --gardes $1 > out/p-$0-$1.txt'
cat out/p-*.txt > out/c-allure.jsonl
