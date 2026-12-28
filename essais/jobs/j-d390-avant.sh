mkdir -p out av; D=$PWD
if [ avant = avant ]; then git fetch -q --depth 1 origin 710cc8435a66c305777ef4804a07b44eb9cce01d && git archive 710cc8435a66c305777ef4804a07b44eb9cce01d | tar -x -C av; cp tools/banc/jalon1.mjs av/tools/banc/; D=$PWD/av; fi
cd $D; npm i --no-save --no-audit --no-fund playwright@1.63.0 > /dev/null 2>&1; npx playwright install --with-deps chromium > /tmp/pw.txt 2>&1; tail -2 /tmp/pw.txt
timeout 1500 node tools/conteneur.mjs tools/banc/jalon1.mjs --images finies --largeur 390 --hauteur 844 --requete "mute&etape=j1-19&touch&doigt=390x844" > /tmp/j.txt 2>&1; echo "code $?"; tail -c 3000 /tmp/j.txt
cd - > /dev/null; mkdir -p out; grep '^{' /tmp/j.txt | tail -1 > out/c-j119-d390-avant.jsonl; [ -s out/c-j119-d390-avant.jsonl ] || tail -5 /tmp/j.txt > out/c-j119-d390-avant.jsonl; true
