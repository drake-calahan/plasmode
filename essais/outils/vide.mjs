// au premier pas compté de sa merci par la faim : son dernier flocon était-il encore plein au tic d'avant ? node vide.mjs <plan> <graine>
const R = process.env.RACINE ?? process.cwd() + '/';
const { partieEcranJ2 } = await import(R + 'tools/arene-ecran.mjs'), { mondeDe } = await import(R + 'src/jeu/partie.js'), { joueurDePlan } = await import(R + 'tools/sondes/plans-contact.mjs'), { assiegee } = await import(R + 'src/logique/traiter.js');
const [plan, graine] = [process.argv[2], +process.argv[3]]; let c0 = 0, s0 = false, dernier = null, depuis = -1;
const p = partieEcranJ2('contact', graine, { decider: joueurDePlan(plan), suivre: P => {
  const m = mondeDe(P), az = m.organismes[2]; if (!az || az.n === 0) return; const l = m.etatJ2.mercis.find(l => l.org === 2 && l.attaquant === 1), c = l === undefined ? 0 : l.fin >= 0 ? 6 : l.compte, s = assiegee(m, az);
  if (s && !s0) depuis = m.tic - 1; if (c > 0 && c0 === 0) dernier = { tic: m.tic - 1, depuis }; c0 = c; s0 = s;
} });
console.log(JSON.stringify({ plan, graine, etat: p.issue.etat, vide: dernier }));
