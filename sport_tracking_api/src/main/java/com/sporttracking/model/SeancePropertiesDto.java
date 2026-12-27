package com.sporttracking.model;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SeancePropertiesDto(
        @JsonProperty("facteur_t_zone_1") Double factorZone1,
        @JsonProperty("facteur_t_zone_2") Double factorZone2,
        @JsonProperty("facteur_t_zone_3") Double factorZone3,
        @JsonProperty("facteur_t_zone_4") Double factorZone4,
        @JsonProperty("facteur_t_zone_5") Double factorZone5) {
}
