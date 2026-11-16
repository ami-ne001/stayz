package com.stayz.service;

import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Refund;
import com.stripe.param.PaymentIntentCreateParams;
import com.stripe.param.RefundCreateParams;
import jakarta.annotation.PostConstruct;
import lombok.Getter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class StripeService {

    @Value("${stripe.secret.key}")
    private String secretKey;

    @Getter
    @Value("${stripe.publishable.key}")
    private String publishableKey;

    @PostConstruct
    public void init() {
        if (isRealStripeConfigured()) {
            Stripe.apiKey = secretKey;
            log.info("Stripe SDK initialized with live/test key.");
        } else {
            log.info("Stripe SDK configured with simulated fallback mode (mock key detected).");
        }
    }

    public boolean isRealStripeConfigured() {
        return secretKey != null
                && !secretKey.isBlank()
                && !secretKey.contains("Mock")
                && !secretKey.contains("Dummy");
    }

    public record StripeIntentResult(String paymentIntentId, String clientSecret, boolean simulated) {}

    public StripeIntentResult createPaymentIntent(BigDecimal amount, String currency, Map<String, String> metadata) {
        if (!isRealStripeConfigured()) {
            return createSimulatedIntent();
        }

        try {
            long amountInCents = amount.multiply(BigDecimal.valueOf(100)).longValue();

            PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                    .setAmount(amountInCents)
                    .setCurrency(currency != null ? currency.toLowerCase() : "usd")
                    .setAutomaticPaymentMethods(
                            PaymentIntentCreateParams.AutomaticPaymentMethods.builder()
                                    .setEnabled(true)
                                    .build()
                    )
                    .putAllMetadata(metadata)
                    .build();

            PaymentIntent intent = PaymentIntent.create(params);
            return new StripeIntentResult(intent.getId(), intent.getClientSecret(), false);

        } catch (StripeException e) {
            log.warn("Stripe API error creating PaymentIntent, falling back to simulated mode: {}", e.getMessage());
            return createSimulatedIntent();
        }
    }

    public boolean refund(String paymentIntentId) {
        if (paymentIntentId == null || paymentIntentId.startsWith("pi_simulated_")) {
            log.info("Simulated refund executed for intent: {}", paymentIntentId);
            return true;
        }

        try {
            RefundCreateParams params = RefundCreateParams.builder()
                    .setPaymentIntent(paymentIntentId)
                    .build();

            Refund refund = Refund.create(params);
            return "succeeded".equalsIgnoreCase(refund.getStatus());
        } catch (StripeException e) {
            log.error("Failed to process refund for intent {}: {}", paymentIntentId, e.getMessage());
            return false;
        }
    }

    private StripeIntentResult createSimulatedIntent() {
        String randomId = UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        String intentId = "pi_simulated_" + randomId;
        String clientSecret = intentId + "_secret_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
        return new StripeIntentResult(intentId, clientSecret, true);
    }
}

