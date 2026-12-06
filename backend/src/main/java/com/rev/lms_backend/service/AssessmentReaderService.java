/**
 * Builds module-row availability/score data without exposing another student's attempts or answer
 * keys.
 */
package com.rev.lms_backend.service;

import static com.rev.lms_backend.utils.AssessmentDocuments.*;

import com.rev.lms_backend.dto.response.*;
import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.repository.*;

import org.bson.Document;
import org.springframework.stereotype.Service;

import java.security.Principal;
import java.time.*;
import java.util.*;

@Service
public class AssessmentReaderService {
    private final CourseAccessService access;
    private final AssessmentContentRepository content;
    private final AssessmentAttemptRepository attempts;
    private final AssessmentAttemptService service;
    private final AssessmentAuthoringService authoring;
    private final Clock clock;

    public AssessmentReaderService(
            CourseAccessService access,
            AssessmentContentRepository content,
            AssessmentAttemptRepository attempts,
            AssessmentAttemptService service,
            AssessmentAuthoringService authoring,
            Clock clock) {
        this.access = access;
        this.content = content;
        this.attempts = attempts;
        this.service = service;
        this.authoring = authoring;
        this.clock = clock;
    }

    /** One content read and one owned-history read supply every assessment row in a course. */
    public Map<Integer, AssessmentSummary> forCourse(Principal principal, int course) {
        access.requireReader(principal, course);
        var user = access.requireCurrent(principal);
        List<Document> mine =
                user.getRoles() == Roles.STUDENT
                        ? attempts.forStudent(course, user.getUserId()).stream()
                                .map(service::expireIfNeeded)
                                .toList()
                        : List.of();
        Map<Integer, AssessmentSummary> result = new LinkedHashMap<>();
        for (Document d : content.summaries(course)) {
            int id = integer(d, "assessment_id", 0);
            result.put(
                    id,
                    summary(
                            d,
                            mine.stream()
                                    .filter(a -> integer(a, "assessment_id", 0) == id)
                                    .toList()));
        }
        return result;
    }

    /** A manager gets metadata only; student results contain only their own snapshots/choices. */
    public AssessmentDetailResponse detail(Principal principal, int id) {
        var ref = authoring.reference(id);
        access.requireReader(principal, ref.courseId());
        var user = access.requireCurrent(principal);
        Document assessment = authoring.stored(id);
        List<Document> mine =
                user.getRoles() == Roles.STUDENT
                        ? attempts.ownedHistory(id, user.getUserId()).stream()
                                .map(service::expireIfNeeded)
                                .toList()
                        : List.of();
        return new AssessmentDetailResponse(
                summary(assessment, mine),
                mine.stream().map(a -> service.response(a, assessment)).toList());
    }

    /** A dedicated manager preview never consumes a student attempt or exposes a key. */
    public Map<String, Object> preview(Principal principal, int id) {
        var ref = authoring.reference(id);
        access.requireManager(principal, ref.courseId());
        Document d = authoring.stored(id);
        return Map.of(
                "assessment", summary(d, List.of()), "questions", publicQuestions(questions(d)));
    }

    /**
     * Latest means latest submitted time, not the highest score or whichever row happened to arrive
     * last.
     */
    public AssessmentSummary summary(Document d, List<Document> history) {
        List<Document> submitted =
                history.stream().filter(a -> "SUBMITTED".equals(a.getString("status"))).toList();
        Document latest =
                submitted.stream()
                        .max(
                                Comparator.<Document, Instant>comparing(
                                                a -> instant(a, "submitted_at"))
                                        .thenComparing(a -> a.getString("_id")))
                        .orElse(null);
        Document active =
                history.stream()
                        .filter(a -> "IN_PROGRESS".equals(a.getString("status")))
                        .findFirst()
                        .orElse(null);
        int allowed = integer(d, "max_attempts", 3),
                remaining = Math.max(0, allowed - history.size());
        boolean closed = !clock.instant().isBefore(instant(d, "due_by"));
        return new AssessmentSummary(
                integer(d, "assessment_id", 0),
                integer(d, "class_id", 0),
                d.getString("module_id"),
                d.getString("assessment_name"),
                d.getString("description"),
                instant(d, "start_at"),
                instant(d, "due_by"),
                (Integer) d.get("time_limit_minutes"),
                allowed,
                integer(d, "question_count", questions(d).size()),
                remaining,
                latest == null
                        ? null
                        : new AssessmentScore(
                                integer(latest, "earned_points", 0),
                                integer(latest, "total_points", 0)),
                active == null ? null : active.getString("_id"),
                latest != null && active == null && (remaining == 0 || closed),
                d.get("deleted_at") != null,
                version(d));
    }
}
