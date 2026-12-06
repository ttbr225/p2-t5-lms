/**
 * Creates, edits, moves, and archives assessment content using the existing course permission
 * rules.
 */
package com.rev.lms_backend.service;

import static com.rev.lms_backend.utils.AssessmentDocuments.*;

import com.rev.lms_backend.dto.request.*;
import com.rev.lms_backend.dto.response.*;
import com.rev.lms_backend.model.AssessmentReference;
import com.rev.lms_backend.repository.*;
import com.rev.lms_backend.utils.AssessmentDocuments;

import org.bson.Document;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.time.Clock;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;
import java.util.function.Supplier;

@Service
public class AssessmentAuthoringService {
    private final CourseAccessService access;
    private final ModuleSqlRepository modules;
    private final AssessmentSqlRepository sql;
    private final AssessmentContentRepository content;
    private final AssessmentAttemptRepository attempts;
    private final TransactionTemplate transactions;
    private final Clock clock;
    private static final java.util.logging.Logger LOG =
            java.util.logging.Logger.getLogger(AssessmentAuthoringService.class.getName());

    public AssessmentAuthoringService(
            CourseAccessService access,
            ModuleSqlRepository modules,
            AssessmentSqlRepository sql,
            AssessmentContentRepository content,
            AssessmentAttemptRepository attempts,
            PlatformTransactionManager manager,
            Clock clock) {
        this.access = access;
        this.modules = modules;
        this.sql = sql;
        this.content = content;
        this.attempts = attempts;
        this.transactions = new TransactionTemplate(manager);
        this.clock = clock;
    }

    /** Returns a course-scoped question bank after teacher ownership/admin authorization. */
    public List<AssessmentBankQuestion> bank(Principal principal, int course) {
        access.requireManager(principal, course);
        return content.bank(course).stream().map(AssessmentDocuments::bankQuestion).toList();
    }

    /**
     * Generates fresh question/choice UUIDs, including for an edited copy of a shared bank
     * question.
     */
    public AssessmentBankQuestion addQuestion(
            Principal principal, int course, AssessmentBankQuestionRequest input) {
        int author = access.requireManager(principal, course).getUserId();
        String prompt = text(input.prompt(), 1000, "Question");
        if (input.options() == null
                || input.options().size() < 2
                || input.options().size() > 8
                || input.correctIndex() == null
                || input.correctIndex() < 0
                || input.correctIndex() >= input.options().size())
            throw bad("Enter 2–8 answer choices and choose one correct answer.");
        List<Document> options = new ArrayList<>();
        Set<String> labels = new HashSet<>();
        String correct = null;
        for (int i = 0; i < input.options().size(); i++) {
            String label = text(input.options().get(i), 500, "Answer choice");
            if (!labels.add(label)) throw bad("Answer choices must be distinct.");
            String id = UUID.randomUUID().toString();
            options.add(new Document("id", id).append("label", label));
            if (i == input.correctIndex()) correct = id;
        }
        String id = UUID.randomUUID().toString();
        Date now = Date.from(clock.instant());
        Document question =
                new Document("_id", id)
                        .append("id", id)
                        .append("class_id", course)
                        .append("prompt", prompt)
                        .append("options", options)
                        .append("correct_option_id", correct)
                        .append("created_at", now)
                        .append("created_by", author)
                        .append("modified_at", now)
                        .append("modified_by", author);
        content.addQuestion(question);
        return bankQuestion(question);
    }

    /** Loads only the selected module context for a new assessment. */
    public AssessmentEditorResponse newEditor(Principal principal, int course, String module) {
        access.requireManager(principal, course);
        var found = modules.findModule(course, module).orElseThrow(() -> missing("Module"));
        AssessmentSummary blank =
                new AssessmentSummary(
                        0,
                        course,
                        module,
                        "",
                        "",
                        clock.instant(),
                        clock.instant().plusSeconds(604800),
                        null,
                        3,
                        0,
                        3,
                        null,
                        null,
                        false,
                        false,
                        0);
        return new AssessmentEditorResponse(
                blank, found.name(), List.of(), bank(principal, course));
    }

