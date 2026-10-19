package com.stayz.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class WishlistUpdateRequest {

    @NotBlank(message = "Wishlist name is required")
    @Size(max = 100, message = "Wishlist name cannot exceed 100 characters")
    private String name;
}
