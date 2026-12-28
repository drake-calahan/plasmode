// Aide des essais de la barre d'ordres (tâche S1-2c1) : une caméra d'Éveil à la disposition `d`, au palier `palier`, arrivée.
import { creerCamera, redimensionner, poserBoite, changerPalier, animer } from '../../src/interface/camera.js';
export function placerCamera(l, h, d, palier) {
  const c = creerCamera({ largeur: 104, hauteur: 104, j2: true });
  redimensionner(c, l, h, d.marges); poserBoite(c, { cx: 52, cy: 52, rayon: 50 });
  for (let k = 0; k < palier; k++) changerPalier(c, 1);
  for (let k = 0; k < 200; k++) animer(c, 0.05);
  return c;
}
