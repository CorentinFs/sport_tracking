package com.sporttracking.controller;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.sporttracking.model.ActivitySummaryResponse;
import com.sporttracking.model.DailyHeartRateResponse;
import com.sporttracking.model.DailySleepResponse;
import com.sporttracking.model.DailyUserSummaryResponse;
import com.sporttracking.model.HrvDailyResponse;
import com.sporttracking.model.HrvResponse;
import com.sporttracking.model.MetriqueDto;
import com.sporttracking.model.SeanceDto;
import com.sporttracking.model.VfcDataPointDto;
import com.sporttracking.service.GarminApiService;
import com.sporttracking.service.MetriqueService;
import com.sporttracking.service.SeanceService;

@RestController
@CrossOrigin(origins = { "http://localhost:4200", "http://127.0.0.1:4200", "null" })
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
  public ResponseEntity<MetriqueDto> syncDailyMetrics(
      @RequestParam(name = "date", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
      @RequestParam(name = "idUtilisateur") int idUtilisateur) throws SQLException {
    LocalDate requestedDate = date == null ? LocalDate.now() : date;
    HrvResponse hrv = garminApiService.getHrv(idUtilisateur, requestedDate);
    DailySleepResponse sleep = garminApiService.getDailySleep(idUtilisateur, requestedDate);
    DailyHeartRateResponse heartRate = garminApiService.getDailyHeartRate(idUtilisateur, requestedDate);

    MetriqueDto metrique = new MetriqueDto(
        null,
        idUtilisateur,
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().lastNightAvg(),
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().weeklyAvg(),
        hrv == null || hrv.hrvSummary() == null ? null : hrv.hrvSummary().status(),
        sleep == null || sleep.sleepScores() == null || sleep.sleepScores().overall() == null
            ? null
            : sleep.sleepScores().overall().value(),
        heartRate == null ? null : heartRate.minHeartRate(),
        heartRate == null ? null : heartRate.restingHeartRate(),
        requestedDate.toString(),
        null);

    Optional<MetriqueDto> saved = metriqueService.saveDailyMetrics(metrique);
    return saved
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.status(HttpStatus.CONFLICT).build());
  }

  @GetMapping("/hrv-service/hrv/daily/{fromDate}/{toDate}")
  public List<VfcDataPointDto> getHrvDaily(
      @PathVariable("fromDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
      @PathVariable("toDate") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
      @RequestParam(name = "idUtilisateur") int idUtilisateur) throws SQLException {
    validateDateRange(fromDate, toDate);
    HrvDailyResponse response = garminApiService.getHrvDaily(idUtilisateur, fromDate, toDate);
    if (response == null || response.hrvSummaries() == null) {
      return List.of();
    }

    List<VfcDataPointDto> points = new ArrayList<>(response.hrvSummaries().size());
    for (HrvDailyResponse.HrvDailySummary summary : response.hrvSummaries()) {
      if (summary == null || summary.calendarDate() == null) {
        throw new IllegalStateException("Une donnée HRV Garmin ne contient pas de date.");
      }
      points.add(new VfcDataPointDto(
          summary.calendarDate(),
          summary.weeklyAvg(),
          summary.lastNightAvg(),
          summary.status()));
    }
    return points;
  }

  @PostMapping("/garmin/nights")
  public int syncNightMetrics(
      @RequestParam(name = "dateDebut", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDebut,
      @RequestParam(name = "dateFin", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFin,
      @RequestParam(name = "idUtilisateur") int idUtilisateur) throws SQLException {
    if (dateDebut == null || dateFin == null) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "dateDebut et dateFin doivent être renseignées.");
    }
    validateDateRange(dateDebut, dateFin);
    HrvDailyResponse hrvResponse =
        garminApiService.getHrvDaily(idUtilisateur, dateDebut, dateFin);
    return syncHeartRateAndHrv(
        idUtilisateur, dateDebut, dateFin, hrvSummariesByDate(hrvResponse));
  }

  @PostMapping("/garmin/heart-rates")
  public int syncHeartRateMetrics(
      @RequestParam(name = "dateDebut", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDebut,
      @RequestParam(name = "dateFin", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFin,
      @RequestParam(name = "idUtilisateur") int idUtilisateur) throws SQLException {
    if (dateDebut == null || dateFin == null) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "dateDebut et dateFin doivent être renseignées.");
    }
    validateDateRange(dateDebut, dateFin);
    return syncHeartRateAndHrv(idUtilisateur, dateDebut, dateFin, Map.of());
  }

  private int syncHeartRateAndHrv(
      int idUtilisateur,
      LocalDate dateDebut,
      LocalDate dateFin,
      Map<LocalDate, HrvDailyResponse.HrvDailySummary> hrvByDate) throws SQLException {
    int updatedNights = 0;
    LocalDate date = dateDebut;
    while (true) {
      DailyHeartRateResponse heartRate = garminApiService.getDailyHeartRate(idUtilisateur, date);
      HrvDailyResponse.HrvDailySummary summary = hrvByDate.get(date);
      Integer lastNightAvg = summary == null ? null : summary.lastNightAvg();
      Integer weeklyAvg = summary == null ? null : summary.weeklyAvg();
      String status = summary == null ? null : summary.status();
      Integer minHeartRate = heartRate == null ? null : heartRate.minHeartRate();
      Integer restingHeartRate = heartRate == null ? null : heartRate.restingHeartRate();

      if ((lastNightAvg != null || weeklyAvg != null || status != null
          || minHeartRate != null || restingHeartRate != null)
          && metriqueService.updateDailyRecoveryMetrics(
              date.toString(),
              idUtilisateur,
              lastNightAvg,
              weeklyAvg,
              status,
              minHeartRate,
              restingHeartRate)) {
        updatedNights++;
      }

      if (date.equals(dateFin)) {
        return updatedNights;
      }
      date = date.plusDays(1);
    }
  }

  private Map<LocalDate, HrvDailyResponse.HrvDailySummary> hrvSummariesByDate(
      HrvDailyResponse response) {
    if (response == null || response.hrvSummaries() == null) {
      return Map.of();
    }

    Map<LocalDate, HrvDailyResponse.HrvDailySummary> hrvByDate = new HashMap<>();
    for (HrvDailyResponse.HrvDailySummary summary : response.hrvSummaries()) {
      if (summary == null || summary.calendarDate() == null) {
        throw new IllegalStateException("Une donnée HRV Garmin ne contient pas de date.");
      }
      hrvByDate.put(LocalDate.parse(summary.calendarDate()), summary);
    }
    return hrvByDate;
  }

  private void validateDateRange(LocalDate fromDate, LocalDate toDate) {
    if (fromDate.isAfter(toDate)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "La date de début doit être antérieure ou égale à la date de fin.");
    }
  }

  @PostMapping("/garmin/steps")
  public MetriqueDto syncDailySteps(
      @RequestParam(name = "date", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
      @RequestParam(name = "idUtilisateur") int idUtilisateur) throws SQLException {
    LocalDate requestedDate = date == null ? LocalDate.now() : date;
    DailyUserSummaryResponse summary = garminApiService.getDailyUserSummary(idUtilisateur, requestedDate);

    return metriqueService.saveDailySteps(
        requestedDate.toString(),
        idUtilisateur,
        summary == null ? null : summary.totalSteps());
  }

  @PostMapping("/garmin/activities")
  public ResponseEntity<List<SeanceDto>> syncActivities(
      @RequestParam(name = "dateDebut", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDebut,
      @RequestParam(name = "dateFin", required = false)
      @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFin,
      @RequestParam(name = "limit", defaultValue = "1") int limit,
      @RequestParam(name = "idUtilisateur") int idUtilisateur) throws SQLException {
    if ((dateDebut == null) != (dateFin == null)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "dateDebut et dateFin doivent être renseignées ensemble.");
    }
    if (dateDebut != null && dateDebut.isAfter(dateFin)) {
      throw new ResponseStatusException(
          HttpStatus.BAD_REQUEST, "dateDebut doit être antérieure ou égale à dateFin.");
    }

    List<ActivitySummaryResponse> activities =
        dateDebut == null
            ? garminApiService.getActivities(idUtilisateur, limit)
            : garminApiService.getActivities(idUtilisateur, dateDebut, dateFin);
    if (activities == null) {
      throw new IllegalStateException("Garmin n'a pas renvoyé la liste des activités.");
    }

    List<SeanceDto> seances = new ArrayList<>(activities.size());
    for (ActivitySummaryResponse activity : activities) {
      if (activity == null || activity.activityId() == null) {
        throw new IllegalStateException("Une activité Garmin ne contient pas d'identifiant.");
      }

      if (dateDebut != null
          && (activity.startTimeLocal() == null || activity.startTimeLocal().length() < 10)) {
        throw new IllegalStateException("Une activité Garmin ne contient pas de date valide.");
      }
      LocalDate activityDate = activity.startTimeLocal() == null
          ? null
          : LocalDate.parse(activity.startTimeLocal().substring(0, 10));
      if (dateDebut != null && (activityDate.isBefore(dateDebut) || activityDate.isAfter(dateFin))) {
        continue;
      }

      String activityId = activity.activityId().toString();
      if (seanceService.existsByActivityId(activityId)) {
        seanceService.updateMissingImportedMetrics(
            idUtilisateur, activityId, averagePower(activity), activity.avgHR());
        continue;
      }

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
          activity.duration(),
          activity.distance(),
          averagePower(activity),
          activity.avgHR(),
          activityDate == null ? null : activityDate.toString(),
          null,
          activityId);
      seances.add(seanceService.create(seance));
    }

    return seances.isEmpty()
        ? ResponseEntity.status(HttpStatus.CONFLICT).build()
        : ResponseEntity.ok(seances);
  }

  private Double averagePower(ActivitySummaryResponse activity) {
    if (activity.activityType() == null) {
      return null;
    }

    String type = activity.activityType().typeKey();
    return "running".equals(type)
            || "trail_running".equals(type)
            || "treadmill_running".equals(type)
            || "cycling".equals(type)
            || "indoor_cycling".equals(type)
            || "virtual_ride".equals(type)
            || "road_biking".equals(type)
            || "mountain_biking".equals(type)
            || "gravel_cycling".equals(type)
        ? activity.avgPower()
        : null;
  }
}