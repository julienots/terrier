# Terrier pour Android

La version 2.0 se construit avec les commandes ci-dessous. La [version 0.6](https://raw.githubusercontent.com/julienots/terrier/telechargement/Terrier-0.6.0.apk) reste en téléchargement.

Terrier fonctionne sur Android 8 ou plus récent avec Android System WebView compatible WebGL 2. Le solo fonctionne hors ligne. Le duo utilise le réseau Wi-Fi local, sans ordinateur ni serveur externe.

**Mise à jour** — Une version signée avec la clé d’origine s’installe par-dessus les précédentes et garde la sauvegarde. Une version d’essai, construite avec `TERRIER_ID`, s’installe à côté sous le même nom, avec sa propre sauvegarde.

Ouvre le fichier APK sur le téléphone. Si Android demande une autorisation, accorde **Installer des applications inconnues** uniquement au navigateur ou au gestionnaire de fichiers utilisé pour ouvrir l’APK. Tu peux retirer cette autorisation après l’installation.

Le bouton Retour ouvre la pause ou ferme le menu actif. Le mode photo utilise le sélecteur de fichiers Android pour enregistrer les images. Les sauvegardes sont stockées dans l’application et sont distinctes des parties du navigateur. Une désinstallation les efface.

## Explorer les nouveaux sentiers

Ouvre la carte et choisis **Moulin**, **Serre**, **Verger** ou **Carillon**. Pousse le joystick jusqu’au bord pour sprinter. Son cercle devient doré. Touche **Allumer** près du brasero, puis **Rentrer** quand tu veux retourner à la souche. Si tu es en duo, l’autre renard reste sur place. Les quatre feux accélèrent le vol dès que tu disposes du Cœur II.

## Jouer à deux

1. Installez cette version sur deux téléphones Android et connectez-les au même Wi-Fi privé.
2. Sur le premier, ouvre **Duo Wi-Fi → Héberger mon jardin**. En cours de partie, tu peux aussi ouvrir **Groupe → Créer le code**.
3. Sur le second, choisis **Duo Wi-Fi**, saisis les 11 chiffres affichés sur le premier, y compris les zéros au début, et touche **Rejoindre**.
4. Sureau héberge le monde. Brume arrive à ses côtés lors de sa première visite. Les stocks, les constructions et la progression des quêtes sont communs, et les deux renards peuvent bâtir, améliorer et commander. La sauvegarde du jardin de Sureau reste sur le premier téléphone. Brume garde sa partie solo sur le second.
5. Pour partir, Brume choisit **Groupe → Quitter le jardin**. Sureau peut continuer seul. Brume peut revenir avec le même code tant que le groupe reste ouvert. Si Sureau ferme le groupe, il faudra un nouveau code.

![Menu du duo sur Android](../captures/duo-wifi.jpg)

### Si la connexion échoue

- Les deux téléphones doivent pouvoir communiquer directement. Utilise un Wi-Fi de confiance avec des adresses IPv4 privées dont les deux premiers nombres sont identiques. Les réseaux invités ou isolés, certains VPN et les réseaux uniquement IPv6 peuvent bloquer la connexion.
- Garde le jeu ouvert au premier plan sur les deux appareils. En cas de coupure, attends que la place soit libre et saisis de nouveau le code. Ferme et recrée le groupe si l’adresse de l’hôte a changé.
- Partage le code uniquement avec ton partenaire. La connexion locale TCP sur le port 41729 ne chiffre pas les échanges. Le code donne accès au stock commun. La fermeture du groupe invalide le code.
- Pour jouer dans deux navigateurs avec le relais web, utilise le [guide du serveur](../README.md#deux-navigateurs). Les codes web à six chiffres fonctionnent uniquement entre navigateurs.

## Compilation

Utiliser Linux, Bash, Node.js 22 ou 24, npm, JDK 21, zip, unzip, le SDK Android avec la plateforme 36 et Build Tools 36.0.0. Depuis le répertoire `prototype`, lancer les commandes suivantes avec les chemins absolus appropriés.

```sh
npm ci
export ANDROID_HOME="$HOME/Android/Sdk"
export TERRIER_KEYSTORE="$HOME/.terrier/terrier.p12"
export TERRIER_PASSWORD_FILE="$HOME/.terrier/password"
./android/build.sh
```

Sans la clé d’origine, ajouter `export TERRIER_ID=com.julienots.terrier.ronce` et signer avec une autre clé : Android installe alors ce jeu à côté de l’ancien.

Le script requiert un magasin PKCS12 avec l’alias `terrier` et le même mot de passe pour le magasin et la clé. Le fichier privé indiqué par `TERRIER_PASSWORD_FILE` contient ce mot de passe sur une seule ligne. Conserver ces deux fichiers hors du dépôt, avec une sauvegarde privée. Android exige la même clé et un code de version supérieur pour mettre à jour une installation existante.

Le script vérifie l’alignement, la signature et l’identité du HTML embarqué avant de produire `android/build/Terrier-2.0.0.apk`. Les permissions Android `INTERNET` et `ACCESS_NETWORK_STATE` servent aux sockets du duo et à la sélection du réseau Wi-Fi. `VIBRATE` sert aux chocs. Le chargement réseau dans la WebView reste désactivé. L’interface de jeu et les ressources sont intégrées à l’APK.

### Vérifier le transport local avec le JDK

Depuis `prototype`, le test ci-dessous simule les deux téléphones sur la boucle locale. Il vérifie le code, le refus d’une mauvaise invitation, le transfert des commandes et de l’état du monde, le départ, le retour et la fermeture du groupe.

```sh
mkdir -p android/build/test
javac -encoding UTF-8 -d android/build/test android/src/GardenLink.java android/test/GardenLinkTest.java
java -cp android/build/test com.julienots.terrier.GardenLinkTest
```

Pour simuler un premier rendu qui prend 32 secondes et vérifier que les deux appareils restent connectés, relancer le test avec l’argument `cold-start`.

```sh
java -cp android/build/test com.julienots.terrier.GardenLinkTest cold-start
```
