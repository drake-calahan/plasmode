// PLASMODE v2 — la typographie des textes de l'écran (tâche S1-2c1). Fonctions pures.

/** Les textes déjà mis en forme (S1-2c2, décision 166 g) : l'écran réécrit les mêmes à chaque image, sans allouer. */
const FAITS = new Map(), PLACE = 2000;

/** Un texte dont aucune ligne ne commence par « ; », « : », « ! », « ? » ou « » » : leur espace devient insécable, celle d'après « « » aussi. */
export function insecable(t) {
  if (typeof t !== 'string') return t;
  let r = FAITS.get(t);
  if (r === undefined) {
    r = t.replace(/ (?=[;:!?»])/g, '\u00a0').replace(/« /g, '«\u00a0');
    if (FAITS.size >= PLACE) FAITS.clear();
    FAITS.set(t, r);
  }
  return r;
}
