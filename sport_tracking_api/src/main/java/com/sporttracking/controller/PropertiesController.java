package com.sporttracking.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.sporttracking.model.SeancePropertiesDto;
import com.sporttracking.service.SeancePropertiesService;

@RestController
@CrossOrigin(origins = { "http://localhost:4200", "http://127.0.0.1:4200", "null" })
public class PropertiesController {

    private final SeancePropertiesService propertiesService;

    public PropertiesController(SeancePropertiesService propertiesService) {
        this.propertiesService = propertiesService;
    }

    @GetMapping("/properties")
    public SeancePropertiesDto getProperties() {
        return propertiesService.read();
    }

    @PutMapping("/properties")
    public SeancePropertiesDto updateProperties(@RequestBody SeancePropertiesDto properties) {
        if (properties == null
                || !isValidFactor(properties.factorZone1())
                || !isValidFactor(properties.factorZone2())
                || !isValidFactor(properties.factorZone3())
                || !isValidFactor(properties.factorZone4())
                || !isValidFactor(properties.factorZone5())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Les facteurs des cinq zones doivent être des nombres positifs ou nuls.");
        }

        return propertiesService.update(properties);
    }

    private boolean isValidFactor(Double factor) {
        return factor != null && Double.isFinite(factor) && factor >= 0;
    }
}
