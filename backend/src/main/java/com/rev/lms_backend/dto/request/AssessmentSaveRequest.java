/** Editable assessment metadata and selected bank IDs; excludes all audit fields. */
package com.rev.lms_backend.dto.request;

/** Immutable HTTP data; authentication and audit values are supplied by the service. */
public record AssessmentSaveRequest(
        String title,
        String description,
        java.time.Instant startAt,
        java.time.Instant dueAt,
        Integer timeLimitMinutes,
        Integer maxAttempts,
        java.util.List<String> questionIds,
        Long version) {}
