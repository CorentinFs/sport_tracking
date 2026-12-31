Documentation API Garmin : https://developer.garmin.com/gc-developer-program/personal/swagger-docs/

Créer une clé API ici : https://connect.garmin.com/app/settings/personalApiToken
Configurer cette clé dans `sport_tracking_api/src/main/resources/application.properties` (`garmin.api.api-key`).

Endpoints de synchronisation Garmin :
   - `POST /garmin/daily?date=YYYY-MM-DD&idUtilisateur=1` récupère les métriques quotidiennes et les enregistre. `date` est facultative (aujourd'hui par défaut) et `idUtilisateur` est facultatif.
   - `POST /garmin/nights?dateDebut=YYYY-MM-DD&dateFin=YYYY-MM-DD&idUtilisateur=1` récupère la VFC et la fréquence cardiaque de chaque nuit et met à jour les lignes de métriques existantes, sans en créer.
   - `POST /garmin/activities?limit=20&idUtilisateur=1` récupère les activités et enregistre chaque séance. `limit` vaut 20 par défaut et `idUtilisateur` est facultatif.
   - 'POST /garmin/steps' récupère le nombre de pas quotidien

Stack technique: 
- Angular pour l’interface, compilé en fichiers statiques.
- Electron 45 (Node V24.24.0) pour héberger l’interface et gérer la fenêtre, l’installation et le cycle de vie de l’application.
- Java lancé comme processus local par Electron au démarrage. Il expose une petite API HTTP accessible uniquement sur le PC.
- Electron attend que l’API locale réponde avant d’afficher l’interface ; si le démarrage échoue, un message indique la cause.
- SQLite, lue et écrite par Java, pour les données locales. La base est stockée dans `%LOCALAPPDATA%\sport_tracking.db`, jamais dans le dossier d’installation. Au premier démarrage après cette mise à jour, une base existante dans `%APPDATA%` est copiée automatiquement si aucune base locale n’existe.

Démarrage local/dev : 
   - npm start
   - npm run electron

Packaging : 
   APP : 
      npm run package (reconstruit l'API Java et l'interface avant le packaging)
         -> résultat dans app/dist
      Fermer l’application avant de relancer l’installeur ; le processus Java est arrêté avant la fermeture complète pour libérer les fichiers.

Mises à jour de l’application :
   - Dans Paramètres > Mises à jour, rechercher une version, la télécharger, puis choisir « Installer et redémarrer ».
   - Electron télécharge l’installeur NSIS depuis les releases GitHub et arrête le processus Java avant l’installation.
   - La base SQLite reste dans `%LOCALAPPDATA%\sport_tracking.db` et n’est pas remplacée par la mise à jour.
   - Pour publier une version, incrémenter `version` dans sport_tracking_app/package.json et package-lock.json, puis lancer `npm run release` depuis sport_tracking_app.
   - Définir `GH_TOKEN` dans l’environnement avant la publication ; ne jamais intégrer ce jeton à l’application ni au dépôt. La release doit être publiée et accessible aux utilisateurs (dépôt public, ou fournisseur privé adapté).
   - `npm run package` construit un installeur sans le publier. La première version configurée est 0.1.0 afin de permettre la mise à jour des installations 0.0.0 existantes.
   - L’installeur et les métadonnées de mise à jour sont produits par electron-builder. Tester chaque release sur une installation précédente avant de la distribuer.

Set-Location "C:\Users\fossa\Documents\Projets\sport_tracking\sport_tracking_app"

$secureToken = Read-Host "Collez votre jeton GitHub" -AsSecureString
$env:GH_TOKEN = (New-Object System.Net.NetworkCredential("", $secureToken)).Password

npm run release

Remove-Item Env:\GH_TOKEN
Remove-Variable secureToken



TODO :
   + Graphique de charge : afficher les charges par semaine, comme sur la page d'accueil
   + Prévoir fonction de recup : 
      - VFC moyenne 7j+ VFC nuit
      - cardio (moyenne recup) nuit
   + Brancher le graphique sur les données + comparer avec ceux du excel pour les données
      - Premier graph : VFC moyenne + VFC nuit => mettre les données sur la meme ordonnée
      - Second graph : moyenne repos nuit
   + Revoir les couleurs du graphique zone d'intensité (plus facile à lire et distinguer)
   + Dans le résumé des 4 semaines, rajouter une colonne total : temps pour le vélo, distance pour cap / nat
   + Dans le résumé des 4 semaines, faire une copie des boutons pour naviguer dans les semaines
      - voir pour corriger la remontée de la vue
   - a l'ouverture ds modales graphiques, par défaut se placer le plus à droite possible
   - sur les modales de graphiques, afficher tous les points sur la largeur
   + Par défaut, on récupère 3 seances sur la synchro du jour (on ajoute que celles pas existantes)
   - Rajouter la date d'ajout du token, pour avoir un suivi de sa validité. Afficher la date d'expiration dans la vue du profil.
   - Prévoir une vue de modification de profil pour pouvoir MAJ le token Garmin
   - Récuperer le champs VO2 
      - /metrics-service/metrics/maxmet/daily/2026-12-26/2026-12-27
   - Chercher le temps de repos conseillé après une activité
   - Pour le nombre de pas : voir pour faire un appel séparé : on ne veut pas le faire le matin meme 
   - Front : si on a déjà refresh les données users dans la journée, on ne peut pas refaire l'appel
   - Modales graphiques : rajouter la possibilité de rajouter des courbes : soit d'autres modales en dessous, soit superposer les courbes dans la fenetre
   - Modales graphiques : rajouter l'option d'afficher ou non une courbe de tendance 
   - déplacer le paramétrage en bdd : lier à un utilisateur

Graphiques : 
   + (plus tard) Rendement (CAP et Velo) (typer chaque séance, Z2, cotes, sprint, etc et afficher le rendement en fonction du type de seance)
   + VFC / Puls minimum de la nuit
   - VO2 Année (mois par mois)
   - Charge de travail par mois (cumulé par semaine)
   - Volume année sur année, mois par mois, par discipline (cap : km, natation km, velo en heure)
   - Repartition foncier / intensité, Z2 et le reste (un par sport) (faire zones différentes CAP / vélo)

   Au clic sur les graphiques, ramener sur le jour en lien et/ou afficher le commentaire du jour demandé
   Au clic sur un graphique, ouverture d'une popup pour le détail du graphique

