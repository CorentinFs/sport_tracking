Documentation API Garmin : https://developer.garmin.com/gc-developer-program/personal/swagger-docs/

Créer une clé API ici : https://connect.garmin.com/app/settings/personalApiToken
Configurer cette clé dans `sport_tracking_api/src/main/resources/application.properties` (`garmin.api.api-key`).

Endpoints de synchronisation Garmin :
   - `POST /garmin/daily?date=YYYY-MM-DD&idUtilisateur=1` récupère les métriques quotidiennes et les enregistre. `date` est facultative (aujourd'hui par défaut) et `idUtilisateur` est facultatif.
   - `POST /garmin/activities?limit=20&idUtilisateur=1` récupère les activités et enregistre chaque séance. `limit` vaut 20 par défaut et `idUtilisateur` est facultatif.
   - 'POST /garmin/steps' récupère le nombre de pas quotidien

Stack technique: 
- Angular pour l’interface, compilé en fichiers statiques.
- Electron 45 (Node V24.24.0) pour héberger l’interface et gérer la fenêtre, l’installation et le cycle de vie de l’application.
- Java lancé comme processus local par Electron au démarrage. Il expose une petite API HTTP accessible uniquement sur le PC.
- SQLite, lue et écrite par Java, pour les données locales.  Stockez la base dans %LOCALAPPDATA%, jamais dans le dossier d’installation.

Démarrage local/dev : 
   - npm start
   - npm run electron
   - mvnw spring-boot:run


TODO : 
   - Vélo : prévoir un champ (sur la page d'accueil ?) pour pouvoir saisir la puissance
   - Rajouter la date d'ajout du token, pour avoir un suivi de sa validité. Afficher la date d'expiration dans la vue du profil.
   - Prévoir une vue de modification de profil pour pouvoir MAJ le token Garmin
   - Récuperer le champs VO2 
      - /metrics-service/metrics/maxmet/daily/2026-12-26/2026-12-27
   - Chercher le temps de repos conseillé après une activité
   - Pour le nombre de pas : voir pour faire un appel séparé : on ne veut pas le faire le matin meme 
   - Front : si on a déjà refresh les données users dans la journée, on ne peut pas refaire l'appel

Page accueil :
   - Metriques (nuit, voir autres) + calendrier mois (seances, type, commentaire, charge individuelle, semaine, / sport etc)
      + repos conseillé après activité ???

Graphiques : 
   - Rendement (CAP et Velo) (typer chaque séance, Z2, cotes, sprint, etc et afficher le rendement en fonction du type de seance)
   + VFC / Puls minimum de la nuit
   - VO2 Année (mois par mois)
   - Charge de travail par mois (cumulé par semaine)
   - Volume année sur année, mois par mois, par discipline (cap : km, natation km, velo en heure)
   - Repartition foncier / intensité, Z2 et le reste (un par sport) (faire zones différentes CAP / vélo)

   Au clic sur les graphiques, ramener sur le jour en lien et/ou afficher le commentaire du jour demandé
   Au clic sur un graphique, ouverture d'une popup pour le détail du graphique

