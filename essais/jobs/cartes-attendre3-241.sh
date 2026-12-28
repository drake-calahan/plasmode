cat > tools/sondes/cartes-tmp.mjs <<'FIN_JS'
await import('../../tests/aides/contact-avant-253.mjs');
const { jouer, juger } = await import('./verite-194.mjs');
const [plan, a, b] = process.argv.slice(2); for (let g = +a; g <= +b; g++) { const p = jouer(plan, g), F = p.faits; console.log(JSON.stringify({ plan, g, faux: juger(p).length, carte: p.carte, vaines: F.vaines.slice(-4), k: F.pas[F.faim.lastIndexOf(0) + 1] })); }
FIN_JS
mkdir -p out; seq 241 280 | xargs -P 4 -I{} bash -c 'node tools/sondes/cartes-tmp.mjs attendre3 {} {} > out/l-{}.txt'; cat out/l-*.txt > out/c-e2-cartes-attendre3-241.jsonl; wc -l out/c-e2-cartes-attendre3-241.jsonl
