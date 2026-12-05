package com.rev.lms_backend.module4;

import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.repository.UsersRepository;
import org.bson.Document;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.security.Principal;
import java.sql.Statement;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/module4/teacher")
class Module4TeacherController {
    record Course(int id, String title) {}
    record Assignment(int id, int courseId, String title, String moduleId, Instant startAt, Instant dueAt) {}
    record Overview(List<Course> courses, List<Assignment> assignments) {}
    record NewQuestion(String prompt, List<String> options, Integer correctIndex) {}
    record BankQuestion(String id, String prompt, List<String> options, String correctOptionId) {}
    record NewAssignment(int courseId, String title, String description, String moduleId, Instant startAt,
                         Instant dueAt, List<String> questionIds) {}
    record Student(int id, String name, List<Module4Attempts.Attempt> attempts) {}
    record Feedback(int studentId, String attemptId, String feedback) {}

    private final JdbcTemplate jdbc;
    private final UsersRepository users;
    private final Module4Questions content;

    Module4TeacherController(JdbcTemplate jdbc, UsersRepository users, Module4Questions content) {
        this.jdbc = jdbc;
        this.users = users;
        this.content = content;
    }

    @GetMapping
    Overview overview(Principal principal) {
        int teacher = teacherId(principal);
        var courses = jdbc.query("SELECT class_id, `class` FROM classes WHERE teacher_id = ? ORDER BY class_id",
            (row, index) -> new Course(row.getInt(1), row.getString(2)), teacher);
        var assignments = jdbc.query("""
            SELECT a.assessment_id, a.class_id, a.name, a.module_id
            FROM assessments a JOIN classes c ON c.class_id = a.class_id
            WHERE c.teacher_id = ? ORDER BY a.assessment_id
            """, (row, index) -> new Assignment(row.getInt(1), row.getInt(2), row.getString(3),
                row.getString(4), null, null), teacher);
        return new Overview(courses, assignments.stream().map(assignment -> {
            var quiz = content.load(assignment.id(), assignment.courseId());
            return new Assignment(assignment.id(), assignment.courseId(), assignment.title(),
                quiz.moduleId() == null ? assignment.moduleId() : quiz.moduleId(), quiz.startAt(), quiz.dueAt());
        }).toList());
    }

    @GetMapping("/courses/{courseId}/questions")
    List<BankQuestion> questions(Principal principal, @PathVariable int courseId) {
        requireCourse(principal, courseId);
        return content.bank(courseId).stream().map(question -> new BankQuestion(question.getString("id"),
            question.getString("prompt"), question.getList("options", Document.class).stream()
                .map(option -> option.getString("label")).toList(), question.getString("correct_option_id"))).toList();
    }

    @PostMapping(path = "/courses/{courseId}/questions", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    void createQuestion(Principal principal, @PathVariable int courseId, @RequestBody NewQuestion input) {
        int teacher = requireCourse(principal, courseId);
        String prompt = text(input.prompt(), 1000, "Question");
        if (input.options() == null || input.options().size() < 2 || input.options().size() > 8
            || input.correctIndex() == null || input.correctIndex() < 0 || input.correctIndex() >= input.options().size()) {
            throw badRequest("Enter at least two answer choices and mark exactly one correct answer.");
        }
        List<Document> options = new ArrayList<>();
        var labels = new HashSet<String>();
        for (int i = 0; i < input.options().size(); i++) {
            String label = text(input.options().get(i), 500, "Answer choice");
            if (!labels.add(label)) throw badRequest("Answer choices must be distinct.");
            options.add(new Document("id", String.valueOf(i + 1)).append("label", label));
        }
        content.addToBank(courseId, teacher, new Document("id", UUID.randomUUID().toString())
            .append("prompt", prompt).append("options", options)
            .append("correct_option_id", String.valueOf(input.correctIndex() + 1)));
    }

    @PostMapping(path = "/assignments", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Assignment createAssignment(Principal principal, @RequestBody NewAssignment input) {
        int teacher = requireCourse(principal, input.courseId());
        String title = text(input.title(), 255, "Title");
        String module = text(input.moduleId(), 100, "Module ID");
        String description = input.description() == null ? "" : input.description().strip();
        if (description.length() > 1000) throw badRequest("Description must be at most 1000 characters.");
        if (input.startAt() == null || input.dueAt() == null || !input.startAt().isBefore(input.dueAt())) {
            throw badRequest("The due date must be after the start date.");
        }
        var questions = input.questionIds();
        if (questions == null || questions.isEmpty() || questions.size() > 100
            || questions.stream().anyMatch(Objects::isNull) || new HashSet<>(questions).size() != questions.size()) {
            throw badRequest("Choose between 1 and 100 distinct questions.");
        }

        var key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("""
                INSERT INTO assessments (class_id, name, description, module_id) VALUES (?, ?, ?, ?)
                """, Statement.RETURN_GENERATED_KEYS);
            statement.setInt(1, input.courseId());
            statement.setString(2, title);
            statement.setString(3, description);
            statement.setString(4, module);
            return statement;
        }, key);
        int id = Objects.requireNonNull(key.getKey()).intValue();
        content.publish(id, input.courseId(), teacher, title, module, input.startAt(), input.dueAt(), questions);
        return new Assignment(id, input.courseId(), title, module, input.startAt(), input.dueAt());
    }

