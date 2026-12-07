package com.courtmanager.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record UpdateFacilityRequest(
        @NotBlank(message = "Name darf nicht leer sein")
        String name,

        @NotNull(message = "Öffnungszeit ist erforderlich")
        LocalTime openingTime,

        @NotNull(message = "Schließzeit ist erforderlich")
        LocalTime closingTime,

        boolean hasShower,
        boolean hasToilet,
        boolean hasSnackBar,
        boolean hasChangingRoom
) {}
