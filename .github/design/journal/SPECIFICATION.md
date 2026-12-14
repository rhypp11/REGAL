# Journal V2 — référence validée

## Architecture et identité
- Desktop plein écran 16:9 : volet statistiques gauche 240–260 px, historique flexible prioritaire au centre, volet droit 320–380 px avec onglets À jouer / Sorties. Défilements indépendants. Pas de largeur maximale globale arbitraire.
- Mobile : Résumé (statistiques, en cours, derniers terminés, aperçu backlog/sorties), Historique (année, recherche, filtres, chronologie), À jouer (en cours, backlog, sorties). Fiche dédiée plein écran. Fond gris continu jusque dans l'en-tête et les safe areas.
- Reprendre le Design System réellement intégré sur main après la Collection ; fonds #121212, gauche #1E1E1E, cartes #262626, droite/fiche #292929, survol #363636, texte #F5F5F5, secondaire #AAAAAA ; accents pétrole #0B1215 / #14282D / #1C383F, cyan #00ACC1. Conserver couleurs sémantiques, plateformes et mois. Sélection : trait vertical droit, jamais liseré courbé. Logos issus de la configuration réelle, libellés neutres. Réutiliser les pictogrammes du produit, notamment journal.js et digital.js. Les visuels du prototype ne sont pas des assets à intégrer.

## Historique
- Année courante par défaut, sélection depuis statistiques à gauche et Historique mobile ; historique et bilan synchronisés. Backlog/sorties indépendants de l'année. Recherche, filtre plateforme, tri chronologique. Date exacte, mois+année ou année seule ; aucun jour/mois artificiel ; préserver précision des anciennes dates lors de migration. Mois inconnu en groupe dédié.
- Séparateur mensuel coloré sans compteur de jeux. Une carte grise individuelle par expérience, espacement 7 px, image carrée ~60 px, date à gauche, nom puis logo + plateforme neutre, support et accès en pictogrammes sous le titre, replay/multi si cochés. À droite, ordre fixe commentaire (uniquement si présent), ressenti, complétion. Pas de sélecteur Liste/Cartes, pas de bannière dans le Journal. Trois complétions exclusives Fini, 100 %, Succès ; conserver emojis existants (💩 😐 👍 ❤️ 💎).

## Backlog et sorties
- Trois statuts À faire, En cours, Terminé. En cours puis À faire, ordre manuel du backlog, recommandation facultative avec nom de l'ami. Pas de limite dure à trois jeux actifs. Retour en backlog si interruption, conserver précision ; retirer entrée si abandon, sans supprimer possession Collection. Pas de nouveaux statuts Pause/Abandonné. Replay = nouvelle expérience, historique conservé. Modification du type de complétion sur l'entrée existante.
- Catalogue unique partagé avec Accueil/Collection : intentions indépendantes et cumulables À acheter / À jouer, modifiables depuis catalogue. Journal affiche les sorties à jouer ; une seule identité/date/image. Grouper par mois coloré et année/TBD, distinguer visuellement calendrier futur et historique. Lors du passage à backlog/en cours préserver données et éviter doublons ; ne pas créer de possession pour une intention de jeu. Wishlist = achat, backlog = jeu. Ne pas anticiper refonte complète Accueil.

## Fiches et saisies
- Fiche commune : retour, Journal, menu trois points, carré, nom, logo plateforme, support, accès et lien Collection si présent ; fond gris uniforme. À faire : recommandation et action Commencer. En cours : précision et action Terminer. Terminé : date/précision, complétion, cinq notes, ressenti et commentaire. Pas de note globale calculée. Sur ordinateur, fiche dédiée dans un dialogue centré. Le volet droit reste réservé au Backlog et aux Sorties. Sur mobile, fiche plein écran. L'association Collection ultérieure ne doit pas perdre l'expérience.
- Ajout depuis Collection ou nouveau jeu. Depuis Collection identité/plateforme/image/support/possession préremplis, choisir édition si plusieurs ; ne ressaisir ni achats ni visuels. Nouveau jeu : mêmes composants que Collection, jeu/DLC, plateforme, recherche ou manuel, carré auto/personnalisé, physique/numérique ou DLC numérique, mode d'accès (possédé, abonnement + service, prêt, partage familial, émulation). Pas de bannière, prix, collector/japonais à saisir. Accès facultatif au backlog. Cases replay, multijoueur (solo implicite), recommandé par un ami ; conserver anciennes données de coop locale/en ligne. Pas de progression propre pour upgrade. Jeu PC indépendant autorisé. Entrée directe à tout état.
- Terminer : date du jour par défaut, précision jour/mois/année, Fini/100%/Succès, notes facultatives directes — D C B A S S+ pour Histoire, Gameplay, Visuel, Durée de vie, Musique ; icône par critère, ressenti séparé et commentaire facultatif. Réutiliser formulaire en édition ; si ajout direct terminé, inclure identité et complétion sans étape imposée. Lien Collection : progression pilotée par Journal en lecture seule côté Collection, lien seulement si réellement rattaché. Préserver règle existante pour association et historique de replay.

