Documentation API Garmin : https://developer.garmin.com/gc-developer-program/personal/swagger-docs/

Créer une clé API ici : https://connect.garmin.com/app/settings/personalApiToken
Configurer cette clé dans `sport_tracking_api/src/main/resources/application.properties` (`garmin.api.api-key`).

Données disponibles :
   - Toutes les activités
   - VFC pour toutes les dates (vérifier le contenu)
   - Données de sommeil (vérifier le contenu)
   - vo2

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
   - Chercher le temps de repos conseillé après une activité

Page accueil :
   - Metriques (nuit, voir autres) + calendrier mois (seances, type, commentaire, charge individuelle, semaine, / sport etc)
      + repos conseillé après activité

Graphiques : 
   - Rendement (CAP et Velo) (typer chaque séance, Z2, cotes, sprint, etc et afficher le rendement en fonction du type de seance)
   - VFC / Puls minimum de la nuit
   - VO2 Année (mois par mois)
   - Charge de travail par mois
   - Volume année sur année, mois par mois, par discipline (cap : km, natation km, velo en heure)
   - Repartition foncier / intensité, Z2 et le reste (un par sport) (faire zones différentes CAP / vélo)

   Au clic sur les graphiques, ramener sur le jour en lien et/ou afficher le commentaire du jour demandé
   Au clic sur un graphique, ouverture d'une popup pour le détail du graphique

