package com.sporttracking.service;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.sporttracking.config.GarminApiProperties;
import com.sporttracking.model.ActivitySummaryResponse;
import com.sporttracking.model.DailyHeartRateResponse;
import com.sporttracking.model.DailySleepResponse;
import com.sporttracking.model.DailyUserSummaryResponse;
import com.sporttracking.model.HrvDailyResponse;
import com.sporttracking.model.HrvResponse;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class GarminApiService {

    private static final Logger LOGGER = LoggerFactory.getLogger(GarminApiService.class);
    private static final String TOKEN_PATH =
            "/personalapitoken-service/personal-api/personal-api-key/token";
    private static final int ACTIVITY_PAGE_SIZE = 100;

    private final RestClient restClient;
    private final UtilisateurService utilisateurService;
    private final ObjectMapper objectMapper;
    private final Map<Integer, CachedBearerToken> cachedBearerTokens = new HashMap<>();

    private final String baseUrl;

    public GarminApiService(
            RestClient.Builder restClientBuilder,
            GarminApiProperties properties,
            ObjectMapper objectMapper,
            UtilisateurService utilisateurService) {
        this.baseUrl = properties.getBaseUrl();
        this.restClient = restClientBuilder.baseUrl(this.baseUrl).build();
        this.objectMapper = objectMapper;
        this.utilisateurService = utilisateurService;
    }

    public synchronized String getBearerToken(int userId) throws SQLException {
        String apiKey = utilisateurService.findApiKeyById(userId)
                .filter(key -> !key.isBlank())
                .orElseThrow(() -> new IllegalStateException(
                        "Aucune clé API Garmin n'est configurée pour le profil " + userId + "."));
        CachedBearerToken cachedToken = cachedBearerTokens.get(userId);
        if (cachedToken != null && cachedToken.apiKey().equals(apiKey)) {
            return cachedToken.token();
        }

        final String response;
        try {
            response = restClient.post()
                    .uri(TOKEN_PATH)
                    .header(HttpHeaders.ACCEPT, "*/*")
                    .header(HttpHeaders.AUTHORIZATION, "ApiKey " + apiKey)
                    .retrieve()
                    .body(String.class);
        } catch (RestClientResponseException exception) {
            logGarminHttpError(TOKEN_PATH, exception);
            throw exception;
        }

        String token = extractToken(response);
        cachedBearerTokens.put(userId, new CachedBearerToken(apiKey, token));
        return token;
    }

    public HrvResponse getHrv(int userId, LocalDate date) throws SQLException {
        Objects.requireNonNull(date, "date");
        try {
            return get(userId, "/hrv-service/hrv/{date}", HrvResponse.class, date);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() != 404) {
                throw exception;
            }
            LOGGER.debug("Garmin returned no HRV data for {}.", date);
            return null;
        }
    }

    public HrvDailyResponse getHrvDaily(int userId, LocalDate fromDate, LocalDate toDate)
            throws SQLException {
        Objects.requireNonNull(fromDate, "fromDate");
        Objects.requireNonNull(toDate, "toDate");
        if (fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException("fromDate doit être antérieure ou égale à toDate.");
        }
        try {
            return get(
                    userId,
                    "/hrv-service/hrv/daily/{fromDate}/{toDate}",
                    HrvDailyResponse.class,
                    fromDate,
                    toDate);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() != 404) {
                throw exception;
            }
            LOGGER.debug("Garmin returned no HRV data from {} to {}.", fromDate, toDate);
            return null;
        }
    }

    public DailySleepResponse getDailySleep(int userId, LocalDate date) throws SQLException {
        Objects.requireNonNull(date, "date");
        return get(
                userId,
                "/sleep-service/sleep/dailySleep?date={date}",
                DailySleepResponse.class,
                date);
    }

    public DailyHeartRateResponse getDailyHeartRate(int userId, LocalDate date) throws SQLException {
        Objects.requireNonNull(date, "date");
        try {
            return get(
                    userId,
                    "/wellness-service/wellness/dailyHeartRate?date={date}",
                    DailyHeartRateResponse.class,
                    date);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() != 404) {
                throw exception;
            }
            LOGGER.debug("Garmin returned no heart-rate data for {}.", date);
            return null;
        }
    }

    public DailyUserSummaryResponse getDailyUserSummary(int userId, LocalDate calendarDate)
            throws SQLException {
        Objects.requireNonNull(calendarDate, "calendarDate");
        return get(
                userId,
                "/activitylist-service/usersummary-service/usersummary/daily?calendarDate={calendarDate}",
                DailyUserSummaryResponse.class,
                calendarDate);
    }

    public List<ActivitySummaryResponse> getActivities(int userId, int limit) throws SQLException {
        return get(
                userId,
                "/activitylist-service/activities/search/activities?limit={limit}",
                new ParameterizedTypeReference<List<ActivitySummaryResponse>>() {},
                limit);
    }

    public List<ActivitySummaryResponse> getActivities(
            int userId, LocalDate dateDebut, LocalDate dateFin) throws SQLException {
        Objects.requireNonNull(dateDebut, "dateDebut");
        Objects.requireNonNull(dateFin, "dateFin");
        if (dateDebut.isAfter(dateFin)) {
            throw new IllegalArgumentException("dateDebut doit être antérieure ou égale à dateFin.");
        }

        List<ActivitySummaryResponse> activities = new ArrayList<>();
        int start = 0;
        while (true) {
            List<ActivitySummaryResponse> page = get(
                    userId,
                    "/activitylist-service/activities/search/activities"
                            + "?start={start}&limit={limit}&startDate={dateDebut}&endDate={dateFin}",
                    new ParameterizedTypeReference<List<ActivitySummaryResponse>>() {},
                    start,
                    ACTIVITY_PAGE_SIZE,
                    dateDebut,
                    dateFin);
            if (page == null) {
                throw new IllegalStateException("Garmin n'a pas renvoyé la liste des activités.");
            }
            activities.addAll(page);
            if (page.size() < ACTIVITY_PAGE_SIZE) {
                return activities;
            }
            start += page.size();
        }
    }

    private <T> T get(int userId, String path, Class<T> responseType, Object... uriVariables)
            throws SQLException {
        String token = getBearerToken(userId);
        try {
            return restClient.get()
                    .uri(path, uriVariables)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .retrieve()
                    .body(responseType);
        } catch (RestClientResponseException exception) {
            logGarminHttpError(path, exception);
            throw exception;
        }
    }

    private <T> T get(
            int userId,
            String path,
            ParameterizedTypeReference<T> responseType,
            Object... uriVariables) throws SQLException {
        String token = getBearerToken(userId);
        try {
            return restClient.get()
                    .uri(path, uriVariables)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                    .retrieve()
                    .body(responseType);
        } catch (RestClientResponseException exception) {
            logGarminHttpError(path, exception);
            throw exception;
        }
    }

    private void logGarminHttpError(String path, RestClientResponseException exception) {
        LOGGER.warn(
                "Garmin API request to {} failed with HTTP {}.",
                path,
                exception.getStatusCode().value());
    }

    private String extractToken(String response) {
        if (response == null || response.isBlank()) {
            throw new IllegalStateException("L'API Garmin a renvoyé un token vide.");
        }

        String token = response.trim();
        if (token.startsWith("{") || token.startsWith("\"")) {
            final JsonNode body;
            try {
                body = objectMapper.readTree(token);
            } catch (JacksonException exception) {
                throw new IllegalStateException("La réponse de token Garmin n'est pas un JSON valide.", exception);
            }

            if (body.isString() && !body.asString().isBlank()) {
                return body.asString();
            }

            JsonNode tokenNode = body.hasNonNull("token") ? body.get("token") : body.get("access_token");
            if (tokenNode == null || !tokenNode.isString() || tokenNode.asString().isBlank()) {
                throw new IllegalStateException("La réponse Garmin ne contient pas de token.");
            }
            token = tokenNode.asString();
        }
        return token;
    }

    private record CachedBearerToken(String apiKey, String token) {
    }
}
