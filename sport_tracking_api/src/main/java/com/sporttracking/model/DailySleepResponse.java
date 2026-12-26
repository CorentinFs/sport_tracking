package com.sporttracking.model;

public record DailySleepResponse(SleepScores sleepScores) {

    public record SleepScores(Overall overall) {
    }

    public record Overall(Integer value) {
    }
}
