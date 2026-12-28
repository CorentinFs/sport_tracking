package com.sporttracking.service;

import java.sql.SQLException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.sporttracking.model.UtilisateurDto;
import com.sporttracking.repository.UtilisateurRepository;

@Service
public class UtilisateurService {

    private final UtilisateurRepository repository;

    public UtilisateurService(UtilisateurRepository repository) {
        this.repository = repository;
    }

    public UtilisateurDto create(UtilisateurDto utilisateur) throws SQLException {
        return repository.insert(Objects.requireNonNull(utilisateur, "utilisateur"));
    }

    public Optional<UtilisateurDto> findById(int id) throws SQLException {
        return repository.findById(id);
    }

    public Optional<String> findApiKeyById(int id) throws SQLException {
        return repository.findApiKeyById(id);
    }

    public List<UtilisateurDto> findAll() throws SQLException {
        return repository.findAll();
    }

    public boolean update(int id, UtilisateurDto utilisateur) throws SQLException {
        return repository.update(id, Objects.requireNonNull(utilisateur, "utilisateur"));
    }
}
