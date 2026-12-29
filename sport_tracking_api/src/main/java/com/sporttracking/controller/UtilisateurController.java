package com.sporttracking.controller;

import java.sql.SQLException;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.sporttracking.model.UtilisateurDto;
import com.sporttracking.model.UtilisateurSummaryDto;
import com.sporttracking.service.UtilisateurService;

@RestController
@CrossOrigin(origins = { "http://localhost:4200", "http://127.0.0.1:4200", "null" })
public class UtilisateurController {

    private final UtilisateurService utilisateurService;

    public UtilisateurController(UtilisateurService utilisateurService) {
        this.utilisateurService = utilisateurService;
    }

    @GetMapping("/utilisateurs")
    public List<UtilisateurSummaryDto> findAll() throws SQLException {
        return utilisateurService.findAll().stream()
                .map(user -> new UtilisateurSummaryDto(user.id(), user.nom()))
                .toList();
    }

    @PostMapping("/utilisateurs")
    public ResponseEntity<UtilisateurSummaryDto> create(@RequestBody UtilisateurDto utilisateur)
            throws SQLException {
        if (utilisateur == null || utilisateur.nom() == null || utilisateur.nom().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le nom du profil est obligatoire.");
        }

        String nom = utilisateur.nom().trim();
        String cleApi = utilisateur.cleApi() == null || utilisateur.cleApi().isBlank()
                ? null
                : utilisateur.cleApi().trim();
        UtilisateurDto created = utilisateurService.create(new UtilisateurDto(null, nom, cleApi));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new UtilisateurSummaryDto(created.id(), created.nom()));
    }
}
