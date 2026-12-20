# Terrier · Les sept notes

Prototype 0.1 d’un jeu d’aventure en 3D, en français. Explorez à pied un seul jardin continu. Les sept lieux sont ouverts dès le départ pour tester la circulation. La souche, les ressources et les attaques de nuit occupent la partie centrale.

## Lancer le jeu

Avec Node.js 22 ou 24 et npm, depuis le dossier `prototype`, exécuter les commandes suivantes.

```sh
npm ci
npm start
```

Ouvrir [le jeu](http://localhost:3000/) dans un navigateur compatible WebGL 2. Le port se règle via la variable `PORT`. Le serveur prépare les ressources au démarrage. Le redémarrer pour prendre en compte des modifications.

- `npm run build` crée `dist/Terrier.html`, qui contient les polices, l’illustration d’accueil et le code du jeu. Ouvrir ce fichier dans un navigateur pour jouer en solo hors ligne. La conservation des sauvegardes locales dépend alors des autorisations de stockage du navigateur pour les fichiers.
- `npm test` exécute les scénarios de collecte, de construction, de départ du partenaire, d’exploration et de combat.

## Première partie

1. Rejoindre les fagots et les pousses aux reflets dorés. Prendre deux fagots et deux pousses pour obtenir 8 bois et 6 fibres.
2. À la porte turquoise, ouvrir **Souche** et construire l’établi. Trouver le bouton rouge près des fleurs et le ramener à la porte. L’autre joueur peut saisir la seconde poignée.
3. Installer le monte-charge et la palissade. Le panier livre 3 graines toutes les 20 secondes. Une tourelle facultative coûte 6 bois et 4 fibres supplémentaires.
4. Depuis la souche, choisir **Passer à la nuit** ou attendre 12 minutes. Maintenir l’attaque face aux deux vagues. À distance, le personnage tire automatiquement s’il lui reste des graines. À portée de l’aiguille, l’attaque est gratuite.
5. Les sept notes se trouvent près des objets géants. Elles enrichissent la mélodie et doublent les dégâts de contact une fois réunies. On peut les chercher avant de construire.

| Action | Téléphone en paysage | Clavier et souris |
|---|---|---|
| Marcher | Joystick gauche | ZQSD, WASD ou flèches |
| Regarder | Faire glisser le décor | Cliquer et faire glisser |
| Agir | Bouton doré | E |
| Sauter | Bouton doré hors interaction | Espace |
| Attaquer | Épée, maintien possible | F |
| Esquiver | Spirale | Maj |
| Ouvrir la carte | Carte en haut à droite | M |
| Centrer le prochain objectif | Toucher la flèche dorée | Cliquer sur la flèche |
| Signaler sa position | Groupe puis Signaler | P |
| Pause | Deux barres | Échap |

Sur la carte, toucher une note pour la suivre ou la maison pour rentrer. La distance s’affiche en hauteurs de personnage, abrégées H.

## Deux appareils

Les deux navigateurs doivent pouvoir atteindre la même instance du serveur. Sur un Wi-Fi de confiance, ouvrir sur chaque appareil l’adresse locale de l’ordinateur suivie du port 3000. Sur un service hébergé, le relais utilise le même domaine et le chemin WebSocket `/duo`. Un aperçu privé nécessite les droits d’accès correspondants, même si on connaît le code du jardin.

L’hôte lance la partie, ouvre **Groupe** et sélectionne **Créer le code**. Le second joueur choisit **Rejoindre** à l’accueil puis saisit les six chiffres. Il peut revenir avec le même code tant que l’hôte conserve la session ouverte. Le code donne accès au personnage Brume et au stock commun. Le partager uniquement avec son partenaire.

L’hôte simule les deux personnages, les constructions et la nuit. Le serveur transfère les entrées de l’invité et les états calculés par l’hôte. Quitter en tant qu’invité libère la seconde place. Fermer le jeu de l’hôte interrompt la session. La partie reprend depuis la sauvegarde du navigateur de l’hôte, mise à jour toutes les deux secondes et lors d’une sortie normale. Les menus suspendent uniquement le jeu solo.

## Limites de cette version

Le prototype web utilise Three.js et un petit relais Node.js. Le projet Unity natif, les comptes et sauvegardes cloud, les sacs individuels, la reconnexion automatique et les protections d’un service en production restent à développer. La carte est réduite. Les lieux secondaires ont chacun un repère et une note. Leurs boss, déplacements spécialisés et chaînes de production sont décrits dans le [dossier de conception](../conception/Terrier.md). Les constructions utilisent pour l’instant des emplacements fixes.

La couverture vient de l’illustration originale du dossier de conception. Les modèles et animations du jeu sont construits en code dans `src/models.js`, `src/garden.js` et `src/view.js`. Les règles partagées sont dans `src/world.js` et `src/game.js`. Les polices Fraunces et Nunito ainsi que Three.js sont accompagnées de leurs licences dans le fichier généré.
