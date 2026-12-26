// empreintes.mjs <racine> : l'empreinte de fin de partie de cinq lieux, joués par l'automate de l'écran
const { partieEcranJ2 } = await import(new URL('tools/arene-ecran.mjs', `file://${process.argv[2]}/`));
for (const lieu of ['contact', 'detour', 'lampe', 'dedale', 'carmin']) for (const g of [1, 2, 3]) { const p = partieEcranJ2(lieu, g); console.log(JSON.stringify({ lieu, graine: g, issue: p.issue, cellules: p.cellules, empreinte: p.empreinte })); }
