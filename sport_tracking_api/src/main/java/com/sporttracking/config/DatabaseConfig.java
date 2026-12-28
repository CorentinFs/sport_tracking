package com.sporttracking.config;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.sql.Connection;
import java.sql.SQLException;

import javax.sql.DataSource;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.sqlite.SQLiteDataSource;

import com.sporttracking.repository.SportTrackingRepository;

@Configuration
public class DatabaseConfig {

    @Bean
    public DataSource dataSource() throws SQLException, IOException {
        String localAppData = System.getenv("LOCALAPPDATA");
        if (localAppData == null || localAppData.isBlank()) {
            throw new IllegalStateException("La variable d'environnement LOCALAPPDATA est introuvable.");
        }

        Path databasePath = Paths.get(localAppData, "sport_tracking.db").toAbsolutePath();
        Files.createDirectories(databasePath.getParent());
        migrateDatabaseFromRoamingProfile(databasePath);

        SQLiteDataSource dataSource = new SQLiteDataSource();
        dataSource.setUrl("jdbc:sqlite:" + databasePath);

        try (Connection connection = dataSource.getConnection()) {
            new SportTrackingRepository(connection).checkDatabase();
        }

        return dataSource;
    }

    private void migrateDatabaseFromRoamingProfile(Path databasePath) throws IOException {
        String appData = System.getenv("APPDATA");
        if (appData == null || appData.isBlank()) {
            return;
        }

        Path legacyDatabasePath = Paths.get(appData, "sport_tracking.db").toAbsolutePath();
        if (!legacyDatabasePath.equals(databasePath) && Files.exists(legacyDatabasePath)
                && !Files.exists(databasePath)) {
            Files.copy(legacyDatabasePath, databasePath);
        }
    }
}
