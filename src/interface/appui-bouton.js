// PLASMODE v2 — un bouton de l'écran sous un doigt (décision 245 c du cahier du J3, § 0.127, lot T2b-17) : un toucher bref le presse, un appui long le lit et ne le presse jamais, comme sur la carte.
// La souris et le clavier le pressent toujours. Les boutons de hud.js, d'ecran-j2.js et de barre.js passent tous par ici. Le contrôle tient l'instant de l'appui (controle.js, appuyer, lacher, aEteLu) et
// dit ce que le bouton fait à la ligne des réponses. Avant, un joueur qui lisait « Franc » du doigt l'avait choisi, et verrouillé trente secondes.

// une carte pleine (le titre, la fin, les gestes) couvre la ligne où l'écran répond : ses boutons se pressent, longs ou brefs
const surCarte = b => typeof b.closest === 'function' && b.closest('.cartePleine') !== null;

/** Branche `action` sur le bouton `b`. `b.lireHud`, posé par qui le crée : ce que l'appui long en dit ; sans lui, son nom. */
export function presser(b, controle, action) {
  b.addEventListener('pointerdown', ev => { if (ev?.pointerType === 'touch' && !surCarte(b)) controle?.appuyer?.(b, ev.timeStamp); });
  b.addEventListener('pointerup', ev => controle?.lacher?.(b, ev?.timeStamp));
  b.addEventListener('pointercancel', ev => controle?.lacher?.(b, ev?.timeStamp));
  b.addEventListener('click', ev => {
    if (ev && typeof ev.preventDefault === 'function') ev.preventDefault(); if (typeof b.blur === 'function') b.blur();
    if (controle?.aEteLu?.(b) !== true) action();
  });
}
/** Le nom d'un bouton : celui qu'il donne à un lecteur d'écran, sinon ses mots. */
export const nomDuBouton = b => String(b.getAttribute?.('aria-label') ?? b.textContent ?? '').trim();
