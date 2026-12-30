package com.sporttracking.controller;

import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.sporttracking.model.CommentaireSeanceDto;
import com.sporttracking.model.FrequenceCardiaqueDataPointDto;
import com.sporttracking.model.FrequenceCardiaqueSeanceDto;
import com.sporttracking.model.PuissanceSeanceDto;
import com.sporttracking.model.SeanceDto;
import com.sporttracking.model.VfcDataPointDto;
import com.sporttracking.service.MetriqueService;
import com.sporttracking.service.SeanceService;

@RestController
@CrossOrigin(origins = { "http://localhost:4200", "http://127.0.0.1:4200", "null" })
public class DataController {

    private final MetriqueService metriqueService;
    private final SeanceService seanceService;

    public DataController(MetriqueService metriqueService, SeanceService seanceService) {
        this.metriqueService = metriqueService;
        this.seanceService = seanceService;
    }

    @GetMapping("/data/seances")
    public List<SeanceDto> getSeances(
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestParam(name = "date")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) throws SQLException {
        return seanceService.findByUserAndDate(idUtilisateur, date.toString());
    }

    @GetMapping("/data/seances/mois")
    public List<SeanceDto> getSeancesDuMois(
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestParam(name = "dateDebut")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDebut,
            @RequestParam(name = "dateFin")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFin) throws SQLException {
        if (dateDebut.isAfter(dateFin)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "dateDebut doit être antérieure ou égale à dateFin.");
        }
        return seanceService.findByUserAndDateRange(
                idUtilisateur, dateDebut.toString(), dateFin.toString());
    }

    @PatchMapping("/data/seances/{id}/commentaire")
    public void updateCommentaire(
            @PathVariable("id") int id,
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestBody CommentaireSeanceDto request) throws SQLException {
        if (request == null || request.commentaire() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le commentaire est obligatoire.");
        }
        if (!seanceService.updateCommentaire(id, idUtilisateur, request.commentaire())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Séance introuvable pour cet utilisateur.");
        }
    }

    @PatchMapping("/data/seances/{id}/puissance")
    public void updatePuissance(
            @PathVariable("id") int id,
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestBody PuissanceSeanceDto request) throws SQLException {
        if (request == null
                || (request.puissanceMoyenne() != null
                        && (!Double.isFinite(request.puissanceMoyenne()) || request.puissanceMoyenne() < 0))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La puissance doit être positive ou nulle.");
        }
        if (!seanceService.updatePuissance(id, idUtilisateur, request.puissanceMoyenne())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Séance introuvable pour cet utilisateur.");
        }
    }

    @PatchMapping("/data/seances/{id}/frequence-cardiaque")
    public void updateFrequenceCardiaque(
            @PathVariable("id") int id,
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestBody FrequenceCardiaqueSeanceDto request) throws SQLException {
        if (request == null
                || (request.fcMoyenne() != null
                        && (!Double.isFinite(request.fcMoyenne()) || request.fcMoyenne() < 0))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fréquence cardiaque doit être positive ou nulle.");
        }
        if (!seanceService.updateFrequenceCardiaque(id, idUtilisateur, request.fcMoyenne())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Séance introuvable pour cet utilisateur.");
        }
    }

    @GetMapping("/data/score-sommeil")
    public ResponseEntity<Integer> getSleepScore(
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestParam(name = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) throws SQLException {
        LocalDate requestedDate = date == null ? LocalDate.now() : date;
        var sleepScore = metriqueService.findSleepScore(idUtilisateur, requestedDate.toString());
        return sleepScore.isPresent()
                ? ResponseEntity.ok(sleepScore.get())
                : ResponseEntity.noContent().build();
    }

    @GetMapping("/data/vfc")
    public List<VfcDataPointDto> getVfcHistory(
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestParam(name = "dateDebut", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDebut,
            @RequestParam(name = "dateFin", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFin) throws SQLException {
        LocalDate fin = dateFin == null ? LocalDate.now() : dateFin;
        LocalDate debut = dateDebut == null ? fin.minusMonths(1) : dateDebut;
        if (debut.isAfter(fin)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "dateDebut doit être antérieure ou égale à dateFin.");
        }

        return metriqueService.findVfcHistory(idUtilisateur, debut.toString(), fin.toString());
    }

    @GetMapping("/data/frequence-cardiaque")
    public List<FrequenceCardiaqueDataPointDto> getFrequenceCardiaqueHistory(
            @RequestParam(name = "idUtilisateur") int idUtilisateur,
            @RequestParam(name = "dateDebut", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDebut,
            @RequestParam(name = "dateFin", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFin) throws SQLException {
        LocalDate fin = dateFin == null ? LocalDate.now() : dateFin;
        LocalDate debut = dateDebut == null ? fin.minusMonths(1) : dateDebut;
        if (debut.isAfter(fin)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "dateDebut doit être antérieure ou égale à dateFin.");
        }

        return metriqueService.findFrequenceCardiaqueHistory(
                idUtilisateur, debut.toString(), fin.toString());
    }
}
