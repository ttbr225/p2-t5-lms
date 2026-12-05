package com.rev.lms_backend.module4;

import com.mongodb.ConnectionString;
import com.mongodb.MongoException;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.UpdateOptions;
import jakarta.annotation.PreDestroy;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static com.mongodb.client.model.Filters.and;
import static com.mongodb.client.model.Filters.eq;
import static com.mongodb.client.model.Updates.combine;
import static com.mongodb.client.model.Updates.setOnInsert;
import static com.mongodb.client.model.Updates.set;
import static com.mongodb.client.model.Filters.exists;

@Component
class Module4Questions implements ApplicationRunner {
    record Quiz(List<Module4Service.Question> questions, Map<String, String> answers,
                Instant startAt, Instant dueAt, String moduleId) {
        Quiz(List<Module4Service.Question> questions, Map<String, String> answers) {
            this(questions, answers, null, null, null);
        }
    }
    private record Seed(int id, int courseId, String name, int creatorId, String moduleId,
                        java.time.LocalDate start, java.time.LocalDate end) {}

    private final JdbcTemplate jdbc;
    private final MongoClient client;
    private final MongoCollection<Document> assignments;
    private final boolean importQuestions;
    private final MongoCollection<Document> questionBank;
    private final Module4Attempts attempts;

    Module4Questions(JdbcTemplate jdbc,
                     @Value("${lms.mongo.uri:}") String uri,
                     @Value("${lms.mongo.import-questions:false}") boolean importQuestions) {
        this.jdbc = jdbc;
        this.importQuestions = importQuestions;
        if (uri.isBlank()) {
            if (importQuestions) throw new IllegalArgumentException("Set LMS_MONGO_URI before importing questions.");
            client = null;
            assignments = null;
            questionBank = null;
            attempts = null;
        } else {
            var connection = new ConnectionString(uri);
            client = MongoClients.create(connection);
            String database = connection.getDatabase();
            var store = client.getDatabase(database == null ? "lms_content" : database);
            assignments = store.getCollection("assignments_mongo");
            questionBank = store.getCollection("question_bank");
            attempts = new Module4Attempts(store.getCollection("assessment_attempts"));
        }
    }

    Quiz load(int assessmentId, int courseId) {
        if (assignments == null) return fromSql(assessmentId);
        try {
            var document = assignments.find(and(eq("assignments_id", assessmentId), eq("class_id", courseId))).first();
            return document == null ? new Quiz(List.of(), Map.of()) : decode(document);
        } catch (MongoException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Assessment storage is unavailable.", exception);
        }
    }

