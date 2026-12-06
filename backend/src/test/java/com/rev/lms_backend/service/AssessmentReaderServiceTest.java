/**
 * Checks draft visibility and private completion summaries at the actual reader-service boundary.
 */
package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.model.Users;
import com.rev.lms_backend.repository.*;

import org.bson.Document;
import org.junit.jupiter.api.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.time.*;
import java.util.*;

class AssessmentReaderServiceTest {
    final Instant now = Instant.parse("2026-12-06T12:00:00Z");
    final Principal principal = () -> "student@example.com";
    CourseAccessService access;
    AssessmentContentRepository content;
    AssessmentAttemptRepository attempts;
    AssessmentAttemptService attemptService;
    AssessmentReaderService service;

    @BeforeEach
    void setup() {
        access = mock(CourseAccessService.class);
        content = mock(AssessmentContentRepository.class);
        attempts = mock(AssessmentAttemptRepository.class);
        attemptService = mock(AssessmentAttemptService.class);
        var clock = Clock.fixed(now, ZoneOffset.UTC);
        service =
                new AssessmentReaderService(
                        access,
                        content,
                        attempts,
                        attemptService,
                        mock(AssessmentAuthoringService.class),
                        clock,
                        new AssessmentPublicationService(clock));
        Users student = new Users();
        student.setUserId(31);
        student.setRoles(Roles.STUDENT);
        when(access.requireCurrent(principal)).thenReturn(student);
        when(attempts.forStudent(2, 31)).thenReturn(List.of());
    }

    Document metadata(String title) {
        return new Document("assessment_name", title)
                .append("description", "Description")
                .append("start_at", Date.from(now.minusSeconds(60)))
                .append("due_by", Date.from(now.plusSeconds(3600)))
                .append("time_limit_minutes", null)
                .append("max_attempts", 3)
                .append("question_count", 2);
    }

    Document root(int id, String status) {
        return new Document("assessment_id", id)
                .append("class_id", 2)
                .append("module_id", "module")
                .append("version", 3)
                .append("publication_status", status)
                .append("draft_summary", metadata("Draft title"))
                .append(
                        "published_summary",
                        "Draft".equals(status) ? null : metadata("Published title"));
    }

    @Test
    void publishedListHidesDraftsAndDraftTitles() {
        when(content.summaries(2)).thenReturn(List.of(root(7, "Draft changes"), root(8, "Draft")));
        var result = service.forCourse(principal, 2, false);
        assertEquals(Set.of(7), result.keySet());
        assertEquals("Published title", result.get(7).title());
        assertEquals("Published", result.get(7).publicationStatus());
    }

    @Test
    void managersSeeDraftLabelsAndDraftTitlesOnlyInEditingMode() {
        Users teacher = new Users();
        teacher.setUserId(11);
        teacher.setRoles(Roles.TEACHER);
        when(access.requireCurrent(principal)).thenReturn(teacher);
        when(content.summaries(2)).thenReturn(List.of(root(7, "Draft changes"), root(8, "Draft")));
        var result = service.forCourse(principal, 2, true);
        verify(access).requireManager(principal, 2);
        assertEquals("Draft title", result.get(7).title());
        assertEquals("Draft changes", result.get(7).publicationStatus());
        assertEquals("Draft", result.get(8).publicationStatus());
        verifyNoInteractions(attempts);
    }

    @Test
    void deniedEditingDoesNotLoadQuestionMetadataOrStudentHistory() {
        when(access.requireManager(principal, 2))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN));
        assertThrows(ResponseStatusException.class, () -> service.forCourse(principal, 2, true));
        verifyNoInteractions(content, attempts);
    }

    @Test
    void firstSubmissionCompletesAnAssessmentEvenWithRetakesLeft() {
        Document submitted =
                new Document("_id", "attempt")
                        .append("status", "SUBMITTED")
                        .append("submitted_at", Date.from(now))
                        .append("earned_points", 1)
                        .append("total_points", 2);
        var result = service.summary(metadata("Quiz"), List.of(submitted));
        assertTrue(result.completed());
        assertEquals(2, result.attemptsRemaining());
        assertEquals(1, result.latestScore().earnedPoints());
    }

    @Test
    void anActiveFirstAttemptDoesNotMarkTheAssessmentComplete() {
        Document active = new Document("_id", "attempt").append("status", "IN_PROGRESS");
        var result = service.summary(metadata("Quiz"), List.of(active));
        assertFalse(result.completed());
        assertNull(result.latestScore());
        assertEquals("attempt", result.activeAttemptId());
    }
}
