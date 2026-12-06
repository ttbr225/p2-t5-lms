/**
 * Permission, active-attempt protection, and UUID checks around the real assessment authoring
 * service.
 */
package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.rev.lms_backend.model.*;
import com.rev.lms_backend.repository.*;

import org.bson.Document;
import org.junit.jupiter.api.*;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.time.*;
import java.util.*;

class AssessmentAuthoringServiceTest {
    CourseAccessService access;
    ModuleSqlRepository modules;
    AssessmentSqlRepository sql;
    AssessmentContentRepository content;
    AssessmentAttemptRepository attempts;
    AssessmentAuthoringService service;
    Principal p = () -> "teacher@example.com";

    @BeforeEach
    void setup() {
        access = mock(CourseAccessService.class);
        modules = mock(ModuleSqlRepository.class);
        sql = mock(AssessmentSqlRepository.class);
        content = mock(AssessmentContentRepository.class);
        attempts = mock(AssessmentAttemptRepository.class);
        var tx = mock(PlatformTransactionManager.class);
        when(tx.getTransaction(any())).thenReturn(new SimpleTransactionStatus());
        service =
                new AssessmentAuthoringService(
                        access,
                        modules,
                        sql,
                        content,
                        attempts,
                        tx,
                        Clock.fixed(Instant.parse("2026-12-06T12:00:00Z"), ZoneOffset.UTC),
                        new AssessmentPublicationService(
                                Clock.fixed(
                                        Instant.parse("2026-12-06T12:00:00Z"), ZoneOffset.UTC)));
        Users teacher = new Users();
        teacher.setUserId(11);
        when(access.requireManager(p, 2)).thenReturn(teacher);
        when(sql.find(7))
                .thenReturn(
                        Optional.of(new AssessmentReference(7, 2, "module", "Quiz", "", false)));
    }

    @Test
    void courseDenialStopsDraftReads() {
        when(access.requireManager(p, 2))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN));
        assertThrows(ResponseStatusException.class, () -> service.editor(p, 7));
        verifyNoInteractions(content);
    }

    @Test
    void activeStudentPreventsAssessmentDeletion() {
        when(attempts.forAssessment(7)).thenReturn(List.of(new Document("status", "IN_PROGRESS")));
        assertThrows(ResponseStatusException.class, () -> service.delete(p, 7));
        verify(content, never()).replace(anyInt(), anyLong(), any());
        verify(sql, never()).archive(anyInt(), anyInt());
    }

    final Instant now = Instant.parse("2026-12-06T12:00:00Z");

    com.rev.lms_backend.dto.request.AssessmentSaveRequest input(
            String title, boolean publish, Instant due) {
        var options =
                List.of(
                        new com.rev.lms_backend.dto.request.AssessmentOptionInput("a", "First"),
                        new com.rev.lms_backend.dto.request.AssessmentOptionInput("b", "Second"));
        var question =
                new com.rev.lms_backend.dto.request.AssessmentQuestionInput(
                        "q", "Choose", options, "a");
        return new com.rev.lms_backend.dto.request.AssessmentSaveRequest(
                title,
                "Description",
                now.minusSeconds(60),
                due,
                null,
                3,
                List.of(question),
                false,
                0,
                List.of(),
                publish,
                1L);
    }

    Document storedPublished() {
        var publication = new AssessmentPublicationService(Clock.fixed(now, ZoneOffset.UTC));
        Document root =
                new Document("_id", UUID.randomUUID().toString())
                        .append("assessment_id", 7)
                        .append("class_id", 2)
                        .append("module_id", "module")
                        .append("version", 1)
                        .append("created_at", Date.from(now))
                        .append("created_by", 11);
        publication.setDraft(
                root,
                publication.configure(
                        input("Published quiz", true, now.plusSeconds(3600)), null, 11),
                true);
        when(content.find(7)).thenReturn(root);
        when(content.replace(eq(7), eq(1L), any())).thenReturn(true);
        return root;
    }

    @Test
    void draftSaveDoesNotReplaceTheSqlPublishedTitle() {
        storedPublished();
        var result = service.update(p, 7, input("Revised draft", false, now.plusSeconds(3600)));
        assertEquals("Draft changes", result.publicationStatus());
        verify(sql).update(7, "Published quiz", "Description", 11);
        verify(content)
                .replace(
                        eq(7),
                        eq(1L),
                        argThat(
                                next ->
                                        next.get("draft", Document.class)
                                                        .getString("assessment_name")
                                                        .equals("Revised draft")
                                                && next.get("published", Document.class)
                                                        .getString("assessment_name")
                                                        .equals("Published quiz")));
    }

    @Test
    void activeAttemptsBlockPublishingNewDatesButStillAllowSavingADraft() {
        storedPublished();
        when(attempts.forAssessment(7)).thenReturn(List.of(new Document("status", "IN_PROGRESS")));
        assertThrows(
                ResponseStatusException.class,
                () -> service.update(p, 7, input("Quiz", true, now.plusSeconds(7200))));
        verify(content, never()).replace(anyInt(), anyLong(), any());
        assertDoesNotThrow(() -> service.update(p, 7, input("Quiz", false, now.plusSeconds(7200))));
    }

    @Test
    void aConcurrentVersionChangePreventsTheSqlWrite() {
        storedPublished();
        when(content.replace(eq(7), eq(1L), any())).thenReturn(false);
        assertThrows(
                ResponseStatusException.class,
                () -> service.update(p, 7, input("Quiz", true, now.plusSeconds(3600))));
        verify(sql, never()).update(anyInt(), anyString(), anyString(), anyInt());
    }

    @Test
    void sqlFailureRestoresOnlyTheMongoVersionWrittenByThisSave() {
        Document before = storedPublished();
        doThrow(new IllegalStateException("SQL unavailable"))
                .when(sql)
                .update(anyInt(), anyString(), anyString(), anyInt());
        when(content.restore(7, 2L, before)).thenReturn(true);
        assertThrows(
                IllegalStateException.class,
                () -> service.update(p, 7, input("Quiz", true, now.plusSeconds(3600))));
        verify(content).restore(7, 2L, before);
    }
}
