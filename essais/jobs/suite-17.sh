node --test --test-shard=17/18 "tests/**/*.test.mjs" > out/tout.txt 2>&1
grep -aE "^ *not ok|^# (tests|fail)" out/tout.txt > out/resume.txt
grep -aE -A14 "^ *not ok" out/tout.txt | grep -avE "duration_ms|^ *type:|^ *---" | cut -c1-240 | head -400 > out/c-detail.jsonl
