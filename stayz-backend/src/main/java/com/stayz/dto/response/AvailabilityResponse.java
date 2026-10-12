package com.stayz.dto.response;

import com.stayz.enums.AvailabilityType;
import lombok.Builder;
import lombok.Getter;

import java.time.LocalDate;

@Getter
@Builder
public class AvailabilityResponse {
    private Long id;
    private Long accommodationId;
    private LocalDate startDate;
    private LocalDate endDate;
    private AvailabilityType type;
}
