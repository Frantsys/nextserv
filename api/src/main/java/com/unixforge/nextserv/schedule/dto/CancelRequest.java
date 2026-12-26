package com.unixforge.nextserv.schedule.dto;

import com.unixforge.nextserv.shared.validation.FreeText;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CancelRequest(

        @NotNull(message = "Informe o motivo.")
        @Pattern(regexp = FreeText.PATTERN, message = "O motivo tem caracteres inválidos.")
        @Size(max = 300, message = "O motivo deve ter no máximo 300 caracteres.")
        String reason
) {

    public CancelRequest {
        reason = FreeText.clean(reason);
    }

}
