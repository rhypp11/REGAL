# ReGaL V4 — expérimentation IGDB
PR expérimentale V4, sans accès à Firebase Auth/Firestore ou collection réelle. Le moteur de recherche Nintendo reste inchangé.

## Intégration de démonstration
Le formulaire Collection existant reste le seul formulaire. Ordre commun PC/mobile : type, identité (plateforme puis nom), rattachement si applicable, édition et achat, illustrations repliées. IGDB : bouton de recherche disponible uniquement dans la sandbox, moteur et catalogue fictif existants, visuels issus de preview-assets. Préremplissage sans écraser les visuels manuels, date de sortie distincte de l'achat et sauvegardée uniquement dans le stockage local sandbox. Aucune donnée IGDB réelle n'est publiée, aucun secret n'est envoyé dans le navigateur. Les recherches Nintendo restent inchangées. Le test réel à huit titres a réussi (8 correspondances, 8 jaquettes, 8 artworks, 6 dates Europe/Monde) mais n'est pas une API accessible directement depuis le navigateur.

## Validation
- Page statique sandbox : /experiments/igdb/ (fixtures intégralement fictives). Elle ne charge aucune API ni script Firebase.
- `node --test tests/igdb-poc.test.cjs` : rapprochement par plateforme, titres alternatifs, DLC/remakes, dates partielles, patch non destructif.
- `node scripts/igdb-poc.cjs` : huit titres publics (DS, Switch, Switch 2, PS5, PC, SNES, GBA et DLC). Seulement des compteurs de correspondances et de métadonnées dans la sortie. Sans identifiants, le test réseau est explicitement ignoré.
- Les correspondances exactes sont évaluées strictement : un résultat ambigu ou un alias de plateforme non identifié peut produire un non-match. Ce n'est pas une mesure exhaustive du catalogue.
- Une jaquette verticale peut servir de solution de repli dans un cadre carré en contain, mais n'est pas une image native carrée ; les artworks ne garantissent pas le 16:9.

## Configuration gratuite
1. Activer la double authentification Twitch. Créer une application confidentielle « ReGaL » sur https://dev.twitch.tv/console/apps avec URL de redirection http://localhost.
2. Générer le secret client. Dans GitHub : Settings > Secrets and variables > Actions > New repository secret. Ajouter IGDB_CLIENT_ID et IGDB_CLIENT_SECRET. Ne jamais les partager dans le chat, le code, un fichier public ou une URL.
3. Relancer le workflow IGDB proof of concept de cette PR via Re-run all jobs après avoir ajouté les secrets (ou nouveau commit sur cette branche). Le workflow_dispatch ne devient accessible qu'une fois le workflow présent sur main.
4. Aucun déploiement de données IGDB réelles, aucun changement de facturation, aucun service serveur. Utiliser uniquement les runners standard dans les quotas gratuits existants ; aucune exécution planifiée.

## Conditions
https://api-docs.igdb.com/ (FAQ cache et usage non commercial) ; https://legal.twitch.com/legal/developer-agreement (conditions de stockage et redistribution) ; https://www.igdb.com/partners (mise en garde sur la distribution de dataset, dumps réservés aux partenaires).
L'API est annoncée gratuite pour les usages non commerciaux ; le cache dans une application est encouragé dans la FAQ. Cela ne garantit pas la redistribution d'un index téléchargeable dans le dépôt public ou Firebase Hosting public. Ne publier aucun résultat brut ni image IGDB réelle dans la POC. Avant la V4, confirmer les conditions applicables au cache personnel et à toute redistribution ; envisager un index réduit et privé importé localement, pas un dump complet. Conserver les références externes et la provenance, mettre à jour/supprimer les données obsolètes. Ne pas exposer les dates d'achat, comptes ou autres données personnelles au fournisseur.

## Suite (après validation)
Mesurer la couverture réelle, définir une stratégie privée de stockage, réutiliser les champs image/squareImage/releaseDate, adapter la normalisation et les exports, puis seulement intégrer au moteur commun. La simulation autonome n'écrit nulle part ; le formulaire de démo sauvegarde uniquement en sandbox et ne remplace jamais la collection réelle.

## Itération : échantillon réel privé dans la preview
- Le dépôt est public. Pas de JSON IGDB en clair, d'artefact brut ou de token dans le client. Le workflow de preview, uniquement sur la branche expérimentale, interroge 28 titres publics prédéfinis et publie le résultat **chiffré** (AES-256-GCM, clé PBKDF2-SHA-256 600 000 itérations, sel et nonce aléatoires). Les résultats de recherche ne quittent pas le navigateur ; l'échantillon déchiffré reste en mémoire de l'onglet. Les images sont des références CDN IGDB, chargées au moment de la recherche. Les valeurs d'achat et visuels manuels ne sont pas envoyés à IGDB et restent inchangés.
- Créer un secret Actions `IGDB_PREVIEW_PASSPHRASE` (phrase unique et aléatoire, 20 caractères minimum) en plus des deux secrets IGDB existants. La phrase n'est ni stockée ni transmise par la preview, elle déchiffre localement le fichier ; utiliser la même phrase dans « Déverrouiller le catalogue IGDB réel ». Une phrase incorrecte, un fichier absent ou expiré laisse la saisie manuelle et le catalogue fictif disponibles.
- Le déploiement expire après 7 jours ; l'échantillon est régénéré à chaque déploiement et n'est pas un dump exhaustif ou une recherche directe. Aucun stockage du fichier clair ni publication de données brutes ; la sandbox peut conserver les champs de jeu sélectionnés localement comme dans le test précédent. La phrase secrète ne doit jamais être partagée, et doit être suffisamment forte pour résister aux tentatives de déchiffrement hors ligne. Cette solution est temporaire, pour la recette utilisateur ; pas de déploiement réel ni d'engagement quant au stockage permanent.
- Test de chiffrement/déchiffrement, rejet d'une phrase incorrecte, corruption, expiration, sel/nonce aléatoires ; recette navigateur avec échantillon synthétique chiffré. La CI vérifie aussi que le fichier déployé est identique au fichier chiffré local lorsqu'il a été généré. Les secrets absents laissent la preview fictive opérationnelle. La couverture globale et la stratégie de recherche en direct restent à décider.
