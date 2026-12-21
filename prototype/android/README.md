# Terrier pour Android

[**Télécharger Terrier 0.4.0 pour Android**](https://raw.githubusercontent.com/julienots/terrier/telechargement/Terrier-0.4.0.apk)

L’application contient le jardin 3D et les ressources de la version solo. Elle fonctionne hors ligne avec Android 8 ou plus récent et un composant Android System WebView compatible WebGL 2. Le jeu en duo utilise la [version web avec serveur partagé](../README.md#deux-appareils).

**Mise à jour depuis la version 0.3.0** — Installe l’APK directement par-dessus l’ancienne version pour conserver ta sauvegarde. Choisis **Mettre à jour** puis **Continuer** dans le jeu. Si tu as déjà le Cœur II, ouvre le livre doré pour commencer **Les fils du potager**.

Ouvre le fichier APK sur le téléphone. Si Android demande une autorisation, accorde **Installer des applications inconnues** uniquement au navigateur ou au gestionnaire de fichiers utilisé pour ouvrir l’APK. Tu peux retirer cette autorisation après l’installation.

Le bouton Retour ouvre la pause ou ferme le menu actif. Le mode photo utilise le sélecteur de fichiers Android pour enregistrer les images. Les sauvegardes sont stockées dans l’application et sont distinctes des parties du navigateur. Une désinstallation les efface.

## Compilation

Utiliser Linux, Bash, Node.js 22 ou 24, npm, JDK 21, zip, unzip, le SDK Android avec la plateforme 36 et Build Tools 36.0.0. Depuis le répertoire `prototype`, lancer les commandes suivantes avec les chemins absolus appropriés.

```sh
npm ci
export ANDROID_HOME="$HOME/Android/Sdk"
export TERRIER_KEYSTORE="$HOME/.terrier/terrier.p12"
export TERRIER_PASSWORD_FILE="$HOME/.terrier/password"
./android/build.sh
```

Le script requiert un magasin PKCS12 avec l’alias `terrier` et le même mot de passe pour le magasin et la clé. Le fichier privé indiqué par `TERRIER_PASSWORD_FILE` contient ce mot de passe sur une seule ligne. Conserver ces deux fichiers hors du dépôt, avec une sauvegarde privée. Android exige la même clé et un code de version supérieur pour mettre à jour une installation existante.

Le script vérifie l’alignement, la signature et l’identité du HTML embarqué avant de produire `android/build/Terrier-0.4.0.apk`. L’APK ne demande aucune permission Android. Il contient une activité WebView et le jeu local, sans bibliothèque native spécifique à un processeur.
