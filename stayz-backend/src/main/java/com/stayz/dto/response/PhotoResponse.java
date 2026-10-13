package com.stayz.dto.response;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PhotoResponse {
    private Long id;
    private Long accommodationId;
    private String url;
    private Integer displayOrder;
}
