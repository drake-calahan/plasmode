for p in attendre3 trancher assaut vivres attendre; do for g in $(seq 111 120); do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'node tools/sondes/plans-contact.mjs --graines $1 --plans $0 | grep "^{\"plan\"" > out/o-$0-$1.txt'
cat out/o-*.txt > out/c-plans-111-$(cat essais/nom).jsonl
