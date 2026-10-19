package com.stayz.dto.response;

import com.stayz.enums.AvailabilityWindow;
import lombok.*;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AccommodationCalendarResponse {

    private Long accommodationId;
    private Integer advanceNoticeDays;
    private Integer minNights;
    private Integer maxNights;
    private AvailabilityWindow availabilityWindow;
    private LocalDate earliestCheckIn;
    private LocalDate maxSelectableDate;
    private List<DateRangeResponse> blockedRanges;
    private List<DateRangeResponse> openRanges;
}
