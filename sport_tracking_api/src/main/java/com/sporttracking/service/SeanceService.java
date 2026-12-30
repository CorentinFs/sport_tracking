package com.sporttracking.service;

import java.sql.SQLException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.sporttracking.model.SeanceDto;
import com.sporttracking.repository.SeanceRepository;

@Service
public class SeanceService {

    private final SeanceRepository repository;

    public SeanceService(SeanceRepository repository) {
        this.repository = repository;
    }

    public SeanceDto create(SeanceDto seance) throws SQLException {
        return repository.insert(Objects.requireNonNull(seance, "seance"));
    }

    public Optional<SeanceDto> findById(int id) throws SQLException {
        return repository.findById(id);
    }

    public List<SeanceDto> findByUserAndDate(int idUtilisateur, String date) throws SQLException {
        return repository.findByUserAndDate(idUtilisateur, date);
    }

    public List<SeanceDto> findByUserAndDateRange(
            int idUtilisateur, String dateDebut, String dateFin) throws SQLException {
        return repository.findByUserAndDateRange(idUtilisateur, dateDebut, dateFin);
    }

    public boolean updateCommentaire(int id, int idUtilisateur, String commentaire) throws SQLException {
        return repository.updateCommentaire(id, idUtilisateur, commentaire);
    }

    public boolean updatePuissance(int id, int idUtilisateur, Double puissanceMoyenne) throws SQLException {
        return repository.updatePuissance(id, idUtilisateur, puissanceMoyenne);
    }

    public boolean updateFrequenceCardiaque(int id, int idUtilisateur, Double fcMoyenne) throws SQLException {
        return repository.updateFrequenceCardiaque(id, idUtilisateur, fcMoyenne);
    }

    public boolean existsByActivityId(String activityId) throws SQLException {
        return repository.existsByActivityId(Objects.requireNonNull(activityId, "activityId"));
    }

    public void updateMissingImportedMetrics(
            int idUtilisateur, String activityId, Double puissanceMoyenne, Double fcMoyenne) throws SQLException {
        repository.updateMissingImportedMetrics(
                idUtilisateur, Objects.requireNonNull(activityId, "activityId"), puissanceMoyenne, fcMoyenne);
    }

    public List<SeanceDto> findAll() throws SQLException {
        return repository.findAll();
    }

    public boolean update(int id, SeanceDto seance) throws SQLException {
        return repository.update(id, Objects.requireNonNull(seance, "seance"));
    }
}