    @GetMapping("/assignments/{id}/students")
    List<Student> completion(Principal principal, @PathVariable int id) {
        int course = assignmentCourse(principal, id);
        var roster = jdbc.query("""
            SELECT u.user_id, u.first_name, u.lastname FROM student_classes sc
            JOIN users u ON u.user_id = sc.student_id
            WHERE sc.class_id = ? ORDER BY u.lastname, u.first_name, u.user_id
            """, (row, index) -> new Student(row.getInt(1), row.getString(2) + " " + row.getString(3), List.of()), course);
        return roster.stream().map(student -> {
            var results = new ArrayList<>(jdbc.query("""
                SELECT point_grade, point_total, feedback FROM grades WHERE assessment_id = ? AND student_id = ?
                """, (row, index) -> new Module4Attempts.Attempt(id, "legacy", row.getInt(1), row.getInt(2),
                    null, row.getString(3)), id, student.id()));
            if (content.mongoEnabled()) {
                results.addAll(content.attempts().forStudent(course, student.id()).stream()
                    .filter(attempt -> attempt.assessmentId() == id).toList());
            }
            return new Student(student.id(), student.name(), results);
        }).toList();
    }

    @PostMapping(path = "/assignments/{id}/feedback", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void feedback(Principal principal, @PathVariable int id, @RequestBody Feedback input) {
        int course = assignmentCourse(principal, id);
        String comment = text(input.feedback(), 2000, "Feedback");
        boolean found = "legacy".equals(input.attemptId())
            ? jdbc.update("UPDATE grades SET feedback = ? WHERE assessment_id = ? AND student_id = ?",
                comment, id, input.studentId()) == 1
            : content.attempts().feedback(course, input.studentId(), id,
                text(input.attemptId(), 100, "Attempt ID"), comment);
        if (!found) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Attempt not found.");
    }

    private int assignmentCourse(Principal principal, int id) {
        return jdbc.queryForList("""
            SELECT a.class_id FROM assessments a JOIN classes c ON c.class_id = a.class_id
            WHERE a.assessment_id = ? AND c.teacher_id = ?
            """, Integer.class, id, teacherId(principal)).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Assignment not found."));
    }

    private int requireCourse(Principal principal, int courseId) {
        int teacher = teacherId(principal);
        if (jdbc.queryForList("SELECT class_id FROM classes WHERE class_id = ? AND teacher_id = ?",
            Integer.class, courseId, teacher).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found.");
        }
        return teacher;
    }

    private int teacherId(Principal principal) {
        return users.findByEmail(principal.getName()).filter(user -> user.getRoles() == Roles.TEACHER)
            .map(user -> user.getUserId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
    }

    private static String text(String value, int max, String label) {
        if (value == null || value.isBlank() || value.strip().length() > max) {
            throw badRequest(label + " is required and must be at most " + max + " characters.");
        }
        return value.strip();
    }

    private static ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
