# un vingtième de la suite des essais
find tests -name '*.test.mjs' | sort | awk 'NR % 20 == 14' > /tmp/liste.txt
node --test --test-reporter=tap --test-concurrency=3 $(cat /tmp/liste.txt) > out/suite.txt 2>&1
{ grep -E '^ *not ok|^# (tests|pass|fail)' out/suite.txt | cut -c1-300; grep -E "^ +(error|location):" out/suite.txt | cut -c1-400; } > out/resume.txt
