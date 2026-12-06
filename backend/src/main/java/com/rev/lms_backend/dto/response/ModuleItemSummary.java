/** An ordered lesson/assessment reference, without an assessment answer key. */
package com.rev.lms_backend.dto.response;
/** kind is lesson or assessment; only the matching content ID is populated. */
public record ModuleItemSummary(String id, String moduleId, String kind, String lessonId,
                                Integer assessmentId, int position, String title) {}