    /** Reads full questions/keys only for a manager of this assessment's own course. */
    public AssessmentEditorResponse editor(Principal principal, int id) {
        AssessmentReference ref = reference(id);
        access.requireManager(principal, ref.courseId());
        Document stored = stored(id);
        if (ref.archived()) throw missing("Active assessment");
        String name =
                modules.findModule(ref.courseId(), ref.moduleId())
                        .map(ModuleSummary::name)
                        .orElse("Module");
        return new AssessmentEditorResponse(
                summary(stored),
                name,
                questions(stored).stream().map(q -> q.getString("id")).toList(),
                bank(principal, ref.courseId()));
    }

    /** Creates SQL identity/order and Mongo content; audit values always come from the server. */
    public AssessmentSummary create(
            Principal principal, int course, String module, AssessmentSaveRequest input) {
        int author = access.requireManager(principal, course).getUserId();
        validate(input, false);
        AtomicReference<String> inserted = new AtomicReference<>();
        try {
            return inCourse(
                    course,
                    () -> {
                        modules.findModule(course, module).orElseThrow(() -> missing("Module"));
                        List<Document> selected = selected(course, input.questionIds());
                        int id =
                                sql.insert(
                                        course,
                                        module,
                                        input.title().trim(),
                                        description(input.description()),
                                        author);
                        Date now = Date.from(clock.instant());
                        Document stored =
                                new Document("_id", UUID.randomUUID().toString())
                                        .append("assessment_id", id)
                                        .append("class_id", course)
                                        .append("module_id", module)
                                        .append("version", 1)
                                        .append("created_at", now)
                                        .append("created_by", author)
                                        .append("modified_at", now)
                                        .append("modified_by", author);
                        apply(stored, input, selected, author);
                        content.insert(stored);
                        inserted.set(stored.getString("_id"));
                        return summary(stored);
                    });
        } catch (RuntimeException failure) {
            if (inserted.get() != null)
                try {
                    content.removeUncommitted(inserted.get());
                } catch (RuntimeException cleanup) {
                    failure.addSuppressed(cleanup);
                    LOG.severe("Uncommitted assessment requires cleanup: " + inserted.get());
                }
            throw failure;
        }
    }

    /** Existing attempts keep their snapshot, original time limit, and original due-date cap. */
    public AssessmentSummary update(Principal principal, int id, AssessmentSaveRequest input) {
        AssessmentReference ref = reference(id);
        int author = access.requireManager(principal, ref.courseId()).getUserId();
        validate(input, true);
        AtomicReference<Document> before = new AtomicReference<>();
        try {
            return inCourse(
                    ref.courseId(),
                    () -> {
                        AssessmentReference current = reference(id);
                        if (current.archived()) throw missing("Active assessment");
                        Document old = stored(id);
                        if (version(old) != input.version()) throw changed();
                        boolean scheduleChanges =
                                !Objects.equals(instant(old, "start_at"), input.startAt())
                                        || !Objects.equals(instant(old, "due_by"), input.dueAt())
                                        || !Objects.equals(
                                                old.get("time_limit_minutes"),
                                                input.timeLimitMinutes());
                        if (scheduleChanges
                                && attempts.forAssessment(id).stream()
                                        .anyMatch(a -> "IN_PROGRESS".equals(a.getString("status"))))
                            throw new ResponseStatusException(
                                    HttpStatus.CONFLICT,
                                    "Students are taking this assessment. Change dates or the time"
                                        + " limit after active attempts finish.");
                        List<Document> selected = selected(ref.courseId(), input.questionIds());
                        Document next = new Document(old);
                        apply(next, input, selected, author);
                        next.put("version", version(old) + 1);
                        if (!content.replace(id, version(old), next)) throw changed();
                        before.set(old);
                        sql.update(
                                id, input.title().trim(), description(input.description()), author);
                        return summary(next);
                    });
        } catch (RuntimeException failure) {
            restore(id, before.get(), failure);
            throw failure;
        }
    }

