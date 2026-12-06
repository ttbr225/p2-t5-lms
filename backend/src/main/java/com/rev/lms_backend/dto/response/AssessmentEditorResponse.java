/** Manager-only content needed by the create/edit assessment screen. */
package com.rev.lms_backend.dto.response;

/** Immutable HTTP data; authentication and audit values are supplied by the service. */
public record AssessmentEditorResponse(
        AssessmentSummary assessment,
        String moduleName,
        java.util.List<String> questionIds,
        java.util.List<AssessmentBankQuestion> questionBank) {}
