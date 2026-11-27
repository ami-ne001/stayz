package com.stayz.dto.response;

import com.stayz.enums.BookingStatus;
import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Builder
public class BookingResponse {

    private Long id;
    private Long accommodationId;
    private String accommodationTitle;
    private String accommodationCity;
    private Long hostId;
    private String hostName;
    private Long guestId;
    private String guestName;
    private String guestEmail;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private Integer numberOfGuests;
    private Integer adults;
    private Integer children;
    private Integer infants;
    private Integer pets;
    private Long nights;
    private BigDecimal pricePerNight;
    private BigDecimal totalPrice;
    private BookingStatus status;
    private LocalDateTime creationDate;
}
