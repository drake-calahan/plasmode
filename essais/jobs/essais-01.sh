mkdir -p out
L=$(find tests -name '*.test.mjs' | sort | awk 'NR % 12 == 1')
node --test --test-concurrency=4 $L > out/tap-01.txt 2>&1
grep -E "^# (tests|pass|fail)|^not ok" out/tap-01.txt | tail -40
true
