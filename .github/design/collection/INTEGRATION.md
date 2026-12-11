# Intégration de la nouvelle Collection

## Comparaison avec l’existant

| Écran de référence | Base réutilisable dans ReGaL | Écart à traiter |
| --- | --- | --- |
| Galerie et filtres | Galerie carrée, visuels de jeu, icônes et couleurs de plateforme, tri, recherche, tiroir, filtres actifs | Hiérarchie de la page, capsules par combinaison, distinction entre nature de fiche et possessions |
| Fiche jeu | Fiche avec bannière adaptative, achats regroupés, liens de contenu, statuts | Composition des encarts et des lignes, progression, bilan sans doublon |
| DLC, mise à niveau et cas Switch | Rattachement existant, progression du DLC et validations de plateforme | Navigation retour, fiche dédiée, projection Switch 2 et conservation lors du détachement |
| Saisie et modification | Éditeur de collection, recherche catalogue et visuels personnalisés | Formulaire adaptatif commun, aperçu de possession, édition japonaise numérique, parcours mobile |
| Créer et consulter un bundle | Achat partagé dans le modèle actuel | Bundle mixte, source commune, écriture cohérente des contenus et fiche bundle |
| Entrée Journal | Journal et liens existants | Vérifier les liens depuis la Collection en conservant le parcours actuel du Journal |

## Découpage proposé

1. **Structure et galerie.** Mettre en place la composition de page, puis livrer les capsules et les filtres par nature et possession. Vérifier les résultats filtrés et la densité sur petit écran.
2. **Fiches et rattachements.** Comparer les fiches jeu, DLC et mise à niveau écran par écran. Vérifier le retour au contexte d’origine, les cas Switch et le détachement.
3. **Modèle et saisie.** Ajouter les informations nécessaires en préservant les identifiants, les champs historiques, les liens, les visuels et les achats existants. Vérifier les imports et le cycle lecture–édition–sauvegarde.
4. **Bundles mixtes.** Réutiliser les données d’achat partagées. Compter une fois le prix commun, conserver les autres possessions lors d’une modification ou suppression et faire valider la présentation des bilans mêlant achat individuel et bundle.

Les étapes qui changent les données doivent garder les lectures rétrocompatibles, préserver les valeurs inconnues et tester les échecs de sauvegarde avec des données fictives. Les comparaisons visuelles se font à 390 et 1 440 px, avec un contrôle supplémentaire à 320 px. Comparer les zones correspondantes, en tenant compte des illustrations et des logos réels utilisés par ReGaL.
