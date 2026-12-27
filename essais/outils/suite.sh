# la suite entière d'un commit, en tranches : bash essais/outils/suite.sh COMMIT K N ; les échecs et leur cause dans out/resume.txt
C=$1; K=$2; N=$3; O=$PWD/out
git fetch -q --unshallow origin; git fetch -q origin $C && git worktree add -q --detach /tmp/autre $C || exit 1
cd /tmp/autre; if [ "$K" = 1 ]; then npm run verifier > $O/verifier.log 2>&1; echo "verifier code $?" >> $O/resume.txt; tail -5 $O/verifier.log >> $O/resume.txt; npm run construire > $O/construire.log 2>&1; echo "construire code $?" >> $O/resume.txt; fi
node --test --test-shard=$K/$N "tests/**/*.test.mjs" > $O/suite.tap 2>&1; echo "suite $K/$N code $?" >> $O/resume.txt
grep -E "^# (pass|fail|cancelled)" $O/suite.tap >> $O/resume.txt; awk '/^not ok/{p=1;n=0} p{print; n++} n>28{p=0} /^  \.\.\./{p=0}' $O/suite.tap | cut -c1-400 >> $O/resume.txt
