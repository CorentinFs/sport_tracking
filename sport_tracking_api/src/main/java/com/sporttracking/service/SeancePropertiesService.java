package com.sporttracking.service;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Properties;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.sporttracking.model.SeancePropertiesDto;

@Service
public class SeancePropertiesService {

    private final Path propertiesFile;

    public SeancePropertiesService(
            @Value("${sport-tracking.seance-properties-file:./seance.properties}") String propertiesFile) {
        this.propertiesFile = Path.of(propertiesFile);
    }

    public synchronized SeancePropertiesDto read() {
        if (!Files.exists(propertiesFile)) {
            return update(defaultProperties());
        }

        Properties properties = new Properties();
        try (var input = Files.newInputStream(propertiesFile)) {
            properties.load(input);
        } catch (IOException exception) {
            throw new UncheckedIOException("Impossible de lire le fichier de propriétés des séances.", exception);
        }

        return new SeancePropertiesDto(
                readFactor(properties, "facteur_t_zone_1"),
                readFactor(properties, "facteur_t_zone_2"),
                readFactor(properties, "facteur_t_zone_3"),
                readFactor(properties, "facteur_t_zone_4"),
                readFactor(properties, "facteur_t_zone_5"));
    }

    public synchronized SeancePropertiesDto update(SeancePropertiesDto values) {
        Properties properties = new Properties();
        properties.setProperty("facteur_t_zone_1", values.factorZone1().toString());
        properties.setProperty("facteur_t_zone_2", values.factorZone2().toString());
        properties.setProperty("facteur_t_zone_3", values.factorZone3().toString());
        properties.setProperty("facteur_t_zone_4", values.factorZone4().toString());
        properties.setProperty("facteur_t_zone_5", values.factorZone5().toString());

        Path parent = propertiesFile.toAbsolutePath().getParent();
        Path temporaryFile = null;
        try {
            Files.createDirectories(parent);
            temporaryFile = Files.createTempFile(parent, "seance-", ".properties");
            try (var output = Files.newOutputStream(temporaryFile)) {
                properties.store(output, "Facteurs multiplicatifs par zone cardiaque");
            }
            try {
                Files.move(temporaryFile, propertiesFile.toAbsolutePath(),
                        StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException exception) {
                Files.move(temporaryFile, propertiesFile.toAbsolutePath(),
                        StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException exception) {
            if (temporaryFile != null) {
                try {
                    Files.deleteIfExists(temporaryFile);
                } catch (IOException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }
            throw new UncheckedIOException("Impossible d'enregistrer les propriétés des séances.", exception);
        }

        return values;
    }

    private Double readFactor(Properties properties, String key) {
        String value = properties.getProperty(key);
        if (value == null) {
            throw new IllegalStateException("La propriété " + key + " est absente du fichier " + propertiesFile + ".");
        }
        try {
            double factor = Double.parseDouble(value);
            if (!Double.isFinite(factor) || factor < 0) {
                throw new IllegalStateException(
                        "La propriété " + key + " doit être un facteur fini positif ou nul.");
            }
            return factor;
        } catch (NumberFormatException exception) {
            throw new IllegalStateException(
                    "La propriété " + key + " ne contient pas un nombre valide.", exception);
        }
    }

    private SeancePropertiesDto defaultProperties() {
        return new SeancePropertiesDto(1.0, 1.0, 1.0, 1.0, 1.0);
    }
}
