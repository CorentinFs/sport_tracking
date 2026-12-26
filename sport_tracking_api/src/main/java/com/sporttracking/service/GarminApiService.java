package com.sporttracking.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.sporttracking.config.GarminApiProperties;
import com.sporttracking.model.ActivitySummaryResponse;
import com.sporttracking.model.DailyHeartRateResponse;
import com.sporttracking.model.DailySleepResponse;
import com.sporttracking.model.DailyUserSummaryResponse;
import com.sporttracking.model.HrvResponse;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class GarminApiService {

    private static final String TOKEN_PATH =
            "/personalapitoken-service/personal-api/personal-api-key/token";
    private static final String API_KEY_PLACEHOLDER = "REPLACE_WITH_YOUR_GARMIN_API_KEY";

    private final RestClient restClient;
    private final GarminApiProperties properties;
    private final ObjectMapper objectMapper;

    private String cachedBearerToken;

    public GarminApiService(
            RestClient.Builder restClientBuilder,
            GarminApiProperties properties,
            ObjectMapper objectMapper) {
        this.restClient = restClientBuilder.baseUrl(properties.getBaseUrl()).build();
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    public synchronized String getBearerToken() {
        if (cachedBearerToken != null) {
            return cachedBearerToken;
        }

        String apiKey = properties.getApiKey();
        if (apiKey == null || apiKey.isBlank() || API_KEY_PLACEHOLDER.equals(apiKey)) {
            throw new IllegalStateException("Configurez la clé API Garmin dans garmin.api.api-key.");
        }

        String response = restClient.get()
                .uri(TOKEN_PATH)
                .header("Application", "ApiKey " + apiKey)
                .retrieve()
                .body(String.class);

        cachedBearerToken = extractToken(response);
        return cachedBearerToken;
    }

    public <T> T get(String path, Class<T> responseType) {
        return get(path, responseType, new Object[0]);
    }

    public HrvResponse getHrv(LocalDate date) {
        Objects.requireNonNull(date, "date");
        return get("/hrv-service/hrv/{date}", HrvResponse.class, date);
    }

    public DailySleepResponse getDailySleep(LocalDate date) {
        Objects.requireNonNull(date, "date");
        return get(
                "/sleep-service/sleep/dailySleep?date={date}",
                DailySleepResponse.class,
                date);
    }

    public DailyHeartRateResponse getDailyHeartRate(LocalDate date) {
        Objects.requireNonNull(date, "date");
        return get(
                "/wellness-service/wellness/dailyHeartRate?date={date}",
                DailyHeartRateResponse.class,
                date);
    }

    public DailyUserSummaryResponse getDailyUserSummary(LocalDate calendarDate) {
        Objects.requireNonNull(calendarDate, "calendarDate");
        return get(
                "/activitylist-service/usersummary-service/usersummary/daily?calendarDate={calendarDate}",
                DailyUserSummaryResponse.class,
                calendarDate);
    }

    public List<ActivitySummaryResponse> getActivities(int limit) {
        return get(
                "/activitylist-service/activities/search/activities?limit={limit}",
                new ParameterizedTypeReference<List<ActivitySummaryResponse>>() {},
                limit);
    }

    private <T> T get(String path, Class<T> responseType, Object... uriVariables) {
        return restClient.get()
                .uri(path, uriVariables)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + getBearerToken())
                .retrieve()
                .body(responseType);
    }

    private <T> T get(
            String path,
            ParameterizedTypeReference<T> responseType,
            Object... uriVariables) {
        return restClient.get()
                .uri(path, uriVariables)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + getBearerToken())
                .retrieve()
                .body(responseType);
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
}
