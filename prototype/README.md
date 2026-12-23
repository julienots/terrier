# Terrier · Grandir

Version 2.0 d’un jeu de survie et de construction 3D en français, en solo ou à deux. La souche est le camp : on part chercher des matières dans un domaine de 540 unités de rayon, on les rapporte, on bâtit, et chaque nuit des bêtes viennent l’assiéger. La partie n’a pas de fin.

| Le camp le jour | Le siège |
|---|---|
| ![Un camp bâti autour de la souche](captures/camp-jour.jpg) | ![Les bêtes devant les palissades](captures/camp-siege.jpg) |
| **Bâtir** | **Les huit terres** |
| ![Le menu des pièces](captures/menu-batir.jpg) | ![Champignons lumineux sous les grands arbres](captures/bois-aux-lueurs.jpg) |

Le cahier des charges complet est dans [GRANDIR.md](../GRANDIR.md).

## Le camp

1. **Ramasser.** Maintenir le bouton doré devant un gisement. Le sac se vide tout seul en rentrant dans le périmètre de la souche. En cas de chute, la moitié du sac reste sur place.
2. **Bâtir.** Le marteau ouvre le menu du camp. L’établi vient en premier. Une pièce se pose librement autour de la souche, se tourne, se déplace gratuitement le jour et rend 75 % de son prix une fois démontée. Rester à côté d’un chantier l’accélère, à deux encore plus.
3. **Tenir la nuit.** Le guet annonce les côtés de l’attaque. Une journée dure 12 minutes et la nuit 4 au plus ; on peut l’appeler plus tôt depuis la souche. Chaque cinquième nuit est rouge et amène un chef, qui laisse un éclat de lune.
4. **Améliorer.** Le **Cœur** fixe le niveau maximal des pièces, élargit le périmètre et fait pousser la souche. Chaque pièce monte de niveau et change de dessin. L’équipement est commun aux deux renards.
5. **Recruter.** Le logis abrite des mulots porteurs qui ramassent et réparent. La caserne forme lanciers, archers et boucliers, qui tiennent un fanion ou suivent un renard.
6. **Voyager.** Chaque terre a sa matière rare. On peut la ramasser tout de suite ; allumer le fanal de la terre permet d’y envoyer des porteurs et d’y voyager.

Une nuit perdue n’arrête rien : le Cœur repart à moitié, un cinquième des matières communes est emporté et la nuit suivante est calme. La menace monte après les nuits faciles et attend quand le camp a souffert.

## Les huit terres

La Ronce étouffe le domaine. Pour chaque terre, allumer le **fanal**, trancher les **trois racines**, puis défier le **Cœur de ronce** : le premier accepte à partir du Cœur III, chacun des suivants demande un palier de plus. La Citerne et la Ronce mère demandent le Cœur XII. L’histoire a une fin, le camp non.

Pendant un duel, sauter les ondes, sortir des cercles et s’écarter des lignes. Frapper le Cœur quand il s’ouvre. Chaque défaite rend l’essai suivant un peu plus doux.

| Terre | Direction | Matière | Pouvoir |
|---|---|---|---|
| Prairie des Géants | Sud | Pétales | Monture scarabée |
| Verger tombé | Sud-est | Noyaux | 25 PV de plus |
| Étang des Voiliers | Est | Roseaux | Nage presque aussi rapide que la course |
| Cabane effondrée | Nord-est | Métal | Moitié plus de dégâts |
| Rempart de pierre | Nord | Pierre | Saut deux fois plus haut |
| Bois aux Lueurs | Nord-ouest | Lueur | Bêtes ralenties autour de soi |
| Bac à sable | Ouest | Verre | Sprint nettement plus rapide |
| Goûter oublié | Sud-ouest | Sucre | Blessures refermées deux fois plus vite |

Soixante-quatre **gouttes de rosée** cachées augmentent la vie.

## Jouer sur Android

