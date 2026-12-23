# Terrier (titre de travail)

Jeu mobile 3D en coop : deux minuscules êtres bipèdes dans une forêt gigantesque, une souche creuse à agrandir, de l'exploration et de l'automatisation le jour, la défense de la base la nuit. Jouable seul ou à deux sur la même partie (rejoindre et quitter à tout moment).

## [Terrier 2.0 · Grandir](prototype/README.md)

La souche devient un camp à bâtir seul ou à deux : ressources à rapporter de huit terres, vingt sortes de pièces à améliorer, un équipage de mulots et des sièges chaque nuit. La partie n’a pas de fin. [Cahier des charges](GRANDIR.md).

![Un camp bâti autour de la souche](prototype/captures/camp-jour.jpg)

![Les bêtes devant les palissades](prototype/captures/camp-siege.jpg)

![Un Cœur de ronce dans le Verger tombé](prototype/captures/coeur-de-ronce.jpg)

[Guide Android](prototype/android/README.md) · [Installer l’ancienne version 0.6](https://raw.githubusercontent.com/julienots/terrier/telechargement/Terrier-0.6.0.apk)

**Duo sur Android** — Installez l’APK sur les deux téléphones et connectez-les au même Wi-Fi privé. À l’accueil, ouvrez **Duo Wi-Fi**. Choisis **Héberger mon jardin** sur le premier téléphone. Sur l’autre, entre les 11 chiffres affichés et touche **Rejoindre**. La partie reste sauvegardée chez l’hôte.

Le jeu se joue aussi dans un navigateur, en solo ou en duo par code avec le serveur local. Dans **Pause**, choisis la qualité visuelle ou passe en **Mode photo**.

Avec Node.js 22 ou 24, depuis la racine du dépôt, lance le serveur puis ouvre [le jeu sur cet ordinateur](http://localhost:3000/).

```sh
cd prototype
npm ci
npm start
```

Le [guide du prototype](prototype/README.md) détaille les commandes tactiles, le jeu sur deux appareils et la génération du fichier solo hors ligne.

## Dossier de conception 0.1

[Lire le PDF illustré de 41 pages](conception/Terrier.pdf) · [Consulter la version Markdown](conception/Terrier.md) · [Télécharger le classeur d’équilibrage](conception/Equilibrage.xlsx)

![Sureau et Brume rapportent le bouton du monte-charge](conception/retour.jpg)

Le dossier décrit le parcours du premier jour, les sept régions, les ateliers, la défense nocturne, la coopération Android et iOS, les choix artistiques et techniques et le plan de production. La [maquette de la souche](conception/souche.svg) illustre la gestion du potager à deux.

Dans le classeur, modifier les cellules ocre des feuilles **Vagues**, **Bestiaire** et **Atelier**. La feuille **Bilan** compare les sièges en solo et en duo. Les valeurs sont des hypothèses de conception. Le jeu 2.0 a son propre équilibrage, dans `prototype/src/plans.js`.

Les deux illustrations de conception ont été générées pour ce dossier.

## Cahier des charges et références internes

- **[PROMPT.md](PROMPT.md)** : le prompt complet et le cahier des charges, à donner à l'IA qui conçoit le jeu.
- **[references/](references/)** : images de référence pour le style et le niveau de réalisme.

![Planche de références](references/00-planche.jpg)

Les captures dans `references/` appartiennent à leurs studios respectifs (Grounded, It Takes Two, Smalland, Ghost of a Tale, Kena, Ratchet & Clank, Tinykin). Elles servent uniquement de références internes et ne doivent pas être intégrées au jeu.
