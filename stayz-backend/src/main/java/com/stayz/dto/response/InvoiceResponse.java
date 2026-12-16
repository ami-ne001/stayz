package com.stayz.dto.response;

import com.stayz.enums.PaymentMethod;
import com.stayz.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceResponse {

    private String invoiceNumber;
    private LocalDateTime issueDate;
    private PaymentStatus status;
    private BigDecimal amountPaid;
    private String currency;
    private PaymentMethod paymentMethod;
    private String cardLast4;
    private String transactionReference;

    // Booking Details
    private Long bookingId;
    private LocalDate checkInDate;
    private LocalDate checkOutDate;
    private Long nights;
    private Integer numberOfGuests;
    private BigDecimal pricePerNight;
    private BigDecimal platformFee;
    private BigDecimal discountAmount;
    private String couponCode;
    private Boolean nonRefundable;
    private BigDecimal totalAmount;

    // Guest Info
    private Long guestId;
    private String guestName;
    private String guestEmail;

    // Host & Accommodation Info
    private Long hostId;
    private String hostName;
    private Long accommodationId;
    private String accommodationTitle;
    private String accommodationAddress;
    private String accommodationCity;
    private String accommodationCountry;
}
