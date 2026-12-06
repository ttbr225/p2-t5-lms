/**
 * Publication isolates draft edits and random draws; question ownership is enforced server-side.
 */
package com.rev.lms_backend.service;

import static org.junit.jupiter.api.Assertions.*;

import com.rev.lms_backend.dto.request.*;
import com.rev.lms_backend.utils.AssessmentQuestionSelector;

import org.bson.Document;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.time.*;
import java.util.*;

class AssessmentPublicationServiceTest {
    final Instant now = Instant.parse("2026-12-06T12:00:00Z");
    final AssessmentPublicationService service =
            new AssessmentPublicationService(Clock.fixed(now, ZoneOffset.UTC));

    AssessmentQuestionInput question(String id) {
        return new AssessmentQuestionInput(
                id,
                "Choose one",
                List.of(
                        new AssessmentOptionInput("a", "First"),
                        new AssessmentOptionInput("b", "Second")),
                "a");
    }

    AssessmentSaveRequest input(
            List<AssessmentQuestionInput> fixed,
            boolean enabled,
            int draw,
            List<AssessmentQuestionInput> bank,
            boolean publish) {
        return new AssessmentSaveRequest(
                "Quiz",
                "Description",
                now,
                now.plusSeconds(3600),
                null,
                3,
                fixed,
                enabled,
                draw,
                bank,
                publish,
                1L);
    }

    @Test
    void eachAssessmentAllocatesItsOwnQuestionAndChoiceUUIDs() {
        var q = question("copied-id");
        Document one = service.configure(input(List.of(q), false, 0, List.of(), true), null, 11),
                two = service.configure(input(List.of(q), false, 0, List.of(), true), null, 11);
        Document a = service.fixed(one).getFirst(), b = service.fixed(two).getFirst();
        assertNotEquals(a.getString("id"), b.getString("id"));
        assertNotEquals(
                a.getList("options", Document.class).getFirst().getString("id"),
                b.getList("options", Document.class).getFirst().getString("id"));
        assertDoesNotThrow(() -> UUID.fromString(a.getString("id")));
    }

    @Test
    void draftDoesNotChangeThePublishedSnapshot() {
        Document root =
                new Document("assessment_id", 7)
                        .append("class_id", 2)
                        .append("module_id", "module")
                        .append("version", 1);
        Document published =
                service.configure(
                        input(List.of(question("q")), false, 0, List.of(), true), null, 11);
        service.setDraft(root, published, true);
        assertEquals("Published", service.status(root));
        Document draft = Document.parse(published.toJson());
        draft.put("assessment_name", "Edited name");
        service.setDraft(root, draft, false);
        assertEquals("Draft changes", service.status(root));
        assertEquals("Quiz", service.published(root).getString("assessment_name"));
        service.setDraft(root, draft, true);
        assertEquals("Published", service.status(root));
        assertEquals("Edited name", service.published(root).getString("assessment_name"));
    }

    @Test
    void unpublishedDraftCannotBecomeAStudentConfiguration() {
        Document root =
                new Document("draft", new Document("assessment_name", "Draft"))
                        .append("published", null);
        assertEquals("Draft", service.status(root));
        assertThrows(ResponseStatusException.class, () -> service.published(root));
    }

    @Test
    void fixedQuestionsAlwaysStayFirstAndTheBankDrawHasNoDuplicates() {
        Document config =
                new Document("fixed_questions", List.of(new Document("id", "fixed")))
                        .append("bank_enabled", true)
                        .append("bank_draw_count", 2)
                        .append(
                                "bank_questions",
                                List.of(
                                        new Document("id", "one"),
                                        new Document("id", "two"),
                                        new Document("id", "three")));
        Set<List<String>> forms = new HashSet<>();
        for (int i = 0; i < 30; i++) {
            var ids =
                    AssessmentQuestionSelector.select(config, new Random(i)).stream()
                            .map(q -> q.getString("id"))
                            .toList();
            assertEquals(3, ids.size());
            assertEquals("fixed", ids.getFirst());
            assertEquals(3, new HashSet<>(ids).size());
            forms.add(ids);
        }
        assertTrue(forms.size() > 1);
    }

    @Test
    void standardTestsKeepTheSameOrderForEveryStudent() {
        Document config =
                new Document(
                                "fixed_questions",
                                List.of(new Document("id", "one"), new Document("id", "two")))
                        .append("bank_enabled", false);
        for (int i = 0; i < 10; i++)
            assertEquals(
                    List.of("one", "two"),
                    AssessmentQuestionSelector.select(config, new Random(i)).stream()
                            .map(q -> q.getString("id"))
                            .toList());
    }

