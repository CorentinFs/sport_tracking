package com.sporttracking.controller;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sporttracking.model.ActivitySummaryResponse;
import com.sporttracking.model.DailyHeartRateResponse;
import com.sporttracking.model.DailySleepResponse;
import com.sporttracking.model.DailyUserSummaryResponse;
import com.sporttracking.model.HrvResponse;
import com.sporttracking.model.MetriqueDto;
import com.sporttracking.model.SeanceDto;
import com.sporttracking.service.GarminApiService;
import com.sporttracking.service.MetriqueService;
import com.sporttracking.service.SeanceService;

@RestController
public class GarminController {

  private final GarminApiService garminApiService;
  private final MetriqueService metriqueService;
  private final SeanceService seanceService;

  public GarminController(
      GarminApiService garminApiService,
      MetriqueService metriqueService,
      SeanceService seanceService) {
    this.garminApiService = garminApiService;
    this.metriqueService = metriqueService;
    this.seanceService = seanceService;
  }

  @PostMapping("/garmin/daily")
  public MetriqueDto syncDailyMetrics(
      @RequestParam(name = "date", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
      @RequestParam(name = "idUtilisateur", required = false) Integer idUtilisateur) throws SQLException {
    LocalDate requestedDate = date == null ? LocalDate.now() : date;
    HrvResponse hrv = garminApiService.getHrv(requestedDate);
    DailySleepResponse sleep = garminApiService.getDailySleep(requestedDate);
    DailyHeartRateResponse heartRate = garminApiService.getDailyHeartRate(requestedDate);

    MetriqueDto metrique = new MetriqueDto(
        null,
        idUtilisateur,
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().lastNightAvg(),
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().weeklyAvg(),
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().lastNightAvg(),
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().status(),
        sleep == null || sleep.sleepScores() == null || sleep.sleepScores().overall() == null
            ? null
            : sleep.sleepScores().overall().value(),
        heartRate == null ? null : heartRate.minHeartRate(),
        heartRate == null ? null : heartRate.restingHeartRate(),
        requestedDate.toString(),
        null);

    return metriqueService.saveDailyMetrics(metrique);
  }

  @PostMapping("/garmin/steps")
  public MetriqueDto syncDailySteps(
      @RequestParam(name = "date", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
      @RequestParam(name = "idUtilisateur", required = false) Integer idUtilisateur) throws SQLException {
    LocalDate requestedDate = date == null ? LocalDate.now() : date;
    DailyUserSummaryResponse summary = garminApiService.getDailyUserSummary(requestedDate);

    return metriqueService.saveDailySteps(
        requestedDate.toString(),
        idUtilisateur,
        summary == null ? null : summary.totalSteps());
  }

  @PostMapping("/garmin/activities")
  public List<SeanceDto> syncActivities(
      @RequestParam(name = "limit", defaultValue = "1") int limit,
      @RequestParam(name = "idUtilisateur", required = false) Integer idUtilisateur) throws SQLException {
    List<ActivitySummaryResponse> activities = garminApiService.getActivities(limit);
    if (activities == null) {
      throw new IllegalStateException("Garmin n'a pas renvoyé la liste des activités.");
    }

    List<SeanceDto> seances = new ArrayList<>(activities.size());
    for (ActivitySummaryResponse activity : activities) {
      if (activity == null || activity.activityId() == null) {
        throw new IllegalStateException("Une activité Garmin ne contient pas d'identifiant.");
      }

      String activityId = activity.activityId().toString();
      if (seanceService.existsByActivityId(activityId)) {
        continue;
      }

      Double total = totalTimeInZones(activity);
      SeanceDto seance = new SeanceDto(
          null,
          idUtilisateur,
          activity.activityType() == null ? null : activity.activityType().typeKey(),
          null,
          null,
          activity.hrTimeInZone_1(),
          activity.hrTimeInZone_2(),
          activity.hrTimeInZone_3(),
          activity.hrTimeInZone_4(),
          activity.hrTimeInZone_5(),
          total,
          null,
          null,
          activityId);
      seances.add(seanceService.create(seance));
    }

    return seances;
  }

  private Double totalTimeInZones(ActivitySummaryResponse activity) {
    Double total = null;
    Double[] times = {
        activity.hrTimeInZone_1(),
        activity.hrTimeInZone_2(),
        activity.hrTimeInZone_3(),
        activity.hrTimeInZone_4(),
        activity.hrTimeInZone_5()
    };
    for (Double time : times) {
      if (time != null) {
        total = (total == null ? 0.0 : total) + time;
      }
    }
    return total;
  }

}