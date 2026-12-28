// arene-278.mjs <dépôt> <A> <B> <pas> <nom> : le Scripté à l'écran, Premier contact, graines A, A + pas… jusqu'à B ; une ligne par partie
const [d, a, b, pas, nom] = process.argv.slice(2), { partieEcranJ2 } = await import(`${d}/tools/arene-ecran.mjs`);
for (let g = +a; g <= +b; g += +pas) { const r = partieEcranJ2('contact', g); console.log(JSON.stringify({ nom, graine: g, gagne: r.gagne, ...r.issue })); }
