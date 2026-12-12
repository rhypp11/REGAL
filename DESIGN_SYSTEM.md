# ReGaL — Design System v1.0

## Identité
Sombre, bleu pétrole, sobre et dense. Le contenu prime sur les effets.
Fond principal #0B1215, surface des cartes et panneaux #14282D, surface au survol #1C383F.
Texte principal #F0F1C7, secondaire #AECDC7, atténué #6F9C97.
Cyan #00ACC1 : navigation, sélection, focus et liens.
Vert #00C853 : action principale et succès. Texte sombre sur les accents pleins.
Or #FFD740 : collector et distinctions. Danger #FF6B6B, avertissement #FFAB40.
Bordure rgba(111,156,151,.25). Dégradé cyan-vert réservé à l'identité.
Préserver les couleurs sémantiques nécessaires à la distinction des statuts.
Centraliser dans styles.css et ui-foundations.css. Pas de nouvelle couche de thème concurrente.

## Composants
Open Sans conservée pour la première preview ; Inter reste une option à valider.
Échelle cible : titre page 28/600, section 20/600, carte 16/600, corps 14/400, métadonnées 12/400.
Espacements multiples de 4 px. Rayon badge 4, bouton 8, carte 12, dialogue 16 px.
Cibles tactiles 44 px minimum, transitions courtes, focus visible.
Une action principale par contexte, menu trois points pour les actions secondaires.
Pas de texte de remplissage sous les titres.

## Navigation et responsive
Accueil, Collection, Journal, Pokédex ; conserver les autres fonctions existantes.
Navigation haute desktop, basse mobile lorsque le mode existant le prévoit.
Statistiques contextuelles, compactes et accessibles à la demande sur mobile.
Accueil orienté Arrivages et Wishlist. Conserver les calculs et le bilan annuel.
Fiches mobile plein écran, sans contenu arrière visible ; respecter les safe areas.

## Collection — décisions de conception validées

Les [maquettes HTML](.github/design/collection/maquettes.html) font référence pour la composition, la hiérarchie, les proportions et les états desktop et mobile. La [spécification Collection](.github/design/collection/SPECIFICATION.md) décrit les règles métier, les parcours et les décisions encore ouvertes. Le rendu de ReGaL utilise les illustrations et les icônes de plateforme du produit.

La galerie suit la composition de la maquette : titre et action Ajouter, statistiques compactes, puis un volet de filtres et une zone de résultats contenant le bandeau, la recherche, le tri, les filtres actifs et les cartes. La galerie exploite la largeur disponible sur ordinateur et comporte deux colonnes par défaut sur mobile. Les quatre statistiques ont chacune un pictogramme. Les statistiques sont repliées par défaut. La commande dans le bandeau plateforme mémorise le choix localement. Le volet commence par le sélecteur Tout / Physique / Numérique, puis présente les plateformes, la nature des fiches, les possessions et les états. Plusieurs natures peuvent être sélectionnées ensemble. Un filtre de possession s’applique à la fiche du jeu, y compris si le contenu est rattaché à une autre édition de cette fiche. Sur ordinateur, le volet suit le défilement de la page. Sur mobile, le tiroir peut défiler séparément si nécessaire. Les filtres actifs ont le même repère visuel et les pictogrammes de plateforme d’origine accompagnent leur libellé. Le bandeau d’une plateforme et son rappel figé utilisent exactement le même aplat et la même couleur de texte. Les filtres distinguent la nature de la fiche du support et des attributs des possessions. Le dossier détaille les fiches jeu, DLC et mise à niveau, le formulaire adaptatif et les bundles universels.

### Structure de la Collection

- Afficher les statistiques sous une forme compacte en haut de la page.
- Prévoir un volet de filtres permanent à gauche sur ordinateur et accessible par un bouton sur mobile.
- Afficher un bandeau contextuel avec l’icône et la couleur de la plateforme sélectionnée. Utiliser une identité neutre lorsque toutes les plateformes sont affichées. Conserver les couleurs et les icônes propres à chaque plateforme.
- Prévoir une barre de recherche et afficher les filtres actifs sous une forme amovible.
- Présenter une galerie compacte avec des illustrations carrées, le nom du jeu, la plateforme et les indicateurs de possession.

