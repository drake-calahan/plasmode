# Lot T3-3 : le dédale dit ce qui a compté (décisions 242 c, 243 et 245 b du cahier du J3)

## 1. « Ensuite : 7 S de moins par pouls, ce bras mangeait. »

L'aperçu de [Rétracter] répond en un pouls, comme avant : ce que le bras te rend, et « Ce bras te nourrit : ton Revenu baissera. » Pendant que tu lis, il continue derrière cette ligne, avec l'ordre puis sans lui, et la seconde ligne donne alors le nombre. Le jeu est en pause tant que l'aperçu est là : rien ne change dessous.

Trois formes :
- « Ensuite : 7 S de moins par pouls, ce bras mangeait. »
- « Ensuite : 3 S de moins par pouls. » : le bras ne mange pas, et te coûte quand même. T3-2 en comptait 13 sur 69 sans un mot ; c'est dit.
- rien, quand il ne coûte pas 1 S.

**La borne** : juste à 2 S près, 90 fois sur 100, un pouls après la fin de la fonte. 200 parties neuves, graines 3781 à 3820, cinq lieux ; relevé [t33-dit](releves/t33-dit.jsonl).

| la ligne | dite | juste à 2 S près | bon signe |
|---|---|---|---|
| « ce bras mangeait » | 109 | **104 (95 %)** | 107 |
| le bras ne mange pas | 32 | 30 | 31 |
| rien, le bras mange | 13 | 12 | |
| rien, il ne mange pas | 37 | 30 | |

- **Premier essai : 89 sur 98**, sur les graines 3741 à 3780, tout juste au-dessus de la borne. Il comptait au bout de 18 s ; un bras épais fond en 19 à 21 s, et sa chair brûlait encore. L'aperçu attend maintenant que tout ait fondu.
- **Ce que le nombre ne dit pas** : il vaut pour le pouls qui suit la fonte. Sur les six pouls d'après, la moyenne n'y reste à 2 S près qu'une fois sur deux (53 sur 114) ; elle garde son signe 106 fois sur 114.
- **Coût** : 134 ms en médiane, 312 au 95e centile, pris image par image dans le temps qui reste, comme pour la Morsure et le cœur.

## 2. La carte de fin et l'Objectif déplié

Avant, la carte disait la même phrase à toutes les parties gagnées, « Ton cœur de départ est sorti. », et le but à toutes les autres. Quatre joueurs neufs sur quatre ont répondu non à « t'a-t-elle dit ce qui a compté ? ».

**Gagnée** (une vraie partie, graine 62) :

> Ton cœur est sorti avec 3:35 d'avance.
> Ce qui a compté : l'allure de ton cœur.
> D'abord 1 pas toutes les 6 s : ton bras prenait le sucre.
> Puis 1 pas toutes les 2 s : tu as choisi [Garde Forte] quand il restait 7:26.

La dernière ligne peut être « ton bras est arrivé quand il restait 7:18 », ou la seule heure quand l'écran ne sait pas pourquoi. Une seule allure du départ à la sortie se dit en une ligne.

**Perdue** (la même graine, une Route trop courte) :

> Ton cœur n'est pas sorti à temps : il lui restait 55 pas.
> Ce qui a manqué : ton bras. Ton cœur l'a attendu 5:27.
> Pour gagner : mène une Route jusqu'à la sortie dès le début. Ton cœur la suit.

Ce qui a manqué est ce qui a coûté le plus de pas : un ordre, du temps, des ordres, ton bras, ton corps, ou l'allure. Chacun a son geste.

**Ton premier cœur mort** : « Ce qui a manqué : du sucre. Aucun flocon ne nourrissait ton corps depuis 2:21. » La carte disait d'abord, dans ma version d'essai, « garde un flocon relié à ton cœur » ; la mesure a donné mieux : ton premier flocon ne te nourrit plus après 1 700 tics au plus tard (1 579 à 1 689, vingt parties), et une Route menée jusqu'à la sortie en touche d'autres en chemin, 20 fois sur 20.

**L'Objectif déplié** dit le remède du cœur lent, « [Garde Forte] : il va plus vite tout de suite, ton bras pousse moins. », à côté de l'heure de sortie. Quand ton bras est au bout, il n'a plus de prix : « [Garde Forte] : ton bras est à la sortie, ton cœur ira plus vite. » Il se tait si ta Garde est déjà Forte.

**La mesure** : 460 parties, graines 3821 à 3840, « la route » et neuf façons de se tromper, avec quatre réglages de la Garde ; relevé [t33-fin](releves/t33-fin.jsonl).

| la carte dit | contre la partie |
|---|---|
| l'avance, l'heure de l'ordre, le temps sans but, le temps à attendre | vrai 460 fois |
| les deux allures, l'heure de [Garde Forte] | vrai 460 fois |
| les pas | à deux près, 456 fois ; à quatre près, toujours |
| ton premier cœur mort, faute de flocon | 22 morts sur 22 |

| le geste | ce qu'il donne |
|---|---|
| « mène une Route jusqu'à la sortie dès le début » | 20 gagnées sur 20 ; sans Route, 0 ; posée quatre minutes plus tard, 0 |
| « choisis [Garde Forte] quand ton cœur est lent » | 9 gagnées sur les 11 perdues par un bras qui mange, rejouées avec |

- **Corrigé en chemin** : quand ton corps se coupe, ton cœur change de morceau d'un coup, jusqu'à 80 cellules plus loin. La carte comptait ce saut pour des pas (25 parties), et nommait mal l'allure d'après (6).
- **Corrigé en chemin** : à la mort du cœur, la trame n'en dit plus rien ; la dernière image effaçait le compte, et la carte ne savait plus pourquoi.
- **Ce que la carte ne sait pas** : 33 parties gagnées sur 178 ont deux allures sans cause connue de l'écran. Elle donne l'heure, sans inventer de raison.