    /** An active student is never silently deprived of an assessment that is in progress. */
    public void delete(Principal principal, int id) {
        AssessmentReference ref = reference(id);
        int author = access.requireManager(principal, ref.courseId()).getUserId();
        AtomicReference<Document> before = new AtomicReference<>();
        try {
            inCourse(
                    ref.courseId(),
                    () -> {
                        if (reference(id).archived()) return null;
                        if (attempts.forAssessment(id).stream()
                                .anyMatch(a -> "IN_PROGRESS".equals(a.getString("status"))))
                            throw new ResponseStatusException(
                                    HttpStatus.CONFLICT,
                                    "A student is currently taking this assessment. Wait for active"
                                        + " attempts to finish before deleting it.");
                        Document old = stored(id), next = new Document(old);
                        Date now = Date.from(clock.instant());
                        next.put("deleted_at", now);
                        next.put("deleted_by", author);
                        next.put("modified_at", now);
                        next.put("modified_by", author);
                        next.put("version", version(old) + 1);
                        if (!content.replace(id, version(old), next)) throw changed();
                        before.set(old);
                        sql.archive(id, author);
                        modules.setItemOrder(
                                ref.courseId(),
                                ref.moduleId(),
                                modules.findItems(ref.courseId()).stream()
                                        .filter(i -> i.moduleId().equals(ref.moduleId()))
                                        .map(ModuleItemSummary::id)
                                        .toList());
                        return null;
                    });
        } catch (RuntimeException failure) {
            restore(id, before.get(), failure);
            throw failure;
        }
    }

    /** Moves the same assessment and row IDs, including between modules of the same course. */
    public void move(Principal principal, int id, AssessmentMoveRequest input) {
        AssessmentReference ref = reference(id);
        int author = access.requireManager(principal, ref.courseId()).getUserId();
        AtomicReference<Document> before = new AtomicReference<>();
        try {
            inCourse(
                    ref.courseId(),
                    () -> {
                        AssessmentReference current = reference(id);
                        if (current.archived()) throw missing("Active assessment");
                        if (!current.moduleId().equals(input.sourceModuleId())) throw changed();
                        modules.findModule(ref.courseId(), input.targetModuleId())
                                .orElseThrow(() -> missing("Destination module"));
                        List<ModuleItemSummary> all = modules.findItems(ref.courseId());
                        List<ModuleItemSummary> source =
                                new ArrayList<>(
                                        all.stream()
                                                .filter(
                                                        i ->
                                                                i.moduleId()
                                                                        .equals(current.moduleId()))
                                                .toList());
                        int from = -1;
                        for (int i = 0; i < source.size(); i++)
                            if (Objects.equals(source.get(i).assessmentId(), id)) from = i;
                        if (from < 0) throw missing("Assessment reference");
                        boolean same = current.moduleId().equals(input.targetModuleId());
                        List<ModuleItemSummary> target =
                                same
                                        ? source
                                        : new ArrayList<>(
                                                all.stream()
                                                        .filter(
                                                                i ->
                                                                        i.moduleId()
                                                                                .equals(
                                                                                        input
                                                                                                .targetModuleId()))
                                                        .toList());
                        int requested =
                                input.targetIndex() == null ? target.size() : input.targetIndex();
                        if (requested < 0 || requested > target.size())
                            throw bad("Choose a valid destination position.");
                        ModuleItemSummary moving = source.remove(from);
                        target.add(same && from < requested ? requested - 1 : requested, moving);
                        if (!same) {
                            Document old = stored(id), next = new Document(old);
                            next.put("module_id", input.targetModuleId());
                            next.put("modified_at", Date.from(clock.instant()));
                            next.put("modified_by", author);
                            next.put("version", version(old) + 1);
                            if (!content.replace(id, version(old), next)) throw changed();
                            before.set(old);
                            sql.move(id, input.targetModuleId(), author);
                            modules.setItemOrder(
                                    ref.courseId(),
                                    current.moduleId(),
                                    source.stream().map(ModuleItemSummary::id).toList());
                        }
                        modules.setItemOrder(
                                ref.courseId(),
                                input.targetModuleId(),
                                target.stream().map(ModuleItemSummary::id).toList());
                        return null;
                    });
        } catch (RuntimeException failure) {
            restore(id, before.get(), failure);
            throw failure;
        }
    }

    /** Managers can inspect metadata without receiving a simulated student's score. */
    public AssessmentSummary summary(Document d) {
        return new AssessmentSummary(
                integer(d, "assessment_id", 0),
                integer(d, "class_id", 0),
                d.getString("module_id"),
                d.getString("assessment_name"),
                d.getString("description"),
                instant(d, "start_at"),
                instant(d, "due_by"),
                (Integer) d.get("time_limit_minutes"),
                integer(d, "max_attempts", 3),
                integer(d, "question_count", questions(d).size()),
                integer(d, "max_attempts", 3),
                null,
                null,
                false,
                d.get("deleted_at") != null,
                version(d));
    }