## Statistiques
- Synthèse gauche : année, total terminé et répartition exclusive, plateformes (logos et couleurs graphiques), supports, accès, expériences/replays/multi, abonnements, ressentis, total toutes années, accès bilan détaillé.
- Bilan annuel et global : mêmes familles, graphique mensuel pour année / annuel pour global ; pas de sélecteur mensuel. Coups de cœur et rétrospective. Compter expériences terminées, y compris replays, pas entrées backlog. Dates année seule incluses totaux, exclues des mois. Pas de double comptage. Respecter données existantes et distinguer support/accès.

## Référence visuelle
maquettes.html montre la composition validée et exemples fictifs, avec images extraites de la capture de référence pour appréciation visuelle. Les interactions de prototype ne constituent pas une implémentation métier. La palette mensuelle utilisée dans la maquette doit être rapprochée du référentiel validé et conservée commune au calendrier ; ne pas remplacer arbitrairement les couleurs configurées. La fiche desktop exacte reste à vérifier en preview. Les éventuels écarts entre prototype et règles écrites doivent être signalés ; les dernières décisions explicites priment.

## Précisions du retour du 13 décembre 2026

Le volet statistiques conserve « Depuis le début » et une seule action « Bilan détaillé ». Dans le bilan, l’année courante est sélectionnée par défaut. Les douze mois représentent les expériences datées au jour ou au mois. Une expérience datée à l’année seule entre dans le total et le bilan global. Le bilan possède sa propre période et préserve l’année du Journal au retour.

Le Résumé mobile limite les aperçus à quelques entrées, sans limiter les listes complètes. À jouer ouvre le backlog ordonné et le catalogue des sorties marquées À jouer. Ajouter une sortie au backlog conserve la source et les intentions du catalogue. Cela ne crée aucune possession. La fiche du Journal s’ouvre dans un dialogue centré sur ordinateur et en plein écran jusqu’à 820 px. Les parcours lancés depuis la recherche globale ou la Collection conservent le dialogue et leur retour contextuel.

## Précisions des deux derniers retours du 13 décembre 2026

Le Résumé mobile est indépendant du filtre Historique et représente l’année courante. Il place la répartition des complétions à côté du total avec le bouton Bilan détaillé dans la carte. Le compteur « Depuis le début » reste dans le volet desktop. Les indicateurs d’historique mobile gardent trois emplacements et un écart de 10 px.

Les intentions explicites priment. Pour une entrée de Wishlist sans intention, une correspondance avec une sortie de l’archive Journal par titre et plateforme atteste l’intention À jouer, en plus de l’intention d’achat historique de la Wishlist. Les sorties qui n’existent que dans l’archive restent consultables sans créer de seconde entrée. En l’absence d’indice, l’entrée conserve son affichage historique à l’Accueil, et la section « Intentions à confirmer » permet de trancher individuellement. Cette lecture ne réécrit pas les sauvegardes. Une modification explicite enregistre les intentions choisies.

## Recette du 14 décembre 2026

Les fiches ont une identité compacte et des encarts distincts pour la progression, le jeu associé, l’évaluation, le ressenti et le commentaire selon l’état. Le rattachement se fait depuis Jeu associé. La création distingue Depuis ma collection et Nouveau jeu. La complétion propose trois précisions de date et des notes directes. Les cartes ont une illustration carrée plus grande et ne signalent la Collection qu’en présence d’un rattachement réel.

Les sorties à jouer et le catalogue commun utilisent les mêmes lignes et groupes chronologiques. Les deux intentions se sélectionnent indépendamment, y compris aucune. La confirmation des intentions anciennes se fait dans une vue séparée. Les sorties qui n’existent que dans l’archive s’affichent parmi les sorties et conservent leur enregistrement d’origine. Lorsque leurs intentions sont modifiées, la fiche du catalogue commun prend le relais de cet affichage.

## Volet et fiche de sortie

Le volet droit s’élargit sur les grands écrans. Les lignes ont une zone d’identité ouvrable au clavier et un menu de premier plan. La fiche de sortie est commune à la Wishlist, au Journal et au catalogue. Elle conserve le retour et le défilement du catalogue. Les sorties archivées gardent leur provenance. L’édition d’un carré utilise les catalogues Nintendo, PlayStation et Steam selon la plateforme, sur choix explicite. La saisie manuelle reste disponible.
