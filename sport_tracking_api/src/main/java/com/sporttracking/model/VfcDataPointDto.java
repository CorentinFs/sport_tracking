package com.sporttracking.model;

public record VfcDataPointDto(
        String date,
        Integer vfcMoyenneSemaine,
        Integer vfcMoyenne) {
}
