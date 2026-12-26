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
        String appData = System.getenv("APPDATA");
        if (appData == null || appData.isBlank()) {
            throw new IllegalStateException("La variable d'environnement APPDATA est introuvable.");
        }

        Path databasePath = Paths.get(appData, "sport_tracking.db");
        Files.createDirectories(databasePath.getParent());

        SQLiteDataSource dataSource = new SQLiteDataSource();
        dataSource.setUrl("jdbc:sqlite:" + databasePath.toAbsolutePath());

        try (Connection connection = dataSource.getConnection()) {
            new SportTrackingRepository(connection).checkDatabase();
        }

        return dataSource;
    }
}