    @Test
    void drawCannotExceedThisAssessmentsBank() {
        assertThrows(
                ResponseStatusException.class,
                () ->
                        service.configure(
                                input(List.of(), true, 2, List.of(question("one")), true),
                                null,
                                11));
    }

    @Test
    void incompleteEmptyQuestionDraftCanBeSavedButNotPublished() {
        var blank =
                new AssessmentQuestionInput(
                        "temporary",
                        "",
                        List.of(
                                new AssessmentOptionInput("a", ""),
                                new AssessmentOptionInput("b", "")),
                        "a");
        assertDoesNotThrow(
                () ->
                        service.configure(
                                input(List.of(blank), false, 0, List.of(), false), null, 11));
        assertThrows(
                ResponseStatusException.class,
                () ->
                        service.configure(
                                input(List.of(blank), false, 0, List.of(), true), null, 11));
    }

    @Test
    void choicesAreNotArtificiallyLimitedToEight() {
        List<AssessmentOptionInput> choices = new ArrayList<>();
        for (int i = 0; i < 12; i++) choices.add(new AssessmentOptionInput("c" + i, "Choice " + i));
        assertEquals(
                12,
                service.fixed(
                                service.configure(
                                        input(
                                                List.of(
                                                        new AssessmentQuestionInput(
                                                                "q", "Pick", choices, "c9")),
                                                false,
                                                0,
                                                List.of(),
                                                true),
                                        null,
                                        11))
                        .getFirst()
                        .getList("options", Document.class)
                        .size());
    }

    @Test
    void unchangedDraftRetainsQuestionAuditAndDoesNotCreateDraftChanges() {
        Document config =
                service.configure(
                        input(List.of(question("q")), false, 0, List.of(), true), null, 11);
        Document first = service.fixed(config).getFirst();
        Date older = Date.from(now.minusSeconds(600));
        first.put("created_at", older);
        first.put("modified_at", older);
        var options =
                first.getList("options", Document.class).stream()
                        .map(
                                o ->
                                        new AssessmentOptionInput(
                                                o.getString("id"), o.getString("label")))
                        .toList();
        var same =
                new AssessmentQuestionInput(
                        first.getString("id"),
                        first.getString("prompt"),
                        options,
                        first.getString("correct_option_id"));
        Document saved =
                service.configure(input(List.of(same), false, 0, List.of(), false), config, 11);
        assertEquals(config, saved);
        assertEquals(older, service.fixed(saved).getFirst().getDate("modified_at"));
        Document root = new Document("version", 1);
        service.setDraft(root, config, true);
        service.setDraft(root, saved, false);
        assertEquals("Published", service.status(root));
    }

    @Test
    void editingOwnedQuestionRetainsItsIdentityButNewChoicesGetFreshUUIDs() {
        Document config =
                service.configure(
                        input(List.of(question("q")), false, 0, List.of(), true), null, 11);
        Document old = service.fixed(config).getFirst();
        var options = old.getList("options", Document.class);
        String retained = options.getFirst().getString("id");
        var changed =
                new AssessmentQuestionInput(
                        old.getString("id"),
                        "Revised prompt",
                        List.of(
                                new AssessmentOptionInput(retained, "Same choice"),
                                new AssessmentOptionInput("new-temporary", "Another choice")),
                        "new-temporary");
        Document saved =
                service.fixed(
                                service.configure(
                                        input(List.of(changed), false, 0, List.of(), true),
                                        config,
                                        11))
                        .getFirst();
        assertEquals(old.getString("id"), saved.getString("id"));
        assertEquals(retained, saved.getList("options", Document.class).getFirst().getString("id"));
        assertNotEquals("new-temporary", saved.getString("correct_option_id"));
        assertDoesNotThrow(() -> UUID.fromString(saved.getString("correct_option_id")));
    }

    @Test
    void anAttemptDrawIsAnIndependentCopyOfThePublishedQuestion() {
        Document config =
                new Document(
                                "fixed_questions",
                                List.of(new Document("id", "q").append("prompt", "Original")))
                        .append("bank_enabled", false);
        var snapshot = AssessmentQuestionSelector.select(config, new Random(1));
        service.fixed(config).getFirst().put("prompt", "Edited later");
        assertEquals("Original", snapshot.getFirst().getString("prompt"));
    }
}
