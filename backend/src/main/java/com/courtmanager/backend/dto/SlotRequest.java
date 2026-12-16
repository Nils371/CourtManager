package com.courtmanager.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDateTime;

public record SlotRequest(
        @NotNull(message = "Court ID darf nicht leer sein")
        @Positive(message = "Court ID muss positiv sein")
        Long courtId,

        @NotNull(message = "Startzeit darf nicht leer sein")
        LocalDateTime startTime
) {}