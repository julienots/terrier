# Terrier · Les sept notes

Prototype 0.6 d’un jeu d’aventure 3D en français. Les onze lieux du jardin sont accessibles à pied dès le départ, sans transition entre les zones. La quête **Le chant du dé** débloque la première amélioration du Cœur et le vol en samare. On peut explorer librement et défendre la souche avant ou après le duel.

## Jouer sur Android

[**Télécharger l’APK Android · solo et duo Wi-Fi**](https://raw.githubusercontent.com/julienots/terrier/telechargement/Terrier-0.6.0.apk) · [Installation et compilation](android/README.md)

## Les quatre feux

Le rayon passe de 54 à 90 unités, soit environ 2,8 fois la surface précédente. Les quatre chemins au-delà de l’ancienne lisière sont accessibles dès la première journée.

1. Ouvrir la **Carte** et choisir **Moulin** au nord, **Serre** à l’est, **Verger** au sud ou **Carillon** à l’ouest. **Zoom centre** agrandit la partie d’origine du jardin.
2. Sprinter en poussant le joystick jusqu’au bord ou en maintenant **R** en avançant. L’eau et le transport du bouton ralentissent la marche.
3. Toucher **Allumer** au pied d’un brasero pour recevoir 3 bois et 6 graines. Chaque feu donne sa récompense une fois par jardin. **Rentrer** permet ensuite de regagner la souche depuis ce feu, même pendant un siège.
4. En duo, on peut se répartir les chemins. Les deux renards partagent les découvertes et les ressources. Seul celui qui choisit **Rentrer** est déplacé. Une fois les quatre feux allumés, la samare du Cœur II vole à 11 unités par seconde au lieu de 8,5.

| Le Moulin des samares | La carte des onze lieux |
|---|---|
| ![Les ailes du moulin tournent au-dessus du brasero](captures/moulin.jpg) | ![Carte avec les quatre feux en bordure du jardin](captures/feux-carte.jpg) |

Les deux renards roulent quand ils esquivent au sol, se baissent pour ramasser les ressources et fléchissent les jambes en atterrissant. Les araignées déplacent leurs huit pattes et les limaces ondulent. Les herbes plient au passage des renards. Les papillons laissent place aux lucioles à la nuit tombée. Au carillon, on entend les tubes résonner en s’approchant.

## Lancer le jeu

Avec Node.js 22 ou 24 et npm, depuis le dossier `prototype`, exécuter les commandes suivantes.

```sh
npm ci
npm start
```

Ouvrir [le jeu](http://localhost:3000/) dans un navigateur compatible WebGL 2. Le port se règle via la variable `PORT`. Le serveur prépare les ressources au démarrage. Le redémarrer pour prendre en compte des modifications.

- `npm run build` crée `dist/Terrier.html`, qui contient les polices, les textures, l’illustration d’accueil et le code du jeu. Ouvrir ce fichier dans un navigateur pour jouer en solo hors ligne. La conservation des sauvegardes locales dépend alors des autorisations de stockage du navigateur pour les fichiers.
- `npm test` exécute les scénarios de collecte, de construction, de coopération, de combat, de vol et de reprise des sauvegardes.

## Le jardin en images

| Le jour | La nuit |
|---|---|
| ![Sureau sur le chemin de la souche](captures/jardin.jpg) | ![Lucioles et lanternes au pied de la souche](captures/lanternes.jpg) |

**Pause → Qualité** permet de choisir le niveau de rendu. Le jeu mémorise ce réglage sur l’appareil quand le stockage local est disponible.

| Mode | Rendu |
|---|---|
| Léger | Définition réduite, textures et reflets de la mare, sans flou ni ombres dynamiques. |
| Équilibré | Ombres dynamiques, lumière filtrée par les feuilles et profondeur de champ. Choix initial sur écran tactile ou en rendu logiciel. |
| Cinéma | Davantage d’échantillons pour les rayons de lumière et le flou. Définition jusqu’à 2,15 mégapixels selon l’écran. |

**Pause → Mode photo** ou **C** masque l’interface et place la caméra face au renard. Faire glisser le décor pour tourner, ajuster le zoom puis choisir **Photo** pour télécharger un PNG. **Retour**, **Échap** ou **C** rétablit la caméra. Le temps s’arrête en solo. En duo la partie continue pour les deux joueurs.

## Première partie

1. Rejoindre les fagots et les pousses aux reflets dorés. Prendre deux fagots et deux pousses pour obtenir 8 bois et 6 fibres.
2. À la porte turquoise, ouvrir **Souche** et construire l’établi. Trouver le bouton rouge près des fleurs et le ramener à la porte. L’autre joueur peut saisir la seconde poignée.
3. Installer le monte-charge et la palissade. Le panier livre 3 graines toutes les 20 secondes. Une tourelle facultative coûte 6 bois et 4 fibres supplémentaires.
4. Depuis la souche, choisir **Passer à la nuit** ou attendre 12 minutes. Maintenir l’attaque face aux deux vagues. À distance, le personnage tire automatiquement s’il lui reste des graines. À portée de l’aiguille, l’attaque est gratuite.
5. Retrouver quatre notes près des objets géants. Gagner les trois autres en affrontant la Baveuse, la Fileuse et le Bourdon noir. Chaque note enrichit la mélodie. Les sept réunies doublent les dégâts de contact.

## Le chant du dé

- Toucher le **livre doré** ou appuyer sur **J**, puis sélectionner l’objectif pour guider la boussole. Le jour, ouvrir les deux vannes, près de la pelle et sur la berge. En duo, on peut se répartir les vannes.
- Une fois les deux roues en mouvement, rejoindre le dé à coudre. L’hôte peut y lancer une nuit spéciale, sans siège de la souche. Poser le bouton avant de sonner.
- Garder le dé dans son dos. Quand la trajectoire rouge apparaît, esquiver sur le côté. À l’arrêt, le bouton d’esquive choisit automatiquement une direction latérale pendant la charge. Après le choc contre le dé, la Baveuse reste vulnérable pendant quatre secondes. À partir de la moitié de sa vie, seules ces ouvertures permettent de la blesser. En cas d’échec, les vannes restent ouvertes.
- Après une victoire contre la Baveuse et au moins un siège réussi, l’hôte peut construire le **Cœur II** à la souche avec un établi, 12 bois et 10 fibres. Des volets en pétales s’ouvrent. La souche passe à 400 PV et les sièges comptent trois vagues.
- Sur une des seize fleurs orange indiquées sur la carte, toucher **Décoller** puis diriger le vol avec le joystick. Ailleurs, sauter puis toucher **Planer** en l’air. **Replier** accélère la descente.

| La Baveuse prépare sa charge (0.2) | Premier vol en samare (0.2) |
|---|---|
| ![La piste rouge traverse la clairière jusqu’au dé](captures/baveuse.jpg) | ![Sureau décolle devant les volets ouverts de la souche](captures/samare.jpg) |

## Les fils du potager

1. Après le **Cœur II**, ouvrir le livre doré. Suivre la boussole vers l’est et tirer le ruban du sachet de graines pendant la journée.
2. Sur la fleur orange voisine, toucher **Décoller** puis relâcher le joystick. Le vent guide la samare vers l’anneau de la pince. On peut aussi diriger le vol. En cas de raté, revenir à la même fleur.
3. Rejoindre la grande carotte. L’hôte peut allumer le **fanal** pour attirer la Fileuse. Elle possède 360 PV en solo et 540 si les deux renards sont sur place. Sortir du cercle rouge avant son bond pour éviter 16 dégâts.
4. À mi-vie, s’approcher de chaque bobine et toucher **Couper** au sol. On peut se répartir les fils en duo. Frapper dès que la Fileuse tombe. Au bout de six secondes, elle retisse sa toile. En cas de défaite, la pince reste ouverte.
5. Avec les 5 humus de la victoire, construire le **potager** à la souche pour 4 bois et 2 humus. Tant qu’il reste de l’humus, les pousses consomment une unité par minute de jeu et ajoutent 6 graines au stock. Ramasser les mottes surmontées d’une petite pousse au Potager penché ou au Compost chaud pour alimenter les cultures.

| Vers la pince de zinc | Les deux fils de la Fileuse |
|---|---|
| ![La samare suit le vent au-dessus du potager](captures/pince.jpg) | ![La Fileuse suspendue entre les deux bobines](captures/fileuse.jpg) |

## Le miroir de la mare

1. Dès le début, **Carte → Radeau** indique le ponton à l’ouest de la mare. Toucher **Lever** pour détacher la feuille puis **Monter**. Si la feuille est loin et vide, la rappeler au ponton.
2. Le premier renard à bord pilote au joystick. Le second peut pousser son joystick pour ramer. La vitesse passe de 3 à 5 hauteurs de personnage par seconde. Si le pilote descend ou quitte le groupe, son partenaire prend la barre.
3. Aller vers le bouchon à l’est. Toucher **Prendre** pour récupérer le miroir puis **Descendre**. Le miroir s’installe près de la soucoupe au sud.
4. Après la construction du potager à la souche, l’hôte peut appeler le Bourdon noir près de la soucoupe. Le gardien a 480 PV en solo et 720 à deux sur place.
5. Le cercle rouge marque chaque impact 1,2 seconde à l’avance. Sortir du cercle pour éviter 18 dégâts. Après trois piqués, rejoindre le miroir et toucher **Tourner**. Le Bourdon reste à terre pendant cinq secondes. À mi-vie, seules ces ouvertures permettent de lui faire perdre des PV. À deux, l’un peut faire pivoter le miroir pendant que l’autre attend au point de chute. La victoire rapporte la note de la mare, 18 graines et 6 humus.

| La traversée à deux | Le Bourdon noir |
|---|---|
| ![Sureau pilote et Brume peut ramer](captures/radeau.jpg) | ![Le Bourdon survole la rive de la mare](captures/bourdon.jpg) |

## Commandes

| Action | Téléphone en paysage | Clavier et souris |
|---|---|---|
| Marcher | Joystick gauche | ZQSD, WASD ou flèches |
| Sprinter | Pousser le joystick jusqu’au bord | Maintenir R en avançant |
| Regarder | Faire glisser le décor | Cliquer et faire glisser |
| Agir | Bouton doré | E |
| Sauter | Bouton doré hors interaction | Espace |
| Attaquer | Épée, maintien possible | F |
| Esquiver | Spirale | Maj |
| Lire le carnet | Livre en haut à droite | J |
| Ouvrir la carte | Carte en haut à droite | M |
| Centrer le prochain objectif | Toucher la flèche dorée | Cliquer sur la flèche |
| Signaler sa position | Groupe puis Signaler | P |
| Pause | Deux barres | Échap |

Sur la carte, toucher un feu, une note, une goutte, une fleur ou la maison pour orienter la boussole. La distance s’affiche en hauteurs de personnage, abrégées H.

## Deux appareils

### Deux téléphones Android

Ouvrir **Duo Wi-Fi** sur les deux téléphones connectés au même réseau privé. Le premier choisit **Héberger mon jardin** et le second entre les 11 chiffres puis touche **Rejoindre**. En cours de partie, **Groupe → Créer le code** ouvre aussi le jardin. La flèche sous les boutons de droite indique la direction, la distance et la santé du partenaire. La toucher pour centrer la caméra. Voir le [guide Android](android/README.md) pour les limites réseau et les sauvegardes.

### Deux navigateurs

Les deux navigateurs doivent pouvoir atteindre la même instance du serveur. Sur un Wi-Fi de confiance, ouvrir sur chaque appareil l’adresse locale de l’ordinateur suivie du port 3000. Sur un service hébergé, le relais utilise le même domaine et le chemin WebSocket `/duo`. Un aperçu privé nécessite les droits d’accès correspondants, même si on connaît le code du jardin.

L’hôte lance la partie, ouvre **Groupe** et sélectionne **Créer le code**. Le second joueur choisit **Rejoindre** à l’accueil puis saisit les six chiffres. Il peut revenir avec le même code tant que l’hôte conserve la session ouverte. Le code donne accès au personnage Brume et au stock commun. Le partager uniquement avec son partenaire.

L’hôte simule les deux personnages, les constructions et la nuit. Le serveur transfère les entrées de l’invité et les états calculés par l’hôte. Quitter en tant qu’invité libère la seconde place. Fermer le jeu de l’hôte interrompt la session. La partie reprend depuis la sauvegarde du navigateur de l’hôte, mise à jour toutes les deux secondes et lors d’une sortie normale. Les menus suspendent uniquement le jeu solo.

Les sauvegardes 0.1, 0.2, 0.3, 0.4 et 0.5 du même navigateur et de la même adresse conservent leurs ressources, leurs notes et leurs constructions. Les joueurs venant de la version 0.1 ont toujours les deux vannes et le duel à faire, même si la note du dé était déjà acquise. Les notes du potager et de la mare déjà gagnées sont conservées. Le duel de la Fileuse reste nécessaire pour débloquer le plan du potager. Les deux joueurs doivent charger la même version du jeu.

## Limites de cette version

Le prototype web utilise Three.js et un petit relais Node.js. Le projet Unity natif, les comptes et sauvegardes cloud, les sacs individuels, la reconnexion automatique et les protections d’un service en production restent à développer. La clairière, le potager et la mare ont chacun un gardien. Quatre autres lieux ont chacun un repère et une note. Les quatre feux de la lisière constituent un défi indépendant. Les autres gardiens, déplacements spécialisés et chaînes de production sont décrits dans le [dossier de conception](../conception/Terrier.md). Les constructions utilisent des emplacements fixes. Le coût des cordes du Cœur II est inclus dans les 10 fibres.

La couverture vient de l’illustration originale du dossier de conception. Les textures de terrain et d’écorce sont [créditées ici](textures/credits.md). Le jardin, la végétation et les renards sont modélisés en code dans `src/garden.js`, `src/landscape.js`, `src/life.js`, `src/botany.js`, `src/fox.js`, `src/models.js`, `src/adventure.js`, `src/potager.js` et `src/mare.js`. Les effets de lumière, de profondeur et d’eau sont dans `src/view.js`, `src/surfaces.js`, `src/lens.js` et `src/pond.js`. Les règles partagées sont dans `src/world.js`, `src/game.js` et `src/guardian.js`. Les polices Fraunces et Nunito ainsi que Three.js sont accompagnées de leurs licences dans le fichier généré.
