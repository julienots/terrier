# Terrier (titre de travail)

Jeu mobile 3D en coop : deux minuscules êtres bipèdes dans une forêt gigantesque, une souche creuse à agrandir, de l'exploration et de l'automatisation le jour, la défense de la base la nuit. Jouable seul ou à deux sur la même partie (rejoindre et quitter à tout moment).

## [Prototype 3D jouable · 0.6](prototype/README.md)

[**Installer Terrier sur Android**](https://raw.githubusercontent.com/julienots/terrier/telechargement/Terrier-0.6.0.apk) · [Guide Android](prototype/android/README.md)

**Les quatre feux** · Le jardin couvre environ 2,8 fois la surface de la version 0.5. Ouvre la carte et touche **Moulin**, **Serre**, **Verger** ou **Carillon**. Pousse le joystick jusqu’au bord pour sprinter. À chaque feu, touche **Allumer** pour gagner du bois et des graines. Le bouton **Rentrer** ramène ton renard à la souche.

![Sureau devant le Moulin des samares](prototype/captures/moulin.jpg)

**Duo sur Android** — Installez l’APK sur les deux téléphones et connectez-les au même Wi-Fi privé. À l’accueil, ouvrez **Duo Wi-Fi**. Choisis **Héberger mon jardin** sur le premier téléphone. Sur l’autre, entre les 11 chiffres affichés et touche **Rejoindre**. La partie reste sauvegardée chez l’hôte.

![Sureau et Brume à bord de la feuille-radeau](prototype/captures/radeau.jpg)

Le premier jardin de **Terrier · Les sept notes** est jouable dans un navigateur, en solo ou en duo par code. Explore les onze lieux sans chargement, récupère le bouton, équipe la souche et défends-la de nuit.

![Le jardin de Terrier en jeu, version 0.3](prototype/captures/jardin.jpg)

Dans **Pause**, choisis la qualité visuelle du jardin ou passe en **Mode photo** pour cadrer ton renard et enregistrer une image sans interface.

Touche le livre doré ou appuie sur **J** pour commencer **Le chant du dé**. Ouvre les deux vannes, attire la Baveuse contre le dé et améliore le Cœur de la souche après un siège réussi. Une fois la samare débloquée, les fleurs orange permettent de survoler le jardin.

Après le Cœur II, ouvre le carnet pour suivre **Les fils du potager**. Tire le ruban du sachet, décolle vers la pince de zinc et allume le fanal pour défier la Fileuse. La victoire débloque la culture des graines à la souche.

Dans **Carte → Radeau**, repère le ponton de la mare. Le premier à bord pilote et le second peut ramer. Récupère le miroir du bouchon flottant. Une fois le potager construit, le Bourdon noir t’attend au sud de la mare.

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

Dans le classeur, modifier les cellules ocre des feuilles **Vagues**, **Bestiaire** et **Atelier**. La feuille **Bilan** compare les sièges en solo et en duo. Les valeurs sont des hypothèses de conception. Le prototype reprend les deux vagues du premier palier et les trois du deuxième.

Les deux illustrations de conception ont été générées pour ce dossier.

## Cahier des charges et références internes

- **[PROMPT.md](PROMPT.md)** : le prompt complet et le cahier des charges, à donner à l'IA qui conçoit le jeu.
- **[references/](references/)** : images de référence pour le style et le niveau de réalisme.

![Planche de références](references/00-planche.jpg)

Les captures dans `references/` appartiennent à leurs studios respectifs (Grounded, It Takes Two, Smalland, Ghost of a Tale, Kena, Ratchet & Clank, Tinykin). Elles servent uniquement de références internes et ne doivent pas être intégrées au jeu.
