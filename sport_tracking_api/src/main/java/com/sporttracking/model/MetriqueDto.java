package com.sporttracking.model;

public record MetriqueDto(
        Integer id,
        Integer idUtilisateur,
        Integer vfc,
        Integer scoreSommeil,
        Integer minFrequenceCardiaque,
        String date) {
}
