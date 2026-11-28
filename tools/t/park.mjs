// libère la carte graphique : la fenêtre d'essai va sur une page vide (PARK=0 pour revenir au jeu)
export default async (a) => {
  await a.send('Page.navigate', { url: process.env.PARK === '0' ? 'http://127.0.0.1:47821/?mute=1' : 'about:blank' });
  await a.sleep(1500);
  return 'ok';
};