### Représentation des possessions

- La carte représente la fiche de collection du jeu. Les achats et les éditions s’y lisent à travers les indicateurs de possession.
- Afficher une capsule distincte pour chaque combinaison d’édition. Regrouper uniquement les éditions strictement identiques et afficher leur nombre sur la capsule.
- Utiliser des icônes de support neutres pour le physique et le numérique.
- Signaler une édition collector par une étoile dorée (`#FFD740`). Cet attribut est réservé aux éditions physiques.
- Signaler une édition japonaise par un pictogramme circulaire blanc avec un disque rouge central, sans libellé « JP ». L’attribut japonais s’applique aux éditions physiques et numériques, sans gestion des comptes ni des boutiques numériques. Il est cumulable avec l’attribut collector sur une édition physique.
- Signaler les DLC rattachés par une icône verte (`#00C853`) et afficher un compteur lorsque plusieurs DLC sont rattachés à la fiche.
- Signaler la mise à niveau par une icône bleue (`#448AFF`). Une fiche comporte au maximum une mise à niveau.
- Réserver les DLC et les mises à niveau au numérique. Pour un DLC ou une mise à niveau indépendant, associer à l’illustration une bordure et un bandeau aux couleurs du type de contenu.

### Filtres

- Distinguer les filtres portant sur la nature de la fiche (jeu, DLC indépendant, mise à niveau indépendante) de ceux portant sur les contenus qu’elle possède (DLC ou mise à niveau rattachés).
- Conserver une seule carte par jeu, y compris lorsque plusieurs éditions correspondent aux filtres actifs.

## Visuels et fiches
Collection : carré en grille, bannière en fiche de jeu principal.
Journal : bannière en liste, carré en fiche. Wishlist et Arrivages : bannière.
Respecter le ratio des bannières, sans bandes artificielles.
DLC : carré ; DLC rattaché dans la fiche du jeu, DLC indépendant avec fiche simplifiée.
En-tête commun : retour, nom du module, menu trois points.
Les fiches détaillées de Collection reprennent les maquettes du dossier. La fiche jeu présente une bannière adaptative, la progression, les éditions et les contenus additionnels dans des encarts distincts. Les fiches DLC et mise à niveau utilisent une illustration carrée, affichent le rattachement et les informations d’achat. La progression est propre au jeu et au DLC. Le bilan d’une fiche compte ses achats individuels et indique les articles inclus dans un bundle sans leur attribuer de prix.
Journal : identité, plateforme, support, lien Collection si présent, complétion, précision, évaluation, commentaire et action de fin selon statut.
Évaluation : conserver Histoire, Gameplay, Visuel, Durée de vie, Musique ; sélecteurs directs —, D, C, B, A, S, S+ ; conserver les données existantes.
Pokédex : harmonisation graphique sans modifier la logique des boîtes et captures.

## Déploiement
La PR #140 a livré la palette et les fondations. Les décisions structurelles de la section Collection s’appliquent aux futures PR de refonte.
Respecter AGENTS.md, tester en sandbox avec données fictives, aucune fusion sans validation de Rom.

Pour la Collection, utiliser la largeur disponible sur les écrans 16:9. Afficher les logos configurés et les noms de plateformes en couleur neutre. Réserver l’aplat exact de la plateforme au bandeau principal et à son rappel figé. Les statistiques sont repliées par défaut et la commande du bandeau mémorise leur visibilité localement.

La fiche bundle affiche le prix commun une seule fois et liste les possessions liées. Les éditeurs peuvent rattacher une édition physique ou numérique à un bundle. Dans un nouveau bundle, les possessions peuvent être préparées, retirées avant validation et enregistrées ensemble avec la même date, source et prix commun.
