package com.rev.lms_backend.module4;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.repository.UsersRepository;

@Service
class Module4Service {

    record Course(int id, String title, String description, String category, String instructor,
                  int lessons, int durationHours, boolean isActive, LocalDate startDate,
                  LocalDate endDate, List<String> theme) {}
    record Option(String id, String label) {}
    record Question(String id, String prompt, List<Option> options) {}
    record Assessment(int id, int courseId, String moduleId, String title, String description,
                      List<Question> questions, Instant startAt, Instant dueAt) {}
    record Result(int earnedPoints, int totalPoints) {}
    record Progress(List<Integer> courseIds, Map<Integer, Result> results, List<Assessment> assessments,
                    Map<Integer, List<Module4Attempts.Attempt>> attempts,
                    Map<Integer, Integer> courseAttemptsUsed, Integer courseAttemptLimit) {}

    private final JdbcTemplate jdbc;
    private final UsersRepository users;
    private final Module4Questions content;

    Module4Service(JdbcTemplate jdbc, UsersRepository users, Module4Questions content) {
        this.jdbc = jdbc;
        this.users = users;
        this.content = content;
    }

    List<Course> courses() {
        return jdbc.query("""
            SELECT c.class_id, c.`class`, c.description, c.class_category,
                   u.first_name, u.lastname, c.lesson_count, c.duration_hours, c.start_date, c.end_date
            FROM classes c JOIN users u ON c.teacher_id = u.user_id
            ORDER BY c.class_id
            """, (row, index) -> new Course(
                row.getInt("class_id"), row.getString("class"), row.getString("description"),
                row.getString("class_category"), row.getString("first_name") + " " + row.getString("lastname"),
                row.getInt("lesson_count"), row.getInt("duration_hours"),
                !row.getObject("end_date", LocalDate.class).isBefore(LocalDate.now()),
                row.getObject("start_date", LocalDate.class), row.getObject("end_date", LocalDate.class),
                List.of("#0369a1", "#164e63")));
    }

    Progress progress(String email) {
        int student = studentId(email);
        List<Integer> courseIds = jdbc.queryForList(
            "SELECT class_id FROM student_classes WHERE student_id = ?", Integer.class, student);
        Map<Integer, Result> results = new LinkedHashMap<>();
        Map<Integer, List<Module4Attempts.Attempt>> attempts = new LinkedHashMap<>();
        Map<Integer, Integer> courseAttemptsUsed = new LinkedHashMap<>();
        jdbc.query("""
            SELECT g.assessment_id, g.point_grade, g.point_total, g.feedback, a.class_id
            FROM grades g JOIN assessments a ON a.assessment_id = g.assessment_id WHERE g.student_id = ?
            """, row -> {
                int id = row.getInt(1);
                var grade = new Result(row.getInt(2), row.getInt(3));
                results.put(id, grade);
                attempts.computeIfAbsent(id, ignored -> new ArrayList<>()).add(new Module4Attempts.Attempt(
                    id, "legacy", grade.earnedPoints(), grade.totalPoints(), null, row.getString(4)));
                courseAttemptsUsed.merge(row.getInt(5), 1, Integer::sum);
            }, student);
        var summaries = jdbc.query("""
            SELECT assessment_id, class_id, module_id, name, description FROM assessments
            ORDER BY assessment_id
            """, (row, index) -> new Assessment(row.getInt(1), row.getInt(2), row.getString(3),
                row.getString(4), row.getString(5), List.of(), null, null));
        List<Assessment> assessments = summaries.stream().map(item -> {
            var quiz = content.load(item.id(), item.courseId());
            return new Assessment(item.id(), item.courseId(), quiz.moduleId() == null ? item.moduleId() : quiz.moduleId(),
                item.title(), item.description(), quiz.questions(), quiz.startAt(), quiz.dueAt());
        }).filter(item -> !item.questions().isEmpty()).toList();

        if (content.mongoEnabled()) {
            for (int courseId : courseIds) {
                var courseAttempts = content.attempts().forStudent(courseId, student);
                courseAttemptsUsed.merge(courseId, courseAttempts.size(), Integer::sum);
                for (var attempt : courseAttempts) {
                    attempts.computeIfAbsent(attempt.assessmentId(), ignored -> new ArrayList<>()).add(attempt);
                    results.put(attempt.assessmentId(), new Result(attempt.earnedPoints(), attempt.totalPoints()));
                }
            }
        }
        return new Progress(courseIds, results, assessments, attempts, courseAttemptsUsed,
            content.mongoEnabled() ? Module4Attempts.LIMIT : null);
    }

