package com.sporttracking.model;

import java.util.List;

public record HrvDailyResponse(List<HrvDailySummary> hrvSummaries, Long userProfilePk) {

    public record HrvDailySummary(
            String calendarDate,
            Integer weeklyAvg,
            Integer lastNightAvg,
            String status) {
    }
}
