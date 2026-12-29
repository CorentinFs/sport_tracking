package com.sporttracking.model;

public record SeanceDto(
        Integer id,
        Integer idUtilisateur,
        String typeSport,
        String typeSeance,
        Double rendement,
        Double tZone1,
        Double tZone2,
        Double tZone3,
        Double tZone4,
        Double tZone5,
        Double tTotal,
        Double distance,
        Double puissanceMoyenne,
        Double fcMoyenne,
        String date,
        String commentaire,
        String activityId) {
}
