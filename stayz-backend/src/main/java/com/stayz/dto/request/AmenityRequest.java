package com.stayz.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AmenityRequest {

    @NotBlank(message = "Amenity name is required")
    private String name;

    @Size(max = 50, message = "Icon name must be at most 50 characters")
    private String icon;
}
