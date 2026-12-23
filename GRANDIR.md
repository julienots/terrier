# Terrier 2.0 « Grandir »

Prompt de production et cahier des charges. Ce document remplace la partie « progression » des versions 1.x. La vision d’origine reste dans `PROMPT.md`.

## 1. Le prompt

Fabrique un jeu de survie et de construction en monde ouvert pour deux renards hauts comme un pouce. Le cœur du jeu est la souche creuse : on part chercher des ressources dans un domaine de plus d’un kilomètre à l’échelle des renards, on les rapporte, on bâtit et on améliore ensemble, et chaque nuit des bêtes viennent assiéger ce qu’on a construit. Rien ne se termine en une demi-heure. Après trente jours il reste des étages à ouvrir, après cent jours la souche continue de pousser et les nuits de durcir. Tout ce qu’on améliore se voit : la souche monte, les palissades épaississent, les tourelles changent de forme, les ouvriers se croisent sur les sentiers. Les deux joueurs partagent la même réserve et ont exactement les mêmes droits. Aucune forme cubique : des courbes, de l’écorce, des objets récupérés, des coutures et des lumières chaudes.

## 2. La boucle

| Durée | Ce que l’on fait |
|---|---|
| 30 secondes | Repérer un gisement, le ramasser, sentir le sac se remplir |
| 5 minutes | Un aller-retour : partir, remplir le sac, éviter ou battre une meute, déposer, poser ou améliorer une pièce |
| Une journée (16 min, moins si on appelle la nuit) | Préparer le côté annoncé par le guet, tenir la nuit, réparer, choisir le prochain chantier |
| Une semaine de jeu | Changer de palier, ouvrir une terre et sa matière rare, spécialiser l’équipage |
| Des dizaines d’heures | Douze paliers, huit terres, la Ronce mère, puis les cernes sans fin |

Rythme mesuré avec un robot qui bâtit bien et abrège ses journées : palier 2 après la première nuit, palier 5 vers le douzième jour, palier 8 vers le vingt-cinquième, palier 12 vers le quarante-cinquième, soit sept à huit heures de jeu. Un joueur moins régulier met environ une fois et demie plus de temps. Ensuite chaque cerne coûte 15 % de plus que le précédent, sans plafond.

## 3. Ressources

- **Le sac.** Chaque renard porte une charge limitée. Entrer dans le périmètre de la souche la dépose. À terre, la moitié du sac reste sur place dans un baluchon qu’on peut revenir chercher.
- **La réserve.** Commune, avec un plafond par matière que les réserves construites relèvent.
- **Communes** : bois, fibres, graines, humus, partout.
- **Rares, une par terre** : pétales (Prairie), noyaux (Verger), roseaux (Étang), métal (Cabane), pierre (Rempart), lueur (Lueurs), verre (Sable), sucre (Goûter). On les ramasse sans avoir libéré la terre : c’est le voyage qui coûte.
- **Fabriquées** : corde, champignons, miellat, cire, rivets.
- **Gagnées au combat** : épines la nuit, éclats de lune lors des nuits rouges.

## 4. La base

1. Placement libre dans le périmètre, au dixième d’unité, avec rotation. Les palissades s’accrochent bout à bout pour dessiner des courbes.
2. Vingt sortes de pièces : établi, réserve, âtre, logis, caserne, potager, champignonnière, élevage de pucerons, ruche, forge, palissade, fosse de bardane, tourelle, lanterne à lucioles, fronde géante, loupe solaire, et le décor (lampion, fanion, pot fleuri, banc).
3. Niveau maximal d’une pièce : le palier du Cœur. Chaque niveau change le dessin.
4. Un chantier prend du temps. Un renard à côté l’accélère, deux renards l’accélèrent encore.
5. Déplacer est gratuit le jour. Démonter rend 75 %.
6. Le Cœur : chaque palier élargit le périmètre, fait pousser la souche et ouvre des pièces.
7. Une pièce à zéro reste en ruine jusqu’à sa réparation. On ne la perd jamais.

## 5. La nuit

- Le guet annonce au matin de quels côtés la nuit viendra. Le HUD et la carte le montrent.
- Deux à cinq vagues, composées avec un budget qui suit la menace. La menace monte d’un cran après une nuit gagnée sans gros dégâts, reste la même quand la base a souffert, redescend de deux après une défaite, et ne dépasse jamais cinq fois le palier plus deux : la difficulté suit le niveau réel des deux joueurs.
- Bêtes : ronceau, araignée, limace, guêpe noire (vole), mille-pattes (blindé), ronceau géant (casse les murs).
- Chaque cinquième nuit est rouge : un chef arrive avec la dernière vague et laisse un éclat de lune.
- Les bêtes cherchent leur chemin entre les pièces et attaquent celle qui coûte le moins à percer. Un tracé de murs a donc un sens.
- Si personne n’est là, la souche se défend seule contre une attaque réduite de moitié. Depuis n’importe où, au crépuscule, on peut rentrer d’un geste.
- Défaite : le Cœur repart à la moitié, un cinquième des matières communes est emporté, la nuit suivante est calme. La partie continue.

## 6. L’équipage

- **Petites mains** (mulots porteurs) : affectées à une matière ou à l’entretien. Une matière rare demande que le fanal de sa terre soit allumé.
- **Garnison** (mulots) : lancier, archer, bouclier. Ils tiennent le fanion que l’on plante, ou suivent un renard. À terre, ils reviennent à l’aube.

## 7. Progression longue

- **Équipement** en douze niveaux et plus : aiguille, fronde, manteau, sac, serpe, bottes.
- **Savoirs** : neuf branches de dix rangs, payées en éclats de lune.
- **Contrats** : trois à la fois, renouvelés chaque matin.
- **Confort** : le décor augmente la récolte.
- **Les huit terres** : défier le Cœur de ronce suivant demande un palier de plus à la souche. La Citerne demande le palier 12.

## 8. Duo

Même réserve, mêmes droits pour bâtir, améliorer, commander. Chantiers accélérés à deux. L’état complet tient dans un message de moins de 32 Ko, même avec une base pleine. L’hôte garde la sauvegarde. Le duo passe par l’APK (Wi-Fi) ou le serveur local, pas par la page web.

## 9. Interface

- Un marteau sur le HUD dès qu’on est chez soi. Menu en cinq onglets : Souche, Bâtir, Équipement, Équipage, Savoirs.
- Mode pose : la pièce apparaît devant le renard, trois boutons, vert ou rouge selon la place.
- Près d’une pièce, le bouton doré ouvre sa fiche : niveau, ce que le suivant change, prix, réparer, déplacer, démonter.
- Tout bouton fait au moins 48 px au doigt. Écrans vérifiés : 360×640, 390×844, 412×915, 640×360, 844×390.

## 10. Recette

| Point | Preuve attendue |
|---|---|
| Aucune impasse de progression | Robot sur plus de cinquante jours, et prix de chaque palier payable jusqu’au soixantième |
| Durée | Jours et heures par palier, mesurés |
| Anciennes sauvegardes | Test de migration depuis les versions 1 à 6 |
| Duo | Deux navigateurs, un invité qui bâtit, taille du message avec une base pleine |
| Images par seconde | Temps processeur et nombre d’appels avec une base pleine |
| Visuel | Captures de chaque pièce à plusieurs niveaux, du siège, du menu sur cinq écrans |
| Téléphone réel | À faire par le développeur, non simulable ici |
