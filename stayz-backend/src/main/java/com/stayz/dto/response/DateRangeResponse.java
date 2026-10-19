package com.stayz.dto.response;

import lombok.*;

import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DateRangeResponse {

    private LocalDate startDate;
    private LocalDate endDate;
    private String reason; // "BLOCKED" or "RESERVED" or "OPEN"
}
