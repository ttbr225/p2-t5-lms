/** Course/module response sent to an authorized reader. */
package com.rev.lms_backend.dto.response;
import java.util.List;
/** A course title and its modules in their saved display order. */
public record CourseModulesResponse(int courseId, String courseTitle, List<ModuleSummary> modules, boolean canManage) {}
