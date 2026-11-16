package com.stayz.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentIntentResponse {

    private String clientSecret;
    private String paymentIntentId;
    private String publishableKey;
    private BigDecimal amount;
    private String currency;
    private long nights;
    private BigDecimal pricePerNight;
    private boolean simulated;
}