    @Transactional
    void enroll(String email, int courseId) {
        int student = studentId(email);
        var dates = jdbc.query("SELECT end_date FROM classes WHERE class_id = ? FOR UPDATE",
            (row, index) -> row.getObject(1, LocalDate.class), courseId);
        if (dates.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found");
        if (isEnrolled(student, courseId)) return;
        if (dates.getFirst().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This course is closed for enrollment.");
        }
        jdbc.update("INSERT INTO student_classes (class_id, student_id) VALUES (?, ?)", courseId, student);
    }

    @Transactional
    Result submit(String email, int assessmentId, Map<String, String> answers, String attemptId) {
        int student = studentId(email);
        var classes = jdbc.queryForList(
            "SELECT class_id FROM assessments WHERE assessment_id = ? FOR UPDATE", Integer.class, assessmentId);
        if (classes.isEmpty()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Assessment not found");
        if (!isEnrolled(student, classes.getFirst())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Enroll before submitting this assessment.");
        }
        var existing = jdbc.query("""
            SELECT point_grade, point_total FROM grades WHERE assessment_id = ? AND student_id = ? FOR UPDATE
            """, (row, index) -> new Result(row.getInt(1), row.getInt(2)), assessmentId, student);
        int course = classes.getFirst();
        if (!content.mongoEnabled() && !existing.isEmpty()) return existing.getFirst();
        if (attemptId == null) attemptId = UUID.randomUUID().toString();
        if (attemptId.length() > 100 || attemptId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid attempt ID.");
        }
        if (content.mongoEnabled()) {
            var prior = content.attempts().findAttempt(course, student, assessmentId, attemptId);
            if (prior != null) return new Result(prior.earnedPoints(), prior.totalPoints());
        }

        var quiz = content.load(assessmentId, course);
        if (content.mongoEnabled()) {
            Instant now = Instant.now();
            if (quiz.startAt() == null || quiz.dueAt() == null
                || now.isBefore(quiz.startAt()) || now.isAfter(quiz.dueAt())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This assessment is outside its availability window.");
            }
        }
        var questions = quiz.questions();
        if (questions.isEmpty() || answers == null || answers.size() != questions.size()
            || questions.stream().anyMatch(question -> question.options().stream()
                .noneMatch(option -> option.id().equals(answers.get(question.id()))))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select one valid option for every question.");
        }
        var key = quiz.answers();
        if (key.size() != questions.size() || questions.stream().anyMatch(question ->
            question.options().stream().noneMatch(option -> option.id().equals(key.get(question.id()))))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Assessment answer key is incomplete or invalid.");
        }
        int earned = (int) key.entrySet().stream()
            .filter(entry -> entry.getValue().equals(answers.get(entry.getKey()))).count();
        if (content.mongoEnabled()) {
            int legacyCount = jdbc.queryForObject("""
                SELECT COUNT(*) FROM grades g JOIN assessments a ON a.assessment_id = g.assessment_id
                WHERE g.student_id = ? AND a.class_id = ?
                """, Integer.class, student, course);
            var attempt = content.attempts().record(course, student, assessmentId, attemptId,
                earned, questions.size(), legacyCount);
            return new Result(attempt.earnedPoints(), attempt.totalPoints());
        }
        jdbc.update("""
            INSERT INTO grades (assessment_id, student_id, point_grade, point_total, feedback)
            VALUES (?, ?, ?, ?, '')
            """, assessmentId, student, earned, questions.size());
        return new Result(earned, questions.size());
    }

    private boolean isEnrolled(int student, int courseId) {
        return !jdbc.queryForList("SELECT 1 FROM student_classes WHERE class_id = ? AND student_id = ? FOR UPDATE",
            Integer.class, courseId, student).isEmpty();
    }

    private int studentId(String email) {
        return users.findByEmail(email).filter(user -> user.getRoles() == Roles.STUDENT)
            .map(user -> user.getUserId())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN));
    }
}