    private Quiz decode(Document assignment) {
        List<Module4Service.Question> questions = new ArrayList<>();
        Map<String, String> answers = new LinkedHashMap<>();
        for (var question : assignment.getList("question", Document.class)) {
            String id = question.getString("id");
            var options = question.getList("options", Document.class).stream()
                .map(option -> new Module4Service.Option(option.getString("id"), option.getString("label")))
                .toList();
            if (answers.put(id, question.getString("correct_option_id")) != null) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Duplicate question ID in assessment.");
            }
            questions.add(new Module4Service.Question(id, question.getString("prompt"), options));
        }
        return new Quiz(questions, answers, instant(assignment, "start_at"),
            instant(assignment, "due_by"), assignment.getString("module_id"));
    }

    private static Instant instant(Document assignment, String field) {
        Date date = assignment.getDate(field);
        return date == null ? null : date.toInstant();
    }

    boolean mongoEnabled() {
        return assignments != null;
    }

    Module4Attempts attempts() {
        if (attempts == null) throw mongoRequired();
        return attempts;
    }

    List<Document> bank(int courseId) {
        if (questionBank == null) throw mongoRequired();
        return questionBank.find(eq("class_id", courseId)).sort(new Document("prompt", 1)).into(new ArrayList<>());
    }

    void addToBank(int courseId, int teacherId, Document question) {
        if (questionBank == null) throw mongoRequired();
        questionBank.insertOne(new Document(question)
            .append("_id", question.getString("id"))
            .append("class_id", courseId).append("created_by", teacherId).append("created_at", new Date()));
    }

    void publish(int assessmentId, int courseId, int teacherId, String title, String moduleId,
                 Instant start, Instant due, List<String> questionIds) {
        if (assignments == null) throw mongoRequired();
        Map<String, Document> bankById = new LinkedHashMap<>();
        bank(courseId).forEach(question -> bankById.put(question.getString("id"), question));
        if (!bankById.keySet().containsAll(questionIds)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose questions from this course's question bank.");
        }
        var questions = questionIds.stream().map(bankById::get)
            .map(question -> new Document("id", question.getString("id")).append("prompt", question.getString("prompt"))
                .append("options", question.get("options")).append("correct_option_id", question.getString("correct_option_id")))
            .toList();
        assignments.insertOne(new Document("assignments_id", assessmentId).append("class_id", courseId)
            .append("assessment_name", title).append("module_id", moduleId).append("question", questions)
            .append("created_by", teacherId).append("created_at", new Date())
            .append("start_at", Date.from(start)).append("due_by", Date.from(due)));
    }

    private static ResponseStatusException mongoRequired() {
        return new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Enable MongoDB for assignment management.");
    }

    private Quiz fromSql(int id) {
        record QuestionRow(String id, String prompt) {}
        record OptionRow(String id, String label, boolean correct) {}
        var rows = jdbc.query("""
            SELECT question_id, prompt FROM assessment_questions
            WHERE assessment_id = ? ORDER BY position, question_id
            """, (row, index) -> new QuestionRow(row.getString(1), row.getString(2)), id);
        Map<String, String> answers = new LinkedHashMap<>();
        var questions = rows.stream().map(question -> {
            var options = jdbc.query("""
                SELECT option_id, label, is_correct FROM assessment_options
                WHERE assessment_id = ? AND question_id = ? ORDER BY position, option_id
                """, (row, index) -> new OptionRow(row.getString(1), row.getString(2), row.getBoolean(3)), id, question.id());
            var correct = options.stream().filter(OptionRow::correct).toList();
            if (correct.size() == 1) answers.put(question.id(), correct.getFirst().id());
            return new Module4Service.Question(question.id(), question.prompt(), options.stream()
                .map(option -> new Module4Service.Option(option.id(), option.label())).toList());
        }).toList();
        return new Quiz(questions, answers);
    }

    @Override
    public void run(ApplicationArguments arguments) {
        if (assignments == null) return;
        var seeds = jdbc.query("""
            SELECT a.assessment_id, a.class_id, a.name, c.created_by, a.module_id, c.start_date, c.end_date
            FROM assessments a JOIN classes c ON c.class_id = a.class_id
            ORDER BY a.assessment_id
            """, (row, index) -> new Seed(row.getInt(1), row.getInt(2), row.getString(3), row.getInt(4),
                row.getString(5), row.getObject(6, java.time.LocalDate.class), row.getObject(7, java.time.LocalDate.class)));
        for (var seed : seeds) {
            var filter = and(eq("assignments_id", seed.id()), eq("class_id", seed.courseId()));
            Date starts = Date.from(seed.start().atStartOfDay(java.time.ZoneOffset.UTC).toInstant());
            Date due = Date.from(seed.end().plusDays(1).atStartOfDay(java.time.ZoneOffset.UTC).toInstant().minusMillis(1));
            assignments.updateOne(and(filter, eq("start_at", null)), set("start_at", starts));
            assignments.updateOne(and(filter, eq("due_by", null)), set("due_by", due));
            assignments.updateOne(and(filter, exists("module_id", false)), set("module_id", seed.moduleId()));
            if (!importQuestions) continue;
            var quiz = fromSql(seed.id());
            if (quiz.questions().isEmpty()) continue;
            if (quiz.answers().size() != quiz.questions().size()) {
                throw new IllegalStateException("Invalid SQL answer key for assessment " + seed.id());
            }
            var questions = quiz.questions().stream().map(question -> new Document("id", question.id())
                .append("prompt", question.prompt())
                .append("correct_option_id", quiz.answers().get(question.id()))
                .append("options", question.options().stream().map(option ->
                    new Document("id", option.id()).append("label", option.label())).toList()))
                .toList();
            assignments.updateOne(and(eq("assignments_id", seed.id()), eq("class_id", seed.courseId())), combine(
                setOnInsert("assignments_id", seed.id()),
                setOnInsert("class_id", seed.courseId()),
                setOnInsert("assessment_name", seed.name()),
                setOnInsert("module_id", seed.moduleId()),
                setOnInsert("start_at", starts),
                setOnInsert("due_by", due),
                setOnInsert("question", questions),
                setOnInsert("created_by", seed.creatorId()),
                setOnInsert("created_at", new Date())
            ), new UpdateOptions().upsert(true));
        }
    }

    @PreDestroy
    void closeClient() {
        if (client != null) client.close();
    }
}
