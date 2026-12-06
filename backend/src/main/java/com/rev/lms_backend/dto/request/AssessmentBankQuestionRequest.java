/** A manager-authored question; the server generates question/option UUIDs. */
package com.rev.lms_backend.dto.request;

/** Immutable HTTP data; authentication and audit values are supplied by the service. */
public record AssessmentBankQuestionRequest(
        String prompt, java.util.List<String> options, Integer correctIndex) {}
