package com.stayz.dto.request;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class BecomeHostRequest {

    @NotBlank(message = "An identity verification document is required to become a host")
    private String identityDocumentUrl;

    private String documentType;

    @AssertTrue(message = "You must accept the Host Terms and Conditions to become a host")
    private Boolean acceptTerms;
}
