package com.sporttracking.model;

import com.fasterxml.jackson.annotation.JsonAlias;

public record ActivitySummaryResponse(
        Long activityId,
        ActivityType activityType,
        Double duration,
        Double distance,
        Double avgPower,
        @JsonAlias("averageHR")
        Double avgHR,
        Double hrTimeInZone_1,
        Double hrTimeInZone_2,
        Double hrTimeInZone_3,
        Double hrTimeInZone_4,
        Double hrTimeInZone_5,
        String startTimeLocal) {

    public record ActivityType(String typeKey) {
    }
}
