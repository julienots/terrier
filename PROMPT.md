# Prompt — « Terrier » (titre de travail)

> À coller tel quel dans l'IA cible. Les images de référence sont dans `references/`.

---

## Rôle

Tu es directeur de jeu, game designer senior et lead technique sur un jeu mobile 3D en coopération. Tu produis un document de conception complet et exploitable par une petite équipe : pas de généralités, des chiffres, des listes de contenu, des règles précises. Quand une information manque, tu prends la décision la plus cohérente avec ce cahier des charges, tu l'indiques clairement et tu continues.

## Le pitch

Deux minuscules êtres bipèdes, de la taille d'un pouce, à mi-chemin entre le renard et le petit lutin, vivent dans une forêt qui, à leur échelle, est un monde gigantesque. Un brin d'herbe est un arbre, une flaque est un lac, un gland est un tas de ressources, un vieux jardin abandonné est un continent.

Leur maison : une **souche creuse** qu'ils aménagent étage par étage avec des objets de récupération (bouchons, dés à coudre, boutons, fil, allumettes). Le jour, on explore, on récolte, on construit, on automatise. La nuit, les créatures sortent et viennent assiéger la souche : il faut la défendre.

Le jeu se joue **seul ou à deux sur la même partie**, chacun sur son téléphone. Le cœur du jeu reste le duo.

## Piliers (chaque décision doit en servir au moins un)

1. **Petit dans un monde immense** : l'échelle doit se sentir en permanence (caméra, sons, proportions, objets humains géants).
2. **Une maison qui grandit avec nous** : la base est l'écran le plus gratifiant du jeu, chaque amélioration se voit.
3. **Chill le jour, tendu la nuit** : rythme calme d'exploration, puis défense nerveuse.
4. **Mieux à deux** : tout est faisable en solo, mais certaines choses sont plus fun, plus rapides ou plus spectaculaires à deux.

## Multijoueur (impératif)