L’APK 2.0 se construit avec le [guide Android](android/README.md). La [version 0.6](https://raw.githubusercontent.com/julienots/terrier/telechargement/Terrier-0.6.0.apk) reste en téléchargement tant que la 2.0 n’est pas signée avec la clé d’origine.

## Les quatre feux

Ces quatre lieux bordent le jardin de départ et sont accessibles dès la première journée.

1. Ouvrir la **Carte** et choisir **Moulin** au nord, **Serre** à l’est, **Verger** au sud ou **Carillon** à l’ouest. **Zoom centre** agrandit la partie d’origine du jardin.
2. Sprinter en poussant le joystick jusqu’au bord ou en maintenant **R** en avançant. L’eau et le transport du bouton ralentissent la marche.
3. Toucher **Allumer** au pied d’un brasero pour recevoir 12 bois et 12 graines. Chaque feu donne sa récompense une fois par jardin. **Rentrer** permet ensuite de regagner la souche depuis ce feu, même pendant un siège.
4. En duo, on peut se répartir les chemins. Les deux renards partagent les découvertes et les ressources. Seul celui qui choisit **Rentrer** est déplacé. Une fois les quatre feux allumés, la samare du Cœur II vole à 11 unités par seconde au lieu de 8,5.

Les deux renards roulent quand ils esquivent au sol, se baissent pour ramasser les ressources et fléchissent les jambes en atterrissant. Les araignées déplacent leurs huit pattes et les limaces ondulent. Les herbes plient au passage des renards. Les papillons laissent place aux lucioles à la nuit tombée. Au carillon, on entend les tubes résonner en s’approchant.

## Lancer le jeu

Avec Node.js 22 ou 24 et npm, depuis le dossier `prototype`, exécuter les commandes suivantes.

```sh
npm ci
npm start
```

Ouvrir [le jeu](http://localhost:3000/) dans un navigateur compatible WebGL 2. Le port se règle via la variable `PORT`. Le serveur prépare les ressources au démarrage. Le redémarrer pour prendre en compte des modifications.

- `npm run build` crée `dist/Terrier.html`, qui contient les polices, les textures, l’illustration d’accueil et le code du jeu. Ouvrir ce fichier dans un navigateur pour jouer en solo hors ligne. La conservation des sauvegardes locales dépend alors des autorisations de stockage du navigateur pour les fichiers.
- `npm test` exécute les scénarios de collecte, de construction, de coopération, de combat, de vol et de reprise des sauvegardes. Des robots jouent la grande quête entière et douze jours de camp. `npm test camp` lance seulement les tests du camp.

## Qualité d’image

**Pause → Qualité** permet de choisir le niveau de rendu. Le jeu mémorise ce réglage sur l’appareil quand le stockage local est disponible.

| Mode | Rendu |
|---|---|
| Léger | Définition et herbe réduites, fourrure et ombres allégées. Choix conseillé sur un téléphone d’entrée de gamme. |
| Équilibré | Ombres plus fines, fourrure plus dense, herbe jusqu’à l’horizon. Choix initial sur écran tactile. |
| Cinéma | Toute l’herbe, fourrure complète, ombres larges et effets les plus fins. |

Dans les trois modes, la définition baisse d’elle-même quand la cadence chute, puis remonte.

**Pause → Mode photo** ou **C** masque l’interface et place la caméra face au renard. Faire glisser le décor pour tourner, ajuster le zoom puis choisir **Photo** pour télécharger un PNG. **Retour**, **Échap** ou **C** rétablit la caméra. Le temps s’arrête en solo. En duo la partie continue pour les deux joueurs.

## Le chant du dé

- Toucher le **livre doré** ou appuyer sur **J**, puis sélectionner l’objectif pour guider la boussole. Le jour, ouvrir les deux vannes, près de la pelle et sur la berge. En duo, on peut se répartir les vannes.
- Une fois les deux roues en mouvement, rejoindre le dé à coudre. L’hôte peut y lancer une nuit spéciale, sans siège de la souche. Poser le bouton avant de sonner.
- Garder le dé dans son dos. Quand la trajectoire rouge apparaît, esquiver sur le côté. À l’arrêt, le bouton d’esquive choisit automatiquement une direction latérale pendant la charge. Après le choc contre le dé, la Baveuse reste vulnérable pendant quatre secondes. À partir de la moitié de sa vie, seules ces ouvertures permettent de la blesser. En cas d’échec, les vannes restent ouvertes.
- La victoire contre la Baveuse rapporte de l’humus et un éclat de lune.
- Le **Cœur II** donne la samare. Sur une des seize fleurs orange indiquées sur la carte, toucher **Décoller** puis diriger le vol avec le joystick. Ailleurs, sauter puis toucher **Planer** en l’air. **Replier** accélère la descente.


## Les fils du potager

1. Après le **Cœur II**, ouvrir le livre doré. Suivre la boussole vers l’est et tirer le ruban du sachet de graines pendant la journée.
2. Sur la fleur orange voisine, toucher **Décoller** puis relâcher le joystick. Le vent guide la samare vers l’anneau de la pince. On peut aussi diriger le vol. En cas de raté, revenir à la même fleur.
3. Rejoindre la grande carotte. L’hôte peut allumer le **fanal** pour attirer la Fileuse. Elle possède 360 PV en solo et 540 si les deux renards sont sur place. Sortir du cercle rouge avant son bond pour éviter 16 dégâts.
4. À mi-vie, s’approcher de chaque bobine et toucher **Couper** au sol. On peut se répartir les fils en duo. Frapper dès que la Fileuse tombe. Au bout de six secondes, elle retisse sa toile. En cas de défaite, la pince reste ouverte.
5. La victoire rapporte 14 humus et un éclat de lune.


## Le miroir de la mare

1. Dès le début, **Carte → Radeau** indique le ponton à l’ouest de la mare. Toucher **Lever** pour détacher la feuille puis **Monter**. Si la feuille est loin et vide, la rappeler au ponton.
2. Le premier renard à bord pilote au joystick. Le second peut pousser son joystick pour ramer. La vitesse passe de 3 à 5 hauteurs de personnage par seconde. Si le pilote descend ou quitte le groupe, son partenaire prend la barre.
3. Aller vers le bouchon à l’est. Toucher **Prendre** pour récupérer le miroir puis **Descendre**. Le miroir s’installe près de la soucoupe au sud.
4. Une fois la Fileuse vaincue, l’hôte peut appeler le Bourdon noir près de la soucoupe. Le gardien a 480 PV en solo et 720 à deux sur place.
5. Le cercle rouge marque chaque impact 1,2 seconde à l’avance. Sortir du cercle pour éviter 18 dégâts. Après trois piqués, rejoindre le miroir et toucher **Tourner**. Le Bourdon reste à terre pendant cinq secondes. À mi-vie, seules ces ouvertures permettent de lui faire perdre des PV. À deux, l’un peut faire pivoter le miroir pendant que l’autre attend au point de chute. La victoire rapporte la note de la mare, 18 graines et 6 humus.


## Commandes

| Action | Téléphone en paysage | Clavier et souris |
|---|---|---|
| Marcher | Joystick gauche | ZQSD, WASD ou flèches |
| Sprinter | Pousser le joystick jusqu’au bord | Maintenir R en avançant |
| Regarder | Faire glisser le décor | Cliquer et faire glisser |
| Agir | Bouton doré | E |
| Sauter | Bouton doré hors interaction | Espace |
| Attaquer | Épée, maintien possible | F |
| Ouvrir le camp | Marteau, près de la souche | B |
| Tourner et poser une pièce | Boutons du bandeau | T, G ou molette, puis E |
| Manger | Champignon, si blessé | X |
| Esquiver | Spirale | Maj |
| Lire le carnet | Livre en haut à droite | J |
| Ouvrir la carte | Carte en haut à droite | M |
| Centrer le prochain objectif | Toucher la flèche dorée | Cliquer sur la flèche |
| Signaler sa position | Groupe puis Signaler | P |
| Monter ou descendre du scarabée | Scarabée, après la Prairie | V |
| Pause | Deux barres | Échap |

Sur la carte, toucher un feu, une note, une goutte, une fleur ou la maison pour orienter la boussole. La distance s’affiche en hauteurs de personnage, abrégées H.

## Deux appareils

### Deux téléphones Android

Ouvrir **Duo Wi-Fi** sur les deux téléphones connectés au même réseau privé. Le premier choisit **Héberger mon jardin** et le second entre les 11 chiffres puis touche **Rejoindre**. En cours de partie, **Groupe → Créer le code** ouvre aussi le jardin. La flèche sous les boutons de droite indique la direction, la distance et la santé du partenaire. La toucher pour centrer la caméra. Voir le [guide Android](android/README.md) pour les limites réseau et les sauvegardes.

### Deux navigateurs

Les deux navigateurs doivent pouvoir atteindre la même instance du serveur. Sur un Wi-Fi de confiance, ouvrir sur chaque appareil l’adresse locale de l’ordinateur suivie du port 3000. Sur un service hébergé, le relais utilise le même domaine et le chemin WebSocket `/duo`. Un aperçu privé nécessite les droits d’accès correspondants, même si on connaît le code du jardin.

L’hôte lance la partie, ouvre **Groupe** et sélectionne **Créer le code**. Le second joueur choisit **Rejoindre** à l’accueil puis saisit les six chiffres. Il peut revenir avec le même code tant que l’hôte conserve la session ouverte. Le code donne accès au personnage Brume et au stock commun. Le partager uniquement avec son partenaire.

L’hôte simule les deux personnages, les constructions et la nuit. Le serveur transfère les entrées de l’invité et les états calculés par l’hôte. Quitter en tant qu’invité libère la seconde place. Fermer le jeu de l’hôte interrompt la session. La partie reprend depuis la sauvegarde du navigateur de l’hôte, mise à jour toutes les deux secondes et lors d’une sortie normale. Les menus suspendent uniquement le jeu solo.

Les sauvegardes 0.1 à 1.1 du même navigateur et de la même adresse conservent leurs ressources, leurs notes et leurs constructions, qui deviennent de vraies pièces du camp. Les joueurs venant de la version 0.1 ont toujours les deux vannes et le duel à faire, même si la note du dé était déjà acquise. Les notes du potager et de la mare déjà gagnées sont conservées. Les deux joueurs doivent charger la même version du jeu.

## Limites de cette version

Le prototype web utilise Three.js et un petit relais Node.js. Le projet Unity natif, les comptes et sauvegardes cloud, la reconnexion automatique et les protections d’un service en production restent à développer.

Le jeu a été vérifié dans Chromium avec un rendu logiciel. La cadence, la chauffe et le toucher restent à mesurer sur de vrais téléphones.

Les objets et matières scannés sont [crédités ici](textures/credits.md). Les corps animés viennent de `tools/beasts.py`. Le monde est dans `src/lands.js`, `src/scenery.js`, `src/trees.js`, `src/grass.js`, `src/ground.js` et `src/water.js`, l’image dans `src/view.js`, `src/post.js`, `src/sky.js`, `src/air.js` et `src/matter.js`, la grande quête dans `src/saga.js`, `src/sagaview.js` et `src/story.js`. Le camp est dans `src/base.js` et `src/plans.js` pour les règles, `src/pieces.js` et `src/fort.js` pour l’image, `src/basemenu.js` et `src/placing.js` pour les menus. Les règles partagées sont dans `src/world.js`, `src/game.js` et `src/guardian.js`. Les polices Fraunces et Nunito ainsi que Three.js sont accompagnées de leurs licences dans le fichier généré.
