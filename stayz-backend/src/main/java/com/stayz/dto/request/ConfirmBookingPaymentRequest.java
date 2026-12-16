package com.stayz.dto.request;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ConfirmBookingPaymentRequest {

    private Long bookingId;

    private Long accommodationId;

    private LocalDate checkInDate;

    private LocalDate checkOutDate;

    @Min(1)
    private Integer numberOfGuests;

    @Min(1)
    private Integer adults;

    @Min(0)
    private Integer children;

    @Min(0)
    private Integer infants;

    @Min(0)
    private Integer pets;

    @NotBlank
    private String paymentIntentId;

    private String cardLast4;

    private Boolean nonRefundable = false;

    private String couponCode;
}

