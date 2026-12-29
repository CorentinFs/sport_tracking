CREATE TABLE IF NOT EXISTS "utilisateur" (
	"id" INTEGER NOT NULL,
	"nom" VARCHAR,
	"cle_api" VARCHAR,
	PRIMARY KEY("id"),
	FOREIGN KEY ("id") REFERENCES "metriques"("id_utilisateur")
	ON UPDATE NO ACTION ON DELETE NO ACTION,
	FOREIGN KEY ("id") REFERENCES "seances"("id_utilisateur")
	ON UPDATE NO ACTION ON DELETE NO ACTION
);

CREATE TABLE IF NOT EXISTS "metriques" (
	"id" INTEGER NOT NULL,
	"id_utilisateur" INTEGER,
	"vfc_moyenne" INTEGER,
	"vfc_moyenne_semaine" INTEGER,
	"vfc_status" VARCHAR,
	"score_sommeil" INTEGER,
	"min_frequence_cardiaque" INTEGER,
	"moyenne_fc_repos" INTEGER,
	"date" VARCHAR,
	"nombre_pas" INTEGER,
	PRIMARY KEY("id")
);

CREATE TABLE IF NOT EXISTS "seances" (
	"id" INTEGER NOT NULL,
	"id_utilisateur" INTEGER,
	"type_sport" VARCHAR,
	"type_seance" VARCHAR,
	"rendement" REAL,
	"t_zone_1" REAL,
	"t_zone_2" REAL,
	"t_zone_3" REAL,
	"t_zone_4" REAL,
	"t_zone_5" REAL,
	"t_total" REAL,
	"distance" REAL,
	"puissance_moyenne" REAL,
	"fc_moyenne" REAL,
	"date" VARCHAR,
	"commentaire" TEXT,
	"activity_id" VARCHAR,
	PRIMARY KEY("id")
);
