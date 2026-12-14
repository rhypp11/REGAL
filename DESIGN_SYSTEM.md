# ReGaL — Design System v1.0

## Identité
Base neutre sombre. Fond #121212, filtres #1E1E1E, composants #262626, panneau droit #292929 et survol #363636. Texte principal #F5F5F5 et secondaire #AAAAAA.
Accents pétrole #0B1215 pour l’identité, #14282D pour les actions secondaires et #1C383F pour la sélection.
Cyan #00ACC1 : navigation, sélection, focus et liens.
Vert #00C853 : action principale et succès. Texte sombre sur les accents pleins.
Or #FFD740 : collector et distinctions. Danger #FF6B6B, avertissement #FFAB40.
Bordures discrètes neutres. Dégradé cyan-vert réservé à l'identité.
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

La [référence HTML actuelle](.github/design/collection/architecture.html) fixe l’architecture et la palette. Les [maquettes historiques](.github/design/collection/maquettes.html) restent la référence de composition interne des fiches. La [spécification Collection](.github/design/collection/SPECIFICATION.md) décrit les règles métier, les parcours et les décisions encore ouvertes. Le rendu de ReGaL utilise les illustrations et les icônes de plateforme du produit.

La galerie suit la composition de la maquette : titre et action Ajouter, statistiques compactes, puis un volet de filtres et une zone de résultats contenant le bandeau, la recherche, le tri, les filtres actifs et les cartes. La galerie exploite la largeur disponible sur ordinateur et comporte deux colonnes par défaut sur mobile. Les quatre statistiques ont chacune un pictogramme. Les statistiques sont repliées par défaut. La commande dans le bandeau plateforme mémorise le choix localement. Le volet commence par le sélecteur Tout / Physique / Numérique, puis présente les plateformes, la nature des fiches, les possessions et les états. Plusieurs natures peuvent être sélectionnées ensemble. Un filtre de possession s’applique à la fiche du jeu, y compris si le contenu est rattaché à une autre édition de cette fiche. À partir de 1 280 px, le volet de filtres, la galerie et la fiche sélectionnée défilent indépendamment sous la navigation. La galerie reprend l’espace du panneau après fermeture. De 821 à 1 279 px, la fiche s’ouvre en dialogue centré et les filtres occupent une colonne permanente. Jusqu’à 820 px, la fiche est plein écran et les filtres sont dans un tiroir. Les filtres actifs ont le même repère visuel et les pictogrammes de plateforme d’origine accompagnent leur libellé. Le bandeau d’une plateforme et son rappel figé utilisent exactement le même aplat et la même couleur de texte. Les filtres distinguent la nature de la fiche du support et des attributs des possessions. Le dossier détaille les fiches jeu, DLC et mise à niveau, le formulaire adaptatif et les bundles universels.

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
Journal : illustration carrée en historique et en fiche. Wishlist et Arrivages : bannière.
Respecter le ratio des bannières, sans bandes artificielles.
DLC : carré ; DLC rattaché dans la fiche du jeu, DLC indépendant avec fiche simplifiée.
En-tête commun : retour, nom du module, menu trois points.
Les fiches détaillées de Collection reprennent les maquettes du dossier. La fiche jeu présente une bannière adaptative, la progression, les éditions et les contenus additionnels dans des encarts distincts. Les fiches DLC et mise à niveau utilisent une illustration carrée, affichent le rattachement et les informations d’achat. La progression est propre au jeu et au DLC. Une complétion reliée à la fiche dans le Journal rend son statut non modifiable depuis la Collection et donne accès à cette entrée précise. Sans complétion reliée, le statut reste modifiable dans un menu compact neutre, avec accents réservés aux pictogrammes. Le bandeau supérieur et le fond de la fiche utilisent #292929, y compris les marges de sécurité mobiles. Un trait vertical droit de 2 px marque les filtres actifs. Le bilan d’une fiche compte ses achats individuels et indique les articles inclus dans un bundle sans leur attribuer de prix.
Journal : identité, plateforme, support, lien Collection si présent, complétion, précision, évaluation, commentaire et action de fin selon statut.
Évaluation : conserver Histoire, Gameplay, Visuel, Durée de vie, Musique ; sélecteurs directs —, D, C, B, A, S, S+ ; conserver les données existantes.
Pokédex : harmonisation graphique sans modifier la logique des boîtes et captures.

## Déploiement
La PR #140 a livré la palette et les fondations. Les décisions structurelles de la section Collection s’appliquent aux futures PR de refonte.
Respecter AGENTS.md, tester en sandbox avec données fictives, aucune fusion sans validation de Rom.

Pour la Collection, utiliser la largeur disponible sur les écrans 16:9. Afficher les logos configurés et les noms de plateformes en couleur neutre. Réserver l’aplat exact de la plateforme au bandeau principal et à son rappel figé. Les statistiques sont repliées par défaut et la commande du bandeau mémorise leur visibilité localement.

La fiche bundle affiche le prix commun une seule fois et liste les possessions liées. Les éditeurs peuvent rattacher une édition physique ou numérique à un bundle. Dans un nouveau bundle, les possessions peuvent être préparées, retirées avant validation et enregistrées ensemble avec la même date, source et prix commun.

## Journal V2

La [maquette Journal V2](.github/design/journal/maquettes.html) fait référence pour la composition et la [spécification](.github/design/journal/SPECIFICATION.md) pour les règles métier. Le Journal reprend les surfaces neutres du produit. Sur ordinateur, les statistiques, l’historique et le volet À jouer / Sorties défilent indépendamment sur les écrans larges. Sur mobile, les trois vues sont Résumé, Historique et À jouer. L’année synchronise les statistiques et l’historique. La file À jouer et les sorties conservent leur propre périmètre. L’historique présente une carte à illustration carrée par expérience, à 7 px d’intervalle, avec date à gauche, nom et plateforme neutre au centre, puis commentaire, ressenti et complétion. Les mois reprennent les couleurs du calendrier. Les dates partielles conservent leur précision.

Sur mobile, Résumé présente une synthèse compacte de l’année courante et les dernières expériences, indépendamment de l’année consultée dans Historique. Le bilan détaillé possède sa propre période et préserve l’année du Journal au retour. Le volet droit du Journal est réservé au Backlog et aux Sorties. Les fiches Journal s’ouvrent dans un dialogue centré sur ordinateur et en plein écran sur mobile.

Les fiches Journal distinguent identité, progression, association et évaluation. Les lignes du Journal affichent le logo Collection uniquement pour une association réelle. Les sorties ont des bandeaux mensuels compacts et les intentions se commandent directement sur leur ligne.
