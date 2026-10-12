package com.stayz.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class PhotoRequest {

    @NotBlank(message = "Photo URL is required")
    private String url;

    @Min(value = 0, message = "Display order cannot be negative")
    private Integer displayOrder = 0;
}
