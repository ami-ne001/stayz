package com.stayz.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AmenityRequest {

    @NotBlank(message = "Amenity name is required")
    private String name;
}
