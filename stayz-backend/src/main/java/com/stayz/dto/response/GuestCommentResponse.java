package com.stayz.dto.response;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GuestCommentResponse {

    private Long hostId;
    private String hostName;
    private String comment;
    private LocalDateTime date;
}
