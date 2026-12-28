mkdir -p out v2; git fetch -q --depth 1 origin d4fdbbe855825156f3a68eb0fdd46b40d5bc0dd6 && git archive d4fdbbe855825156f3a68eb0fdd46b40d5bc0dd6 | tar -x -C v2
cat > /tmp/s.mjs <<'M'
import { pathToFileURL } from 'node:url';
const { partieEcranJ2 } = await import(pathToFileURL(process.cwd() + '/tools/arene-ecran.mjs').href), [regle, lieu, g] = process.argv.slice(2), r = partieEcranJ2(lieu, +g);
console.log(JSON.stringify({ regle, lieu, graine: +g, gagne: r.gagne, tic: r.issue.tic, cause: r.issue.cause ?? null, decidees: r.decidees, jouees: r.jouees, manques: r.manques, refus: r.refus }));
M
seq 76 100 | xargs -P 4 -I{} bash -c "node /tmp/s.mjs apres contact {} > out/n-{}.txt 2>&1; cd v2; node /tmp/s.mjs v2 contact {} > ../out/a-{}.txt 2>&1"
grep -h '^{' out/n-*.txt out/a-*.txt > out/c-scripte-contact-76.jsonl; wc -l out/c-*.jsonl; grep -Lh '^{' out/*.txt | head -3
