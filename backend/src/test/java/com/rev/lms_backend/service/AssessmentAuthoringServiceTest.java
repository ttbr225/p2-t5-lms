/**
 * Permission, active-attempt protection, and UUID checks around the real assessment authoring
 * service.
 */
package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.rev.lms_backend.dto.request.AssessmentBankQuestionRequest;
import com.rev.lms_backend.model.*;
import com.rev.lms_backend.repository.*;

import org.bson.Document;
import org.junit.jupiter.api.*;
import org.mockito.ArgumentCaptor;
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
                        Clock.fixed(Instant.parse("2026-12-06T12:00:00Z"), ZoneOffset.UTC));
        Users teacher = new Users();
        teacher.setUserId(11);
        when(access.requireManager(p, 2)).thenReturn(teacher);
        when(sql.find(7))
                .thenReturn(
                        Optional.of(new AssessmentReference(7, 2, "module", "Quiz", "", false)));
    }

    @Test
    void courseDenialStopsQuestionBankAccess() {
        when(access.requireManager(p, 2))
                .thenThrow(new ResponseStatusException(HttpStatus.FORBIDDEN));
        assertThrows(ResponseStatusException.class, () -> service.bank(p, 2));
        verifyNoInteractions(content);
    }

    @Test
    void activeStudentPreventsAssessmentDeletion() {
        when(attempts.forAssessment(7)).thenReturn(List.of(new Document("status", "IN_PROGRESS")));
        assertThrows(ResponseStatusException.class, () -> service.delete(p, 7));
        verify(content, never()).replace(anyInt(), anyLong(), any());
        verify(sql, never()).archive(anyInt(), anyInt());
    }

    @Test
    void newQuestionAndAllItsChoicesHaveDifferentGeneratedUUIDs() {
        var response =
                service.addQuestion(
                        p,
                        2,
                        new AssessmentBankQuestionRequest(
                                "Choose a type", List.of("int", "String"), 0));
        Set<String> ids = new HashSet<>();
        ids.add(response.id());
        response.options().forEach(o -> assertTrue(ids.add(o.id())));
        ids.forEach(id -> assertEquals(id, UUID.fromString(id).toString()));
        ArgumentCaptor<Document> saved = ArgumentCaptor.forClass(Document.class);
        verify(content).addQuestion(saved.capture());
        assertEquals(11, saved.getValue().getInteger("created_by"));
        assertEquals(saved.getValue().get("created_at"), saved.getValue().get("modified_at"));
        assertEquals(response.options().getFirst().id(), response.correctOptionId());
    }
}
