package com.stayz.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class AmenityResponse {
    private Long id;
    private String name;
    private String icon;
    private Integer usageCount;
}
