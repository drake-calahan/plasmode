cat > /tmp/auto.mjs <<'X'
const { partieEcranJ2 } = await import(process.cwd() + '/tools/arene-ecran.mjs'); const [, , nom, g] = process.argv, r = partieEcranJ2(nom, Number(g)); console.log(JSON.stringify({ q: process.env.Q, lieu: nom, graine: Number(g), gagne: r.gagne, tic: r.issue.tic, manques: r.manques, jouees: r.jouees, cellules: r.cellules }));
X
export Q=avec; seq 1 30 | xargs -P 4 -I{} bash -c 'node /tmp/auto.mjs contact {} > out/a-{}.txt'
sed -i 's/^export function redescendre(c) {/export function redescendre(c) { return c;/' src/interface/camera.js; git diff --stat; export Q=sans; seq 1 30 | xargs -P 4 -I{} bash -c 'node /tmp/auto.mjs contact {} > out/b-{}.txt'; cat out/a-*.txt out/b-*.txt > out/c-auto-contact.jsonl
