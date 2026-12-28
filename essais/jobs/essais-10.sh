mkdir -p out
L=$(find tests -name '*.test.mjs' | sort | awk 'NR % 12 == 10')
node --test --test-concurrency=4 $L > out/tap-10.txt 2>&1
grep -E "^not ok|^# (tests|pass|fail)" out/tap-10.txt > out/resume.txt
awk '/^not ok/{n=12} n>0{print; n--}' out/tap-10.txt | grep -E "location|error|^    [+-] |^    " | cut -c1-220 | head -60 >> out/resume.txt
awk '/^ok|^not ok/{l=$0} /^  duration_ms/{if ($2 > 20000) print "LENT", int($2/1000), l}' out/tap-10.txt | cut -c1-160 >> out/resume.txt
true
