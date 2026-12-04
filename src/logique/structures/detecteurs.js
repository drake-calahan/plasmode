// PLASMODE v2 — structures du réseau : le registre des détecteurs, dans l'ordre des types (types.js). Chaque détecteur
// lit le graphe, le corps ou les gisements de l'organisme en cours (tableaux de travail X) et dépose ses candidats
// (candidats.js) ; il ne connaît ni les autres détecteurs ni le suivi. Ajouter un type : une entrée dans TYPES et sa
// fonction ici.

import { troncs, empreintes } from './lignes.js';
import { deltas } from './deltas.js';
import { boucles } from './mailles.js';
import { ponts, articulations, etoiles } from './coupes.js';
import { plexus, steiner } from './carrefours.js';
import { fragments, fronts, isthmes } from './tissus.js';
import { TYPES } from './types.js';

export const DETECTEURS = [troncs, deltas, boucles, ponts, articulations, plexus, fragments, fronts, steiner, etoiles, empreintes, isthmes];
if (DETECTEURS.length !== TYPES.length) throw new Error('structures : un détecteur par type');
