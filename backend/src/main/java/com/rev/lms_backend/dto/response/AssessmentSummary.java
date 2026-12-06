/** Small module-row metadata, availability, latest score, and this student's allowance. */
package com.rev.lms_backend.dto.response;

/** Immutable HTTP data; authentication and audit values are supplied by the service. */
public record AssessmentSummary(
        int id,
        int courseId,
        String moduleId,
        String title,
        String description,
        java.time.Instant startAt,
        java.time.Instant dueAt,
        Integer timeLimitMinutes,
        int maxAttempts,
        int questionCount,
        int attemptsRemaining,
        AssessmentScore latestScore,
        String activeAttemptId,
        boolean completed,
        boolean archived,
        long version) {}
