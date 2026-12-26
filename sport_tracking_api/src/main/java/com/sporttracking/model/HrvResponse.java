package com.sporttracking.model;

public record HrvResponse(HrvSummary hrvSummary) {

    public record HrvSummary(
            Integer weeklyAvg,
            Integer lastNightAvg,
            String status) {
    }
}
