// PLASMODE v2 — structures du réseau : les candidats d'une passe. Un détecteur pousse les cellules de l'empreinte dans
// la réserve cPool (pousser), puis dépose le candidat (deposer) : type, observation forte ou non (seuil d'entrée passé),
// clé d'appariement (le gisement d'un delta, sinon −1), classe, et ses attributs (X.cA, rangés dans l'ordre du registre
// des types). Tout est dans des tableaux typés de taille fixe : une réserve pleine est comptée, le candidat est
// abandonné, et le suivi n'annonce rien de neuf pour ce type à cette passe.

import { NA } from './types.js';

/** Ajoute la cellule i à l'empreinte du candidat en cours. */
export function pousser(X, i) { if (X.cPos < X.cPool.length) X.cPool[X.cPos++] = i; else X.cPleine = true; }

/** Dépose le candidat dont l'empreinte commence en `deb` ; rend son indice (attributs en X.cA[indice · NA + rang]) ou −1. */
export function deposer(X, type, fort, deb, cle, classe) {
  if (X.cPleine) { X.cPleine = false; X.cPos = deb; X.debordeCellulesCand++; X.debordeType[type] = 1; return -1; }
  const c = X.nCand2;
  if (c >= X.CC) { X.cPos = deb; X.debordeCandidats++; X.debordeType[type] = 1; return -1; }
  X.cType[c] = type; X.cFort[c] = fort ? 1 : 0; X.cDeb[c] = deb; X.cN[c] = X.cPos - deb; X.cCle[c] = cle; X.cClasse[c] = classe; X.cPris[c] = 0;
  const b = c * NA; for (let r = 0; r < NA; r++) X.cA[b + r] = 0;
  X.nCand2 = c + 1;
  return c;
}

/** Abandonne le candidat en cours (ses cellules sont rendues à la réserve). */
export function abandonner(X, deb) { X.cPos = deb; X.cPleine = false; }

/** Empreinte d'un segment : ses cellules. */
export function empreinteSegment(X, s) { const segCells = X.segCells; for (let c = X.scDeb[s]; c < X.scFin[s]; c++) pousser(X, segCells[c]); }
/** Empreinte d'un nœud : la cellule du centre d'un gisement, sinon sa cellule. */
export function empreinteNoeud(X, v) { pousser(X, X.nCell[v]); }

/** Dépose un candidat dont les `n` cellules sont déjà rangées en cPool[deb, deb + n[ (un bloc réservé par le détecteur). */
export function deposerBloc(X, type, fort, deb, n, cle, classe) {
  const c = X.nCand2;
  if (c >= X.CC) { X.debordeCandidats++; X.debordeType[type] = 1; return -1; }
  X.cType[c] = type; X.cFort[c] = fort ? 1 : 0; X.cDeb[c] = deb; X.cN[c] = n; X.cCle[c] = cle; X.cClasse[c] = classe; X.cPris[c] = 0;
  const b = c * NA; for (let r = 0; r < NA; r++) X.cA[b + r] = 0;
  X.nCand2 = c + 1;
  return c;
}
