package com.rev.lms_backend.module4;

import com.rev.lms_backend.enums.Roles;
import com.rev.lms_backend.repository.UsersRepository;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
class Module4Service {

    record Course(int id, String title, String description, String category, String instructor,
                  int lessons, int durationHours, boolean isActive, LocalDate startDate,
                  LocalDate endDate, List<String> theme) {}
    record Option(String id, String label) {}
    record Question(String id, String prompt, List<Option> options) {}
    record Assessment(int id, int courseId, String moduleId, String title, String description,
                      List<Question> questions) {}
    record Result(int earnedPoints, int totalPoints) {}
    record Progress(List<Integer> courseIds, Map<Integer, Result> results, List<Assessment> assessments) {}

    private final JdbcTemplate jdbc;
    private final UsersRepository users;

    Module4Service(JdbcTemplate jdbc, UsersRepository users) {
        this.jdbc = jdbc;
        this.users = users;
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
        jdbc.query("SELECT assessment_id, point_grade, point_total FROM grades WHERE student_id = ?",
            row -> { results.put(row.getInt(1), new Result(row.getInt(2), row.getInt(3))); }, student);
        var summaries = jdbc.query("""
            SELECT assessment_id, class_id, module_id, name, description FROM assessments
            WHERE EXISTS (SELECT 1 FROM assessment_options o WHERE o.assessment_id = assessments.assessment_id)
            ORDER BY assessment_id
            """, (row, index) -> new Assessment(row.getInt(1), row.getInt(2), row.getString(3),
                row.getString(4), row.getString(5), List.of()));
        List<Assessment> assessments = summaries.stream().map(item -> new Assessment(
            item.id(), item.courseId(), item.moduleId(), item.title(), item.description(), questions(item.id()))).toList();
        return new Progress(courseIds, results, assessments);
    }

    private List<Question> questions(int assessment) {
        record QuestionRow(String id, String prompt) {}
        var questions = jdbc.query("""
            SELECT question_id, prompt FROM assessment_questions
            WHERE assessment_id = ? ORDER BY position, question_id
            """, (row, index) -> new QuestionRow(row.getString(1), row.getString(2)), assessment);
        return questions.stream().map(question -> new Question(question.id(), question.prompt(), jdbc.query("""
            SELECT option_id, label FROM assessment_options
            WHERE assessment_id = ? AND question_id = ? ORDER BY position, option_id
            """, (row, index) -> new Option(row.getString(1), row.getString(2)), assessment, question.id()))).toList();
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
    Result submit(String email, int assessmentId, Map<String, String> answers) {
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
        if (!existing.isEmpty()) return existing.getFirst();

        var questions = questions(assessmentId);
        if (questions.isEmpty() || answers == null || answers.size() != questions.size()
            || questions.stream().anyMatch(question -> question.options().stream()
                .noneMatch(option -> option.id().equals(answers.get(question.id()))))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select one valid option for every question.");
        }
        var key = new LinkedHashMap<String, String>();
        jdbc.query("SELECT question_id, option_id FROM assessment_options WHERE assessment_id = ? AND is_correct = TRUE",
            row -> {
                if (key.put(row.getString(1), row.getString(2)) != null) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Assessment answer key is incomplete or invalid.");
                }
            }, assessmentId);
        if (key.size() != questions.size()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Assessment answer key is incomplete or invalid.");
        }
        int earned = (int) key.entrySet().stream()
            .filter(entry -> entry.getValue().equals(answers.get(entry.getKey()))).count();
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
