/** Published rich content together with its authoritative SQL location. */
package com.rev.lms_backend.dto.response;
import java.util.Map;
/** content is the published snapshot only; an editable draft is never included. */
public record PublishedLessonResponse(String id, String moduleId, int courseId, Map<String, Object> content) {}
