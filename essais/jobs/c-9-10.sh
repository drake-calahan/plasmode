printf '%s\n' "0 2" "1 2" "2 2" "3 2" "4 2" "0 1" "1 1" "2 1" "0 0" "1 0" "2 0" | xargs -P 4 -L 1 sh -c 'node tools/sondes/relier-s1.mjs --tenue --variante $0 --detour $1 --lieux contact --graines 9-10 --sortie out/c-tenue-$0-$1-contact-9-10.jsonl > /dev/null'
node tools/sondes/relier-s1.mjs --longueurs --lieux contact --graines 9-10 --sortie out/c-longueurs-contact-9-10.jsonl > /dev/null
