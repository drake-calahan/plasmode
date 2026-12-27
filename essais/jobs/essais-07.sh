mkdir -p out
L=$(find tests -name '*.test.mjs' | sort | awk 'NR % 12 == 7')
node --test --test-concurrency=4 $L > out/tap-07.txt 2>&1
grep -E "^# (tests|pass|fail)|^not ok" out/tap-07.txt | tail -40
true
