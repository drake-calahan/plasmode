# plans-171.sh <de> <a> : les cinq plans de Premier contact aux graines de..a, quatre parties à la fois ; une ligne JSON par partie dans out/c-plans-$V171.jsonl
for p in ${PLANS:-attendre3 trancher assaut vivres attendre}; do for g in $(seq $1 $2); do echo "$p $g"; done; done \
  | xargs -P 4 -L 1 bash -c 'node tools/sondes/plans-contact.mjs --graines $1 --plans $0 | grep "^{\"plan\"" >> out/c-plans-$V171.jsonl'
