// Peau, étape 8 : la page d'essai telle qu'un joueur la voit (sans ?auto) : un clic pose la cible de croissance.
//   powershell -ExecutionPolicy Bypass -File tools\banc.ps1 -Script tools\banc\peau-8-page.mjs -Page v2.html -Requete "mute"
//   téléphone presque carré : … -Requete "mute&touch&dpr=2.6" -Largeur 839 -Hauteur 802      (fenêtre utile 823 × 707)
// On clique (vrai clic de souris, par le protocole de Chrome) sur le grain le plus au nord-est, on vérifie que la cible est posée,
// on laisse pousser 25 s de jeu, puis on capture la page entière (boutons, aide et compteur compris).
// Captures : shots/peau-8-page-<profil>-0.jpg (juste après le clic), peau-8-page-<profil>-25.jpg (25 s plus tard).
import { outils } from './peau-outils.mjs';
export default async (a) => {
  const { ev, pret, erreurs, resume } = outils(a);
  if (!(await pret())) return { erreurs: await erreurs() };
  const out = { avant: await ev('(({ scripte, visee, cible }) => ({ scripte, visee, cible }))(__v2.info())') };
  await ev('__v2.sauter(40)');
  await ev('__v2.avancer(3)');
  // le grain visé, en pixels CSS de la page
  const [x, y] = await ev(`(() => { const g = __v2.scenario.grains[2], r = __v2.ren, c = r.canvas, k = c.clientWidth / c.width; const [sx, sy] = r.worldToScreen((g[0] + 0.5) * 8, (g[1] + 0.5) * 8); return [sx * k, sy * k]; })()`);
  out.clic = [Math.round(x), Math.round(y)];
  await a.click(x, y);
  await a.sleep(300);
  out.apres = await ev('(({ scripte, visee, cible }) => ({ scripte, visee, cible }))(__v2.info())');
  const profil = (await ev('__v2.info()')).profil;
  await ev('__v2.libre(true)');
  await a.sleep(500);
  await a.shot(`peau-8-page-${profil}-0`);
  await ev('__v2.avancer(25)');
  await ev('__v2.libre(true)');
  await a.sleep(500);
  await a.shot(`peau-8-page-${profil}-25`);
  out.etat = await resume();
  out.fenetre = await ev('[innerWidth, innerHeight, document.documentElement.scrollWidth, document.documentElement.scrollHeight]');
  out.erreurs = await erreurs();
  return out;
};
