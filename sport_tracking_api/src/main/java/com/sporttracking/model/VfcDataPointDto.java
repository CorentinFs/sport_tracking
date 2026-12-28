package com.sporttracking.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record VfcDataPointDto(
        String date,
        Integer vfcMoyenneSemaine,
        Integer vfcMoyenne,
        @JsonProperty("vfc_status") String vfcStatus) {
}