    public AssessmentReference reference(int id) {
        return sql.find(id).orElseThrow(() -> missing("Assessment"));
    }

    public Document stored(int id) {
        Document found = content.find(id);
        if (found == null) throw missing("Assessment content");
        return found;
    }

    /**
     * Selected bank copies retain IDs and keys; later bank changes cannot rewrite an active
     * attempt.
     */
    private List<Document> selected(int course, List<String> ids) {
        Map<String, Document> bank = new HashMap<>();
        content.bank(course).forEach(q -> bank.put(q.getString("id"), q));
        List<Document> selected = new ArrayList<>();
        for (String id : ids) {
            Document q = bank.get(id);
            if (q == null) throw bad("Choose questions from this course's question bank.");
            if (q.getList("options", Document.class).stream()
                    .noneMatch(
                            o ->
                                    Objects.equals(
                                            o.getString("id"), q.getString("correct_option_id"))))
                throw bad("A selected question has an invalid answer key.");
            selected.add(
                    new Document("id", id)
                            .append("prompt", q.getString("prompt"))
                            .append("options", q.get("options"))
                            .append("correct_option_id", q.getString("correct_option_id")));
        }
        return selected;
    }

    private void apply(
            Document d, AssessmentSaveRequest input, List<Document> selected, int author) {
        d.put("assessment_name", input.title().trim());
        d.put("description", description(input.description()));
        d.put("question", selected);
        d.put("question_count", selected.size());
        d.put("start_at", Date.from(input.startAt()));
        d.put("due_by", Date.from(input.dueAt()));
        d.put("time_limit_minutes", input.timeLimitMinutes());
        d.put("max_attempts", input.maxAttempts());
        d.put("modified_at", Date.from(clock.instant()));
        d.put("modified_by", author);
    }

    private void validate(AssessmentSaveRequest input, boolean editing) {
        text(input.title(), 255, "Title");
        description(input.description());
        if (input.startAt() == null
                || input.dueAt() == null
                || !input.startAt().isBefore(input.dueAt()))
            throw bad("Due by must be after opens on.");
        if (input.timeLimitMinutes() != null && input.timeLimitMinutes() < 1)
            throw bad("Use a positive number of minutes or no time limit.");
        if (input.maxAttempts() == null || input.maxAttempts() < 1)
            throw bad("Attempts allowed must be a positive whole number.");
        if (input.questionIds() == null
                || input.questionIds().isEmpty()
                || input.questionIds().size() > 100
                || input.questionIds().stream().anyMatch(Objects::isNull)
                || new HashSet<>(input.questionIds()).size() != input.questionIds().size())
            throw bad("Choose 1–100 distinct questions.");
        if (editing && (input.version() == null || input.version() < 1))
            throw bad("Reload the assessment before saving.");
    }

    private String description(String value) {
        String result = value == null ? "" : value.trim();
        if (result.length() > 1000) throw bad("Description must be at most 1000 characters.");
        return result;
    }

    private String text(String value, int max, String label) {
        if (value == null || value.isBlank() || value.trim().length() > max)
            throw bad(label + " must contain 1–" + max + " characters.");
        return value.trim();
    }

    private <T> T inCourse(int course, Supplier<T> work) {
        return transactions.execute(
                status -> {
                    modules.lockCourse(course);
                    return work.get();
                });
    }

    private void restore(int id, Document before, RuntimeException original) {
        if (before == null) return;
        try {
            if (!content.restore(id, version(before) + 1, before))
                LOG.severe("Assessment metadata requires reconciliation: " + id);
        } catch (RuntimeException failure) {
            original.addSuppressed(failure);
            LOG.severe("Assessment metadata restoration failed: " + id);
        }
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private ResponseStatusException changed() {
        return new ResponseStatusException(
                HttpStatus.CONFLICT, "This assessment changed. Reload before saving or moving it.");
    }

    private ResponseStatusException missing(String item) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, item + " not found.");
    }
}
