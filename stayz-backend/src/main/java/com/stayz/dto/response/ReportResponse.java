package com.stayz.dto.response;

import com.stayz.enums.ReportStatus;
import com.stayz.enums.ReportTargetType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {

    private Long id;

    // Reporter info
    private Long reporterId;
    private String reporterFirstName;
    private String reporterLastName;
    private String reporterEmail;

    // Target info
    private ReportTargetType targetType;
    private Long targetId;
    private String targetTitle;
    private String targetAuthor;
    private String targetSubtitle;
    private String targetContent;
    private Integer targetRating;

    // Report details
    private String reason;
    private ReportStatus status;
    private LocalDateTime creationDate;
}
