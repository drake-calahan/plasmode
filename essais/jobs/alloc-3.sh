mkdir -p out v2; git fetch -q --depth 1 origin d4fdbbe855825156f3a68eb0fdd46b40d5bc0dd6 && git archive d4fdbbe855825156f3a68eb0fdd46b40d5bc0dd6 | tar -x -C v2; H=$PWD
cat > /tmp/m.mjs <<'M'
import { pathToFileURL } from 'node:url';
const { VARIANTES, mesurer } = await import(pathToFileURL(`${process.cwd()}/tools/balayage-allocations.mjs`).href);
for (const debut of [1000, 400]) for (const [nom, panneau, options] of VARIANTES) { const m = await mesurer(panneau, options, debut); console.log(JSON.stringify({ q: process.argv[2], nom, debut, octets: Math.round(m.parRedessin * 10) / 10, ramassages: m.ramassages, seuil: panneau ? 256 : 96 })); }
M
for q in A1 B1 B2 A2; do case $q in A*) cd $H/v2;; *) cd $H;; esac; node /tmp/m.mjs $q >> $H/out/c-alloc-3.jsonl 2> /tmp/err.txt || tail -3 /tmp/err.txt; node --test tests/ecran-allocations.test.mjs > /tmp/t.txt 2>&1; echo "$q $(grep -E '^# (pass|fail)' /tmp/t.txt | tr '\n' ' ')"; grep -E "^not ok|octets par redessin" /tmp/t.txt | cut -c1-250; done | tee $H/out/resume.txt
