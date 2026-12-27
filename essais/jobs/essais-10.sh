mkdir -p out
L=$(find tests -name '*.test.mjs' | sort | awk 'NR % 12 == 10')
node --test --test-concurrency=4 $L > out/tap-10.txt 2>&1
grep -E "^# (tests|pass|fail)|^not ok" out/tap-10.txt | tail -40
true
