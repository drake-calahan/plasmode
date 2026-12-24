// PLASMODE v2 — la typographie des textes de l'écran (tâche S1-2c1). Fonctions pures.

/** Un texte dont aucune ligne ne commence par « ; », « : », « ! », « ? » ou « » » : leur espace devient insécable, celle d'après « « » aussi. */
export const insecable = t => t.replace(/ (?=[;:!?»])/g, '\u00a0').replace(/« /g, '«\u00a0');