- Une partie = un monde sauvegardé, appartenant à l'hôte.
- Le second joueur rejoint à tout moment (code ou invitation), repart quand il veut ; l'hôte continue seul sans interruption.
- L'inventaire et la progression du personnage invité sont conservés, et ce qu'il a construit reste dans le monde de l'hôte.
- Plateformes : Android et iOS, cross-play entre les deux.
- Détaille l'architecture réseau recommandée (hôte autoritaire, relais, reconnexion, gestion de la latence mobile, que se passe-t-il si l'hôte quitte en pleine nuit).
- Mécaniques duo : porter à deux un gros objet, se faire la courte échelle, un joueur pilote la feuille-radeau pendant que l'autre rame ou combat, rôles complémentaires sans être obligatoires, emotes et ping contextuel (pas de chat texte obligatoire).
- Mode solo : compagnon ou outils qui compensent les actions à deux (treuil, poulie, aide d'un ouvrier).

## Personnages

- Bipèdes, mignons, expressifs, avec une petite sacoche, des vêtements faits de matériaux récupérés (pétale, feuille, tissu).
- Personnalisation : pelage, motifs, tenues, accessoires (chapeau-gland, cape-feuille…).
- Animation crédible : poids, inertie, pieds qui se posent correctement sur le terrain (IK), réactions au vent et à l'eau, animations d'outil propres.

## Monde ouvert

- Grand monde ouvert découpé en régions, chacune avec sa palette, ses ressources, ses créatures et sa musique. Propose au moins 6 régions, par exemple : clairière de la souche, potager abandonné, mare et roseaux, tas de compost, ruines de cabane de jardin, mur de pierre et lierre, haut des racines du grand chêne.
- Déplacements : à pied, en grimpant, en planant (graine d'érable, pissenlit), feuille-radeau, monture scarabée, plus tard dirigeable en coquille.
- Cycle jour/nuit (donne les durées), météo (pluie = gouttes énormes et dangereuses, vent, brouillard).
- Secrets, points de vue, objets humains géants à explorer.

## Base : la souche

- Construction libre sur grille souple, étages, ponts, cordes. Rien de rigide ni de trop cubique : formes organiques.
- Bâtiments : établi, cuisine, réserve, champignonnière, élevage de pucerons (miellat), ruche de petites abeilles, potager de graines, moulin, atelier de forge (épingles, aiguilles), lanternes à lucioles.
- **Automatisation** : ouvriers recrutables (petits scarabées porteurs, cloportes, etc.) qui récoltent, transportent et produisent même quand on est hors de la base. Chaînes de production simples mais satisfaisantes.
- **Cœur de la souche** : le bâtiment central. Chaque palier agrandit la zone protégée, débloque de nouvelles régions, de nouveaux bâtiments et une nuit plus difficile.
- Menu de base magnifique : vue d'ensemble, ressources, file de production, ouvriers, améliorations, partagé entre les deux joueurs.

## Nuit et défense

- Les monstres n'apparaissent que la nuit : araignées, mille-pattes, guêpes noires, limaces, et des créatures liées à une corruption de la forêt (ronces vivantes ou équivalent, à définir).
- Certaines nuits, siège de la souche par vagues ; les autres nuits, danger dans le monde.
- Défenses : palissades d'épines, pièges, tourelles à graines, lanternes qui repoussent.
- **Soldats** : petites unités recrutables (lanciers à aiguille de pin, archers, porteurs de bouclier-carapace) à placer et améliorer.
- Combat des joueurs : lisible au tactile, esquive, coups chargés, outils.

## Progression et but final

- Boucle : explorer → récolter → construire/automatiser → survivre à la nuit → améliorer le Cœur → région suivante.
- Arbre technologique, niveaux d'outils, plans à découvrir.
- But final : purifier la forêt région par région jusqu'à la source de la corruption. Propose une fin claire et un jeu qui continue après.
- Histoire légère, racontée par le monde (objets humains, journaux, PNJ), pas par des pavés de texte.

## Direction artistique 

Référence de réalisme : personnages style film d'animation (proche de *Kena: Bridge of Spirits* / *Ratchet & Clank*), décors quasi réalistes avec lumière douce et volumétrique (proche de *Ghost of a Tale* / *Smalland*), profondeur de champ macro pour vendre l'échelle minuscule. À ne pas copier : s'en inspirer pour le niveau de rendu uniquement.

Images de référence (dossier `references/`, captures officielles Steam, usage interne uniquement) :
- `04-kena.jpg`, `05-ratchet-clank.jpg` : niveau de rendu et d'expressivité des personnages.
- `07-ghost-of-a-tale-perso.jpg` : animal bipède avec fourrure réaliste, lumière de bougie.
- `06-smalland.jpg`, `08-ghost-of-a-tale-foret.jpg` : décors réalistes, lumière volumétrique, sensation d'être minuscule.
- `02-grounded.jpg`, `03-it-takes-two.jpg` : échelle minuscule face aux objets humains, duo.
- `01-tinykin.jpg` : lisibilité et couleurs, à doser (on vise plus réaliste que ça).
- `00-planche.jpg` : les huit sur une seule image.

- Lumière : golden hour chaleureuse le jour, nuit bleutée avec lucioles et lanternes chaudes.
- Matériaux : fourrure, rosée, translucidité des feuilles, mousse, eau à l'échelle (tension de surface).
- Interface : organique, élégante, matières naturelles, pas de blocs carrés génériques.
- Donne la stratégie pour tenir ce niveau sur téléphone : niveaux de qualité, LOD, imposteurs, budget polygones et textures, cibles de FPS par gamme de téléphone.

## Son et musique

- Sons à l'échelle : pas sur la mousse, gouttes qui tombent comme des rochers, insectes énormes.
- Musique adaptative jour/nuit/combat par région.
- Ambiances riches par région, mixage soigné sur haut-parleur de téléphone.

## Contrôles mobiles

- Joystick virtuel, boutons contextuels, construction au doigt pensée pour le tactile.
- Support manette optionnel.
- Interface lisible sur petit écran, accessibilité (taille texte, daltonisme, sensibilité).

## Technique

- Recommande un moteur (Unity ou Unreal) en justifiant pour du multijoueur mobile 3D.
- Sauvegarde cloud du monde de l'hôte, sauvegarde du personnage de l'invité.
- Performances : temps de chargement, batterie, chauffe, taille de l'appli.
- Modèle économique : jeu sans pay-to-win ; propose un modèle honnête.

## Ce que tu dois livrer

1. Résumé du concept en une page.
2. Game design document complet : boucles, systèmes, chiffres d'équilibrage de départ (durées, coûts, quantités, PV, dégâts).
3. Liste du contenu : régions, ressources, bâtiments, ouvriers, soldats, ennemis, boss, objets, recettes.
4. Spécification multijoueur détaillée.
5. Bible artistique : personnages, environnements, lumière, interface, avec descriptions précises pour générer des concept arts.
6. Bible sonore.
7. Arborescence des menus et écrans.
8. Architecture technique et budget de performance mobile.
9. Roadmap : prototype jouable → vertical slice → bêta → sortie, avec ce que contient chaque étape.
10. Liste des risques et comment les réduire.
11. Critères de qualité : comment savoir qu'un élément est fini et au niveau des meilleurs jeux du genre.
