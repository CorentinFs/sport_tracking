package com.sporttracking.model;

public record MetriqueDto(
        Integer id,
        Integer idUtilisateur,
        Integer vfcMoyenne,
        Integer vfcMoyenneSemaine,
        Integer vfcMax,
        String vfcStatus,
        Integer scoreSommeil,
        Integer minFrequenceCardiaque,
        Integer moyenneFcRepos,
        String date,
        Integer nombrePas) {
}
