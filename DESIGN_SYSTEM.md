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

## Visuels et fiches
Collection : carré en grille, bannière en fiche de jeu principal.
Journal : bannière en liste, carré en fiche. Wishlist et Arrivages : bannière.
Respecter le ratio des bannières, sans bandes artificielles.
DLC : carré ; DLC rattaché dans la fiche du jeu, DLC indépendant avec fiche simplifiée.
En-tête commun : retour, nom du module, menu trois points.
Collection : identité, résumé de complétion et lien Journal, éditions physiques/numériques, collector et japonais réservés au physique, DLC avec complétions distinctes, mises à niveau.
Journal : identité, plateforme, support, lien Collection si présent, complétion, précision, évaluation, commentaire et action de fin selon statut.
Évaluation : conserver Histoire, Gameplay, Visuel, Durée de vie, Musique ; sélecteurs directs —, D, C, B, A, S, S+ ; conserver les données existantes.
Pokédex : harmonisation graphique sans modifier la logique des boîtes et captures.

## Déploiement
Première PR : palette et fondations uniquement ; les changements structurels ci-dessus sont des cibles pour les prochaines PR, pas des fonctionnalités déjà implémentées.
Respecter AGENTS.md, tester en sandbox avec données fictives, aucune fusion sans validation de Rom.
