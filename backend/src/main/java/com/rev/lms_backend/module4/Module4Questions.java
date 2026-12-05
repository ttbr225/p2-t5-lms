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

import java.util.ArrayList;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static com.mongodb.client.model.Filters.and;
import static com.mongodb.client.model.Filters.eq;
import static com.mongodb.client.model.Updates.combine;
import static com.mongodb.client.model.Updates.setOnInsert;

@Component
class Module4Questions implements ApplicationRunner {
    record Quiz(List<Module4Service.Question> questions, Map<String, String> answers) {}
    private record Seed(int id, int courseId, String name, int creatorId) {}

    private final JdbcTemplate jdbc;
    private final MongoClient client;
    private final MongoCollection<Document> assignments;
    private final boolean importQuestions;

    Module4Questions(JdbcTemplate jdbc,
                     @Value("${lms.mongo.uri:}") String uri,
                     @Value("${lms.mongo.import-questions:false}") boolean importQuestions) {
        this.jdbc = jdbc;
        this.importQuestions = importQuestions;
        if (uri.isBlank()) {
            if (importQuestions) throw new IllegalArgumentException("Set LMS_MONGO_URI before importing questions.");
            client = null;
            assignments = null;
        } else {
            var connection = new ConnectionString(uri);
            client = MongoClients.create(connection);
            String database = connection.getDatabase();
            assignments = client.getDatabase(database == null ? "lms_content" : database)
                .getCollection("assignments_mongo");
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
        return new Quiz(questions, answers);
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
        if (!importQuestions) return;
        var seeds = jdbc.query("""
            SELECT a.assessment_id, a.class_id, a.name, c.created_by
            FROM assessments a JOIN classes c ON c.class_id = a.class_id
            ORDER BY a.assessment_id
            """, (row, index) -> new Seed(row.getInt(1), row.getInt(2), row.getString(3), row.getInt(4)));
        for (var seed : seeds) {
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
