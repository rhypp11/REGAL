# ReGaL — Essentiel V4

**Référence cible validée par Rom : 31/12/2026.** La V3 reste la version du site jusqu'à livraison effective.  
**Maquette figée :** [maquette HTML interactive](.github/design/v4/maquette.html) — [original dans la bibliothèque de Rom](https://chatgpt.com/library?file_id=libfile_5a55fe38fac48191bf919dd15c76b688&account_id=personal), révision Library n°4 du 30/12/2026, SHA-256 `1449dd3437099f248e10077d12b4eefaf150a568a19006ad96297ce058f7deb5`.

La maquette est une référence de composition, non une nouvelle application. Ses données et interactions sont fictives ; elle n'est pas servie par Firebase (le dossier `.github/` est exclu des deux cibles Hosting). Ne jamais recopier son stockage ou ses règles simplifiées. Le code V3 fait foi pour les données, fonctions non illustrées, transitions, validations et permissions. **Les décisions V4 ci-dessous remplacent les dispositions visuelles contradictoires du socle historique Essentiel V2/V2.1 ; toutes les règles métier compatibles sont conservées.** En cas de conflit non tranché, le signaler avant d'implémenter.

## V4 — principes validés

- Bibliothèque personnelle, pas un outil de gestion surchargé. Jaquettes carrées au premier plan ; titre complet en fiche ; informations utiles sans sous-textes explicatifs ni badges décoratifs. Inspiration Nintendo Store et Apple Music : sobriété, hiérarchie et visuels, **identité ReGaL distincte**.
- Thème sombre unique ; jetons, logo vectoriel blanc et deux points rouges, police système, icônes réelles et logos configurés des plateformes conservés. Cyan `#00ACC1` = navigation active/focus, bleu `#8EAFFF` = en cours/mise à niveau, vert `#75D499` = DLC/succès/encaissé, doré `#F2C56A` = collector/estimation, rouge `#FF777E` = danger. Ne pas recolorer le logo ni les plateformes. Couleur seule insuffisante ; libellé et/ou pictogramme accessible.
- Navigation PC horizontale, mobile barre d'onglets basse, quatre destinations Accueil / Collection / Journal / Pokédex ; ajout global unique. Pas de volet gauche permanent sur l'Accueil. Pas de cinquième onglet pour les Ventes ; accès depuis l'Accueil, sans retirer les accès métier utiles existants.
- Pages au défilement naturel, largeur disponible ; panneaux au besoin, pas de cadres en cascade, pas de scroll horizontal hors carrousel voulu. Mobile 320/390 px : contenus pleine largeur avec marges, cibles principales ≥44 px, safe areas, actions et clavier accessibles.
- Lecture avant édition : surface de liste/galerie ouvre la fiche, menu ⋯ pour modifier/éditions, crayon uniquement sur une ligne modifiable, Retour préserve filtre/tri/recherche/position/focus. Pas de nouvel enregistrement implicite.

## V4 — Accueil

Deux synthèses compactes distinctes Collection et Journal, sans profil/avatar ni mention « collection personnelle » redondante. Afficher des compteurs utiles calculés sur les données réelles : jeux possédés (pas vendus/à vendre), plateformes, arrivages ; jeux joués, période et complétions. Section En cours en haut quand pertinente, puis dernières acquisitions (jaquettes défilantes), derniers jeux catalogués (liste), arrivages, wishlist/catalogue des sorties et Ventes. Sur PC répartir les sections sans colonne gauche permanente ; sur mobile les empiler. Conserver les accès et fonctions existants même non montrés.

## V4 — Collection

- Galerie par défaut centrée sur les jaquettes carrées ; vue Détails disponible (titre, plateforme en texte neutre et support). Recherche/tri et bouton **Filtres à gauche**, au-dessus du panneau gauche sur PC. Mobile : panneau accessible depuis la gauche, refermable sans perdre la sélection ; respecter l'ordre et les cibles.
- Dans les filtres : **Support d'abord** (Tous / Physique / Numérique), puis Plateformes, complétion et les autres filtres métier existants (nature, possessions, comptes, etc.). Préserver le défaut et les règles de sélection réelles tant qu'une modification métier n'a pas été validée. Logos plateformes dans les filtres ; pas de doublon inutile en galerie. Réinitialisation accessible.
- Ne pas regrouper les jeux de plateformes différentes. Conserver identifiants, exemplaires/éditions, comptes, bundles, rattachements, coûts et règles de contenus séparés. Pas de migration ni fusion de fiches. Exemple Atelier Yumia Switch, Switch 2 et PS5 : restent trois fiches distinctes selon le modèle existant.
- Repères de contenus discrets **dans le coin inférieur droit de la jaquette** : fond noir lisible, icône bleue et texte « Mise à niveau », icône verte et « DLC » selon contenu ; pas d'aplat vif. Préserver les marqueurs d'édition Nintendo Switch 2 légitimes et l'attribution de tous les contenus, même si plusieurs existent.

## V4 — Fiches de consultation

Structure commune, PC large et mobile plein écran : entête avec Retour/⋯ ; **jaquette carrée à côté du titre complet, puis logo/nom de plateforme et support pertinent**. Le fond se dérive de la jaquette (cadrage, flou léger, dégradé sombre garantissant contraste). Une bannière n'est plus nécessaire à la création ; conserver les bannières historiques et utiliser le visuel disponible sans le déformer. Repli neutre si image absente. Ne pas introduire de copie exacte d'une interface tierce.

**Collection :** résumé du Journal directement sous l'entête, pleine largeur PC/mobile (statut réel, date/ressenti si lié, action pour ouvrir/cataloguer). Pas de commentaires redondants ici. Sections simples: Mes éditions, Mises à niveau, Contenu téléchargeable, total si pertinent ; afficher les achats réels et informations par exemplaire, modifier une ligne au crayon. Pas de bloc de gestion des visuels sur le côté : menu ⋯. Le statut manuel non catalogué reste distinct de l'entrée Journal liée.

**Journal :** fiche indépendante, y compris si le jeu n'est pas possédé ou a été vendu. Même identité visuelle, avec petite icône Collection à côté des informations du jeu si et seulement si le rattachement existe ; commande accessible et retour au Journal. Corps : type et date de complétion, ressenti global, critères renseignés et commentaire s'ils existent. Pas de « Mes éditions », pas de prix d'achat, pas d'injonction de rattachement. Modification du Journal via ⋯. Préserver les variantes métier (replay, DLC, dates partielles, accès, données détaillées et rapprochement).

**Arrivages / Wishlist / sorties :** même famille de cartes et entête, rubriques propres à la livraison/intentions/achat ; actions Commander ou Réceptionner en bas si pertinentes. Préserver toutes les distinctions de destination, dates, source et transferts réels.

## V4 — Journal et bilan

- Deux vues principales de l'historique : **Tous les jeux** (galerie carrée) et **Chronologie** (segments par mois, colonne date discrète, jaquette, titre, plateforme, ressenti/complétion). Avec une année active, afficher le mois seul ; toutes années = mois + année. Ne jamais inventer un jour pour les dates partielles.
- Compteur « Jeux joués », non « Expériences ». Distinguer une entrée/replay d'un jeu distinct selon identité métier (incluant plateforme lorsque pertinente) ; conserver chaque entrée en chronologie. Pour les agrégations par jeu, prendre la dernière complétion renseignée de la période lorsque le modèle le permet ; vérifier les cas historiques et soumettre les ambiguïtés à Rom. Ne pas réécrire les anciennes entrées.
- Statistiques de droite PC : répartition plateformes (anneau avec pourcentage ET effectif au survol/toucher ou légende accessible), complétions et ressentis. Bilan accessible aussi sur mobile ; pas de barres partout. Préserver les fonctions À jouer, sorties, replays et export non simulées. Pas de journal de sessions quotidiennes ni favoris redondants.

## V4 — Cimetière / Ventes

Nom interne Cimetière, libellé d'accès Ventes. Deux cartes/compteurs cliquables depuis Accueil : À vendre (effectif + estimation, doré), Vendus (effectif + encaissé, vert). Écran avec mêmes compteurs, sélecteur À vendre/Vendus, recherche, filtre plateforme et liste plutôt qu'une galerie. Miniature carrée, titre, plateforme/support et canal si connu, prix à droite. Les lots restent regroupés, miniatures des jeux et montant total unique ; un clic ouvre la fiche de la vente/du lot avec contexte des achats et canal/estimation/encaissé. Marquer vendu en bas ; menu ⋯ pour modifier ou revenir à l'état antérieur. Préserver import additif et aperçu, réordonnancement manuel, lots, règles réservées au physique, transitions/confirmations et exactitude des montants (un lot compté une seule fois). Un vendu/à vendre ne compte pas dans la Collection, son Journal reste intact ; aucune date de vente obligatoire ajoutée.

## V4 — Formulaires et illustrations

- Création d'un jeu en deux étapes : **Jeu** (plateforme, recherche/saisie du nom, choix explicite de la jaquette juste après la recherche) puis **Acquisition** (support/édition et paiement). La modification d'une fiche existante reste directe ; réception et bundles gardent leurs parcours adaptés. Un seul bouton de fermeture, brouillon conservé en arrière/annulation selon règles réelles.
- Support physique/numérique avec icônes et sélection claire, particularités d'édition proches du support, compatibles uniquement selon métier. Exemplaire / Paiement côte à côte PC, à la suite sur mobile, proportions compactes, éviter les cartes imbriquées. Ordre commun PC/mobile, champs principaux visibles, optionnels repliables sans perdre les valeurs. Conserver prix, date d'achat, source, devise, compte, édition, DLC, bundles et validation.
- Recherche Nintendo conservée, étudier réutilisation des visuels Nintendo pour jeux sur d'autres plateformes si correspondance sûre du titre et de l'édition ; pas de bandeau Switch 2 Edition arbitraire sur un autre support. Ne plus viser métadonnées automatiques de sortie/studio/etc. ; nom, plateforme, illustration suffisent. Une jaquette carrée requise seulement si disponible, repli neutre et saisie manuelle possibles. Choix explicite si plusieurs visuels ; ne pas substituer une image arbitraire. Conserver les images existantes et données personnelles ; enrichissement facultatif avec aperçu, jamais écrasement.
- IGDB est abandonné (PR #172 fermée sans fusion). Repartir de main sans réutiliser cette branche, ses scripts, secrets, workflow ou données de test. Conserver Nintendo et le repli manuel ; nouvelle source d'illustrations uniquement sur décision ultérieure de Rom. Pas d'API payante ni serveur à coût récurrent. HowLongToBeat : lien simple en priorité si correspondance fiable, non bloquant.
- Journal : compte rendu simple (date, type, ressenti, critères détaillés facultatifs, commentaire) sans ajouter de champs obligatoires ; saisie hors Collection possible.

## V4 — livraison progressive et recette

1. Repartir de main après validation documentaire ; inventaire réel écrans/états/routes et tests existants. Socle partagé, shell et responsive.
2. Collection et fiches, habitudes de filtrage et transitions ; Accueil, Journal et bilan avec calculs réels.
3. Ventes/Cimetière, Wishlist, Arrivages, sorties, cohérence Pokédex, sans perte des fonctions non illustrées.
4. Formulaires harmonisés et recherche/illustrations simplifiées, export volontaire JSON/CSV compatible (Collection, Journal, Ventes et historique). Lien/connexion privée seulement après validation spécifique.
5. Tests locaux et CI Firebase Preview sandbox : 320/390/1024/1440/1920 px, titre long, repli image, navigation retour, menus/focus, saisie/annulation, filtres, acquisition/vente/restauration/lots, import/export, journal hors collection/replay/date partielle, Pokédex. Comparer captures à la référence et signaler les écarts. Validation de chaque PR par Rom avant merge ; aucun accès production.

Aucun changement applicatif dans cette PR documentaire. La maquette ne teste pas le rendu Safari/clavier réel, le Pokédex complet, l'import du Cimetière, ni toutes les intégrations métier : reprendre la véritable implémentation et ajouter les tests nécessaires. **La version visible reste V3** jusqu'à première livraison V4, avec format cible `Version 4 (Build <numéro PR> - JJ.MM.AA)` à Paris. Zéro coût récurrent, usage personnel.

---

# Socle historique ReGaL — Essentiel V2 / V2.1

Les sections suivantes conservent le référentiel antérieur pour les fondations, cas métier et recette non modifiés par V4. Les règles visuelles V4 ci-dessus priment ; les anciennes dispositions d'Accueil trois zones, panneaux, bannière obligatoire en fiche, Journal à volets, ordre du formulaire et version de maquette ne sont plus les cibles V4.

## Référentiel du design system V2

**Version de référence :** 18 décembre 2026  
**Projet :** `rhypp11/REGAL`  
**Maquette validée :** [ReGaL-Design-System-V2-Essentiel.html](https://chatgpt.com/library?file_id=libfile_2cf5854d33e48191b1f0b186c395a2ae&account_id=personal)

Ce référentiel définit une interface sombre, sobre, dense mais lisible et prévisible, avec une identité propre à ReGaL. Il sert à faire évoluer l'ensemble du produit sans réintroduire de variantes locales incohérentes.

## 1. Références et périmètre

1. Les décisions explicites de Rom dans ce référentiel priment sur les anciens styles et maquettes.
2. La maquette **Essentiel** fait foi pour l'intention visuelle et les parcours représentés. Si un détail de démonstration contredit une règle explicite du référentiel, appliquer la règle.
3. Le site existant fait foi pour les données, le métier, la persistance, les variantes de contenu, les permissions et les fonctionnalités que la maquette n'illustre pas.
4. Ne pas importer le JavaScript de démonstration, ses données fictives, sa barre de simulation ou ses couches CSS accumulées. Reproduire les composants avec les conventions du dépôt.
5. Si un conflit métier ou une décision de design significative reste ouvert, le signaler à Rom avant de modifier le comportement.

Les inspirations Apple et Nintendo concernent la sobriété, la hiérarchie, la cohérence des interactions et la mise en avant des visuels. L'identité et les composants restent propres à ReGaL.

## 2. Fondations visuelles

### 2.1 Palette

**Un seul thème sombre.** Le monochrome domine. Les couleurs servent une information, une identité de plateforme ou un état, jamais un habillage décoratif arbitraire.

| Jeton proposé | Valeur | Usage |
|---|---|---|
| canvas | `#101010` | Fond principal des pages et galeries. |
| surface | `#202020` | Panneaux, navigation, fiches, cartes sur fond principal. |
| surface-raised | `#303030` | Cartes sur panneau, groupes de champs, menus et actions secondaires. |
| surface-hover | `#404040` | Survol et sélection neutre. |
| border | `#464646` | Séparateurs et contours. |
| text | `#F4F4F4` | Texte principal. |
| muted | `#AAAAAA` | Métadonnées et texte secondaire lisible. |
| accent | `#00ACC1` | Indicateur d'onglet actif, focus, signal important ; usage parcimonieux. |
| logo-red | `#F35A64` | Les deux points du logo, distincts du cyan. |
| action-primary | `#F0F0F0` | Fond des boutons primaires usuels. |
| action-primary-text | `#151515` | Texte et icône des boutons primaires. |
| semantic-green | `#75D499` | Succès visuel, contenu additionnel, état positif. |
| semantic-gold | `#F2C56A` | Collector, objectifs, distinction de complétion. |
| semantic-blue | `#8EAFFF` | En cours, mise à niveau, intention de jeu. |
| semantic-red | `#FF777E` | Danger, erreur et suppression. |

- Les actions principales sont blanches, pas cyan. Les secondaires sont neutres ; les destructives identifiables en rouge.
- Les cartes se distinguent du fond par un niveau de surface et/ou un contour discret. Éviter les gradients, contours lumineux, ombres décoratives et empilements de cartes sans raison.
- Sur PC, les catalogues latéraux Accueil/Journal ont le même fond `surface` et les mêmes cartes `surface-raised`. Sur mobile, ils sont sur le fond principal avec des cartes `surface`. Les tags ont un fond contrastant correspondant.
- Les états restent compréhensibles sans la couleur : libellé, icône, sélection ou message.

### 2.2 Logo et plateformes

- Conserver le logo existant, ses proportions, lettres blanches et deux points `#F35A64`. Réutiliser l'asset vectoriel du projet ; ne pas redessiner ni recolorer les deux points en cyan.
- Les plateformes conservent leurs icônes reconnaissables dans les filtres et sélecteurs.
- Le bandeau compact de galerie prend la couleur de la plateforme sélectionnée, avec un texte/icône à contraste suffisant. Pour « Toutes les plateformes », bandeau neutre et icône générique de grille.
- Utiliser la palette de plateformes du projet. Les valeurs d'exemple de la maquette (Switch 2 `#C4342B`, DS `#6BAED6`, Vita `#3A4A66`) illustrent la règle ; ne pas écraser sans comparaison les codes déjà validés. Une plateforme ne change jamais de couleur selon l'écran.
- Sous les jaquettes en galerie, le nom de plateforme suffit, **sans icône**.

### 2.3 Typographie

Police système : `system-ui, -apple-system, "Segoe UI", sans-serif`. Aucune police web supplémentaire.

| Niveau | Taille | Usage |
|---|---:|---|
| Titre principal | 26 px | Titre de page, grand compteur. |
| Titre de section | 18 px | Sections, dialogues, panneaux. |
| Titre de carte | 15 px | Jeu en liste, galerie, carte. |
| Corps | 14 px | Boutons, formulaires, texte courant. |
| Métadonnées | 12 px | Plateforme, date, informations secondaires, tags. |

Titre de fiche : 20–22 px possible en fonction du conteneur. Titre du jeu complet en fiche ; deux lignes maximum en galerie, ellipse si nécessaire, hauteur réservée constante. Poids 600–650 pour titres/actions, 400–500 pour le reste ; interligne courant ~1,45. Ne pas minorer le corps pour faire entrer un texte.

### 2.4 Espacements et dimensions

| Jeton | Valeur |
|---|---:|
| Marge/padding courant | 12 px |
| Écart entre éléments / ligne | 8 px |
| Écart de grille | 12 px |
| Rayon bouton / champ | 8 px |
| Rayon carte | 12 px |
| Rayon image | 8 px |
| Rayon dialogue | 16 px |
| Cible interactive principale | 44 × 44 px minimum |

Un espace de 16–24 px entre sections majeures est approprié ; ne pas inventer une valeur différente pour chaque écran. Tags compacts, à rayon modéré (~4 px).

La taille du pictogramme est indépendante de sa zone cliquable : standard 18–22 px, tag 14–16 px, **complétion 20 × 20 px** dans un support de 34–36 px. Les SVG ont explicitement une largeur et une hauteur et ne peuvent pas s'étirer avec leur conteneur.

### 2.5 Base CSS indicative

Traduire ces noms dans les conventions du dépôt. **Une seule définition effective** des jetons, pas de double source de vérité.

```css
:root {
  color-scheme: dark;
  --rgl-bg: #101010;
  --rgl-surface: #202020;
  --rgl-raised: #303030;
  --rgl-hover: #404040;
  --rgl-border: #464646;
  --rgl-text: #f4f4f4;
  --rgl-muted: #aaa;
  --rgl-accent: #00acc1;
  --rgl-logo-red: #f35a64;
  --rgl-primary: #f0f0f0;
  --rgl-primary-text: #151515;
  --rgl-green: #75d499;
  --rgl-gold: #f2c56a;
  --rgl-blue: #8eafff;
  --rgl-danger: #ff777e;
  --rgl-space: 12px;
  --rgl-gap: 8px;
  --rgl-grid-gap: 12px;
  --rgl-radius-control: 8px;
  --rgl-radius-image: 8px;
  --rgl-radius-card: 12px;
  --rgl-radius-dialog: 16px;
  --rgl-font-title: 26px;
  --rgl-font-section: 18px;
  --rgl-font-card: 15px;
  --rgl-font-body: 14px;
  --rgl-font-meta: 12px;
  --rgl-sidebar-width: clamp(252px, 19.5vw, 300px);
  --rgl-right-panel-width: clamp(315px, 31vw, 560px);
  --rgl-control-min: 44px;
}
```

## 3. Structure globale et responsive

### 3.1 Navigation et ajout universel

- Destinations : **Accueil, Collection, Journal, Pokédex**, ordre et libellés stables. Icônes maison, petits livres, carnet, pictogramme Pokédex. État actif identifiable au cyan.
- PC : barre horizontale compacte, logo à gauche, navigation, actions globales à droite (recherche, Ajouter, profil/synchronisation selon fonctions existantes). Hauteur de référence 60 px. Mobile : bandeau haut opaque (~55 px) et barre d'onglets basse (~59 px + safe area).
- **Un seul point d'entrée de création**, bouton **+ Ajouter** en haut à droite. Pas de + répétés dans les titres, listes, fiches ou onglets.
- Menu universel : Collection, Journal, Catalogue des sorties, Arrivages, Pokédex, avec icône et précision courte si nécessaire. Dans une fiche Collection, proposer également « Ajouter à ce jeu » (édition/DLC/mise à niveau) selon les possibilités métier.
- Clic extérieur, Échap et retour ferment le menu ; le focus revient à son déclencheur. Ne pas fermer involontairement la fiche sous-jacente.
- Exceptions : commandes intrinsèques d'un formulaire (création de bundle, édition de ligne, etc.) ou du Pokédex, qui n'ajoutent pas un objet global.

### 3.2 Panneaux PC

Les panneaux gauches pour filtres/statistiques ont **la même largeur** d'un onglet à l'autre. Jusqu’à 1439 px : `clamp(252px, 19.5vw, 300px)`. À partir de 1440 px : `clamp(320px, 20vw, 420px)`. Les corps et métadonnées gagnent un pixel sur ces grands écrans.

Les panneaux droits Accueil/Journal partagent `clamp(315px, 31vw, 560px)`. Le catalogue des sorties est disponible uniquement à l’Accueil. Le Journal présente En cours et À faire dans deux cartes distinctes sur PC et deux onglets sur mobile. Les pages Accueil, Collection, Journal et Pokédex défilent avec le document : les colonnes grandissent naturellement, sans défilement vertical imbriqué. Les dialogues et tiroirs mobiles gardent leur propre défilement si nécessaire, et le carrousel de statistiques reste horizontal sur mobile.

Les cartes En cours partagent une même échelle entre Accueil et Journal : visuel carré de 80–88 px sur PC et 68 px sur mobile, titre puis plateforme, surface arrondie. Les cartes À faire restent un peu plus compactes (60–72 px sur PC, 60 px sur mobile). Les aperçus ne grandissent pas de manière disproportionnée avec la largeur de l’écran.

Fiches de consultation Collection, Journal, Catalogue des sorties/Wishlist et Arrivages centrées et larges sur PC (à partir de 1024 px, jusqu'à 1440 px de largeur). Composition commune : identité du jeu à gauche (42 %, bannière si disponible, titre, plateforme et informations d'identité existantes), données propres au module à droite (58 %), séparateur discret. Aucune nouvelle donnée obligatoire ni métadonnée fictive. La galerie et sa position ne changent pas. Les formulaires d'édition et les écrans plus étroits conservent leurs dimensions et leur disposition verticale ; sur mobile, les fiches conservent leur présentation actuelle.

Sur PC, le panneau de progression du Pokédex reprend les marges, le rayon et la surface du panneau de statistiques du Journal, sans fond coupé ni scroll imbriqué.

### 3.3 Mobile

- Seuil de référence : ≤ 820 px ; adapter si la structure du dépôt l'exige, sans modifier le résultat à 320 et 390 px.
- Navigation basse stable, filtres Collection accessibles en panneau coulissant, refermable sans perdre la sélection ; fiches/éditeurs plein écran avec entête et commandes visibles.
- Dans la fiche Journal, la jaquette et le titre sont côte à côte ; les informations d’identité occupent la pleine largeur dessous, et l’association à la Collection reste une commande pleine largeur.
- Pas de défilement horizontal global. Seuls les carrousels conçus pour cela défilent horizontalement. Safe areas, clavier et pied fixe ne doivent pas masquer les champs/actions.
- Ne pas miniaturiser la version desktop : empiler, faire passer à la ligne, changer le conteneur. Préserver la taille des cibles et la lisibilité.

## 4. Composants communs et états

| Composant | Règle |
|---|---|
| Bouton primaire | Fond blanc, texte sombre, rayon 8, hauteur minimale 44. Une validation principale par contexte. |
| Secondaire | Surface neutre et contour. Annuler, actions contextuelles. |
| Danger | Rouge, libellé explicite ; confirmation avant suppression. |
| Bouton icône | Cible confortable, SVG borné, label accessible. Crayon = modifier une ligne, ⋯ = actions de fiche, flèche retour = revenir. |
| Carte en liste | Une seule surface cliquable ; visuel carré, titre, plateforme puis données utiles. Pas de ⋯ ni de boutons de modification dans les listes. |
| Carte galerie | Jaquette carrée, titre sur deux lignes, plateforme en texte seul, tags compacts. Pas de menu flottant. |
| Carte de section | Titre **en dehors** de la carte. Une carte pour chaque élément distinct, pas un grand bloc fusionnant tous les éléments. |
| Tag | Texte/icone informative, fond discret, équivalent accessible. Pas de badge décoratif, redondant ou invalidé. |
| Filtre | État actif clair ; segmenté pour choix exclusif, cases pour cumul, réinitialisation accessible. |
| Champ | Label persistant, fond sombre, contour, focus visible, valeur et erreur compréhensibles. |
| Choix visuel | Radio/checkbox sémantique ou équivalent accessible ; icône, libellé, sélection neutre claire (contour/coche). |
| Menu ⋯ | Actions sur la fiche courante selon domaine. Pas d'action « Consulter » redondante. |
| Fiche | En-tête retour + contexte + ⋯ ; corps défilant ; action métier en bas si pertinente. |
| Formulaire | En-tête titre + fermer, corps en sections, pied Annuler + validation ; PC ~580–590 px, mobile plein écran. |
| État vide | Message simple ; aucune donnée inventée ni bouton local +. |
| Visuel absent | Repli carré neutre et pictogramme pertinent, sans image cassée ni icône géante. |

### 4.1 Règle de navigation : consultation avant modification

1. Cliquer sur un élément de galerie ou liste ouvre toujours sa **fiche de consultation**, jamais le formulaire.
2. Modifier/supprimer via le menu ⋯ de la fiche. Le crayon est réservé à une ligne d'exemplaire, DLC ou mise à niveau dans la Collection.
3. Les commandes de workflow (« Commencer », « Terminer », « Réceptionner ») sont en bas de la fiche et ne modifient pas les données à l'insu de l'utilisateur.
4. Enregistrer revient à la consultation mise à jour ; Annuler à la consultation intacte ; Retour à la liste/galerie initiale en conservant recherche, filtre, position et focus lorsque possible.
5. Supprimer ouvre une confirmation nommant la cible et les conséquences, puis actualise tous les écrans concernés. **Supprimer une sortie ne supprime pas le jeu de la Collection ni l'expérience du Journal.** Un bouton ne doit pas sembler opérationnel s'il ne l'est pas.

### 4.2 Pictogrammes et couleurs sémantiques

Le même concept conserve le même pictogramme et la même couleur de sens dans cartes, fiches et formulaires. Utiliser le jeu d'icônes existant ou un jeu vectoriel commun.

| Concept | Pictogramme | Couleur |
|---|---|---|
| Jeu | Manette | Neutre |
| DLC | Téléchargement | Vert |
| Mise à niveau | Flèche haute | Bleu |
| Physique | Disque/support | Neutre |
| Numérique | Téléchargement | Neutre |
| Collector | Étoile | Or |
| Édition japonaise | Drapeau japonais | Rouge et blanc |
| À faire | Drapeau/repère | Jaune/or discret |
| En cours | Play | Bleu |
| Fini | Coche | Vert |
| 100 % | Étoile | Or |
| Succès | Trophée | Or |
| À acheter | Sac | Or discret |
| À jouer | Play | Bleu discret |
| Date | Calendrier | Neutre |
| Achat individuel / bundle | Sac / colis | Neutre |

Fini, 100 % et Succès sont des types de complétion. Pas de second sélecteur redondant « Terminé ». Les valeurs stockées restent compatibles avec le schéma métier. Le ressenti peut garder ses symboles : ce sont des données d'évaluation et non des commandes.

## 5. Écrans de référence

### 5.1 Accueil

**PC : trois zones stables.**
- Gauche : panneau vertical de statistiques Collection, achats, progression (compteurs significatifs, répartitions, barres).
- Centre : Arrivages, puis derniers ajouts à la Collection. Arrivages en cartes avec jaquette, titre, plateforme/support, date prévue ou à confirmer. Derniers ajouts en grille de jaquettes carrées généreuses.
- Droite : catalogue des sorties, séparé par surface et bordure, identique au composant du Journal.

Exploiter la largeur 16/9 : ne pas ranger les statistiques dans de petites cartes horizontales en PC, ni réduire les jeux à des lignes minuscules. Les jaquettes d'arrivage peuvent grandir (~66–100 px) selon la largeur. Pas de ⋯ ou Réceptionner sur les lignes : ouvrir la fiche et proposer Réceptionner en bas.

**Mobile :** titre, carrousel horizontal de statistiques avec pagination accessible, arrivages, derniers ajouts (cartes adaptées), catalogue des sorties. Préserver le lien vers la Collection, pas un second bouton d'ajout.

Les statistiques sont calculées sur données réelles : distinguer jeux, exemplaires, DLC et dépense selon les définitions du projet. Le total d'achat ne compte pas plusieurs fois le même bundle.

### 5.2 Collection

- Filtres à gauche en PC (même largeur). Groupe Tout / Physique / Numérique : les trois options tiennent sans débordement. Plateformes avec icônes et compteurs utiles. Filtres cumulables existants (nature de fiche, possessions, complétion), réinitialisation.
- Bandeau compact du contexte : plateforme sélectionnée, couleur, nom, compteur de résultat si utile, retrait du filtre. Grille responsive : image carrée, titre puis plateforme **sans icône**. Tags Physique/Numérique ; repères Collector/Japonais uniquement physique ; DLC/mise à niveau si rattachés, de manière compacte et compréhensible.
- Supprimer le bouton/panneau « Statistiques » de la Collection : statistiques globales dans l'Accueil. Pas de doublon inutile de compteur, titre ou commande.
- Recherche, tri, filtre conservés à l'ouverture/fermeture de fiche. En mobile, panneau de filtres et galerie de deux colonnes lorsque possible.

**Fiche Collection — ordre strict :**
1. En-tête navigation Retour et ⋯.
2. Bannière de jeu quasi pleine largeur, cadrée sans distorsion. Si indisponible : visuel carré ou repli neutre.
3. Titre du jeu complet, plateforme avec icône.
4. **Complétion** : titre externe, carte de statut avec le pictogramme du Journal. Si un lien existe, accès « Voir le Journal » quel que soit le statut.
5. **Mes éditions** : titre externe, une carte par exemplaire. Visuel carré, support avec icône, nom d'édition distinct du jeu, particularités, informations d'achat, prix, crayon de ligne.
6. **DLC rattachés** : titre externe, une carte par DLC, identité, achat, progression si applicable au métier, crayon.
7. **Mises à niveau** : titre externe, une carte par entrée, origine/destination si pertinentes, achat et crayon.
8. Informations complémentaires discrètes en bas : total dépensé pour le jeu, nombres d'éditions/DLC/mises à niveau utiles.

Ne pas fusionner plusieurs éléments en une seule carte. Pas de petits + de section ; utiliser l'ajout universel contextualisé. Préserver la distinction existante entre jeu, DLC/mise à niveau indépendants et contenus rattachés, et leurs restrictions métier.

### 5.3 Journal

**PC :** statistiques à gauche, historique au centre (recherche, année, mois, expérience, complétion/ressenti), volet à droite de même largeur que le catalogue Accueil, avec sélecteur **À jouer / Sorties**. Deux vues du même volet, pas des fenêtres intermédiaires.

**Mobile :** quatre onglets directs au même niveau : **Résumé · Historique · À jouer · Sorties**. Changer d'onglet change la vue sur place ; pas de navigation arrière pour revenir à l'historique, ni de sous-menu supplémentaire pour les sorties.

**À jouer :** deux vraies sections « En cours » et « À faire », titres externes, séparation verticale et compteurs discrets si utiles. Cartes distinctes, jaquettes ~60–88 px sur PC et ~62 px sur mobile, titre 15 px, métadonnées 12 px. Toute la carte ouvre la fiche ; pas de ⋯ sur les lignes. Le résumé mobile montre les expériences en cours et dernières expériences.

**Fiche Journal :**
1. Retour + ⋯ (Modifier, Replay, Supprimer lorsque le domaine le permet).
2. Identité compacte : jaquette carrée ~72–78 px, titre complet, plateforme, support si renseigné. Si liée à la Collection, commande discrète « Lié à la Collection » au même niveau que l'identité (à droite quand la place le permet, dessous sur mobile), jamais une grosse section séparée. Ouvre la fiche associée.
3. **Complétion** : statut + type de complétion pertinent, date selon précision et ressenti au même niveau. Icône bornée à 20 px ; à 320 px, le ressenti peut passer à la ligne.
4. **Évaluation** : section distincte, notes lisibles par critère, état vide simple.
5. **Commentaire** : section distincte, pas de faux commentaire si vide.
6. En bas : Commencer (À faire), Terminer (En cours), selon état ; autres opérations dans le menu.

Statut, complétion, filtres Collection, listes À faire/En cours, statistiques et historique doivent se synchroniser après modification. Préserver les replays et différences entre expériences réelles : la maquette ne définit pas la règle d'agrégation de plusieurs expériences sur un même jeu ; utiliser celle du domaine existant ou demander validation si elle manque.

### 5.4 Catalogue des sorties — composant unique

- **Mêmes données, même rendu et mêmes interactions** dans Accueil et Journal, y compris états vides, dates et couleurs. Pas de deux implémentations qui divergent.
- Groupement chronologique par mois/année ; date inconnue sous « Date à confirmer ». Tous les jeux du catalogue restent affichés indépendamment des intentions. Pas de sous-vues « Collection », « À jouer ». Tags « À acheter » et « À jouer », indépendants, combinables et optionnels ; aucun badge si aucune intention, notamment pas « intention invalidée ».
- Carte entièrement cliquable, image carrée (~60–88 px PC, ~62 px mobile), titre, plateforme/date, tags. PC : carte `surface-raised` sur panneau `surface` ; mobile : carte `surface` sur `canvas`. Padding 10–12, rayon 12, bordure. Aucun ⋯ ni action Consulter/Modifier dans la liste.
- Fiche : identité carrée/titre/plateforme, section Sortie (date), section Intentions (tags). Menu ⋯ : Modifier et Supprimer. Modification/suppression actualise simultanément les deux catalogues ; confirmation de suppression uniquement de l'entrée sortie.

### 5.5 Arrivages

- Carte commune : visuel, titre, plateforme + support/particularité, date prévue. Aucun menu ni bouton sur la ligne hors ouverture de fiche.
- Consultation : identité, Livraison (statut/date), Édition (support/particularités), Achat (prix, date et source selon données). Menu ⋯ Modifier/Supprimer et **Réceptionner** en bas.
- Le workflow de réception utilise les données déjà saisies et respecte les règles réelles de création/association à la Collection. Ne pas simplement retirer l'arrivage sans enregistrer la possession quand le métier l'exige. Suppression et réception ne sont pas la même action.

### 5.6 Pokédex

- Même shell (navigation, logo, ajout universel, palette). Pas d'interface secondaire avec son propre header, logo ou thème.
- Liste « Mes Pokédex » : cartes de suivis nommés, catalogue et progression ; carte cliquable. Création via Ajouter. Plusieurs suivis d'un même catalogue ont des progressions indépendantes.
- Fiche : panneau gauche de même largeur avec retour, menu, identité, compteur obtenu/total, légende et progression par génération. Boîtes dans la zone principale (deux ou plus selon largeur, une sur mobile), grille de six colonnes de cases carrées lisibles.
- États à obtenir (gris), à ranger (jaune), rangé (vert). Fonds illustrés par la maquette : gris `#303030`, jaune pâle `#F6DFA0`, vert pâle `#B4DEC5`, texte contrasté. Ces couleurs sont propres au module, pas des surfaces générales. Compteurs/barres synchronisés. Actions par boîte et transition de statut autorisées comme commandes intrinsèques.
- Préserver tous les catalogues, variantes, suivi shiny, données, images et règles de progression déjà disponibles. La maquette illustre uniquement le catalogue national et des visuels partiellement intégrés : **ne jamais substituer cet exemple au catalogue complet ni réduire les fonctionnalités**.

## 6. Formulaires — création et modification

Priorité de cohérence. Un cadre de dialogue et les mêmes familles de champs pour tous les formulaires, sans supprimer les variantes métier.

### 6.1 Structure commune

1. Titre d'action clair (Ajouter / Modifier / Commencer / Terminer / Réceptionner) et fermeture explicite.
2. Type de contenu si applicable : sélecteurs visuels **Jeu / DLC / Mise à niveau** en Collection ; Jeu / DLC dans le Journal (respecter le domaine existant concernant les mises à niveau).
3. Identité : **plateforme en premier, nom du jeu en dessous**, dans toutes les créations et modifications autorisant l'identité. Saisie/recherche avec possibilité de sélectionner un jeu existant lorsque le métier autorise une association. Si parent déjà connu, afficher clairement l'identité liée, sans demander une association redondante.
4. Informations propres à l'objet, sections courtes, titres externes, cartes de champs, ordre identique en ajout/modification lorsque possible.
5. Pied fixe distinct du corps : Annuler + Ajouter/Enregistrer/Continuer/Terminer/Réceptionner. Validation explicite, erreurs de champ, protection des données non enregistrées suivant conventions du projet. Pas d'enregistrement implicite lors d'un changement de sélecteur.

Un contexte déjà lié peut être présenté en carte non modifiable dans un formulaire d'exemplaire/expérience. Si changement de plateforme/jeu autorisé, réutiliser les champs et le même ordre.

### 6.2 Règles des composants

- Choix courts et fréquents : tuiles avec pictogramme, libellé, contour/coche de sélection et couleur sémantique discrète. Radio exclusif, checkbox indépendant, accessibles au clavier.
- Combobox pour listes longues (plateformes, parent, source ou catalogue), pas tous les choix simples. Plateforme avec icône si disponible.
- Label au-dessus, fond `surface` dans carte `surface-raised`, bordure, focus cyan. Au moins 44 px pour champs et choix tactiles ; texte 14 px. Deux champs côte à côte si place suffisante (prix/date), une colonne sinon. Pas d'autofocus textuel forcé en mobile.
- Champs conditionnels masqués **et désactivés** lorsqu'inapplicables. Un champ masqué ne transmet pas une valeur incompatible. Préserver les brouillons quand l'utilisateur revient au mode précédent lorsque approprié (physique/numérique, individuel/bundle).
- Collector et Édition japonaise : particularités physiques seulement ; aucune trace envoyée, affichée ou comptabilisée pour une édition numérique ou un contenu non compatible.
- Dates jour/mois/année : conserver la précision à la modification, dans l'historique et dans les calculs annuels. Ne jamais inventer un jour pour enregistrer/afficher une date partielle.

### 6.3 Sections spécifiques

| Domaine | Sections après identité | Points à préserver |
|---|---|---|
| Collection (jeu/exemplaire) | Édition → Illustrations → Achat | Support, particularités, nom d'édition facultatif, jaquette/bannière selon contexte, prix/source/date/bundle. |
| Collection (DLC/mise à niveau) | Jeu associé si applicable → Support/origine → Illustrations/achat | Support numérique si imposé, rattachement explicite, origine/destination, restrictions métier. |
| Journal | Support/accès → Progression → Évaluation et commentaire → Informations complémentaires | À faire, En cours, Fini, 100 %, Succès ; ressenti/date/évaluation selon progression et règles existantes. Ne pas effacer silencieusement une évaluation déjà enregistrée. |
| Catalogue des sorties | Sortie → Intentions | Date connue ou facultative ; tags indépendants. |
| Arrivages | Édition → Achat → Livraison | Support, particularités, achat et livraison ; préremplir à réceptionner. |
| Pokédex | Nom du suivi → Catalogue | Sélecteur visuel recherchable selon toutes les possibilités actuelles. |

**Achat et bundle :** mêmes blocs prix en euros, date, source ; individuel ou bundle. Proposer la liste des bundles et création contextualisée, reprendre le prix/date saisis pour préremplir, conserver les brouillons. Compter l'achat partagé une seule fois dans les totaux appropriés. Ne pas créer un achat individuel pour chaque contenu du bundle.

## 7. Intégration dans le dépôt

### 7.1 Consignes impératives pour Codex

- Avant de développer : lire `AGENTS.md` et identifier styles globaux, composants, écrans, dialogues et sources d'état réels. Établir la correspondance avec Essentiel. Identifier les éventuels écarts métier, sans supposer que la maquette les résout.
- Centraliser les fondations ; rationaliser les déclarations contradictoires. Factoriser shell, panneaux, carte de liste, galerie, fiche lecture, dialogue formulaire, champs, choix visuels, tags, icônes, menus, états vides. Un composant partagé pour le catalogue des sorties ; un cadre formulaire partagé ; un ensemble unique de jetons.
- Réutiliser données et règles réelles. Toute modification se répercute sur les vues lisant la même source ; aucune duplication désynchronisée. Maintenir imports/exports, sauvegardes, règles de confidentialité et authentification.
- Employer les vraies images du catalogue/collection avec fallback. Pas de jaquettes inventées par IA.
- Éviter les styles locaux et overrides de spécificité pour masquer un problème de jeton ou de hiérarchie.
- Ne pas déployer le HTML de maquette à la place du site, ni recopier ses données fictives, dates d'exemple, limites de catalogues ou logique de mock.
- Ne pas supprimer de fonctionnalités, réinventer de règle métier, modifier arbitrairement le modèle de données ou conduire une migration irréversible sans validation spécifique.
- Ne pas réintroduire de boutons + locaux, menus redondants, onglets imbriqués non validés ou actions d'édition directe depuis les listes.

### 7.2 Séquence d'intégration recommandée

Organisation proposée, à adapter à la structure constatée :

| Lot | Périmètre | Contrôle obligatoire |
|---|---|---|
| 1 — Socle | Jetons, logo, police, composants, icônes, shell et responsive | Navigation stable, surfaces et inventaire des usages non migrés. |
| 2 — Consultation | Accueil, Collection, Journal, catalogue partagé, arrivages, Pokédex | Cartes, panneaux, lecture → menu → retour ; liens et états cohérents. |
| 3 — Formulaires | Ajout universel, cadre commun, choix visuels et champs conditionnels | Création/modification avec valeurs réelles, validation, annulation et brouillons. |
| 4 — Régression | Synchronisation, toutes les variantes et tests | Matrice complète, captures, comparaison avec prototype et rapport des écarts. |

Découper en PR cohérentes selon le dépôt ; idéalement une preview de synthèse permettant de voir les quatre onglets. Si plusieurs PR, éviter les états incohérents en production, par une branche d'intégration ou une méthode équivalente. Ce n'est pas une obligation de quatre PR séparées.

## 8. Recette et critères d'acceptation

Exécuter les tests automatisés du dépôt et ajouter des régressions ciblées. Captures sur **données fictives isolées** ; elles ne remplacent pas les tests fonctionnels.

### 8.1 Matrice visuelle

| Largeur | À vérifier |
|---|---|
| 320 px | Aucun débordement page, navigation basse, ajout universel, filtres, fiches plein écran, titre long, commandes, boîtes Pokédex. |
| 390 px | Parcours mobile, carrousel de stats, quatre onglets directs Journal, formulaire et menus. |
| 1024 px | Largeur identique des panneaux, galerie utilisable, lecture en overlay si nécessaire. |
| 1440 × 900 | Trois zones Accueil/Journal, catalogue identique, galerie + fiche Collection, Pokédex. |
| 1920 × 1080 | Cartes et jaquettes suffisamment grandes, panneaux stables, absence de zones écrasées/énormes pictogrammes. |

Tester un écran 16/9, petit viewport mobile et grand viewport. Vérifier iPhone/Safari réel si disponible, notamment safe areas/clavier ; sinon signaler la limite du test simulé. Produit sombre uniquement, pas de recette de thème clair.

### 8.2 Scénarios

- [ ] Quatre onglets accessibles, état actif clair ; panneaux gauches de largeur identique PC, catalogue et volet droit cohérents.
- [ ] Clic sur jeu de galerie, sortie, arrivage ou expérience À jouer ouvre sa consultation. Aucun ⋯ redondant en liste ; modifier via le menu de fiche ou crayon de ligne.
- [ ] Modifier puis annuler/enregistrer ; retour conserve filtre/recherche et position. Échap/fermeture/focus préservent la fiche sous-jacente.
- [ ] Collection : jeu avec deux éditions, DLC et mise à niveau ; une carte par élément, titres externes, prix/total exacts. Filtre Tout/Physique/Numérique sans débordement ; Collector/Japonais uniquement physique. Titre long et image absente.
- [ ] Formulaires : via Ajouter, tous les types et destinations disponibles ; identité plateforme puis nom ; choix à icônes ; champs conditionnels masqués/désactivés ; aucune valeur incompatible transmise.
- [ ] Achat : saisir prix/date/source, changer de mode individuel/bundle puis revenir ; préremplissage de création bundle ; total partagé unique ; édition d'un exemplaire sans écraser les autres.
- [ ] Journal : À faire → En cours → Fini/100 %/Succès ; statut et pictogramme identiques en Collection/Journal, historique et statistiques recalculés. Expérience liée, non liée, replay selon règles réelles. Date jour/mois/année et filtre annuel.
- [ ] Catalogue : créer une sortie, aucun/une/deux intentions, éditer depuis Accueil puis Journal ; même état, même carte et couleurs ; supprimer/annuler ; ne toucher ni à la Collection ni au Journal.
- [ ] Arrivages : consulter, modifier, annuler, réceptionner dans le bon contexte, vérifier la possession créée ou rapprochée selon métier ; supprimer sans assimiler à réception.
- [ ] Pokédex : créer/renommer dans les catalogues disponibles, accéder aux boîtes, modifier une case et appliquer une action par boîte, vérifier compteurs ; suivis indépendants. Conserver les fonctionnalités non représentées dans la maquette.
- [ ] SVG bornés (complétion 20 px), cibles principales 44 px, labels accessibles, focus visible, taille lisible, contrôles au clavier.
- [ ] Chargement, erreur, vide, enregistrement et annulation ; pas de bouton inactif qui semble opérationnel ; pas d'erreur console. Tests métier et confidentialité.

### 8.3 Procédure GitHub / Firebase

1. Travailler dans `rhypp11/REGAL` sur branche dédiée et respecter les conventions du dépôt.
2. Ouvrir une PR avec la liste des composants migrés et les écarts éventuels. Joindre preuves de recette (captures des viewports, résultats de tests et parcours importants).
3. Attendre la **Firebase Preview**. Vérifier l'environnement sandbox totalement séparé de la production : données fictives, stockage isolé, aucun accès aux données personnelles ni écritures de production.
4. Fournir l'URL de preview à Rom, avec ce qui est terminé, les écarts résiduels et points non testés.
5. **Ne pas merger ni déployer en production avant son « go » explicite.** Une validation de maquette n'est pas une autorisation de merge.

---

## 9. Consigne de démarrage à copier dans Codex

> Utilise ce référentiel ReGaL — Essentiel V2 et la maquette HTML validée comme références de design. Commence par lire les consignes et le code du dépôt `rhypp11/REGAL`, puis identifie les composants et jetons à factoriser. Intègre le design system sans perdre ni réinventer les fonctionnalités métier. Les quatre onglets, les fiches de consultation et les formulaires doivent être cohérents, y compris la navigation et la synchronisation des données. Suis les critères de recette ; ouvre une branche et PR, attends la Firebase Preview sandbox (aucune donnée de production) et transmets-la à Rom pour validation. Ne merge pas avant son go. Si un écart métier, un choix important non documenté ou une contrainte technique empêche l'application du référentiel, signale-le avant de le contourner. Ne copie pas la logique ou les données du prototype.


## État de migration

Lot 1 : fondations, palette, logo vectoriel, typographie système, actions communes et largeur de panneau. Les écrans, formulaires, intentions du catalogue et fiches restent à migrer par lots. Les règles métier et les maquettes fonctionnelles historiques restent des références tant que leur remplacement n’est pas livré.


Lot 2A : catalogue unique sans filtres d’intention, tags facultatifs, cartes harmonisées Accueil/Journal et accès direct Sorties sur mobile. Les fiches Collection/Journal, les listes À jouer et autres écrans seront repris dans les prochains sous-lots de consultation.

Lot 2B : fiches Collection et Journal, cartes d’exemplaires indépendantes, DLC et mises à niveau séparés, association au niveau de l’identité et rubriques de complétion/évaluation/commentaire. Les ajouts contextuels restent dans le menu de la fiche en attendant le lot formulaires ; les listes À jouer seront traitées séparément.

Lot 2C : listes À jouer du Journal, cartes carrées indépendantes et consultation au clic ; déplacement manuel et complétion directe conservés dans le menu de fiche.


Lot 2D : arrivages et aperçu mobile partagent le rendu des cartes, dates partielles lisibles, fiche compacte avec Livraison, Édition et Achat ; réception et édition inchangées.


Lot 2E : Pokédex — ajout universel, carte de consultation sans menu redondant (sauf catalogue indisponible pour permettre sa gestion), panneau de suivi de largeur commune et boîtes harmonisées ; données et catalogues inchangés.

Lot 3A : menu Ajouter conforme à la maquette (liste ancrée, pictogrammes, libellés, précisions, chevrons), Catalogue des sorties renommé et ajout contextualisé à une fiche Collection ancrée. Les accès contextuels des fiches modales restent disponibles tant que le shell est masqué, sans doublon visible.

Lot 3B : formulaires Collection Essentiel (type de contenu / support distincts, identité plateforme puis nom, cartes de champs, Édition, Illustrations, Achat, choix individuel/bundle, fermeture et pied fixe). Les actions et rattachements réels sont réutilisés ; le cas japonais numérique existant reste compatible avec les données et le métier actuel.

Lot 3C : formulaires Journal — identité plateforme puis nom, choix visuels Jeu/DLC, support et statut, pictogrammes de complétion, sections d’évaluation et commentaire, fermeture et pied harmonisés ; règles de liaison et de dates préservées.

- Lot 3D : formulaires Sorties, Arrivages et Pokédex harmonisés (cartes de champs, ordre identité, intentions et catalogue), sans modifier les données ni les transitions métier.

Lot 4A : dialogues secondaires — confirmation neutre ou destructive selon l’action, vente (canal visuel, prix), rattachement de contenu et consultation du bundle harmonisés, sans changer les transitions ou les données.

Lot 4B : paramètres du profil, gestion des plateformes et écrans de vérification des imports Deku Deals et ventes alignés sur les composants Essentiel ; aucune modification des règles de sauvegarde, restauration, filtrage ou dédoublonnage.

Lot 4C : recherche transversale (jaquettes existantes, plateforme avant titre, provenance et support), bilan des achats et états vides harmonisés. Les sources de recherche, l’ordre des résultats et les calculs des achats restent inchangés.

Recette visuelle ciblée : captures CI du lot 4C examinées, corrections de l’alignement de la fermeture des formulaires Collection, du pied de vente sur mobile et des noms longs de plateformes. Aucun changement métier.


### Essentiel V2.1 — saisies progressives

- Collection : achat individuel par défaut ; le contrôle « Achat en bundle » remplace les deux tuiles, uniquement lorsque ce mode est disponible. Les champs usuels précèdent le contrôle ; le choix et la création du bundle restent inchangés. Les illustrations se replient après Achat, avec un résumé.
- Journal : la complétion privilégie résultat, date et ressenti. Les évaluations détaillées, les informations complémentaires et le commentaire se déplient sur demande, avec indication des valeurs renseignées ; l’édition dédiée du commentaire reste ouverte. Les champs ne sont ni supprimés ni désactivés lorsqu’une rubrique est repliée.

- Confort grand écran : jaquettes Collection d’au moins 200 px à partir de 1280 px, avec une largeur cible croissante jusqu’à 260 px. Dans le résumé Journal mobile, une carte En cours par ligne, titre limité à deux lignes.

- Navigation : pas de titre de page redondant sur les onglets principaux (Accueil, Collection, Journal, Ventes, liste des Pokédex) ; conserver les intitulés des sous-vues, des fiches et les commandes utiles. En Collection, aucune ligne réservée aux statistiques repliées ; les filtres Nature et Possessions sont disposés par paires lorsque la largeur le permet, sans réduire les cibles de 44 px.
