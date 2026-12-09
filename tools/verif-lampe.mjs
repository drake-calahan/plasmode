// PLASMODE v2 — la vérification de La lampe avant toute batterie (cahier du jalon 2, § 7.7, tâche 7, seconde partie ;
// § 4.5 ; § 0.7, décisions 25, 28 et 29). Souche neutre : les essais de tests/verif-lampe.test.mjs sont écrits avant le
// code.
export const DONNEES_BASE = null;
export const PLACES_OUEST = [];
export const TABLE_SANS_VERIFICATION = 0;
export function donneesEssai() { return null; }
export function distanceChanfrein() { return 0; }
export function placeValide() { return { tient: false }; }
export function regionOuest() { return []; }
export function verdictLampe() { return { passe: false, tient: {}, manques: [] }; }
export function prochainEssai() { return { action: null }; }
export function projeter() { return 0; }
export function heuresEssai() { return 0; }
export function scoreLieu() { return 0; }
export function nicheCuriosite() { return { passe: false }; }
export function jouerLampe() { return null; }
