package com.sporttracking.service;

import java.sql.SQLException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.sporttracking.model.FrequenceCardiaqueDataPointDto;
import com.sporttracking.model.MetriqueDto;
import com.sporttracking.model.VfcDataPointDto;
import com.sporttracking.repository.MetriqueRepository;

@Service
public class MetriqueService {

    private final MetriqueRepository repository;

    public MetriqueService(MetriqueRepository repository) {
        this.repository = repository;
    }

    public MetriqueDto create(MetriqueDto metrique) throws SQLException {
        return repository.insert(Objects.requireNonNull(metrique, "metrique"));
    }

    public Optional<MetriqueDto> saveDailyMetrics(MetriqueDto metrique) throws SQLException {
        Objects.requireNonNull(metrique, "metrique");
        Optional<MetriqueDto> existing =
                repository.findByUserAndDate(metrique.idUtilisateur(), metrique.date());
        if (existing.isEmpty()) {
            return Optional.of(repository.insert(metrique));
        }

        MetriqueDto current = existing.get();
        MetriqueDto updated = new MetriqueDto(
                current.id(),
                metrique.idUtilisateur() == null ? current.idUtilisateur() : metrique.idUtilisateur(),
                metrique.vfcMoyenne(),
                metrique.vfcMoyenneSemaine(),
                metrique.vfcStatus(),
                metrique.scoreSommeil(),
                metrique.minFrequenceCardiaque(),
                metrique.moyenneFcRepos(),
                metrique.date(),
                current.nombrePas());
        if (current.equals(updated)) {
            return Optional.empty();
        }

        updateExisting(updated);
        return Optional.of(updated);
    }

    public boolean updateDailyRecoveryMetrics(
            String date,
            Integer idUtilisateur,
            Integer vfcMoyenne,
            Integer vfcMoyenneSemaine,
            String vfcStatus,
            Integer minFrequenceCardiaque,
            Integer moyenneFcRepos) throws SQLException {
        Objects.requireNonNull(date, "date");
        if (repository.findByUserAndDate(idUtilisateur, date).isEmpty()) {
            repository.insert(new MetriqueDto(
                    null,
                    idUtilisateur,
                    vfcMoyenne,
                    vfcMoyenneSemaine,
                    vfcStatus,
                    null,
                    minFrequenceCardiaque,
                    moyenneFcRepos,
                    date,
                    null));
            return true;
        }

        return repository.updateDailyRecoveryMetrics(
                date,
                idUtilisateur,
                vfcMoyenne,
                vfcMoyenneSemaine,
                vfcStatus,
                minFrequenceCardiaque,
                moyenneFcRepos);
    }

    public MetriqueDto saveDailySteps(String date, Integer idUtilisateur, Integer nombrePas) throws SQLException {
        Optional<MetriqueDto> existing =
                repository.findByUserAndDate(idUtilisateur, Objects.requireNonNull(date, "date"));
        if (existing.isEmpty()) {
            return repository.insert(new MetriqueDto(
                    null, idUtilisateur, null, null, null, null, null, null, date, nombrePas));
        }

        MetriqueDto current = existing.get();
        MetriqueDto updated = new MetriqueDto(
                current.id(),
                idUtilisateur == null ? current.idUtilisateur() : idUtilisateur,
                current.vfcMoyenne(),
                current.vfcMoyenneSemaine(),
                current.vfcStatus(),
                current.scoreSommeil(),
                current.minFrequenceCardiaque(),
                current.moyenneFcRepos(),
                current.date(),
                nombrePas);
        updateExisting(updated);
        return updated;
    }

    public Optional<MetriqueDto> findById(int id) throws SQLException {
        return repository.findById(id);
    }

    public Optional<Integer> findSleepScore(int idUtilisateur, String date) throws SQLException {
        return repository.findSleepScore(idUtilisateur, date);
    }

    public List<MetriqueDto> findAll() throws SQLException {
        return repository.findAll();
    }

    public List<VfcDataPointDto> findVfcHistory(
            int idUtilisateur, String dateDebut, String dateFin) throws SQLException {
        return repository.findVfcHistory(idUtilisateur, dateDebut, dateFin);
    }

    public List<FrequenceCardiaqueDataPointDto> findFrequenceCardiaqueHistory(
            int idUtilisateur, String dateDebut, String dateFin) throws SQLException {
        return repository.findFrequenceCardiaqueHistory(idUtilisateur, dateDebut, dateFin);
    }

    public boolean update(int id, MetriqueDto metrique) throws SQLException {
        return repository.update(id, Objects.requireNonNull(metrique, "metrique"));
    }

    private void updateExisting(MetriqueDto metrique) throws SQLException {
        if (!repository.update(metrique.id(), metrique)) {
            throw new IllegalStateException("La métrique quotidienne n'existe plus.");
        }
    }
}
