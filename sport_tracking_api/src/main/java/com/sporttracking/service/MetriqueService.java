package com.sporttracking.service;

import java.sql.SQLException;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.sporttracking.model.MetriqueDto;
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

    public Optional<MetriqueDto> findById(int id) throws SQLException {
        return repository.findById(id);
    }

    public List<MetriqueDto> findAll() throws SQLException {
        return repository.findAll();
    }

    public boolean update(int id, MetriqueDto metrique) throws SQLException {
        return repository.update(id, Objects.requireNonNull(metrique, "metrique"));
    }
}
