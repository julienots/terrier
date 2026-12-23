# Terrier 1.0 · Le Grand Jardin — prompt et cahier des charges

## Le prompt de travail

> Tu reprends Terrier 0.6, un jeu d’aventure 3D mobile en français (Three.js, WebView Android, solo et duo). Garde intacts l’histoire, les sauvegardes, les quêtes et les duels existants. Fais passer le monde d’un jardin de 90 unités de rayon à une propriété abandonnée de 540, découpée en huit terres qui se distinguent au premier regard. Donne au joueur un but clair du premier pas au générique : arracher la Ronce de chaque terre, puis la vaincre à sa source. Remplace les personnages en pièces rigides par de vrais corps articulés, avec des pieds qui se posent, du poids et de l’inertie. Vise le rendu de Ghost of a Tale et de Smalland : lumière d’heure dorée, brume, fourrure, eau, matières photographiées. Le jeu doit rester fluide sur un téléphone de milieu de gamme. Rien n’est livré sans avoir été joué, mesuré et regardé.

## Références et niveau attendu

| Jeu | Ce qu’on retient | Ce qu’on évite |
|---|---|---|
| Grounded | Les objets humains servent de montagnes et de repères visibles de loin | L’inventaire qui étouffe l’exploration |
| Ghost of a Tale | Fourrure, lumière basse, profondeur de la forêt | Les couloirs qui cassent la liberté |
| Smalland | Lumière volumétrique, monture insecte | Les zones vides entre deux objectifs |
| It Takes Two | Chaque région a sa mécanique et sa surprise | Les séquences impossibles seul |
| Breath of the Wild | Un point d’intérêt visible depuis chaque point d’intérêt | — |

## 1. Monde

- Rayon jouable 540 (36 fois la surface précédente). Aucune transition, aucun chargement en cours de partie.
- Relief continu, rivière, grand étang, dunes, rempart rocheux. Le jardin d’origine garde sa place et ses cotes.
- Échelle réelle : 1 unité = 2,5 cm. Une botte mesure 14 unités, une bêche 40.
- Huit terres, chacune avec sa palette, sa végétation, sa brume, son ambiance sonore et ses objets :

| Terre | Direction | Matière | Repères |
|---|---|---|---|
| Prairie des Géants | Sud | Herbes blondes plus hautes que les renards | Nain de jardin, bottes |
| Verger tombé | Sud-est | Feuilles mortes, fruits | Pommes, poires, panier |
| Étang des Voiliers | Est | Eau, vase, nénuphars | Voilier échoué, canard |
| Cabane effondrée | Nord-est | Poussière, rouille | Boîte à outils, marteau, scie |
| Rempart de pierre | Nord | Roche, mousse | Blocs, chat de pierre |
| Bois aux Lueurs | Nord-ouest | Obscurité, champignons lumineux | Souches, racines |
| Bac à sable | Ouest | Dunes | Seau, transplantoir, pneu |
| Goûter oublié | Sud-ouest | Fleurs | Théière, livres, montre |

- Au nord, **la Citerne**, source de l’encre noire. Elle s’ouvre quand les huit terres sont libres.

## 2. But du jeu

1. Le premier chapitre existant (souche, dé, potager, mare, quatre feux) reste la porte d’entrée.
2. Dans chaque terre : allumer le fanal, trancher trois racines gardées, vaincre le Cœur de ronce. La terre reprend ses couleurs en une onde visible.
3. Chaque terre libérée donne un pouvoir permanent, dont la monture scarabée.
4. Soixante-quatre gouttes de rosée cachées augmentent la vie.
5. Huit terres libres ouvrent la Citerne. Combat contre la Ronce mère, générique, puis jardin libre.

Les terres se font dans n’importe quel ordre. Le carnet propose toujours une étape suivante.

## 3. Animation

- Squelette complet : bassin, colonne, cou, tête, oreilles, bras, mains, jambes, pieds, queue en chaîne.
- Un pied posé ne glisse pas. Cinématique inverse sur le relief, bassin qui s’abaisse en pente.
- Marche, course, sprint, saut, chute, réception, roulade, enchaînement de trois coups, tir, récolte, portage, rame, nage, vol, monture, blessure, attente animée.
- Queue, oreilles, écharpe et sacoche réagissent par ressorts.
- Les insectes posent leurs pattes l’une après l’autre.
- Visage articulé (1.1) : mâchoire, langue, crocs, sourcils, sourire, deux paupières. Les yeux partent avant la tête.
- Onze gestes en courbes continues (`src/moves.js`) : guetter, se gratter, s’étirer, essuyer l’aiguille, flairer, se réchauffer, s’ébrouer, fêter, saluer, souffler sur les braises, s’émerveiller. Le jeu les lance seul. Le combat, un saut ou un départ les coupe aussitôt.
- Poids : écrasement et étirement, freinage talons plantés, salto du grand saut, garde face à l’ennemi, coups qui s’enchaînent sans repasser par le repos.
- Repos : le renard s’assied, enroule sa queue, puis s’endort.
- Bêtes : gestes propres à chaque espèce, élan lisible avant l’attaque, corps qui cède du côté du coup.
- Caméra amortie, anticipation, élan au sprint, secousse à l’impact.

## 4. Image

- Rendu HDR, bloom, étalonnage par terre et par heure, anticrénelage.
- Ciel procédural : soleil, nuages, lune, étoiles.
- Brume atmosphérique teintée par le soleil, rayons à travers le feuillage.
- Fourrure en couches, translucidité des feuilles et des oreilles.
- Herbe instanciée sur le processeur graphique, qui plie sous le vent et sous les pas.
- Eau : réflexion, profondeur, écume de rive, ondes.
- Pluie : gouttes, impacts, sol mouillé.
- Trois niveaux de qualité et définition adaptée en continu à la cadence mesurée.

## 5. Son

- Tout est synthétisé, sans fichier : vent, pluie, eau, oiseaux, grillons, pas selon la matière, coups, créatures.
- Réverbération, spatialisation, musique adaptative par terre, par heure et par danger.
- Bouton muet, reprise après coupure.

## 6. Technique et budgets

| Mesure | Léger | Équilibré | Cinéma |
|---|---|---|---|
| Triangles par image | ≤ 200 000 | ≤ 400 000 | ≤ 700 000 |
| Appels de dessin | ≤ 180 | ≤ 220 | ≤ 260 |
| Cadence visée | 60 | 60, plancher 30 | 60 sur ordinateur |

- Fichier unique, hors ligne, moins de 20 Mo.
- Sauvegardes 0.1 à 0.6 conservées.
- Duo compatible : l’hôte simule, l’invité reçoit l’état.

Mesuré le 23 décembre 2026 sur six vues : 189 000 à 360 000 triangles en Léger, 314 000 à 492 000 en Équilibré, 30 à 97 appels de dessin. Les appels tiennent dans le budget. Les triangles le dépassent dans la plupart des vues, surtout au pied de la souche : c’est le premier poste à reprendre si un téléphone d’entrée de gamme peine.

## 7. Critères de fin

- [x] Aucune erreur en console sur les parcours testés.
- [x] Histoire terminable de bout en bout, vérifiée par simulation (`robot.test.js`).
- [x] Chaque terre vue, capturée et corrigée, de jour et de nuit.
- [x] Interface lisible en 640×360, 844×390 et en portrait.
- [ ] Budgets tenus et mesurés : mesurés, dépassés en triangles (voir plus haut).
- [x] Ancienne sauvegarde rechargée sans perte.
- [ ] APK construite et signée ; pas encore installée sur un appareil.
