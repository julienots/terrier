# Terrier

**Dossier de conception • v0.1 • Jeu d’aventure et de construction en 3D • iOS et Android**

![Deux petits habitants de la forêt rapportent un bouton à la souche. Illustration d’intention originale.](retour.jpg)

[Résumé](#01-concept) · [Règles](#02-règles-du-jeu) · [Contenu](#03-catalogue) · [Coopération](#04-multijoueur) · [Image](#05-direction-artistique) · [Son](#06-direction-sonore) · [Écrans](#07-interface) · [Technique](#08-technique) · [Production](#09-production) · [Risques](#10-risques) · [Qualité](#11-qualité)

Le [cahier des charges](../PROMPT.md) fixe le périmètre. Les noms, l’histoire, les systèmes chiffrés, la pile technique, le prix et le calendrier ci-dessous sont des **choix de conception proposés**. Les budgets et les seuils de test sont des cibles à vérifier sur appareil. Les coûts se lisent par exemplaire et les temps en jeu actif.

## 01 Concept

### Un bouton pour deux

Un bouton rouge gît au fond d’une empreinte de botte. À deux, on le hisse sur la berge, on le roule jusqu’à la maison et on en fait la roue d’un monte-charge. Le soir, quand la passerelle cède, cette même roue remonte un panier de graines jusqu’à la dernière tourelle.

**Terrier** est une aventure coopérative en vue à la troisième personne. Sureau et Brume, deux petits bipèdes de quatre centimètres, s’installent dans une souche creuse. De la couture d’un gant à la cime des roseaux, chaque expédition doit changer quelque chose de visible chez eux.

#### Une partie sur deux téléphones

L’hôte ouvre son jardin et partage un code. L’autre joueur peut arriver pendant la dernière vague, construire une cuisine et repartir. La cuisine reste. Au prochain passage, il retrouve son sac, ses outils et sa tenue. En solo, un treuil prend la seconde poignée. Les deux joueurs ont les mêmes capacités.

| Promesse | Ce que le joueur peut montrer |
|---|---|
| Se sentir minuscule | S’abriter sous une feuille quand une goutte fait plier l’herbe. |
| Habiter la souche | Suivre une graine du potager à la tourelle en regardant les ouvriers. |
| Changer de rythme | Quitter le silence d’une serre quand deux coups de cloche annoncent un siège. |
| Se comprendre à deux | Marquer une rive, tendre la main et tenir la barre pendant que l’autre tire. |

#### Pourquoi revenir demain

Un cycle dure **16 minutes**. Dix pour explorer, deux pour rentrer ou choisir un bivouac, quatre pour défendre ou traquer. On peut sauvegarder au milieu d’un trajet. Chaque région libérée ajoute une note à la cloche du foyer. Réunir les sept notes remet en eau le jardin et révèle ce qui étouffait le grand chêne.

**Cible de lancement.** Sept régions reliées, sept gardiens nocturnes, une maison sur quatre niveaux. Campagne visée de 8 à 12 h, puis jardin libre. Public à partir de 10 ans, familles et amis qui aiment bâtir ensemble. Mode paysage. Essai gratuit dans la clairière, achat unique par compte pour la suite.

> **Test décisif** — Le lendemain de sa première partie, le duo peut-il raconter à quoi lui a servi le bouton rouge et montrer où il l’a installé ?

## 02 Règles du jeu

### Le premier coucher du soleil

La première journée tient dans la clairière. Un bourdon prisonnier du dé à coudre guide le regard. Lorsqu’on le libère, il frappe le métal, puis se pose sur le bouton. Les indications s’effacent à la première action correcte.

| Horloge | Action proposée | Réponse du monde |
|---|---|---|
| 00:00–01:00 | Marcher, regarder, dégager le dé. | La cloche sonne. La première racine s’allume jusqu’au Cœur. |
| 01:00–03:00 | Casser 2 brindilles, peigner 2 herbes. | +8 bois, +6 fibres. Les silhouettes de travaux apparaissent. |
| 03:00–05:00 | Poser l’établi, tresser 1 corde. | −4 bois, −4 fibres en tout. Le treuil de poche se déplie à la berge. |
| 05:00–07:00 | Remonter le bouton et monter le monte-charge. | −2 bois, −1 corde, −1 bouton. Un panier dessert le balcon initial. |
| 07:00–10:00 | Ramasser 2 épis, bâtir 1 palissade. | +12 graines, −2 bois, −1 fibre. Un seul sentier porte des traces. |
| 10:00–12:00 | Examiner la piste et s’entraîner sur une pomme de pin. | Deux coups de cloche. La piste nord se couvre de poussière noire. |
| 12:00–16:00 | Repousser 2 vagues puis ramasser le butin. | La lueur se propage dans les cernes. Le dé reflète l’entrée du premier repaire. |

**Solde du parcours**, avant tir ou butin, pour un stock initial vide et un dépôt commun à chaque retour — 0 bois, 1 fibre, 12 graines. Le treuil et l’établi sont facultatifs pour défendre. Les nœuds du tutoriel restent balisés jusqu’à la récolte. L’objectif se recalcule si un partenaire les a déjà utilisés.

#### Dès le deuxième jour

À l’aube, annoncer la météo, le prochain danger et un seul besoin choisi sur le tableau de la réserve. Le joueur peut le remplacer par n’importe quel plan connu. À 10:00, proposer le rappel gratuit depuis le monde, puis laisser 120 s pour finir le trajet. À 12:00, les monstres émergent. À 16:00, ils se retirent avant la reprise de la récolte.

> **Raccourci** — Après le premier cycle, avancer au crépuscule au bivouac ou à la souche exige l’accord de tous pendant 8 s. Un refus ou un silence annule. Les minutes sautées ne produisent rien. Une nuit commencée se joue ou se sauvegarde.

### Le jardin à hauteur de museau

**1 H** vaut la hauteur d’un personnage debout, soit 4 cm réels et une unité moteur. Un jardin de 24 × 18 m représente donc 600 × 450 H. Traverser sa longueur en ligne droite prend 150 s au pas de course ordinaire. Les détours et la verticalité donnent sa profondeur au monde.

| Mode | Règle de mouvement | Accès et sécurité |
|---|---|---|
| À pied | Marche 2 H/s, course 4, sprint 6 pour 10 endurance/s. Saut 1,1 H. | Dès le départ. Une bordure de 0,45 H se franchit seule. |
| Escalade | 1,5 H/s, 12 endurance/s. Repos aux nœuds tous les 8 H. | Fibres claires sur les tiges. À zéro, glisser vers la prise basse. |
| Samare | 5 H/s, perte de 1 H par 4 H parcourus, 5 endurance/s. | P2. À zéro, parachute vertical. Ouverture au-dessus de 1,5 H. |
| Feuille-radeau | 3 H/s, 5 à deux en pagayant. Virage de 90° en 1 s. | P3. Disponible aux pontons après fabrication. Rappel à vide en 5 s. |
| Scarabée | 8 H/s au sol, saut de 2 H, 2 charges lourdes. | P4. Selle à la souche. Attend à l’entrée des intérieurs. |
| Dirigeable en coquille | 7 H/s, montée 2 H/s, plafond local +24 H. | P6. Amarres sur les belvédères visités. Descente douce en cas de départ. |

#### Météo annoncée au cadran

À l’aube, tirer un seul épisode pour la journée, sur une graine enregistrée. Premier jour toujours clair. Début à 04:00, fin à 07:00. Le soleil revient au crépuscule. La cloche garde son timbre et sa direction par tous les temps.

- **Clair, 50 %** — Thermiques sur les pierres, +2 H/s verticaux en vol plané.
- **Pluie, 20 %** — Impact de rayon 1,2 H toutes les 4 s près d’un voyageur exposé, préavis circulaire de 1,5 s. Retire 12 PV et repousse de 1 H. Sous une feuille ou dans le périmètre protégé, aucun impact.
- **Vent, 20 %** — Traînées de pollen 2 s avant une poussée de 2 H/s pendant 4 s toutes les 15 s. En vol et sur l’eau seulement. Se replier sur une amarre reste gratuit.
- **Brume, 10 %** — Visibilité à 15 H. Les silhouettes des alliés et les balises persistent. Les hauteurs au-dessus de 10 H dégagent la vue.

### Deux mains ou quatre

Maintenir l’action près d’une prise affiche l’autre poignée chez le partenaire. Une pression sur l’icône du treuil suffit pour choisir l’option solo, même à deux. On peut ainsi passer une soirée entière dans deux régions différentes.

| Situation | Ensemble | Seul ou partenaire occupé |
|---|---|---|
| Bouton, bobine ou dé | Chaque joueur saisit un côté à moins de 1,5 H. Le premier guide à 3 H/s. L’autre incline pour passer les obstacles de 1 H. | Treuil de poche fourni, ancrage 2 s, traction à 1,5 H/s sur 10 H, puis réancrage gratuit. |
| Rebord de 2 à 3 H | Le premier s’accroupit, le second monte en 1 s puis lâche la corde intégrée. | Fixer la poulie de poche sur l’anneau en 4 s. Montée en 2 s. |
| Traversée de la mare | Premier à bord à la barre. Le second rame ou utilise sa fronde. Échanger les places en 0,5 s à l’arrêt. | Toucher un cap pour le tenir 6 s, tirer, puis reprendre la barre. |
| Siège sur deux flancs | L’un attire les bêtes, l’autre remplit les paniers ou répare. Chacun peut changer de rôle immédiatement. | Un ordre « Tenir » fait défendre le second chemin aux soldats. Une voie de moins aux grands paliers. |
| Garde à terre | Relever à moins de 2 H par maintien de 2 s. Une esquive annule sans coût. | Retour automatique au dernier fanal après 8 s. |

#### Quand le duo se sépare

Au-delà de 2 H entre les poignées, le déplacement s’arrête. Après 1 s de relâchement, l’objet repose au dernier sol stable et le treuil apparaît. Si le pilote du radeau part, le passager prend la barre, cap maintenu 3 s. Une courte échelle commencée va jusqu’au rebord. La corde reste en place. Chaque charge garde son identifiant jusqu’à sa transformation à la réserve.

**Se retrouver.** Toucher le portrait trace le plus court chemin praticable avec son équipement. Hors combat, le rappel de 4 s conduit à la souche, avec un délai de 120 s entre usages. Il dépose les charges lourdes au sol. Le rappel proposé au crépuscule ignore le délai. Une attaque interrompt le canal.

> **Objet persistant** — Un bouton monté sur le treuil porte encore l’éclat ébréché qu’il avait dans la boue. Le registre conserve le lieu de découverte et les portraits des porteurs.

### Faire grandir la souche

Le Cœur se niche dans une cavité de 6 H de rayon. L’écorce s’ouvre en coupe quand on entre dans le menu. Chaque niveau entoure un puits central de 2 H, réservé au panier. Une branche déjà accessible sert de balcon au premier jour.

#### Poser, déplacer, démonter

1. Choisir un plan. Le jeu projette sa silhouette à 1,5 H devant soi. Le doigt déplace l’ombre avec un décalage d’affichage de 48 points vers le haut.
2. Accrocher au pas de 0,25 H ou maintenir pour décaler librement de 0,12 H. Rotation par crans de 15°. Les murs suivent la courbe tangente à l’écorce.
3. Vérifier la surface porteuse sous au moins 80 % du socle et garder 1 H de passage jusqu’à chaque porte. Les ponts et cordes demandent deux ancrages. Une défense peut barrer une piste si les assaillants peuvent l’attaquer.
4. Confirmer pour débiter la réserve et lancer le chantier. À deux, la première validation reçue réserve la zone. La seconde retrouve sa silhouette à côté, avec le motif du refus.

Hors combat, déplacer un module est gratuit et instantané. Le démontage exige le maintien de 1,5 s et rend 75 % de chaque matériau, arrondi à l’inférieur, plus toute pièce lourde intacte. Récupération intégrale pendant les 10 premières secondes si le module n’a pas servi. Refuser un retrait qui isolerait une pièce, supprimerait un stock ou laisserait un occupant dans le vide.

#### Habiter un atelier

| État | Indice dans la coupe | Action directe |
|---|---|---|
| Travail | Bielle qui tourne, jauge cousue à la toile | Voir le lot, changer l’ordre des prochains lots. |
| Manque | Panier renversé et dessin de l’ingrédient | Désigner un gisement ou relever le seuil de collecte. |
| Plein | Couvercle qui saute | Déposer en réserve, réaffecter un porteur. |
| Brisé | Mèche fumante, clé fendue | Lire le coût et envoyer un réparateur. |

Le Cœur et les escaliers naturels sont indémontables. Une nouvelle couronne ouvre un accès à pied même sans monte-charge. Au maximum, 48 constructions de travail et de défense, 24 liaisons et 60 décors par monde. Le menu montre chaque limite avant l’achat.

> **La nuit** — Pendant un siège, seuls les soins, les réparations, les ordres et le ravitaillement restent disponibles sur la piste. La construction reprend au lever du jour.

### La maison travaille en votre absence

Tant que le monde tourne, les ouvriers récoltent, livrent et alimentent les ateliers, même si les deux caméras sont loin. Fermer le monde suspend les horloges. Les ouvriers extérieurs rentrent à 10:00. Ceux du périmètre et les ateliers continuent tant que leur poste tient.

#### Programmer un atelier en trois gestes

Toucher l’atelier, choisir un produit, puis « Une fois », « ×5 » ou « Maintenir un stock ». Un atelier contient trois ordres et travaille sur un seul lot à la fois. Les commandes prioritaires passent devant les lots en attente. Un lot commencé va à son terme. L’écran indique les intrants manquants et l’heure de livraison.

- **Réserver.** Au départ du lot, prendre les ingrédients dans le casier local et réserver la place de sortie. Chaque casier a 12 places par type. Annuler avant démarrage libère la réservation. Un atelier brisé conserve le contenu et le temps restant.
- **Acheminer.** Une route fixe relie une source et un destinataire. À capacité égale, livrer d’abord le poste en rupture, puis le plus ancien ordre, puis le plus petit identifiant. Interdire qu’un même colis soit promis à deux porteurs.
- **Limiter.** Pour une cible de 20 graines, compter le stock du destinataire, les colis en trajet et les sorties promises. Arrêter lorsque la cible est atteinte ou dépassée et reprendre sous 16. Un lot indivisible peut dépasser la cible, jamais la capacité.
- **Réagir.** Après 30 s sans progrès, afficher la première cause exacte. Une route coupée dépose le colis dans un panier récupérable à son origine, sans en créer de copie.

#### Banc d’essai du potager

Un potager transforme 1 humus en 6 graines toutes les 60 s. Une tourelle en dépense 1 toutes les 2 s. Un porteur de capacité 6 parcourt 12 H à 3 H/s dans chaque sens, plus 2 s de manutention par trajet complet. Il peut livrer 36 graines/minute si la source suit.

**Cas à tester.** Charger 12 graines dans une tourelle, réserver 2 humus au potager et démarrer les deux à la première cible. Les 12 tirs couvrent 24 s de feu. La récolte à 60 s arrive à 65 s. Pour couvrir 60 s de feu sans interruption, il faut 30 graines déjà accessibles, dont 18 supplémentaires dans le panier voisin, avec un porteur affecté au réassort.

> **Choix utile** — Avec ses 6 graines/minute, un seul potager assure 20 % du débit de tir continu. Le joueur peut donc préparer un stock, ralentir les cibles ou construire un deuxième potager.

### Les sept notes du Cœur

Chaque palier P ouvre la région R de même rang. Dans cette région, réveiller deux vannes de jour, puis vaincre le gardien de nuit libère la note locale. Une victoire en siège au palier en cours allume le second verrou. L’ordre est libre. Les deux acquis restent valides après une défaite.

| Palier | Rayon, niveaux | PV du Cœur | Coût pour entrer au palier | Changement visible |
|---|---|---|---|---|
| P1 | 12 H, 1 | 300 | Installation gratuite | Dé suspendu, balcon |
| P2 | 15 H, 1 | 400 | 12 bois, 6 fibres, 2 cordes | Volets en pétale |
| P3 | 18 H, 2 | 500 | 16 bois, 4 cordes, 6 humus | Ponton, étage vitré |
| P4 | 21 H, 2 | 600 | 20 bois, 8 roseaux, 4 cires | Pales du moulin |
| P5 | 24 H, 3 | 700 | 24 bois, 6 cordes, 8 résines | Verrière d’ambre |
| P6 | 27 H, 3 | 800 | 28 bois, 8 rivets, 6 tissus | Ascenseur extérieur |
| P7 | 30 H, 4 | 900 | 32 bois, 12 rivets, 8 pierres | Couronne de cloches |

**Passage.** À la souche de jour, l’hôte engage les matériaux depuis la réserve. Le Cœur pousse en 20 s. Si moins de 20 s restent avant le crépuscule, proposer l’aube suivante. Ouvrir physiquement le passage, étendre les chemins constructibles et annoncer la nouvelle menace. La première nuit du nouveau palier est un siège.

#### Trois branches de plans

- **Voyage** — Treuil de poche → samare (P2) → radeau (P3) → selle (P4) → dirigeable (P6). Le plan est gravé sur la première vanne de chaque région concernée, accessible à pied. Le franchissement principal vient après.
- **Foyer** — Établi → cultures et pucerons (P2) → ruche (P3) → moulin (P4) → forge (P5). Les plans s’ouvrent avec le palier. On peut tout alimenter à la main.
- **Défense** — Palissade → piège et tourelle (P2) → archer et renforts (P3) → bouclier (P4) → acier (P5) → lumière concentrée (P7).

Une vanne s’ouvre par interaction de 2 s, même seul. Aucun tirage rare ne conditionne une amélioration. La carte épingle chaque ingrédient déjà accessible et montre le trajet depuis le dernier fanal.

### Tenir jusqu’à l’aube

La nuit alterne entre **siège** et **nuit libre**. La première est un siège, puis l’alternance reprend après chaque siège imposé par une montée de palier. Au matin, le cadran affiche soit deux épines, soit une lune. Seuls les animaux paisibles subsistent de jour.

#### Corps à corps et tir

Chaque personnage commence à 100 PV et 100 endurance. Régénération de 18 endurance/s après 0,8 s sans dépense. Les dégâts entiers sont arrondis au plus proche, les demis vers le haut. Les alliés ne se blessent jamais. Aucun coup ne traverse une paroi pleine.

| Geste | Coût, durée | Effet avec l’équipement initial |
|---|---|---|
| Appui bref | 0, cycle 0,6 s | Aiguille de pin, 12 dégâts à 1,6 H sur 90°. Trois coups tuent une araignée. |
| Maintien et relâchement | 20 endurance, charge 1 s puis 0,4 s | 32 dégâts à 2 H, brise la garde et interrompt une attaque ordinaire. |
| Viser et tirer | 1 graine, cycle 0,8 s | Fronde, 16 dégâts à 12 H. Aimantation de 12° vers la cible marquée. |
| Esquiver | 25 endurance, durée 0,4 s | 2,5 H, invulnérable de 0,05 à 0,30 s, délai 0,8 s. |
| Panser | 1 baume, 1 s | +40 PV, délai de 8 s. En cas d’interruption le baume reste dans le sac. |
| Réparer | 1 bois, 2 s | +50 PV à un module ou au Cœur, plafond des PV initiaux. Consommation à la fin. |

#### Deux façons de passer la nuit

En siège, les traces au sol indiquent les voies avant chaque vague. La souche continue à se défendre même si les deux joueurs restent dehors. Aucune patrouille supplémentaire. Le Cœur tient s’il lui reste au moins 1 PV à 16:00. Chaque vague entièrement détruite rapporte 4 graines à la réserve. Une victoire donne le verrou du palier et 4 bois.

En nuit libre, pas d’attaque de la maison. Toutes les 30 s, faire apparaître près de chaque groupe dehors une paire d’ennemis locaux à 15–22 H, hors champ. Maximum de 6 hostiles errants en tout. Le périmètre protégé les repousse. À l’entrée d’une arène, retirer les patrouilles locales. Déclencher le gardien consomme la tentative de la nuit.

### Revenir après un échec

À la première morsure, le bord de l’écran s’assombrit du côté touché. Sous 25 PV, une pulsation lente remplace les flashs. Le joueur choisit entre s’abriter, appeler l’autre ou prendre le risque de finir une réparation.

| Incident | Conséquence immédiate | État au retour |
|---|---|---|
| Chute au-delà de 4 H | 5 PV par H entier excédentaire, maximum 35 PV. | Au sol praticable le plus proche. |
| Eau profonde | Nage 1 H/s pendant 6 s, icône de rive. | Retour sec à la berge, −10 PV au plus, minimum 1 PV. |
| Personnage à 0 PV | À terre 8 s. Pas de butin perdu. | Relevé à 50 PV ou fanal à 60 PV, protection 3 s. |
| Équipe entière à terre en arène | Fermer la rencontre, retirer le gardien. | Prochaine nuit libre, vannes acquises, boss à tous ses PV. |
| Module à 0 PV | Effondrement sur place, les ennemis peuvent passer. | Une réparation le réactive. Aucun coût de reconstruction. |
| Cœur à 0 PV | Interrompre la vague, éteindre la cloche, passer à l’aube. | Cœur à 50 %, bâtiments et inventaires conservés. Une nuit libre de répit. |

À chaque aube ordinaire, restaurer les personnages et ajouter 25 % des PV maximaux du Cœur. Les modules gardent leurs dégâts. Après deux sièges perdus de suite, offrir gratuitement une palissade temporaire à l’entrée la plus touchée pour le prochain siège. Après une victoire, retirer cette aide. Une option permanente de confort réduit les dégâts reçus de 30 % pour toute l’équipe, sans modifier les récompenses.

#### Garder le fil

Chaque matin, une seule fiche compare ce qui est entré en réserve, ce qui a cassé et ce qui a été débloqué. Toucher une ligne envoie vers l’objet dans le monde. L’historique conserve les sept dernières fiches.

**Exemple.** Un joueur a construit sa tourelle face au mauvais sentier. La fiche superpose les trajectoires des attaquants aux cônes de portée et indique « 0 tir, panier plein ». Il peut déplacer la tourelle gratuitement avant la nuit suivante.

> **Filet de sécurité** — Si toutes les défenses tombent, on dispose toujours de l’aiguille de pin, du treuil de poche et d’un chemin de récolte à pied. La souche ne peut jamais être supprimée par un siège.

## 03 Catalogue

### Sept chemins dans le même jardin

Depuis la souche, on voit le manche d’un transplantoir, le toit de la remise et la fourche du chêne. Ils permettent de s’orienter sans carte. Le premier trajet suit les racines étouffées. Chaque purification rouvre un raccourci vers le centre. Les distances indiquent le trajet d’aller par le chemin nouvellement ouvert.

| Région et accès | Relief à traverser | Vannes de jour, dans l’ordre du trajet | Faune paisible et patrouille nocturne |
|---|---|---|---|
| R1 • Clairière du dé, 36 H | Empreinte de botte, tunnel sous un gland | Déloger le bourdon puis tourner le dé couché | Bourdon, limace et araignée |
| R2 • Potager penché, 115 H à l’est | Étiquettes de zinc au-dessus de rigoles sèches | Tirer le ruban du sachet puis planer vers la pince | Pucerons, deux araignées |
| R3 • Mare aux roseaux, 170 H au sud-est | Lac dans une soucoupe fendue | Relever l’anse à quai puis gagner le bouchon flottant | Gerris, guêpe et limace |
| R4 • Compost chaud, 195 H au sud | Tunnels de peaux d’orange, poches de vapeur | Tourner la fourche puis hisser la peau de fruit | Cloportes, mille-pattes et limace |
| R5 • Remise à couture, 245 H à l’ouest | Tiroir à fils et ciseaux rouillés | Tendre le fil puis croiser les lames du pont | Poissons d’argent, guêpe et ronce |
| R6 • Mur de lierre, 280 H au nord-ouest | Joints effrités, gouttière à +18 H | Dégager l’amarre puis atteindre le crochet du toit | Escargots, mille-pattes et ronce |
| R7 • Grand chêne, 330 H au nord | Racine creuse, réservoir pris dans le bois | Ouvrir la bonde puis aligner le flotteur en hauteur | Lucioles, deux ronces |

#### Découpage d’une région

Prévoir un fanal de retour à l’entrée, deux vannes qui restent ouvertes séparément, une arène de 18 H de diamètre, un point haut et une cache. Six gisements communs au minimum par région, plus les gisements locaux. La clairière dispose du double de chaque minimum commun pour accueillir deux débutants.

En bord de région fermée, une haie tressée aussi haute que le plafond de vol indique le palier requis par le nombre de bourgeons. Sa croissance est immobile de jour. Après ouverture, les traces au sol conduisent au fanal et l’ancienne bordure devient un chemin à double sens.

### Ce que raconte la pluie

Une citerne abandonnée fuit dans un sachet d’encre noire. L’encre a remonté les vieilles mèches d’irrigation et fait pousser une ronce qui se nourrit de lumière. Le jour, elle dort, incrustée dans le bois. La nuit elle anime les épines plantées sur le dos des bêtes. Chaque note décolle une mèche de la ronce.

| Lieu | Belvédère et manipulation secrète | Trace trouvée et récompense de cache |
|---|---|---|
| Clairière | Sur le manche du transplantoir, regarder par le trou de la poignée. | Un fil rouge indique une fente. Plan du tabouret-bouchon. |
| Potager | Depuis le sachet, suivre l’ombre de l’étiquette à midi du jeu, à 05:00. | « Ne laisse pas sécher les mèches. » Plan du toit en pétales. |
| Mare | Sur la poignée de la soucoupe, aligner deux reflets de lune. | L’encre flotte à contre-courant. Motif ondulé. |
| Compost | Depuis la fourche, faire rouler une noisette dans la cheminée froide. | Le plan d’arrosage dessiné sur une écorce. Teinte mandarine. |
| Remise | Depuis la bobine, tirer deux fois sur le fil rouge. | Un buvard porte l’empreinte de la fuite. Plan du hamac. |
| Mur | Depuis le coude de gouttière, suivre le son d’un clou libre. | « L’eau venait du chêne. » Broche en cuivre. |
| Chêne | Au sommet du flotteur, orienter le miroir vers la souche. | Les sept mèches dessinent une main ouverte. Cape de nuit. |

**Trois voix.** Silex, un vieux scarabée, montre où le bouton était accroché. Mie, l’apicultrice de la mare, reconnaît l’odeur de l’encre. Au mur, la couturière Aune donne la dernière direction en nouant un fil autour d’une pointe. Chaque rencontre dure moins de 12 s. Les bribes de journal tiennent en 18 mots et restent consultables après le départ du personnage.

#### La dernière note

Après le siège P7 et la victoire sur la Ronce mère, l’hôte peut sonner à l’aube. Les deux joueurs tirent chacun une corde, ou le treuil bloque la première. Pendant 25 s, les sept notes suivent la vague d’eau propre jusqu’au dé de la souche. Le bouton rouge y prend le reflet du premier ciel clair. Générique esquivable, puis sauvegarde à la même aube.

Les régions restent purifiées. Les nuits sont désormais paisibles par défaut. La cloche propose des souvenirs rejouables, duels de gardiens ou sièges de trois vagues avec une voie inversée. Une médaille par région décore la couronne. Les caches, les plans et toutes les constructions restent accessibles.

### Stocks et récoltes

Les gisements sont partagés. Une collecte terminée crédite un seul sac. Les nombres ci-dessous sont les rendements de base. Les gisements notés « aube » se reconstituent à l’aube suivante, les autres après le temps indiqué en jeu actif. Un objet lourd déjà sorti de son emplacement doit être livré avant sa réapparition.

| Ressource | Première source | Quantité par prise | Temps et retour |
|---|---|---|---|
| Bois | R1, brindille ou allumette | 4 | 3 s, 180 s |
| Fibre | R1, brin d’herbe | 3 | 2 s, 150 s |
| Graine | R1, épi | 6 | 2 s, 180 s |
| Rosée | R1, perle au pied des feuilles | 2 | 1 s, 120 s |
| Bouton | R1, empreinte de botte | 1 lourd | Transport, aube |
| Humus | R2, sillon noir | 3 | 3 s, 180 s |
| Pétale | R2, fleur au sol | 3 | 2 s, 150 s |
| Roseau | R3, tige creuse de la berge | 4 | 3 s, 180 s |
| Bouchon | R3, laisse de rive | 1 lourd | Transport, aube |
| Résine | R4, écorce chaude | 2 | 4 s, 180 s |
| Métal | R5, épingle ou aiguille cassée | 3 | 4 s, 240 s |
| Fil | R5, couture défaite | 4 | 2 s, 150 s |
| Bobine ou dé | R5, tiroir bas, un de chaque | 1 lourd | Transport, aube |
| Pierre | R6, joint de chaux | 4 | 3 s, 180 s |
| Sève claire | R7, racine saine | 2 | 3 s, 240 s |

Par région, 2 brindilles, 2 herbes, 1 épi et 1 perle au minimum. Prévoir 4 nœuds de chaque ressource locale légère dans sa région d’origine. Un gisement lourd par type à son lieu indiqué. Les premières tiges de roseau sont du côté accessible à pied.

**Capacités.** Sac de 8 cases de 20 unités identiques, équipement à part. En cas de manque de place, laisser le reliquat sur le nœud. Coffre initial de 80 unités par type, dont 4 par type lourd. L’excédent d’une récompense va dans un panier à retirer près du Cœur. Le partenaire peut prendre ou déposer des matériaux, jamais fouiller le sac de l’autre.

### Chantiers et ateliers

Les coûts sont prélevés une fois, au lancement du chantier. Les durées s’appliquent en parallèle, jusqu’à trois chantiers. Les diamètres au sol incluent les pieds. Les liaisons indiquent une portée maximale. Les défenses ont leur propre barème.

| Module | Palier | Matériaux | H / PV / s | Usage |
|---|---|---|---|---|
| Établi | P1 | 4 bois, 2 fibres | 2 / 100 / 5 | Cordage, tenue, voyage |
| Réserve | P1 | 6 bois, 2 cordes | 3 / 160 / 10 | +80 par type, +4 par type lourd, limite 3 |
| Monte-charge | P1 | 2 bois, 1 corde, 1 bouton | 1 / 100 / 6 | 12 unités ou 1 lourd par étage en 4 s |
| Pont d’écorce | P1 | 4 bois, 2 cordes | 8 / 120 / 8 | Portage entre deux rives |
| Corde verticale | P1 | 1 corde | 6 / 60 / 3 | Grimper sans endurance |
| Cuisine | P1 | 4 bois, 1 corde | 2 / 90 / 6 | Baumes et repas |
| Potager | P2 | 4 bois, 2 humus | 2 / 90 / 8 | Graines |
| Champignonnière | P2 | 3 bois, 2 fibres, 1 humus | 2 / 80 / 8 | Champignons |
| Élevage de pucerons | P2 | 4 fibres, 2 pétales | 2 / 80 / 8 | Miellat |
| Caserne | P2 | 8 bois, 2 cordes | 3 / 180 / 15 | Recruter et équiper les gardes |
| Ruche | P3 | 4 roseaux, 2 cordes | 2 / 100 / 12 | Cire des petites abeilles |
| Moulin | P4 | 8 bois, 4 roseaux, 1 bouchon | 3 / 140 / 15 | Farine et tissu |
| Forge | P5 | 6 bois, 4 métaux, 1 dé | 3 / 180 / 20 | Rivets et outils en acier |
| Métier à fil | P5 | 4 bois, 1 bobine | 2 / 110 / 10 | Double la sortie de tissu du moulin lié |
| Quai aérien | P6 | 8 bois, 4 pierres, 2 rivets | 3 / 160 / 16 | Départ et retour du dirigeable |

**Deux façons de construire.** Depuis le sol, utiliser le marteau du nécessaire initial. Depuis la coupe, choisir un niveau puis un emplacement. À l’extérieur du rayon, seuls ponts et cordes sur ancrages balisés sont autorisés. Les matériaux restent à la charge de la réserve. Un fanal déverrouillé sert de relais pour les travaux éloignés.

### Recettes de production

La synthèse d’un lot occupe le poste indiqué. Les sorties sont des piles classiques. Les produits de soin ont une case rapide. Toutes les recettes de ce tableau s’ouvrent avec le poste correspondant, sauf le tissu qui nécessite le fil de la remise.

| Poste | Entrée par lot | Sortie | Durée | Destination courante |
|---|---|---|---|---|
| Établi | 2 fibres | 1 corde | 4 s | Pont et outils |
| Cuisine | 1 rosée, 2 graines | 1 baume | 6 s | +40 PV |
| Cuisine | 2 champignons, 1 miellat | 1 soupe | 8 s | +20 endurance maximale pendant 180 s |
| Cuisine | 1 farine, 1 miellat | 2 galettes | 8 s | +30 endurance immédiate |
| Potager | 1 humus | 6 graines | 60 s | Tourelle ou fronde |
| Champignonnière | 1 humus, 1 rosée | 3 champignons | 45 s | Soupe et recrutement |
| Élevage | 2 pétales | 3 miellats | 40 s | Cuisine et ruche |
| Ruche | 2 miellats | 2 cires | 50 s | Cœur et lanternes |
| Moulin | 6 graines | 2 farines | 20 s | Galettes |
| Moulin | 2 fils | 1 tissu | 15 s | Voile et sac |
| Forge | 3 métaux, 1 résine | 4 rivets | 25 s | Cœur et armes |
| Forge | 1 métal, 1 bois | 2 pointes | 12 s | Armement renforcé |

**Repas.** Usage en 1 s, hors attaque, délai partagé de 8 s avec le baume. Une seconde soupe renouvelle la durée. Quand l’effet cesse, ramener l’endurance à son nouveau plafond si nécessaire.

#### Passer de P3 à P4

Avec un élevage et une ruche vides, réserver 4 pétales. Les deux lots de miellat sortent à 40 et 80 s. Si on les livre immédiatement, la ruche travaille de 40 à 90 s, puis de 90 à 140 s. Résultat à 140 s, 4 cires et 2 miellats en trop. Ajouter au coffre les 20 bois et 8 roseaux du Cœur. Le coût de pose des ateliers reste distinct.

Pour P6, deux lots de forge consomment 6 métaux et 2 résines. Six lots de moulin en parallèle demandent 12 fils, ou 6 avec le métier à fil. Le second chemin réduit les allers-retours au prix d’un transport de bobine.

### Trousse, équipement et trouvailles

Chaque personnage reçoit une aiguille de pin, une fronde, une serpe, un marteau et un treuil de poche avec poulie. Tout outil est permanent. Les améliorations sont individuelles. Le plan est partagé dès sa découverte. Les véhicules sont communs, avec deux places chacun.

| Objet ou amélioration | Accès et poste | Coût et durée | Effet |
|---|---|---|---|
| Samare | P2, établi | 3 pétales, 2 fibres, 6 s | Vol plané individuel |
| Feuille-radeau | P3, établi | 4 roseaux, 2 cordes, 12 s | Navigation en duo |
| Selle de scarabée | P4, établi | 3 résines, 3 cordes, 15 s | Appel sur sol dégagé |
| Dirigeable | P6, quai | 4 tissus, 4 rivets, 6 roseaux, 30 s | Gonfle une coquille amarrée au quai |
| Serpe II | P2, établi | 3 bois, 1 corde, 6 s | Récolte en 75 % du temps |
| Serpe III | P5, forge | 2 pointes, 2 rivets, 12 s | Récolte en 50 % du temps |
| Armes II | P3, établi | 4 roseaux, 2 cires, 10 s | Coup 16, charge 42, tir 21 |
| Armes III | P5, forge | 4 pointes, 2 rivets, 15 s | Coup 21, charge 55, tir 28 |
| Sac doublé | P5, établi | 2 tissus, 1 corde, 8 s | 12 cases |
| Manteau ciré | P3, établi | 4 cires, 3 pétales, 10 s | +20 PV maximaux, aspect libre |
| Broche solaire | P7, forge | 3 sèves claires, 2 rivets, 12 s | Charge étourdit 1 s les bêtes ordinaires |

Les rangs III exigent le rang II correspondant. Les coûts d’équipement partent du sac ou, à la souche, de la réserve sur choix explicite. Un véhicule vide peut être rappelé en 5 s à sa station. Un second joueur peut fabriquer sa propre samare.

#### Chez soi

Le plan de cache ajoute à l’établi un décor sans collision, posable en 4 s. Tabouret pour 1 bouchon, toit pour 3 pétales, hamac pour 2 tissus et 1 corde. Le tabouret s’aperçoit dès R1 dans le catalogue, avec la mare indiquée sur sa ligne de matériau. Les quatre autres caches accordent directement une option d’apparence aux deux occupants présents et au prochain invité qui consulte l’album.

### Les petites mains et la garnison

Le Cœur recrute les ouvriers en 8 s, la caserne les soldats en 12 s. Aucun salaire périodique. Limites respectives de 2 et 0 en P1, puis 4 et 2 en P2, 6 et 3 en P3, 8 et 4 en P4, 10 et 5 en P5, 12 et 6 dès P6. Le duo partage le plafond.

| Ouvrier | Disponibilité et prix | Affectation et débit |
|---|---|---|
| Scarabée porteur | P1, 6 graines | Route de transport, 6 unités, 3 H/s, 1 s à chaque extrémité. |
| Cloporte | P2, 2 champignons | Récolte les ressources légères d’un type marqué dans un rayon de 15 H, 3 H/s, temps de base doublé. Dépose au bac de chantier de 12 unités. |
| Abeille | P3, 2 miellats | Livre rosée, pétales ou miellat par-dessus les obstacles, 4 unités, 5 H/s, 1 s à chaque extrémité. |
| Longicorne | P4, 2 galettes | Répare les ateliers dans un rayon de 8 H, 1 bois pour 50 PV en 6 s, Cœur exclu. |

Le bac de chantier accompagne le cloporte à la pose de sa balise. Les ouvriers ne combattent pas. Une attaque sur leur poste les renvoie au Cœur jusqu’à sa réparation. Hors champ, conserver la distance à parcourir et les échéances, puis reconstruire la pose sur la même route au retour.

| Soldat | Coût et accès | PV | Dégâts et cadence | Poste |
|---|---|---|---|---|
| Lancier | P2, 3 bois, 4 graines | 80 | 10 toutes les 1,2 s | Pique à 2 H, deux ennemis alignés. |
| Archer | P3, 3 roseaux, 1 corde | 55 | 9 toutes les 1,5 s | Air et sol à 10 H, flèches de pin illimitées. |
| Bouclier | P4, 3 résines, 3 bois | 140 | 5 toutes les 2 s | Bloque deux marcheurs à 1 H, dégâts frontaux divisés par deux. |

**Commandement.** Poser un fanion par soldat. « Tenir » limite la poursuite à 3 H. « Suivre » maintient une distance de 2 H dans le périmètre. « Cibler » dure 8 s. Si l’ordre est impossible, reprendre le fanion. À 0 PV, repli jusqu’à l’aube. Soins complets au matin.

Chaque soldat peut gagner un galon en P5 pour 1 pointe et 1 tissu à la caserne en 10 s. Ajouter 25 PV et 3 dégâts par coup. Un fil doré à la base de l’arme indique le rang.

### Défendre une piste

Les sentiers nord, est et sud débouchent sur le puits central. Les ennemis apparaissent 8 H au-delà du rayon protégé et suivent le chemin praticable le plus court. Ils frappent tout obstacle à portée sur ce chemin. Un attaquant proche les détourne pendant 3 s, sauf priorité spéciale.

| Défense | Construction | PV | Effet de départ |
|---|---|---|---|
| Palissade d’épines | P1, 2 bois, 1 fibre, 4 s | 120 | Segment de 3 H. Renvoie 4 dégâts par coup de contact. |
| Fosse de bardane | P2, 3 fibres, 1 humus, 5 s | 50 | Disque de 2 H. 15 dégâts et vitesse réduite de moitié 3 s. Retour après 10 s. |
| Tourelle à graines | P2, 6 bois, 2 cordes, 1 bouton, 10 s | 90 | 14 dégâts à 10 H toutes les 2 s. Chargeur de 12 graines. Air puis sol. |
| Lanterne à lucioles | P3, 2 cires, 2 roseaux, 8 s | 70 | Repousse de 2 H toutes les 6 s dans un rayon de 4 H. Pas d’effet sur les gardiens. |

Le socle d’une tourelle ou d’une lanterne mesure 1 H de diamètre. Un panier de 24 graines accompagne la tourelle. Quand le chargeur tombe à 6 graines, un porteur affecté au réassort peut prélever dans ce panier. Le joueur transfère jusqu’à 12 graines en 1 s. La prise de contrôle manuelle permet de viser une autre piste à cadence inchangée. À distance égale, viser l’ennemi le plus près du Cœur.

**Renforts.** P3, doubler les PV d’une palissade pour 3 bois et 2 roseaux. P5, ajouter 6 dégâts à une tourelle pour 2 rivets. P7, élargir le rayon d’une lanterne à 6 H pour 2 sèves claires. Chaque opération dure 6 s, une seule fois par module, hors siège.

#### Ennemis ordinaires

| Espèce | PV | Coup / intervalle | H/s | Signal, comportement et parade |
|---|---|---|---|---|
| Limace | 48 | 8 / 2 s | 1 | Se gonfle 1 s, vise les murs. Charger sur le côté. |
| Araignée | 36 | 12 / 1,5 s | 2,8 | Se tasse 0,7 s avant un bond de 3 H. Esquiver de côté. |
| Guêpe noire | 32 | 14 / 2 s | 3 | Siffle 1 s, survole les murs, plonge sur le tireur. Tir ou coup à l’impact. |
| Mille-pattes | 84 | 18 / 2 s | 1,8 | Cliquetis 1,2 s. Garde frontale réduisant de moitié les dégâts jusqu’au coup chargé. |
| Ronce vive | 110 | 20 / 2,5 s | 1,4 | Marque le sol 1,4 s, frappe en ligne sur 4 H. Reculer derrière elle. |

### Régler la pression

Les compositions ci-dessous fixent le nombre total de créatures par vague en solo. Lire **L**imace, **A**raignée, **G**uêpe, **M**ille-pattes et **R**once. Une vague utilise les mêmes statistiques dans toutes les régions. Les nouvelles espèces et les angles d’arrivée portent la difficulté.

| Palier | Vague 1 | Vague 2 | Vague 3 | Voies solo / duo |
|---|---|---|---|---|
| P1 | 2L | 2A 1L | — | 1 / 1 |
| P2 | 2L 2A | 4A | 3L 2A | 1 / 2 |
| P3 | 2L 2G | 3A 2G | 3L 2A 2G | 1 / 2 |
| P4 | 2M 2A | 2L 3G 1M | 3A 2M 2G | 2 / 3 |
| P5 | 1R 3A | 2M 3G 1R | 2R 3A 2L | 2 / 3 |
| P6 | 2M 3A 2G | 2R 4G 2L | 3M 2R 3A | 2 / 3 |
| P7 | 2R 3M 2G | 3R 3G 3A | 3R 3M 2G 2A | 2 / 3 |

**Chronologie.** Premières sorties à 12:15, 13:30 et 14:45. Signaler les voies 10 s avant. En P1, utiliser 12:15 puis 14:15. Répartir la liste dans l’ordre du tableau sur les voies à tour de rôle, une sortie par voie toutes les 2 s. Commencer au nord en P1, puis décaler la première voie d’un cran par vague. Au-delà de 14 ennemis actifs, attendre une place. À l’aube, retirer le reliquat sans prime de vague.

**Duo.** Figer l’effectif 10 s avant chaque vague. Pour deux joueurs actifs, ajouter une araignée par tranche de 3 ennemis de base, arrondie au supérieur. Si une personne part, retirer les renforts encore en file et rabattre la voie supplémentaire pour les prochains départs. Aucun ennemi visible ne change de PV. Les nouveaux arrivants participent immédiatement.

**Vérification P1.** En solo, 3 limaces et 2 araignées représentent 216 PV, soit 18 coups simples bien placés. En duo, les 2 araignées supplémentaires donnent 288 PV. Le renfort augmente la pression tout en laissant du temps pour se secourir.

> **Repère de réglage** — En P4, compter les PV perdus par voie et les secondes sans munitions. Si la médiane des munitions restantes dépasse 75 % sur dix victoires, observer les lignes de vue avant de changer les dégâts.

### Les gardiens des vannes

Lors d’une nuit libre, sonner au fanal entre 12:00 et 13:00 avec les deux vannes ouvertes. Une arène par monde à la fois. La première note est accessible dès la deuxième nuit. Les gardiens libérés laissent tomber leur épine, se redressent puis redeviennent des habitants paisibles du jardin.

| Gardien | PV solo | Signal et attaque principale | Ouverture à provoquer sous 50 % des PV |
|---|---|---|---|
| R1 • La Baveuse | 240 | Deux bulles, 1,4 s, ruée de 5 H, 14 dégâts. | La guider contre le dé. Elle s’immobilise 4 s. |
| R2 • La Fileuse | 360 | Fil tendu 1 s, bond de 4 H, 16 dégâts. | Couper deux fils au sol pour la faire descendre 6 s. |
| R3 • Le Bourdon noir | 480 | Trois survols, ombre de 1,2 s avant chaque piqué, 18 dégâts. | Tourner le miroir du bouchon pour l’éblouir 5 s à terre. |
| R4 • Cent-Anneaux | 600 | Gronde 1,5 s, traverse la piste, 22 dégâts. | Ouvrir un évent sur son passage, le ventre reste exposé 6 s. |
| R5 • La Pelote | 720 | Bobine qui tremble 1,2 s, cercle de rayon 3 H, 20 dégâts. | Guider son fil entre les ciseaux puis fermer les lames, 7 s. |
| R6 • La Veuve de chaux | 840 | Trois fissures en éventail, 1,3 s, 24 dégâts. | Faire casser les deux appuis par les fissures, chute de 6 s. |
| R7 • La Ronce mère | 1 050 | La sève remonte en 1,5 s, deux balayages de 6 H, 26 dégâts. | Rediriger l’eau vers trois racines à tour de rôle. Cœur exposé 10 s. |

**Script commun.** Attaque toutes les 5 s puis récupération au sol de 2 s dans la première moitié. À mi-vie, une coque absorbe tout dégât hors ouverture. Une pulsation indique l’objet interactif. Les actions de 1 s persistent entre deux attaques. Répéter la manipulation à la fin de chaque ouverture. L’aube interrompt le combat sans consommer les vannes. La note acquise est inscrite dans le monde, indépendamment du sac.

**Adaptation à deux.** Multiplier les PV par 1,5 si les deux joueurs entrent. Autoriser une entrée tardive. À chaque entrée du second pendant le combat, multiplier les PV restants et le seuil de phase non franchi par 1,5. À sa sortie, appliquer l’inverse au reliquat. Garder la phase et les interactions acquises. Ne recalculer qu’lorsque le nombre de combattants change, sur valeurs non arrondies.

Une silhouette de chef reste lisible sur 6 H. Les combattants ordinaires ne franchissent pas l’arène. Après deux tentatives perdues, un écho montre la manipulation suivante et disparaît au premier succès.

## 04 Multijoueur

### Inviter sans interrompre la partie

**Choix d’architecture.** L’appareil de l’hôte simule le monde. Un service de session réunit deux comptes et attribue un relais de transport. Les deux téléphones établissent une connexion sortante vers le relais. Ce dernier transmet les paquets. Seul l’hôte calcule les dégâts, les stocks, l’IA et les résultats des interactions.

| Étape | Contrat entre appareils | En cas de problème |
|---|---|---|
| Ouvrir | Authentifier le compte, charger la dernière révision, prendre un bail exclusif sur le monde. Session privée, deux places. | Si déjà ouvert, afficher l’appareil actif et attendre la libération. |
| Inviter | Créer un code aléatoire de 6 caractères, valable 10 min, ou partager un lien profond. L’hôte confirme le portrait entrant. | Code expiré ou place occupée, message précis. Limiter à 5 essais/minute par compte. |
| Accorder les versions | Vérifier le protocole, le catalogue et les régions installées avant toute création de joueur. | Afficher la mise à jour ou le téléchargement manquant sans bloquer l’hôte. |
| Charger | Envoyer un instantané au tick T, puis les changements postérieurs à T. Charger en priorité la souche et la cellule d’apparition. | Au-delà de 5 s de retard accumulé, reprendre un instantané plus récent. |
| Apparaître | Après accusé de réception, activer les commandes. Retour au fanal valide, sinon souche, protection 3 s. | En siège, choisir un point intérieur libre. Aucun renfort rétroactif. |
| Repartir | Clore les prises, inscrire le sac, accuser réception de la révision durable et libérer la place. | Si coupure, conserver le siège de session 90 s pour le même compte. |

Un carillon de deux notes ascendantes et une icône de poignée annoncent le retour du partenaire. Un code est consommé à l’acceptation. Le compte invité peut revenir sur invitation ultérieure. L’hôte peut fermer les invitations ou retirer l’invité. Le retrait suit les règles d’un départ et révoque immédiatement la possibilité de reconnexion automatique.

#### Coopérer sans parler

Appui sur un objet pour « ici », double appui pour « danger », maintien pour choisir « besoin de bois », « aider », « rentrer » ou « prêt ». Une balise porte l’objet, la distance et un pictogramme pendant 8 s. Deux balises par joueur, trois envois maximum en 5 s. Une pression sur la balise répond par un hochement de tête. Roue d’emotes à six poses, saluer, remercier, attendre, rire, encourager et se retrouver.

> **Confidentialité** — Aucun chat libre, micro, carnet d’adresses ou position réelle. Un code ne donne aucun droit sur les sauvegardes. Masquer les codes dans les journaux et les captures de diagnostic.

### Ce que voit chaque téléphone

La simulation avance par pas fixes de 50 ms, soit 20 Hz. L’affichage interpole à 30 ou 60 images/s. Le déplacement et la visée répondent localement dès l’appui. La validation d’un achat ou d’une récompense attend toujours l’autorité.

| Flux | Fréquence et canal | Données et traitement |
|---|---|---|
| Commandes | 20 Hz, non fiable séquencé | Tick, axes, visée, boutons, deux entrées précédentes redondantes. |
| Personnages et menaces proches | 10 Hz, non fiable séquencé | Position relative à la cellule, vitesse, état d’animation, PV et dernier ordre traité. |
| Lointain et ouvriers | 2 Hz, non fiable séquencé | Métier, origine, cible, trajet et échéance. Recalcul visuel côté invité. |
| Interactions | À l’événement, fiable ordonné | Identifiant unique, cible, version attendue, paramètres. Réponse avec résultat ou raison du rejet. |
| Monde et stock | À la connexion puis différences fiables | Instantané segmenté, révision, heure, graine, chantiers, files, pistes et compteurs. |

#### Corriger sans secouer la caméra

- Garder 2 s d’entrées. À réception de l’état validé, repartir du dernier tick reconnu puis rejouer les entrées suivantes. Lisser les écarts sous 0,25 H sur 100 ms. Au-delà de 1 H ou devant un mur, corriger la capsule immédiatement et amortir la caméra sur 150 ms.
- Pour les autres corps, interpoler avec un tampon de 100 à 200 ms selon la gigue. Extrapoler 100 ms au maximum puis figer la pose. L’hôte conserve 150 ms de positions pour valider la visée d’un tir. Refuser les interactions hors de portée au tick courant.
- Au-delà de 250 ms aller-retour pendant 3 s, afficher une feuille barrée, élargir le tampon et réduire les états lointains à 1 Hz. Les gestes de portage restent attachés à la charge pilotée par l’hôte.

**Budget par client distant.** Viser 12 ko/s envoyés et 45 ko/s reçus, hors chargement. Corps de datagramme limité à 1 100 octets, lots de sauvegarde sur un canal séparé. À 10 Hz, 14 ennemis à 32 octets par état représentent 4 480 octets/s avant en-têtes. Donner priorité aux menaces et à la trajectoire de l’allié.

**Deux régions actives.** Garder les collisions et l’IA autour des deux personnages, plus le périmètre de siège. Envoyer au client distant sa région, le partenaire et l’état de la souche. Le rendu de la région distante reste déchargé chez l’hôte.

### Qui garde quoi après une coupure

**Décision de persistance.** L’apparence et les souvenirs appartiennent au compte. Le sac, les outils améliorés et les compétences de voyage sont enregistrés pour le couple compte–monde. Cela permet de retrouver son équipement chez le même hôte et de conserver l’économie de chaque jardin. Un nouvel invité démarre avec la trousse initiale et reçoit les plans du monde.

| Donnée | Autorité et portée | Droits |
|---|---|---|
| Cœur, régions, bâtiments, soldats, files, terrain | Monde de l’hôte | Les deux construisent et produisent. Seul l’hôte augmente le palier, démolit ou déclenche la fin. |
| Personnage et inventaire | Registre du monde par identifiant de compte, copie cloud privée consultable par l’intéressé | Seul le propriétaire utilise son sac. La copie privée se reconstruit depuis le registre. |
| Apparence, confort, album personnel | Profil du compte | Choix propres à l’appareil pour les commandes, au compte pour les découvertes. |

#### Une dépense, une écriture

Chaque commande porte un identifiant conservé lors des renvois. L’hôte valide la révision de la cible, la distance, les droits et les quantités. Il inscrit dans une transaction locale le débit, l’objet créé, les deux inventaires concernés et le reçu. Un doublon renvoie le reçu précédent. Si les deux joueurs réclament la dernière corde, un seul obtient le pont et l’autre reçoit le nouveau solde.

Le service cloud applique le lot au journal du monde sous le bail actif et à la révision attendue. Il publie ensemble la révision et les copies de personnages concernées. L’invité voit un nuage en attente jusqu’à confirmation distante. Conserver les identifiants des opérations acquittées jusqu’à la fin de la fenêtre de reprise. Refuser toute ancienne session après changement de bail.

#### Cadence et conflits

- Journal local à chaque mutation économique. Point de reprise complet toutes les 30 s, avant une vague, à sa fin, à la purification, au départ et lors d’une suspension signalée. En combat, delta de reprise toutes les 5 s avec PV, positions, minuteries, projectiles et graine aléatoire.
- Grouper les envois cloud sur 2 s, vider immédiatement à un départ ou à un changement de palier. Garder les trois derniers instantanés intègres et le journal depuis le plus ancien. Compacter après validation.
- Un seul rédacteur par monde. Bail de 60 s renouvelé toutes les 15 s. En cas de conflit de révision, garder la branche locale à part. Proposer à l’hôte de restaurer une copie dans un autre emplacement, sans fusionner les stocks.

### Une nuit interrompue

Le départ de l’invité libère les interactions partagées. Le départ de l’hôte ferme le monde. Le second téléphone ne reprend jamais l’autorité sur une sauvegarde qui appartient à quelqu’un d’autre.

| Événement | Traitement attendu |
|---|---|
| Invité silencieux 3 s | Freiner le personnage, poser la charge, transférer la barre et protéger l’avatar. Le retirer des cibles et du calcul des nouvelles vagues. |
| Retour avant 90 s | Réserver la place au même compte. Réauthentifier, envoyer le dernier état et le résultat des ordres en attente. Replacer au fanal sûr. |
| Au-delà de 90 s | Sauver le personnage et ouvrir la place. Le joueur peut revenir plus tard par invitation. L’hôte a continué sans pause. |
| L’hôte choisit « Quitter » | Geler au prochain tick, écrire l’état exact du siège, confirmer la révision cloud, puis ramener les deux au menu. Si l’envoi échoue, signaler la copie locale à synchroniser. |
| Hôte en arrière-plan | Demander une sauvegarde dès le signal système, afficher « Monde en pause ». Reprendre après retour et validation du bail. Après 20 s, proposer à l’invité de revenir au menu. |
| Hôte arrêté brutalement | Après 3 s sans paquet, figer le client. Tenter la reprise après 1, 2, 4 puis 8 s, ensuite toutes les 8 s jusqu’à 90 s. À défaut, afficher la dernière révision confirmée. |

**En cas de perte du cloud seul.** Pendant la validité du bail, signaler la file d’attente. À expiration, suspendre les nouveaux échanges, détacher l’invité et conserver le monde local de l’hôte en solo. Une partie créée hors ligne peut être liée au cloud avant sa première invitation. La reprise sur un autre appareil utilise uniquement les données confirmées à distance.

#### Reprise de référence à 13:47

P4, vague 2, un mille-pattes blessé, tourelle à trois graines, pont en réparation. À la réouverture, charger le dernier point valide, rejouer les entrées journalisées jusqu’à sa dernière révision cohérente et rétablir les compteurs d’apparition. Présenter un décompte immobile de 3 s. Le temps passé téléphone fermé ne blesse personne.

> **Limite acceptée** — Sur le même appareil, une fermeture brutale peut coûter jusqu’à 5 s de mouvement pendant un combat. Si le téléphone est perdu, toute action encore en attente du cloud peut manquer. L’interface indique l’heure de la dernière copie distante.

## 05 Direction artistique

### Sureau et Brume

**Silhouette.** Trois hauteurs de tête sans les oreilles. Oreilles en forme de feuilles, une nervure pâle qui capte la lumière, pattes larges de 0,17 H, petit museau et queue de 0,85 H en balancier. Les deux portent la sacoche sous la main libre. Les yeux lisent la cible 120 ms avant la tête. Les moustaches trahissent la tension.

| Détail | Sureau | Brume |
|---|---|---|
| Masse et contour | Roux cuivré, touffes dressées, queue en goutte à bout crème | Gris argenté, joues rondes et queue en éventail |
| Vêtement initial | Cape en feuille nervurée reprise au fil jaune, bouton en bois | Écharpe safran effilochée, chapeau-gland noué sous l’oreille |
| Repos | Examine un grain coincé dans la manche | Souffle sur sa frange et remet sa cupule droite |
| Effort à deux | Plante les talons et cherche le regard de Brume | Baisse le centre de gravité et marque le départ de la tête |

#### Garde-robe et lecture à distance

Quatre pelages initiaux, roux, cendre, crème et brun. Trois motifs, uni, masque et chaussettes. Trois capes, feuille, pétale et toile. Trois coiffes, tête nue, gland et capuchon. La cache peut ajouter une couleur, un motif, une broche et une cape. Changement gratuit au miroir. L’épingle de partenaire, cercle ou triangle, reste visible au-dessus de la sacoche même si les tenues sont identiques.

#### Animation à valider au ralenti

- **Locomotion.** Quatre poses d’appui par cycle de marche bipède, déplacement piloté par la capsule. Verrouiller le pied porteur par cinématique inverse, corriger le bassin jusqu’à 0,18 H sur une pente de 30°. Déverrouiller au départ du pied.
- **Poids.** Anticipation de 0,25 s avant levage, coudes pliés, retard de la queue de 0,12 s. Les mains suivent les prises, sans étirer les bras au-delà de 105 %. En cas d’écart, ralentir la charge.
- **Outil.** Le contact de la serpe émet éclat et son au même instant que le retrait de matière. L’esquive coupe la récupération après le contact, sans avancer le prochain dégât.
- **Vent et eau.** Deux chaînes d’os pour oreilles et cape. Au mouillage, réduire le volume des mèches, assombrir le bas du vêtement durant 30 s. Secousse de 0,6 s au repos, interrompue au premier geste.

### Photographier un monde de quatre centimètres

Une scène doit indiquer sa taille même sans personnage. À l’entrée d’une région, placer au premier plan une matière connue, au milieu un passage praticable et au loin un objet humain dont on ne voit qu’une partie.

| Région | Dominantes et accent | Matière, lumière et repère |
|---|---|---|
| Clairière | #496B3B · #E7AA54 | Mousse en coussins, rayon rasant qui suit les grains du bois vers le dé. |
| Potager | #789346 · #C54E34 | Terre mate fissurée, contre-jour des feuilles trouées, ruban rouge au vent. |
| Mare | #236563 · #97D9CC | Reflets étirés, roche humide, bord blanc de la soucoupe au-dessus du lac. |
| Compost | #783E29 · #F3A846 | Peaux translucides, vapeur basse, dents de fourche qui coupent la lumière. |
| Remise | #514A54 · #DA9D73 | Poussière dans les fentes, acier piqué, fil rouge sur velours usé. |
| Mur | #636F72 · #BAD26C | Pierre poreuse, lierre brillant, alternance de joints frais et de briques sèches. |
| Grand chêne | #234941 · #F5D078 | Veines profondes, sève en lentille, taches de soleil qui se rejoignent au sommet. |

#### Caméra et éclairage

Pivot à 0,78 H, recul de 3,6 H, champ vertical de 52°. À 2 H derrière une paroi, effacer le feuillage dans un cône puis rapprocher l’objectif. En combat, reculer à 4,8 H et réduire le flou. Recadrage libre après 3 s sans entrée, désactivable. En construction, vue orthographique en coupe inclinée de 25°.

Soleil de fin d’après-midi à 4 200 K, ombres vert froid. Nuit bleu encre #152D4C, lucioles ambre #FFBE58. La corruption est une épine torsadée violet pâle #C5A4FA. Les attaques projettent aussi une forme striée au sol. Le flou macro concerne le premier plan parasite et le lointain, jamais le partenaire, les mains ni les zones de danger.

**Matières.** Fourrure en masses sculptées avec mèches sur le contour. Épaisseur des feuilles peinte dans le masque de transmission. Rosée en lentilles bombées avec ménisque au contact. À l’étrave, une lèvre d’eau se déforme avant l’onde. Réserver la réfraction aux gouttes proches. Donner à la mousse des touffes séparées au niveau des pieds.

### La nuit bleue

![Étude de lumière originale, défense de la souche vue depuis la fronde.](veille.jpg)

*Étude d’intention. Le cuivre des personnages se découpe sur un sentier de lune. L’œil passe de la fronde à la courbe de la palissade, puis aux épines des araignées.*

#### Trois lectures en une seconde

1. **Où agir.** Le sommet des épines dépasse de la végétation. L’ombre d’un bond s’inscrit dans le cercle clair de la piste. Le jeu garde cet espace libre de particules.
2. **Où se replier.** Les fenêtres de la souche et le dé éclairé forment un axe stable. Les lampes défensives pulsent vers l’extérieur au moment précis de leur effet.
3. **Où est l’autre.** Le liseré et le symbole de partenaire restent lisibles sur la fumée. Passer le décor interposé en trame fine dès que la vue du personnage est couverte à 40 %.

Les deux images de ce dossier sont des illustrations originales générées pour la préproduction. Elles servent à choisir le cadrage, les matières et les couleurs. L’équipe doit reproduire cette hiérarchie sur téléphone, y compris au niveau de qualité économique.

### Commandes de concept art

Pour chaque étude, livrer une image couleur, une réduction à 320 pixels de large et une version en valeurs de gris. Même échelle, même duo et mêmes matériaux dans toute la série. Ne reprendre aucune capture, marque, silhouette existante ou interface de référence.

#### A • Planche des deux porteurs

Format horizontal 3:2, fond lin écru, studio doux à gauche. Montrer Sureau roux en cape verte et Brume grise au chapeau-gland, bipèdes à oreilles-feuilles, vues de face, profil et dos à échelle identique. À droite, trois expressions de chaque museau, fierté, doute et effort. Isoler la couture grossière d’une sacoche et la nervure d’oreille. Fin duvet visible en contour, yeux humides avec un seul reflet principal. Aucune inscription.

#### B • Retour à la souche

Format 3:2, caméra à 3 cm de la mousse, objectif macro équivalent 45 mm. Les deux porteurs se sourient au-dessus d’un bouton de couture rouge à quatre trous, à gauche du cadre. Dans le tiers droit, trois étages de souche, marches irrégulières et moulin bricolé. Un transplantoir gigantesque sort de la terre au loin. Pollen en lumière rasante, bord des feuilles traversé de soleil. Garder les mains et le bouton dans le même plan de netteté.

#### C • La maison en coupe

Format 16:9, vue orthographique aux trois quarts. Ouvrir le tronc comme une boîte à musique. Même caméra pour deux états, premier matin et P7. Suivre une corde rouge continue du bouton de treuil au panier, du panier au potager, du potager à la tourelle. Patine du bois près des marches. Placer un ouvrier et un personnage près de chaque objet géant. Réserver le quart droit à l’interface et le bas gauche au pouce.

#### D • Une seconde avant le bond

Format 16:9, épaule droite de Sureau au premier plan, Brume à la tourelle à gauche. Piste de mousse éclairée par la lune, deux araignées sortant d’un dé métallique couché, épines mauves, lampes miel en contrebas. Réserver un croissant de sol nu à la marque du saut. Aucun sang, aucune typographie. Garder les huit pattes plausibles et séparer les silhouettes en réduction.

#### E • Le dernier flotteur

Format vertical 4:5, contre-plongée le long d’une racine dans la citerne fendue. Le dirigeable en coque de noix flotte entre les deux pinces d’un ressort rouillé. Une seule goutte d’eau propre déforme le reflet de la souche au loin. Deux variantes superposables, avant et après l’ouverture des vannes. Conserver les volumes et déplacer la lumière du réseau violet vers les sept mèches dorées.

## 06 Direction sonore

### Entendre venir la nuit

Le dé résonne sur un ré. À chaque purification, un objet suspendu ajoute la note suivante, dans l’ordre ré, la, mi, fa, do, sol, si. À la fin du jeu, le thème d’accueil jusque-là incomplet se joue en entier lorsque le joueur rentre chez lui.

| Région | Jour, instrument et tempo | Nuit et signal de combat | Ambiance proche |
|---|---|---|---|
| Clairière | Kalimba, 76 BPM | Cordes pincées, frottement de dé | Sous-bois mat, bourdonnement rond |
| Potager | Mandoline étouffée, 84 | Ostinato de tiges sèches | Tissu qui claque, terre qui s’effrite |
| Mare | Flûte soufflée, 68 | Verres frottés puis frappés | Coque qui colle à l’eau, roseaux |
| Compost | Marimba grave, 88 | Doubles croches de coques | Bulles épaisses, crépitement humide |
| Remise | Piano préparé, 72 | Ressort frotté, ciseaux sur les temps | Bois qui travaille, bobine qui roule |
| Mur | Alto, 80 | Cordes tendues, éclats de pierre | Vent des joints, coquilles qui raclent |
| Chêne | Chœur sans paroles, 64 | Les sept timbres sur un battement sourd | Sève, bois profond, bruit de citerne |

#### Musique interactive

Par région, quatre pistes synchrones de 16 mesures en 4/4, harmonie diurne, couleur nocturne, pulsation de danger et percussion de combat. Changer de région en deux mesures. La nuit entre sur la mesure à 12:00. Une menace à 12 H lance la pulsation au prochain temps. Au premier coup ou au début d’une vague, ajouter la percussion en 250 ms. Après 8 s calmes, la retirer sur une mesure. Une alarme de gameplay part toujours immédiatement.

#### Matière et mix sur téléphone

Six variantes de pas par surface, mousse feutrée, bois creux, métal et eau. Alterner gauche et droite, éviter deux répétitions et varier la hauteur de ±3 %. Pour la pluie, superposer une amorce d’air, un coup de galet vers 500 Hz puis une éclaboussure large. Le bourdonnement d’une guêpe passe du grave au médium avant le piqué.

Limiter à 24 voix sur petite configuration. Conserver en priorité deux alertes, le contact d’outil et le partenaire. Baisser musique et ambiance de 5 dB en 80 ms sous la cloche, relâcher en 600 ms. Viser −16 LUFS intégrés sur 5 min, crête vraie ≤ −1 dBTP. Vérifier en mono à 40 % du volume, avec et sans casque. Associer une flèche et une vibration distincte à chaque alarme.

## 07 Interface

### Du lancement au dernier écran

Le joueur reprend son dernier monde en deux appuis depuis l’accueil. Les opérations longues indiquent ce qui est disponible localement, la taille restante et la dernière synchronisation. Une invitation ouvre la fiche du jardin après identification.

| Depuis | Écrans enfants | Action finale ou retour |
|---|---|---|
| Accueil | Continuer · Mes jardins · Rejoindre · Apparence · Réglages | Continuer ouvre le dernier état valide. |
| Mes jardins | Créer · Choisir · Copies cloud · Gérer | Nom prédéfini, confort, départ solo ou sur invitation. Suppression avec maintien et confirmation distincte. |
| Rejoindre | Code ou lien · Aperçu · Compatibilité · Chargement | Afficher hôte, palier et nuit. Refus ou échec renvoie au code. |
| Apparence | Pelage · Motif · Cape · Coiffe · Broche | Tourner, prévisualiser, valider ou annuler. |
| En jeu | Sac · Carte · Souche · Groupe · Pause | Le retour restitue l’angle caméra et la sélection. |
| Sac | Objets · Outils · Raccourcis · Dépôt | Transférer 1, une pile ou tous les matériaux. |
| Carte | Régions · Fanaux · Journal · Album | Suivre une vanne, une recette, un secret ou le partenaire. |
| Souche | Coupe · Stocks · Production · Ouvriers · Défense · Cœur | Ouvrir la fiche du poste sélectionné sans perdre l’étage. |
| Groupe | Inviter · Emotes · Droits · Quitter | L’hôte ferme le monde, l’invité revient à l’accueil. |
| Pause | Reprendre · Réglages · Aide · Sauver et quitter | Pause locale en solo, simulation continue en duo. |
| Réglages | Commandes · Image · Audio · Accessibilité · Compte | Aperçu, appliquer, restaurer par rubrique, effacement des données. |
| Aube | Bilan · Réparations · Prochain objectif | Fermer en un appui. Après la fin, accès aux souvenirs. |

#### États qui interrompent un écran

Un bandeau court remplace les fenêtres en combat. « La corde vient d’être utilisée » renvoie au stock, « Le signal faiblit » à la fiche de connexion. Lors d’une reprise, le voile de synchronisation bloque les commandes jusqu’au retour de l’horloge. Une notification d’invitation s’efface en 8 s et reste dans Groupe tant qu’elle est valide.

L’offre d’achat apparaît dans Mes jardins ou au passage vers P2, de jour et une fois le monde enregistré. Toujours proposer « Rester ici » et « Restaurer mes achats ». Une demande d’achat ne masque jamais la piste d’attaque.

### La souche au bout du doigt

![Maquette de la souche en coupe avec la tourelle, le potager, la réserve et la file de travail.](souche.svg)

*Maquette fonctionnelle de l’écran partagé. Chaque joueur navigue librement dans la coupe. Seuls les choix confirmés modifient l’état commun.*

Le bois garde son veinage jusque dans les onglets. Une couture suit la courbe de chaque niveau sélectionné. Les commandes du bas ressemblent à des languettes de tissu. Les quantités reposent sur une surface unie. Garder les textures marquées à l’extérieur des chiffres et ménager une ombre entre les plans.

- **Coupe.** Pincer pour passer de l’ensemble à un seul étage. Glisser sur la tranche verticale pour changer d’étage. Toucher la roue du monte-charge suit le prochain colis jusqu’à sa destination.
- **Stocks et production.** Conserver à l’écran le disponible, le réservé et l’arrivée suivante. Toucher un ingrédient absent ouvre sa source. Maintenir une commande la déplace. Des flèches offrent la même action sans glisser.
- **Ouvriers et défense.** Depuis un portrait, relier la source au poste ou affecter un fanion. Montrer capacité, durée du trajet et portée avant confirmation. Une boucle impossible se teinte de hachures avec son explication.
- **Cœur.** Superposer la future couronne en filigrane. Cocher séparément siège, note et matériaux. Montrer le bouton d’engagement à l’hôte et « Signaler » à l’invité.

Le téléphone de Brume peut suivre une abeille pendant que celui de Sureau affiche le coût du prochain niveau. Un petit insigne indique qui manipule le même objet. La sélection du partenaire ne déplace jamais la caméra locale.

### Deux pouces, une action à la fois

Écran paysage, composition de référence de 844 × 390 points logiques, test minimal de 640 × 360 hors encoches. Placer l’heure au milieu en haut, PV et endurance à gauche, objectif et portrait à droite. En siège, la vie du Cœur prend la place de l’objectif et une flèche par voie menacée entoure le cadran.

| Action | Commandes tactiles | Manette |
|---|---|---|
| Déplacement | Joystick flottant sur 40 % gauche, rayon 56 points, zone morte 12 %, sprint en butée après 0,4 s | Stick gauche, clic pour sprinter |
| Caméra | Glisser dans la zone droite libre. Double toucher pour recentrer. | Stick droit, clic pour recentrer |
| Interagir | Action de 60 points, priorité au sauvetage puis aux prises et aux objets visés. Changer de cible avec la languette adjacente. | Bouton bas, croix pour défiler |
| Saut et vol | Bouton haut, deuxième pression en l’air pour la samare | Bouton haut |
| Frappe et tir | Attaque de 64 points, maintien pour charger. Glisser depuis la fronde pour viser et relâcher pour tirer. | Gâchette droite, gâchette gauche pour viser |
| Esquive et soin | Esquive vers le joystick ou vers l’arrière à l’arrêt. Glisser sur l’anneau du sac pour choisir le soin. | Bouton droit, croix bas |
| Construire | Ouvrir le marteau, poser, glisser, tourner par flèches, confirmer. Deux doigts pour le zoom. | Bouton gauche, sticks, tranches pour tourner |
| Signaler | Marqueur de 48 points, maintien 0,35 s pour la roue | Tranche gauche |

#### Confort de jeu

Cibles ≥ 48 points avec 8 points de séparation. Interface inversable, boutons de 85 à 140 % avec minimum maintenu. Texte de 16 à 24 points, retour sur deux lignes puis défilement dans les fiches. Contraste minimal de 4,5:1 pour le texte courant. Contour, motif et pictogramme distinguent danger, allié et objet disponible en niveaux de gris.

Sensibilité de 0,4 à 2 fois la valeur par défaut, inversion par axe, assistance de visée réglable de 0 à 18°. Transformer les maintiens en bascules avec validation séparée pour une dépense. Désactiver secousses, flou, vibrations et éclairs. Sous-titres directionnels pour les signaux. Volume séparé pour musique, effets, ambiance et alertes.

## 08 Technique

### Architecture de production

**Choix proposé — Unity 6 LTS avec URP et C#.** La cible prioritaire est une scène mobile qui combine végétation, deux personnages animés et simulation d’atelier. Un seul pipeline de rendu modulable, le profilage sur appareil et le partage du modèle C# entre jeu et tests réduisent le travail d’une petite équipe. Comparer les coûts de licence et du relais à chaque jalon. Unreal resterait une option si l’équipe disposait déjà d’une chaîne de production mobile éprouvée sur ce moteur.

| Couche | Responsabilité | Frontière de test |
|---|---|---|
| Contenu | Définitions versionnées par identifiant stable, éditées en ScriptableObjects et exportées en données immuables | Détecter identifiant absent, coût circulaire ou plan inaccessible avant le build. |
| Simulation | Horloge 20 Hz, stocks, ordres, IA, vagues, mouvement cinématique. Production par échéances en ticks entiers. | Rejouer les ordres enregistrés sans scène ni dépendance à la fréquence d’affichage. |
| Présentation | URP, Animator, IK, particules, Audio Mixer et interface tactile | Lire les événements de la simulation. Une animation interrompue ne réécrit pas le stock. |
| Connexion | Netcode for GameObjects, Unity Transport, Sessions et Relay du SDK multijoueur Unity | Objets réseau pour les joueurs et prises. Messages groupés pour les foules. Tester la prédiction du contrôleur séparément. |
| Identité et sauvegarde | Compte lié, API HTTPS, base transactionnelle côté service, SQLite local et instantanés versionnés | Les révisions du monde et du sac sont validées ensemble. Le relais reste indépendant de la sauvegarde. |
| Livraison | Build IL2CPP par plateforme, ressources Addressables par région et socle commun | Vérifier le manifeste avant session. Conserver la version précédente pour restaurer un lot interrompu. |

#### Charger les bons mètres carrés

Découper le sol en cellules de 32 H. Autour de la caméra, garder une grille de 3 × 3 cellules détaillées, une couronne simplifiée et des silhouettes plus loin. Précharger dans le sens du déplacement, deux cellules devant le dirigeable. Les zones de l’autre joueur utilisent seulement collisions, navigation et états logiques. La souche a un jeu de données permanent.

Lancer l’intégration continue sur chaque changement de catalogue et de protocole. Chaque nuit de production, construire les deux applications, exécuter une arrivée en cours de siège, une sauvegarde et un rechargement. Figer les versions exactes des paquets au prototype après vérification sur un couple iOS et Android.

> **Limite de confiance** — Un hôte modifié peut altérer son monde privé. Aucun objet échangeable entre jardins, classement compétitif ou récompense monétaire ne dépend de son autorité.

### Des budgets par téléphone

Les valeurs couvrent le pire cadrage de siège, hôte en duo, avec 14 ennemis visibles, 6 gardes et les ateliers actifs. Classer au premier démarrage d’après un parcours de mesure puis laisser choisir un mode inférieur. Les modèles sont des appareils de validation proposés.

| Mesure maximale ou cible | Éco | Standard | Haut |
|---|---|---|---|
| Appareils témoins | Galaxy A34, iPhone SE 2020 | Pixel 7, iPhone 13 | Galaxy S24, iPhone 15 Pro |
| Cadence / budget par image | 30 i/s · 33,3 ms | 30 i/s · 33,3 ms | 60 i/s · 16,7 ms |
| Hauteur de rendu dynamique | 540–720 px | 720–900 px | 900–1 080 px |
| CPU principal / GPU au 95e centile | 24 / 29 ms | 22 / 27 ms | 13 / 14 ms |
| Triangles visibles / appels de dessin | 260 000 / 130 | 450 000 / 190 | 750 000 / 260 |
| Mémoire résidente / textures incluses | 900 / 260 Mo | 1 350 / 430 Mo | 1 850 / 640 Mo |
| Atlas maximum / ombre principale | 1 024 / 512 px | 2 048 / 1 024 px | 2 048 / 2 048 px |
| Lumière et optique | Sondes et rayons peints | Brume à mi-résolution, flou photo | Faisceaux locaux, flou lointain léger |

Le CPU et le GPU se chevauchent. Mesurer aussi la durée totale de chaque image présentée. Rendre l’interface à la résolution de l’écran. Une seule lumière directionnelle avec ombres temps réel. Éclairage indirect précalculé, interpolation jour et nuit par sondes. Les lucioles éclairent les matières par émission et décalques, avec au plus deux lumières locales sans ombre en mode Haut.

#### Dépenser les triangles là où on regarde

Personnage à 18 000 triangles sous 5 H, 8 000 entre 5 et 12 H, 2 000 au-delà. Ennemi ordinaire à 4 000, 1 600 puis 500 triangles aux mêmes seuils. Baisser d’un niveau pour les figurants en Éco. Hystérésis de 10 % aux transitions. Touffes instanciées jusqu’à 12 H, cartes croisées jusqu’à 30 H, imposteurs de massifs au-delà. Conserver les volumes de collision et les signaux de combat.

Compresser en ASTC sur appareils compatibles, variante ETC2 sur Android si nécessaire. Grouper la rugosité, l’occlusion et la transmission. Utiliser les mipmaps et plafonner les surfaces transparentes superposées sur la piste à deux couches. Les premières économies portent sur le pollen et le feuillage de fond.

### Chargements, chaleur et exploitation

Les temps de chargement visent le 95e centile sur 30 répétitions par gamme, application installée, ressources de la zone présentes. Pour l’invitation, simuler un débit de 10 Mbit/s, 100 ms aller-retour et 1 % de pertes. Chronométrer les mises à jour séparément.

| Mesure | Cible | Instrumentation ou repli |
|---|---|---|
| Lancement à froid vers l’accueil | ≤ 6 s | Différer les régions, les pistes musicales et la synchronisation non bloquante. |
| Accueil vers contrôle du personnage | ≤ 8 s | Charger le fanal avant les horizons. Afficher l’action disponible à la première image jouable. |
| Invitation acceptée vers contrôle | ≤ 12 s | Instantané ≤ 1 Mo compressé, puis différences. Priorité au personnage et aux menaces. |
| Transition de cellule | Aucune image > 100 ms | Intégration progressive des ressources, budget de 2 ms/image. |
| Téléchargement de départ | ≤ 450 Mo | Clairière, duo, socle et tutoriel. Annoncer les lots Wi-Fi facultatifs. |
| Installation complète | ≤ 2,2 Go | Contrôle des doublons et de la taille des variantes par plateforme. |
| Batterie en mode 30 i/s | ≤ 9 points de charge en 30 min | Trois essais par appareil débranché, écran à 200 nits, pièce à 22 °C, Wi-Fi. |
| Chauffe après 30 min | Pas d’état thermique grave durable ni perte de cadence > 10 % | Dégrader les effets, puis la résolution, puis limiter à 30 i/s. Relever après 120 s stables. |

#### Sauvegardes et passage de version

Tester la migration des deux schémas antérieurs quand ils existent. Copier l’ancienne version avant conversion. Recompter monde, sacs, piles en transit et découvertes, puis relire la nouvelle version. En cas d’écart, restaurer la copie et offrir un diagnostic expurgé avec consentement. Ne jamais substituer silencieusement une partie vide.

Le tableau de suivi sépare hôte et invité, OS, gamme, temps d’image, ruptures de session et révisions en attente. Aucun nom, code d’invitation ou contenu de sauvegarde. Agréger les mesures, limiter la conservation brute proposée à 14 jours et soumettre consentement et effacement à la revue de conformité avant la bêta.

**Coût du duo.** À 45 ko/s reçus et 12 ko/s envoyés en moyenne, une heure de jeu distant représente environ 205 Mo de charge utile avant surcoûts réseau. Mesurer les octets réellement facturés par le relais et le stockage par monde. Comparer les charges mensuelles au produit net des ventes avant d’étendre la distribution.

## 09 Production

### De la première poignée au jardin entier

Hypothèse de planification, six personnes à temps plein sur 96 semaines, avec renfort ponctuel en animation, son, accessibilité et assurance qualité. Deux développeurs se répartissent simulation et réseau, un troisième porte le rendu et l’intégration mobile. Deux artistes couvrent le décor et les personnages. Le responsable de conception assure aussi la production et les réglages.

| Jalon | Ce qui doit pouvoir se jouer | Décision de passage |
|---|---|---|
| Prototype • S1–8 | Clairière en volumes simples, boucle de 16 min, treuil et duo, bouton, palissade, limace et araignée. Deux vrais téléphones, relais et sauvegarde locale. | 10 cycles dans chaque sens d’hébergement. Le panier arrive en solo et en duo, le partenaire peut quitter pendant le portage et le siège. |
| Tranche verticale • S9–24 | Clairière finalisée, accès au potager, première purification, un ouvrier, tourelle, coupe, son adaptatif et sauvegarde cloud. | 8 novices sur 10 savent retrouver leur maison. Aucun objet dupliqué sur 100 départs. Mode Éco tenu 30 min. |
| Production • S25–68 | R2 à R7 par lots, véhicules, gardiens, météo, tous les métiers, journal et fin. Tests de migration à chaque lot. | Une campagne complète en solo et une en duo mixte sans commande de développement. Toutes les recettes accessibles. |
| Bêta • S69–84 | 100 foyers pilotes avec accord, six appareils témoins, confort, reprises longues, achats de test et jeu après la fin. | Deux semaines sans perte confirmée. 99,5 % de sessions sans plantage. Seuils de jouabilité et de coûts respectés. |
| Sortie • S85–96 | Localisation française et anglaise, conformité, boutiques, support, restauration d’achats et plan de retour de version. | Diffusion par paliers de 5, 25 puis 100 % lorsque la boutique le permet, au moins 48 h de mesures par étape. |

#### Organisation des lots

En production, prévoir six semaines par région après la clairière, puis huit semaines d’intégration et de marge. La première semaine fixe le trajet et l’obstacle solo. La deuxième livre le gardien schématique. Les deux suivantes portent le décor et l’audio. La cinquième traite la coopération et l’économie. La sixième se termine sur appareil avec une sauvegarde issue du lot précédent.

> **Portée à protéger** — Si une région dépasse six semaines, réutiliser les familles de matériaux et les squelettes animés, réduire les variantes de décoration et garder les sept itinéraires. Une capacité de voyage ne passe en production qu’après démonstration de sa variante solo.

### Première quinzaine et modèle économique

Le premier investissement consiste à vérifier que le plus petit téléphone peut héberger un monde intéressant pendant que le second joueur s’éloigne. Le test du bouton et celui des deux régions actives précèdent le polissage des personnages.

| Pilote | Livrable de la première quinzaine | Preuve attendue au vendredi de la semaine 2 |
|---|---|---|
| Conception | Parcours de la botte au dé, stocks initiaux et vague P1 | Une vidéo continue de la première collecte jusqu’au premier siège. |
| Simulation | Horloge, sac, action de portage, transaction bouton vers treuil | Une sauvegarde juste avant dépôt et une juste après, même quantité totale. |
| Réseau | Hôte et invité, code, entrée et sortie, premier relevé de trafic | Android héberge puis iOS héberge. Quitter en charge laisse le bouton au sol. |
| Rendu mobile | Cellules, herbe témoin, deux zones logiques, suivi thermique | Capture CPU, GPU et mémoire à froid puis à 30 min. |
| Décor | Dé, empreinte, souche et palissade à l’échelle H | Chemin lisible sans flèche depuis le premier plan. |
| Personnages | Silhouettes, poignées, marche lente et réaction à la charge | Pieds posés, charge stable sous deux tailles de foulée. |

#### Un achat pour garder son jardin

**Prix de vente proposé en France, 14,99 € TTC** pour déverrouiller le jeu complet sur un compte. La clairière, son gardien, le premier siège et la coopération en ligne au palier P1 sont gratuits. Pour continuer ensemble en P2, chaque compte doit posséder le jeu. Afficher cette condition aux deux personnes avant l’engagement. Un invité en essai peut quitter et retrouver son sac après achat.

Pas de monnaie premium, d’énergie payante, d’accélération de recette, de butin aléatoire vendu ni de publicité. Les accessoires s’obtiennent en explorant. La restauration utilise la boutique d’origine. Lier le droit validé au compte dans les limites des règles de distribution de chaque boutique. Vérifier les achats familiaux et les transferts entre plateformes avant d’annoncer leur disponibilité.

**Seuil économique.** Estimer les ventes nécessaires par le coût total de production et de support divisé par la recette nette par vente après frais et coût réseau prévu. En bêta, mesurer les heures de relais par acheteur et le coût des essais gratuits. Si la marge est insuffisante, revoir le prix avant lancement et optimiser le trafic. Conserver l’accès au solo local en cas d’indisponibilité des services.

## 10 Risques

### Quand intervenir et avec quel levier

À la fin de chaque quinzaine, enregistrer le signal mesuré, le responsable et la date du prochain essai. Les pertes de progression et les blocages de campagne suspendent immédiatement la diffusion de la version touchée.

| Risque et responsable | Signal de décision | Réponse et contre-épreuve |
|---|---|---|
| Duplication ou perte • Réseau | Un écart après départ pendant un transfert | Geler la version. Rejouer le journal sur les deux comptes et injecter une coupure à chaque étape de validation. |
| Surcharge de l’hôte • Mobile | CPU hors budget 3 min sur 30 | Réduire la fréquence de l’IA lointaine. Refaire le siège P7 avec un invité au mur. |
| Batterie • Rendu | Plus de 9 points en 30 min | Abaisser les ombres et la transparence avant la résolution. Mesurer à luminosité égale. |
| Commandes illisibles • Interface | Plus de 2 erreurs de cible par minute | Agrandir les zones et séparer visée et interaction. Refaire le parcours à gauche et à droite. |
| Solo pénalisé • Conception | Durée médiane d’un trajet solo supérieure à 1,8 fois celle du duo | Ajouter des ancrages et raccourcir la pose, puis tester un parcours inédit. |
| Automatisation bloquée • Simulation | Un colis attend plus de 30 s sans cause visible | Montrer la rupture, réserver la sortie et ajouter le cas au test de fonctionnement sur 20 cycles. |
| Siège trop abrupt • Conception | Moins de 70 % de survie au premier siège | Décaler la deuxième vague ou retirer un attaquant. Modifier une variable par cohorte. |
| Chute de qualité visuelle • Art | Repère d’échelle manqué par 3 novices sur 10 | Réduire le bruit du fond et déplacer l’objet humain. Retester en mode Éco. |
| Retard de contenu • Production | Plus de 6 semaines sur deux régions | Réutiliser les squelettes animés et les décors secondaires. Geler les cosmétiques additionnels. |
| Coût du relais • Production | Coût projeté sur 24 mois au-delà de 15 % du produit net | Compacter les états, réduire les mises à jour distantes puis valider à 3 % de pertes. |
| Accès indésirable • Services | Une arrivée sans accord ou réutilisation d’un code consommé | Suspendre les codes concernés, vérifier expiration et consentement, garder le solo ouvert. |
| Mise à jour divergente • Publication | Deux boutiques diffusent des protocoles incompatibles | Maintenir une fenêtre de compatibilité testée et différer l’activation du catalogue suivant. |

## 11 Qualité

### Ce que signifie « terminé »

Une fonction entre dans le jeu public avec sa version solo, sa version duo et son chemin de reprise. Le responsable fournit une capture sur l’appareil cible, les valeurs mesurées et la sauvegarde de départ expurgée. Les critères suivants servent de grille de recette.

| Élément | Scène de vérification | Seuil de sortie |
|---|---|---|
| Première promenade | 10 personnes découvrent la clairière, sans conseil oral. | 8 rapportent le bouton en moins de 7 min. 9 reconnaissent l’objet géant sans légende. |
| Duo | 10 binômes alternent les rôles au bord de la mare. | 8 traversent en se coordonnant avec des marqueurs. Tous peuvent finir après un départ. |
| Souche | Poser, déplacer et relier le potager sur écran minimal. | 9 sur 10 trouvent la cause d’une tourelle vide en moins de 20 s. Aucune construction orpheline. |
| Combat | Montrer les cinq signaux de nuit sur trois fonds sans son. | 9 sur 10 identifient la direction d’au moins quatre attaques. Réponse locale visible en moins de 100 ms au 95e centile. |
| Animation | 20 traversées d’une pente à 30°, seul puis en charge. | Glissement du pied posé ≤ 0,04 H. Écart de poignée ≤ 0,06 H. Aucun membre inversé. |
| Image | Relire le siège P4 en réduction, niveaux de gris et mode Éco. | Partenaire, sentier et menace reconnus en 2 s par 9 personnes sur 10. |
| Audio | Même scène en mono, sans écran, puis sans son avec indices visuels. | 9 sur 10 distinguent siège, alerte de goutte et retour du partenaire. Aucun écrêtage. |
| Région | Aller de l’entrée à la purification dans les deux modes. | Aucun obstacle obligatoire sans issue solo, 2 vannes persistantes, cache récupérable après la fin. |
| Progression | Cohorte bêta de 30 campagnes terminées par mode, temps actif. | Médiane de 8 à 12 h, premier siège gagné par 70 à 90 % des nouveaux venus. |

#### Comparaison de finition

Sur le même téléphone et à taille d’affichage égale, faire noter à l’aveugle par douze joueurs le retour tactile, la lisibilité et la présence des matériaux dans Terrier et deux aventures mobiles de référence choisies au jalon. Utiliser des séquences jouées avec autorisation. Cible par axe, médiane de 4 sur 5 et écart inférieur ou égal à 0,5 point avec le meilleur témoin. Enregistrer les défauts observés avant de montrer les noms.

### Recette avant publication

Exécuter les scénarios A à F avec Android hôte puis iOS hôte, sur réseau stable et sous 180 ms aller-retour, 40 ms de gigue et 3 % de pertes. Ajouter une coupure franche de 15 s dans chaque parcours. G et H contrôlent les données et le matériel.

| Cas | Manipulation reproductible | Résultat exigé pour la livraison |
|---|---|---|
| A • Dernière corde | Deux achats simultanés avec une seule corde puis renvoi des commandes. | Exactement un achat validé. Même solde, même module et même révision des deux côtés. |
| B • Retour du sac | Construire chez l’hôte, garder 7 graines en poche, quitter et revenir le lendemain. | Construction intacte et 7 graines dans le bon sac. Aucun transfert dans un autre monde. |
| C • Portage | Quitter au milieu du transport puis sur la courte échelle, à la barre et en dirigeable. | Une seule charge récupérable, rebord atteignable et véhicule pilotable ou posé. |
| D • Nuit suspendue | Fermer à 13:47, une fois par le menu, une fois par arrêt du processus. | Départ volontaire exact. Après arrêt, dernier point cohérent, aucune double prime ni vague rejouée en entier. |
| E • Invité tardif | Rejoindre après le signal de vague et quitter avant la suivante. Revenir au gardien. | Composition figée respectée. Les seuils de PV ne remontent pas après un aller-retour à effectif identique. |
| F • Atelier éloigné | Lancer 2 lots de cire, voyager séparément puis revenir après 140 s avec transfert immédiat simulé. | 4 cires et 2 miellats restants. Obtenir le même bilan avec la souche visible. |
| G • Migration | Charger les anciens formats, interrompre la migration et corrompre la dernière copie de test. | Repli explicite sur une copie intacte, aucun écrasement du monde d’origine. |
| H • Endurance | Jouer 30 min, deux régions séparées puis siège P7, trois fois par appareil. | Budgets mémoire, cadence et batterie tenus. Zéro arrêt système et aucun signal d’attaque illisible. |

**Décision finale.** Archiver pour chaque version l’identifiant du build, les deux appareils, la graine du jardin, le profil réseau, les mesures et la vidéo du scénario. Exiger zéro anomalie ouverte de perte de données, accès non autorisé, blocage ou plantage reproductible. Publier à nouveau les résultats après toute correction qui touche aux stocks ou au temps.

> **Statut v0.1** — Cette édition définit le jeu et les essais à réaliser. Les calculs de départ sont vérifiables dans le classeur d’équilibrage. Les taux de réussite et les performances demandent une version jouable.
