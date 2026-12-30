package com.sporttracking.model;

import static org.junit.jupiter.api.Assertions.assertEquals;

import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class ActivitySummaryResponseTest {

    @Test
    void mapsGarminAverageHeartRateField() throws Exception {
        ActivitySummaryResponse activity = new ObjectMapper().readValue(
                "{\"activityId\":1,\"avgPower\":257,\"averageHR\":131}",
                ActivitySummaryResponse.class);

        assertEquals(131.0, activity.avgHR());
        assertEquals(257.0, activity.avgPower());
    }
}
