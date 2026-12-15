// Peau : le sens du flux se lit-il sur le gros de la matière, au rythme du pouls (2c) ?
//   ordinateur : powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-flux.mjs -Page v2.html -Requete "mute"
//   téléphone  : … -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802
//   essais de réglages : &essais=defaut|biaisFlux=0.6,biais=1 (des jeux de réglages séparés par |, chacun « clé=valeur,… »)
// À t = 300 et 577 s (partie de référence), la peau installée 4 s : un battement entier (6 s) en quatre quarts ; à chaque quart,
// __v2.courant(90) : déplacement moyen des agents de transport le long du flux net de leur cellule (unités/s, positif vers l'aval),
// pour le gros des agents et pour les porteurs de grains de lumière. On en tire, sur le battement : la vitesse nette (moyenne des
// quarts), l'aller (le plus fort quart vers l'aval), le retour (le plus fort quart vers l'amont, négatif s'il y en a un) et la part
// nette = vitesse nette / moyenne des |quarts| (1 : tout va vers l'aval ; 0 : va-et-vient sans avancer).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume, aller } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const q = new URLSearchParams(await a.eval('location.search'));
  const essais = (q.get('essais') || 'defaut').split('|').map(j => Object.fromEntries(j.split(',').filter(kv => kv.includes('=')).map(kv => [kv.split('=')[0], Number(kv.split('=')[1])])));
  const instants = (q.get('instants') || '300,577').split(',').map(Number);
  await ev('__v2.recommencer(true)');
  const out = { instants: {} };
  for (const t of instants) {
    await aller(t, 4);
    const o = out.instants[t] = { etat: await resume(), essais: [] };
    for (const e of essais) {
      await ev('__v2.defaut()'); await ev(`__v2.regler(${JSON.stringify(e)})`);
      const n = await ev(`Math.round((((0 - __v2.peau.phase) % 1 + 1) % 1) * 360)`);
      if (n > 0) await ev(`__v2.avancer(${n} / 60)`);
      const quarts = [];
      for (let k = 0; k < 4; k++) quarts.push(await ev('__v2.courant(90)'));
      const bilan = cle => { const v = quarts.map(x => x[cle]), net = v.reduce((s, x) => s + x, 0) / 4, abs = v.reduce((s, x) => s + Math.abs(x), 0) / 4;
        return { quarts: v, net: +net.toFixed(2), aller: Math.max(...v), retour: Math.min(...v), partNette: +(net / Math.max(1e-6, abs)).toFixed(2) }; };
      o.essais.push({ reglages: e, phases: quarts.map(x => x.phase), agents: bilan('agents'), porteurs: bilan('porteurs'), n: quarts.map(x => x.n) });
    }
  }
  await ev('__v2.defaut()');
  out.erreurs = await erreurs();
  return out;
};
